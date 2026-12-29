import type { Reel } from "@/data/reels";
import { SITE_URL, person, socials } from "@/data/profile";
import type { Project } from "@/data/projects";
import type { Thought } from "@/data/thoughts";
import type { ServicePage } from "@/data/service-pages";

/**
 * JSON-LD builders. Every node points back to one Person (#person) and one WebSite (#website),
 * both defined on every page by components/structured-data.tsx, so engines resolve a single entity.
 */

const abs = (path: string) => encodeURI(path.startsWith("http") ? path : `${SITE_URL}${path === "/" ? "" : path}`);
const PERSON_REF = { "@id": `${SITE_URL}/#person` };
const SITE_REF = { "@id": `${SITE_URL}/#website` };
const CTX = { "@context": "https://schema.org" };

export const showreelSchema = () => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: "Aman Kumar showreel",
  description: "A 41-second showreel of Aman Kumar's work across websites, apps, AI, SaaS, graphic design and motion.",
  thumbnailUrl: [`${SITE_URL}/reel/poster.jpg`],
  contentUrl: `${SITE_URL}/reel/reel-1080.mp4`,
  uploadDate: "2026-12-28T00:00:00+05:30",
  duration: "PT41S",
  creator: { "@id": `${SITE_URL}/#person` },
});

/** The reels page: every edit as a VideoObject. */
export const reelListSchema = (reels: Reel[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: reels.map((r, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "VideoObject",
      name: `${r.title} (${r.client})`,
      description: r.about,
      url: `${SITE_URL}/reels#${r.id}`,
      thumbnailUrl: [`${SITE_URL}${r.poster}`],
      contentUrl: `${SITE_URL}${r.src}`,
      uploadDate: "2026-12-29T00:00:00+05:30",
      duration: `PT${r.duration}S`,
      creator: PERSON_REF,
    },
  })),
});

export const breadcrumbSchema = (items: { name: string; path: string }[]) => ({
  ...CTX,
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...items].map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: abs(it.path),
  })),
});

export const faqSchema = (faqs: { q: string; a: string }[]) => ({
  ...CTX,
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

/** Page node for a route: WebPage, or a more specific type such as ContactPage. */
export const webPageSchema = (path: string, seo: { title: string; description: string }, type = "WebPage", about: object | undefined = PERSON_REF) => ({
  ...CTX,
  "@type": type,
  "@id": `${abs(path)}#webpage`,
  url: abs(path),
  name: seo.title,
  description: seo.description,
  isPartOf: SITE_REF,
  inLanguage: "en",
  ...(type === "ProfilePage" ? { mainEntity: PERSON_REF } : { about }),
});

export const projectSchema = (p: Project, description: string) => ({
  ...CTX,
  "@type": p.link ? "WebApplication" : "CreativeWork",
  "@id": `${SITE_URL}/projects/${p.id}#work`,
  name: p.title,
  description,
  url: p.link ?? `${SITE_URL}/projects/${p.id}`,
  mainEntityOfPage: `${SITE_URL}/projects/${p.id}`,
  image: p.screenshots.map((s) => abs(s.url)),
  dateCreated: p.year,
  keywords: p.tags?.join(", "),
  creator: PERSON_REF,
  ...(p.link && {
    applicationCategory:
      p.category === "AI Tools" ? "BusinessApplication" : p.category === "EdTech" ? "EducationalApplication" : p.id === "snippetsx" ? "DeveloperApplication" : p.id === "plotmint" ? "EntertainmentApplication" : "BusinessApplication",
    operatingSystem: "Web",
    ...(p.features && { featureList: p.features }),
  }),
});

const itemList = (name: string, items: { name: string; path: string }[]) => ({
  ...CTX,
  "@type": "ItemList",
  name,
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, url: abs(it.path), name: it.name })),
});

export const projectListSchema = (projects: Project[]) =>
  itemList(`Projects by ${person.name}`, projects.map((p) => ({ name: p.title, path: `/projects/${p.id}` })));

export const serviceListSchema = (items: { slug: string; title: string }[]) =>
  itemList(`Services by ${person.name}`, items.map((s) => ({ name: s.title, path: `/services/${s.slug}` })));

export const articleSchema = (t: Thought, description: string, image: string) => ({
  ...CTX,
  "@type": "BlogPosting",
  "@id": `${SITE_URL}/thoughts/${t.id}#article`,
  headline: t.title,
  description,
  wordCount: t.content.join(" ").split(/\s+/).length,
  datePublished: t.date,
  dateModified: t.date,
  keywords: t.tags.join(", "),
  url: `${SITE_URL}/thoughts/${t.id}`,
  mainEntityOfPage: `${SITE_URL}/thoughts/${t.id}`,
  isPartOf: { "@type": "Blog", "@id": `${SITE_URL}/thoughts#blog`, name: `${person.name}'s engineering blog` },
  image: abs(image),
  inLanguage: "en",
  author: { "@type": "Person", ...PERSON_REF, name: person.name, url: `${SITE_URL}/about` },
  publisher: { "@type": "Person", ...PERSON_REF, name: person.name },
});

export const blogSchema = (posts: Thought[]) => ({
  ...CTX,
  "@type": "Blog",
  "@id": `${SITE_URL}/thoughts#blog`,
  url: `${SITE_URL}/thoughts`,
  name: `${person.name}'s engineering blog`,
  author: PERSON_REF,
  blogPost: posts.map((t) => ({
    "@type": "BlogPosting",
    "@id": `${SITE_URL}/thoughts/${t.id}#article`,
    headline: t.title,
    url: `${SITE_URL}/thoughts/${t.id}`,
    datePublished: t.date,
    author: PERSON_REF,
  })),
});

export const serviceSchema = (s: { slug: string; title: string; deliverables: string[] }, page: ServicePage) => ({
  ...CTX,
  "@type": "Service",
  "@id": `${SITE_URL}/services/${s.slug}#service`,
  name: s.title,
  serviceType: s.title,
  description: page.answer,
  url: `${SITE_URL}/services/${s.slug}`,
  provider: PERSON_REF,
  areaServed: [{ "@type": "Country", name: "India" }, "Worldwide"],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: s.title,
    itemListElement: s.deliverables.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d } })),
  },
});

export const sameAs = socials.map((s) => s.href);
