'use strict';

const fs = require('fs');
const { COUNTRY_GEO_PROFILES, buildGeoProfile } = require('./geo-profiles');

/**
 * Deterministic PRNG (Mulberry32) so 10k session IDs and US/IN shuffling can be reproduced.
 * @param {number} seed
 * @returns {() => number}
 */
function createRng(seed = 2026) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle using a provided RNG.
 * @template T
 * @param {T[]} arr
 * @param {() => number} rng
 * @returns {T[]}
 */
function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Parse one proxy line into a normalized proxy object.
 * Supports:
 *  - protocol://user:pass@host:port#US
 *  - protocol://host:port|IN
 *  - host:port:user:pass#US
 *  - host:port
 * @param {string} rawLine
 * @returns {object|null}
 */
function parseProxyLine(rawLine) {
  if (!rawLine || typeof rawLine !== 'string') return null;
  let line = rawLine.trim();
  if (!line || line.startsWith('#')) return null;

  let country = null;
  const tagMatch = line.match(/[#|]([A-Za-z]{2})$/);
  if (tagMatch) {
    country = tagMatch[1].toUpperCase();
    line = line.slice(0, -tagMatch[0].length).trim();
  }

  // URL form: http://user:pass@host:port or socks5://host:port
  if (/^[a-z0-9+.-]+:\/\//i.test(line)) {
    try {
      const u = new URL(line);
      const port = Number(u.port);
      if (!u.hostname || !Number.isInteger(port) || port <= 0) return null;
      return {
        protocol: u.protocol.replace(':', '').toLowerCase(),
        host: u.hostname,
        port,
        username: u.username ? decodeURIComponent(u.username) : '',
        password: u.password ? decodeURIComponent(u.password) : '',
        country,
      };
    } catch {
      return null;
    }
  }

  // Colon-delimited form: host:port or host:port:user:pass
  const parts = line.split(':');
  if (parts.length === 2 || parts.length === 4) {
    const host = parts[0].trim();
    const port = Number(parts[1].trim());
    if (!host || !Number.isInteger(port) || port <= 0 || port > 65535) return null;
    return {
      protocol: 'http',
      host,
      port,
      username: parts[2] ? parts[2].trim() : '',
      password: parts[3] ? parts[3].trim() : '',
      country,
    };
  }

  return null;
}

/**
 * Format template placeholders for gateway username/password credentials.
 * @param {string} template
 * @param {object} ctx
 * @returns {string}
 */
function formatCredentialTemplate(template, ctx) {
  if (!template) return '';
  const countryUpper = String(ctx.country || 'US').toUpperCase();
  const countryLower = countryUpper.toLowerCase();
  const countryName = (COUNTRY_GEO_PROFILES[countryUpper]?.countryName || countryUpper)
    .toLowerCase()
    .replace(/\s+/g, '_');

  return String(template)
    .replace(/\{country\}/g, countryUpper)
    .replace(/\{countryLower\}/g, countryLower)
    .replace(/\{countryName\}/g, countryName)
    .replace(/\{session\}/g, ctx.sessionId)
    .replace(/\{index\}/g, String(ctx.index))
    .replace(/\{seed\}/g, String(ctx.seed));
}

/**
 * Build an ordered country assignment array across totalSessions respecting weights.
 * @param {number} totalSessions
 * @param {string[]} countries
 * @param {Record<string, number>} countryWeights
 * @param {() => number} rng
 * @returns {string[]}
 */
function allocateCountries(totalSessions, countries, countryWeights = {}, rng = Math.random) {
  const list = countries.length > 0 ? countries : ['US', 'IN'];
  const rawWeights = list.map((cc) => {
    const w = Number(countryWeights[cc]);
    return Number.isFinite(w) && w > 0 ? w : 1;
  });
  const sum = rawWeights.reduce((a, b) => a + b, 0);

  const counts = rawWeights.map((w) => Math.floor((w / sum) * totalSessions));
  let assigned = counts.reduce((a, b) => a + b, 0);
  let cursor = 0;
  while (assigned < totalSessions) {
    counts[cursor % list.length]++;
    assigned++;
    cursor++;
  }

  const plan = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = 0; j < counts[i]; j++) {
      plan.push(list[i]);
    }
  }
  return shuffleInPlace(plan, rng);
}

/**
 * Format a proxy entry as a standard URL (credentials redacted when masked=true).
 * @param {object} proxy
 * @param {boolean} [masked=false]
 * @returns {string}
 */
