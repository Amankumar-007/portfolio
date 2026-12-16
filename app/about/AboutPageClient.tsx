"use client";

import Image from "next/image";
import { PageShell, PageHero, HeroStats, Section, Heading, Pill, LineArt, LINE } from "@/components/editorial/kit";
import { Reveal, ScrollWords, Stagger, StaggerItem, Parallax } from "@/components/motion/reveal";
import { person, stats, services, skillGroups, principles } from "@/data/profile";

export default function AboutPageClient() {
  const facts = [
    { label: "Role", value: person.role },
    { label: "Based in", value: person.location },
    { label: "Currently", value: "Startup Coaching" },
    { label: "Studying", value: "MCA, AKTU" },
  ];

  return (
    <PageShell>
      <PageHero eyebrow="About" title={"Hi, I'm\nAman Kumar."} intro={person.tagline}>
        <HeroStats items={stats} />
      </PageHero>

      <Section id="bio" label="Bio">
        <div className="grid md:grid-cols-[minmax(0,1fr)_260px] gap-12 md:gap-14 items-start">
          <div>
            <ScrollWords
              className="text-[1.5rem] sm:text-[2rem] font-medium tracking-[-0.03em] leading-[1.3] text-zinc-950"
              text="I build products end to end: the database, the API, the interface and the bit that keeps it fast in production."
              muted="Most of what I know I learned by shipping, breaking and fixing real things."
            />
            <Stagger className={`grid grid-cols-2 mt-14 border-t ${LINE}`}>
              {facts.map((f, i) => (
                <StaggerItem key={f.label} className={`py-6 border-b ${LINE} ${i % 2 ? `pl-6 border-l ${LINE}` : "pr-6"}`}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{f.label}</div>
                  <div className="text-base font-semibold tracking-tight text-zinc-950 mt-2">{f.value}</div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
          <Parallax amount={40} className="aspect-[3/4] bg-[radial-gradient(120%_90%_at_50%_0%,#F05335_0%,#E2401F_50%,#9E2410_100%)]">
            <Image
              src="/hero-portrait.webp"
              alt="Portrait of Aman Kumar"
              fill
              sizes="(max-width: 768px) 100vw, 260px"
              className="object-cover object-top [filter:brightness(0.85)_contrast(1.1)]"
            />
          </Parallax>
        </div>
      </Section>

      <Section id="services" label="What I Do">
        <Heading title={"Solutions That\nActually Ship."} />
        <Stagger className="grid sm:grid-cols-2 gap-x-14 gap-y-14" gap={0.12}>
          {services.map((s) => (
            <StaggerItem key={s.title}>
              <LineArt variant={s.art} />
              <h3 className="text-lg font-semibold tracking-tight text-zinc-950 mt-6">{s.title}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed mt-3 max-w-sm">{s.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="stack" label="Stack">
        <Heading title={"The Short\nVersion."} action={<Pill href="/skills" variant="outline">All Skills</Pill>} />
        <Stagger className={`border-t ${LINE}`}>
          {skillGroups.map((g) => (
            <StaggerItem key={g.name} className={`grid sm:grid-cols-[200px_minmax(0,1fr)] gap-2 sm:gap-8 py-6 border-b ${LINE}`}>
              <div className="text-base font-semibold tracking-tight text-zinc-950">{g.name}</div>
              <div className="text-sm sm:text-base text-zinc-500">{g.items.map((i) => i.name).join(", ")}</div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="principles" label="How I Work">
        <Stagger className="space-y-2">
          {principles.map((p) => (
            <StaggerItem key={p}>
              <p className="text-2xl sm:text-4xl font-medium tracking-[-0.035em] leading-[1.2] text-zinc-950">{p}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-12 flex flex-wrap gap-3">
          <Pill href="/projects">See My Work</Pill>
          <Pill href="/career" variant="outline">
            Career Story
          </Pill>
        </Reveal>
      </Section>
    </PageShell>
  );
}
