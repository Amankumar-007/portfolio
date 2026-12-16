/* eslint-env node, browser */
'use strict';

/**
 * core/realism.js — Coherent Visitor Profiles & Deep Human Behavioral Simulator
 *
 * Aligns User-Agent, Sec-CH-UA metadata, WebGL/screen/touch properties,
 * geo-matched timezone/Accept-Language, SPA-aware navigation, keyboard/mouse
 * selection physics, and intent-driven multi-page browsing journeys.
 */

const HumanBehavior = require('./behavior');
const { handleCookieConsent } = require('./consent');

const DESKTOP_PROFILES = [
  {
    os: 'Windows',
    platform: 'Win32',
    platformVersion: '15.0.0',
    architecture: 'x86',
    viewport: { width: 1920, height: 1080, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
    webgl: { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    uaBuilder: (v) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'Windows',
    platform: 'Win32',
    platformVersion: '15.0.0',
    architecture: 'x86',
    viewport: { width: 1536, height: 864, isMobile: false, hasTouch: false, deviceScaleFactor: 1.25 },
    webgl: { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    uaBuilder: (v) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'Windows',
    platform: 'Win32',
    platformVersion: '14.0.0',
    architecture: 'x86',
    viewport: { width: 1366, height: 768, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
    webgl: { vendor: 'Google Inc. (AMD)', renderer: 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    uaBuilder: (v) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36 Edg/${v}.0.0.0`,
    brand: 'Microsoft Edge',
  },
  {
    os: 'macOS',
    platform: 'MacIntel',
    platformVersion: '14.5.0',
    architecture: 'arm',
    viewport: { width: 1440, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 2 },
    webgl: { vendor: 'Google Inc. (Apple)', renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)' },
    uaBuilder: (v) => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'macOS',
    platform: 'MacIntel',
    platformVersion: '13.6.0',
    architecture: 'x86',
    viewport: { width: 1680, height: 1050, isMobile: false, hasTouch: false, deviceScaleFactor: 2 },
    webgl: { vendor: 'Google Inc. (Intel Inc.)', renderer: 'ANGLE (Intel Inc., Intel(R) Iris(TM) Plus Graphics OpenGL Engine, OpenGL 4.1)' },
    uaBuilder: (v) => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'Linux',
    platform: 'Linux x86_64',
    platformVersion: '6.5.0',
    architecture: 'x86',
    viewport: { width: 1600, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
    webgl: { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 630 (CFL GT2), OpenGL 4.6)' },
    uaBuilder: (v) => `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`,
    brand: 'Google Chrome',
  },
];

const MOBILE_PROFILES = [
  {
    os: 'Android',
    platform: 'Linux armv8l',
    platformVersion: '14.0.0',
    architecture: 'arm',
    model: 'Pixel 8',
    viewport: { width: 412, height: 915, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 },
    webgl: { vendor: 'Google Inc. (ARM)', renderer: 'ANGLE (ARM, Mali-G715, OpenGL ES 3.2)' },
    uaBuilder: (v) => `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Mobile Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'Android',
    platform: 'Linux armv8l',
    platformVersion: '14.0.0',
    architecture: 'arm',
    model: 'SM-S918B',
    viewport: { width: 384, height: 854, isMobile: true, hasTouch: true, deviceScaleFactor: 2.8125 },
    webgl: { vendor: 'Google Inc. (Qualcomm)', renderer: 'ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)' },
    uaBuilder: (v) => `Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Mobile Safari/537.36`,
    brand: 'Google Chrome',
  },
  {
    os: 'Android',
    platform: 'Linux armv8l',
    platformVersion: '13.0.0',
    architecture: 'arm',
    model: 'OnePlus CPH2449',
    viewport: { width: 393, height: 873, isMobile: true, hasTouch: true, deviceScaleFactor: 2.75 },
    webgl: { vendor: 'Google Inc. (Qualcomm)', renderer: 'ANGLE (Qualcomm, Adreno (TM) 730, OpenGL ES 3.2)' },
    uaBuilder: (v) => `Mozilla/5.0 (Linux; Android 13; CPH2449) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Mobile Safari/537.36`,
    brand: 'Google Chrome',
  },
];

const COUNTRY_LOCALE_MAP = {
  US: { timezone: 'America/New_York', lang: 'en-US', acceptLanguage: 'en-US,en;q=0.9' },
  CA: { timezone: 'America/Toronto', lang: 'en-CA', acceptLanguage: 'en-CA,en;q=0.9,fr-CA;q=0.5' },
  GB: { timezone: 'Europe/London', lang: 'en-GB', acceptLanguage: 'en-GB,en;q=0.9' },
  DE: { timezone: 'Europe/Berlin', lang: 'de-DE', acceptLanguage: 'de-DE,de;q=0.9,en;q=0.8' },
  FR: { timezone: 'Europe/Paris', lang: 'fr-FR', acceptLanguage: 'fr-FR,fr;q=0.9,en;q=0.7' },
  NL: { timezone: 'Europe/Amsterdam', lang: 'nl-NL', acceptLanguage: 'nl-NL,nl;q=0.9,en;q=0.8' },
  ES: { timezone: 'Europe/Madrid', lang: 'es-ES', acceptLanguage: 'es-ES,es;q=0.9,en;q=0.7' },
  IT: { timezone: 'Europe/Rome', lang: 'it-IT', acceptLanguage: 'it-IT,it;q=0.9,en;q=0.7' },
  PL: { timezone: 'Europe/Warsaw', lang: 'pl-PL', acceptLanguage: 'pl-PL,pl;q=0.9,en;q=0.7' },
  SE: { timezone: 'Europe/Stockholm', lang: 'sv-SE', acceptLanguage: 'sv-SE,sv;q=0.9,en;q=0.8' },
  IN: { timezone: 'Asia/Kolkata', lang: 'en-IN', acceptLanguage: 'en-IN,en;q=0.9,hi;q=0.7' },
  SG: { timezone: 'Asia/Singapore', lang: 'en-SG', acceptLanguage: 'en-SG,en;q=0.9' },
  JP: { timezone: 'Asia/Tokyo', lang: 'ja-JP', acceptLanguage: 'ja-JP,ja;q=0.9,en;q=0.7' },
  KR: { timezone: 'Asia/Seoul', lang: 'ko-KR', acceptLanguage: 'ko-KR,ko;q=0.9,en;q=0.7' },
  ID: { timezone: 'Asia/Jakarta', lang: 'id-ID', acceptLanguage: 'id-ID,id;q=0.9,en;q=0.8' },
  AU: { timezone: 'Australia/Sydney', lang: 'en-AU', acceptLanguage: 'en-AU,en;q=0.9' },
  BR: { timezone: 'America/Sao_Paulo', lang: 'pt-BR', acceptLanguage: 'pt-BR,pt;q=0.9,en;q=0.7' },
  MX: { timezone: 'America/Mexico_City', lang: 'es-MX', acceptLanguage: 'es-MX,es;q=0.9,en;q=0.7' },
  AE: { timezone: 'Asia/Dubai', lang: 'en-AE', acceptLanguage: 'en-AE,en;q=0.9,ar;q=0.6' },
  RU: { timezone: 'Europe/Moscow', lang: 'ru-RU', acceptLanguage: 'ru-RU,ru;q=0.9,en;q=0.7' },
};

const FALLBACK_LOCALES = Object.entries(COUNTRY_LOCALE_MAP).map(([countryCode, v]) => ({
  countryCode,
  ...v,
}));

const REALISTIC_REFERRERS = {
  search: [
    'https://www.google.com/search?q=online+javascript+compiler',
    'https://www.google.com/search?q=share+code+snippets+online',
    'https://www.google.com/search?q=run+python+code+online+free',
    'https://www.google.com/search?q=pastebin+alternative+developers',
    'https://www.google.com/search?q=snippetsx',
    'https://www.google.co.in/search?q=online+code+editor+share',
    'https://www.bing.com/search?q=react+online+compiler',
    'https://duckduckgo.com/?q=secure+code+snippet+sharing',
  ],
  social: [
    'https://www.linkedin.com/feed/',
    'https://x.com/',
    'https://t.co/',
    'https://www.reddit.com/r/webdev/',
    'https://www.reddit.com/r/javascript/',
    'https://discord.com/',
  ],
  referral: [
    'https://github.com/',
    'https://dev.to/',
    'https://hashnode.com/',
    'https://news.ycombinator.com/',
    'https://www.producthunt.com/',
  ],
  direct: [null],
};

const GOOGLE_DOMAINS = {
  US: 'www.google.com',
  GB: 'www.google.co.uk',
  IN: 'www.google.co.in',
};

const GOOGLE_SEARCH_QUERIES = [
  'online+javascript+compiler',
  'share+code+snippets+online',
  'run+python+code+online+free',
  'pastebin+alternative+developers',
  'snippetsx',
  'online+code+editor+share',
  'react+online+compiler',
  'secure+code+snippet+sharing',
  'collaborative+code+editor+online',
  'typescript+playground+share',
  'html+css+js+online+compiler',
  'save+and+share+code+snippets',
];

const GOOGLE_PATH_QUERIES = {
  '/': [
    'snippetsx',
    'online+code+compiler+and+snippet+sharing',
    'share+code+snippets+online',
    'pastebin+alternative+developers',
    'online+code+editor+share',
  ],
  '/react-online-compiler': [
    'react+online+compiler',
    'run+react+code+online',
    'online+react+playground',
    'snippetsx+react+online+compiler',
  ],
  '/docs/execution': [
    'snippetsx+execution+docs',
    'snippetsx+code+execution',
    'online+code+compiler+execution+engine',
  ],
  '/online-python-compiler': [
    'online+python+compiler',
    'run+python+code+online+free',
    'python+compiler+online',
    'snippetsx+python+compiler',
  ],
  '/online-html-compiler': [
    'online+html+compiler',
    'html+css+js+online+compiler',
    'run+html+code+online',
  ],
  '/online-javascript-compiler': [
    'online+javascript+compiler',
    'run+javascript+code+online',
    'javascript+compiler+online',
  ],
  '/online-ruby-compiler': [
    'online+ruby+compiler',
    'run+ruby+code+online',
    'ruby+compiler+online',
  ],
  '/online-go-compiler': [
    'online+go+compiler',
    'run+golang+code+online',
    'go+compiler+online',
  ],
  '/online-typescript-compiler': [
    'online+typescript+compiler',
    'run+typescript+code+online',
    'typescript+playground+online',
  ],
  '/online-code-editor': [
    'online+code+editor',
    'online+code+editor+share',
    'collaborative+code+editor+online',
  ],
};

const SAFE_SEARCH_TERMS = [
  'workspace',
  'expiry',
  'api',
  'javascript',
  'python',
  'share',
  'snippet',
  'collaboration',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function humanDuration(minMs, maxMs) {
  const skew = Math.pow(Math.random(), 1.35);
  return Math.round(minMs + (maxMs - minMs) * skew);
}

function resolveGoogleDomain(countryCode) {
  const code = String(countryCode || 'US').toUpperCase();
  return GOOGLE_DOMAINS[code] || GOOGLE_DOMAINS.US;
}

/**
 * Build a Google Organic search referrer URL geo-matched to the visitor country
 * and keyword-matched to the target landing URL when available.
 * @param {string} [countryCode='US']
 * @param {string|null} [targetUrl=null]
 * @returns {string}
 */
function buildGoogleOrganicReferrer(countryCode = 'US', targetUrl = null) {
  const domain = resolveGoogleDomain(countryCode);
  let queries = GOOGLE_SEARCH_QUERIES;
  if (targetUrl) {
    try {
      const pathname = new URL(targetUrl).pathname.replace(/\/+$/, '') || '/';
      if (GOOGLE_PATH_QUERIES[pathname]) {
        queries = GOOGLE_PATH_QUERIES[pathname];
      }
    } catch (_) {}
  }
  return `https://${domain}/search?q=${pick(queries)}`;
}

/**
 * Pick a session referrer according to the configured referrer mode.
 * @param {string} [countryCode='US']
 * @param {string} [referrerMode='mixed']
 * @param {string|null} [targetUrl=null]
 * @returns {{source: string, referrer: string}}
 */
function pickRealisticReferrer(countryCode = 'US', referrerMode = 'mixed', targetUrl = null) {
  if (String(referrerMode || '').toLowerCase() === 'google_organic') {
    return { source: 'google', referrer: buildGoogleOrganicReferrer(countryCode, targetUrl) };
  }

  const r = Math.random();
  let source = 'direct';
  if (r < 0.42) source = 'search';
  else if (r < 0.67) source = 'social';
  else if (r < 0.82) source = 'referral';

  const pool = REALISTIC_REFERRERS[source];
  return { source, referrer: pick(pool) || '' };
}

function resolveLocaleForGeo(geo) {
  if (geo && geo.countryCode) {
    const code = String(geo.countryCode).toUpperCase();
    const mapped = COUNTRY_LOCALE_MAP[code];
    if (mapped) {
      return {
        countryCode: code,
        timezone: geo.timezone || mapped.timezone,
        lang: mapped.lang,
        acceptLanguage: mapped.acceptLanguage,
      };
    }
    if (geo.timezone) {
      return {
        countryCode: code,
        timezone: geo.timezone,
        lang: 'en-US',
        acceptLanguage: 'en-US,en;q=0.9',
      };
    }
  }
  return pick(FALLBACK_LOCALES);
}

/**
 * Pick initial device geometry before launching the browser so --window-size aligns.
 * When deviceSpec is provided for a returning visitor, restores the exact same device model.
 * @param {{ isMobile?: boolean, index?: number }|null} [deviceSpec]
 * @returns {object}
 */
function pickDeviceBase(deviceSpec = null) {
  if (deviceSpec && typeof deviceSpec === 'object' && typeof deviceSpec.index === 'number') {
    const isMobile = Boolean(deviceSpec.isMobile);
    const list = isMobile ? MOBILE_PROFILES : DESKTOP_PROFILES;
    const deviceIndex = ((Math.trunc(deviceSpec.index) % list.length) + list.length) % list.length;
    return {
      isMobile,
      deviceIndex,
      device: list[deviceIndex],
    };
  }

  const isMobile = Math.random() < 0.28;
  const list = isMobile ? MOBILE_PROFILES : DESKTOP_PROFILES;
  const deviceIndex = Math.floor(Math.random() * list.length);
  return {
    isMobile,
    deviceIndex,
    device: list[deviceIndex],
  };
}

/**
 * Build a complete coherent visitor profile synchronized with the real Chromium
 * binary and the exit IP's geolocation.
 * @param {string} [browserVersion='Chrome/121.0.6167.85']
 * @param {object} [deviceBase]
 * @param {{countryCode?: string, timezone?: string}} [geo]
 * @param {{referrerMode?: string, targetUrl?: string, hardwareConcurrency?: number, deviceMemory?: number, noiseSeed?: number}} [options]
 * @returns {object}
 */
function buildVisitorProfile(browserVersion = 'Chrome/121.0.6167.85', deviceBase = null, geo = null, options = {}) {
  const base = deviceBase || pickDeviceBase();
  const { isMobile, device } = base;
  const locale = resolveLocaleForGeo(geo);
  const traffic = pickRealisticReferrer(locale.countryCode, options?.referrerMode, options?.targetUrl);

  const match = String(browserVersion).match(/(\d+)\.(\d+\.\d+\.\d+)/);
  const major = match ? match[1] : '121';
  const fullVersion = match ? `${match[1]}.${match[2]}` : '121.0.6167.85';
  const ua = device.uaBuilder(major);

  const uaMetadata = {
    brands: [
      { brand: 'Not A(Brand', version: '99' },
      { brand: 'Chromium', version: major },
      { brand: device.brand, version: major },
    ],
    fullVersionList: [
      { brand: 'Not A(Brand', version: '99.0.0.0' },
      { brand: 'Chromium', version: fullVersion },
      { brand: device.brand, version: fullVersion },
    ],
    fullVersion,
    platform: device.os,
    platformVersion: device.platformVersion,
    architecture: device.architecture,
    model: device.model || '',
    mobile: isMobile,
    bitness: '64',
    wow64: false,
  };

  return {
    isMobile,
    deviceSpec: {
      isMobile,
      index: typeof base.deviceIndex === 'number' ? base.deviceIndex : 0,
    },
    os: device.os,
    ua,
    uaMetadata,
    viewport: device.viewport,
    platform: device.platform,
    webgl: device.webgl,
    countryCode: locale.countryCode || 'US',
    timezone: locale.timezone,
    lang: locale.lang,
    acceptLanguage: locale.acceptLanguage,
    hardwareConcurrency: Number(options?.hardwareConcurrency) || (isMobile ? pick([4, 6, 8]) : pick([4, 8, 12, 16])),
    deviceMemory: Number(options?.deviceMemory) || (isMobile ? pick([4, 6, 8]) : pick([8, 16])),
    maxTouchPoints: isMobile ? 5 : 0,
    noiseSeed: Number(options?.noiseSeed) || randInt(1, 999999),
    netProfile: {
      effectiveType: '4g',
      downlink: Number((5.2 + Math.random() * 20).toFixed(1)),
      rtt: pick([45, 65, 85, 110]),
    },
    traits: {
      readPace: 0.78 + Math.random() * 0.55,
      prefersKeyboardScroll: !isMobile && Math.random() < 0.22,
      selectsText: !isMobile && Math.random() < 0.30,
      simulatesTabGlance: Math.random() < 0.16,
    },
    referrer: traffic.referrer,
    trafficSource: traffic.source,
  };
}

/**
 * Apply coherent UA-CH metadata, headers, timezone, WebGL, screen/window geometry,
 * and deterministic per-session canvas/audio variance before navigation.
 * @param {import('puppeteer').Page} page
 * @param {object} profile
 */
async function applyVisitorProfile(page, profile) {
  await page.setViewport(profile.viewport);
  await page.setUserAgent(profile.ua, profile.uaMetadata);
  await page.setExtraHTTPHeaders({ 'Accept-Language': profile.acceptLanguage });
  await page.emulateTimezone(profile.timezone).catch(() => {});

  await page.evaluateOnNewDocument((p) => {
    try {
      if (navigator.webdriver !== undefined) {
        Object.defineProperty(navigator, 'webdriver', { get: () => undefined, configurable: true });
      }

      Object.defineProperty(navigator, 'language', { get: () => p.lang, configurable: true });
      Object.defineProperty(navigator, 'languages', { get: () => [p.lang, 'en'], configurable: true });
      Object.defineProperty(navigator, 'platform', { get: () => p.platform, configurable: true });
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => p.hardwareConcurrency, configurable: true });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => p.deviceMemory, configurable: true });
      Object.defineProperty(navigator, 'maxTouchPoints', { get: () => p.maxTouchPoints, configurable: true });

      if (navigator.connection) {
        Object.defineProperty(navigator.connection, 'effectiveType', { get: () => p.netProfile.effectiveType, configurable: true });
        Object.defineProperty(navigator.connection, 'downlink', { get: () => p.netProfile.downlink, configurable: true });
        Object.defineProperty(navigator.connection, 'rtt', { get: () => p.netProfile.rtt, configurable: true });
        Object.defineProperty(navigator.connection, 'saveData', { get: () => false, configurable: true });
      }

      const availH = p.isMobile ? p.viewport.height : Math.max(400, p.viewport.height - 40);
      Object.defineProperty(screen, 'width', { get: () => p.viewport.width, configurable: true });
      Object.defineProperty(screen, 'height', { get: () => p.viewport.height, configurable: true });
      Object.defineProperty(screen, 'availWidth', { get: () => p.viewport.width, configurable: true });
      Object.defineProperty(screen, 'availHeight', { get: () => availH, configurable: true });
      Object.defineProperty(screen, 'colorDepth', { get: () => 24, configurable: true });
      Object.defineProperty(screen, 'pixelDepth', { get: () => 24, configurable: true });
      Object.defineProperty(screen, 'orientation', {
        get: () => ({ angle: 0, type: p.isMobile ? 'portrait-primary' : 'landscape-primary', onchange: null }),
        configurable: true,
      });

      const chromeOffset = p.isMobile ? 0 : 84;
      Object.defineProperty(window, 'outerWidth', { get: () => p.viewport.width, configurable: true });
      Object.defineProperty(window, 'outerHeight', { get: () => p.viewport.height + chromeOffset, configurable: true });

      if (!window.chrome) {
        window.chrome = {
          runtime: { id: undefined, connect: () => {}, sendMessage: () => {} },
          loadTimes: () => ({}),
          csi: () => ({}),
          app: { isInstalled: false },
        };
      }

      if (navigator.permissions && navigator.permissions.query) {
        const origQuery = navigator.permissions.query.bind(navigator.permissions);
        navigator.permissions.query = (params) => {
          if (params && params.name === 'notifications') {
            return Promise.resolve({ state: 'default', onchange: null });
          }
          return origQuery(params);
        };
      }

      const patchWebGL = (Proto) => {
        if (!Proto || !Proto.prototype || !Proto.prototype.getParameter) return;
        const origGetParam = Proto.prototype.getParameter;
        Proto.prototype.getParameter = function (param) {
          if (param === 37445) return p.webgl.vendor;
          if (param === 37446) return p.webgl.renderer;
          return origGetParam.call(this, param);
        };
      };
      if (typeof WebGLRenderingContext !== 'undefined') patchWebGL(WebGLRenderingContext);
      if (typeof WebGL2RenderingContext !== 'undefined') patchWebGL(WebGL2RenderingContext);

      const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
      CanvasRenderingContext2D.prototype.getImageData = function (x, y, w, h) {
        const img = origGetImageData.call(this, x, y, w, h);
        const step = Math.max(64, Math.floor(img.data.length / 20));
        for (let i = (p.noiseSeed % 17); i < img.data.length; i += step) {
          img.data[i] = img.data[i] ^ 1;
        }
        return img;
      };

      if (typeof AudioBuffer !== 'undefined' && AudioBuffer.prototype && AudioBuffer.prototype.getChannelData) {
        const origGetChannelData = AudioBuffer.prototype.getChannelData;
        AudioBuffer.prototype.getChannelData = function (channel) {
          const data = origGetChannelData.call(this, channel);
          const offset = ((p.noiseSeed % 97) + 1) * 1e-7;
          for (let i = 0; i < data.length; i += 250) {
            data[i] = data[i] + offset;
          }
          return data;
        };
      }
    } catch (_) {}
  }, profile);
}

/**
 * Wait briefly for SPA hydration so interactive elements and Web Vitals paint before acting.
 */
async function waitForHydration(page, maxWaitMs = 5500) {
  await page.waitForFunction(
    () => document.readyState === 'complete' && document.querySelectorAll('a, button').length > 0,
    { timeout: maxWaitMs }
  ).catch(() => {});
}

/**
 * Check whether the page presents an anti-bot challenge/CAPTCHA gate.
 * If detected, stop cleanly without attempting to solve or bypass it.
 */
async function hasChallengeGate(page) {
  return page.evaluate(() => {
    const title = (document.title || '').toLowerCase();
    if (title.includes('just a moment') || title.includes('attention required')) return true;
    const linksCount = document.querySelectorAll('a[href]').length;
    if (linksCount > 5) return false;
    const gateFrames = Array.from(document.querySelectorAll('iframe[src*="challenges.cloudflare.com"], iframe[src*="recaptcha"], iframe[src*="hcaptcha"]'));
    return gateFrames.some((f) => {
      const r = f.getBoundingClientRect();
      return r.width > 80 && r.height > 40 && !f.src.includes('aframe');
    });
  }).catch(() => false);
}

/**
 * Perform realistic mouse wheel bursts, keyboard scroll keys, or mobile touch swipes.
 */
async function humanWheelOrSwipe(page, profile, deltaY) {
  if (profile.isMobile) {
    const startX = Math.round(profile.viewport.width * (0.4 + Math.random() * 0.2));
    const startY = deltaY > 0
      ? Math.round(profile.viewport.height * 0.72)
      : Math.round(profile.viewport.height * 0.30);
    const swipeDist = Math.min(Math.abs(deltaY), Math.round(profile.viewport.height * 0.55));
    const endY = deltaY > 0 ? startY - swipeDist : startY + swipeDist;
    const steps = randInt(6, 11);

    await page.touchscreen.touchStart(startX, startY).catch(() => {});
    for (let i = 1; i <= steps; i++) {
      const progress = i / steps;
      const eased = 1 - Math.pow(1 - progress, 2);
      const curY = startY + (endY - startY) * eased;
      await page.touchscreen.touchMove(startX + randInt(-4, 4), curY).catch(() => {});
      await sleep(randInt(12, 26));
    }
    await page.touchscreen.touchEnd().catch(() => {});
    return;
  }

  // Some desktop users occasionally scroll via PageDown/Space/ArrowDown
  if (profile.traits.prefersKeyboardScroll && deltaY > 180 && Math.random() < 0.45) {
    const key = Math.random() < 0.55 ? 'PageDown' : 'ArrowDown';
    const presses = key === 'ArrowDown' ? randInt(3, 6) : 1;
    for (let i = 0; i < presses; i++) {
      await page.keyboard.press(key).catch(() => {});
      await sleep(randInt(45, 110));
    }
    return;
  }

  const ticks = randInt(3, 6);
  const perTick = Math.round(deltaY / ticks);
  for (let i = 0; i < ticks; i++) {
    const tickDelta = perTick + randInt(-18, 18);
    await page.mouse.wheel({ deltaY: tickDelta }).catch(() => {});
    await sleep(randInt(20, 52));
  }
}

/**
 * Simulate human text selection over a visible paragraph, heading, or code snippet.
 */
async function selectVisibleText(page, behavior) {
  const seg = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('p, h1, h2, h3, pre, code'));
    const valid = [];
    for (const el of els) {
      if (el.closest('ins, .adsbygoogle, button, a')) continue;
      const txt = (el.innerText || '').trim();
      if (txt.length < 18) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 120 || r.height < 14 || r.top < 60 || r.bottom > window.innerHeight - 50) continue;
      const x1 = Math.round(r.left + 12 + Math.random() * 25);
      const x2 = Math.round(Math.min(r.right - 10, x1 + 65 + Math.random() * 110));
      const y = Math.round(r.top + Math.min(r.height * 0.4, 14));
      if (x2 > x1 + 25) valid.push({ x1, x2, y });
    }
    return valid.length ? valid[Math.floor(Math.random() * valid.length)] : null;
  }).catch(() => null);

  if (!seg) return;

  await behavior.moveMouse(seg.x1, seg.y).catch(() => {});
  await sleep(randInt(120, 260));
  await page.mouse.down().catch(() => {});
  await behavior.moveMouse(seg.x2, seg.y + randInt(-3, 3), { steps: 10 }).catch(() => {});
  await page.mouse.up().catch(() => {});
  await sleep(randInt(500, 1000));
  // Click nearby empty margin to clear selection naturally
  await page.mouse.click(Math.max(12, seg.x1 - 16), seg.y).catch(() => {});
}

