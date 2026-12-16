'use strict';

const fs = require('fs');
const path = require('path');

class ChallengeDetectedError extends Error {
  constructor(reason) {
    super(reason);
    this.name = 'ChallengeDetectedError';
    this.isChallenge = true;
  }
}

/**
 * Look up a dotted path like "vars.targetUrl" or "session.country" in ctx.
 * @param {object} ctx
 * @param {string} dottedPath
 * @returns {any}
 */
function getByPath(ctx, dottedPath) {
  const parts = dottedPath.split('.');
  let cur = ctx;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

/**
 * Replace {{token}} placeholders in a string (or recursively in objects/arrays).
 * @param {any} value
 * @param {object} ctx
 * @returns {any}
 */
function interpolate(value, ctx) {
  if (typeof value === 'string') {
    return value.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, key) => {
      const resolved = getByPath(ctx, key);
      return resolved === undefined || resolved === null ? '' : String(resolved);
    });
  }
  if (Array.isArray(value)) {
    return value.map((item) => interpolate(item, ctx));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = interpolate(v, ctx);
    }
    return out;
  }
  return value;
}

/**
 * Detect explicit CAPTCHA / anti-bot gates so tests stop cleanly instead of bypassing.
 * @param {import('../engines/unified-page').UnifiedPage} page
 * @param {number|null} statusCode
 */
async function detectChallengeGate(page, statusCode = null) {
  const info = await page
    .evaluate(() => {
      const title = (document.title || '').toLowerCase();
      const hasCaptchaFrame = Boolean(
        document.querySelector(
          'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="turnstile"], .cf-turnstile, #challenge-form'
        )
      );
      const bodySnippet = (document.body?.innerText || '').slice(0, 600).toLowerCase();
      return { title, hasCaptchaFrame, bodySnippet };
    })
    .catch(() => ({ title: '', hasCaptchaFrame: false, bodySnippet: '' }));

  if (info.hasCaptchaFrame) {
    throw new ChallengeDetectedError('CAPTCHA/challenge widget detected; stopping session without bypass.');
  }

  const challengeTitle =
    info.title.includes('just a moment') ||
    info.title.includes('attention required') ||
    info.title.includes('verify you are human');

  if ((statusCode === 403 || statusCode === 429) && (challengeTitle || info.bodySnippet.includes('verify you are human'))) {
    throw new ChallengeDetectedError(`HTTP ${statusCode} challenge gate detected; stopping session.`);
  }
}

/**
 * Execute a declarative JSON workflow on a UnifiedPage instance.
 * @param {object} params
 * @param {import('../engines/unified-page').UnifiedPage} params.page
 * @param {object} params.workflow
 * @param {object} params.session
 * @param {object} [params.vars]
 * @param {string} [params.screenshotsDir]
 * @param {boolean} [params.stopOnChallenge=true]
 */
