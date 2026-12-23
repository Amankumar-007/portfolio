import { JsonLd } from "@/components/seo/json-ld";
import { SITE_URL, person, skillGroups } from "@/data/profile";
import { sameAs } from "@/lib/schema";

const PERSON_ID = `${SITE_URL}/#person`;

/**
 * Site-wide entity graph: who this is, what the site is, and what is on offer.
 * One @graph with stable @ids; page-level schema only references these nodes.
 */
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: person.name,
      alternateName: ["Aman Kumar Portfolio", "amankumarr.in"],
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": PERSON_ID },
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: person.name,
      givenName: "Aman",
      familyName: "Kumar",
      alternateName: "AmanCodex",
      url: SITE_URL,
      email: `mailto:${person.email}`,
      telephone: person.phone,
      image: { "@type": "ImageObject", url: `${SITE_URL}${person.image}`, width: 1200, height: 1600 },
      jobTitle: person.role,
      description: person.summary,
      address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" },
      nationality: { "@type": "Country", name: "India" },
      knowsLanguage: ["en", "hi"],
      knowsAbout: [
        ...Array.from(new Set(skillGroups.flatMap((g) => g.items.map((i) => i.name)))).filter((n) => n !== "VS Code"),
        "Full stack development",
        "SaaS development",
        "CRM development",
        "Real-time collaboration",
        "Web scraping",
        "Technical SEO",
      ],
      sameAs,
      worksFor: { "@type": "Organization", name: "Startup Coaching", url: "https://startupcoaching.in" },
      alumniOf: [
        { "@type": "CollegeOrUniversity", name: "Dr. A.P.J. Abdul Kalam Technical University" },
        { "@type": "CollegeOrUniversity", name: "Dr. Bhimrao Ambedkar University" },
      ],
      hasOccupation: {
        "@type": "Occupation",
        name: person.role,
        occupationLocation: { "@type": "City", name: "Delhi" },
        skills: "Next.js, React, TypeScript, Node.js, Python, FastAPI, PostgreSQL, MongoDB, Redis, Docker, AWS, LLM APIs",
      },
    },
  ],
};

export const StructuredData = () => <JsonLd data={graph} />;
