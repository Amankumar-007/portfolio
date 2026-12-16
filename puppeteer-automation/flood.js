/* eslint-env node, browser */
'use strict';

/**
 * flood.js — Run multiple automation cycles against your own site
 * to generate realistic traffic in your analytics dashboard.
 *
 * ⚠️  Only use this on your OWN site. Never on others.
 *
 * Usage:
 *   node flood.js                           # uses defaultUsers (1000) + dynamicTargets from config.json
 *   node flood.js --users 1000              # 1,000 visitors on unique dynamic URLs
 *   node flood.js --country US,GB,IN        # override target countries
 *   node flood.js --cycles 5                # 5 cycles using config.json seed targets
 *   node flood.js --concurrency 6           # 6 parallel browsers
 *   node flood.js --url https://amankumarr.in --cycles 10
 */

require('dotenv').config();
const { program } = require('commander');
process.setMaxListeners(0);
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const { pickDeviceBase, buildVisitorProfile, applyVisitorProfile, simulateRealisticSession } = require('./core/realism');
const {
  getCountryCodes,
  normalizeCountryWeights,
  pickWeightedCountry,
  fetchCountryProxyCandidates,
  verifyCountryProxyPools,
} = require('./core/proxy-pool');
const { buildUniqueDynamicTargets } = require('./core/dynamic-targets');
const { ProxyStore } = require('./core/proxy-store');
const {
  VisitorStore,
  prepareCookiesForReturn,
  applyReturningCookies,
  capturePageState,
} = require('./core/visitor-store');
const PQueue = require('p-queue').default;

program
  .name('flood')
  .description('Run repeated visits to your own site for traffic testing')
  .option('--url <url>', 'Target URL (overrides config.json and disables dynamic URL generation)')
  .option('--cycles <n>', 'Number of visit cycles to run', '5')
  .option('--users <n>', 'Exact total number of visitors to send (overrides --cycles)')
  .option('--concurrency <n>', 'Parallel browsers per cycle (overrides config.json)')
  .option('--delay <ms>', 'Delay between waves in ms', '2000')
  .option('--country <codes>', 'Target country code(s), e.g. US,GB,IN (overrides config.json)')
  .option('--referrer-mode <mode>', 'Referrer attribution mode (google_organic or mixed)')
  .option('--returning-ratio <n>', 'Fraction of visits to send as returning users (0-1)')
  .option('--bounce-rate <n>', 'Fraction of visits that bounce early (0-1)')
  .option('--proxy-strategy <mode>', 'Proxy choice for returning users (prefer_stored or rotate_country)')
  .option('--refresh-proxies', 'Force fetching fresh public proxy candidates on startup')
  .option('--dynamic', 'Generate unique dynamic URLs instead of only targets from config.json')
  .option('--max-runtime-minutes <m>', 'Gracefully stop queueing new visits after N minutes')
  .option('--shard <n>', 'Shard index (1-based) for parallel runners', '1')
  .option('--shards <n>', 'Total parallel shard count', '1')
  .option('--config <path>', 'Config file path', './config.json')
  .parse(process.argv);

const opts = program.opts();

// ─── Terminal Colors ──────────────────────────────────────────────────────────
const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', cyan: '\x1b[36m', white: '\x1b[37m',
  bgGreen: '\x1b[42m', bgBlue: '\x1b[44m',
};
const c = (s, ...codes) => codes.join('') + String(s) + C.reset;
const W = Math.min(process.stdout.columns || 100, 110);
const hr = (ch = '─') => C.dim + ch.repeat(W) + C.reset;

// ─── Load Config ──────────────────────────────────────────────────────────────
function loadConfig() {
  let cfg = {
    concurrency: 5,
    defaultTimeout: 30000,
    headless: true,
    userDataDir: './user_data',
    targets: [],
  };

  try {
    const fileCfg = JSON.parse(fs.readFileSync(path.resolve(opts.config), 'utf8'));
    cfg = { ...cfg, ...fileCfg };
  } catch (_) { }

  // CLI overrides
  if (opts.concurrency) {
    cfg.concurrency = parseInt(opts.concurrency, 10) || cfg.concurrency;
  }
  cfg.concurrency = cfg.concurrency || 5;
  if (opts.country) {
    cfg.targetCountry = getCountryCodes(opts.country);
  }
  if (opts.referrerMode) {
    cfg.ga4Evasion = { ...(cfg.ga4Evasion || {}), referrerMode: opts.referrerMode };
  }
  if (opts.returningRatio !== undefined) {
    const ratio = parseFloat(opts.returningRatio);
    if (Number.isFinite(ratio)) {
      const clamped = Math.max(0, Math.min(1, ratio));
      cfg.returningUsers = { ...(cfg.returningUsers || {}), enabled: clamped > 0, ratio: clamped };
    }
  }
  if (opts.proxyStrategy) {
    cfg.returningUsers = { ...(cfg.returningUsers || {}), proxyStrategy: opts.proxyStrategy };
  }
  if (opts.bounceRate !== undefined) {
    const br = parseFloat(opts.bounceRate);
    if (Number.isFinite(br)) {
      cfg.ga4Evasion = { ...(cfg.ga4Evasion || {}), bounceRate: Math.max(0, Math.min(1, br)) };
    }
  }
  if (opts.dynamic) {
    cfg.dynamicTargets = { ...(cfg.dynamicTargets || {}), enabled: true };
  }
  if (opts.url) cfg.targets = [opts.url];

  return cfg;
}

// ─── Single Visit ─────────────────────────────────────────────────────────────

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

async function closeBrowserSafely(browser) {
  if (!browser) return;
  try {
    await Promise.race([
      browser.close(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('close timeout')), 3500)),
    ]);
  } catch (_) {
    try {
      const proc = browser.process();
      if (proc && !proc.killed) proc.kill('SIGKILL');
    } catch (_) { }
  }
}

