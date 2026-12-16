/* eslint-env node */
'use strict';

const path = require('path');
const { createAsyncLock, readJsonSafe, writeJsonAtomic } = require('./json-store');
const { normalizeCountryCode } = require('./proxy-pool');

function normalizeProxyUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = trimmed.includes('://') ? trimmed : `http://${trimmed}`;
  try {
    const u = new URL(candidate);
    if (!['http:', 'https:', 'socks4:', 'socks5:'].includes(u.protocol)) return null;
    if (!u.hostname || !u.port) return null;
    return `${u.protocol}//${u.hostname}:${u.port}`;
  } catch (_) {
    return null;
  }
}

function scoreEntry(entry) {
  const gaBonus = entry.gaTunnelOk ? 100000 : 0;
  const gaSuccessBonus = (entry.gaSuccessCount || 0) * 30;
  const netSuccess = (entry.successCount || 0) * 10 - (entry.consecutiveFails || 0) * 35 - (entry.failCount || 0) * 3;
  const recency = Math.floor(((entry.lastSuccessAt || entry.lastVerifiedAt || entry.addedAt || 0) / 1000) % 10000);
  return gaBonus + gaSuccessBonus + netSuccess + recency / 10000;
}

class ProxyStore {
  /**
   * @param {string} [storePath='./sessions/proxy-store.json']
   * @param {{ maxStored?: number }} [options]
   */
  constructor(storePath = './sessions/proxy-store.json', options = {}) {
    this.storePath = path.resolve(storePath);
    this.maxStored = options.maxStored || 1000;
    this.entries = new Map(); // normalizedUrl -> entry
    this.withLock = createAsyncLock();
    this.dirty = false;
  }

  async load(geoMap = null) {
    const data = await readJsonSafe(this.storePath, { version: 1, proxies: [] });
    const list = Array.isArray(data?.proxies) ? data.proxies : [];
    this.entries.clear();

    for (const item of list) {
      const url = normalizeProxyUrl(item?.url);
      const country = normalizeCountryCode(item?.country);
      if (!url || !country) continue;

      const entry = {
        url,
        country,
        timezone: item.timezone || null,
        gaTunnelOk: Boolean(item.gaTunnelOk),
        addedAt: Number(item.addedAt) || Date.now(),
        lastVerifiedAt: Number(item.lastVerifiedAt) || Number(item.addedAt) || Date.now(),
        lastSuccessAt: item.lastSuccessAt ? Number(item.lastSuccessAt) : null,
        lastFailedAt: item.lastFailedAt ? Number(item.lastFailedAt) : null,
        successCount: Number(item.successCount) || 0,
        gaSuccessCount: Number(item.gaSuccessCount) || 0,
        failCount: Number(item.failCount) || 0,
        consecutiveFails: Number(item.consecutiveFails) || 0,
      };
      this.entries.set(url, entry);

      if (geoMap && entry.timezone) {
        try {
          const host = new URL(url).hostname;
          if (!geoMap.has(host)) {
            geoMap.set(host, { countryCode: country, timezone: entry.timezone });
          }
        } catch (_) {}
      }
    }

    this.dirty = false;
    return this.entries.size;
  }

  size() {
    return this.entries.size;
  }

  has(proxyUrl) {
    const url = normalizeProxyUrl(proxyUrl);
    return url ? this.entries.has(url) : false;
  }

  getSummaryCounts(allowedCountries = null) {
    const allowedSet = allowedCountries ? new Set(allowedCountries.map(normalizeCountryCode)) : null;
    const counts = {};
    for (const entry of this.entries.values()) {
      if (allowedSet && !allowedSet.has(entry.country)) continue;
      counts[entry.country] = (counts[entry.country] || 0) + 1;
    }
    return counts;
  }

  /**
   * Return stored proxy URLs grouped by country, sorted best-first, for startup re-verification.
   * @param {string[]} [allowedCountries]
   * @param {number} [maxAgeMs]
   * @returns {Map<string, string[]>}
   */
  getStoredPoolUrls(allowedCountries = null, maxAgeMs = 14 * 24 * 60 * 60 * 1000) {
    const allowedSet = allowedCountries ? new Set(allowedCountries.map(normalizeCountryCode)) : null;
    const now = Date.now();
    const byCountry = new Map();

    const sorted = [...this.entries.values()]
      .filter((e) => {
        if (allowedSet && !allowedSet.has(e.country)) return false;
        if (now - (e.lastVerifiedAt || e.addedAt) > maxAgeMs) return false;
        return e.consecutiveFails < 4;
      })
      .sort((a, b) => scoreEntry(b) - scoreEntry(a));

    for (const entry of sorted) {
      if (!byCountry.has(entry.country)) byCountry.set(entry.country, []);
      byCountry.get(entry.country).push(entry.url);
    }
    return byCountry;
  }

