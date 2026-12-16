import type { Metadata } from "next";
import CaseStudyClient from "./CaseStudyClient";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Case Studies — Aman Kumar | Full Stack Engineer Work History",
  description:
    "Explore Aman Kumar's case studies and work history — full-stack architectures, AI/ML projects, SaaS platforms, and high-performance web interfaces built with React, Next.js, Node.js, and MongoDB.",
  alternates: {
    canonical: "https://amankumarr.in/case-study",
  },
  openGraph: {
    title: "Case Studies — Aman Kumar | Full Stack Engineer Work History",
    description:
      "A collection of Aman Kumar's full-stack case studies: e-commerce, AI/ML, SaaS, and web3 projects.",
    url: "https://amankumarr.in/case-study",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Aman Kumar — Case Studies & Work History",
      },
    ],
  },
  twitter: {
    title: "Case Studies — Aman Kumar | Full Stack Engineer Work History",
    description:
      "Explore Aman Kumar's full-stack case studies: e-commerce, AI, SaaS, and high-performance interfaces.",
    images: ["/og-image.jpg"],
  },
};

export default function CaseStudyPage() {
  return <>
      <JsonLd data={breadcrumbSchema([{ name: "Case Studies", path: "/case-study" }])} />
      <CaseStudyClient />
    </>;
}