import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import ContactPageClient from "./ContactPageClient";

const seo = pageSeo["/contact"];
export const metadata = buildMetadata("/contact", seo);

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema("/contact", seo, "ContactPage"),
          breadcrumbSchema([{ name: "Contact", path: "/contact" }]),
        ]}
      />
      <ContactPageClient />
    </>
  );
}
