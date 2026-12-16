/* eslint-env node, browser */
'use strict';

const fsp = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { createAsyncLock, readJsonSafe, writeJsonAtomic } = require('./json-store');
const { normalizeCountryCode } = require('./proxy-pool');

const ALLOWED_SAME_SITE = new Set(['Strict', 'Lax', 'None']);

/**
 * Shift recent GA4 session cookie timestamps past GA4's 30-minute session timeout
 * while preserving Client ID (_ga) and accumulated session count (sct/o).
 * Supports both GS1.1.<sid>.<sct>.<seg>.<t>... and GS2.1.s<sid>$o<sct>$g<seg>$t<t>... formats.
 *
 * @param {string} value
 * @param {number} [nowSec]
 * @returns {string}
 */
function ageOutGa4SessionCookieValue(value, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof value !== 'string' || !value) return value;
  const staleTs = nowSec - 2400; // 40 minutes ago (> 30m GA4 session timeout)

  if (value.startsWith('GS1.')) {
    const parts = value.split('.');
    if (parts.length >= 6) {
      const lastHit = Number(parts[5]);
      if (Number.isFinite(lastHit) && lastHit > nowSec - 1850) {
        if (/^\d+$/.test(parts[2]) && Number(parts[2]) > staleTs) {
          parts[2] = String(staleTs);
        }
        parts[5] = String(staleTs);
        return parts.join('.');
      }
    }
    return value;
  }

  if (value.startsWith('GS2.')) {
    const firstDot = value.indexOf('.');
    const secondDot = firstDot >= 0 ? value.indexOf('.', firstDot + 1) : -1;
    if (secondDot < 0) return value;

    const prefix = value.slice(0, secondDot + 1);
    const tokens = value.slice(secondDot + 1).split('$');
    const tToken = tokens.find((tok) => /^t\d+$/.test(tok)) || tokens.find((tok) => /^s\d+$/.test(tok));
    const lastHit = tToken ? Number(tToken.slice(1)) : NaN;
    if (!Number.isFinite(lastHit) || lastHit <= nowSec - 1850) {
      return value;
    }

    const updated = tokens.map((tok) => {
      if (/^s\d+$/.test(tok) && Number(tok.slice(1)) > staleTs) return `s${staleTs}`;
      if (/^t\d+$/.test(tok) && Number(tok.slice(1)) > staleTs) return `t${staleTs}`;
      return tok;
    });
    return prefix + updated.join('$');
  }

  return value;
}

/**
 * Clean raw Puppeteer cookies down to serializable fields accepted by page.setCookie.
 * @param {Array<object>} rawCookies
 * @param {number} [nowSec]
 * @returns {Array<object>}
 */
function sanitizeCookies(rawCookies, nowSec = Math.floor(Date.now() / 1000)) {
  if (!Array.isArray(rawCookies)) return [];
  const clean = [];
  for (const c of rawCookies) {
    if (!c || !c.name || c.value === undefined || !c.domain) continue;
    const expires = typeof c.expires === 'number' && Number.isFinite(c.expires) ? c.expires : undefined;
    if (expires && expires > 0 && expires < nowSec) continue;

    const out = {
      name: String(c.name),
      value: String(c.value),
      domain: String(c.domain),
      path: c.path || '/',
      httpOnly: Boolean(c.httpOnly),
      secure: Boolean(c.secure),
    };
    if (expires && expires > 0) out.expires = expires;
    if (c.sameSite && ALLOWED_SAME_SITE.has(c.sameSite)) out.sameSite = c.sameSite;
    clean.push(out);
  }
  return clean;
}

/**
 * Prepare saved cookies for a returning-user visit.
 * Keeps _ga Client ID intact and ensures GA4 session cookies start a new session.
 * @param {Array<object>} cookies
 * @param {number} [nowSec]
 * @returns {Array<object>}
 */
function prepareCookiesForReturn(cookies, nowSec = Math.floor(Date.now() / 1000)) {
  const sanitized = sanitizeCookies(cookies, nowSec);
  return sanitized.map((c) => {
    if (/^_ga_[A-Z0-9]+$/i.test(c.name)) {
      return {
        ...c,
        value: ageOutGa4SessionCookieValue(c.value, nowSec),
      };
    }
    return c;
  });
}

async function applyReturningCookies(page, cookies) {
  if (!Array.isArray(cookies) || cookies.length === 0) return 0;
  try {
    await page.setCookie(...cookies);
    return cookies.length;
  } catch (_) {
    let applied = 0;
    for (const c of cookies) {
      try {
        await page.setCookie(c);
        applied++;
      } catch (_) {}
    }
    return applied;
  }
}

