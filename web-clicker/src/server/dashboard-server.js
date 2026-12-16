#!/usr/bin/env node
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const dotenv = require('dotenv');
const { checkHttpProxyConnect } = require('../proxy/health-check');
const { parseProxyLine } = require('../proxy/proxy-manager');

const WEB_CLICKER_DIR = path.resolve(__dirname, '..', '..');
const ENV_PATH = path.join(WEB_CLICKER_DIR, '.env');
if (fs.existsSync(ENV_PATH)) {
  dotenv.config({ path: ENV_PATH, quiet: true });
}

const CONFIG_PATH = path.join(WEB_CLICKER_DIR, 'config.json');
const REPORTS_DIR = path.join(WEB_CLICKER_DIR, 'reports');
const SCREENSHOTS_DIR = path.join(WEB_CLICKER_DIR, 'screenshots');
const WORKFLOWS_DIR = path.join(WEB_CLICKER_DIR, 'workflows');
const TASKS_DIR = path.join(WEB_CLICKER_DIR, 'tasks');
const DEFAULT_PROXIES_PATH = path.join(WEB_CLICKER_DIR, 'proxies.txt');
const PUPPETEER_METRICS_DIR = path.resolve(WEB_CLICKER_DIR, '..', 'puppeteer-automation', 'metrics');
const DASHBOARD_DIST_DIR = path.join(WEB_CLICKER_DIR, 'dashboard', 'dist');

const PASSWORD_UNCHANGED_SENTINEL = '__UNCHANGED__';
const SESSION_COOKIE_NAME = 'wc_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const AUTH_WINDOW_MS = 60 * 1000;
const AUTH_MAX_FAILURES = 10;

const liveRuns = new Map();
const activeSessions = new Map();
const authFailures = new Map();

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-DNS-Prefetch-Control': 'off',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function isLoopbackHost(hostHeader) {
  if (!hostHeader || typeof hostHeader !== 'string') return false;
  const hostname = hostHeader.split(':')[0].toLowerCase();
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]';
}

function checkCsrfOrigin(req) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = req.headers.origin;
  if (origin) {
    try {
      const u = new URL(origin);
      return isLoopbackHost(u.host);
    } catch {
      return false;
    }
  }
  const referer = req.headers.referer;
  if (referer) {
    try {
      const u = new URL(referer);
      return isLoopbackHost(u.host);
    } catch {
      return false;
    }
  }
  return true;
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function getClientIp(req) {
  return req.socket?.remoteAddress || '127.0.0.1';
}

function isRateLimited(ip) {
  const rec = authFailures.get(ip);
  if (!rec) return false;
  if (Date.now() > rec.resetAt) {
    authFailures.delete(ip);
    return false;
  }
  return rec.count >= AUTH_MAX_FAILURES;
}

function recordAuthFailure(ip) {
  const now = Date.now();
  const rec = authFailures.get(ip);
  if (!rec || now > rec.resetAt) {
    authFailures.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
  } else {
    rec.count++;
  }
}

function clearAuthFailures(ip) {
  authFailures.delete(ip);
}

function issueSessionCookie() {
  const sid = crypto.randomBytes(32).toString('hex');
  activeSessions.set(sid, Date.now() + SESSION_TTL_MS);
  return sid;
}

function isValidSessionCookie(sid) {
  if (!sid) return false;
  const exp = activeSessions.get(sid);
  if (!exp) return false;
  if (Date.now() > exp) {
    activeSessions.delete(sid);
    return false;
  }
  return true;
}

function isValidFileName(name) {
  return typeof name === 'string' && /^[a-zA-Z0-9._-]+$/.test(name) && !name.includes('..');
}

function safeResolve(baseDir, fileName) {
  if (!isValidFileName(fileName)) {
    throw new Error(`Invalid filename: ${fileName}`);
  }
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, fileName);
  if (!target.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  return target;
}

