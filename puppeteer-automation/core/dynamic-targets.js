/* eslint-env node */
'use strict';

const crypto = require('crypto');
const axios = require('axios');

const TOPIC_SLUGS = [
  'react-debounce-hook', 'python-binary-search', 'node-jwt-auth', 'ts-lru-cache',
  'express-rate-limit', 'sql-window-ranking', 'go-worker-pool', 'rust-merge-sort',
  'nextjs-middleware', 'tailwind-grid-card', 'js-promise-pool', 'python-async-scraper',
  'graphql-dataloader', 'docker-multi-stage', 'redis-sliding-window', 'websocket-heartbeat',
  'array-flatten-deep', 'trie-autocomplete', 'dijkstra-shortest-path', 'topological-sort',
  'react-use-throttle', 'zustand-persist-store', 'prisma-pagination', 'zod-form-schema',
  'python-fastapi-crud', 'pandas-groupby-pivot', 'java-stream-collectors', 'cpp-segment-tree',
  'csharp-linq-grouping', 'php-laravel-scope', 'ruby-enumerable-chunk', 'oauth-pkce-helper',
  'csv-stream-parser', 'markdown-toc-gen', 'regex-email-validator', 'sse-live-updates',
  'canvas-particle-loop', 'webworker-offload', 'indexeddb-wrapper', 'service-worker-cache',
  'vitest-mock-fetch', 'playwright-page-object', 'cli-spinner-progress', 'cron-next-tick',
];

const COLLAB_SLUGS = [
  'interview-prep', 'pair-session', 'algo-practice', 'backend-notes', 'frontend-debug',
  'api-playground', 'system-design', 'code-review', 'bug-repro', 'sprint-demo',
  'leetcode-solution', 'utils-helper', 'quick-prototype', 'snippet-draft',
];

// Paths disallowed by robots.txt or reserved for static/auth routes
const RESERVED_PREFIXES = new Set([
  'api', 'embed', 'preview', 'p', 'reset-password', 'auth', 'payment-success',
  'unauthorized', 'workspaces', 'workspace', 'docs', 'vs', 'use-cases', 'features',
  'pricing', 'explore', 'library', 'typing', 'sitemap', 'faq', 'security',
  'privacy-policy', 'terms', 'cookie-policy', 'robots.txt', 'sitemap.xml',
]);

function extractLocs(xml) {
  if (typeof xml !== 'string') return [];
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].trim());
}

