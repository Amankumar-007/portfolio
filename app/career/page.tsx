import type { Metadata } from "next";
import CareerPageClient from "./CareerPageClient";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Career Journey — Aman Kumar | Full Stack Engineer Path",
  description:
    "Follow Aman Kumar's career journey from self-taught developer to Full Stack & SaaS Expert. Explore milestones, skills mastered, and the evolving developer mindset.",
  alternates: {
    canonical: "https://amankumarr.in/career",
  },
  openGraph: {
    title: "Career Journey — Aman Kumar | Full Stack Engineer Path",
    description:
      "Follow Aman Kumar's career journey as a Full Stack and SaaS developer. From beginner to expert full-stack developer.",
    url: "https://amankumarr.in/career",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Aman Kumar — Career Journey",
      },
    ],
  },
  twitter: {
    title: "Career Journey — Aman Kumar | Full Stack Engineer Path",
    description:
      "Follow Aman Kumar's career journey as a Full Stack and SaaS developer.",
    images: ["/og-image.jpg"],
  },
};

export default function CareerPage() {
  return <>
      <JsonLd data={breadcrumbSchema([{ name: "Career", path: "/career" }])} />
      <CareerPageClient />
    </>;
}
