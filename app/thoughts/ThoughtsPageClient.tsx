"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageShell, PageHero, Section, LINE } from "@/components/editorial/kit";
import { Reveal, Stagger, StaggerItem, ImageReveal } from "@/components/motion/reveal";
import { getAllThoughts } from "@/data/thoughts";

export const postCovers: Record<string, string> = {
  "building-snippetsx": "/shots/snippetsx-home.webp",
  "building-tomatoai": "/shots/tomatoai-home.webp",
};

export default function ThoughtsPageClient() {
  const [lead, ...rest] = getAllThoughts();

  return (
    <PageShell>
      <PageHero
        eyebrow="Journal"
        title={"Notes &\nThoughts."}
        intro="Short write-ups on building products, shipping on a team and what I learn along the way."
      />

      <Section id="latest" label="Latest">
        <Reveal>
          <Link href={`/thoughts/${lead.id}`} className="group grid md:grid-cols-[1.2fr_1fr] gap-8 md:gap-12 items-center">
            <ImageReveal className="relative aspect-[4/3] overflow-hidden bg-zinc-950">
              {postCovers[lead.id] ? (
                <Image
                  src={postCovers[lead.id]}
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 520px"
                  className="object-cover object-left-top transition-transform duration-700 group-hover:scale-[1.04]"
                />
              ) : (
                <span className="absolute inset-0 p-8 flex items-end text-white text-4xl font-medium tracking-[-0.04em]">{lead.tags[0]}.</span>
              )}
            </ImageReveal>
            <div>
              <div className="flex items-center gap-3 text-xs text-zinc-400">
                <span>{lead.displayDate}</span>
                <span className="w-1 h-1 rounded-full bg-zinc-300" />
                <span>{lead.readTime}</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.035em] leading-[1.12] text-zinc-950 mt-3 group-hover:text-[#EB4A2B] transition-colors">
                {lead.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-500 leading-relaxed mt-4 line-clamp-3">{lead.excerpt}</p>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 mt-6">
                Read article <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </span>
            </div>
          </Link>
        </Reveal>
      </Section>

      <Section id="archive" label="All Posts">
        <Stagger className={`border-t ${LINE}`}>
          {rest.map((t) => (
            <StaggerItem key={t.id} className={`border-b ${LINE}`}>
              <Link
                href={`/thoughts/${t.id}`}
                className="group grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[140px_minmax(0,1fr)_auto] items-start gap-x-8 gap-y-2 py-8"
              >
                <span className="text-sm text-zinc-400 md:pt-1">{t.displayDate}</span>
                <span className="col-span-2 md:col-span-1 row-start-2 md:row-start-auto">
                  <span className="block text-lg sm:text-xl font-semibold tracking-tight leading-snug text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">
                    {t.title}
                  </span>
                  <span className="block text-sm text-zinc-500 leading-relaxed mt-2 line-clamp-2 max-w-2xl">{t.excerpt}</span>
                  <span className="flex flex-wrap gap-1.5 mt-4">
                    {t.tags.map((tag) => (
                      <span key={tag} className={`px-2.5 py-0.5 border ${LINE} rounded-full text-[11px] font-medium text-zinc-500`}>
                        {tag}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="row-start-1 col-start-2 md:col-start-auto flex items-center gap-4">
                  <span className="hidden sm:block text-xs text-zinc-400">{t.readTime}</span>
                  <span className="w-10 h-10 rounded-full border border-zinc-200 flex items-center justify-center group-hover:bg-zinc-950 group-hover:border-zinc-950 group-hover:text-white transition-colors">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </PageShell>
  );
}
