import { SITE_URL, person, socials, experience, credentials, skillGroups, faqs, serviceDetails } from "@/data/profile";
import { getAllProjects } from "@/data/projects";
import { getAllThoughts } from "@/data/thoughts";

/**
 * /llms.txt — a plain-Markdown summary of the site for AI assistants and answer engines
 * (llmstxt.org). Generated from the same data the pages render, so it never drifts.
 */
export const dynamic = "force-static";

export function GET() {
  const projects = getAllProjects();
  const flagship = projects.filter((p) => p.featured);
  const lines = [
    `# ${person.name}`,
    "",
    `> ${person.summary}`,
    "",
    `- Role: ${person.role}`,
    `- Location: ${person.location}`,
    `- Availability: ${person.availability}`,
    `- Email: ${person.email}`,
    ...socials.map((s) => `- ${s.label}: ${s.href}`),
    "",
    "## Key facts",
    "",
    "- 2+ years of professional full stack experience (Startup Coaching, Ninepages Techsolutions).",
    "- Created SnippetsX, a real-time collaborative code editor with 10K+ monthly active users.",
    "- Stack: Next.js, React, TypeScript, Node.js, Python, FastAPI, PostgreSQL, MongoDB, Redis, Docker, AWS, LLM APIs.",
    "",
    "## Flagship projects",
    "",
    ...flagship.map(
      (p) =>
        `- [${p.title}](${SITE_URL}/projects/${p.id}): ${p.description}${p.link ? ` Live: ${p.link}` : ""}`
    ),
    "",
    "## Experience",
    "",
    ...experience.map((e) => `- ${e.role}, ${e.company} (${e.period}): ${e.summary}`),
    "",
    "## Education & recognition",
    "",
    ...credentials.map((c) => `- ${c.title} (${c.year}): ${c.text}`),
    "",
    "## Services",
    "",
    ...serviceDetails.map((s) => `- [${s.title}](${SITE_URL}/services/${s.slug}): ${s.summary}`),
    "",
    "## Skills",
    "",
    ...skillGroups.map((g) => `- ${g.name}: ${g.items.map((i) => `${i.name} (${i.level})`).join(", ")}`),
    "",
    "## FAQ",
    "",
    ...faqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Pages",
    "",
    `- [Home](${SITE_URL}/)`,
    `- [Projects](${SITE_URL}/projects)`,
    `- [Services](${SITE_URL}/services)`,
    `- [Experience](${SITE_URL}/experience)`,
    `- [Skills](${SITE_URL}/skills)`,
    `- [About](${SITE_URL}/about)`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
    "## Optional",
    "",
    `- [Full text of services, case studies and posts](${SITE_URL}/llms-full.txt)`,
    `- [Blog RSS feed](${SITE_URL}/feed.xml)`,
    "",
    "## Writing",
    "",
    ...getAllThoughts().map((t) => `- [${t.title}](${SITE_URL}/thoughts/${t.id}) (${t.displayDate}): ${t.excerpt}`),
    "",
    "## Other projects",
    "",
    ...projects.filter((p) => !p.featured).map((p) => `- [${p.title}](${SITE_URL}/projects/${p.id}): ${p.category}, ${p.year}`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
