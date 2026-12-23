import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllThoughts, getThoughtById } from "@/data/thoughts";
import { postSeo } from "@/data/seo";
import { postCovers } from "@/data/post-covers";
import { buildMetadata, OG_IMAGE } from "@/lib/seo";
import { getImageSize } from "@/lib/image-size";
import { JsonLd } from "@/components/seo/json-ld";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import ThoughtClient from "./ThoughtClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllThoughts().map((t) => ({ id: t.id }));
}

const seoFor = (t: { id: string; title: string; excerpt: string; tags: string[] }) =>
  postSeo[t.id] ?? { title: t.title, description: t.excerpt, keywords: t.tags };

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const thought = getThoughtById(params.id);
  if (!thought) return {};
  const cover = postCovers[thought.id];
  return buildMetadata(`/thoughts/${thought.id}`, seoFor(thought), {
    image: cover ? { url: cover, ...getImageSize(cover), alt: thought.title } : undefined,
    article: { publishedTime: thought.date, tags: thought.tags },
  });
}

export default function ThoughtDetailPage({ params }: { params: { id: string } }) {
  const thought = getThoughtById(params.id);
  if (!thought) notFound();

  return (
    <>
      <JsonLd
        data={[
          articleSchema(thought, seoFor(thought).description, postCovers[thought.id] ?? OG_IMAGE.url),
          breadcrumbSchema([
            { name: "Blog", path: "/thoughts" },
            { name: thought.title, path: `/thoughts/${thought.id}` },
          ]),
        ]}
      />
      <ThoughtClient thought={thought} allThoughts={getAllThoughts()} />
    </>
  );
}
