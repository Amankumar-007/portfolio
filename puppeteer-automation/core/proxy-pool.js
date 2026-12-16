/* eslint-env node */
'use strict';

const http = require('http');
const net = require('net');
const tls = require('tls');
const axios = require('axios');

const DEFAULT_COUNTRY_WEIGHTS = { US: 0.65, GB: 0.20, IN: 0.15 };

function normalizeCountryCode(code) {
  const upper = String(code || '').trim().toUpperCase();
  if (!upper) return '';
  if (upper === 'UK') return 'GB';
  if (upper === 'USA') return 'US';
  if (upper === 'IND' || upper === 'INDIA') return 'IN';
  return upper;
}

function getCountryCodes(input) {
  let list;
  if (Array.isArray(input)) list = input;
  else if (typeof input === 'string') list = input.split(',');
  else return ['ALL'];

  const normalized = list.map(normalizeCountryCode).filter(Boolean);
  return normalized.length > 0 ? [...new Set(normalized)] : ['ALL'];
}

/**
 * Build a normalized country -> probability weight map from config.
 */
function normalizeCountryWeights(targetCountry, configWeights = null) {
  const countries = getCountryCodes(targetCountry);
  const isAll = countries.includes('ALL') || countries.includes('*');

  const raw = {};
  if (configWeights && typeof configWeights === 'object') {
    for (const [k, v] of Object.entries(configWeights)) {
      const cc = normalizeCountryCode(k);
      const num = Number(v);
      if (cc && Number.isFinite(num) && num > 0) {
        if (isAll || countries.includes(cc)) raw[cc] = num;
      }
    }
  }

  if (Object.keys(raw).length === 0) {
    if (isAll) {
      return { ...DEFAULT_COUNTRY_WEIGHTS };
    }
    for (const cc of countries) {
      raw[cc] = DEFAULT_COUNTRY_WEIGHTS[cc] || 1;
    }
  }

  const total = Object.values(raw).reduce((sum, w) => sum + w, 0);
  const normalized = {};
  for (const [cc, w] of Object.entries(raw)) {
    normalized[cc] = w / total;
  }
  return normalized;
}

/**
 * Pick a country using configured probability weights (optionally restricted to available keys).
 */
function pickWeightedCountry(weights, allowedKeys = null) {
  const entries = Object.entries(weights).filter(([cc, w]) => w > 0 && (!allowedKeys || allowedKeys.includes(cc)));
  if (entries.length === 0) return allowedKeys?.[0] || Object.keys(weights)[0] || 'US';

  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [cc, w] of entries) {
    r -= w;
    if (r <= 0) return cc;
  }
  return entries[entries.length - 1][0];
}

function upgradeTls(socket, host, timeoutMs, verifyHttpPath = null) {
  return new Promise((resolve) => {
    let done = false;
    let tlsSock = null;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { tlsSock && tlsSock.destroy(); } catch (_) {}
      try { socket.destroy(); } catch (_) {}
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      socket.once('close', () => finish(false));
      socket.once('error', () => finish(false));
      tlsSock = tls.connect({ socket, servername: host, rejectUnauthorized: true }, () => {
        if (!verifyHttpPath) {
          return finish(true);
        }
        let buf = '';
        tlsSock.on('data', (chunk) => {
          buf += chunk.toString('latin1');
          if (/^HTTP\/1\.[01]\s+[234]\d\d/i.test(buf)) {
            finish(true);
          } else if (buf.length > 128) {
            finish(false);
          }
        });
        tlsSock.on('end', () => finish(/^HTTP\/1\.[01]\s+[234]\d\d/i.test(buf)));
        tlsSock.write(`HEAD ${verifyHttpPath} HTTP/1.1\r\nHost: ${host}\r\nUser-Agent: Mozilla/5.0\r\nConnection: close\r\n\r\n`);
      });
      tlsSock.on('error', () => finish(false));
      tlsSock.on('close', () => finish(false));
    } catch (_) {
      finish(false);
    }
  });
}

