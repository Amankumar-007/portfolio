'use strict';

const { PlaywrightEngine } = require('./playwright-engine');
const { PuppeteerEngine } = require('./puppeteer-engine');

/**
 * EnginePool creates and manages Playwright and/or Puppeteer engine instances.
 * In "mixed" mode, sessions alternate deterministically between Playwright and Puppeteer.
 */
class EnginePool {
  constructor(config = {}) {
    this.config = config;
    this.mode = config.engine || 'playwright';
    this.engines = {};

    if (this.mode === 'playwright' || this.mode === 'mixed') {
      this.engines.playwright = new PlaywrightEngine(config);
    }
    if (this.mode === 'puppeteer' || this.mode === 'mixed') {
      this.engines.puppeteer = new PuppeteerEngine(config);
    }
  }

  pickEngine(sessionIndex = 0) {
    if (this.mode === 'playwright') return this.engines.playwright;
    if (this.mode === 'puppeteer') return this.engines.puppeteer;
    return sessionIndex % 2 === 0 ? this.engines.playwright : this.engines.puppeteer;
  }

  async runWithSession(session, fn) {
    const adapter = this.pickEngine(session.index || 0);
    return adapter.runWithSession(session, fn);
  }

  async close() {
    await Promise.all(
      Object.values(this.engines).map((eng) => eng.close().catch(() => {}))
    );
  }
}

module.exports = {
  EnginePool,
  PlaywrightEngine,
  PuppeteerEngine,
};
