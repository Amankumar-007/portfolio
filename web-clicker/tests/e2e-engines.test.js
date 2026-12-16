'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runOrchestrator } = require('../src/runner/orchestrator');

/**
 * Start a local target web server with an interactive form + challenge fixture.
 */
function startTargetServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');

    if (url.pathname === '/challenge') {
      res.writeHead(403, { 'Content-Type': 'text/html' });
      res.end('<html><head><title>Just a moment...</title></head><body><iframe src="https://challenges.cloudflare.com/turnstile"></iframe><p>Verify you are human</p></body></html>');
      return;
    }

    if (url.pathname === '/submitted') {
      const name = url.searchParams.get('name') || '';
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`<html><head><title>Submitted</title></head><body><h1 id="result">Hello ${name}</h1></body></html>`);
      return;
    }

    if (url.pathname === '/next-page') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><head><title>Next Page</title></head><body><h1>Second Page</h1></body></html>');
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html>
      <html>
        <head><title>Web Clicker Fixture</title></head>
        <body>
          <h1>Test Harness</h1>
          <a id="next-link" href="/next-page">Next Page</a>
          <form action="/submitted" method="GET">
            <input id="name-input" name="name" type="text" />
            <button id="submit-btn" type="submit">Send</button>
          </form>
          <div id="tz"></div>
          <script>
            document.getElementById('tz').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone;
          </script>
        </body>
      </html>`);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

/**
 * Start an authenticated local HTTP forward/CONNECT proxy server on 127.0.0.1.
 * Records every Proxy-Authorization username seen so tests prove real browser proxy routing.
 */
function startAuthProxyServer(expectedPassword = 'secret') {
  const seenUsers = [];

  const checkAuth = (req) => {
    const header = req.headers['proxy-authorization'] || '';
    if (!header.startsWith('Basic ')) return null;
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    if (idx === -1) return null;
    const user = decoded.slice(0, idx);
    const pass = decoded.slice(idx + 1);
    if (pass !== expectedPassword) return null;
    return user;
  };

  const server = http.createServer((req, res) => {
    const user = checkAuth(req);
    if (!user) {
      res.writeHead(407, { 'Proxy-Authenticate': 'Basic realm="test"' });
      res.end('Proxy auth required');
      return;
    }
    seenUsers.push(user);

    const target = new URL(req.url);
    const fwdHeaders = { ...req.headers };
    delete fwdHeaders['proxy-authorization'];
    delete fwdHeaders['proxy-connection'];

    const proxyReq = http.request(
      {
        hostname: target.hostname,
        port: target.port || 80,
        path: `${target.pathname}${target.search}`,
        method: req.method,
        headers: fwdHeaders,
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );
    proxyReq.on('error', (err) => {
      res.writeHead(502);
      res.end(err.message);
    });
    req.pipe(proxyReq);
  });

  server.on('connect', (req, clientSocket, head) => {
    const user = checkAuth(req);
    if (!user) {
      clientSocket.write('HTTP/1.1 407 Proxy Authentication Required\r\nProxy-Authenticate: Basic realm="test"\r\n\r\n');
      clientSocket.destroy();
      return;
    }
    seenUsers.push(user);
    const [host, portStr] = req.url.split(':');
    const upstream = net.connect(Number(portStr) || 443, host, () => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head && head.length) upstream.write(head);
      upstream.pipe(clientSocket);
      clientSocket.pipe(upstream);
    });
    upstream.on('error', () => clientSocket.destroy());
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        port: addr.port,
        seenUsers,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('E2E: Playwright and Puppeteer mixed run routes US & IN sessions through auth proxy and runs workflow steps', { timeout: 60000 }, async () => {
  const target = await startTargetServer();
  const proxy = await startAuthProxyServer('secret');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wc-e2e-'));
  const workflowFile = path.join(tmpDir, 'workflow.json');
  const screenshotsDir = path.join(tmpDir, 'screenshots');

  fs.writeFileSync(
    workflowFile,
    JSON.stringify({
      name: 'e2e-form-check',
      steps: [
        { type: 'goto', url: '{{vars.targetUrl}}' },
        { type: 'waitForSelector', selector: '#name-input' },
        { type: 'extract', name: 'timezone', selector: '#tz' },
        { type: 'fill', selector: '#name-input', value: '{{session.country}}-tester' },
        { type: 'click', selector: '#submit-btn' },
        { type: 'waitForSelector', selector: '#result' },
        { type: 'assertText', selector: '#result', contains: 'Hello' },
        { type: 'extract', name: 'greeting', selector: '#result' },
        { type: 'screenshot', label: 'done' },
      ],
    }),
    'utf8'
  );

  try {
    const config = {
      engine: 'mixed',
      browserType: 'chromium',
      headless: true,
      concurrency: 2,
      totalSessions: 4,
      countries: ['US', 'IN'],
      countryWeights: { US: 0.5, IN: 0.5 },
      sessionIsolation: 'context',
      navigationTimeoutMs: 15000,
      actionTimeoutMs: 10000,
      maxRetries: 0,
      retryDelayMs: 0,
      staggerStartMs: 0,
      stopOnChallenge: true,
      proxy: {
        mode: 'gateway',
        protocol: 'http',
        host: '127.0.0.1',
        port: proxy.port,
        usernameTemplate: 'user-{countryLower}-sess-{session}',
        passwordTemplate: 'secret',
        sessionPrefix: 'e2e',
        seed: 7,
      },
      workflowPath: workflowFile,
      vars: { targetUrl: target.baseUrl },
      artifacts: {
        reportsDir: path.join(tmpDir, 'reports'),
        screenshotsDir,
        saveScreenshots: true,
      },
    };

    const outcome = await runOrchestrator(config, { saveReport: true });

    assert.equal(outcome.summary.totalSessions, 4);
    assert.equal(outcome.summary.succeeded, 4);
    assert.equal(outcome.summary.failed, 0);
    assert.equal(outcome.summary.byCountry.US.success, 2);
    assert.equal(outcome.summary.byCountry.IN.success, 2);
    assert.equal(outcome.summary.byEngine.playwright.success, 2);
    assert.equal(outcome.summary.byEngine.puppeteer.success, 2);

    // Confirm local proxy received unique authenticated US & IN session credentials
    const distinctProxyUsers = new Set(proxy.seenUsers);
    assert.ok(distinctProxyUsers.size >= 4, `Expected >=4 distinct proxy users, got ${distinctProxyUsers.size}`);
    assert.ok([...distinctProxyUsers].some((u) => u.startsWith('user-us-sess-')));
    assert.ok([...distinctProxyUsers].some((u) => u.startsWith('user-in-sess-')));

    // Confirm timezone emulation and screenshots
    for (const r of outcome.results) {
      assert.equal(r.output.extracted.greeting, `Hello ${r.country}-tester`);
      if (r.country === 'IN') {
        assert.ok(
          ['Asia/Kolkata', 'Asia/Calcutta'].includes(r.output.extracted.timezone),
          `Expected Indian timezone, got ${r.output.extracted.timezone}`
        );
      } else {
        assert.ok(r.output.extracted.timezone.startsWith('America/'));
      }
      assert.equal(r.output.screenshots.length, 1);
      assert.ok(fs.existsSync(r.output.screenshots[0]));
    }
    assert.ok(fs.existsSync(outcome.reportPath));
  } finally {
    await proxy.close();
    await target.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('E2E: Custom JS task module runs on Playwright and stops cleanly on challenge gate', { timeout: 60000 }, async () => {
  const target = await startTargetServer();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wc-task-'));
  const taskFile = path.join(tmpDir, 'custom-task.js');

  fs.writeFileSync(
    taskFile,
    `'use strict';
