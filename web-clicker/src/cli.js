#!/usr/bin/env node
'use strict';

const { Command } = require('commander');
const { loadConfig } = require('./config');
const { ProxyManager } = require('./proxy/proxy-manager');
const { checkHttpProxyConnect } = require('./proxy/health-check');
const { runOrchestrator } = require('./runner/orchestrator');

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};
const c = (text, ...codes) => `${codes.join('')}${text}${C.reset}`;

function parseCliArgs(argv = process.argv) {
  const program = new Command();
  program
    .name('web-clicker')
    .description('Multi-engine (Playwright & Puppeteer) US/India geo-routed browser runner')
    .version('1.0.0')
    .option('-c, --config <path>', 'Config JSON path', './config.json')
    .option('--engine <engine>', 'Browser engine: playwright, puppeteer, or mixed')
    .option('--browser <type>', 'Playwright browser: chromium, firefox, or webkit')
    .option('--concurrency <n>', 'Parallel browser contexts/instances', (v) => parseInt(v, 10))
    .option('--sessions <n>', 'Total browser sessions (e.g., 10000)', (v) => parseInt(v, 10))
    .option('--countries <list>', 'Comma-separated country codes (e.g., US,IN)')
    .option('--device-mix <mix>', 'Viewport profile mix: desktop, mobile, or mixed')
    .option('--pacing <mode>', 'Interaction pacing: standard or human')
    .option('--dwell-ms <ms>', 'Extra dwell pause per session/page in ms', (v) => parseInt(v, 10))
    .option('--follow-links <n>', 'Follow up to N same-origin links after workflow', (v) => parseInt(v, 10))
    .option('--isolation <mode>', 'Session isolation: context or browser')
    .option('--proxy-mode <mode>', 'Proxy mode: gateway, list, or direct')
    .option('--proxy-list <path>', 'Path to custom proxy list (.txt or .json)')
    .option('--proxy-host <host>', 'Gateway host override')
    .option('--proxy-port <port>', 'Gateway port override', (v) => parseInt(v, 10))
    .option('--workflow <path>', 'Path to declarative JSON workflow file')
    .option('--task <path>', 'Path to custom JS task module')
    .option('--url <url>', 'Target URL override (populated into vars.targetUrl)')
    .option('--headed', 'Show browser windows (headless=false)')
    .option('--dry-run', 'Preview US/IN session plan without launching browsers')
    .option('--check-proxies', 'Test connectivity of generated/loaded proxy sessions')
    .parse(argv);

  const opts = program.opts();
  if (opts.headed) {
    opts.headless = false;
  }
  return opts;
}

async function runProxyCheck(config) {
  const manager = new ProxyManager({
    proxyConfig: config.proxy,
    countries: config.countries,
    countryWeights: config.countryWeights,
    totalSessions: config.totalSessions,
  });

  if (config.proxy.mode === 'direct') {
    console.log(c('Proxy mode is "direct". Switch proxy.mode to "gateway" or "list" to check proxies.', C.yellow));
    return;
  }

  const checkCount = Math.min(config.totalSessions, 20);
  console.log(c(`\nChecking ${checkCount} sample proxy sessions (${config.countries.join(', ')})...\n`, C.cyan));

  let alive = 0;
  for (let i = 0; i < checkCount; i++) {
    const s = manager.getSession(i, 0);
    const res = await checkHttpProxyConnect(
      s.proxy,
      'example.com',
      443,
      config.proxy.healthCheckTimeoutMs || 5000
    );
    if (res.ok) {
      alive++;
      console.log(c(`  [OK]   ${s.country} ${s.sessionId} (${s.proxyDisplay}) - ${res.latencyMs}ms`, C.green));
    } else {
      console.log(c(`  [FAIL] ${s.country} ${s.sessionId} (${s.proxyDisplay}) - ${res.error}`, C.red));
    }
  }
  console.log(c(`\nProxy check complete: ${alive}/${checkCount} reachable.\n`, alive > 0 ? C.green : C.yellow));
}

async function main() {
  const opts = parseCliArgs(process.argv);
  const config = loadConfig(opts, process.cwd());

  if (opts.checkProxies) {
    await runProxyCheck(config);
    return;
  }

  console.log(c('\n=== web-clicker ===', C.bold, C.cyan));
  console.log(
    c(`Engine: ${config.engine} (${config.browserType}) | Isolation: ${config.sessionIsolation} | Concurrency: ${config.concurrency} | Sessions: ${config.totalSessions} | Countries: ${config.countries.join(', ')} | Proxy: ${config.proxy.mode}`, C.dim)
  );

  const outcome = await runOrchestrator(config, {
    dryRun: Boolean(opts.dryRun),
    onSessionResult: (res, done, total) => {
      const tag =
        res.status === 'success'
          ? c('OK', C.green)
          : res.status === 'blocked'
            ? c('BLOCKED', C.yellow)
            : c('FAIL', C.red);
      const errMsg = res.error ? c(` — ${res.error}`, C.red) : '';
      console.log(
        `  [${done}/${total}] ${tag} ${res.country} ${res.engine} ${res.sessionId} (${res.durationMs}ms)${errMsg}`
      );
    },
  });

  if (outcome.dryRun) {
    console.log(c('\nDry Run Summary:', C.bold, C.yellow));
    console.log(JSON.stringify(outcome, null, 2));
    return;
  }

  const s = outcome.summary;
  console.log(c('\n--- Run Summary ---', C.bold, C.cyan));
  console.log(`  Total: ${s.totalSessions} | Succeeded: ${s.succeeded} | Blocked: ${s.blocked} | Failed: ${s.failed} | Success Rate: ${s.successRatePct}%`);
  console.log(`  Avg Duration: ${s.avgDurationMs}ms | P95: ${s.p95DurationMs}ms | Total Wall Time: ${(s.totalDurationMs / 1000).toFixed(1)}s`);
  console.log(`  By Country: ${JSON.stringify(s.byCountry)}`);
  console.log(`  By Engine : ${JSON.stringify(s.byEngine)}`);
  if (outcome.reportPath) {
    console.log(c(`  Report    : ${outcome.reportPath}`, C.dim));
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(c(`\nError: ${err.message}`, C.red));
    process.exit(1);
  });
}

module.exports = {
  parseCliArgs,
  main,
};
