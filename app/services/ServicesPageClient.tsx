"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { PageShell, PageHero, HeroStats, Section, Heading, Pill, LineArt, FaqList, LINE } from "@/components/editorial/kit";
import { Reveal, RevealText, Stagger, StaggerItem, ImageReveal } from "@/components/motion/reveal";
import { serviceDetails, process, engagements, serviceFaqs } from "@/data/profile";

/** Process steps with a progress line that draws as you scroll through them. */
function ProcessSteps() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.6"] });
  const scale = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <div ref={ref} className="relative">
      <div className="absolute left-[11px] md:left-0 top-0 md:top-[11px] bottom-0 md:bottom-auto w-px md:w-full md:h-px bg-zinc-200" />
      <motion.div
        style={{ scaleY: scale }}
        className="md:hidden absolute left-[11px] top-0 bottom-0 w-px bg-zinc-950 origin-top"
      />
      <motion.div style={{ scaleX: scale }} className="hidden md:block absolute left-0 top-[11px] w-full h-px bg-zinc-950 origin-left" />

      <Stagger className="relative grid md:grid-cols-4 gap-10 md:gap-8" gap={0.12}>
        {process.map((p, i) => (
          <StaggerItem key={p.title} className="relative pl-10 md:pl-0">
            <span className="absolute md:static left-0 w-[23px] h-[23px] rounded-full bg-white border border-zinc-950 flex items-center justify-center text-[10px] font-mono text-zinc-950">
              {i + 1}
            </span>
            <h3 className="text-lg font-semibold tracking-tight text-zinc-950 md:mt-7">{p.title}</h3>
            <p className="text-sm text-zinc-500 leading-relaxed mt-2">{p.text}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}

export default function ServicesPageClient() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PageShell>
      <PageHero
        eyebrow="Services"
        title={"Full Stack & AI\nServices."}
        intro="From a first MVP to an AI feature in an existing product, I design, build and launch it end to end."
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <HeroStats
            items={[
              { value: `${serviceDetails.length}`, label: "Core services" },
              { value: "11+", label: "Projects shipped" },
              { value: "10K+", label: "Monthly users served" },
            ]}
          />
          <Pill href="/contact" variant="light">
            Start a Project
          </Pill>
        </div>
      </PageHero>

      <Section id="services" label="What I Do">
        <Heading title={"Six Ways I Can\nHelp You Build."} />
        <div className={`border-t ${LINE}`}>
          {serviceDetails.map((s, i) => (
            <article key={s.slug} id={s.slug} className={`scroll-mt-16 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-12 py-14 sm:py-16 border-b ${LINE}`}>
              <div>
                <div className="flex items-start justify-between gap-6">
                  <LineArt variant={s.art} />
                  <span className="text-xs font-mono text-zinc-400">0{i + 1}</span>
                </div>
                <RevealText
                  as="h3"
                  text={`${s.title}.`}
                  className="text-2xl sm:text-4xl font-medium tracking-[-0.035em] leading-[1.1] text-zinc-950 mt-7"
                />
                <Reveal delay={0.1}>
                  <p className="text-base text-zinc-500 leading-relaxed mt-4 max-w-lg">{s.summary}</p>
                </Reveal>
                <Stagger className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-8" gap={0.05}>
                  {s.deliverables.map((d) => (
                    <StaggerItem key={d} className="flex items-start gap-2.5 text-sm text-zinc-700">
                      <Check className="w-4 h-4 text-[#EB4A2B] mt-0.5 shrink-0" />
                      {d}
                    </StaggerItem>
                  ))}
                </Stagger>
                <Reveal delay={0.15} className="flex flex-wrap gap-1.5 mt-8">
                  {s.stack.map((t) => (
                    <span key={t} className={`px-3 py-1 border ${LINE} rounded-full text-xs font-medium text-zinc-600`}>
                      {t}
                    </span>
                  ))}
                </Reveal>
                <Reveal delay={0.2} className="mt-8">
                  <Pill href={`/services/${s.slug}`} variant="outline">
                    {`About ${s.title}`}
                  </Pill>
                </Reveal>
              </div>

              {/* Proof: a real product this service shipped */}
              <Link href={`/projects/${s.proof.project}`} className="group self-start block">
                <ImageReveal className="relative aspect-[16/10] overflow-hidden rounded-xl bg-zinc-950 p-1 shadow-[0_20px_40px_-24px_rgba(0,0,0,0.5)]">
                  <div className="relative w-full h-full overflow-hidden rounded-lg">
                    <Image
                      src={s.proof.image}
                      alt={s.proof.label}
                      fill
                      sizes="(max-width: 1024px) 100vw, 300px"
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                </ImageReveal>
                <span className="flex items-center justify-between gap-3 mt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Shipped</span>
                  <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-950 transition-colors" />
                </span>
                <span className="block text-sm font-semibold tracking-tight text-zinc-950 mt-1 group-hover:text-[#EB4A2B] transition-colors">
                  {s.proof.label}
                </span>
              </Link>
            </article>
          ))}
        </div>
      </Section>

      <Section id="process" label="Process">
        <Heading title={"How a Project\nComes Together."} />
        <ProcessSteps />
      </Section>

      <Section id="engagement" label="Work Together">
        <Heading title={"Pick the Shape\nThat Fits."} action={<Pill href="/contact">Get in Touch</Pill>} />
        <Stagger className="grid md:grid-cols-3 gap-px bg-zinc-200/80 border border-zinc-200/80" gap={0.1}>
          {engagements.map((e, i) => (
            <StaggerItem key={e.title} className="group bg-white p-7 sm:p-8 min-h-[220px] flex flex-col justify-between hover:bg-zinc-950 transition-colors duration-500">
              <span className="text-xs font-mono text-zinc-400 group-hover:text-zinc-500">0{i + 1}</span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-zinc-950 group-hover:text-white transition-colors duration-500">{e.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed mt-2 group-hover:text-zinc-400 transition-colors duration-500">{e.text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="faq" label="FAQ">
        <Heading title={"Service\nQuestions."} />
        <FaqList items={serviceFaqs} open={openFaq} onToggle={setOpenFaq} />
      </Section>
    </PageShell>
  );
}
