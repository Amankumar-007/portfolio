import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/profile";
import { pageSeo } from "@/data/seo";
import { getAllProjects } from "@/data/projects";
import { getAllThoughts } from "@/data/thoughts";
import { servicePages } from "@/data/service-pages";

/**
 * Bump when page content changes. A lastmod that always says "today" teaches Google to ignore it.
 * priority and changefreq are left out on purpose: Google does not use them.
 */
const CONTENT_UPDATED = "2026-12-23";
const UPDATED: Record<string, string> = { "/": "2026-12-29", "/reels": "2026-12-29" };

export default function sitemap(): MetadataRoute.Sitemap {
  const entry = (path: string, lastModified = CONTENT_UPDATED) => ({ url: path === "/" ? SITE_URL : `${SITE_URL}${path}`, lastModified });
  return [
    ...Object.keys(pageSeo).map((p) => entry(p, UPDATED[p])),
    ...servicePages.map((s) => entry(`/services/${s.slug}`)),
    ...getAllProjects().map((p) => entry(`/projects/${p.id}`)),
    ...getAllThoughts().map((t) => entry(`/thoughts/${t.id}`, t.date)),
  ];
}
