import type { Metadata } from "next";
import ServicesPageClient from "./ServicesPageClient";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, faqSchema, servicesSchema } from "@/lib/schema";
import { serviceDetails, serviceFaqs } from "@/data/profile";

const description =
  "Full stack development, AI & LLM integration, real-time systems, SaaS & CRM platforms, scraping & automation, and SEO-ready websites by Aman Kumar, a full stack engineer in Delhi, India.";

export const metadata: Metadata = {
  title: "Services — Aman Kumar | Full Stack, AI & SaaS Development",
  description,
  keywords: ["Full stack development services", "Hire Next.js developer", "AI integration", "SaaS development", "CRM development", "Web scraping", "n8n automation", "Freelance developer India"],
  alternates: { canonical: "https://amankumarr.in/services" },
  openGraph: {
    title: "Services — Aman Kumar | Full Stack, AI & SaaS Development",
    description,
    url: "https://amankumarr.in/services",
    type: "website",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Services by Aman Kumar" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Services — Aman Kumar",
    description,
    images: ["/og-image.jpg"],
  },
};

export default function ServicesPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([{ name: "Services", path: "/services" }]),
          ...servicesSchema(serviceDetails),
          faqSchema(serviceFaqs),
        ]}
      />
      <ServicesPageClient />
    </>
  );
}