async function capturePageState(page) {
  const cookies = sanitizeCookies(await page.cookies().catch(() => []));
  const localStorageData = await page.evaluate(() => {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) out[k] = localStorage.getItem(k);
      }
    } catch (_) {}
    return out;
  }).catch(() => ({}));
  return { cookies, localStorage: localStorageData };
}

class VisitorStore {
  /**
   * @param {string} [sessionsDir='./sessions']
   * @param {{ maxStoredVisitors?: number }} [options]
   */
  constructor(sessionsDir = './sessions', options = {}) {
    this.baseDir = path.join(path.resolve(sessionsDir), 'visitors');
    this.indexPath = path.join(this.baseDir, 'index.json');
    this.maxStoredVisitors = options.maxStoredVisitors || 5000;
    this.entries = new Map(); // visitorId -> summary metadata
    this.withLock = createAsyncLock();
  }

  _visitorFilePath(visitorId) {
    return path.join(this.baseDir, `${visitorId}.json`);
  }

  async load() {
    await fsp.mkdir(this.baseDir, { recursive: true });
    const data = await readJsonSafe(this.indexPath, null);
    this.entries.clear();

    if (data && Array.isArray(data.visitors)) {
      for (const v of data.visitors) {
        if (!v || !v.visitorId) continue;
        const cc = normalizeCountryCode(v.countryCode || 'US') || 'US';
        this.entries.set(v.visitorId, {
          visitorId: v.visitorId,
          countryCode: cc,
          preferredProxyUrl: v.preferredProxyUrl || null,
          visitedUrls: Array.isArray(v.visitedUrls) ? v.visitedUrls : [],
          visitCount: Number(v.visitCount) || 1,
          createdAt: Number(v.createdAt) || Date.now(),
          lastVisitAt: Number(v.lastVisitAt) || Number(v.createdAt) || Date.now(),
        });
      }
      return this.entries.size;
    }

    // Fallback: rebuild index from individual visitor files if index.json was missing
    const files = await fsp.readdir(this.baseDir).catch(() => []);
    for (const file of files) {
      if (!file.startsWith('vis_') || !file.endsWith('.json')) continue;
      const rec = await readJsonSafe(path.join(this.baseDir, file), null);
      if (!rec || !rec.visitorId) continue;
      this.entries.set(rec.visitorId, {
        visitorId: rec.visitorId,
        countryCode: normalizeCountryCode(rec.countryCode || 'US') || 'US',
        preferredProxyUrl: rec.preferredProxyUrl || null,
        visitedUrls: Array.isArray(rec.visitedUrls) ? rec.visitedUrls : [],
        visitCount: Number(rec.visitCount) || 1,
        createdAt: Number(rec.createdAt) || Date.now(),
        lastVisitAt: Number(rec.lastVisitAt) || Date.now(),
      });
    }

    if (this.entries.size > 0) {
      await this._saveIndexLocked();
    }
    return this.entries.size;
  }

  size() {
    return this.entries.size;
  }

  getCountryCounts() {
    const counts = {};
    for (const v of this.entries.values()) {
      counts[v.countryCode] = (counts[v.countryCode] || 0) + 1;
    }
    return counts;
  }

  /**
   * Pick and load a stored visitor for a returning session, preferring mature (>= minReturnGapMs)
   * profiles sorted oldest-first, optionally falling back to recently saved profiles (>= 15s old)
   * when allowEarlyReturnForTesting is true.
   *
   * @param {object} [opts]
   * @returns {Promise<{ visitor: object, mature: boolean } | null>}
   */
  async pickReturningVisitor(opts = {}) {
    const {
      allowedCountries = null,
      inFlightIds = new Set(),
      minReturnGapMs = 1800000,
      allowEarlyReturnForTesting = true,
      maxVisitsPerVisitor = 8,
    } = opts;

    const allowedSet = allowedCountries ? new Set(allowedCountries.map(normalizeCountryCode)) : null;
    const now = Date.now();

    const eligible = [...this.entries.values()].filter((v) => {
      if (inFlightIds.has(v.visitorId)) return false;
      if (v.visitCount >= maxVisitsPerVisitor) return false;
      if (allowedSet && !allowedSet.has(v.countryCode)) return false;
      return true;
    });

    if (eligible.length === 0) return null;

    const maturePool = eligible
      .filter((v) => now - v.lastVisitAt >= minReturnGapMs)
      .sort((a, b) => a.lastVisitAt - b.lastVisitAt);

    let chosenPool = maturePool;
    let isMature = true;

    if (chosenPool.length === 0 && allowEarlyReturnForTesting) {
      chosenPool = eligible
        .filter((v) => now - v.lastVisitAt >= 15000)
        .sort((a, b) => a.lastVisitAt - b.lastVisitAt);
      isMature = false;
    }

    if (chosenPool.length === 0) return null;

    // Pick randomly within the oldest 35% bucket so older visitors cycle evenly without collisions
    const sliceLen = Math.max(1, Math.ceil(chosenPool.length * 0.35));
    const candidates = chosenPool.slice(0, sliceLen);

    for (let attempt = 0; attempt < Math.min(3, candidates.length); attempt++) {
      const idx = Math.floor(Math.random() * candidates.length);
      const picked = candidates.splice(idx, 1)[0];
      if (!picked || inFlightIds.has(picked.visitorId)) continue;

      const full = await readJsonSafe(this._visitorFilePath(picked.visitorId), null);
      if (!full || !Array.isArray(full.cookies) || !full.cookies.some((c) => c.name === '_ga')) {
        // Remove stale/incomplete profile
        this.entries.delete(picked.visitorId);
        await fsp.unlink(this._visitorFilePath(picked.visitorId)).catch(() => {});
        continue;
      }

      return { visitor: full, mature: isMature };
    }

    return null;
  }