function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        reject(new Error('Request payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function verifyRawToken(token, configured) {
  if (!token || !configured) return false;
  const a = Buffer.from(String(token), 'utf8');
  const b = Buffer.from(String(configured), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function checkAuth(req) {
  const configured = process.env.DASHBOARD_TOKEN || '';
  if (!configured) return { ok: true };

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return { ok: false, status: 429, error: 'Too many invalid authentication attempts. Wait 60s and retry.' };
  }

  const cookies = parseCookies(req.headers.cookie);
  if (isValidSessionCookie(cookies[SESSION_COOKIE_NAME])) {
    return { ok: true };
  }

  const token =
    req.headers['x-admin-token'] ||
    String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return { ok: false, status: 401, error: 'Dashboard token required' };
  if (!verifyRawToken(token, configured)) {
    recordAuthFailure(ip);
    return { ok: false, status: 403, error: 'Invalid dashboard token' };
  }
  clearAuthFailures(ip);
  return { ok: true };
}

function readRawConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return {};
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function resolveEnvString(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/\$\{([A-Z0-9_]+)\}/gi, (_, key) => process.env[key] ?? '');
}

function getProxyReadiness() {
  const cfg = readSanitizedConfig();
  const resolvedHost = resolveEnvString(cfg.proxy.host || '').trim();
  const gatewayConfigured = Boolean(resolvedHost) && !resolvedHost.includes('example-proxy-provider');
  const listData = readProxyList();
  return {
    gatewayConfigured,
    gatewayHostDisplay: gatewayConfigured ? `${resolvedHost}:${cfg.proxy.port}` : null,
    listCount: listData.entries.length,
  };
}

function readSanitizedConfig() {
  const raw = readRawConfig();
  const proxy = raw.proxy || {};
  const artifacts = raw.artifacts || {};
  const vars = raw.vars || {};
  const pwd = String(proxy.passwordTemplate || '');
  const isEnvRef = pwd.startsWith('${') && pwd.endsWith('}');

  return {
    engine: raw.engine || 'playwright',
    browserType: raw.browserType || 'chromium',
    headless: raw.headless !== false,
    deviceMix: raw.deviceMix || 'desktop',
    interactionPacing: raw.interactionPacing || 'standard',
    dwellTimeMs: Number(raw.dwellTimeMs ?? 0),
    followInternalLinks: Number(raw.followInternalLinks ?? 0),
    concurrency: Number(raw.concurrency) || 5,
    totalSessions: Number(raw.totalSessions) || 20,
    countries: Array.isArray(raw.countries) ? raw.countries.map(String) : ['US', 'IN'],
    countryWeights: raw.countryWeights || { US: 0.5, IN: 0.5 },
    sessionIsolation: raw.sessionIsolation || 'context',
    navigationTimeoutMs: Number(raw.navigationTimeoutMs) || 30000,
    actionTimeoutMs: Number(raw.actionTimeoutMs) || 15000,
    maxRetries: Number(raw.maxRetries ?? 1),
    retryDelayMs: Number(raw.retryDelayMs ?? 1000),
    staggerStartMs: Number(raw.staggerStartMs ?? 300),
    stopOnChallenge: raw.stopOnChallenge !== false,
    proxy: {
      mode: proxy.mode || 'direct',
      protocol: String(proxy.protocol || 'http'),
      host: String(proxy.host || ''),
      port: Number(proxy.port) || 7777,
      usernameTemplate: String(proxy.usernameTemplate || ''),
      hasPassword: Boolean(pwd),
      passwordPreview: !pwd ? '' : isEnvRef ? pwd : PASSWORD_UNCHANGED_SENTINEL,
      sessionPrefix: String(proxy.sessionPrefix || 'wc'),
      seed: Number(proxy.seed ?? 2026),
      listPath: String(proxy.listPath || './proxies.txt'),
      healthCheckTimeoutMs: Number(proxy.healthCheckTimeoutMs ?? 5000),
      maxFailuresBeforeQuarantine: Number(proxy.maxFailuresBeforeQuarantine ?? 2),
    },
    workflowPath: raw.workflowPath || null,
    taskPath: raw.taskPath || null,
    vars,
    artifacts: {
      reportsDir: String(artifacts.reportsDir || './reports'),
      screenshotsDir: String(artifacts.screenshotsDir || './screenshots'),
      saveScreenshots: Boolean(artifacts.saveScreenshots),
    },
  };
}

function saveConfigUpdates(payload) {
  const existing = readRawConfig();
  const existingProxy = existing.proxy || {};
  const existingArtifacts = existing.artifacts || {};
  const existingVars = existing.vars || {};
  const nextProxy = payload.proxy || {};

  let nextPassword = String(existingProxy.passwordTemplate || '');
  if (
    typeof payload.proxyPassword === 'string' &&
    payload.proxyPassword !== PASSWORD_UNCHANGED_SENTINEL
  ) {
    nextPassword = payload.proxyPassword;
  }

  const engine = ['playwright', 'puppeteer', 'mixed'].includes(payload.engine)
    ? payload.engine
    : existing.engine || 'playwright';
  const browserType = ['chromium', 'firefox', 'webkit'].includes(payload.browserType)
    ? payload.browserType
    : existing.browserType || 'chromium';
  if ((engine === 'puppeteer' || engine === 'mixed') && browserType !== 'chromium') {
    throw new Error('Puppeteer and Mixed engines only support Chromium.');
  }

  const nextConfig = {
    ...existing,
    engine,
    browserType,
    headless: payload.headless !== undefined ? Boolean(payload.headless) : existing.headless !== false,
    deviceMix: ['desktop', 'mobile', 'mixed'].includes(payload.deviceMix)
      ? payload.deviceMix
      : existing.deviceMix || 'desktop',
    interactionPacing: ['standard', 'human'].includes(payload.interactionPacing)
      ? payload.interactionPacing
      : existing.interactionPacing || 'standard',
    dwellTimeMs: Math.max(0, Math.min(30000, Number(payload.dwellTimeMs ?? existing.dwellTimeMs ?? 0))),
    followInternalLinks: Math.max(0, Math.min(5, Number(payload.followInternalLinks ?? existing.followInternalLinks ?? 0))),
    concurrency: Math.max(1, Math.min(100, Number(payload.concurrency ?? existing.concurrency ?? 5))),
    totalSessions: Math.max(1, Math.min(100000, Number(payload.totalSessions ?? existing.totalSessions ?? 20))),
    countries:
      Array.isArray(payload.countries) && payload.countries.length > 0
        ? payload.countries.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
        : existing.countries || ['US', 'IN'],
    countryWeights: payload.countryWeights || existing.countryWeights || { US: 0.5, IN: 0.5 },
    sessionIsolation: ['context', 'browser'].includes(payload.sessionIsolation)
      ? payload.sessionIsolation
      : existing.sessionIsolation || 'context',
    navigationTimeoutMs: Math.max(1000, Number(payload.navigationTimeoutMs ?? existing.navigationTimeoutMs ?? 30000)),
    actionTimeoutMs: Math.max(500, Number(payload.actionTimeoutMs ?? existing.actionTimeoutMs ?? 15000)),
    maxRetries: Math.max(0, Math.min(10, Number(payload.maxRetries ?? existing.maxRetries ?? 1))),
    retryDelayMs: Math.max(0, Number(payload.retryDelayMs ?? existing.retryDelayMs ?? 1000)),
    staggerStartMs: Math.max(0, Number(payload.staggerStartMs ?? existing.staggerStartMs ?? 300)),
    stopOnChallenge: payload.stopOnChallenge !== undefined ? Boolean(payload.stopOnChallenge) : existing.stopOnChallenge !== false,
    proxy: {
      ...existingProxy,
      mode: ['direct', 'gateway', 'list'].includes(nextProxy.mode) ? nextProxy.mode : existingProxy.mode || 'direct',
      protocol: String(nextProxy.protocol || existingProxy.protocol || 'http'),
      host: String(nextProxy.host ?? existingProxy.host ?? ''),
      port: Math.max(1, Math.min(65535, Number(nextProxy.port ?? existingProxy.port ?? 7777))),
      usernameTemplate: String(nextProxy.usernameTemplate ?? existingProxy.usernameTemplate ?? ''),
      passwordTemplate: nextPassword,
      sessionPrefix: String(nextProxy.sessionPrefix ?? existingProxy.sessionPrefix ?? 'wc'),
      seed: Number(nextProxy.seed ?? existingProxy.seed ?? 2026),
      listPath: String(nextProxy.listPath ?? existingProxy.listPath ?? './proxies.txt'),
      healthCheckTimeoutMs: Number(nextProxy.healthCheckTimeoutMs ?? existingProxy.healthCheckTimeoutMs ?? 5000),
      maxFailuresBeforeQuarantine: Number(nextProxy.maxFailuresBeforeQuarantine ?? existingProxy.maxFailuresBeforeQuarantine ?? 2),
    },
    workflowPath: payload.workflowPath !== undefined ? payload.workflowPath : existing.workflowPath ?? null,
    taskPath: payload.taskPath !== undefined ? payload.taskPath : existing.taskPath ?? null,
    vars: payload.vars ? { ...existingVars, ...payload.vars } : existingVars,
    artifacts: {
      ...existingArtifacts,
      saveScreenshots:
        payload.artifacts?.saveScreenshots !== undefined
          ? Boolean(payload.artifacts.saveScreenshots)
          : Boolean(existingArtifacts.saveScreenshots),
    },
  };

  fs.writeFileSync(CONFIG_PATH, JSON.stringify(nextConfig, null, 2), 'utf8');
  return readSanitizedConfig();
}

function maskProxyDisplay(rawProxy) {
  if (!rawProxy || rawProxy === 'direct') {
    return { display: 'direct', host: 'direct' };
  }
  const str = String(rawProxy).trim();
  try {
    const normalized = /^[a-z]+:\/\//i.test(str) ? str : `http://${str}`;
    const u = new URL(normalized);
    const host = `${u.hostname}${u.port ? ':' + u.port : ''}`;
    if (u.username) {
      return { display: `${u.protocol}//${u.username}:***@${host}`, host };
    }
    return { display: `${u.protocol}//${host}`, host };
  } catch {
    return { display: str, host: str };
  }
}

function normalizeStatus(status, errorMessage, captchaEncountered) {
  const s = String(status || '').toLowerCase();
  if (s === 'blocked') return 'blocked';
  if (s === 'success') return 'success';
  const err = String(errorMessage || '').toLowerCase();
  if (captchaEncountered || err.includes('challenge') || err.includes('captcha')) return 'blocked';
  return 'failure';
}

function parseTimestampFromFile(fileName, fallbackMs) {
  const numMatch = fileName.match(/(?:run|flood)_(\d{10,13})\.json$/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    if (Number.isFinite(num)) {
      return new Date(num < 1e12 ? num * 1000 : num).toISOString();
    }
  }
  const isoMatch = fileName.match(/metrics_(\d{4}-\d{2}-\d{2}T[\d-]+Z)\.json$/);
  if (isoMatch) {
    const fixed = isoMatch[1].replace(/T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/, 'T$1:$2:$3.$4Z');
    const parsed = Date.parse(fixed);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  }
  return new Date(fallbackMs).toISOString();
}

function computePercentile(sorted, pct) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
  return sorted[idx];
}

