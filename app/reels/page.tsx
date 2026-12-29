import { buildMetadata } from "@/lib/seo";
import { pageSeo } from "@/data/seo";
import { reels } from "@/data/reels";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, reelListSchema, webPageSchema } from "@/lib/schema";
import ReelsPageClient from "./ReelsPageClient";

const seo = pageSeo["/reels"];
export const metadata = buildMetadata("/reels", seo);

export default function ReelsPage() {
  return (
    <>
      <JsonLd data={[webPageSchema("/reels", seo, "CollectionPage"), breadcrumbSchema([{ name: "Reels", path: "/reels" }]), reelListSchema(reels)]} />
      <ReelsPageClient />
    </>
  );
}
