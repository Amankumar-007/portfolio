'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createDashboardServer } = require('../src/server/dashboard-server');

function request(port, reqPath, { method = 'GET', body = null, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = { ...headers };
    let payload = null;
    if (body !== null) {
      payload = JSON.stringify(body);
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers: reqHeaders },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('Dashboard server enforces token auth, HttpOnly cookie sessions, CSRF/Host guards, and security headers', async () => {
  const server = createDashboardServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const token = process.env.DASHBOARD_TOKEN || '';
  assert.ok(token.length >= 32, 'Expected DASHBOARD_TOKEN loaded from .env');

  try {
    // 1. Static React HTML returns security headers
    const htmlRes = await request(port, '/');
    assert.equal(htmlRes.status, 200);
    assert.ok(htmlRes.body.includes('web-clicker'));
    assert.equal(htmlRes.headers['x-content-type-options'], 'nosniff');
    assert.equal(htmlRes.headers['x-frame-options'], 'DENY');
    assert.ok(htmlRes.headers['content-security-policy']);

    // 2. Unauthenticated API request is rejected with 401
    const unauthRes = await request(port, '/api/overview');
    assert.equal(unauthRes.status, 401);

    // 3. Invalid login token is rejected with 403
    const badLogin = await request(port, '/api/auth/login', {
      method: 'POST',
      body: { token: 'wrong-token' },
    });
    assert.equal(badLogin.status, 403);

    // 4. Valid login sets HttpOnly SameSite=Strict cookie
    const goodLogin = await request(port, '/api/auth/login', {
      method: 'POST',
      body: { token },
    });
    assert.equal(goodLogin.status, 200);
    const setCookie = String(goodLogin.headers['set-cookie']?.[0] || '');
    assert.ok(setCookie.includes('wc_session='));
    assert.ok(setCookie.includes('HttpOnly'));
    assert.ok(setCookie.includes('SameSite=Strict'));
    const cookiePair = setCookie.split(';')[0];

    // 5. Cross-origin POST is blocked by CSRF guard
    const csrfRes = await request(port, '/api/runs', {
      method: 'POST',
      headers: { Cookie: cookiePair, Origin: 'https://evil.example' },
      body: { engine: 'playwright', proxyMode: 'direct' },
    });
    assert.equal(csrfRes.status, 403);

    // 6. Foreign Host header is rejected (anti-DNS-rebinding)
    const rebindRes = await request(port, '/', {
      headers: { Host: `evil.example:${port}` },
    });
    assert.equal(rebindRes.status, 403);

    // 7. Authenticated overview, workflows, tasks, proxies work via cookie
    const ovRes = await request(port, '/api/overview?source=all', {
      headers: { Cookie: cookiePair },
    });
    assert.equal(ovRes.status, 200);
    const ov = JSON.parse(ovRes.body);
    assert.ok(ov.config);
    assert.equal(ov.tokenProtected, true);
    assert.ok(ov.proxyReadiness && typeof ov.proxyReadiness.gatewayConfigured === 'boolean');
    assert.ok(Array.isArray(ov.workflows));
    assert.ok(Array.isArray(ov.tasks));

    const wfRes = await request(port, '/api/workflows', { headers: { Cookie: cookiePair } });
    assert.equal(wfRes.status, 200);
    assert.ok(JSON.parse(wfRes.body).files.includes('example-check.json'));

    const taskRes = await request(port, '/api/tasks/example-task.js', {
      headers: { Cookie: cookiePair },
    });
    assert.equal(taskRes.status, 200);
    assert.ok(JSON.parse(taskRes.body).code.includes('example-custom-task'));

    // 8. JS task write over HTTP is blocked by default security policy
    const taskWriteRes = await request(port, '/api/tasks/example-task.js', {
      method: 'PUT',
      headers: { Cookie: cookiePair },
      body: { name: 'example-task.js', code: '// blocked' },
    });
    assert.equal(taskWriteRes.status, 403);

    // 9. Gateway preflight error returns crisp 400
    const badGatewayRun = await request(port, '/api/runs', {
      method: 'POST',
      headers: { Cookie: cookiePair },
      body: { engine: 'mixed', proxyMode: 'gateway', sessions: 5 },
    });
    assert.equal(badGatewayRun.status, 400);
    assert.match(JSON.parse(badGatewayRun.body).error, /no Gateway Host is configured/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
