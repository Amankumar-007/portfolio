import { SITE_URL, person } from "@/data/profile";
import { pageSeo } from "@/data/seo";
import { getAllThoughts } from "@/data/thoughts";

/** RSS feed for the blog. */
export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const posts = [...getAllThoughts()].sort((a, b) => b.date.localeCompare(a.date));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(`${person.name}: engineering blog`)}</title>
<link>${SITE_URL}/thoughts</link>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
<description>${esc(pageSeo["/thoughts"].description)}</description>
<language>en</language>
${posts
  .map(
    (t) => `<item>
<title>${esc(t.title)}</title>
<link>${SITE_URL}/thoughts/${t.id}</link>
<guid isPermaLink="true">${SITE_URL}/thoughts/${t.id}</guid>
<pubDate>${new Date(t.date).toUTCString()}</pubDate>
<description>${esc(t.excerpt)}</description>
</item>`
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