function formatProxyUrl(proxy, masked = false) {
  if (!proxy || !proxy.host) return 'direct';
  const proto = proxy.protocol || 'http';
  if (proxy.username) {
    const user = encodeURIComponent(proxy.username);
    const pass = masked ? '***' : encodeURIComponent(proxy.password || '');
    return `${proto}://${user}:${pass}@${proxy.host}:${proxy.port}`;
  }
  return `${proto}://${proxy.host}:${proxy.port}`;
}

/**
 * Manages proxy IP/session allocation across up to 10k+ US & India browser sessions.
 */
class ProxyManager {
  /**
   * @param {object} options
   * @param {object} options.proxyConfig
   * @param {string[]} [options.countries]
   * @param {Record<string, number>} [options.countryWeights]
   * @param {number} [options.totalSessions]
   */
  constructor({
    proxyConfig = {},
    countries = ['US', 'IN'],
    countryWeights = { US: 0.5, IN: 0.5 },
    totalSessions = 20,
    deviceMix = 'desktop',
    browserDefaults = {},
  } = {}) {
    this.config = {
      mode: 'direct',
      protocol: 'http',
      host: '',
      port: 7777,
      usernameTemplate: '',
      passwordTemplate: '',
      sessionPrefix: 'wc',
      seed: 2026,
      maxFailuresBeforeQuarantine: 2,
      ...proxyConfig,
    };
    this.countries = countries.map((c) => c.toUpperCase());
    this.countryWeights = countryWeights;
    this.totalSessions = totalSessions;
    this.deviceMix = deviceMix;
    this.browserDefaults = browserDefaults || {};
    this.rng = createRng(this.config.seed || 2026);
    this.failureCounts = new Map();
    this.quarantinedKeys = new Set();
    this.proxiesByCountry = new Map();
    this.allListProxies = [];
    this.listCursor = 0;

    if (this.config.mode === 'gateway') {
      this._validateGatewayConfig();
    } else if (this.config.mode === 'list') {
      this._loadProxyList();
    }

    this.countryPlan = allocateCountries(
      this.totalSessions,
      this.countries,
      this.countryWeights,
      this.rng
    );
  }

  _validateGatewayConfig() {
    if (!this.config.host || this.config.host.includes('example-proxy-provider')) {
      throw new Error(
        'proxy.mode is "gateway" but proxy.host is not configured. Set PROXY_GATEWAY_HOST in .env or proxy.host in config.'
      );
    }
    if (!Number.isInteger(Number(this.config.port)) || Number(this.config.port) <= 0) {
      throw new Error(`Invalid proxy.port "${this.config.port}" for gateway mode.`);
    }
  }

  _loadProxyList() {
    const inline = Array.isArray(this.config.proxies) ? this.config.proxies : [];
    const parsed = [];

    for (const entry of inline) {
      if (typeof entry === 'string') {
        const p = parseProxyLine(entry);
        if (p) parsed.push(p);
      } else if (entry && entry.host && entry.port) {
        parsed.push({
          protocol: (entry.protocol || 'http').toLowerCase(),
          host: entry.host,
          port: Number(entry.port),
          username: entry.username || entry.user || '',
          password: entry.password || entry.pass || '',
          country: entry.country ? String(entry.country).toUpperCase() : null,
        });
      }
    }

    if (this.config.listPath && fs.existsSync(this.config.listPath)) {
      const content = fs.readFileSync(this.config.listPath, 'utf8').trim();
      if (this.config.listPath.endsWith('.json')) {
        const jsonEntries = JSON.parse(content);
        for (const entry of jsonEntries) {
          if (entry && entry.host && entry.port) {
            parsed.push({
              protocol: (entry.protocol || 'http').toLowerCase(),
              host: entry.host,
              port: Number(entry.port),
              username: entry.username || entry.user || '',
              password: entry.password || entry.pass || '',
              country: entry.country ? String(entry.country).toUpperCase() : null,
            });
          }
        }
      } else {
        for (const line of content.split(/\r?\n/)) {
          const p = parseProxyLine(line);
          if (p) parsed.push(p);
        }
      }
    }

    const allowed = new Set(this.countries);
    const filtered = parsed.filter((p) => !p.country || allowed.has(p.country));
    if (filtered.length === 0) {
      throw new Error(
        `proxy.mode is "list" but no matching proxies were found for [${this.countries.join(', ')}] in ${this.config.listPath || 'inline proxies'}.`
      );
    }

    // Deduplicate
    const seen = new Set();
    for (const p of filtered) {
      const key = this._proxyKey(p);
      if (seen.has(key)) continue;
      seen.add(key);
      this.allListProxies.push(p);
      const cc = p.country || 'ANY';
      if (!this.proxiesByCountry.has(cc)) this.proxiesByCountry.set(cc, []);
      this.proxiesByCountry.get(cc).push(p);
    }
  }

