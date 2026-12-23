import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import RoadmapPageClient from "./RoadmapPageClient";

const seo = pageSeo["/roadmap"];
export const metadata = buildMetadata("/roadmap", seo);

export default function RoadmapPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/roadmap", seo, "WebPage"),
          breadcrumbSchema([{ name: "Roadmap", path: "/roadmap" }]),
        ]}
      />
      <RoadmapPageClient />
    </>
  );
}
