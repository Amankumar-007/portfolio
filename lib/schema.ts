import { SITE_URL, person } from "@/data/profile";
import type { Project } from "@/data/projects";
import type { Thought } from "@/data/thoughts";

/** JSON-LD builders. Every node points back to the one Person entity (#person) for entity consistency. */

const abs = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
const PERSON_REF = { "@id": `${SITE_URL}/#person` };

export const breadcrumbSchema = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...items].map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: abs(it.path),
  })),
});

export const faqSchema = (faqs: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

export const profilePageSchema = () => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: SITE_URL,
  name: `${person.name} — ${person.role}`,
  description: person.summary,
  mainEntity: PERSON_REF,
  dateModified: new Date().toISOString().slice(0, 10),
});

export const projectSchema = (p: Project) => ({
  "@context": "https://schema.org",
  "@type": p.link ? "SoftwareApplication" : "CreativeWork",
  "@id": `${SITE_URL}/projects/${p.id}#work`,
  name: p.title,
  description: p.description,
  url: p.link ?? `${SITE_URL}/projects/${p.id}`,
  image: p.screenshots.map((s) => abs(s.url)),
  dateCreated: p.year,
  keywords: p.tags?.join(", "),
  creator: PERSON_REF,
  ...(p.link && {
    applicationCategory: p.category === "AI Tools" ? "BusinessApplication" : "WebApplication",
    operatingSystem: "Web",
  }),
});

export const projectListSchema = (projects: Project[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `Projects by ${person.name}`,
  itemListElement: projects.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: `${SITE_URL}/projects/${p.id}`,
    name: p.title,
  })),
});

export const articleSchema = (t: Thought) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: t.title,
  description: t.excerpt,
  articleBody: t.content.join("\n\n"),
  datePublished: t.date,
  dateModified: t.date,
  keywords: t.tags.join(", "),
  url: `${SITE_URL}/thoughts/${t.id}`,
  mainEntityOfPage: `${SITE_URL}/thoughts/${t.id}`,
  image: `${SITE_URL}/og-image.jpg`,
  author: { ...PERSON_REF, "@type": "Person", name: person.name, url: SITE_URL },
  publisher: { ...PERSON_REF, "@type": "Person", name: person.name },
});

export const servicesSchema = (items: { slug: string; title: string; summary: string; deliverables: string[] }[]) =>
  items.map((s) => ({
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${SITE_URL}/services#${s.slug}`,
    name: s.title,
    description: s.summary,
    serviceType: s.title,
    url: `${SITE_URL}/services#${s.slug}`,
    provider: PERSON_REF,
    areaServed: "Worldwide",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: s.title,
      itemListElement: s.deliverables.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d } })),
    },
  }));