function isAllowedSnippetOrPage(rawUrl, origin) {
  try {
    const u = new URL(rawUrl);
    if (u.origin !== origin) return false;
    const seg = u.pathname.replace(/^\/+/, '').split('/')[0].toLowerCase();
    if (!seg || RESERVED_PREFIXES.has(seg)) return false;
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Discover existing dynamic snippet & profile URLs from snippetsx sitemaps and public recent feed.
 */
async function discoverLiveDynamicUrls(baseUrl) {
  const origin = new URL(baseUrl).origin;
  const discovered = new Set();

  const fetchXmlLocs = async (url) => {
    try {
      const r = await axios.get(url, { timeout: 10000 });
      return extractLocs(r.data);
    } catch (_) {
      return [];
    }
  };

  const [snippetIndexLocs, profileLocs] = await Promise.all([
    fetchXmlLocs(`${origin}/sitemap-snippets.xml`),
    fetchXmlLocs(`${origin}/sitemap-profiles.xml`),
  ]);

  for (const loc of profileLocs) {
    if (isAllowedSnippetOrPage(loc, origin)) discovered.add(loc);
  }

  // Follow child snippet sitemaps (e.g. /sitemap-snippets/1)
  const childSitemaps = snippetIndexLocs.filter((u) => u.includes('/sitemap-snippets/'));
  const directSnippetLocs = snippetIndexLocs.filter((u) => !u.includes('/sitemap-snippets/'));
  for (const loc of directSnippetLocs) {
    if (isAllowedSnippetOrPage(loc, origin)) discovered.add(loc);
  }

  const childResults = await Promise.all(childSitemaps.slice(0, 5).map(fetchXmlLocs));
  for (const locs of childResults) {
    for (const loc of locs) {
      if (isAllowedSnippetOrPage(loc, origin)) discovered.add(loc);
    }
  }

  // Also check public recent snippets API for newest dynamic URLs
  try {
    const host = new URL(origin).hostname;
    const apiOrigin = host.startsWith('api.') ? origin : `https://api.${host.replace(/^www\./, '')}`;
    const r = await axios.get(`${apiOrigin}/api/seo/recent?page=1`, {
      timeout: 8000,
      headers: { Origin: origin, Referer: `${origin}/explore` },
    });
    for (const item of r.data?.snippets || []) {
      if (item?.id) {
        const candidate = `${origin}/${encodeURIComponent(item.id)}`;
        if (isAllowedSnippetOrPage(candidate, origin)) discovered.add(candidate);
      }
    }
  } catch (_) {}

  return [...discovered];
}

/**
 * Generate a realistic, collision-free dynamic workspace URL on baseUrl (e.g. snippetsx.com/<slug>).
 */
function generateDynamicSlug(shard = 1, index = 0) {
  const token = crypto.randomBytes(3).toString('hex');
  const shardTag = `s${shard}`;
  const seq = index.toString(36);
  const mode = Math.random();

  if (mode < 0.65) {
    const topic = TOPIC_SLUGS[Math.floor(Math.random() * TOPIC_SLUGS.length)];
    return `${topic}-${shardTag}${seq}-${token}`;
  }
  if (mode < 0.88) {
    const collab = COLLAB_SLUGS[Math.floor(Math.random() * COLLAB_SLUGS.length)];
    return `${collab}-${shardTag}${seq}-${token}`;
  }
  // Short alphanumeric workspace IDs similar to /EAF3z-MdYP
  const raw = crypto.randomBytes(6).toString('base64url');
  return `${raw}-${shardTag}${seq}`;
}

/**
 * Build an array of `totalVisits` unique dynamic URLs for a run/shard so visitors
 * land on distinct `snippetsx.com/<anything>` URLs instead of repeating static pages.
 */
async function buildUniqueDynamicTargets({
  baseUrl = 'https://snippetsx.com',
  totalVisits = 100,
  seedTargets = [],
  includeSitemaps = true,
  shard = 1,
  shards = 1,
}) {
  const origin = new URL(baseUrl).origin;
  const used = new Set();
  const urls = [];

  // Partition discovered live dynamic URLs across shards so parallel runners never overlap
  let livePool = [];
  if (includeSitemaps) {
    livePool = await discoverLiveDynamicUrls(origin);
  }
  for (const seed of seedTargets) {
    if (isAllowedSnippetOrPage(seed, origin) && !livePool.includes(seed)) {
      livePool.push(seed);
    }
  }

  const shardCount = Math.max(1, Number(shards) || 1);
  const shardIdx = Math.max(0, (Number(shard) || 1) - 1) % shardCount;
  const shardLivePool = livePool.filter((_, idx) => idx % shardCount === shardIdx);

  // Shuffle shard's existing dynamic URLs and take up to half of totalVisits (max once each)
  const shuffledLive = [...shardLivePool].sort(() => Math.random() - 0.5);
  const maxLive = Math.min(shuffledLive.length, Math.max(1, Math.floor(totalVisits * 0.35)));
  for (let i = 0; i < maxLive && urls.length < totalVisits; i++) {
    if (!used.has(shuffledLive[i])) {
      used.add(shuffledLive[i]);
      urls.push(shuffledLive[i]);
    }
  }

  // Generate unique dynamic `origin/<slug>` URLs for all remaining visits
  let counter = 0;
  while (urls.length < totalVisits) {
    const slug = generateDynamicSlug(shardIdx + 1, counter++);
    const candidate = `${origin}/${slug}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      urls.push(candidate);
    }
  }

  // Interleave discovered dynamic URLs with newly generated dynamic URLs
  return urls.sort(() => Math.random() - 0.5);
}

module.exports = {
  discoverLiveDynamicUrls,
  generateDynamicSlug,
  buildUniqueDynamicTargets,
};
