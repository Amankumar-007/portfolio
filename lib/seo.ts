import type { Metadata } from "next";
import { SITE_URL } from "@/data/profile";
import type { SeoEntry } from "@/data/seo";

export const OG_IMAGE = { url: "/og-image.jpg", width: 1200, height: 630, alt: "Aman Kumar, full stack engineer and AI developer" };

/** One builder for every route, so canonical, Open Graph and Twitter tags can't drift apart. */
export function buildMetadata(
  path: string,
  seo: SeoEntry,
  opts: {
    image?: { url: string; width: number; height: number; alt: string };
    article?: { publishedTime: string; tags: string[] };
  } = {}
): Metadata {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const image = opts.image ?? OG_IMAGE;
  const shared = { title: seo.title, description: seo.description, url, siteName: "Aman Kumar", locale: "en_US", images: [image] };
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: url, types: { "application/rss+xml": `${SITE_URL}/feed.xml` } },
    openGraph: opts.article
      ? { ...shared, type: "article", publishedTime: opts.article.publishedTime, authors: [`${SITE_URL}/about`], tags: opts.article.tags }
      : { ...shared, type: "website" },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [{ url: image.url, alt: image.alt }],
      creator: "@AmanCodex",
      site: "@AmanCodex",
    },
  };
}
