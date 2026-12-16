'use strict';

const { loadConfig, validateConfig } = require('./config');
const { ProxyManager, parseProxyLine, formatProxyUrl } = require('./proxy/proxy-manager');
const { checkHttpProxyConnect } = require('./proxy/health-check');
const { buildGeoProfile } = require('./proxy/geo-profiles');
const { EnginePool, PlaywrightEngine, PuppeteerEngine } = require('./engines');
const { UnifiedPage } = require('./engines/unified-page');
const { runWorkflow, ChallengeDetectedError } = require('./runner/action-runner');
const { loadRunnable } = require('./runner/task-loader');
const { runOrchestrator } = require('./runner/orchestrator');

module.exports = {
  loadConfig,
  validateConfig,
  ProxyManager,
  parseProxyLine,
  formatProxyUrl,
  checkHttpProxyConnect,
  buildGeoProfile,
  EnginePool,
  PlaywrightEngine,
  PuppeteerEngine,
  UnifiedPage,
  runWorkflow,
  ChallengeDetectedError,
  loadRunnable,
  runOrchestrator,
};
