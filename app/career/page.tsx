import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import CareerPageClient from "./CareerPageClient";

const seo = pageSeo["/career"];
export const metadata = buildMetadata("/career", seo);

export default function CareerPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/career", seo, "WebPage"),
          breadcrumbSchema([{ name: "Career", path: "/career" }]),
        ]}
      />
      <CareerPageClient />
    </>
  );
}
