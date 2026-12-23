import { SITE_URL, person, serviceDetails, serviceFaqs } from "@/data/profile";
import { servicePages } from "@/data/service-pages";
import { caseStudies } from "@/data/case-studies";
import { getAllProjects } from "@/data/projects";
import { getAllThoughts } from "@/data/thoughts";

/** /llms-full.txt: the long version of /llms.txt, so an assistant can read the whole site in one request. */
export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${person.name}: full site content`,
    "",
    `> ${person.summary}`,
    "",
    `Contact: ${person.email}. ${person.availability}`,
    "",
    "# Services",
    "",
    ...servicePages.flatMap((p) => {
      const s = serviceDetails.find((d) => d.slug === p.slug)!;
      return [
        `## ${s.title}`,
        "",
        `URL: ${SITE_URL}/services/${p.slug}`,
        "",
        p.answer,
        "",
        ...s.deliverables.map((d) => `- ${d}`),
        "",
        ...p.faqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
      ];
    }),
    "## General questions",
    "",
    ...serviceFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "# Projects",
    "",
    ...getAllProjects().flatMap((p) => {
      const c = caseStudies.find((x) => x.id === p.id);
      return [
        `## ${p.title}`,
        "",
        `URL: ${SITE_URL}/projects/${p.id}${p.link ? ` | Live: ${p.link}` : ""}`,
        "",
        p.description,
        "",
        ...(c ? [`Challenge: ${c.challenge}`, "", `Solution: ${c.solution}`, "", `Outcome: ${c.results}`, ""] : []),
      ];
    }),
    "# Blog posts",
    "",
    ...getAllThoughts().flatMap((t) => [`## ${t.title}`, "", `URL: ${SITE_URL}/thoughts/${t.id} | Published: ${t.date}`, "", ...t.content.flatMap((c) => [c, ""])]),
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
