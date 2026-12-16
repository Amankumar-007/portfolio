'use strict';

/**
 * UnifiedPage normalizes common actions across Playwright and Puppeteer Page objects
 * while still exposing rawPage() for engine-specific features.
 */
class UnifiedPage {
  /**
   * @param {'playwright'|'puppeteer'} engineName
   * @param {any} rawPage
   * @param {object} [defaults]
   */
  constructor(engineName, rawPage, defaults = {}) {
    this.engineName = engineName;
    this._page = rawPage;
    this.navigationTimeoutMs = defaults.navigationTimeoutMs || 30000;
    this.actionTimeoutMs = defaults.actionTimeoutMs || 15000;
    this.pacing = defaults.interactionPacing || 'standard';
  }

  raw() {
    return this._page;
  }

  async goto(url, opts = {}) {
    const timeout = opts.timeout ?? this.navigationTimeoutMs;
    const waitUntil = opts.waitUntil ?? 'domcontentloaded';
    const response = await this._page.goto(url, { waitUntil, timeout });
    return {
      status: response ? response.status() : null,
      url: this._page.url(),
    };
  }

  async waitForSelector(selector, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    if (this.engineName === 'playwright') {
      await this._page.waitForSelector(selector, {
        state: opts.state || 'visible',
        timeout,
      });
      return;
    }
    await this._page.waitForSelector(selector, {
      visible: opts.state !== 'attached',
      hidden: opts.state === 'hidden' || opts.state === 'detached',
      timeout,
    });
  }

  async waitForTimeout(ms) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  async click(selector, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    if (this.pacing === 'human' && !opts.force) {
      await this.scroll({ selector }).catch(() => {});
      await this.hover(selector, { timeout }).catch(() => {});
      await this.waitForTimeout(120 + Math.floor(Math.random() * 160));
    }
    if (this.engineName === 'playwright') {
      await this._page.click(selector, {
        timeout,
        force: Boolean(opts.force),
      });
      return;
    }
    await this._page.waitForSelector(selector, { visible: !opts.force, timeout });
    await this._page.click(selector);
  }

  async fill(selector, value, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    const strValue = String(value ?? '');
    if (this.pacing === 'human') {
      await this.scroll({ selector }).catch(() => {});
      await this.waitForTimeout(80 + Math.floor(Math.random() * 120));
      if (this.engineName === 'playwright') {
        await this._page.fill(selector, '', { timeout });
        await this._page.type(selector, strValue, { delay: 30 + Math.floor(Math.random() * 35) });
      } else {
        await this._page.waitForSelector(selector, { visible: true, timeout });
        await this._page.$eval(selector, (el) => {
          if ('value' in el) el.value = '';
        });
        await this._page.type(selector, strValue, { delay: 30 + Math.floor(Math.random() * 35) });
      }
      return;
    }
    if (this.engineName === 'playwright') {
      await this._page.fill(selector, strValue, { timeout });
      return;
    }
    await this._page.waitForSelector(selector, { visible: true, timeout });
    await this._page.$eval(selector, (el) => {
      if ('value' in el) el.value = '';
    });
    await this._page.type(selector, strValue);
  }

  async type(selector, text, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    const delay = opts.delayMs ?? 20;
    const strText = String(text ?? '');
    if (this.engineName === 'playwright') {
      await this._page.waitForSelector(selector, { state: 'visible', timeout });
      await this._page.type(selector, strText, { delay });
      return;
    }
    await this._page.waitForSelector(selector, { visible: true, timeout });
    await this._page.type(selector, strText, { delay });
  }

  async press(key, selector = null, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    if (selector) {
      if (this.engineName === 'playwright') {
        await this._page.press(selector, key, { timeout });
      } else {
        await this._page.waitForSelector(selector, { visible: true, timeout });
        await this._page.focus(selector);
        await this._page.keyboard.press(key);
      }
      return;
    }
    await this._page.keyboard.press(key);
  }

  async select(selector, value, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    if (this.engineName === 'playwright') {
      await this._page.selectOption(selector, value, { timeout });
      return;
    }
    await this._page.waitForSelector(selector, { visible: true, timeout });
    await this._page.select(selector, ...(Array.isArray(value) ? value : [value]));
  }

  async hover(selector, opts = {}) {
    const timeout = opts.timeout ?? this.actionTimeoutMs;
    if (this.engineName === 'playwright') {
      await this._page.hover(selector, { timeout });
      return;
    }
    await this._page.waitForSelector(selector, { visible: true, timeout });
    await this._page.hover(selector);
  }

  async scroll({ x = 0, y = 400, selector = null, toBottom = false } = {}) {
    if (selector) {
      await this._page.$eval(selector, (el) => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }
    if (this.pacing === 'human' && !toBottom && Math.abs(y) > 120) {
      const steps = 4;
      const chunk = Math.round(y / steps);
      for (let s = 0; s < steps; s++) {
        await this._page.evaluate(({ sx, sy }) => window.scrollBy(sx, sy), { sx: Math.round(x / steps), sy: chunk });
        await this.waitForTimeout(90 + Math.floor(Math.random() * 80));
      }
      return;
    }
    await this._page.evaluate(
      ({ sx, sy, bottom }) => {
        if (bottom) {
          window.scrollTo(0, document.documentElement.scrollHeight);
        } else {
          window.scrollBy(sx, sy);
        }
      },
      { sx: x, sy: y, bottom: Boolean(toBottom) }
    );
  }

  async getSameOriginLinks(limit = 15) {
    return this._page.evaluate((maxCount) => {
      const origin = window.location.origin;
      const current = window.location.href;
      const seen = new Set([current]);
      const links = [];
      for (const a of document.querySelectorAll('a[href]')) {
        try {
          const rect = a.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const u = new URL(a.getAttribute('href'), current);
          if (u.origin !== origin) continue;
          if (!['http:', 'https:'].includes(u.protocol)) continue;
          u.hash = '';
          const href = u.toString();
          if (!seen.has(href)) {
            seen.add(href);
            links.push(href);
            if (links.length >= maxCount) break;
          }
        } catch {}
      }
      return links;
    }, limit);
  }

  async extractText(selector, all = false) {
    if (all) {
      return this._page.$$eval(selector, (els) =>
        els.map((el) => (el.textContent || '').trim())
      );
    }
    return this._page.$eval(selector, (el) => (el.textContent || '').trim());
  }

  async extractAttr(selector, attribute, all = false) {
    if (all) {
      return this._page.$$eval(
        selector,
        (els, attr) => els.map((el) => el.getAttribute(attr)),
        attribute
      );
    }
    return this._page.$eval(
      selector,
      (el, attr) => el.getAttribute(attr),
      attribute
    );
  }

  async screenshot(filePath, opts = {}) {
    await this._page.screenshot({
      path: filePath,
      fullPage: Boolean(opts.fullPage),
    });
    return filePath;
  }

  async evaluate(fnOrCode, ...args) {
    return this._page.evaluate(fnOrCode, ...args);
  }

  url() {
    return this._page.url();
  }

  async title() {
    return this._page.title();
  }

  async content() {
    return this._page.content();
  }
}

module.exports = {
  UnifiedPage,
};
