"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageShell, PageHero, Section, Pill, LINE } from "@/components/editorial/kit";
import { Reveal, ImageReveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { postCovers } from "@/data/post-covers";
import type { Thought } from "@/data/thoughts";

export default function ThoughtClient({ thought, allThoughts }: { thought: Thought; allThoughts: Thought[] }) {
  const related = allThoughts.filter((t) => t.id !== thought.id).slice(0, 3);
  const cover = postCovers[thought.id];

  return (
    <PageShell>
      <PageHero eyebrow={`Journal / ${thought.tags[0]}`} title={thought.title}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/80">
          <Link href="/about" rel="author" className="font-semibold text-white hover:underline underline-offset-4">Aman Kumar</Link>
          <span className="w-1 h-1 rounded-full bg-white/50" />
          <time dateTime={thought.date}>{thought.displayDate}</time>
          <span className="w-1 h-1 rounded-full bg-white/50" />
          <span>{thought.readTime}</span>
        </div>
      </PageHero>

      <Section id="article" label="Article">
        <article className="max-w-[680px]">
          <Reveal>
            <p className="text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-[1.45] text-zinc-950">{thought.excerpt}</p>
          </Reveal>

          {cover && (
            <ImageReveal className="relative aspect-[16/10] overflow-hidden bg-zinc-100 ring-1 ring-inset ring-zinc-200/80 mt-12">
              <Image src={cover} alt={`Screenshot for ${thought.title}`} fill sizes="(max-width: 768px) 100vw, 680px" className="object-cover object-top" />
            </ImageReveal>
          )}

          <div className="mt-12 space-y-7">
            {thought.content.map((para, i) => (
              <Reveal key={i} y={18}>
                <p className="text-base sm:text-[17px] text-zinc-700 leading-[1.85]">{para}</p>
              </Reveal>
            ))}
          </div>

          <Reveal className={`flex flex-wrap gap-2 mt-14 pt-8 border-t ${LINE}`}>
            {thought.tags.map((t) => (
              <span key={t} className={`px-3 py-1 border ${LINE} rounded-full text-xs font-medium text-zinc-600`}>
                {t}
              </span>
            ))}
          </Reveal>
        </article>
      </Section>

      <Section id="more" label="Keep Reading">
        <Stagger className={`border-t ${LINE}`}>
          {related.map((t) => (
            <StaggerItem key={t.id} className={`border-b ${LINE}`}>
              <Link href={`/thoughts/${t.id}`} className="group flex items-start justify-between gap-6 py-7">
                <span>
                  <span className="block text-xs text-zinc-400">{t.displayDate}</span>
                  <span className="block text-lg font-semibold tracking-tight leading-snug text-zinc-950 mt-1.5 group-hover:text-[#EB4A2B] transition-colors">
                    {t.title}
                  </span>
                </span>
                <ArrowUpRight className="w-5 h-5 text-zinc-400 shrink-0 mt-5 group-hover:text-zinc-950 transition-colors" />
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-10">
          <Pill href="/thoughts" variant="outline">
            All Posts
          </Pill>
        </Reveal>
      </Section>
    </PageShell>
  );
}
