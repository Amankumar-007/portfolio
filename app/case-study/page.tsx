import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import CaseStudyClient from "./CaseStudyClient";

const seo = pageSeo["/case-study"];
export const metadata = buildMetadata("/case-study", seo);

export default function CaseStudyPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/case-study", seo, "CollectionPage"),
          breadcrumbSchema([{ name: "Case Studies", path: "/case-study" }]),
        ]}
      />
      <CaseStudyClient />
    </>
  );
}
