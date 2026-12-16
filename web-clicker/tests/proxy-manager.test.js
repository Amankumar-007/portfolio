'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ProxyManager, parseProxyLine } = require('../src/proxy/proxy-manager');

test('parseProxyLine parses URL, colon-delimited, and country-tagged formats', () => {
  const p1 = parseProxyLine('http://alice:s3cr3t@10.0.0.1:8080#US');
  assert.deepEqual(p1, {
    protocol: 'http',
    host: '10.0.0.1',
    port: 8080,
    username: 'alice',
    password: 's3cr3t',
    country: 'US',
  });

  const p2 = parseProxyLine('socks5://10.0.0.2:1080|in');
  assert.deepEqual(p2, {
    protocol: 'socks5',
    host: '10.0.0.2',
    port: 1080,
    username: '',
    password: '',
    country: 'IN',
  });

  const p3 = parseProxyLine('192.168.1.5:3128:bob:pass#IN');
  assert.deepEqual(p3, {
    protocol: 'http',
    host: '192.168.1.5',
    port: 3128,
    username: 'bob',
    password: 'pass',
    country: 'IN',
  });

  assert.equal(parseProxyLine('# comment line'), null);
  assert.equal(parseProxyLine('not-a-proxy'), null);
});

test('ProxyManager generates 10,000 unique US and India gateway sessions with aligned geo profiles', () => {
  const manager = new ProxyManager({
    countries: ['US', 'IN'],
    countryWeights: { US: 0.5, IN: 0.5 },
    totalSessions: 10000,
    proxyConfig: {
      mode: 'gateway',
      protocol: 'http',
      host: 'gate.test-proxy.internal',
      port: 7777,
      usernameTemplate: 'user-demo-country-{countryLower}-session-{session}',
      passwordTemplate: 'pw-{seed}',
      sessionPrefix: 'wc',
      seed: 42,
    },
  });

  const plan = manager.generateSessionPlan();
  assert.equal(plan.length, 10000);

  const uniqueSessions = new Set();
  const uniqueUsernames = new Set();
  let usCount = 0;
  let inCount = 0;

  for (const s of plan) {
    uniqueSessions.add(s.sessionId);
    uniqueUsernames.add(s.proxy.username);
    assert.ok(s.proxy.username.includes(`-country-${s.country.toLowerCase()}-session-${s.sessionId}`));
    assert.equal(s.proxy.password, 'pw-42');
    assert.equal(s.proxy.host, 'gate.test-proxy.internal');
    assert.equal(s.proxy.port, 7777);

    if (s.country === 'US') {
      usCount++;
      assert.equal(s.geo.locale, 'en-US');
      assert.ok(s.geo.timezoneId.startsWith('America/'));
    } else if (s.country === 'IN') {
      inCount++;
      assert.equal(s.geo.locale, 'en-IN');
      assert.equal(s.geo.timezoneId, 'Asia/Kolkata');
    } else {
      assert.fail(`Unexpected country ${s.country}`);
    }
  }

  assert.equal(uniqueSessions.size, 10000);
  assert.equal(uniqueUsernames.size, 10000);
  assert.equal(usCount, 5000);
  assert.equal(inCount, 5000);
});

test('ProxyManager list mode filters by country and quarantines failing proxies', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wc-proxy-test-'));
  const listFile = path.join(tmpDir, 'proxies.txt');
  fs.writeFileSync(
    listFile,
    [
      'http://u1:p1@1.1.1.1:8000#US',
      'http://u2:p2@2.2.2.2:8000#IN',
      'http://u3:p3@3.3.3.3:8000#DE',
      'http://u4:p4@4.4.4.4:8000#US',
    ].join('\n'),
    'utf8'
  );

  try {
    const manager = new ProxyManager({
      countries: ['US', 'IN'],
      totalSessions: 4,
      proxyConfig: {
        mode: 'list',
        listPath: listFile,
        maxFailuresBeforeQuarantine: 2,
      },
    });

    assert.equal(manager.getSummary().loadedListCount, 3); // DE excluded

    const s0 = manager.getSession(0);
    assert.ok(['US', 'IN'].includes(s0.country));

    manager.markFailure(s0.proxyKey);
    assert.equal(manager.getSummary().quarantinedCount, 0);
    manager.markFailure(s0.proxyKey);
    assert.equal(manager.getSummary().quarantinedCount, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
