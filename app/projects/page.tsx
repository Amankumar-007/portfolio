import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, projectListSchema, webPageSchema } from "@/lib/schema";
import { getAllProjects } from "@/data/projects";
import ProjectsPageClient from "./ProjectsPageClient";

const seo = pageSeo["/projects"];
export const metadata = buildMetadata("/projects", seo);

export default function ProjectsPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/projects", seo, "CollectionPage"),
          breadcrumbSchema([{ name: "Projects", path: "/projects" }]),
          projectListSchema(getAllProjects()),
        ]}
      />
      <ProjectsPageClient />
    </>
  );
}