/**
 * Content-aware reading and scrolling (pauses longer over dense paragraphs/code blocks).
 */
async function readAndScroll(page, behavior, profile, durationMs) {
  const end = Date.now() + durationMs;

  while (Date.now() < end) {
    if (page.isClosed()) break;

    const metrics = await page.evaluate(() => {
      const codeOrDense = Array.from(document.querySelectorAll('pre, code, article, p')).some((el) => {
        const r = el.getBoundingClientRect();
        return r.height > 40 && r.top < window.innerHeight * 0.75 && r.bottom > window.innerHeight * 0.25;
      });
      return {
        y: window.scrollY,
        h: document.body.scrollHeight,
        vh: window.innerHeight,
        denseInView: codeOrDense,
      };
    }).catch(() => ({ y: 0, h: 2000, vh: 800, denseInView: false }));

    const nearBottom = metrics.y + metrics.vh >= metrics.h - 100;
    const goUp = nearBottom || (metrics.y > 260 && Math.random() < 0.18);
    const delta = randInt(170, 480) * (goUp ? -1 : 1);

    await humanWheelOrSwipe(page, profile, delta);

    // Reading-correlated cursor drift on desktop
    if (!profile.isMobile && Math.random() < 0.60) {
      const targetX = randInt(140, Math.max(220, profile.viewport.width - 160));
      const targetY = randInt(110, Math.max(220, profile.viewport.height - 130));
      await behavior.moveMouse(targetX, targetY).catch(() => {});
    }

    const remaining = end - Date.now();
    if (remaining <= 0) break;

    const minPause = metrics.denseInView ? 1300 : 750;
    const maxPause = metrics.denseInView ? 3300 : 2100;
    const pause = Math.round(humanDuration(minPause, maxPause) * profile.traits.readPace);
    await sleep(Math.min(remaining, pause));
  }
}

