'use strict';

const fs = require('fs');
const { runWorkflow } = require('./action-runner');

/**
 * Load either a custom JS task module or a declarative JSON workflow from config.
 * @param {object} config
 * @returns {{ kind: 'task'|'workflow', name: string, execute: (ctx: object) => Promise<any> }}
 */
function loadRunnable(config) {
  if (config.taskPath) {
    if (!fs.existsSync(config.taskPath)) {
      throw new Error(`Task file not found: ${config.taskPath}`);
    }
    const mod = require(config.taskPath);
    const fn = typeof mod === 'function' ? mod : mod?.run;
    if (typeof fn !== 'function') {
      throw new Error(`Task module ${config.taskPath} must export a function or { run(ctx) }.`);
    }
    return {
      kind: 'task',
      name: mod?.name || config.taskPath,
      execute: async (ctx) => {
        const res = await fn(ctx);
        return res || { finalUrl: ctx.page.url() };
      },
    };
  }

  let workflow;
  if (config.workflowPath) {
    if (!fs.existsSync(config.workflowPath)) {
      throw new Error(`Workflow file not found: ${config.workflowPath}`);
    }
    workflow = JSON.parse(fs.readFileSync(config.workflowPath, 'utf8'));
  } else if (config.vars?.targetUrl) {
    workflow = {
      name: 'default-url-check',
      steps: [
        { type: 'goto', url: '{{vars.targetUrl}}', waitUntil: 'domcontentloaded' },
        { type: 'extract', name: 'heading', selector: 'h1' },
      ],
    };
  } else {
    throw new Error('Provide either --workflow <json>, --task <js>, or --url <url> in config/CLI.');
  }

  return {
    kind: 'workflow',
    name: workflow.name || config.workflowPath || 'inline-workflow',
    execute: async (ctx) =>
      runWorkflow({
        page: ctx.page,
        workflow,
        session: ctx.session,
        vars: config.vars || {},
        screenshotsDir: config.artifacts?.screenshotsDir || './screenshots',
        stopOnChallenge: config.stopOnChallenge !== false,
        dwellTimeMs: Number(config.dwellTimeMs || 0),
        followInternalLinks: Number(config.followInternalLinks || 0),
      }),
  };
}

module.exports = {
  loadRunnable,
};
