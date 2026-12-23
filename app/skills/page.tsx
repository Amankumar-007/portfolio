import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import SkillsPageClient from "./SkillsPageClient";

const seo = pageSeo["/skills"];
export const metadata = buildMetadata("/skills", seo);

export default function SkillsPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/skills", seo, "WebPage"),
          breadcrumbSchema([{ name: "Skills", path: "/skills" }]),
        ]}
      />
      <SkillsPageClient />
    </>
  );
}
