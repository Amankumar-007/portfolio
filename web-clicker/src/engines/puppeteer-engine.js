'use strict';

const puppeteer = require('puppeteer');
const ProxyChain = require('proxy-chain');
const { UnifiedPage } = require('./unified-page');
const { resolvePuppeteerExecutable } = require('./browser-locator');

/**
 * Puppeteer engine adapter supporting isolated per-proxy BrowserContexts
 * (via Puppeteer's createBrowserContext({ proxyServer })) or per-session Browser launches.
 */
class PuppeteerEngine {
  constructor(config = {}) {
    this.config = config;
    this.sharedBrowser = null;
    this._launchPromise = null;
  }

  async _launchBrowser(extraProxyServer = null) {
    const executablePath = resolvePuppeteerExecutable(puppeteer);
    const defaultLocale = this.config.browserDefaults?.locale || 'en-US';
    const args = [
      '--disable-dev-shm-usage',
      '--disable-background-networking',
      '--webrtc-ip-handling-policy=disable_non_proxied_udp',
      `--lang=${defaultLocale}`,
      '--no-first-run',
      '--no-default-browser-check',
    ];
    if (process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0) {
      args.push('--no-sandbox', '--disable-setuid-sandbox');
    }
    if (extraProxyServer) {
      args.push(`--proxy-server=${extraProxyServer}`);
    }

    return puppeteer.launch({
      headless: this.config.headless === false ? false : true,
      args,
      acceptInsecureCerts: Boolean(this.config.allowInsecureCerts),
      defaultViewport: null,
      ...(executablePath ? { executablePath } : {}),
    });
  }

  async _getSharedBrowser() {
    if (this.sharedBrowser && this.sharedBrowser.connected) {
      return this.sharedBrowser;
    }
    if (!this._launchPromise) {
      this._launchPromise = this._launchBrowser().then((b) => {
        this.sharedBrowser = b;
        this._launchPromise = null;
        return b;
      });
    }
    return this._launchPromise;
  }

  /**
   * Prepare an upstream proxy URL for Chromium. If username/password are set on an HTTP/HTTPS proxy,
   * proxy-chain spins up a local unauthenticated tunnel so Chromium routes cleanly without auth popups.
   */
  async _prepareProxyServer(proxy) {
    if (!proxy || !proxy.host) {
      return { proxyServer: null, anonymizedUrl: null, needsPageAuth: false };
    }

    const proto = proxy.protocol || 'http';
    if (proxy.username && (proto === 'http' || proto === 'https')) {
      const upstream = `${proto}://${encodeURIComponent(proxy.username)}:${encodeURIComponent(proxy.password || '')}@${proxy.host}:${proxy.port}`;
      const localUrl = await ProxyChain.anonymizeProxy(upstream);
      return { proxyServer: localUrl, anonymizedUrl: localUrl, needsPageAuth: false };
    }

    const rawUrl = `${proto}://${proxy.host}:${proxy.port}`;
    return {
      proxyServer: rawUrl,
      anonymizedUrl: null,
      needsPageAuth: Boolean(proxy.username),
    };
  }

  /**
   * Run a callback inside an isolated Puppeteer context & page configured for session geo/proxy.
   * @param {object} session
   * @param {(ctx: { page: UnifiedPage, rawPage: any, context: any, browser: any, engine: string }) => Promise<any>} fn
   */
  async runWithSession(session, fn) {
    const isolation = this.config.sessionIsolation || 'context';
    let dedicatedBrowser = null;
    let context = null;
    let rawPage = null;
    let anonymizedUrl = null;

    try {
      const prepared = await this._prepareProxyServer(session.proxy);
      anonymizedUrl = prepared.anonymizedUrl;

      let browser;
      if (isolation === 'browser') {
        dedicatedBrowser = await this._launchBrowser(prepared.proxyServer);
        browser = dedicatedBrowser;
        context = browser.defaultBrowserContext();
      } else {
        browser = await this._getSharedBrowser();
        context = await browser.createBrowserContext(
          prepared.proxyServer ? { proxyServer: prepared.proxyServer } : {}
        );
      }

      rawPage = await context.newPage();
      rawPage.setDefaultNavigationTimeout(this.config.navigationTimeoutMs || 30000);
      rawPage.setDefaultTimeout(this.config.actionTimeoutMs || 15000);

      if (prepared.needsPageAuth && session.proxy?.username) {
        await rawPage.authenticate({
          username: session.proxy.username,
          password: session.proxy.password || '',
        });
      }

      if (session.geo?.viewport) {
        await rawPage.setViewport(session.geo.viewport);
      }
      if (session.geo?.timezoneId) {
        await rawPage.emulateTimezone(session.geo.timezoneId).catch(() => {});
      }
      if (session.geo?.acceptLanguage) {
        await rawPage.setExtraHTTPHeaders({
          'Accept-Language': session.geo.acceptLanguage,
        });
      }

      const page = new UnifiedPage('puppeteer', rawPage, {
        navigationTimeoutMs: this.config.navigationTimeoutMs,
        actionTimeoutMs: this.config.actionTimeoutMs,
        interactionPacing: this.config.interactionPacing,
      });

      return await fn({
        page,
        rawPage,
        context,
        browser,
        engine: 'puppeteer',
      });
    } finally {
      if (rawPage && isolation === 'browser') {
        await rawPage.close().catch(() => {});
      }
      if (context && isolation !== 'browser') {
        await Promise.race([
          context.close().catch(() => {}),
          new Promise((r) => setTimeout(r, 3000)),
        ]);
      }
      if (dedicatedBrowser) {
        await Promise.race([
          dedicatedBrowser.close().catch(() => {}),
          new Promise((r) => setTimeout(r, 4000)),
        ]);
      }
      if (anonymizedUrl) {
        await ProxyChain.closeAnonymizedProxy(anonymizedUrl, true).catch(() => {});
      }
    }
  }

  async close() {
    if (this.sharedBrowser) {
      await Promise.race([
        this.sharedBrowser.close().catch(() => {}),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
      this.sharedBrowser = null;
    }
  }
}

module.exports = {
  PuppeteerEngine,
};