  /**
   * Merge newly verified live proxies grouped by country into the store.
   * @param {Map<string, Array<{url: string, country?: string, gaTunnelOk?: boolean}>>} verifiedByCountry
   * @param {Map<string, {countryCode?: string, timezone?: string}>} [geoMap]
   */
  upsertVerified(verifiedByCountry, geoMap = null) {
    const now = Date.now();
    let changed = 0;

    for (const [cc, list] of verifiedByCountry.entries()) {
      for (const item of list || []) {
        const url = normalizeProxyUrl(item?.url || item);
        const country = normalizeCountryCode(item?.country || cc);
        if (!url || !country) continue;

        let timezone = item?.timezone || null;
        if (!timezone && geoMap) {
          try {
            const host = new URL(url).hostname;
            timezone = geoMap.get(host)?.timezone || null;
          } catch (_) {}
        }

        const prev = this.entries.get(url);
        this.entries.set(url, {
          url,
          country,
          timezone: timezone || prev?.timezone || null,
          gaTunnelOk: item?.gaTunnelOk !== undefined ? Boolean(item.gaTunnelOk) : Boolean(prev?.gaTunnelOk),
          addedAt: prev?.addedAt || now,
          lastVerifiedAt: now,
          lastSuccessAt: prev?.lastSuccessAt || null,
          lastFailedAt: prev?.lastFailedAt || null,
          successCount: prev?.successCount || 0,
          gaSuccessCount: prev?.gaSuccessCount || 0,
          failCount: prev?.failCount || 0,
          consecutiveFails: 0,
        });
        changed++;
      }
    }

    if (changed > 0) {
      this._enforceCap();
      this.dirty = true;
    }
    return changed;
  }

  recordSuccess(proxyUrl, geo = null, options = {}) {
    const url = normalizeProxyUrl(proxyUrl);
    if (!url) return;
    const now = Date.now();
    const prev = this.entries.get(url);
    const country = normalizeCountryCode(geo?.countryCode || prev?.country);
    if (!country) return;
    const gaHit = Boolean(options?.gaHit);

    this.entries.set(url, {
      url,
      country,
      timezone: geo?.timezone || prev?.timezone || null,
      gaTunnelOk: gaHit ? true : (prev?.gaTunnelOk ?? false),
      addedAt: prev?.addedAt || now,
      lastVerifiedAt: now,
      lastSuccessAt: now,
      lastFailedAt: prev?.lastFailedAt || null,
      successCount: (prev?.successCount || 0) + 1,
      gaSuccessCount: (prev?.gaSuccessCount || 0) + (gaHit ? 1 : 0),
      failCount: prev?.failCount || 0,
      consecutiveFails: 0,
    });
    this.dirty = true;
  }

  recordFailure(proxyUrl) {
    const url = normalizeProxyUrl(proxyUrl);
    if (!url) return;
    const prev = this.entries.get(url);
    if (!prev) return;

    const consecutiveFails = (prev.consecutiveFails || 0) + 1;
    const maxAllowedFails = prev.successCount > 0 ? 5 : 3;
    if (consecutiveFails >= maxAllowedFails) {
      this.entries.delete(url);
    } else {
      this.entries.set(url, {
        ...prev,
        failCount: (prev.failCount || 0) + 1,
        consecutiveFails,
        lastFailedAt: Date.now(),
      });
    }
    this.dirty = true;
  }

  listEntries(allowedCountries = null) {
    const allowedSet = allowedCountries ? new Set(allowedCountries.map(normalizeCountryCode)) : null;
    return [...this.entries.values()]
      .filter((e) => !allowedSet || allowedSet.has(e.country))
      .sort((a, b) => scoreEntry(b) - scoreEntry(a));
  }

  _enforceCap() {
    if (this.entries.size <= this.maxStored) return;
    const sorted = [...this.entries.values()].sort((a, b) => scoreEntry(b) - scoreEntry(a));
    this.entries = new Map(sorted.slice(0, this.maxStored).map((e) => [e.url, e]));
  }

  async flush(force = false) {
    if (!force && !this.dirty) return;
    return this.withLock(async () => {
      if (!force && !this.dirty) return;
      this._enforceCap();
      const snapshot = [...this.entries.values()].sort((a, b) => scoreEntry(b) - scoreEntry(a));
      this.dirty = false;
      await writeJsonAtomic(this.storePath, {
        version: 1,
        updatedAt: new Date().toISOString(),
        proxies: snapshot,
      });
    });
  }
}

module.exports = {
  ProxyStore,
  normalizeProxyUrl,
};
