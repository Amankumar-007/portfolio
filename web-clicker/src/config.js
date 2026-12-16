'use strict';

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const DEFAULT_CONFIG = {
  engine: 'playwright',
  browserType: 'chromium',
  headless: true,
  allowInsecureCerts: false,
  deviceMix: 'desktop',
  interactionPacing: 'standard',
  dwellTimeMs: 0,
  followInternalLinks: 0,
  concurrency: 5,
  totalSessions: 20,
  countries: ['US', 'IN'],
  countryWeights: { US: 0.5, IN: 0.5 },
  sessionIsolation: 'context',
  navigationTimeoutMs: 30000,
  actionTimeoutMs: 15000,
  maxRetries: 1,
  retryDelayMs: 1000,
  staggerStartMs: 300,
  stopOnChallenge: true,
  proxy: {
    mode: 'direct',
    protocol: 'http',
    host: '',
    port: 7777,
    usernameTemplate: '',
    passwordTemplate: '',
    sessionPrefix: 'wc',
    seed: 2026,
    listPath: './proxies.txt',
    healthCheckTimeoutMs: 5000,
    maxFailuresBeforeQuarantine: 2,
  },
  workflowPath: null,
  taskPath: null,
  browserDefaults: {
    locale: '',
    timezone: '',
    viewport: null,
  },
  vars: {},
  artifacts: {
    reportsDir: './reports',
    screenshotsDir: './screenshots',
    saveScreenshots: false,
  },
};

/**
 * Recursively resolve ${ENV_VAR} placeholders in strings inside config objects.
 * @param {any} value
 * @returns {any}
 */
function resolveEnvPlaceholders(value) {
  if (typeof value === 'string') {
    const exactMatch = value.match(/^\$\{([A-Z0-9_]+)\}$/i);
    if (exactMatch) {
      return process.env[exactMatch[1]] ?? '';
    }
    return value.replace(/\$\{([A-Z0-9_]+)\}/gi, (_, key) => process.env[key] ?? '');
  }
  if (Array.isArray(value)) {
    return value.map(resolveEnvPlaceholders);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolveEnvPlaceholders(v);
    }
    return out;
  }
  return value;
}

/**
 * Parse a comma-separated or array country list into uppercase ISO codes.
 * @param {string|string[]} input
 * @returns {string[]}
 */
function normalizeCountries(input) {
  const raw = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : ['US', 'IN'];
  const cleaned = raw.map((c) => String(c).trim().toUpperCase()).filter(Boolean);
  return cleaned.length > 0 ? [...new Set(cleaned)] : ['US', 'IN'];
}

function parseViewportString(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const m = trimmed.match(/^(\d{3,4})\s*[xX,]\s*(\d{3,4})$/);
  if (!m) {
    throw new Error(`Invalid BROWSER_VIEWPORT "${raw}". Expected WIDTHxHEIGHT (e.g. 1920x1080).`);
  }
  const width = Number(m[1]);
  const height = Number(m[2]);
  if (width < 200 || width > 7680 || height < 200 || height > 4320) {
    throw new Error(`BROWSER_VIEWPORT dimensions out of supported range: ${width}x${height}`);
  }
  return { width, height };
}

/**
 * Load configuration from .env, config JSON file, and CLI overrides.
 * @param {object} cliOpts
 * @param {string} [cwd]
 * @returns {object}
 */