function checkHttpConnectTunnel(u, targetHost, timeoutMs, verifyHttpPath) {
  return new Promise((resolve) => {
    let req;
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      if (req) try { req.destroy(); } catch (_) {}
      resolve(ok);
    };

    try {
      req = http.request({
        host: u.hostname,
        port: Number(u.port),
        method: 'CONNECT',
        path: `${targetHost}:443`,
        timeout: timeoutMs,
      });
      req.on('connect', (res, socket) => {
        if (res.statusCode !== 200) {
          try { socket.destroy(); } catch (_) {}
          return finish(false);
        }
        if (done) {
          try { socket.destroy(); } catch (_) {}
          return;
        }
        done = true;
        upgradeTls(socket, targetHost, Math.max(3500, timeoutMs), verifyHttpPath).then(resolve);
      });
      req.on('response', (res) => {
        try { res.resume(); } catch (_) {}
        finish(false);
      });
      req.on('timeout', () => finish(false));
      req.on('error', () => finish(false));
      req.on('close', () => finish(false));
      req.end();
    } catch (_) {
      finish(false);
    }
  });
}

function checkSocks5Tunnel(u, targetHost, timeoutMs, verifyHttpPath) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let done = false;
    let stage = 0;
    const finish = (ok) => {
      if (done) return;
      done = true;
      try { sock.destroy(); } catch (_) {}
      resolve(ok);
    };

    sock.setTimeout(timeoutMs);
    sock.on('timeout', () => finish(false));
    sock.on('error', () => finish(false));
    sock.on('end', () => finish(false));
    sock.on('close', () => finish(false));

    try {
      sock.connect(Number(u.port), u.hostname, () => {
        sock.write(Buffer.from([0x05, 0x01, 0x00]));
      });
    } catch (_) {
      return finish(false);
    }

    sock.on('data', (chunk) => {
      if (stage === 0) {
        if (chunk.length < 2 || chunk[0] !== 0x05 || chunk[1] !== 0x00) return finish(false);
        stage = 1;
        const hostBuf = Buffer.from(targetHost, 'utf8');
        if (hostBuf.length > 255) return finish(false);
        sock.write(
          Buffer.concat([
            Buffer.from([0x05, 0x01, 0x00, 0x03, hostBuf.length]),
            hostBuf,
            Buffer.from([0x01, 0xbb]),
          ])
        );
      } else if (stage === 1) {
        if (chunk.length < 4 || chunk[0] !== 0x05 || chunk[1] !== 0x00) return finish(false);
        stage = 2;
        if (done) return;
        done = true;
        sock.removeAllListeners('data');
        sock.removeAllListeners('timeout');
        sock.removeAllListeners('end');
        sock.removeAllListeners('close');
        sock.removeAllListeners('error');
        sock.setTimeout(0);
        upgradeTls(sock, targetHost, Math.max(3500, timeoutMs), verifyHttpPath).then(resolve);
      }
    });
  });
}

function checkSocks4Tunnel(u, targetHost, timeoutMs, verifyHttpPath) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      try { sock.destroy(); } catch (_) {}
      resolve(ok);
    };

    sock.setTimeout(timeoutMs);
    sock.on('timeout', () => finish(false));
    sock.on('error', () => finish(false));
    sock.on('end', () => finish(false));
    sock.on('close', () => finish(false));

    try {
      sock.connect(Number(u.port), u.hostname, () => {
        const hostBuf = Buffer.from(targetHost, 'utf8');
        sock.write(
          Buffer.concat([
            Buffer.from([0x04, 0x01, 0x01, 0xbb, 0x00, 0x00, 0x00, 0x01, 0x00]),
            hostBuf,
            Buffer.from([0x00]),
          ])
        );
      });
    } catch (_) {
      return finish(false);
    }

    sock.once('data', (chunk) => {
      if (chunk.length < 2 || chunk[1] !== 0x5a) return finish(false);
      if (done) return;
      done = true;
      sock.removeAllListeners('timeout');
      sock.removeAllListeners('end');
      sock.removeAllListeners('close');
      sock.removeAllListeners('error');
      sock.setTimeout(0);
      upgradeTls(sock, targetHost, Math.max(3500, timeoutMs), verifyHttpPath).then(resolve);
    });
  });
}

/**
 * Verify a proxy (http/https/socks5/socks4) can establish a real TLS tunnel to targetHost:443.
 */
