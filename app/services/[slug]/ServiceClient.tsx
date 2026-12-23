"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { PageShell, PageHero, Section, Heading, Pill, LineArt, FaqList, LINE } from "@/components/editorial/kit";
import { Reveal, Stagger, StaggerItem, ImageReveal } from "@/components/motion/reveal";
import type { ServicePage } from "@/data/service-pages";

interface Props {
  page: ServicePage;
  service: { title: string; summary: string; deliverables: string[]; stack: string[]; art: React.ComponentProps<typeof LineArt>["variant"] };
  projects: { id: string; title: string; description: string; shot: { url: string; alt?: string } }[];
  posts: { id: string; title: string; displayDate: string }[];
  others: { slug: string; title: string }[];
}

export default function ServiceClient({ page, service, projects, posts, others }: Props) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PageShell>
      <PageHero eyebrow={`Services / ${service.title}`} title={page.heading} intro={service.summary}>
        <Pill href="/contact" variant="light">
          Start a Project
        </Pill>
      </PageHero>

      <Section id="overview" label="Overview">
        <LineArt variant={service.art} />
        <Reveal className="mt-8">
          <p className="text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-[1.45] text-zinc-950 max-w-3xl">{page.answer}</p>
        </Reveal>
        <Stagger className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-10 max-w-3xl" gap={0.05}>
          {service.deliverables.map((d) => (
            <StaggerItem key={d} className="flex items-start gap-2.5 text-sm sm:text-base text-zinc-700">
              <Check className="w-4 h-4 text-[#EB4A2B] mt-1 shrink-0" />
              {d}
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="flex flex-wrap gap-1.5 mt-10">
          {service.stack.map((t) => (
            <span key={t} className={`px-3 py-1 border ${LINE} rounded-full text-xs font-medium text-zinc-600`}>
              {t}
            </span>
          ))}
        </Reveal>
      </Section>

      <Section id="use-cases" label="Use Cases">
        <Heading title={"What You Can\nHire Me For."} />
        <Stagger className={`grid sm:grid-cols-2 gap-x-12 border-t ${LINE}`} gap={0.08}>
          {page.useCases.map((u) => (
            <StaggerItem key={u.title} className={`py-8 border-b ${LINE}`}>
              <h3 className="text-lg font-semibold tracking-tight text-zinc-950">{u.title}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed mt-2">{u.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="approach" label="Approach">
        <Heading title={"How I\nBuild It."} />
        <div className="space-y-10">
          {page.approach.map((a) => (
            <Reveal key={a.title} className="grid md:grid-cols-[240px_minmax(0,1fr)] gap-2 md:gap-10">
              <h3 className="text-lg font-semibold tracking-tight text-zinc-950">{a.title}</h3>
              <p className="text-base text-zinc-600 leading-relaxed">{a.text}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="proof" label="Proof">
        <Heading title={"Work You\nCan Check."} action={<Pill href="/projects" variant="outline">All Projects</Pill>} />
        <div className={`grid gap-x-8 gap-y-12 ${projects.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`} className="group block">
              <ImageReveal className="relative aspect-[16/10] overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-inset ring-zinc-200/80">
                <Image
                  src={p.shot.url}
                  alt={p.shot.alt ?? p.title}
                  fill
                  sizes={projects.length > 1 ? "(max-width: 640px) 100vw, 430px" : "(max-width: 1024px) 100vw, 860px"}
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </ImageReveal>
              <h3 className="flex items-center justify-between gap-3 mt-4 text-lg font-semibold tracking-tight text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">
                {p.title} <ArrowUpRight className="w-4 h-4 shrink-0" />
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed mt-1.5 line-clamp-3">{p.description}</p>
            </Link>
          ))}
        </div>
        {posts.length > 0 && (
          <ul className={`mt-14 border-t ${LINE}`}>
            {posts.map((t) => (
              <li key={t.id} className={`border-b ${LINE}`}>
                <Link href={`/thoughts/${t.id}`} className="group flex items-center justify-between gap-6 py-5">
                  <span className="text-base font-medium tracking-tight text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">{t.title}</span>
                  <span className="text-xs text-zinc-400 shrink-0">{t.displayDate}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="faq" label="FAQ">
        <Heading title={"Common\nQuestions."} />
        <FaqList items={page.faqs} open={openFaq} onToggle={setOpenFaq} />
      </Section>

      <Section id="more" label="More Services">
        <div className="flex flex-wrap gap-2">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={`/services/${o.slug}`}
              className={`px-4 py-2 border ${LINE} rounded-full text-sm font-medium text-zinc-700 hover:text-white hover:bg-zinc-950 transition-colors`}
            >
              {o.title}
            </Link>
          ))}
        </div>
      </Section>
    </PageShell>
  );
}
