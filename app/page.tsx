import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { faqSchema, showreelSchema, webPageSchema } from "@/lib/schema";
import { faqs } from "@/data/profile";
import EditorialHomepage from "@/components/sections/editorial-homepage";

const seo = pageSeo["/"];
export const metadata = buildMetadata("/", seo);

export default function Home() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/", seo, "WebPage"),
          faqSchema(faqs),
          showreelSchema(),
        ]}
      />
      <EditorialHomepage />
    </>
  );
}
