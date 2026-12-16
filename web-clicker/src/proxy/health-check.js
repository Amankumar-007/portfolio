'use strict';

const http = require('http');
const net = require('net');

/**
 * Verify an HTTP proxy can establish a CONNECT tunnel (with Basic auth if configured).
 * @param {object} proxy
 * @param {string} [targetHost='example.com']
 * @param {number} [targetPort=443]
 * @param {number} [timeoutMs=5000]
 * @returns {Promise<{ ok: boolean, latencyMs: number, statusCode?: number, error?: string }>}
 */
function checkHttpProxyConnect(proxy, targetHost = 'example.com', targetPort = 443, timeoutMs = 5000) {
  const start = Date.now();

  return new Promise((resolve) => {
    if (!proxy || !proxy.host || !proxy.port) {
      return resolve({ ok: false, latencyMs: Date.now() - start, error: 'Missing proxy host/port' });
    }

    // For SOCKS proxies, check basic TCP reachability of the proxy endpoint
    if (proxy.protocol && proxy.protocol.startsWith('socks')) {
      const socket = net.createConnection({ host: proxy.host, port: Number(proxy.port) });
      let settled = false;
      const finish = (res) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(res);
      };
      socket.setTimeout(timeoutMs);
      socket.on('connect', () => finish({ ok: true, latencyMs: Date.now() - start }));
      socket.on('timeout', () => finish({ ok: false, latencyMs: Date.now() - start, error: 'TCP timeout' }));
      socket.on('error', (err) => finish({ ok: false, latencyMs: Date.now() - start, error: err.message }));
      return;
    }

    const headers = {
      Host: `${targetHost}:${targetPort}`,
    };
    if (proxy.username) {
      const token = Buffer.from(`${proxy.username}:${proxy.password || ''}`).toString('base64');
      headers['Proxy-Authorization'] = `Basic ${token}`;
    }

    let settled = false;
    const req = http.request({
      host: proxy.host,
      port: Number(proxy.port),
      method: 'CONNECT',
      path: `${targetHost}:${targetPort}`,
      headers,
      timeout: timeoutMs,
    });

    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { req.destroy(); } catch (_) {}
      resolve(res);
    };

    req.on('connect', (res, socket) => {
      try { socket.destroy(); } catch (_) {}
      const latencyMs = Date.now() - start;
      if (res.statusCode === 200) {
        finish({ ok: true, latencyMs, statusCode: res.statusCode });
      } else {
        finish({ ok: false, latencyMs, statusCode: res.statusCode, error: `Proxy CONNECT HTTP ${res.statusCode}` });
      }
    });

    req.on('timeout', () => finish({ ok: false, latencyMs: Date.now() - start, error: 'Proxy timeout' }));
    req.on('error', (err) => finish({ ok: false, latencyMs: Date.now() - start, error: err.message }));
    req.end();
  });
}

module.exports = {
  checkHttpProxyConnect,
};
