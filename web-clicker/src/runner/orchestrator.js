'use strict';

const fs = require('fs');
const path = require('path');
const PQueue = require('p-queue').default;
const { ProxyManager } = require('../proxy/proxy-manager');
const { EnginePool } = require('../engines');
const { loadRunnable } = require('./task-loader');
const { ChallengeDetectedError } = require('./action-runner');

function computePercentile(sortedNumbers, pct) {
  if (!sortedNumbers.length) return 0;
  const idx = Math.min(
    sortedNumbers.length - 1,
    Math.max(0, Math.ceil((pct / 100) * sortedNumbers.length) - 1)
  );
  return sortedNumbers[idx];
}

function summarizeResults(results, totalDurationMs, proxySummary) {
  const succeeded = results.filter((r) => r.status === 'success').length;
  const blocked = results.filter((r) => r.status === 'blocked').length;
  const failed = results.filter((r) => r.status === 'failure').length;

  const durations = results.map((r) => r.durationMs).filter(Number.isFinite).sort((a, b) => a - b);
  const avgDurationMs = durations.length
    ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
    : 0;

  const byCountry = {};
  const byEngine = {};

  for (const r of results) {
    const cc = r.country || 'UNKNOWN';
    if (!byCountry[cc]) byCountry[cc] = { total: 0, success: 0, blocked: 0, failure: 0 };
    byCountry[cc].total++;
    byCountry[cc][r.status]++;

    const eng = r.engine || 'unknown';
    if (!byEngine[eng]) byEngine[eng] = { total: 0, success: 0, blocked: 0, failure: 0 };
    byEngine[eng].total++;
    byEngine[eng][r.status]++;
  }

  return {
    totalSessions: results.length,
    succeeded,
    blocked,
    failed,
    successRatePct: results.length ? Number(((succeeded / results.length) * 100).toFixed(2)) : 0,
    avgDurationMs,
    p95DurationMs: computePercentile(durations, 95),
    totalDurationMs,
    byCountry,
    byEngine,
    proxy: proxySummary,
  };
}

/**
 * Execute a full multi-browser, geo-routed automation run.
 * @param {object} config
 * @param {object} [options]
 * @param {boolean} [options.dryRun=false]
 * @param {boolean} [options.saveReport=true]
 * @param {(result: object, doneCount: number, total: number) => void} [options.onSessionResult]
 */
async function runOrchestrator(config, options = {}) {
  const dryRun = Boolean(options.dryRun);
  const saveReport = options.saveReport !== false;

  const proxyManager = new ProxyManager({
    proxyConfig: config.proxy,
    countries: config.countries,
    countryWeights: config.countryWeights,
    totalSessions: config.totalSessions,
    deviceMix: config.deviceMix || 'desktop',
    browserDefaults: config.browserDefaults || {},
  });

  const runnable = loadRunnable(config);

  if (dryRun) {
    const sampleCount = Math.min(config.totalSessions, 6);
    const sampleSessions = proxyManager.generateSessionPlan(sampleCount).map((s) => ({
      sessionId: s.sessionId,
      country: s.country,
      timezoneId: s.geo.timezoneId,
      locale: s.geo.locale,
      proxy: s.proxyDisplay,
    }));

    return {
      dryRun: true,
      engine: config.engine,
      browserType: config.browserType,
      concurrency: config.concurrency,
      runnable: { kind: runnable.kind, name: runnable.name },
      proxySummary: proxyManager.getSummary(),
      sampleSessions,
    };
  }

  const enginePool = new EnginePool(config);
  const queue = new PQueue({ concurrency: config.concurrency });
  const results = new Array(config.totalSessions);
  const runStart = Date.now();
  let completedCount = 0;
  let aborted = false;

  const abort = () => {
    aborted = true;
    queue.clear();
  };

  try {
    const tasks = [];
    for (let i = 0; i < config.totalSessions; i++) {
      const sessionIndex = i;
      tasks.push(
        queue.add(async () => {
          if (aborted) return;

          if (config.staggerStartMs > 0) {
            await new Promise((r) => setTimeout(r, Math.random() * config.staggerStartMs));
          }
          if (aborted) return;

          const maxAttempts = Math.max(1, 1 + (config.maxRetries || 0));
          let finalResult = null;

          for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const session = proxyManager.getSession(sessionIndex, attempt);
            const selectedEngine =
              config.engine === 'mixed'
                ? sessionIndex % 2 === 0
                  ? 'playwright'
                  : 'puppeteer'
                : config.engine;
            const startedAt = Date.now();

            try {
              const output = await enginePool.runWithSession(session, async (browserCtx) =>
                runnable.execute({
                  ...browserCtx,
                  session,
                  proxy: session.proxy,
                  geo: session.geo,
                  vars: config.vars || {},
                })
              );

              proxyManager.markSuccess(session.proxyKey);
              finalResult = {
                index: sessionIndex,
                sessionId: session.sessionId,
                country: session.country,
                timezoneId: session.geo.timezoneId,
                deviceType: session.geo.deviceType,
                viewport: session.geo.viewportLabel,
                engine: selectedEngine,
                proxy: session.proxyDisplay,
                status: 'success',
                attempts: attempt + 1,
                durationMs: Date.now() - startedAt,
                output,
                error: null,
              };
              break;
            } catch (err) {
              const isChallenge = Boolean(err && (err.isChallenge || err instanceof ChallengeDetectedError));
              proxyManager.markFailure(session.proxyKey);

              finalResult = {
                index: sessionIndex,
                sessionId: session.sessionId,
                country: session.country,
                timezoneId: session.geo.timezoneId,
                deviceType: session.geo.deviceType,
                viewport: session.geo.viewportLabel,
                engine: selectedEngine,
                proxy: session.proxyDisplay,
                status: isChallenge ? 'blocked' : 'failure',
                attempts: attempt + 1,
                durationMs: Date.now() - startedAt,
                output: null,
                error: err ? err.message : 'Unknown error',
              };

              // Never retry to bypass a CAPTCHA/challenge gate
              if (isChallenge) break;

              if (attempt + 1 < maxAttempts && config.retryDelayMs > 0) {
                await new Promise((r) => setTimeout(r, config.retryDelayMs));
              }
            }
          }

          results[sessionIndex] = finalResult;
          completedCount++;
          if (typeof options.onSessionResult === 'function') {
            options.onSessionResult(finalResult, completedCount, config.totalSessions);
          }
        })
      );
    }

    await Promise.all(tasks);
  } finally {
    await enginePool.close();
  }

  const finishedResults = results.filter(Boolean);
  const summary = summarizeResults(
    finishedResults,
    Date.now() - runStart,
    proxyManager.getSummary()
  );

  let reportPath = null;
  if (saveReport) {
    const reportsDir = config.artifacts?.reportsDir || './reports';
    fs.mkdirSync(reportsDir, { recursive: true });
    reportPath = path.join(reportsDir, `run_${Date.now()}.json`);
    fs.writeFileSync(
      reportPath,
      JSON.stringify({ summary, results: finishedResults }, null, 2),
      'utf8'
    );
  }

  return {
    dryRun: false,
    abort,
    summary,
    results: finishedResults,
    reportPath,
  };
}

module.exports = {
  runOrchestrator,
  summarizeResults,
};