module.exports = async function({ page, session, vars }) {
  const res = await page.goto(vars.targetUrl);
  const heading = await page.extractText('h1');
  return { status: res.status, heading, country: session.country };
};`,
    'utf8'
  );

  try {
    const taskOutcome = await runOrchestrator(
      {
        engine: 'playwright',
        browserType: 'chromium',
        headless: true,
        concurrency: 2,
        totalSessions: 2,
        countries: ['US', 'IN'],
        countryWeights: { US: 0.5, IN: 0.5 },
        sessionIsolation: 'context',
        navigationTimeoutMs: 15000,
        actionTimeoutMs: 10000,
        maxRetries: 0,
        retryDelayMs: 0,
        staggerStartMs: 0,
        stopOnChallenge: true,
        proxy: { mode: 'direct', seed: 10 },
        taskPath: taskFile,
        vars: { targetUrl: target.baseUrl },
        artifacts: { reportsDir: tmpDir, screenshotsDir: tmpDir },
      },
      { saveReport: false }
    );

    assert.equal(taskOutcome.summary.succeeded, 2);
    assert.equal(taskOutcome.results[0].output.heading, 'Test Harness');

    const workflowFile = path.join(tmpDir, 'challenge-wf.json');
    fs.writeFileSync(
      workflowFile,
      JSON.stringify({ steps: [{ type: 'goto', url: '{{vars.targetUrl}}/challenge' }] }),
      'utf8'
    );

    const blockedOutcome = await runOrchestrator(
      {
        engine: 'playwright',
        browserType: 'chromium',
        headless: true,
        concurrency: 1,
        totalSessions: 1,
        countries: ['US'],
        sessionIsolation: 'context',
        navigationTimeoutMs: 15000,
        actionTimeoutMs: 10000,
        maxRetries: 2,
        retryDelayMs: 0,
        staggerStartMs: 0,
        stopOnChallenge: true,
        proxy: { mode: 'direct', seed: 11 },
        workflowPath: workflowFile,
        vars: { targetUrl: target.baseUrl },
        artifacts: { reportsDir: tmpDir, screenshotsDir: tmpDir },
      },
      { saveReport: false }
    );

    assert.equal(blockedOutcome.summary.blocked, 1);
    assert.equal(blockedOutcome.results[0].attempts, 1); // Did not retry to bypass challenge

    const humanWf = path.join(tmpDir, 'human-wf.json');
    fs.writeFileSync(
      humanWf,
      JSON.stringify({
        steps: [
          { type: 'goto', url: '{{vars.targetUrl}}' },
          { type: 'scroll', y: 150 },
        ],
      }),
      'utf8'
    );

    const humanOutcome = await runOrchestrator(
      {
        engine: 'playwright',
        browserType: 'chromium',
        headless: true,
        deviceMix: 'mixed',
        interactionPacing: 'human',
        dwellTimeMs: 50,
        followInternalLinks: 1,
        concurrency: 1,
        totalSessions: 2,
        countries: ['US', 'IN'],
        countryWeights: { US: 0.5, IN: 0.5 },
        sessionIsolation: 'context',
        navigationTimeoutMs: 15000,
        actionTimeoutMs: 10000,
        maxRetries: 0,
        retryDelayMs: 0,
        staggerStartMs: 0,
        stopOnChallenge: true,
        proxy: { mode: 'direct', seed: 12 },
        workflowPath: humanWf,
        vars: { targetUrl: target.baseUrl },
        artifacts: { reportsDir: tmpDir, screenshotsDir: tmpDir },
      },
      { saveReport: false }
    );

    assert.equal(humanOutcome.summary.succeeded, 2);
    assert.ok(humanOutcome.results[0].output.visitedUrls.some((u) => u.includes('/next-page')));
  } finally {
    await target.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('E2E: browserDefaults (locale, timezone, viewport) apply consistently in Playwright and Puppeteer while security defaults remain active', { timeout: 60000 }, async () => {
  const target = await startTargetServer();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wc-defaults-'));
  const taskFile = path.join(tmpDir, 'inspect-env-task.js');

  fs.writeFileSync(
    taskFile,
    `'use strict';