function formatErr(err) {
  if (!err) return 'Unknown error';
  const msg = typeof err === 'string' ? err : (err.message || String(err));
  return String(msg).slice(0, 100);
}

async function detectDirectGeo() {
  try {
    const r = await axios.get('http://ip-api.com/json/?fields=countryCode,timezone', { timeout: 4500 });
    if (r.data && r.data.countryCode) return r.data;
  } catch (_) { }
  try {
    const r = await axios.get('https://ipwho.is/', { timeout: 4500 });
    if (r.data && r.data.country_code) {
      return { countryCode: r.data.country_code, timezone: r.data.timezone?.id };
    }
  } catch (_) { }
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
  const cc = tz.includes('Kolkata') || tz.includes('Calcutta')
    ? 'IN'
    : tz.includes('London')
      ? 'GB'
      : 'US';
  return { countryCode: cc, timezone: tz };
}

function pickDistinctUrlForVisitor(defaultUrl, visitor, allVisitUrls = [], fallbackUrls = []) {
  const seen = new Set(Array.isArray(visitor?.visitedUrls) ? visitor.visitedUrls : []);
  if (!seen.has(defaultUrl)) return defaultUrl;

  if (allVisitUrls.length > 0) {
    const start = Math.floor(Math.random() * allVisitUrls.length);
    for (let offset = 0; offset < allVisitUrls.length; offset++) {
      const candidate = allVisitUrls[(start + offset) % allVisitUrls.length];
      if (candidate && !seen.has(candidate)) return candidate;
    }
  }
  for (const candidate of fallbackUrls) {
    if (candidate && !seen.has(candidate)) return candidate;
  }
  return defaultUrl;
}

/**
 * One unique visit = either a new user (clean profile) or a returning user (restored
 * _ga cookies + device + localStorage from VisitorStore) visiting a distinct URL.
 */