  _proxyKey(proxy) {
    if (!proxy) return 'direct';
    return `${proxy.protocol || 'http'}://${proxy.host}:${proxy.port}:${proxy.username || ''}`;
  }

  _makeSessionToken(country, index) {
    const randHex = Math.floor(this.rng() * 0xFFFFFF)
      .toString(16)
      .padStart(6, '0');
    const prefix = this.config.sessionPrefix || 'wc';
    return `${prefix}_${country.toLowerCase()}_${String(index + 1).padStart(5, '0')}_${randHex}`;
  }

  /**
   * Build session descriptor + geo + proxy assignment for session index (0-based).
   * @param {number} index
   * @param {number} [attempt=0]
   * @returns {object}
   */
  getSession(index, attempt = 0) {
    const country = this.countryPlan[index % this.countryPlan.length] || 'US';
    const geo = buildGeoProfile(country, index, this.deviceMix, this.browserDefaults);
    const sessionId = this._makeSessionToken(country, index + attempt * 100000);

    if (this.config.mode === 'direct') {
      return {
        index,
        sessionId,
        country,
        geo,
        proxy: null,
        proxyKey: 'direct',
        proxyDisplay: 'direct',
      };
    }

    if (this.config.mode === 'gateway') {
      const ctx = {
        country,
        sessionId,
        index: index + 1,
        seed: this.config.seed || 2026,
      };
      const proxy = {
        protocol: (this.config.protocol || 'http').toLowerCase(),
        host: this.config.host,
        port: Number(this.config.port),
        username: formatCredentialTemplate(this.config.usernameTemplate, ctx),
        password: formatCredentialTemplate(this.config.passwordTemplate, ctx),
        country,
      };
      return {
        index,
        sessionId,
        country,
        geo,
        proxy,
        proxyKey: this._proxyKey(proxy),
        proxyDisplay: formatProxyUrl(proxy, true),
      };
    }

    // List mode: prefer country-matched non-quarantined proxy, fall back to ANY
    const pool = [
      ...(this.proxiesByCountry.get(country) || []),
      ...(this.proxiesByCountry.get('ANY') || []),
    ].filter((p) => !this.quarantinedKeys.has(this._proxyKey(p)));

    const fallbackPool = this.allListProxies.filter(
      (p) => !this.quarantinedKeys.has(this._proxyKey(p))
    );
    const candidates = pool.length > 0 ? pool : fallbackPool;

    if (candidates.length === 0) {
      throw new Error('All proxies in list pool have been quarantined due to repeated failures.');
    }

    const picked = candidates[(index + attempt + this.listCursor++) % candidates.length];
    return {
      index,
      sessionId,
      country: picked.country || country,
      geo: buildGeoProfile(picked.country || country, index, this.deviceMix, this.browserDefaults),
      proxy: { ...picked },
      proxyKey: this._proxyKey(picked),
      proxyDisplay: formatProxyUrl(picked, true),
    };
  }

  /**
   * Generate a pre-allocated session manifest (safe and lightweight up to 10k+ entries).
   * @param {number} [count]
   * @returns {object[]}
   */
  generateSessionPlan(count = this.totalSessions) {
    const plan = [];
    for (let i = 0; i < count; i++) {
      plan.push(this.getSession(i, 0));
    }
    return plan;
  }

  markSuccess(proxyKey) {
    if (!proxyKey || proxyKey === 'direct') return;
    this.failureCounts.delete(proxyKey);
  }

  markFailure(proxyKey) {
    if (!proxyKey || proxyKey === 'direct' || this.config.mode !== 'list') return;
    const count = (this.failureCounts.get(proxyKey) || 0) + 1;
    this.failureCounts.set(proxyKey, count);
    if (count >= (this.config.maxFailuresBeforeQuarantine || 2)) {
      this.quarantinedKeys.add(proxyKey);
    }
  }

  getSummary() {
    const countryBreakdown = {};
    for (const cc of this.countryPlan) {
      countryBreakdown[cc] = (countryBreakdown[cc] || 0) + 1;
    }
    return {
      mode: this.config.mode,
      totalSessions: this.totalSessions,
      countryBreakdown,
      loadedListCount: this.allListProxies.length,
      quarantinedCount: this.quarantinedKeys.size,
    };
  }
}

module.exports = {
  ProxyManager,
  parseProxyLine,
  formatCredentialTemplate,
  formatProxyUrl,
  allocateCountries,
  createRng,
};
