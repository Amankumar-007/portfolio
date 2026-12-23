import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { blogSchema, breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { getAllThoughts } from "@/data/thoughts";
import ThoughtsPageClient from "./ThoughtsPageClient";

const seo = pageSeo["/thoughts"];
export const metadata = buildMetadata("/thoughts", seo);

export default function ThoughtsPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/thoughts", seo, "CollectionPage"),
          breadcrumbSchema([{ name: "Blog", path: "/thoughts" }]),
          blogSchema(getAllThoughts()),
        ]}
      />
      <ThoughtsPageClient />
    </>
  );
}
