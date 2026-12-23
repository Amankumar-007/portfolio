import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceDetails } from "@/data/profile";
import { getServicePage, servicePages } from "@/data/service-pages";
import { getAllProjects } from "@/data/projects";
import { getAllThoughts } from "@/data/thoughts";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, faqSchema, serviceSchema, webPageSchema } from "@/lib/schema";
import ServiceClient from "./ServiceClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return servicePages.map((s) => ({ slug: s.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const page = getServicePage(params.slug);
  return page ? buildMetadata(`/services/${page.slug}`, page.seo) : {};
}

export default function ServicePage({ params }: { params: { slug: string } }) {
  const page = getServicePage(params.slug);
  const service = serviceDetails.find((s) => s.slug === params.slug);
  if (!page || !service) notFound();

  const path = `/services/${page.slug}`;
  const all = getAllProjects();
  const projects = page.projects.map((id) => all.find((p) => p.id === id)!).filter(Boolean);
  const posts = getAllThoughts().filter((t) => page.posts.includes(t.id));

  return (
    <>
      <JsonLd
        data={[
          webPageSchema(path, page.seo, "WebPage", { "@id": `https://amankumarr.in${path}#service` }),
          breadcrumbSchema([
            { name: "Services", path: "/services" },
            { name: service.title, path },
          ]),
          serviceSchema(service, page),
          faqSchema(page.faqs),
        ]}
      />
      <ServiceClient
        page={page}
        service={{ title: service.title, summary: service.summary, deliverables: service.deliverables, stack: service.stack, art: service.art }}
        projects={projects.map((p) => ({ id: p.id, title: p.title, description: p.description, shot: p.screenshots[0] }))}
        posts={posts.map((t) => ({ id: t.id, title: t.title, displayDate: t.displayDate }))}
        others={serviceDetails.filter((s) => s.slug !== page.slug).map((s) => ({ slug: s.slug, title: s.title }))}
      />
    </>
  );
}
