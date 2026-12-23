import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import AboutPageClient from "./AboutPageClient";

const seo = pageSeo["/about"];
export const metadata = buildMetadata("/about", seo);

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/about", seo, "ProfilePage"),
          breadcrumbSchema([{ name: "About", path: "/about" }]),
        ]}
      />
      <AboutPageClient />
    </>
  );
}
