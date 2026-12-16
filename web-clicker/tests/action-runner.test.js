'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { interpolate, runWorkflow } = require('../src/runner/action-runner');
const { loadConfig, validateConfig, parseViewportString } = require('../src/config');

test('interpolate replaces nested vars, session, and extracted tokens', () => {
  const ctx = {
    vars: { targetUrl: 'https://example.org', searchTerm: 'playwright' },
    session: { id: 'wc_us_00001_abc123', country: 'US' },
    extracted: { item: '42' },
  };

  const step = interpolate(
    {
      type: 'fill',
      selector: '#q',
      value: '{{vars.searchTerm}}-{{session.country}}-{{extracted.item}}',
      meta: ['{{session.id}}', '{{vars.targetUrl}}'],
    },
    ctx
  );

  assert.equal(step.value, 'playwright-US-42');
  assert.deepEqual(step.meta, ['wc_us_00001_abc123', 'https://example.org']);
});

test('validateConfig catches invalid engine/browser/concurrency combinations', () => {
  const valid = loadConfig({ engine: 'playwright', browser: 'chromium', concurrency: 4, sessions: 10 }, process.cwd());
  assert.equal(valid.engine, 'playwright');
  assert.equal(valid.concurrency, 4);

  assert.throws(
    () => validateConfig({ ...valid, engine: 'puppeteer', browserType: 'firefox' }),
    /only supports browserType "chromium"/
  );
  assert.throws(
    () => validateConfig({ ...valid, concurrency: 0 }),
    /Invalid concurrency/
  );
});

test('runWorkflow rejects non-http/https URL schemes', async () => {
  await assert.rejects(
    () =>
      runWorkflow({
        page: { goto: async () => ({ status: 200, url: 'about:blank' }) },
        workflow: { steps: [{ type: 'goto', url: 'file:///C:/Windows/System32/drivers/etc/hosts' }] },
        session: { sessionId: 's1', index: 0, country: 'US', geo: {} },
      }),
    /Blocked unsafe URL protocol/
  );
});

test('loadConfig reads BROWSER_LOCALE, BROWSER_TIMEZONE, BROWSER_VIEWPORT and enforces allowInsecureCerts=false default', () => {
  const prevLocale = process.env.BROWSER_LOCALE;
  const prevTz = process.env.BROWSER_TIMEZONE;
  const prevVp = process.env.BROWSER_VIEWPORT;

  try {
    process.env.BROWSER_LOCALE = 'en-GB';
    process.env.BROWSER_TIMEZONE = 'America/Denver';
    process.env.BROWSER_VIEWPORT = '1440x900';

    const cfg = loadConfig({}, process.cwd());
    assert.equal(cfg.allowInsecureCerts, false);
    assert.equal(cfg.browserDefaults.locale, 'en-GB');
    assert.equal(cfg.browserDefaults.timezone, 'America/Denver');
    assert.deepEqual(cfg.browserDefaults.viewport, { width: 1440, height: 900 });

    assert.throws(() => parseViewportString('not-a-viewport'), /Invalid BROWSER_VIEWPORT/);
  } finally {
    if (prevLocale === undefined) delete process.env.BROWSER_LOCALE;
    else process.env.BROWSER_LOCALE = prevLocale;
    if (prevTz === undefined) delete process.env.BROWSER_TIMEZONE;
    else process.env.BROWSER_TIMEZONE = prevTz;
    if (prevVp === undefined) delete process.env.BROWSER_VIEWPORT;
    else process.env.BROWSER_VIEWPORT = prevVp;
  }
});