function buildBreakdown(records, keyFn) {
  const map = new Map();
  for (const r of records) {
    const k = keyFn(r) || 'UNKNOWN';
    if (!map.has(k)) map.set(k, { total: 0, success: 0, blocked: 0, failure: 0, durationSum: 0 });
    const entry = map.get(k);
    entry.total++;
    entry[r.status]++;
    entry.durationSum += r.durationMs;
  }
  const out = {};
  for (const [k, v] of map.entries()) {
    out[k] = {
      total: v.total,
      success: v.success,
      blocked: v.blocked,
      failure: v.failure,
      avgDurationMs: v.total ? Math.round(v.durationSum / v.total) : 0,
    };
  }
  return out;
}

function readTelemetry(sourceFilter = 'all') {
  const dirs = [];
  if (sourceFilter === 'all' || sourceFilter === 'web-clicker') {
    dirs.push({ dir: REPORTS_DIR, defaultSource: 'web-clicker' });
  }
  if (sourceFilter === 'all' || sourceFilter === 'puppeteer-automation') {
    dirs.push({ dir: PUPPETEER_METRICS_DIR, defaultSource: 'puppeteer-flood' });
  }

  const runs = [];
  const allRecords = [];

  for (const { dir, defaultSource } of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
    for (const fileName of files) {
      const fullPath = path.join(dir, fileName);
      try {
        const stat = fs.statSync(fullPath);
        const rawJson = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        const createdAt = parseTimestampFromFile(fileName, stat.mtimeMs);
        const runId = fileName.replace(/\.json$/, '');
        const isLegacyMetrics = Array.isArray(rawJson.records);
        const isWebClicker = defaultSource === 'web-clicker' || Boolean(rawJson.summary?.byEngine);
        const source = isWebClicker
          ? 'web-clicker'
          : isLegacyMetrics
            ? 'puppeteer-metrics'
            : 'puppeteer-flood';

        const rawItems = Array.isArray(rawJson.results)
          ? rawJson.results
          : Array.isArray(rawJson.records)
            ? rawJson.records
            : [];

        const runRecords = rawItems.map((item, idx) => {
          const proxyInfo = maskProxyDisplay(item.proxy || item.proxyUrl || item.proxyUsed);
          const errorText = item.error || item.errorMessage || null;
          const status = normalizeStatus(item.status, errorText, Boolean(item.captchaEncountered));
          const outputObj = item.output || null;
          const url = String(item.url || outputObj?.finalUrl || '');
          const durationMs = Number(
            item.durationMs ?? item.totalMs ?? item.totalTimeMs ?? item.loadMs ?? item.loadTimeMs ?? 0
          );
          const screenshots = Array.isArray(outputObj?.screenshots)
            ? outputObj.screenshots.map((p) => path.basename(String(p)))
            : [];

          return {
            id: `${runId}_${idx}`,
            runId,
            source,
            sessionId: String(item.sessionId || `sess_${idx + 1}`),
            status,
            country: String(item.country || 'UNKNOWN').toUpperCase(),
            timezoneId: String(item.timezoneId || ''),
            engine: String(item.engine || (source === 'web-clicker' ? 'playwright' : 'puppeteer-legacy')),
            proxyDisplay: proxyInfo.display,
            proxyHost: proxyInfo.host,
            durationMs: Number.isFinite(durationMs) ? durationMs : 0,
            attempts: Number(item.attempts ?? item.attempt ?? (item.retryCount !== undefined ? Number(item.retryCount) + 1 : 1)),
            url,
            error: errorText,
            timestamp: String(item.timestamp || createdAt),
            extracted: outputObj?.extracted || null,
            screenshots,
            raw: item,
          };
        });

        const s = rawJson.summary || {};
        const succeeded = runRecords.filter((r) => r.status === 'success').length;
        const blocked = runRecords.filter((r) => r.status === 'blocked').length;
        const failed = runRecords.filter((r) => r.status === 'failure').length;
        const totalSessions = runRecords.length || Number(s.totalSessions ?? s.totalVisits ?? s.total ?? 0);
        const durations = runRecords.map((r) => r.durationMs).filter((d) => d > 0).sort((a, b) => a - b);
        const avgDurationMs = durations.length
          ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
          : Math.round(Number(s.avgDurationMs ?? s.avgTotalTimeMs ?? s.avgLoadMs ?? 0));

        runs.push({
          runId,
          fileName,
          source,
          createdAt,
          totalSessions,
          succeeded: runRecords.length ? succeeded : Number(s.succeeded ?? s.totalSuccess ?? s.successful ?? 0),
          blocked,
          failed: runRecords.length ? failed : Number(s.failed ?? s.totalFailed ?? 0),
          successRatePct: totalSessions
            ? Number((((runRecords.length ? succeeded : Number(s.succeeded ?? s.totalSuccess ?? 0)) / totalSessions) * 100).toFixed(1))
            : 0,
          avgDurationMs,
          p95DurationMs: computePercentile(durations, 95) || Number(s.p95DurationMs || 0),
          totalDurationMs: Number(s.totalDurationMs ?? s.totalMs ?? 0),
          proxyMode: String(s.proxy?.mode || (runRecords.some((r) => r.proxyHost !== 'direct') ? 'proxy' : 'direct')),
        });

        allRecords.push(...runRecords);
      } catch {
        // Skip unreadable JSON files
      }
    }
  }

  runs.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  allRecords.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  const errMap = new Map();
  for (const r of allRecords) {
    if (r.status === 'success') continue;
    const msg = r.error || (r.status === 'blocked' ? 'Challenge / CAPTCHA gate detected' : 'Unknown failure');
    if (!errMap.has(msg)) {
      errMap.set(msg, { count: 0, countries: new Set(), engines: new Set(), lastSeenAt: r.timestamp });
    }
    const e = errMap.get(msg);
    e.count++;
    e.countries.add(r.country);
    e.engines.add(r.engine);
    if (Date.parse(r.timestamp) > Date.parse(e.lastSeenAt)) e.lastSeenAt = r.timestamp;
  }

  const topErrors = Array.from(errMap.entries())
    .map(([message, v]) => ({
      message,
      count: v.count,
      countries: Array.from(v.countries),
      engines: Array.from(v.engines),
      lastSeenAt: v.lastSeenAt,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  const proxyMap = new Map();
  for (const r of allRecords) {
    const key = r.proxyHost || 'direct';
    if (!proxyMap.has(key)) {
      proxyMap.set(key, {
        proxyDisplay: r.proxyDisplay,
        proxyHost: key,
        countries: new Set(),
        total: 0,
        success: 0,
        blocked: 0,
        failure: 0,
        durationSum: 0,
      });
    }
    const p = proxyMap.get(key);
    p.total++;
    p[r.status]++;
    p.countries.add(r.country);
    p.durationSum += r.durationMs;
  }

  const proxyStats = Array.from(proxyMap.values())
    .map((p) => ({
      proxyDisplay: p.proxyDisplay,
      proxyHost: p.proxyHost,
      countries: Array.from(p.countries),
      total: p.total,
      success: p.success,
      blocked: p.blocked,
      failure: p.failure,
      avgDurationMs: p.total ? Math.round(p.durationSum / p.total) : 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 100);

  const byCountry = buildBreakdown(allRecords, (r) => r.country);
  const byEngine = buildBreakdown(allRecords, (r) => r.engine);
  const durations = allRecords.map((r) => r.durationMs).filter((d) => d > 0).sort((a, b) => a - b);
  const succeeded = allRecords.filter((r) => r.status === 'success').length;
  const blocked = allRecords.filter((r) => r.status === 'blocked').length;
  const failed = allRecords.filter((r) => r.status === 'failure').length;
  const distinctProxies = Array.from(proxyMap.keys()).filter((h) => h !== 'direct').length;

  const webClickerReportCount = fs.existsSync(REPORTS_DIR)
    ? fs.readdirSync(REPORTS_DIR).filter((f) => f.endsWith('.json')).length
    : 0;
  const puppeteerMetricsCount = fs.existsSync(PUPPETEER_METRICS_DIR)
    ? fs.readdirSync(PUPPETEER_METRICS_DIR).filter((f) => f.endsWith('.json')).length
    : 0;

  return {
    sourcesAvailable: {
      webClickerReports: webClickerReportCount,
      puppeteerMetrics: puppeteerMetricsCount,
    },
    kpis: {
      totalRuns: runs.length,
      totalSessions: allRecords.length,
      succeeded,
      blocked,
      failed,
      successRatePct: allRecords.length ? Number(((succeeded / allRecords.length) * 100).toFixed(1)) : 0,
      avgDurationMs: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
      p95DurationMs: computePercentile(durations, 95),
      distinctProxies,
      usSessions: byCountry.US?.total || 0,
      inSessions: byCountry.IN?.total || 0,
    },
    byCountry,
    byEngine,
    topErrors,
    proxyStats,
    runs,
    records: allRecords.slice(0, 600),
  };
}

function getProxyListPath() {
  const cfg = readSanitizedConfig();
  const resolved = path.resolve(WEB_CLICKER_DIR, cfg.proxy.listPath || './proxies.txt');
  if (!resolved.startsWith(WEB_CLICKER_DIR + path.sep)) return DEFAULT_PROXIES_PATH;
  return resolved;
}

function readProxyList() {
  const filePath = getProxyListPath();
  if (!fs.existsSync(filePath)) return { fileName: path.basename(filePath), entries: [] };
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const entries = [];
  lines.forEach((line, index) => {
    const parsed = parseProxyLine(line);
    if (!parsed) return;
    entries.push({
      index,
      protocol: parsed.protocol,
      host: parsed.host,
      port: parsed.port,
      username: parsed.username,
      hasPassword: Boolean(parsed.password),
      country: parsed.country || 'ANY',
      display: parsed.username
        ? `${parsed.protocol}://${parsed.username}:***@${parsed.host}:${parsed.port}`
        : `${parsed.protocol}://${parsed.host}:${parsed.port}`,
    });
  });
  return { fileName: path.basename(filePath), entries };
}

function snapshotRun(entry) {
  return {
    runId: entry.runId,
    status: entry.status,
    startedAt: entry.startedAt,
    finishedAt: entry.finishedAt,
    commandLabel: entry.commandLabel,
    dryRun: entry.dryRun,
    engine: entry.engine,
    sessionsRequested: entry.sessionsRequested,
    completedCount: entry.completedCount || 0,
    succeededCount: entry.succeededCount || 0,
    failedCount: entry.failedCount || 0,
    countries: entry.countries,
    exitCode: entry.exitCode,
    logs: entry.logs,
  };
}

function startRun(input) {
  const cliPath = path.join(WEB_CLICKER_DIR, 'src', 'cli.js');
  const dryRun = Boolean(input.dryRun);
  const engine = ['playwright', 'puppeteer', 'mixed'].includes(input.engine) ? input.engine : 'playwright';
  const browserType = ['chromium', 'firefox', 'webkit'].includes(input.browserType) ? input.browserType : 'chromium';
  const concurrency = Math.max(1, Math.min(25, Number(input.concurrency) || 4));
  const sessions = Math.max(1, Math.min(dryRun ? 10000 : 1000, Number(input.sessions) || 10));
  const countries =
    Array.isArray(input.countries) && input.countries.length > 0
      ? input.countries.map((c) => String(c).trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c))
      : ['US', 'IN'];
  const proxyMode = ['gateway', 'list', 'direct'].includes(input.proxyMode) ? input.proxyMode : 'direct';
  const deviceMix = ['desktop', 'mobile', 'mixed'].includes(input.deviceMix) ? input.deviceMix : 'desktop';
  const interactionPacing = ['standard', 'human'].includes(input.interactionPacing) ? input.interactionPacing : 'standard';
  const dwellTimeMs = Math.max(0, Math.min(30000, Number(input.dwellTimeMs ?? 0)));
  const followInternalLinks = Math.max(0, Math.min(5, Number(input.followInternalLinks ?? 0)));

  const readiness = getProxyReadiness();
  const inlineHost = String(input.proxyHost || '').trim();
  const inlinePort = Number(input.proxyPort || 0);

  if (proxyMode === 'gateway' && !inlineHost && !readiness.gatewayConfigured) {
    throw new Error(
      'Proxy mode is "gateway", but no Gateway Host is configured yet. Enter Gateway Host in Settings (or inline override) or switch to Direct / Custom Proxy List.'
    );
  }
  if (proxyMode === 'list' && readiness.listCount === 0) {
    throw new Error(
      'Proxy mode is "list", but proxies.txt has no active entries. Add proxies under Proxies & Workflows or switch to Direct mode.'
    );
  }

  const args = [
    cliPath,
    '--engine', engine,
    '--browser', browserType,
    '--concurrency', String(concurrency),
    '--sessions', String(sessions),
    '--countries', countries.join(','),
    '--proxy-mode', proxyMode,
    '--device-mix', deviceMix,
    '--pacing', interactionPacing,
    '--dwell-ms', String(dwellTimeMs),
    '--follow-links', String(followInternalLinks),
  ];

  if (inlineHost) args.push('--proxy-host', inlineHost);
  if (inlinePort > 0) args.push('--proxy-port', String(inlinePort));

  if (input.taskFile) {
    args.push('--task', safeResolve(TASKS_DIR, input.taskFile));
  } else if (input.workflowFile) {
    args.push('--workflow', safeResolve(WORKFLOWS_DIR, input.workflowFile));
  }

  if (input.targetUrl) {
    const u = new URL(input.targetUrl);
    if (!['http:', 'https:'].includes(u.protocol)) {
      throw new Error('Only http:// and https:// URLs are allowed.');
    }
    args.push('--url', u.toString());
  }

  if (input.headless === false) args.push('--headed');
  if (dryRun) args.push('--dry-run');

  const runId = `run_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const child = spawn(process.execPath, args, {
    cwd: WEB_CLICKER_DIR,
    shell: false,
    env: process.env,
  });

  const entry = {
    runId,
    status: 'running',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    commandLabel: `${dryRun ? '[DRY RUN] ' : ''}${engine}/${browserType} • ${sessions} sessions (${countries.join(', ')}) • ${proxyMode}`,
    dryRun,
    engine,
    sessionsRequested: sessions,
    completedCount: 0,
    succeededCount: 0,
    failedCount: 0,
    countries,
    exitCode: null,
    logs: [`Started ${runId} (${engine}/${browserType}, concurrency=${concurrency}, sessions=${sessions}, proxy=${proxyMode})`],
    process: child,
    sseClients: new Set(),
  };

  const broadcast = (event, payload) => {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of entry.sseClients) {
      try {
        client.write(data);
      } catch {
        entry.sseClients.delete(client);
      }
    }
  };

  const pushChunk = (chunk) => {
    const lines = stripAnsi(chunk.toString('utf8'))
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter(Boolean);
    if (!lines.length) return;
    for (const line of lines) {
      const m = line.match(/^\s*\[(\d+)\/(\d+)\]\s+(OK|BLOCKED|FAIL)\b/);
      if (m) {
        entry.completedCount = Number(m[1]);
        if (m[3] === 'OK') entry.succeededCount++;
        else entry.failedCount++;
      }
    }
    entry.logs.push(...lines);
    if (entry.logs.length > 400) entry.logs = entry.logs.slice(-400);
    broadcast('log', { lines, run: snapshotRun(entry) });
  };

  child.stdout?.on('data', pushChunk);
  child.stderr?.on('data', pushChunk);
  child.on('error', (err) => {
    entry.logs.push(`Process error: ${err.message}`);
    entry.status = 'failed';
    entry.finishedAt = new Date().toISOString();
    broadcast('done', snapshotRun(entry));
  });
  child.on('close', (code) => {
    entry.exitCode = code;
    if (entry.status === 'running') {
      entry.status = code === 0 ? 'completed' : 'failed';
    }
    entry.finishedAt = new Date().toISOString();
    entry.process = undefined;
    broadcast('done', snapshotRun(entry));
  });

  liveRuns.set(runId, entry);
  if (liveRuns.size > 20) {
    const oldest = Array.from(liveRuns.keys())[0];
    const oldEntry = liveRuns.get(oldest);
    if (oldEntry && oldEntry.status !== 'running') liveRuns.delete(oldest);
  }
  return snapshotRun(entry);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStaticDashboard(reqPath, res) {
  if (!fs.existsSync(DASHBOARD_DIST_DIR)) {
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><body style="font-family:system-ui;padding:40px;max-width:640px;margin:auto">
      <h2>web-clicker dashboard bundle not built yet</h2>
      <p>Run <code>npm run dashboard:build</code> inside <code>web-clicker</code>, or run <code>npm run dashboard:dev</code> for Vite dev mode.</p>
    </body></html>`);
    return;
  }

  const cleanPath = reqPath === '/' ? '/index.html' : reqPath.split('?')[0];
  let filePath = path.resolve(DASHBOARD_DIST_DIR, '.' + cleanPath);
  if (!filePath.startsWith(DASHBOARD_DIST_DIR)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DASHBOARD_DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
  });
  fs.createReadStream(filePath).pipe(res);
}

async function handleApi(req, res, url) {
  if (!checkCsrfOrigin(req)) {
    return sendJson(res, 403, { error: 'Cross-origin request blocked by CSRF guard.' });
  }

  const p = url.pathname;

  if (p === '/api/auth/login' && req.method === 'POST') {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      return sendJson(res, 429, { error: 'Too many invalid login attempts. Wait 60s and retry.' });
    }
    const configured = process.env.DASHBOARD_TOKEN || '';
    const body = await readJsonBody(req).catch(() => ({}));
    if (!configured) {
      return sendJson(res, 200, { authenticated: true, tokenProtected: false });
    }
    if (!verifyRawToken(body.token, configured)) {
      recordAuthFailure(ip);
      return sendJson(res, 403, { error: 'Invalid dashboard token.', authRequired: true });
    }
    clearAuthFailures(ip);
    const sid = issueSessionCookie();
    return sendJson(
      res,
      200,
      { authenticated: true, tokenProtected: true },
      {
        'Set-Cookie': `${SESSION_COOKIE_NAME}=${encodeURIComponent(sid)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
      }
    );
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      activeSessions.delete(cookies[SESSION_COOKIE_NAME]);
    }
    return sendJson(
      res,
      200,
      { authenticated: false },
      { 'Set-Cookie': `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0` }
    );
  }

  const auth = checkAuth(req);
  if (!auth.ok) {
    return sendJson(res, auth.status, { error: auth.error, authRequired: true });
  }

  try {
    if (req.method === 'GET' && p === '/api/overview') {
      const source = url.searchParams.get('source') || 'all';
      const telemetry = readTelemetry(source);
      const workflows = fs.existsSync(WORKFLOWS_DIR)
        ? fs.readdirSync(WORKFLOWS_DIR).filter((f) => f.endsWith('.json')).sort()
        : [];
      const tasks = fs.existsSync(TASKS_DIR)
        ? fs.readdirSync(TASKS_DIR).filter((f) => f.endsWith('.js')).sort()
        : [];
      const activeRuns = Array.from(liveRuns.values())
        .map(snapshotRun)
        .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

      return sendJson(res, 200, {
        ...telemetry,
        config: readSanitizedConfig(),
        proxyReadiness: getProxyReadiness(),
        workflows,
        tasks,
        activeRuns,
        tokenProtected: Boolean(process.env.DASHBOARD_TOKEN),
      });
    }

    if (p === '/api/config') {
      if (req.method === 'GET') {
        return sendJson(res, 200, { config: readSanitizedConfig() });
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { config: saveConfigUpdates(body), saved: true });
      }
    }

    if (p.startsWith('/api/workflows')) {
      const name = decodeURIComponent(p.replace(/^\/api\/workflows\/?/, ''));
      if (req.method === 'GET') {
        const files = fs.existsSync(WORKFLOWS_DIR)
          ? fs.readdirSync(WORKFLOWS_DIR).filter((f) => f.endsWith('.json')).sort()
          : [];
        if (!name) {
          const first = files[0] ? JSON.parse(fs.readFileSync(safeResolve(WORKFLOWS_DIR, files[0]), 'utf8')) : null;
          return sendJson(res, 200, { files, selected: files[0] || null, workflow: first });
        }
        const wf = JSON.parse(fs.readFileSync(safeResolve(WORKFLOWS_DIR, name), 'utf8'));
        return sendJson(res, 200, { name, workflow: wf });
      }
      if (req.method === 'PUT' || req.method === 'POST') {
        if (process.env.ENABLE_TASK_WRITE !== 'true') {
          return sendJson(res, 403, {
            error: 'Editing JS task files over HTTP is disabled by security policy. Edit tasks/*.js locally or set ENABLE_TASK_WRITE=true in .env.',
          });
        }
        const body = await readJsonBody(req);
        const fileName = String(body.name || name || '').trim();
        const normalized = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
        if (!body.workflow || !Array.isArray(body.workflow.steps)) {
          return sendJson(res, 400, { error: 'Workflow must include a steps array.' });
        }
        const target = safeResolve(WORKFLOWS_DIR, normalized);
        fs.mkdirSync(WORKFLOWS_DIR, { recursive: true });
        fs.writeFileSync(target, JSON.stringify(body.workflow, null, 2), 'utf8');
        const files = fs.readdirSync(WORKFLOWS_DIR).filter((f) => f.endsWith('.json')).sort();
        return sendJson(res, 200, { saved: true, name: normalized, files, workflow: body.workflow });
      }
    }

    if (p.startsWith('/api/tasks')) {
      const name = decodeURIComponent(p.replace(/^\/api\/tasks\/?/, ''));
      if (req.method === 'GET') {
        const files = fs.existsSync(TASKS_DIR)
          ? fs.readdirSync(TASKS_DIR).filter((f) => f.endsWith('.js')).sort()
          : [];
        if (!name) return sendJson(res, 200, { files });
        const code = fs.readFileSync(safeResolve(TASKS_DIR, name), 'utf8');
        return sendJson(res, 200, { name, code });
      }
      if (req.method === 'PUT' || req.method === 'POST') {
        if (process.env.ENABLE_TASK_WRITE !== 'true') {
          return sendJson(res, 403, {
            error: 'Editing JS task files over HTTP is disabled by security policy. Edit tasks/*.js locally or set ENABLE_TASK_WRITE=true in .env.',
          });
        }
        const body = await readJsonBody(req);
        const fileName = String(body.name || name || '').trim();
        const normalized = fileName.endsWith('.js') ? fileName : `${fileName}.js`;
        if (typeof body.code !== 'string') {
          return sendJson(res, 400, { error: 'Task code string is required.' });
        }
        const target = safeResolve(TASKS_DIR, normalized);
        fs.mkdirSync(TASKS_DIR, { recursive: true });
        fs.writeFileSync(target, body.code, 'utf8');
        const files = fs.readdirSync(TASKS_DIR).filter((f) => f.endsWith('.js')).sort();
        return sendJson(res, 200, { saved: true, name: normalized, files });
      }
    }

    if (p === '/api/proxies' && req.method === 'GET') {
      return sendJson(res, 200, readProxyList());
    }

    if (p === '/api/proxies' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const line = String(body.line || '').trim();
      const cc = String(body.country || '').trim().toUpperCase();
      const formatted = cc && !/[#|][A-Za-z]{2}$/.test(line) ? `${line}#${cc}` : line;
      if (!parseProxyLine(formatted)) {
        return sendJson(res, 400, { error: 'Invalid proxy format. Use host:port, host:port:user:pass, or http://user:pass@host:port#US' });
      }
      const listPath = getProxyListPath();
      fs.mkdirSync(path.dirname(listPath), { recursive: true });
      const existing = fs.existsSync(listPath) ? fs.readFileSync(listPath, 'utf8') : '';
      const sep = existing && !existing.endsWith('\n') ? '\n' : '';
      fs.writeFileSync(listPath, `${existing}${sep}${formatted}\n`, 'utf8');
      return sendJson(res, 200, readProxyList());
    }

    if (p.startsWith('/api/proxies/') && req.method === 'DELETE') {
      const idx = Number(p.replace('/api/proxies/', ''));
      const listPath = getProxyListPath();
      if (!fs.existsSync(listPath)) return sendJson(res, 200, { entries: [] });
      const lines = fs.readFileSync(listPath, 'utf8').split(/\r?\n/);
      if (!Number.isInteger(idx) || idx < 0 || idx >= lines.length) {
        return sendJson(res, 400, { error: 'Invalid proxy index' });
      }
      lines.splice(idx, 1);
      fs.writeFileSync(listPath, lines.join('\n'), 'utf8');
      return sendJson(res, 200, readProxyList());
    }

    if (p === '/api/proxies/check' && req.method === 'POST') {
      const cfg = readSanitizedConfig();
      const resolvedGatewayHost = resolveEnvString(cfg.proxy.host || '').trim();
      const checks = [];
      if (cfg.proxy.mode === 'gateway' && resolvedGatewayHost) {
        const resCheck = await checkHttpProxyConnect(
          { protocol: cfg.proxy.protocol, host: resolvedGatewayHost, port: cfg.proxy.port },
          'example.com',
          443,
          cfg.proxy.healthCheckTimeoutMs || 4500
        );
        checks.push({
          label: `${cfg.proxy.protocol}://${resolvedGatewayHost}:${cfg.proxy.port}`,
          country: cfg.countries.join('/'),
          ...resCheck,
        });
      } else {
        const listPath = getProxyListPath();
        if (fs.existsSync(listPath)) {
          const rawLines = fs.readFileSync(listPath, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#')).slice(0, 10);
          for (const rawLine of rawLines) {
            const parsed = parseProxyLine(rawLine);
            if (!parsed) continue;
            const resCheck = await checkHttpProxyConnect(
              parsed,
              'example.com',
              443,
              cfg.proxy.healthCheckTimeoutMs || 4500
            );
            checks.push({
              label: `${parsed.host}:${parsed.port}`,
              country: parsed.country || 'ANY',
              ...resCheck,
            });
          }
        }
      }
      return sendJson(res, 200, { checks });
    }

    if (p === '/api/runs' && req.method === 'GET') {
      return sendJson(res, 200, {
        runs: Array.from(liveRuns.values()).map(snapshotRun).sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)),
      });
    }

    if (p === '/api/runs' && req.method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, { run: startRun(body) });
    }

    if (p.match(/^\/api\/runs\/[^/]+\/stream$/) && req.method === 'GET') {
      const runId = p.split('/')[3];
      const entry = liveRuns.get(runId);
      if (!entry) return sendJson(res, 404, { error: 'Run not found' });
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(`event: init\ndata: ${JSON.stringify(snapshotRun(entry))}\n\n`);
      if (entry.status !== 'running') {
        res.write(`event: done\ndata: ${JSON.stringify(snapshotRun(entry))}\n\n`);
        res.end();
        return;
      }
      entry.sseClients.add(res);
      req.on('close', () => entry.sseClients.delete(res));
      return;
    }

    if (p.startsWith('/api/runs/')) {
      const runId = p.replace('/api/runs/', '');
      const entry = liveRuns.get(runId);
      if (!entry) return sendJson(res, 404, { error: 'Run not found' });
      if (req.method === 'GET') {
        return sendJson(res, 200, { run: snapshotRun(entry) });
      }
      if (req.method === 'DELETE') {
        if (entry.process && entry.status === 'running') {
          entry.status = 'aborted';
          entry.logs.push('Abort requested...');
          entry.process.kill('SIGTERM');
          entry.finishedAt = new Date().toISOString();
        }
        return sendJson(res, 200, { run: snapshotRun(entry) });
      }
    }

    if (p.startsWith('/api/screenshots/') && req.method === 'GET') {
      const fileName = decodeURIComponent(p.replace('/api/screenshots/', ''));
      if (!fileName.endsWith('.png')) return sendJson(res, 400, { error: 'Only PNG screenshots are served' });
      const target = safeResolve(SCREENSHOTS_DIR, fileName);
      if (!fs.existsSync(target)) return sendJson(res, 404, { error: 'Screenshot not found' });
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'image/png' });
      fs.createReadStream(target).pipe(res);
      return;
    }

    return sendJson(res, 404, { error: `Unknown API route: ${p}` });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}

function createDashboardServer() {
  return http.createServer((req, res) => {
    const hostHeader = req.headers.host || '';
    const bindHost = process.env.DASHBOARD_HOST || '127.0.0.1';
    if (isLoopbackHost(bindHost) && hostHeader && !isLoopbackHost(hostHeader)) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end('Forbidden host');
      return;
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname.startsWith('/api/')) {
      handleApi(req, res, url);
      return;
    }
    serveStaticDashboard(url.pathname, res);
  });
}

if (require.main === module) {
  const host = process.env.DASHBOARD_HOST || '127.0.0.1';
  const port = Number(process.env.DASHBOARD_PORT || 4310);
  const server = createDashboardServer();
  server.listen(port, host, () => {
    console.log(`\n  web-clicker dashboard listening on http://${host}:${port}\n`);
  });
}

module.exports = {
  createDashboardServer,
  readTelemetry,
  readSanitizedConfig,
};
