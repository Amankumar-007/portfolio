'use strict';

/**
 * Example custom JavaScript task module for web-clicker.
 * Receives both the cross-engine `page` (UnifiedPage) and the native `rawPage`
 * (Playwright Page or Puppeteer Page) so you can run any custom browser actions.
 *
 * Usage:
 *   node src/cli.js --task ./tasks/example-task.js --url https://example.com --sessions 10 --countries US,IN
 */
module.exports = {
  name: 'example-custom-task',

  /**
   * @param {object} ctx
   * @param {import('../src/engines/unified-page').UnifiedPage} ctx.page
   * @param {any} ctx.rawPage
   * @param {any} ctx.context
   * @param {string} ctx.engine
   * @param {object} ctx.session
   * @param {object} ctx.vars
   */
  async run({ page, engine, session, vars }) {
    const targetUrl = vars.targetUrl || 'https://example.com';
    const nav = await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

    await page.waitForSelector('h1');
    const heading = await page.extractText('h1');
    const timezoneObserved = await page.evaluate(
      () => Intl.DateTimeFormat().resolvedOptions().timeZone
    );

    return {
      finalUrl: nav.url,
      httpStatus: nav.status,
      extracted: {
        heading,
        timezoneObserved,
        country: session.country,
        engine,
      },
    };
  },
};