function checkProxyTunnel(proxyUrl, targetHost, timeoutMs = 3600, verifyHttpPath = null) {
  let u;
  try {
    u = new URL(proxyUrl);
  } catch (_) {
    return Promise.resolve(false);
  }
  if (!u.hostname || !Number(u.port)) return Promise.resolve(false);

  let checkPromise = null;
  if (u.protocol === 'http:' || u.protocol === 'https:') {
    checkPromise = checkHttpConnectTunnel(u, targetHost, timeoutMs, verifyHttpPath);
  } else if (u.protocol === 'socks5:') {
    checkPromise = checkSocks5Tunnel(u, targetHost, timeoutMs, verifyHttpPath);
  } else if (u.protocol === 'socks4:') {
    checkPromise = checkSocks4Tunnel(u, targetHost, timeoutMs, verifyHttpPath);
  }
  if (!checkPromise) return Promise.resolve(false);

  // Absolute timeout guard covering both tunnel setup and post-connect TLS/HTTP check
  return new Promise((resolve) => {
    let settled = false;
    const guard = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs + Math.max(3500, timeoutMs) + 600);
    checkPromise.then(
      (ok) => {
        if (!settled) {
          settled = true;
          clearTimeout(guard);
          resolve(Boolean(ok));
        }
      },
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(guard);
          resolve(false);
        }
      }
    );
  });
}

function parsePlainProxies(raw, protocol = 'http') {
  if (typeof raw !== 'string') return [];
  const results = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(trimmed)) {
      results.push(`${protocol}://${trimmed}`);
    }
  }
  return results;
}

function extractProxiflyCountry(item) {
  if (!item) return '';
  if (typeof item.geolocation?.country === 'string') return normalizeCountryCode(item.geolocation.country);
  return normalizeCountryCode(item.geolocation?.country?.code || item.countryCode || '');
}

/**
 * Fetch country-tagged proxy candidates across HTTP, SOCKS5, and SOCKS4 feeds.
 * Returns Map<countryCode, string[]> where entries preserve protocol (http://, socks5://, socks4://).
 */
