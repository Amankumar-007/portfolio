import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import ExperiencePageClient from "./ExperiencePageClient";

const seo = pageSeo["/experience"];
export const metadata = buildMetadata("/experience", seo);

export default function ExperiencePage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/experience", seo, "WebPage"),
          breadcrumbSchema([{ name: "Experience", path: "/experience" }]),
        ]}
      />
      <ExperiencePageClient />
    </>
  );
}
