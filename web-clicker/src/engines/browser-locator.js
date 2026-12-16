'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Find an installed Chromium/Chrome binary on the local machine as fallback.
 * @returns {string|null}
 */
function findSystemChrome() {
  const envPath = process.env.CHROME_EXECUTABLE_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser'
    );
  }

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

/**
 * Find any already-cached Playwright Chromium executable under ms-playwright.
 * @returns {string|null}
 */
function findCachedPlaywrightChromium() {
  const base =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    (process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'ms-playwright')
      : process.platform === 'darwin'
        ? path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')
        : path.join(os.homedir(), '.cache', 'ms-playwright'));

  if (!fs.existsSync(base)) return null;

  try {
    const dirs = fs
      .readdirSync(base)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse();

    for (const dir of dirs) {
      const candidates = [
        path.join(base, dir, 'chrome-win64', 'chrome.exe'),
        path.join(base, dir, 'chrome-win', 'chrome.exe'),
        path.join(base, dir, 'chrome-linux', 'chrome'),
        path.join(base, dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      ];
      for (const exe of candidates) {
        if (fs.existsSync(exe)) return exe;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Resolve executablePath for Playwright when its exact bundled revision is absent.
 * @param {import('playwright').BrowserType} pwBrowserType
 * @param {string} browserName
 * @returns {string|undefined}
 */
function resolvePlaywrightExecutable(pwBrowserType, browserName) {
  try {
    const defaultPath = pwBrowserType.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return undefined; // Let Playwright use its own matching binary
    }
  } catch {
    // Ignore and inspect fallbacks
  }

  if (browserName === 'chromium') {
    return findCachedPlaywrightChromium() || findSystemChrome() || undefined;
  }
  return undefined;
}

/**
 * Resolve executablePath for Puppeteer if default downloaded binary is missing.
 * @param {object} puppeteerModule
 * @returns {string|undefined}
 */
function resolvePuppeteerExecutable(puppeteerModule) {
  try {
    const defaultPath = puppeteerModule.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return undefined;
    }
  } catch {
    // Ignore and inspect fallbacks
  }
  return findSystemChrome() || findCachedPlaywrightChromium() || undefined;
}

module.exports = {
  findSystemChrome,
  findCachedPlaywrightChromium,
  resolvePlaywrightExecutable,
  resolvePuppeteerExecutable,
};
