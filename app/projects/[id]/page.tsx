import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectClient } from "./ProjectClient";
import { getAllProjects } from "@/data/projects";
import { caseStudies } from "@/data/case-studies";
import { projectSeo } from "@/data/seo";
import { serviceDetails } from "@/data/profile";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, projectSchema, webPageSchema } from "@/lib/schema";
import { getImageSize } from "@/lib/image-size";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllProjects().map((p) => ({ id: p.id }));
}

const find = (id: string) => {
  const project = getAllProjects().find((p) => p.id === id);
  const caseStudy = caseStudies.find((c) => c.id === id);
  const seo = projectSeo[id];
  return project && caseStudy && seo ? { project, caseStudy, seo } : null;
};

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const data = find(params.id);
  if (!data) return {};
  const shot = data.project.screenshots[0];
  return buildMetadata(`/projects/${params.id}`, data.seo, {
    image: { url: encodeURI(shot.url), ...getImageSize(shot.url), alt: shot.alt ?? data.project.title },
  });
}

export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  const data = find(params.id);
  if (!data) notFound();
  const { project, caseStudy, seo } = data;

  const all = getAllProjects();
  const next = all[(all.findIndex((p) => p.id === params.id) + 1) % all.length];
  const service = serviceDetails.find((s) => s.slug === seo.service);
  const path = `/projects/${project.id}`;

  return (
    <>
      <JsonLd
        data={[
          webPageSchema(path, seo, "WebPage", { "@id": `https://amankumarr.in${path}#work` }),
          breadcrumbSchema([
            { name: "Projects", path: "/projects" },
            { name: project.title, path },
          ]),
          projectSchema(project, caseStudy.description),
        ]}
      />
      <ProjectClient
        caseStudy={caseStudy}
        project={project}
        next={{ id: next.id, title: next.title }}
        service={service && { slug: service.slug, title: service.title, summary: service.summary }}
      />
    </>
  );
}