/**
 * Perform varied, non-destructive on-page actions tailored to site UI:
 * hovering nav/cards/code, text selection, safe tab/demo/run buttons, and search inputs.
 */
async function interactWithPageElements(page, behavior, profile) {
  // 1. Hover navigation items, headings, cards, or code blocks (including hesitation hovers)
  if (!profile.isMobile) {
    const hoverTargets = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('nav a, button, article, pre, code, [role="tab"], .card'));
      return els
        .map((el) => {
          if (el.closest('ins, .adsbygoogle, [class*="adsbygoogle" i]')) return null;
          const r = el.getBoundingClientRect();
          if (r.width < 24 || r.height < 16 || r.top < 12 || r.bottom > window.innerHeight - 20) return null;
          return {
            x: Math.round(r.left + r.width * (0.28 + Math.random() * 0.44)),
            y: Math.round(r.top + r.height * (0.28 + Math.random() * 0.44)),
          };
        })
        .filter(Boolean)
        .slice(0, 16);
    }).catch(() => []);

    const hoverCount = Math.min(randInt(1, 3), hoverTargets.length);
    for (let i = 0; i < hoverCount; i++) {
      const target = pick(hoverTargets);
      await behavior.moveMouse(target.x, target.y).catch(() => {});
      await sleep(randInt(280, 900));
    }
  }

  // 2. Occasional human text selection while reading
  if (profile.traits.selectsText && Math.random() < 0.45) {
    await selectVisibleText(page, behavior).catch(() => {});
  }

  // 3. Interact with safe non-auth UI buttons/tabs/demo steps/compiler Run button
  if (Math.random() < 0.60) {
    const btnCoords = await page.evaluate(() => {
      const forbidden = /logout|sign\s*out|delete|remove|submit|pay|buy|checkout|log\s*in|sign\s*in|register|signup|open\s*menu/i;
      const preferred = /run|demo|01|02|03|04|getting started|execution|collaboration|workspaces|copy|preview|features|overview/i;
      const els = Array.from(document.querySelectorAll('button, [role="tab"], [role="button"]'));
      const priority = [];
      const fallback = [];

      for (const el of els) {
        if (el.closest('form, ins, .adsbygoogle, [class*="adsbygoogle" i]')) continue;
        const text = (el.innerText || el.getAttribute('aria-label') || '').trim();
        if (!text || forbidden.test(text)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 18 || r.height < 18 || r.top < 40 || r.bottom > window.innerHeight - 20) continue;
        const pt = {
          x: Math.round(r.left + r.width * (0.35 + Math.random() * 0.3)),
          y: Math.round(r.top + r.height * (0.35 + Math.random() * 0.3)),
        };
        if (preferred.test(text)) priority.push(pt);
        else fallback.push(pt);
      }
      return priority.length > 0 ? priority : fallback;
    }).catch(() => []);

    if (btnCoords.length > 0) {
      const pt = pick(btnCoords);
      if (profile.isMobile) {
        await page.touchscreen.tap(pt.x, pt.y).catch(() => {});
      } else {
        await behavior.moveMouse(pt.x, pt.y).catch(() => {});
        await sleep(randInt(140, 380));
        await page.mouse.click(pt.x, pt.y, { delay: randInt(50, 120) }).catch(() => {});
      }
      await sleep(randInt(800, 1800));
    }
  }

  // 4. Interact with visible search/filter input (e.g. "Search documentation...")
  if (Math.random() < 0.45) {
    const searchSel = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="search"], input[placeholder*="search" i], input[aria-label*="search" i]'));
      for (const inp of inputs) {
        if (inp.closest('ins, .adsbygoogle')) continue;
        const r = inp.getBoundingClientRect();
        if (r.width > 60 && r.height > 18 && r.top >= 0 && r.bottom <= window.innerHeight) {
          if (inp.id) return `#${CSS.escape(inp.id)}`;
          if (inp.placeholder) return `input[placeholder="${inp.placeholder.replace(/"/g, '\\"')}"]`;
          return 'input[type="search"]';
        }
      }
      return null;
    }).catch(() => null);

    if (searchSel) {
      await behavior.type(searchSel, pick(SAFE_SEARCH_TERMS), { typoRate: 0.05 }).catch(() => {});
      await sleep(randInt(900, 1900));
    }
  }
}

