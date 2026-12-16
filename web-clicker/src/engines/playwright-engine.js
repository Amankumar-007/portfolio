'use strict';

const playwright = require('playwright');
const { UnifiedPage } = require('./unified-page');
const { resolvePlaywrightExecutable } = require('./browser-locator');

function toPlaywrightProxy(proxy) {
  if (!proxy || !proxy.host) return undefined;
  const proto = proxy.protocol || 'http';
  const out = {
    server: `${proto}://${proxy.host}:${proxy.port}`,
  };
  if (proxy.username) out.username = proxy.username;
  if (proxy.password) out.password = proxy.password || '';
  return out;
}

/**
 * Playwright engine adapter supporting Chromium, Firefox, and WebKit,
 * with isolated per-proxy BrowserContexts or per-session Browser launches.
 */
class PlaywrightEngine {
  constructor(config = {}) {
    this.config = config;
    this.browserTypeName = config.browserType || 'chromium';
    this.pwType = playwright[this.browserTypeName];
    if (!this.pwType) {
      throw new Error(`Unsupported Playwright browserType: ${this.browserTypeName}`);
    }
    this.sharedDirectBrowser = null;
    this.sharedProxyBrowser = null;
    this._directLaunchPromise = null;
    this._proxyLaunchPromise = null;
  }

  async _launchBrowser(launchProxyOption = undefined) {
    const executablePath = resolvePlaywrightExecutable(this.pwType, this.browserTypeName);
    const launchOptions = {
      headless: this.config.headless !== false,
      ...(executablePath ? { executablePath } : {}),
      ...(launchProxyOption ? { proxy: launchProxyOption } : {}),
    };
    if (this.browserTypeName === 'chromium') {
      const args = [
        '--disable-dev-shm-usage',
        '--disable-background-networking',
        '--webrtc-ip-handling-policy=disable_non_proxied_udp',
      ];
      if (process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0) {
        args.push('--no-sandbox', '--disable-setuid-sandbox');
      }
      launchOptions.args = args;
    }
    return this.pwType.launch(launchOptions);
  }

  async _getSharedBrowser(usesProxy) {
    if (!usesProxy) {
      if (this.sharedDirectBrowser && this.sharedDirectBrowser.isConnected()) {
        return this.sharedDirectBrowser;
      }
      if (!this._directLaunchPromise) {
        this._directLaunchPromise = this._launchBrowser().then((b) => {
          this.sharedDirectBrowser = b;
          this._directLaunchPromise = null;
          return b;
        });
      }
      return this._directLaunchPromise;
    }

    if (this.sharedProxyBrowser && this.sharedProxyBrowser.isConnected()) {
      return this.sharedProxyBrowser;
    }
    if (!this._proxyLaunchPromise) {
      // Chromium requires a placeholder launch proxy so newContext({ proxy }) works per-context
      const placeholderProxy =
        this.browserTypeName === 'chromium'
          ? { server: 'http://per-context' }
          : undefined;
      this._proxyLaunchPromise = this._launchBrowser(placeholderProxy).then((b) => {
        this.sharedProxyBrowser = b;
        this._proxyLaunchPromise = null;
        return b;
      });
    }
    return this._proxyLaunchPromise;
  }

  /**
   * Run a callback inside an isolated Playwright context & page configured for session geo/proxy.
   * @param {object} session
   * @param {(ctx: { page: UnifiedPage, rawPage: any, context: any, browser: any, engine: string }) => Promise<any>} fn
   */
  async runWithSession(session, fn) {
    const isolation = this.config.sessionIsolation || 'context';
    const pwProxy = toPlaywrightProxy(session.proxy);
    let dedicatedBrowser = null;
    let context = null;

    try {
      let browser;
      if (isolation === 'browser') {
        dedicatedBrowser = await this._launchBrowser(pwProxy);
        browser = dedicatedBrowser;
      } else {
        browser = await this._getSharedBrowser(Boolean(pwProxy));
      }

      const vp = session.geo?.viewport || { width: 1366, height: 768 };
      const contextOpts = {
        locale: session.geo?.locale || 'en-US',
        timezoneId: session.geo?.timezoneId || 'America/New_York',
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.deviceScaleFactor || 1,
        ...(this.browserTypeName !== 'firefox' && vp.isMobile !== undefined
          ? { isMobile: Boolean(vp.isMobile), hasTouch: Boolean(vp.hasTouch) }
          : {}),
        ignoreHTTPSErrors: Boolean(this.config.allowInsecureCerts),
        extraHTTPHeaders: {
          'Accept-Language': session.geo?.acceptLanguage || 'en-US,en;q=0.9',
        },
      };

      if (pwProxy && isolation !== 'browser') {
        contextOpts.proxy = pwProxy;
      }

      context = await browser.newContext(contextOpts);
      const rawPage = await context.newPage();
      rawPage.setDefaultNavigationTimeout(this.config.navigationTimeoutMs || 30000);
      rawPage.setDefaultTimeout(this.config.actionTimeoutMs || 15000);

      const page = new UnifiedPage('playwright', rawPage, {
        navigationTimeoutMs: this.config.navigationTimeoutMs,
        actionTimeoutMs: this.config.actionTimeoutMs,
        interactionPacing: this.config.interactionPacing,
      });

      return await fn({
        page,
        rawPage,
        context,
        browser,
        engine: 'playwright',
      });
    } finally {
      if (context) {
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
    }
  }

  async close() {
    const closers = [];
    for (const browser of [this.sharedDirectBrowser, this.sharedProxyBrowser]) {
      if (browser) {
        closers.push(
          Promise.race([
            browser.close().catch(() => {}),
            new Promise((r) => setTimeout(r, 4000)),
          ])
        );
      }
    }
    this.sharedDirectBrowser = null;
    this.sharedProxyBrowser = null;
    await Promise.all(closers);
  }
}

module.exports = {
  PlaywrightEngine,
  toPlaywrightProxy,
};