async function singleVisit(url, config, visitNum, cycleNum, proxyEntry, geo = null, fallbackTargets = [], visitContext = {}) {
  const { returningVisitor = null, visitorStore = null } = visitContext;
  const sessionId = `flood_${uuidv4().slice(0, 8)}`;
  const startMs = Date.now();
  const deviceBase = pickDeviceBase(returningVisitor?.deviceSpec || null);
  const proxyUrl = proxyEntry ? proxyEntry.url : null;

  const sessionDir = path.join(path.resolve(config.userDataDir || './user_data'), sessionId);
  try { fs.mkdirSync(sessionDir, { recursive: true }); } catch (_) { }

  let browser;
  let timer;
  const ga4Cfg = config.ga4Evasion || {};
  const expectedMaxSessionMs = Math.max(
    ga4Cfg.maxSessionDuration || 0,
    ga4Cfg.minSessionDuration || 0,
    (ga4Cfg.stayTimePerPageMs || 14000) * 4,
    60000
  );
  const hardTimeoutMs = expectedMaxSessionMs + (proxyUrl ? 60000 : 90000);

  const runSession = async () => {
    const browserArgs = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-blink-features=AutomationControlled',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-infobars',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--webrtc-ip-handling-policy=disable_non_proxied_udp',
      `--window-size=${deviceBase.device.viewport.width},${deviceBase.device.viewport.height}`,
    ];
    if (proxyUrl) {
      browserArgs.push(`--proxy-server=${proxyUrl}`);
      // Route GA4 beacons through the proxy when verified for GA tunneling so GA4
      // attributes the session to the proxy's country (US/GB/IN). Only bypass if unverified.
      if (!proxyEntry.gaTunnelOk) {
        browserArgs.push('--proxy-bypass-list=*.google-analytics.com,*.googletagmanager.com,analytics.google.com,www.google-analytics.com,region1.google-analytics.com');
      }
    }

    browser = await puppeteer.launch({
      headless: config.headless === false ? false : 'new',
      userDataDir: sessionDir,
      args: browserArgs,
      ignoreHTTPSErrors: true,
      defaultViewport: null,
      ...(process.env.PUPPETEER_EXECUTABLE_PATH && { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }),
    });

    const browserVersion = await browser.version().catch(() => 'Chrome/121.0.6167.85');
    const profile = buildVisitorProfile(browserVersion, deviceBase, geo, {
      referrerMode: config.ga4Evasion?.referrerMode || 'mixed',
      targetUrl: url,
      hardwareConcurrency: returningVisitor?.hardwareConcurrency,
      deviceMemory: returningVisitor?.deviceMemory,
      noiseSeed: returningVisitor?.noiseSeed,
    });

    const page = await browser.newPage();
    await applyVisitorProfile(page, profile);

    if (returningVisitor) {
      const preparedCookies = prepareCookiesForReturn(returningVisitor.cookies || []);
      await applyReturningCookies(page, preparedCookies);

      const savedLs = returningVisitor.localStorage;
      if (savedLs && typeof savedLs === 'object' && Object.keys(savedLs).length > 0) {
        const lsOrigin = (() => { try { return new URL(url).origin; } catch (_) { return ''; } })();
        if (lsOrigin) {
          await page.evaluateOnNewDocument((expectedOrigin, entries) => {
            if (window.location.origin !== expectedOrigin) return;
            for (const [k, v] of Object.entries(entries)) {
              try {
                if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
              } catch (_) { }
            }
          }, lsOrigin, savedLs);
        }
      }
    }

    let ga4Hits = 0;
    let mainDocStatus = null;
    page.on('request', req => {
      if (req.url().includes('/g/collect') || req.url().includes('google-analytics.com/collect')) {
        ga4Hits++;
      }
    });
    page.on('response', res => {
      try {
        const req = res.request();
        if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
          mainDocStatus = res.status();
        }
      } catch (_) { }
    });

    const navTimeout = proxyUrl
      ? Math.min(config.defaultTimeout || 45000, 32000)
      : (config.defaultTimeout || 45000);

    try {
      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: navTimeout,
        ...(profile.referrer && { referer: profile.referrer }),
      });
    } catch (navErr) {
      // Allow the session to proceed when the HTML document committed and becomes interactive
      // shortly after navTimeout; if the proxy stalled before DOM interactive, fail fast to retry.
      const curUrl = page.url();
      const targetOrigin = (() => { try { return new URL(url).origin; } catch (_) { return ''; } })();
      const docCommitted = mainDocStatus !== null && mainDocStatus < 500 && curUrl.startsWith(targetOrigin);
      if (!docCommitted) throw navErr;
      await new Promise((r) => setTimeout(r, 2500));
      const readyState = await page.evaluate(() => document.readyState).catch(() => 'loading');
      if (proxyUrl && readyState === 'loading') throw navErr;
    }

    if (page.url().startsWith('chrome-error://')) {
      throw new Error('Navigation reached chrome-error page');
    }

    const loadMs = Date.now() - startMs;
    const sessionStats = await simulateRealisticSession(page, { ...config, fallbackTargets }, profile);

    if (sessionStats.challengeBlocked) {
      return { status: 'failure', url, error: 'Challenge/CAPTCHA gate detected', sessionId, attempt: 1, proxyUrl };
    }
    if (page.url().startsWith('chrome-error://')) {
      throw new Error('Session encountered chrome-error page');
    }

    await page.evaluate(() => {
      try {
        Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true });
        Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('pagehide'));
      } catch (_) { }
    }).catch(() => { });

    await new Promise(r => setTimeout(r, 1800));

    let savedVisitInfo = null;
    if (visitorStore) {
      const pageState = await capturePageState(page);
      savedVisitInfo = await visitorStore.recordVisit({
        existingVisitor: returningVisitor,
        url,
        proxyUrl,
        profile,
        cookies: pageState.cookies,
        localStorage: pageState.localStorage,
      }).catch(() => null);
    }

    return {
      status: 'success',
      url,
      loadMs,
      totalMs: Date.now() - startMs,
      sessionId,
      ga4Hits,
      attempt: 1,
      proxyUrl,
      bounced: sessionStats.bounced,
      pagesVisited: sessionStats.pagesVisited,
      persona: sessionStats.persona,
      device: profile.isMobile ? 'mobile' : 'desktop',
      source: profile.trafficSource,
      country: profile.countryCode,
      isReturning: Boolean(returningVisitor),
      visitCount: savedVisitInfo?.visitCount || (returningVisitor ? (returningVisitor.visitCount || 1) + 1 : 1),
      visitorId: savedVisitInfo?.visitorId || returningVisitor?.visitorId || null,
      visitorSaved: Boolean(savedVisitInfo?.saved),
    };
  };

  try {
    return await Promise.race([
      runSession(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Session watchdog timeout (${hardTimeoutMs}ms)`)), hardTimeoutMs);
      }),
    ]);
  } catch (err) {
    return { status: 'failure', url, error: formatErr(err), sessionId, attempt: 1, proxyUrl };
  } finally {
    clearTimeout(timer);
    await closeBrowserSafely(browser);
    try { fs.rmSync(sessionDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }); } catch (_) { }
  }
}

// ─── Progress Display ─────────────────────────────────────────────────────────

function progressBar(done, total, width = 30) {
  const pct = total > 0 ? done / total : 0;
  const filled = Math.round(pct * width);
  return C.green + '█'.repeat(filled) + C.dim + '░'.repeat(width - filled) + C.reset +
    ' ' + c(`${done}/${total}`, C.bold) + c(` (${(pct * 100).toFixed(0)}%)`, C.dim);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const config = loadConfig();
  const delayMs = parseInt(opts.delay, 10);
  const concurrency = config.concurrency;
  const shard = Math.max(1, parseInt(opts.shard, 10) || 1);
  const shards = Math.max(1, parseInt(opts.shards, 10) || 1);

  const seedTargets = config.targets.length > 0 ? config.targets : ['https://snippetsx.com/'];
  const requestedUsers = opts.users ? parseInt(opts.users, 10) : null;
  const cyclesExplicit = program.getOptionValueSource('cycles') === 'cli';
  const defaultUsers = !requestedUsers && !cyclesExplicit && config.defaultUsers
    ? Number(config.defaultUsers)
    : null;
  const totalVisits = Math.max(
    1,
    requestedUsers || defaultUsers || (parseInt(opts.cycles, 10) * seedTargets.length)
  );

  const useDynamic = !opts.url && config.dynamicTargets?.enabled;
  let visitUrls = [];
  if (opts.url) {
    visitUrls = Array.from({ length: totalVisits }, () => opts.url);
  } else if (useDynamic) {
    process.stdout.write(c('\n  Discovering & generating unique dynamic URLs... ', C.dim));
    visitUrls = await buildUniqueDynamicTargets({
      baseUrl: config.dynamicTargets.baseUrl || seedTargets[0],
      totalVisits,
      seedTargets,
      includeSitemaps: config.dynamicTargets.includeSitemaps !== false,
      shard,
      shards,
    });
    console.log(c(`✅ ${new Set(visitUrls).size} unique URLs ready`, C.green));
  } else {
    const uniqueSeeds = [...new Set(seedTargets)];
    const offset = uniqueSeeds.length > 0 ? ((shard - 1) * 3) % uniqueSeeds.length : 0;
    const rotated = [...uniqueSeeds.slice(offset), ...uniqueSeeds.slice(0, offset)];
    while (visitUrls.length < totalVisits) {
      const round = [...rotated].sort(() => Math.random() - 0.5);
      visitUrls.push(...round);
    }
    visitUrls = visitUrls.slice(0, totalVisits);
  }

  const progressEvery = Math.min(totalVisits, Math.max(concurrency * 2, 10));
  const countryWeights = normalizeCountryWeights(config.targetCountry || ['US', 'GB', 'IN'], config.countryWeights);
  const allowedCountries = Object.keys(countryWeights);
  const weightStr = allowedCountries
    .map((cc) => `${cc}:${Math.round(countryWeights[cc] * 100)}%`)
    .join(' ');

  const retCfg = config.returningUsers || {};
  const returningEnabled = retCfg.enabled !== false && (retCfg.ratio ?? 0.35) > 0;
  const returningRatio = Math.max(0, Math.min(1, retCfg.ratio ?? 0.35));
  const minReturnGapMs = retCfg.minReturnGapMs ?? 1800000;
  const allowEarlyReturnForTesting = retCfg.allowEarlyReturnForTesting !== false;
  const maxVisitsPerVisitor = retCfg.maxVisitsPerVisitor || 8;
  const seedThreshold = Math.min(
    retCfg.intraRunSeedThreshold || 30,
    Math.max(2, Math.floor(totalVisits * 0.35))
  );
  const proxyStrategy = retCfg.proxyStrategy || 'prefer_stored';

  const sessionsDir = path.resolve(config.sessionsDir || './sessions');
  const proxyStorePath = config.proxyPool?.storePath
    ? path.resolve(config.proxyPool.storePath)
    : path.join(sessionsDir, 'proxy-store.json');
  const proxyStore = new ProxyStore(proxyStorePath, {
    maxStored: config.proxyPool?.maxStored || 1000,
  });
  const visitorStore = new VisitorStore(sessionsDir, {
    maxStoredVisitors: retCfg.maxStoredVisitors || 5000,
  });

  // ── Header ────────────────────────────────────────────────────────────────
  console.log(c('╔' + '═'.repeat(W - 2) + '╗', C.blue));
  console.log(c('║  🚀  TRAFFIC FLOOD — YOUR SITE ONLY                                           ║', C.blue, C.bold));
  console.log(c('╚' + '═'.repeat(W - 2) + '╝', C.blue));
  console.log('');
  console.log(c(`  Sample URLs : `, C.dim) + visitUrls.slice(0, 3).join(', ') + (visitUrls.length > 3 ? ` (+${visitUrls.length - 3} more)` : ''));
  console.log(c(`  Unique URLs : `, C.dim) + c(new Set(visitUrls).size, C.bold, C.cyan) + (shards > 1 ? c(` (shard ${shard}/${shards})`, C.dim) : ''));
  console.log(c(`  Geo weights : `, C.dim) + c(weightStr, C.bold, C.cyan));
  console.log(c(`  Referrers   : `, C.dim) + c(config.ga4Evasion?.referrerMode || 'mixed', C.bold, C.cyan));
  const minEngSec = Math.round((config.ga4Evasion?.minSessionDuration || 500000) / 1000);
  const maxEngSec = Math.round((config.ga4Evasion?.maxSessionDuration || 540000) / 1000);
  const bouncePct = Math.round((config.ga4Evasion?.bounceRate ?? 0.04) * 100);
  console.log(c(`  Engagement  : `, C.dim) + c(`${minEngSec}s–${maxEngSec}s target (${bouncePct}% bounce)`, C.bold, C.cyan));
  console.log(c(`  Returning   : `, C.dim) + c(returningEnabled ? `${Math.round(returningRatio * 100)}% (${proxyStrategy})` : 'off', C.bold, C.cyan));
  console.log(c(`  Concurrency : `, C.dim) + c(concurrency, C.bold, C.cyan) + c(' parallel browsers (continuous queue)', C.dim));
  console.log(c(`  Total visits: `, C.dim) + c(totalVisits, C.bold, C.yellow));
  const staggerMs = Number.isFinite(delayMs) ? `${config.staggerDelayMs || 800}ms (wave delay ${delayMs}ms)` : `${config.staggerDelayMs || 800}ms`;
  console.log(c(`  Stagger     : `, C.dim) + c(staggerMs, C.dim));
  console.log('');
  console.log(c('  ⚠️  Only run this on your own site!', C.yellow));
  console.log(c('  ℹ️  Each browser visit = 1 unique session in analytics', C.dim));
  console.log(hr());

  // ── Load Persistent Proxy & Visitor Stores ────────────────────────────────
  const targetHost = (() => {
    try { return new URL(visitUrls[0]).hostname; } catch (_) { return 'snippetsx.com'; }
  })();
  const directGeo = await detectDirectGeo();
  const proxyGeoMap = new Map();
  await Promise.all([proxyStore.load(proxyGeoMap), visitorStore.load()]);
  const initialStoredVisitors = visitorStore.size();
  console.log(c(
    `\n  Loaded persistent state: ${proxyStore.size()} stored proxies, ${initialStoredVisitors} saved visitors`,
    C.cyan
  ));

  const desiredPerCountry = {};
  const minLivePerCountry = {};
  for (const cc of allowedCountries) {
    desiredPerCountry[cc] = Math.max(12, Math.round(countryWeights[cc] * 55));
    const cfgMin = config.proxyPool?.minLivePerCountry?.[cc];
    minLivePerCountry[cc] = Number(cfgMin) > 0
      ? Number(cfgMin)
      : Math.max(4, Math.round(desiredPerCountry[cc] * 0.45));
  }

  let workingByCountry = new Map();
  const candidatesByCountry = new Map();
  const testedCandidates = new Set();

  const mergeVerifiedPools = (verifiedMap) => {
    for (const [cc, entries] of verifiedMap.entries()) {
      const existing = workingByCountry.get(cc) || [];
      const seen = new Set(existing.map((e) => e.url));
      for (const entry of entries) {
        if (!seen.has(entry.url)) {
          existing.push(entry);
          seen.add(entry.url);
        }
      }
      existing.sort((a, b) => Number(b.gaTunnelOk) - Number(a.gaTunnelOk));
      workingByCountry.set(cc, existing);
    }
    proxyStore.upsertVerified(verifiedMap, proxyGeoMap);
  };

  const formatPoolCounts = () => allowedCountries
    .map((cc) => `${cc}:${(workingByCountry.get(cc) || []).length}`)
    .join(' ');
  const totalLive = () => [...workingByCountry.values()].reduce((s, arr) => s + arr.length, 0);

  // 1) Re-verify stored proxies first so healthy IPs persist across runs
  const storedPoolUrls = proxyStore.getStoredPoolUrls(allowedCountries);
  const storedTotal = [...storedPoolUrls.values()].reduce((s, arr) => s + arr.length, 0);
  if (storedTotal > 0) {
    process.stdout.write(c(`  Re-verifying ${storedTotal} stored proxies to ${targetHost}... `, C.dim));
    const verifiedStored = await verifyCountryProxyPools(storedPoolUrls, targetHost, proxyGeoMap, {
      desiredPerCountry,
      samplePerCountry: 250,
      batchSize: 60,
      allowedCountries,
      excludeUrls: testedCandidates,
    });
    const liveStoredSet = new Set();
    for (const list of verifiedStored.values()) {
      for (const entry of list) liveStoredSet.add(entry.url);
    }
    for (const urlChecked of testedCandidates) {
      if (!liveStoredSet.has(urlChecked)) proxyStore.recordFailure(urlChecked);
    }
    mergeVerifiedPools(verifiedStored);
    console.log(c(`${totalLive()} live from store (${formatPoolCounts()})`, totalLive() > 0 ? C.green : C.yellow));
  }

  // 2) Fetch fresh public candidates for any country below minLivePerCountry (or --refresh-proxies)
  const deficitCountries = opts.refreshProxies
    ? [...allowedCountries]
    : allowedCountries.filter((cc) => (workingByCountry.get(cc) || []).length < minLivePerCountry[cc]);

  if (deficitCountries.length > 0 || totalLive() === 0) {
    const fetchCountries = deficitCountries.length > 0 ? deficitCountries : allowedCountries;
    process.stdout.write(c(`  Fetching fresh country proxies (${fetchCountries.join(', ')})... `, C.dim));
    const freshCandidates = await fetchCountryProxyCandidates(fetchCountries);
    for (const [cc, urls] of freshCandidates.entries()) {
      candidatesByCountry.set(cc, urls);
    }
    const candidateSummary = fetchCountries
      .map((cc) => `${cc}:${(candidatesByCountry.get(cc) || []).length}`)
      .join(' ');
    console.log(c(`✅ ${candidateSummary} (exit: ${directGeo.countryCode})`, C.green));

    process.stdout.write(c(`  Verifying fresh TLS tunnels to ${targetHost} & GA4... `, C.dim));
    const verifiedFresh = await verifyCountryProxyPools(freshCandidates, targetHost, proxyGeoMap, {
      desiredPerCountry,
      samplePerCountry: 600,
      allowedCountries: fetchCountries,
      excludeUrls: testedCandidates,
    });
    mergeVerifiedPools(verifiedFresh);
    console.log(c(`${totalLive()} live total (${formatPoolCounts()})`, totalLive() > 0 ? C.green : C.yellow));
  } else {
    console.log(c(`  Using stored verified proxy pool (${totalLive()} live: ${formatPoolCounts()})`, C.green));
  }

  await proxyStore.flush().catch(() => { });

  let refreshPromise = null;
  const lastRefreshByCountry = new Map(allowedCountries.map((cc) => [cc, Date.now()]));
  async function refreshPoolsIfLow(targetCC = null) {
    const now = Date.now();
    const candidatesToCheck = targetCC ? [targetCC] : allowedCountries;
    const lowCountries = candidatesToCheck.filter((cc) => {
      const liveCount = (workingByCountry.get(cc) || []).length;
      const cooldown = liveCount === 0 ? 180000 : 60000;
      return liveCount < 3 && (now - (lastRefreshByCountry.get(cc) || 0)) >= cooldown;
    });
    if (lowCountries.length === 0) return;
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      try {
        const ts = Date.now();
        lowCountries.forEach((cc) => lastRefreshByCountry.set(cc, ts));
        process.stdout.write(c(`  Refreshing proxy pools (${lowCountries.join(', ')})... `, C.dim));
        const fresh = await fetchCountryProxyCandidates(lowCountries);
        const lowMap = new Map();
        for (const cc of lowCountries) {
          const prev = candidatesByCountry.get(cc) || [];
          const merged = [...new Set([...(fresh.get(cc) || []), ...prev])];
          candidatesByCountry.set(cc, merged);
          lowMap.set(cc, merged);
        }
        const verified = await verifyCountryProxyPools(lowMap, targetHost, proxyGeoMap, {
          desiredPerCountry,
          samplePerCountry: 450,
          allowedCountries: lowCountries,
          excludeUrls: testedCandidates,
        });
        mergeVerifiedPools(verified);
        await proxyStore.flush().catch(() => { });
        console.log(c(`${totalLive()} live (${formatPoolCounts()})`, totalLive() > 0 ? C.green : C.yellow));
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  }

  function pruneDeadProxy(proxyUrl) {
    for (const [cc, entries] of workingByCountry.entries()) {
      workingByCountry.set(cc, entries.filter((e) => e.url !== proxyUrl));
    }
    for (const [cc, urls] of candidatesByCountry.entries()) {
      candidatesByCountry.set(cc, urls.filter((u) => u !== proxyUrl));
    }
  }

  const activeProxyUrls = new Set();
  const inFlightVisitorIds = new Set();

  function pickProxyForVisit(desiredCountry, excludedUrls, returningVisitor = null) {
    const countryList = workingByCountry.get(desiredCountry) || [];

    if (returningVisitor && returningVisitor.preferredProxyUrl) {
      const prefUrl = returningVisitor.preferredProxyUrl;
      if (proxyStrategy === 'prefer_stored') {
        const match = countryList.find(
          (e) => e.url === prefUrl && !excludedUrls.has(e.url) && (!activeProxyUrls.has(e.url) || countryList.length <= 1)
        );
        if (match) return match;
      }
    }

    const pickFromList = (list, avoidUrl = null) => {
      let avail = (list || []).filter((e) => !excludedUrls.has(e.url));
      if (!avail.length) return null;

      if (avoidUrl) {
        const others = avail.filter((e) => e.url !== avoidUrl);
        if (others.length > 0) avail = others;
      }

      const idle = avail.filter((e) => !activeProxyUrls.has(e.url));
      if (idle.length > 0) avail = idle;

      const gaCapable = avail.filter((e) => e.gaTunnelOk);
      const pool = gaCapable.length > 0 ? gaCapable : avail;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const avoidSameProxy = returningVisitor && proxyStrategy === 'rotate_country'
      ? returningVisitor.preferredProxyUrl
      : null;

    const primary = pickFromList(countryList, avoidSameProxy);
    if (primary) return primary;

    const nonEmpty = allowedCountries.filter((cc) =>
      cc !== desiredCountry && (workingByCountry.get(cc) || []).some((e) => !excludedUrls.has(e.url))
    );
    if (nonEmpty.length === 0) return null;
    const altCountry = pickWeightedCountry(countryWeights, nonEmpty);
    return pickFromList(workingByCountry.get(altCountry), avoidSameProxy);
  }

  // ── Analytics tip ─────────────────────────────────────────────────────────
  console.log(c('\n  📊 WHERE TO SEE THE SPIKE:', C.bold, C.yellow));
  console.log(c('     Vercel:           vercel.com/dashboard → your project → Analytics tab', C.white));
  console.log(c('     Google Analytics: analytics.google.com → Reports → Realtime', C.white));
  console.log(c('     Cloudflare:       dash.cloudflare.com → Analytics & Logs', C.white));
  console.log('');

  // ── Run continuous queue (zero wave-barrier idle gaps) ──────────────────
  let totalSuccess = 0;
  let totalFailed = 0;
  let totalCompleted = 0;
  const allResults = [];
  const runStart = Date.now();
  const fallbackTargets = seedTargets.filter((u) => !u.includes('/auth'));

  console.log(hr('─'));
  const targetModeLabel = opts.url
    ? 'custom target URL'
    : (useDynamic ? 'unique dynamic URLs' : `${new Set(visitUrls).size} indexed target URLs`);
  console.log(c(`  Launching ${totalVisits} browsers across ${concurrency} concurrent slots on ${targetModeLabel}...`, C.bold, C.cyan));

  const queue = new PQueue({ concurrency });
  const maxRuntimeMin = opts.maxRuntimeMinutes ? parseFloat(opts.maxRuntimeMinutes) : 0;
  const deadlineMs = Number.isFinite(maxRuntimeMin) && maxRuntimeMin > 0
    ? runStart + maxRuntimeMin * 60 * 1000
    : null;
  let stoppedForDeadline = false;
  let deadlineTimer = null;

  if (deadlineMs) {
    deadlineTimer = setTimeout(() => {
      stoppedForDeadline = true;
      queue.clear();
      console.log(c(`\n  ⏱️  Reached ${maxRuntimeMin}m runtime budget — draining active browsers cleanly...`, C.yellow));
    }, Math.max(100, deadlineMs - Date.now()));
    if (typeof deadlineTimer.unref === 'function') deadlineTimer.unref();
  }

  for (let i = 0; i < visitUrls.length; i++) {
    const url = visitUrls[i];
    const visitNum = i + 1;

    queue.add(async () => {
      if (stoppedForDeadline || (deadlineMs && Date.now() >= deadlineMs)) {
        stoppedForDeadline = true;
        queue.clear();
        return;
      }
      let returningVisitor = null;
      let chosenUrl = url;

      try {
        if (config.staggeredStart !== false) {
          await new Promise((r) => setTimeout(r, Math.random() * (config.staggerDelayMs || 800)));
        }

        const poolReady = initialStoredVisitors > 0 || visitorStore.size() >= seedThreshold;
        if (returningEnabled && poolReady && Math.random() < returningRatio) {
          const picked = await visitorStore.pickReturningVisitor({
            allowedCountries,
            inFlightIds: inFlightVisitorIds,
            minReturnGapMs,
            allowEarlyReturnForTesting,
            maxVisitsPerVisitor,
          });
          if (picked) {
            returningVisitor = picked.visitor;
            inFlightVisitorIds.add(returningVisitor.visitorId);
            chosenUrl = pickDistinctUrlForVisitor(url, returningVisitor, visitUrls, fallbackTargets);
          }
        }

        const desiredCountry = returningVisitor?.countryCode || pickWeightedCountry(countryWeights);
        const triedProxies = new Set();
        let result;
        let attempts = 0;
        const maxAttempts = 4;

        try {
          while (attempts < maxAttempts) {
            attempts++;
            const isLastAttempt = attempts === maxAttempts;

            if (!isLastAttempt && (workingByCountry.get(desiredCountry) || []).length === 0) {
              await refreshPoolsIfLow(desiredCountry);
            }

            const proxyEntry = !isLastAttempt ? pickProxyForVisit(desiredCountry, triedProxies, returningVisitor) : null;
            if (proxyEntry) {
              triedProxies.add(proxyEntry.url);
              activeProxyUrls.add(proxyEntry.url);
            }

            let geo = directGeo;
            if (proxyEntry) {
              try {
                const host = new URL(proxyEntry.url).hostname;
                geo = proxyGeoMap.get(host) || { countryCode: proxyEntry.country };
              } catch (_) {
                geo = { countryCode: proxyEntry.country };
              }
            }

            try {
              result = await singleVisit(
                chosenUrl,
                config,
                visitNum,
                Math.ceil(visitNum / progressEvery),
                proxyEntry,
                geo,
                fallbackTargets,
                { returningVisitor, visitorStore }
              );
            } finally {
              if (proxyEntry) activeProxyUrls.delete(proxyEntry.url);
            }
            result.attempt = attempts;

            if (result.status === 'success') {
              if (proxyEntry) {
                const gaHit = result.ga4Hits > 0 || result.visitorSaved;
                proxyStore.recordSuccess(proxyEntry.url, geo, { gaHit });
                if (gaHit) proxyEntry.gaTunnelOk = true;
              }
              break;
            } else if (proxyEntry) {
              pruneDeadProxy(proxyEntry.url);
              proxyStore.recordFailure(proxyEntry.url);
            }
          }
        } finally {
          if (returningVisitor) inFlightVisitorIds.delete(returningVisitor.visitorId);
        }

        allResults.push(result);
        totalCompleted++;

        if (totalCompleted % 5 === 0) {
          proxyStore.flush().catch(() => { });
        }

        if (result.status === 'success') {
          totalSuccess++;
          const hits = result.ga4Hits > 0 ? c(` GA4:${result.ga4Hits}✓`, C.cyan) : c(` GA4:?`, C.yellow);
          const durSec = `${Math.round((result.totalMs || 0) / 1000)}s`;
          const userTag = result.isReturning ? `ret#${result.visitCount || 2}` : 'new';
          const meta = c(` [${result.persona || 'reader'} ${result.pagesVisited || 1}p ${result.device || 'desktop'} ${result.source || 'direct'} ${userTag} ${result.country || ''} ${durSec}]`, C.dim);
          const px = result.proxyUrl ? c(` [proxy]`, C.dim) : '';
          const retryStr = attempts > 1 ? c(` (try ${attempts})`, C.dim) : '';
          process.stdout.write(c(`    [${visitNum}] ${chosenUrl.replace(/^https?:\/\//, '').slice(0, 38)} ✓`, C.green) + hits + meta + px + retryStr + '\n');
        } else {
          totalFailed++;
          process.stdout.write(c(`    [${visitNum}] ${chosenUrl.replace(/^https?:\/\//, '').slice(0, 38)} ✗ ${result.error}\n`, C.red));
        }

        if (totalCompleted % progressEvery === 0 || totalCompleted === totalVisits) {
          console.log('  Progress: ' + progressBar(totalCompleted, totalVisits) + c(` (${totalSuccess}✓ ${totalFailed}✗)`, C.dim));
        }
      } catch (err) {
        if (returningVisitor) inFlightVisitorIds.delete(returningVisitor.visitorId);
        totalCompleted++;
        totalFailed++;
        const errMsg = formatErr(err);
        allResults.push({ status: 'failure', url: chosenUrl, error: errMsg, attempt: 1 });
        process.stdout.write(c(`    [${visitNum}] ${chosenUrl.replace(/^https?:\/\//, '').slice(0, 38)} ✗ ${errMsg}\n`, C.red));
      }
    });
  }

  await queue.onIdle();
  if (deadlineTimer) clearTimeout(deadlineTimer);
  await proxyStore.flush(true).catch(() => { });

  // ── Final Summary ─────────────────────────────────────────────────────────
  const totalMs = Date.now() - runStart;
  const loadResults = allResults.filter((r) => r.loadMs);
  const avgLoadMs = loadResults.length > 0
    ? loadResults.reduce((sum, r) => sum + r.loadMs, 0) / loadResults.length
    : 0;
  const okResults = allResults.filter((r) => r.status === 'success');
  const countryStats = okResults.reduce((acc, r) => {
    const cc = r.country || 'unknown';
    acc[cc] = (acc[cc] || 0) + 1;
    return acc;
  }, {});
  const sourceStats = okResults.reduce((acc, r) => {
    const src = r.source || 'direct';
    acc[src] = (acc[src] || 0) + 1;
    return acc;
  }, {});
  const userTypeStats = okResults.reduce((acc, r) => {
    const key = r.isReturning ? 'returning' : 'new';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, { new: 0, returning: 0 });
  const uniqueUrls = new Set(okResults.map((r) => r.url)).size;
  const bouncedCount = okResults.filter((r) => r.bounced).length;
  const bounceRateActual = okResults.length > 0 ? Number(((bouncedCount / okResults.length) * 100).toFixed(1)) : 0;
  const avgSessionSec = okResults.length > 0
    ? Math.round(okResults.reduce((sum, r) => sum + (r.totalMs || 0), 0) / okResults.length / 1000)
    : 0;

  console.log('\n' + hr('═'));
  console.log(c('  ✅ FLOOD COMPLETE', C.bold, C.green));
  console.log(hr('═'));
  console.log(c(`  Total visits sent  : `, C.dim) + c(totalVisits, C.bold, C.white));
  console.log(c(`  Successful         : `, C.dim) + c(totalSuccess, C.bold, C.green));
  console.log(c(`  Failed             : `, C.dim) + c(totalFailed, C.bold, totalFailed > 0 ? C.red : C.dim));
  console.log(c(`  User types         : `, C.dim) + c(JSON.stringify(userTypeStats), C.cyan));
  console.log(c(`  Bounce rate        : `, C.dim) + c(`${bounceRateActual}% (${bouncedCount}/${okResults.length})`, C.cyan));
  console.log(c(`  Avg session time   : `, C.dim) + c(`${avgSessionSec}s (~${(avgSessionSec / 60).toFixed(1)} min)`, C.cyan));
  console.log(c(`  Unique URLs hit    : `, C.dim) + c(uniqueUrls, C.bold, C.cyan));
  console.log(c(`  Countries          : `, C.dim) + c(JSON.stringify(countryStats), C.cyan));
  console.log(c(`  Sources            : `, C.dim) + c(JSON.stringify(sourceStats), C.cyan));
  console.log(c(`  Proxy store        : `, C.dim) + c(`${proxyStore.size()} saved (${JSON.stringify(proxyStore.getSummaryCounts(allowedCountries))})`, C.cyan));
  console.log(c(`  Visitor store      : `, C.dim) + c(`${visitorStore.size()} saved (${JSON.stringify(visitorStore.getCountryCounts())})`, C.cyan));
  console.log(c(`  Avg page load      : `, C.dim) + c(`${Math.round(avgLoadMs)}ms`, C.cyan));
  console.log(c(`  Total time         : `, C.dim) + c(`${(totalMs / 1000).toFixed(1)}s`, C.cyan));
  const successRatePct = totalVisits > 0 ? ((totalSuccess / totalVisits) * 100).toFixed(1) : '0.0';
  console.log(c(`  Success rate       : `, C.dim) + c(`${successRatePct}%`, C.bold, C.green));
  console.log('');
  console.log(c('  📊 Check your analytics now — you should see a spike!', C.yellow, C.bold));
  console.log(c('     Vercel:           vercel.com → your project → Analytics', C.dim));
  console.log(c('     Google Analytics: analytics.google.com → Reports → Realtime', C.dim));
  console.log(hr('═') + '\n');

  const outPath = path.join('./metrics', `flood_${Date.now()}.json`);
  fs.mkdirSync('./metrics', { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        summary: {
          totalVisits,
          totalSuccess,
          totalFailed,
          uniqueUrls,
          bounceRateActual,
          avgSessionSec,
          countryStats,
          sourceStats,
          userTypeStats,
          avgLoadMs,
          totalMs,
        },
        results: allResults,
      },
      null,
      2
    )
  );
  console.log(c(`  Results saved to: ${outPath}`, C.dim) + '\n');
}

main().catch((err) => {
  console.error('\x1b[31m✗ Fatal:\x1b[0m', formatErr(err));
  process.exit(1);
});