  /**
   * Save a new visitor profile or update an existing returning visitor after a successful visit.
   * Requires a valid _ga cookie so stored returning visitors actually retain GA4 Client IDs.
   *
   * @param {object} params
   * @returns {Promise<{ saved: boolean, visitorId?: string, visitCount?: number }>}
   */
  async recordVisit({ existingVisitor = null, url, proxyUrl = null, profile, cookies = [], localStorage = {} }) {
    const cleanCookies = sanitizeCookies(cookies);
    const hasGaCookie = cleanCookies.some((c) => c.name === '_ga');
    if (!hasGaCookie && !existingVisitor) {
      return { saved: false, reason: 'no_ga_cookie' };
    }

    const now = Date.now();
    const visitorId = existingVisitor?.visitorId || `vis_${uuidv4().slice(0, 12)}`;
    const prevUrls = Array.isArray(existingVisitor?.visitedUrls) ? existingVisitor.visitedUrls : [];
    const visitedUrls = [...new Set([...prevUrls, url].filter(Boolean))].slice(-50);
    const finalCookies = cleanCookies.length > 0 && hasGaCookie
      ? cleanCookies
      : sanitizeCookies(existingVisitor?.cookies || []);

    if (!finalCookies.some((c) => c.name === '_ga')) {
      return { saved: false, reason: 'no_ga_cookie' };
    }

    const record = {
      visitorId,
      countryCode: normalizeCountryCode(profile?.countryCode || existingVisitor?.countryCode || 'US') || 'US',
      timezone: profile?.timezone || existingVisitor?.timezone || 'America/New_York',
      preferredProxyUrl: proxyUrl || existingVisitor?.preferredProxyUrl || null,
      deviceSpec: profile?.deviceSpec || existingVisitor?.deviceSpec || null,
      hardwareConcurrency: profile?.hardwareConcurrency || existingVisitor?.hardwareConcurrency || 8,
      deviceMemory: profile?.deviceMemory || existingVisitor?.deviceMemory || 8,
      noiseSeed: profile?.noiseSeed || existingVisitor?.noiseSeed || null,
      visitedUrls,
      visitCount: (existingVisitor?.visitCount || 0) + 1,
      createdAt: existingVisitor?.createdAt || now,
      lastVisitAt: now,
      cookies: finalCookies,
      localStorage: localStorage && Object.keys(localStorage).length > 0
        ? localStorage
        : (existingVisitor?.localStorage || {}),
    };

    const summary = {
      visitorId: record.visitorId,
      countryCode: record.countryCode,
      preferredProxyUrl: record.preferredProxyUrl,
      visitedUrls: record.visitedUrls,
      visitCount: record.visitCount,
      createdAt: record.createdAt,
      lastVisitAt: record.lastVisitAt,
    };

    return this.withLock(async () => {
      await fsp.mkdir(this.baseDir, { recursive: true });
      await writeJsonAtomic(this._visitorFilePath(visitorId), record);
      this.entries.set(visitorId, summary);

      if (this.entries.size > this.maxStoredVisitors) {
        const sorted = [...this.entries.values()].sort((a, b) => a.lastVisitAt - b.lastVisitAt);
        const toRemove = sorted.slice(0, this.entries.size - this.maxStoredVisitors);
        for (const item of toRemove) {
          this.entries.delete(item.visitorId);
          await fsp.unlink(this._visitorFilePath(item.visitorId)).catch(() => {});
        }
      }

      await this._saveIndexLocked();
      return { saved: true, visitorId, visitCount: record.visitCount };
    });
  }

  async _saveIndexLocked() {
    await writeJsonAtomic(this.indexPath, {
      version: 1,
      updatedAt: new Date().toISOString(),
      visitors: [...this.entries.values()],
    });
  }
}

module.exports = {
  VisitorStore,
  ageOutGa4SessionCookieValue,
  sanitizeCookies,
  prepareCookiesForReturn,
  applyReturningCookies,
  capturePageState,
};