function loadConfig(cliOpts = {}, cwd = process.cwd()) {
  const envPath = path.resolve(cwd, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
  } else {
    dotenv.config({ quiet: true });
  }

  let fileCfg = {};
  const configFile = path.resolve(cwd, cliOpts.config || './config.json');
  if (fs.existsSync(configFile)) {
    fileCfg = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  }

  const resolvedFile = resolveEnvPlaceholders(fileCfg);

  const merged = {
    ...DEFAULT_CONFIG,
    ...resolvedFile,
    proxy: {
      ...DEFAULT_CONFIG.proxy,
      ...(resolvedFile.proxy || {}),
    },
    vars: {
      ...DEFAULT_CONFIG.vars,
      ...(resolvedFile.vars || {}),
    },
    browserDefaults: {
      ...DEFAULT_CONFIG.browserDefaults,
      ...(resolvedFile.browserDefaults || {}),
    },
    artifacts: {
      ...DEFAULT_CONFIG.artifacts,
      ...(resolvedFile.artifacts || {}),
    },
  };

  // Apply explicit CLI overrides
  if (cliOpts.engine) merged.engine = String(cliOpts.engine).toLowerCase();
  if (cliOpts.browser) merged.browserType = String(cliOpts.browser).toLowerCase();
  if (cliOpts.deviceMix) merged.deviceMix = String(cliOpts.deviceMix).toLowerCase();
  if (cliOpts.pacing) merged.interactionPacing = String(cliOpts.pacing).toLowerCase();
  if (cliOpts.dwellMs !== undefined) merged.dwellTimeMs = Number(cliOpts.dwellMs);
  if (cliOpts.followLinks !== undefined) merged.followInternalLinks = Number(cliOpts.followLinks);
  if (cliOpts.headless !== undefined) merged.headless = cliOpts.headless;
  if (cliOpts.concurrency !== undefined) merged.concurrency = Number(cliOpts.concurrency);
  if (cliOpts.sessions !== undefined) merged.totalSessions = Number(cliOpts.sessions);
  if (cliOpts.countries) merged.countries = normalizeCountries(cliOpts.countries);
  else merged.countries = normalizeCountries(merged.countries);

  if (cliOpts.isolation) merged.sessionIsolation = cliOpts.isolation;
  if (cliOpts.proxyMode) merged.proxy.mode = String(cliOpts.proxyMode).toLowerCase();
  if (cliOpts.proxyList) merged.proxy.listPath = cliOpts.proxyList;
  if (cliOpts.proxyHost) merged.proxy.host = cliOpts.proxyHost;
  if (cliOpts.proxyPort !== undefined) merged.proxy.port = Number(cliOpts.proxyPort);
  if (cliOpts.workflow) {
    merged.workflowPath = cliOpts.workflow;
    merged.taskPath = null;
  }
  if (cliOpts.task) {
    merged.taskPath = cliOpts.task;
    merged.workflowPath = null;
  }
  if (cliOpts.url) {
    merged.vars.targetUrl = cliOpts.url;
  }

  // Env fallback for gateway port when config used a string or unset
  if (process.env.PROXY_GATEWAY_PORT && (!resolvedFile.proxy?.port || resolvedFile.proxy?.port === 7777)) {
    const envPort = Number(process.env.PROXY_GATEWAY_PORT);
    if (Number.isFinite(envPort) && envPort > 0) merged.proxy.port = envPort;
  }
  if (process.env.PROXY_GATEWAY_PROTOCOL && !resolvedFile.proxy?.protocol) {
    merged.proxy.protocol = process.env.PROXY_GATEWAY_PROTOCOL;
  }

  // Optional browser environment defaults from .env
  if (process.env.BROWSER_LOCALE && !merged.browserDefaults.locale) {
    merged.browserDefaults.locale = process.env.BROWSER_LOCALE.trim();
  }
  if (process.env.BROWSER_TIMEZONE && !merged.browserDefaults.timezone) {
    merged.browserDefaults.timezone = process.env.BROWSER_TIMEZONE.trim();
  }
  if (process.env.BROWSER_VIEWPORT && !merged.browserDefaults.viewport) {
    merged.browserDefaults.viewport = parseViewportString(process.env.BROWSER_VIEWPORT);
  } else if (typeof merged.browserDefaults.viewport === 'string') {
    merged.browserDefaults.viewport = parseViewportString(merged.browserDefaults.viewport);
  }

  // Resolve relative paths from cwd
  merged.baseDir = cwd;
  if (merged.workflowPath) {
    merged.workflowPath = path.resolve(cwd, merged.workflowPath);
  }
  if (merged.taskPath) {
    merged.taskPath = path.resolve(cwd, merged.taskPath);
  }
  if (merged.proxy.listPath) {
    merged.proxy.listPath = path.resolve(cwd, merged.proxy.listPath);
  }
  merged.artifacts.reportsDir = path.resolve(cwd, merged.artifacts.reportsDir);
  merged.artifacts.screenshotsDir = path.resolve(cwd, merged.artifacts.screenshotsDir);

  validateConfig(merged);
  return merged;
}

/**
 * Validate critical configuration values and throw clear actionable errors.
 * @param {object} config
 */
function validateConfig(config) {
  const validEngines = new Set(['playwright', 'puppeteer', 'mixed']);
  if (!validEngines.has(config.engine)) {
    throw new Error(`Invalid engine "${config.engine}". Use: playwright, puppeteer, or mixed.`);
  }

  const validBrowsers = new Set(['chromium', 'firefox', 'webkit']);
  if (!validBrowsers.has(config.browserType)) {
    throw new Error(`Invalid browserType "${config.browserType}". Use: chromium, firefox, or webkit.`);
  }
  if ((config.engine === 'puppeteer' || config.engine === 'mixed') && config.browserType !== 'chromium') {
    throw new Error(`Engine "${config.engine}" only supports browserType "chromium".`);
  }

  if (!Number.isInteger(config.concurrency) || config.concurrency < 1 || config.concurrency > 100) {
    throw new Error(`Invalid concurrency "${config.concurrency}". Must be an integer between 1 and 100.`);
  }

  if (!Number.isInteger(config.totalSessions) || config.totalSessions < 1) {
    throw new Error(`Invalid totalSessions "${config.totalSessions}". Must be >= 1.`);
  }

  const validProxyModes = new Set(['direct', 'gateway', 'list']);
  if (!validProxyModes.has(config.proxy.mode)) {
    throw new Error(`Invalid proxy.mode "${config.proxy.mode}". Use: direct, gateway, or list.`);
  }

  const validDeviceMix = new Set(['desktop', 'mobile', 'mixed']);
  if (!validDeviceMix.has(config.deviceMix || 'desktop')) {
    throw new Error(`Invalid deviceMix "${config.deviceMix}". Use: desktop, mobile, or mixed.`);
  }

  const validPacing = new Set(['standard', 'human']);
  if (!validPacing.has(config.interactionPacing || 'standard')) {
    throw new Error(`Invalid interactionPacing "${config.interactionPacing}". Use: standard or human.`);
  }
}

module.exports = {
  DEFAULT_CONFIG,
  loadConfig,
  validateConfig,
  normalizeCountries,
  resolveEnvPlaceholders,
  parseViewportString,
};
