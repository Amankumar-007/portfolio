import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, faqSchema, serviceListSchema, webPageSchema } from "@/lib/schema";
import { serviceDetails, serviceFaqs } from "@/data/profile";
import ServicesPageClient from "./ServicesPageClient";

const seo = pageSeo["/services"];
export const metadata = buildMetadata("/services", seo);

export default function ServicesPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/services", seo, "CollectionPage"),
          breadcrumbSchema([{ name: "Services", path: "/services" }]),
          serviceListSchema(serviceDetails),
          faqSchema(serviceFaqs),
        ]}
      />
      <ServicesPageClient />
    </>
  );
}