async function findVisibleLinks(page, visitedUrls) {
  return page.evaluate((visited) => {
    const forbiddenHref = /logout|signout|auth\/sign|\/auth|mailto:|tel:|javascript:/i;
    const anchors = Array.from(document.querySelectorAll('a[href]'));
    const valid = [];

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (a.closest('ins, .adsbygoogle, [class*="adsbygoogle" i]')) continue;
      if (a.getAttribute('target') === '_blank') continue;
      const href = a.href;
      if (!href || !href.startsWith(window.location.origin)) continue;
      if (href.includes('#') || href === window.location.href) continue;
      if (forbiddenHref.test(href)) continue;
      if (visited.includes(href)) continue;

      const r = a.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      const style = window.getComputedStyle(a);
      if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') continue;

      valid.push({ index: i, href, top: r.top });
    }
    return valid;
  }, Array.from(visitedUrls)).catch(() => []);
}

/**
 * Click/tap a real visible internal <a> link and wait cleanly for either
 * full navigation or instant SPA React Router URL updates.
 */
async function clickInternalLink(page, behavior, profile, visitedUrls, fallbackTargets = []) {
  const currentUrl = page.url();
  let candidates = await findVisibleLinks(page, visitedUrls);

  if (candidates.length === 0) {
    const menuPt = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button[aria-label*="menu" i], button[aria-label*="nav" i], button[aria-expanded="false"]'));
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (r.width >= 16 && r.height >= 16 && r.top >= 0 && r.bottom <= window.innerHeight) {
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        }
      }
      return null;
    }).catch(() => null);

    if (menuPt) {
      if (profile.isMobile) {
        await page.touchscreen.tap(menuPt.x, menuPt.y).catch(() => {});
      } else {
        await behavior.moveMouse(menuPt.x, menuPt.y).catch(() => {});
        await page.mouse.click(menuPt.x, menuPt.y).catch(() => {});
      }
      await sleep(randInt(450, 850));
      candidates = await findVisibleLinks(page, visitedUrls);
    }
  }

  if (candidates.length === 0) {
    if (visitedUrls.size > 1) {
      await page.goBack({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {});
      await sleep(randInt(600, 1100));
      candidates = await findVisibleLinks(page, visitedUrls);
    }
    if (candidates.length === 0) {
      const alt = fallbackTargets.filter((u) => !visitedUrls.has(u) && u !== currentUrl);
      if (alt.length > 0) {
        const nextHref = pick(alt);
        await page.goto(nextHref, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
        await waitForHydration(page, 4000);
        return page.url() !== currentUrl ? page.url() : nextHref;
      }
      return null;
    }
  }

  const chosen = pick(candidates);

  for (let step = 0; step < 6; step++) {
    const relTop = await page.evaluate((idx) => {
      const a = document.querySelectorAll('a[href]')[idx];
      if (!a) return null;
      const r = a.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
    }, chosen.index).catch(() => null);

    if (!relTop) break;
    if (relTop.top >= 40 && relTop.bottom <= relTop.vh - 30) break;

    const dir = relTop.top < 40 ? -1 : 1;
    await humanWheelOrSwipe(page, profile, dir * randInt(240, 440));
    await sleep(randInt(180, 420));
  }

  const coords = await page.evaluate((idx) => {
    const a = document.querySelectorAll('a[href]')[idx];
    if (!a) return null;
    const r = a.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.top < 0 || r.bottom > window.innerHeight) return null;
    return {
      x: Math.round(r.left + r.width * (0.28 + Math.random() * 0.44)),
      y: Math.round(r.top + r.height * (0.28 + Math.random() * 0.44)),
    };
  }, chosen.index).catch(() => null);

  if (coords) {
    const waitSpaOrNav = Promise.race([
      page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 4000 }).catch(() => {}),
      page.waitForFunction((prev) => window.location.href !== prev, { timeout: 3500 }, currentUrl).catch(() => {}),
    ]);

    if (profile.isMobile) {
      await sleep(randInt(180, 420));
      await Promise.all([waitSpaOrNav, page.touchscreen.tap(coords.x, coords.y).catch(() => {})]);
    } else {
      await behavior.moveMouse(coords.x, coords.y).catch(() => {});
      await sleep(randInt(160, 420));
      await Promise.all([waitSpaOrNav, page.mouse.click(coords.x, coords.y, { delay: randInt(55, 125) }).catch(() => {})]);
    }
    await sleep(randInt(500, 1000));
  }

  if (page.url() === currentUrl) {
    await page.goto(chosen.href, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
  }

  await waitForHydration(page, 4000);
  return page.url() !== currentUrl ? page.url() : chosen.href;
}