async function fetchCountryProxyCandidates(targetCountry = ['US', 'GB', 'IN']) {
  const countries = getCountryCodes(targetCountry);
  const isAll = countries.includes('ALL') || countries.includes('*');
  const countrySet = new Set(countries);
  const byCountry = new Map();

  const addProxy = (cc, proxyUrl) => {
    const code = normalizeCountryCode(cc) || 'ALL';
    if (!isAll && !countrySet.has(code)) return;
    if (!byCountry.has(code)) byCountry.set(code, new Set());
    byCountry.get(code).add(proxyUrl);
  };

  const tasks = [];

  if (isAll) {
    tasks.push(
      axios.get('https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&ssl=all&anonymity=all', { timeout: 12000 })
        .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy('ALL', p))).catch(() => {}),
      axios.get('https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks5&timeout=10000&country=all', { timeout: 12000 })
        .then((r) => parsePlainProxies(r.data, 'socks5').forEach((p) => addProxy('ALL', p))).catch(() => {}),
      axios.get('https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks4&timeout=10000&country=all', { timeout: 12000 })
        .then((r) => parsePlainProxies(r.data, 'socks4').forEach((p) => addProxy('ALL', p))).catch(() => {}),
      axios.get('https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', { timeout: 15000 })
        .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy('ALL', p))).catch(() => {}),
      axios.get('https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt', { timeout: 15000 })
        .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy('ALL', p))).catch(() => {}),
    );
  } else {
    for (const cc of countrySet) {
      const lower = cc.toLowerCase();
      tasks.push(
        axios.get(`https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=${lower}&ssl=all&anonymity=all`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://api.proxyscrape.com/v3/free-proxy-list/get?request=displayproxies&protocol=http&country=${cc}&timeout=10000`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks5&timeout=10000&country=${lower}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'socks5').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks4&timeout=10000&country=${lower}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'socks4').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://www.proxy-list.download/api/v1/get?type=http&country=${cc}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://www.proxy-list.download/api/v1/get?type=https&country=${cc}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'http').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://www.proxy-list.download/api/v1/get?type=socks5&country=${cc}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'socks5').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://www.proxy-list.download/api/v1/get?type=socks4&country=${cc}`, { timeout: 12000 })
          .then((r) => parsePlainProxies(r.data, 'socks4').forEach((p) => addProxy(cc, p))).catch(() => {}),
        axios.get(`https://www.freeproxy.world/?country=${cc}`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, timeout: 15000 })
          .then((r) => {
            if (typeof r.data !== 'string') return;
            const regex = /<td class="left">([0-9.]+)<\/td>[\s\S]*?<a href="\/port\/([0-9]+)"/gi;
            let m;
            while ((m = regex.exec(r.data)) !== null) {
              addProxy(cc, `http://${m[1]}:${m[2]}`);
            }
          }).catch(() => {}),
      );

      for (let page = 1; page <= 3; page++) {
        tasks.push(
          axios.get(`https://proxylist.geonode.com/api/proxy-list?limit=500&page=${page}&sort_by=lastChecked&sort_type=desc&country=${cc}`, { timeout: 15000 })
            .then((r) => {
              for (const item of r.data?.data || []) {
                const proto = Array.isArray(item.protocols) && item.protocols[0] ? String(item.protocols[0]).toLowerCase() : 'http';
                const scheme = ['socks5', 'socks4', 'http'].includes(proto) ? proto : 'http';
                if (item.ip && item.port) addProxy(cc, `${scheme}://${item.ip}:${item.port}`);
              }
            }).catch(() => {})
        );
      }
    }
  }

  // Tier 1: live-checked HTTPS proxies (free-proxy-list.net, us-proxy.org, uk-proxy.html, proxifly https:true)
  // Tier 2: proxifly http/socks5
  // Tier 3: general bulk lists
  const tier1ByCountry = new Map();
  const priorityByCountry = new Map();
  const addTier1 = (cc, proxyUrl) => {
    const code = normalizeCountryCode(cc) || 'ALL';
    if (!isAll && !countrySet.has(code)) return;
    if (!tier1ByCountry.has(code)) tier1ByCountry.set(code, new Set());
    tier1ByCountry.get(code).add(proxyUrl);
  };
  const addPriority = (cc, proxyUrl) => {
    const code = normalizeCountryCode(cc) || 'ALL';
    if (!isAll && !countrySet.has(code)) return;
    if (!priorityByCountry.has(code)) priorityByCountry.set(code, new Set());
    priorityByCountry.get(code).add(proxyUrl);
  };

  // Global multi-country feeds (Proxifly, Fate0, free-proxy-list.net)
  tasks.push(
    axios.get('https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/all/data.json', { timeout: 25000 })
      .then((r) => {
        if (!Array.isArray(r.data)) return;
        for (const p of r.data) {
          const cc = extractProxiflyCountry(p);
          if (!p.ip || !p.port) continue;
          const proto = String(p.protocol || 'http').toLowerCase();
          const scheme = proto === 'socks5' ? 'socks5' : proto === 'socks4' ? 'socks4' : 'http';
          const url = `${scheme}://${p.ip}:${p.port}`;
          if (p.https) {
            addTier1(isAll ? 'ALL' : cc, url);
          } else if (scheme === 'http' || scheme === 'socks5') {
            addPriority(isAll ? 'ALL' : cc, url);
          } else {
            addProxy(isAll ? 'ALL' : cc, url);
          }
        }
      }).catch(() => {}),

    axios.get('https://raw.githubusercontent.com/fate0/proxylist/master/proxy.list', { timeout: 25000 })
      .then((r) => {
        if (typeof r.data !== 'string') return;
        for (const line of r.data.split('\n')) {
          try {
            const obj = JSON.parse(line);
            const cc = normalizeCountryCode(obj.country);
            if (!obj.host || !obj.port) continue;
            const proto = String(obj.type || 'http').toLowerCase();
            const scheme = proto === 'socks5' ? 'socks5' : proto === 'socks4' ? 'socks4' : 'http';
            addProxy(isAll ? 'ALL' : cc, `${scheme}://${obj.host}:${obj.port}`);
          } catch (_) {}
        }
      }).catch(() => {}),

    ...[
      'https://free-proxy-list.net/',
      'https://www.us-proxy.org/',
      'https://free-proxy-list.net/uk-proxy.html',
    ].map((listUrl) =>
      axios.get(listUrl, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' } })
        .then((r) => {
          if (typeof r.data !== 'string') return;
          const regex = /<td class=['"]hd-ip['"]>(\d+\.\d+\.\d+\.\d+:\d+)<\/td><td>([A-Z]{2})<\/td>/gi;
          let m;
          while ((m = regex.exec(r.data)) !== null) {
            addTier1(isAll ? 'ALL' : m[2], `http://${m[1]}`);
          }
        }).catch(() => {})
    )
  );

  await Promise.all(tasks);

  const out = new Map();
  const allCodes = new Set([...tier1ByCountry.keys(), ...priorityByCountry.keys(), ...byCountry.keys()]);
  for (const cc of allCodes) {
    const t1Set = tier1ByCountry.get(cc);
    const t2Set = priorityByCountry.get(cc);
    const t1 = [...(t1Set || [])].sort(() => Math.random() - 0.5);
    const t2 = [...(t2Set || [])].filter((u) => !t1Set?.has(u)).sort(() => Math.random() - 0.5);
    const t3 = [...(byCountry.get(cc) || [])].filter((u) => !t1Set?.has(u) && !t2Set?.has(u)).sort(() => Math.random() - 0.5);
    out.set(cc, [...t1, ...t2, ...t3]);
  }
  return out;
}

async function resolveProxyGeos(proxyUrls, geoMap) {
  const ips = [...new Set(proxyUrls.map((p) => {
    try { return new URL(p).hostname; } catch (_) { return null; }
  }).filter((ip) => ip && !geoMap.has(ip)))];
  if (!ips.length) return;

  for (let i = 0; i < ips.length; i += 100) {
    try {
      const r = await axios.post('http://ip-api.com/batch?fields=query,countryCode,timezone', ips.slice(i, i + 100), { timeout: 3500 });
      if (Array.isArray(r.data)) {
        for (const item of r.data) {
          if (item && item.query && item.countryCode) {
            geoMap.set(item.query, {
              countryCode: normalizeCountryCode(item.countryCode),
              timezone: item.timezone,
            });
          }
        }
      }
    } catch (_) {}
  }
}

/**
 * Verify live proxies per country against targetHost:443 and GA4 collect host.
 * Returns Map<countryCode, Array<{url: string, country: string, gaTunnelOk: boolean}>>.
 */
async function verifyCountryProxyPools(candidatesByCountry, targetHost, geoMap, options = {}) {
  const {
    desiredPerCountry = { US: 24, GB: 14, IN: 14 },
    defaultDesired = 15,
    samplePerCountry = 420,
    batchSize = 85,
    allowedCountries = null,
    excludeUrls = null,
  } = options;

  const allowedSet = allowedCountries ? new Set(allowedCountries.map(normalizeCountryCode)) : null;
  const verifiedEntries = [];

  await Promise.all(
    [...candidatesByCountry.entries()].map(async ([taggedCC, rawList]) => {
      const targetCount = desiredPerCountry[taggedCC] || defaultDesired;
      // Preserve priority-tier ordering at the front instead of re-shuffling the whole list
      const eligible = excludeUrls ? rawList.filter((u) => !excludeUrls.has(u)) : rawList;
      const sample = eligible.slice(0, samplePerCountry);
      const found = [];
      const gaTargetCount = Math.max(4, Math.ceil(targetCount * 0.5));
      let gaFoundCount = 0;

      for (let i = 0; i < sample.length && gaFoundCount < gaTargetCount && found.length < targetCount * 2; i += batchSize) {
        const batch = sample.slice(i, i + batchSize);
        if (excludeUrls) batch.forEach((u) => excludeUrls.add(u));
        const siteChecks = await Promise.all(
          batch.map(async (p) => ((await checkProxyTunnel(p, targetHost, 3800, '/robots.txt')) ? p : null))
        );
        const liveBatch = siteChecks.filter(Boolean);
        if (liveBatch.length > 0) {
          const gaChecks = await Promise.all(
            liveBatch.map(async (p) => ({
              url: p,
              country: taggedCC,
              gaTunnelOk: await checkProxyTunnel(p, 'www.google-analytics.com', 4200, null),
            }))
          );
          for (const g of gaChecks) {
            if (g.gaTunnelOk) gaFoundCount++;
            found.push(g);
          }
        }
      }
      verifiedEntries.push(...found);
    })
  );

  await resolveProxyGeos(verifiedEntries.map((e) => e.url), geoMap);

  const workingByCountry = new Map();
  for (const entry of verifiedEntries) {
    let realCountry = entry.country;
    try {
      const host = new URL(entry.url).hostname;
      const geo = geoMap.get(host);
      if (geo?.countryCode) realCountry = normalizeCountryCode(geo.countryCode);
    } catch (_) {}

    if (allowedSet && !allowedSet.has(realCountry)) continue;
    const finalEntry = { ...entry, country: realCountry };
    if (!workingByCountry.has(realCountry)) workingByCountry.set(realCountry, []);
    workingByCountry.get(realCountry).push(finalEntry);
  }

  // Sort each country's pool so GA-tunnel-capable proxies are chosen first
  for (const [cc, list] of workingByCountry.entries()) {
    list.sort((a, b) => Number(b.gaTunnelOk) - Number(a.gaTunnelOk));
    workingByCountry.set(cc, list);
  }

  return workingByCountry;
}

module.exports = {
  DEFAULT_COUNTRY_WEIGHTS,
  normalizeCountryCode,
  getCountryCodes,
  normalizeCountryWeights,
  pickWeightedCountry,
  checkProxyTunnel,
  fetchCountryProxyCandidates,
  resolveProxyGeos,
  verifyCountryProxyPools,
};