module.exports = async function({ page, vars }) {
  await page.goto(vars.targetUrl);
  const env = await page.evaluate(() => ({
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    width: window.innerWidth,
    height: window.innerHeight,
    language: navigator.language,
  }));
  return env;
};`,
    'utf8'
  );

  try {
    const outcome = await runOrchestrator(
      {
        engine: 'mixed',
        browserType: 'chromium',
        headless: true,
        allowInsecureCerts: false,
        concurrency: 2,
        totalSessions: 2,
        countries: ['US', 'IN'],
        countryWeights: { US: 0.5, IN: 0.5 },
        sessionIsolation: 'context',
        navigationTimeoutMs: 15000,
        actionTimeoutMs: 10000,
        maxRetries: 0,
        retryDelayMs: 0,
        staggerStartMs: 0,
        stopOnChallenge: true,
        browserDefaults: {
          locale: 'en-US',
          timezone: 'America/Denver',
          viewport: { width: 1280, height: 720 },
        },
        proxy: { mode: 'direct', seed: 19 },
        taskPath: taskFile,
        vars: { targetUrl: target.baseUrl },
        artifacts: { reportsDir: tmpDir, screenshotsDir: tmpDir },
      },
      { saveReport: false }
    );

    assert.equal(outcome.summary.succeeded, 2);
    for (const r of outcome.results) {
      assert.equal(r.output.timezone, 'America/Denver');
      assert.equal(r.output.width, 1280);
      assert.equal(r.output.height, 720);
      assert.ok(r.output.language.startsWith('en'));
    }
  } finally {
    await target.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
