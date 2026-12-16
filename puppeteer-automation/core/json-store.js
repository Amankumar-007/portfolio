/* eslint-env node */
'use strict';

const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');

/**
 * Create a per-instance sequential promise queue to serialize async read/write
 * operations on shared JSON state across parallel browser workers.
 * @returns {<T>(fn: () => Promise<T>) => Promise<T>}
 */
function createAsyncLock() {
  let chain = Promise.resolve();
  return function withLock(fn) {
    const next = chain.then(fn, fn);
    chain = next.catch(() => {});
    return next;
  };
}

/**
 * Safely read and parse a JSON file, returning fallback on missing or corrupt data.
 * @template T
 * @param {string} filePath
 * @param {T} fallback
 * @returns {Promise<T>}
 */
async function readJsonSafe(filePath, fallback) {
  try {
    const raw = await fsp.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

/**
 * Synchronous variant for places where async I/O isn't needed.
 * @template T
 * @param {string} filePath
 * @param {T} fallback
 * @returns {T}
 */
function readJsonSyncSafe(filePath, fallback) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

/**
 * Atomically write JSON via a temp file + rename, falling back to direct write on
 * transient Windows EPERM/EBUSY lock errors.
 * @param {string} filePath
 * @param {unknown} data
 */
async function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  await fsp.mkdir(dir, { recursive: true });
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;

  try {
    await fsp.writeFile(tmpPath, payload, 'utf8');
    try {
      await fsp.rename(tmpPath, filePath);
    } catch (err) {
      if (err && (err.code === 'EPERM' || err.code === 'EBUSY' || err.code === 'EEXIST')) {
        await fsp.writeFile(filePath, payload, 'utf8');
      } else {
        throw err;
      }
    }
  } finally {
    await fsp.unlink(tmpPath).catch(() => {});
  }
}

module.exports = {
  createAsyncLock,
  readJsonSafe,
  readJsonSyncSafe,
  writeJsonAtomic,
};
