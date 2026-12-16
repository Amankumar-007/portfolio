/* eslint-env node */
'use strict';

/**
 * proxy.js — Fetch, verify, and store live proxies
 *
 * Usage:
 *   node proxy.js                # fetch and list all candidate proxies
 *   node proxy.js --test         # test proxies against snippetsx.com + GA4 and save to proxy store
 *   node proxy.js --stored       # show proxies currently persisted in proxy-store.json
 *   node proxy.js --stored --test# re-verify stored proxies and prune dead ones
 *   node proxy.js --count        # show candidate and stored counts
 */

const path = require('path');
const {
  getCountryCodes,
  fetchCountryProxyCandidates,
  checkProxyTunnel,
  resolveProxyGeos,
} = require('./core/proxy-pool');
const { ProxyStore } = require('./core/proxy-store');

// ─── Terminal Colors ──────────────────────────────────────────────────────────
const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', cyan: '\x1b[36m', white: '\x1b[37m',
};
const c = (s, ...codes) => codes.join('') + String(s) + C.reset;
const W = Math.min(process.stdout.columns || 100, 110);
const hr = (ch = '─') => C.dim + ch.repeat(W) + C.reset;

const args = process.argv.slice(2);
const TEST_MODE = args.includes('--test');
const COUNT_ONLY = args.includes('--count');
const STORED_MODE = args.includes('--stored');
const TEST_HOST = 'snippetsx.com';
const TEST_TIMEOUT = 3500;

let targetCountry = 'all';
let storePath = './sessions/proxy-store.json';
let maxStored = 1000;
try {
  const cfg = require('./config.json');
  if (cfg.targetCountry) targetCountry = cfg.targetCountry;
  const sessionsDir = cfg.sessionsDir || './sessions';
  storePath = cfg.proxyPool?.storePath || path.join(sessionsDir, 'proxy-store.json');
  if (cfg.proxyPool?.maxStored) maxStored = cfg.proxyPool.maxStored;
} catch (_) {}

// ─── Proxy Sources ────────────────────────────────────────────────────────────
async function fetchProxies() {
  const countries = getCountryCodes(targetCountry);
  const byCountry = await fetchCountryProxyCandidates(countries);
  const results = [];
  for (const [cc, list] of byCountry.entries()) {
    results.push({ name: `Country ${cc}`, country: cc, proxies: list, error: null });
  }
  return results;
}

// ─── Test a single proxy ──────────────────────────────────────────────────────
async function testProxy(proxy) {
  const proxyUrl = proxy.includes('://') ? proxy : `http://${proxy}`;
  const start = Date.now();
  const alive = await checkProxyTunnel(proxyUrl, TEST_HOST, TEST_TIMEOUT, '/robots.txt');
  const latency = alive ? Date.now() - start : null;
  const gaTunnelOk = alive ? await checkProxyTunnel(proxyUrl, 'www.google-analytics.com', 3000, null) : false;
  return { proxyUrl, alive, latency, gaTunnelOk };
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const countries = getCountryCodes(targetCountry);
  const allowedCountries = countries.includes('ALL') ? null : countries;
  const proxyStore = new ProxyStore(storePath, { maxStored });
  const geoMap = new Map();
  await proxyStore.load(geoMap);

  console.log('\n' + hr('═'));
  console.log(c('  🌐  PROXY STORE & LIST VIEWER', C.bold, C.cyan));
  console.log(hr('═'));
  console.log(c(`  Stored proxies : `, C.dim) + c(`${proxyStore.size()} (${JSON.stringify(proxyStore.getSummaryCounts(allowedCountries))})`, C.cyan));

  if (STORED_MODE && !TEST_MODE) {
    const entries = proxyStore.listEntries(allowedCountries);
    console.log('');
    console.log(c('  #'.padEnd(6) + 'CC'.padEnd(5) + 'PROXY'.padEnd(32) + 'GA4'.padEnd(6) + 'OK/FAIL'.padEnd(10), C.bold, C.white));
    console.log(hr('─'));
    entries.forEach((e, i) => {
      const num = String(i + 1).padEnd(6);
      const cc = String(e.country).padEnd(5);
      const urlStr = e.url.padEnd(32);
      const ga = (e.gaTunnelOk ? 'yes' : 'no').padEnd(6);
      const ratio = `${e.successCount || 0}/${e.failCount || 0}`.padEnd(10);
      console.log(c(num, C.dim) + c(cc, C.yellow) + c(urlStr, i % 2 === 0 ? C.cyan : C.white) + c(ga, e.gaTunnelOk ? C.green : C.dim) + c(ratio, C.dim));
    });
    console.log(hr('─'));
    console.log(c(`\n  Tip: Re-test stored proxies & prune dead entries with:`, C.dim));
    console.log(c('       node proxy.js --stored --test\n', C.cyan));
    return;
  }

  let allEntries = [];
  if (STORED_MODE) {
    const storedEntries = proxyStore.listEntries(allowedCountries);
    allEntries = storedEntries.map((e) => ({ proxyUrl: e.url, country: e.country }));
    console.log(c(`\n  Testing ${allEntries.length} stored proxies from ${proxyStore.storePath}...`, C.dim));
  } else {
    process.stdout.write(c('\n  Fetching proxies from all sources...', C.dim));
    const sourceResults = await fetchProxies();
    console.log(c(' Done!\n', C.green));

    const urlToCountry = new Map();
    for (const { name, country, proxies, error } of sourceResults) {
      if (error) {
        console.log(c(`  ✗ ${name}: ${error}`, C.red));
      } else {
        console.log(c(`  ✔ ${name}`, C.green) + c(` → ${proxies.length} proxies`, C.dim));
        for (const p of proxies) {
          if (!urlToCountry.has(p)) urlToCountry.set(p, country);
        }
      }
    }
    allEntries = [...urlToCountry.entries()].map(([proxyUrl, country]) => ({ proxyUrl, country }));
  }

  console.log('');
  console.log(hr());
  console.log(c(`  Total unique proxies: `, C.dim) + c(allEntries.length, C.bold, C.white));
  console.log(hr());

  if (COUNT_ONLY) {
    console.log('');
    return;
  }

  if (TEST_MODE) {
    console.log(c(`\n  Testing each proxy TLS tunnel to ${TEST_HOST}:443 + GA4 (timeout ${TEST_TIMEOUT}ms)...`, C.yellow));
    console.log(c('  Alive proxies are saved automatically into proxy-store.json.\n', C.dim));

    const BATCH = 40;
    let alive = 0;
    let dead = 0;
    const aliveEntries = [];

    for (let i = 0; i < allEntries.length; i += BATCH) {
      const batch = allEntries.slice(i, i + BATCH);
      const results = await Promise.all(batch.map((item) => testProxy(item.proxyUrl)));

      results.forEach((r, idx) => {
        const taggedCountry = batch[idx].country;
        if (r.alive) {
          alive++;
          aliveEntries.push({ url: r.proxyUrl, country: taggedCountry, gaTunnelOk: r.gaTunnelOk });
          const gaLabel = r.gaTunnelOk ? c(' [GA4]', C.cyan) : '';
          console.log(c(`  ✅ ${r.proxyUrl.padEnd(32)}`, C.green) + c(` ${r.latency}ms`, C.cyan) + gaLabel);
        } else {
          dead++;
          if (STORED_MODE) proxyStore.recordFailure(r.proxyUrl);
          process.stdout.write(c('.', C.dim));
        }
      });

      process.stdout.write(`\r  Tested ${i + batch.length}/${allEntries.length} — ${c(alive + ' alive', C.green)} / ${c(dead + ' dead', C.red)}  `);
    }

    if (aliveEntries.length > 0) {
      await resolveProxyGeos(aliveEntries.map((e) => e.url), geoMap);
      const byCountry = new Map();
      for (const entry of aliveEntries) {
        let country = entry.country;
        try {
          const host = new URL(entry.url).hostname;
          if (geoMap.get(host)?.countryCode) country = geoMap.get(host).countryCode;
        } catch (_) {}
        if (!byCountry.has(country)) byCountry.set(country, []);
        byCountry.get(country).push({ ...entry, country });
      }
      proxyStore.upsertVerified(byCountry, geoMap);
    }
    await proxyStore.flush(true);

    console.log('\n');
    console.log(hr());
    console.log(c('  TEST RESULTS:', C.bold));
    console.log(c('  Alive proxies : ', C.dim) + c(alive, C.bold, C.green));
    console.log(c('  Dead proxies  : ', C.dim) + c(dead, C.bold, C.red));
    console.log(c('  Stored pool   : ', C.dim) + c(`${proxyStore.size()} saved -> ${proxyStore.storePath}`, C.cyan));
    console.log(hr());
  } else {
    const allProxies = allEntries.map((e) => e.proxyUrl);
    console.log('');
    console.log(c('  #'.padEnd(6) + 'PROXY'.padEnd(25) + 'PORT'.padEnd(8) + 'PROTOCOL', C.bold, C.white));
    console.log(hr('─'));

    allProxies.forEach((proxy, i) => {
      let proto = 'HTTP';
      let hostPort = proxy;
      try {
        const u = new URL(proxy);
        proto = u.protocol.replace(':', '').toUpperCase();
        hostPort = `${u.hostname}:${u.port}`;
      } catch (_) {}
      const [host, port] = hostPort.split(':');
      const num = String(i + 1).padEnd(6);
      const hostStr = (host || proxy).padEnd(25);
      const portStr = (port || '?').padEnd(8);

      if (i % 2 === 0) {
        console.log(c(num, C.dim) + c(hostStr, C.cyan) + c(portStr, C.yellow) + c(proto, C.dim));
      } else {
        console.log(c(num, C.dim) + c(hostStr, C.white) + c(portStr, C.yellow) + c(proto, C.dim));
      }
    });

    console.log(hr('─'));
    console.log(c(`\n  Total: ${allProxies.length} proxies listed above.`, C.bold, C.white));
    console.log(c('  Tip: Run with --test flag to verify and save live proxies to proxy-store.json:', C.dim));
    console.log(c('       node proxy.js --test\n', C.cyan));
  }
}

main().catch((err) => {
  console.error(c('\n✗ Error: ' + err.message, C.red));
  process.exit(1);
});
