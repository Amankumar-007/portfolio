"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { PageShell, PageHero, Section, Heading, ProjectShowcase, Pill, pageLabel, LINE } from "@/components/editorial/kit";
import { Reveal, Stagger, StaggerItem, ImageReveal, RevealText } from "@/components/motion/reveal";
import type { Project } from "@/data/projects";
import type { CaseStudy } from "@/data/case-studies";

const usable = (url?: string) => !!url && url !== "#" && !url.includes("amanr.dev");

export function ProjectClient({
  caseStudy,
  project,
  next,
  service,
}: {
  caseStudy: CaseStudy;
  project?: Project;
  next?: { id: string; title: string; image?: string };
  service?: { slug: string; title: string; summary: string };
}) {
  const title = project?.title ?? caseStudy.title;
  const live = project?.link ?? (usable(caseStudy.demoUrl) ? caseStudy.demoUrl : undefined);
  const repo = usable(caseStudy.githubUrl) ? caseStudy.githubUrl : undefined;
  const stack = project?.tags ?? [];

  // Prefer the fresh per-page captures; fall back to the case-study gallery
  const showcaseProject: Project = project ?? {
    id: caseStudy.id,
    title,
    description: caseStudy.description,
    category: caseStudy.category,
    year: caseStudy.year,
    screenshots: caseStudy.gallery.map((url) => ({ url, alt: title })),
  };
  const gallery = (project?.screenshots ?? caseStudy.gallery.map((url) => ({ url, alt: title }))).filter(
    (s) => !s.url.includes("mobile")
  );

  const meta = [
    { label: "Role", value: caseStudy.role },
    { label: "Year", value: project?.year ?? caseStudy.year },
    { label: "Category", value: project?.category ?? caseStudy.category },
    { label: "Client", value: caseStudy.client },
  ];

  return (
    <PageShell>
      <PageHero eyebrow={`Projects / ${title}`} title={`${title}.`} intro={project?.highlight ? `${project.highlight}. ${caseStudy.description}` : caseStudy.description}>
        <div className="flex flex-wrap gap-3">
          {live && (
            <Pill href={live} external variant="light">
              Visit Live Site
            </Pill>
          )}
          {repo && (
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/30 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              Source <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>
      </PageHero>

      {/* Meta strip */}
      <div className={`border-b ${LINE}`}>
        <Stagger className={`max-w-[1200px] mx-auto lg:border-x ${LINE} grid grid-cols-2 md:grid-cols-4`}>
          {meta.map((m, i) => (
            <StaggerItem
              key={m.label}
              className={`px-6 sm:px-10 lg:px-8 py-7 ${i % 2 ? `border-l ${LINE}` : ""} ${i > 1 ? `border-t md:border-t-0 ${LINE}` : ""} ${i === 2 ? `md:border-l` : ""}`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{m.label}</div>
              <div className="text-sm sm:text-base font-semibold tracking-tight text-zinc-950 mt-2">{m.value}</div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <Section id="preview" label="Preview">
        <div className="pb-8 sm:pb-12">
          <ProjectShowcase project={showcaseProject} />
        </div>
      </Section>

      <Section id="overview" label="Overview">
        <div className="space-y-14 sm:space-y-20">
          {[
            ["The Challenge", caseStudy.challenge],
            ["The Solution", caseStudy.solution],
            ["The Outcome", caseStudy.results],
          ].map(([h, text], i) => (
            <div key={h} className="grid md:grid-cols-[200px_minmax(0,1fr)] gap-4 md:gap-10">
              <Reveal y={12} className="flex items-baseline gap-3">
                <span className="text-xs font-mono text-zinc-400">0{i + 1}</span>
                <h2 className="text-lg font-semibold tracking-tight text-zinc-950">{h}</h2>
              </Reveal>
              <Reveal delay={0.08}>
                <p className="text-lg sm:text-xl font-medium tracking-[-0.015em] leading-[1.55] text-zinc-700">{text}</p>
              </Reveal>
            </div>
          ))}
        </div>
      </Section>

      {(project?.features?.length || stack.length > 0) && (
        <Section id="capabilities" label="Capabilities">
          <Heading title={"What It\nDoes."} />
          {project?.features && (
            <Stagger className={`border-t ${LINE}`}>
              {project.features.map((f) => (
                <StaggerItem key={f} className={`flex items-center gap-4 py-5 border-b ${LINE}`}>
                  <span className="w-7 h-7 rounded-full bg-[#EB4A2B]/10 text-[#EB4A2B] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-base sm:text-lg font-medium tracking-tight text-zinc-950">{f}</span>
                </StaggerItem>
              ))}
            </Stagger>
          )}
          {stack.length > 0 && (
            <Reveal className="flex flex-wrap gap-2 mt-10">
              {stack.map((t) => (
                <span key={t} className={`px-3.5 py-1.5 border ${LINE} rounded-full text-sm font-medium text-zinc-700`}>
                  {t}
                </span>
              ))}
            </Reveal>
          )}
        </Section>
      )}

      {gallery.length > 1 && (
        <Section id="gallery" label="Gallery">
          <Heading title={"Every\nScreen."} />
          <div className="grid sm:grid-cols-2 gap-6">
            {gallery.map((s, i) => (
              <figure key={s.url} className={i === 0 ? "sm:col-span-2" : ""}>
                <ImageReveal delay={(i % 2) * 0.08} className="relative aspect-[16/10] overflow-hidden bg-zinc-100 ring-1 ring-inset ring-zinc-200/80">
                  <Image
                    src={s.url}
                    alt={s.alt ?? `${title} screen ${i + 1}`}
                    fill
                    sizes={i === 0 ? "(max-width: 1024px) 100vw, 860px" : "(max-width: 640px) 100vw, 430px"}
                    className="object-cover object-top"
                  />
                </ImageReveal>
                <figcaption className="text-xs text-zinc-400 mt-3">{pageLabel(s.url, s.alt ?? "")}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      {service && (
        <Section id="service" label="Related Service">
          <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.035em] leading-[1.1] text-zinc-950">Need something like this?</h2>
          <p className="text-base text-zinc-500 leading-relaxed mt-4 mb-8 max-w-lg">{service.summary}</p>
          <Pill href={`/services/${service.slug}`}>{service.title}</Pill>
        </Section>
      )}

      {next && (
        <section className={`border-b ${LINE}`}>
          <Link href={`/projects/${next.id}`} className={`group block max-w-[1200px] mx-auto lg:border-x ${LINE} px-6 sm:px-10 lg:px-14 py-16 sm:py-24`}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400 flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EB4A2B]" /> Next project
            </div>
            <div className="flex items-end justify-between gap-6 mt-5">
              <RevealText
                as="h2"
                text={`${next.title}.`}
                className="text-[2.4rem] sm:text-6xl font-medium tracking-[-0.045em] leading-[1.02] text-zinc-950 group-hover:text-[#EB4A2B] transition-colors"
              />
              <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-zinc-950 text-white flex items-center justify-center shrink-0 group-hover:bg-[#EB4A2B] group-hover:rotate-45 transition-all duration-500">
                <ArrowUpRight className="w-6 h-6" />
              </span>
            </div>
          </Link>
        </section>
      )}
    </PageShell>
  );
}