/**
 * Simulate occasional brief focus pause without hiding the tab so active GA4
 * engagement timing keeps running cleanly.
 */
async function simulateTabGlance(page) {
  await page.evaluate(() => {
    try {
      window.dispatchEvent(new Event('blur'));
    } catch (_) {}
  }).catch(() => {});
  await sleep(randInt(600, 1200));
  await page.evaluate(() => {
    try {
      window.dispatchEvent(new Event('focus'));
    } catch (_) {}
  }).catch(() => {});
}

/**
 * Engage on the current page for the allocated duration by interleaving
 * reading/scrolling segments with periodic realistic element interactions.
 */
async function engageOnCurrentPage(page, behavior, profile, durationMs, options = {}) {
  const { simulateScrolling = true, simulateClicks = true, visitedUrls, onNewUrl } = options;
  const pageEnd = Date.now() + Math.max(0, durationMs);
  let lastInteractAt = 0;

  while (Date.now() < pageEnd) {
    if (page.isClosed() || page.url().startsWith('chrome-error://')) break;
    if (await hasChallengeGate(page)) return true;

    const remaining = pageEnd - Date.now();
    if (remaining <= 0) break;

    const shouldInteractNow = simulateClicks && (lastInteractAt === 0 || Date.now() - lastInteractAt >= 75000);
    const segmentMs = Math.min(remaining, randInt(40000, 65000));
    const readBeforeMs = Math.round(segmentMs * (shouldInteractNow ? 0.50 : 0.80));

    if (readBeforeMs > 0) {
      if (simulateScrolling) {
        await readAndScroll(page, behavior, profile, readBeforeMs);
      } else {
        await sleep(readBeforeMs);
      }
    }

    if (Date.now() >= pageEnd || page.isClosed()) break;

    if (shouldInteractNow) {
      const urlBefore = page.url();
      await interactWithPageElements(page, behavior, profile);
      lastInteractAt = Date.now();
      if (visitedUrls && page.url() !== urlBefore && !visitedUrls.has(page.url())) {
        visitedUrls.add(page.url());
        if (onNewUrl) onNewUrl();
      }
    } else if (!profile.isMobile && profile.traits.selectsText && Math.random() < 0.35) {
      await selectVisibleText(page, behavior).catch(() => {});
    }

    const readAfterMs = Math.min(Math.max(0, pageEnd - Date.now()), Math.max(0, segmentMs - readBeforeMs));
    if (readAfterMs > 0) {
      if (simulateScrolling) {
        await readAndScroll(page, behavior, profile, readAfterMs);
      } else {
        await sleep(readAfterMs);
      }
    }
  }
  return false;
}