async function runWorkflow({
  page,
  workflow,
  session,
  vars = {},
  screenshotsDir = './screenshots',
  stopOnChallenge = true,
  dwellTimeMs = 0,
  followInternalLinks = 0,
}) {
  if (!workflow || !Array.isArray(workflow.steps)) {
    throw new Error('Workflow must contain a "steps" array.');
  }

  const mergedVars = { ...(workflow.vars || {}), ...vars };
  const extracted = {};
  const screenshots = [];
  const stepResults = [];
  const ctx = {
    vars: mergedVars,
    session: {
      id: session.sessionId,
      index: session.index,
      country: session.country,
      timezoneId: session.geo?.timezoneId || '',
      locale: session.geo?.locale || '',
    },
    extracted,
  };

  for (let i = 0; i < workflow.steps.length; i++) {
    const rawStep = workflow.steps[i];
    const step = interpolate(rawStep, ctx);
    const stepType = step.type || step.action;
    const stepStart = Date.now();

    if (!stepType) {
      throw new Error(`Workflow step #${i + 1} is missing "type".`);
    }

    let stepOutput = null;

    switch (stepType) {
      case 'goto': {
        const parsedUrl = new URL(step.url);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
          throw new Error(`Blocked unsafe URL protocol "${parsedUrl.protocol}". Only http:// and https:// are allowed.`);
        }
        const nav = await page.goto(parsedUrl.toString(), {
          waitUntil: step.waitUntil || 'domcontentloaded',
          timeout: step.timeout,
        });
        if (stopOnChallenge) {
          await detectChallengeGate(page, nav.status);
        }
        stepOutput = nav;
        break;
      }

      case 'waitForSelector': {
        await page.waitForSelector(step.selector, {
          state: step.state,
          timeout: step.timeout,
        });
        break;
      }

      case 'wait': {
        await page.waitForTimeout(Number(step.ms || 500));
        break;
      }

      case 'click': {
        await page.click(step.selector, {
          force: step.force,
          timeout: step.timeout,
        });
        break;
      }

      case 'fill': {
        await page.fill(step.selector, step.value, { timeout: step.timeout });
        break;
      }

      case 'type': {
        await page.type(step.selector, step.text ?? step.value, {
          delayMs: step.delayMs,
          timeout: step.timeout,
        });
        break;
      }

      case 'press': {
        await page.press(step.key, step.selector || null, { timeout: step.timeout });
        break;
      }

      case 'select': {
        await page.select(step.selector, step.value, { timeout: step.timeout });
        break;
      }

      case 'hover': {
        await page.hover(step.selector, { timeout: step.timeout });
        break;
      }

      case 'scroll': {
        await page.scroll({
          x: Number(step.x || 0),
          y: Number(step.y ?? 400),
          selector: step.selector || null,
          toBottom: Boolean(step.toBottom),
        });
        break;
      }

      case 'extract': {
        const key = step.name || `item_${i + 1}`;
        const val = step.attribute
          ? await page.extractAttr(step.selector, step.attribute, Boolean(step.all))
          : await page.extractText(step.selector, Boolean(step.all));
        extracted[key] = val;
        stepOutput = val;
        break;
      }

      case 'assertText': {
        const actual = await page.extractText(step.selector, false);
        if (step.equals !== undefined && actual !== step.equals) {
          throw new Error(`assertText failed for "${step.selector}": expected "${step.equals}", got "${actual}"`);
        }
        if (step.contains !== undefined && !actual.includes(step.contains)) {
          throw new Error(`assertText failed for "${step.selector}": "${actual}" does not contain "${step.contains}"`);
        }
        stepOutput = actual;
        break;
      }

      case 'assertUrl': {
        const currentUrl = page.url();
        if (step.equals !== undefined && currentUrl !== step.equals) {
          throw new Error(`assertUrl failed: expected "${step.equals}", got "${currentUrl}"`);
        }
        if (step.contains !== undefined && !currentUrl.includes(step.contains)) {
          throw new Error(`assertUrl failed: "${currentUrl}" does not contain "${step.contains}"`);
        }
        stepOutput = currentUrl;
        break;
      }

      case 'screenshot': {
        fs.mkdirSync(screenshotsDir, { recursive: true });
        const label = String(step.label || `step_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');
        const filename = `${session.sessionId}_${label}.png`;
        const filePath = path.join(screenshotsDir, filename);
        await page.screenshot(filePath, { fullPage: Boolean(step.fullPage) });
        screenshots.push(filePath);
        stepOutput = filePath;
        break;
      }

      case 'evaluate': {
        const script = step.script;
        if (typeof script !== 'string' || !script.trim()) {
          throw new Error(`evaluate step #${i + 1} requires a non-empty "script" string.`);
        }
        const evalResult = await page.evaluate((code) => {
          // eslint-disable-next-line no-new-func
          const fn = new Function(`return (${code})`);
          const res = fn();
          return typeof res === 'function' ? res() : res;
        }, script);
        if (step.saveAs) {
          extracted[step.saveAs] = evalResult;
        }
        stepOutput = evalResult;
        break;
      }

      default:
        throw new Error(`Unsupported workflow step type: "${stepType}"`);
    }

    stepResults.push({
      step: i + 1,
      type: stepType,
      durationMs: Date.now() - stepStart,
      output: stepOutput,
    });
  }

  const visitedUrls = [page.url()];
  if (followInternalLinks > 0) {
    const candidates = await page.getSameOriginLinks(12).catch(() => []);
    const toVisit = candidates.slice(0, followInternalLinks);
    for (const nextUrl of toVisit) {
      const nav = await page.goto(nextUrl, { waitUntil: 'domcontentloaded' });
      if (stopOnChallenge) {
        await detectChallengeGate(page, nav.status);
      }
      visitedUrls.push(nav.url);
      if (page.pacing === 'human') {
        await page.scroll({ y: 280 }).catch(() => {});
      }
      const pause = dwellTimeMs > 0 ? dwellTimeMs : page.pacing === 'human' ? 500 : 0;
      if (pause > 0) await page.waitForTimeout(pause);
    }
  } else if (dwellTimeMs > 0) {
    await page.waitForTimeout(dwellTimeMs);
  }

  return {
    finalUrl: page.url(),
    title: await page.title().catch(() => ''),
    visitedUrls,
    extracted,
    screenshots,
    stepsCompleted: stepResults.length,
    stepResults,
  };
}

module.exports = {
  runWorkflow,
  interpolate,
  detectChallengeGate,
  ChallengeDetectedError,
};