/**
 * Compute how much of the remaining session budget to spend on the current page.
 */
function allocatePageDwellMs(remainingSessionMs, remainingPages) {
  if (remainingSessionMs <= 0) return 0;
  if (remainingPages <= 1) return remainingSessionMs;
  const avgShare = remainingSessionMs / remainingPages;
  const minFloor = Math.min(5000, Math.floor(avgShare));
  const minReserveForLater = minFloor * (remainingPages - 1);
  const maxForCurrent = Math.max(minFloor, remainingSessionMs - minReserveForLater);
  const jitteredShare = Math.round(avgShare * (0.80 + Math.random() * 0.40));
  return Math.min(maxForCurrent, Math.max(minFloor, jitteredShare));
}

/**
 * Execute an intent-driven realistic human browsing session across 1 to 4 pages.
 */
async function simulateRealisticSession(page, config, profile) {
  await waitForHydration(page, 5500);

  if (await hasChallengeGate(page)) {
    return { bounced: true, pagesVisited: 1, persona: 'blocked', challengeBlocked: true };
  }

  const sessionStart = Date.now();
  const ga4Config = config.ga4Evasion || {};
  const bounceRate = ga4Config.bounceRate !== undefined ? ga4Config.bounceRate : 0.05;
  const basePerPageMs = ga4Config.stayTimePerPageMs || 170000;
  const simulateScrolling = ga4Config.simulateScrolling !== false;
  const simulateClicks = ga4Config.simulateClicks !== false;

  const behavior = new HumanBehavior(page, {
    actionDelayMin: 320,
    actionDelayMax: 1450,
    scrollAmountMin: 140,
    scrollAmountMax: 440,
  });

  // Natural initial orientation pause after content paints
  await sleep(humanDuration(900, 2300));

  if (ga4Config.handleCookieConsent !== false) {
    await handleCookieConsent(page, { maxWaitMs: 2200 }).catch(() => {});
  }

  const visitedUrls = new Set([page.url()]);
  if (Math.random() < bounceRate) {
    if (simulateScrolling) {
      await readAndScroll(page, behavior, profile, randInt(5000, 8500));
    } else {
      await sleep(randInt(5000, 8500));
    }
    return { bounced: true, pagesVisited: 1, persona: 'bouncer' };
  }

  if (ga4Config.enabled === false || ga4Config.simulateEngagement === false) {
    return { bounced: false, pagesVisited: 1, persona: 'reader' };
  }

  const personaPool = ['doc_researcher', 'compiler_tester', 'explorer', 'reader'];
  const persona = pick(personaPool);
  const targetPages = (persona === 'explorer' || persona === 'doc_researcher') ? randInt(3, 4) : 2;
  let pagesVisited = 1;

  const hasSessionBounds =
    ga4Config.minSessionDuration !== undefined || ga4Config.maxSessionDuration !== undefined;
  const minSessionMs = ga4Config.minSessionDuration ?? (basePerPageMs * targetPages);
  const maxSessionMs = Math.max(minSessionMs, ga4Config.maxSessionDuration ?? minSessionMs);
  const targetSessionMs = hasSessionBounds
    ? randInt(minSessionMs, maxSessionMs)
    : Math.round(basePerPageMs * targetPages * (0.85 + Math.random() * 0.30));
  const sessionEnd = sessionStart + targetSessionMs;

  const pageOpts = {
    simulateScrolling,
    simulateClicks,
    visitedUrls,
    onNewUrl: () => { pagesVisited++; },
  };

  // Page 1 browsing & interaction
  const p1Ms = allocatePageDwellMs(sessionEnd - Date.now(), targetPages);
  if (await engageOnCurrentPage(page, behavior, profile, p1Ms, pageOpts)) {
    return { bounced: false, pagesVisited, persona, challengeBlocked: true };
  }

  if (profile.traits.simulatesTabGlance && Date.now() < sessionEnd) {
    await simulateTabGlance(page);
  }

  while (pagesVisited < targetPages && Date.now() < sessionEnd) {
    const nextUrl = await clickInternalLink(page, behavior, profile, visitedUrls, config.fallbackTargets || config.targets || []);
    if (page.url().startsWith('chrome-error://')) break;
    if (await hasChallengeGate(page)) {
      return { bounced: false, pagesVisited, persona, challengeBlocked: true };
    }
    if (!nextUrl) break;

    if (!visitedUrls.has(nextUrl)) {
      visitedUrls.add(nextUrl);
      pagesVisited++;
    } else {
      break;
    }

    const remainingPages = Math.max(1, targetPages - pagesVisited + 1);
    const dwellMs = allocatePageDwellMs(sessionEnd - Date.now(), remainingPages);
    if (await engageOnCurrentPage(page, behavior, profile, dwellMs, pageOpts)) {
      return { bounced: false, pagesVisited, persona, challengeBlocked: true };
    }
  }

  // If internal navigation ended early, keep engaging on the current page until the session budget finishes
  const remainingMs = sessionEnd - Date.now();
  if (remainingMs > 1500 && !page.isClosed()) {
    if (await engageOnCurrentPage(page, behavior, profile, remainingMs, pageOpts)) {
      return { bounced: false, pagesVisited, persona, challengeBlocked: true };
    }
  }

  return { bounced: false, pagesVisited, persona };
}

module.exports = {
  pickDeviceBase,
  buildGoogleOrganicReferrer,
  pickRealisticReferrer,
  buildVisitorProfile,
  applyVisitorProfile,
  simulateRealisticSession,
};
