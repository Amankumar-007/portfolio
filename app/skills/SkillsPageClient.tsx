"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { PageShell, PageHero, HeroStats, Section, LINE } from "@/components/editorial/kit";
import { Reveal, RevealText, Stagger, StaggerItem, EASE_OUT } from "@/components/motion/reveal";
import { skillGroups, stack, type SkillLevel } from "@/data/profile";

const LEVEL: Record<SkillLevel, number> = { Expert: 3, Advanced: 2, Intermediate: 1 };

function LevelMeter({ level }: { level: SkillLevel }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${level} level`}>
      {[1, 2, 3].map((n) => (
        <motion.span
          key={n}
          className={`h-1.5 w-5 rounded-full origin-left ${n <= LEVEL[level] ? "bg-zinc-950" : "bg-zinc-200"}`}
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 + n * 0.1, ease: EASE_OUT }}
        />
      ))}
    </span>
  );
}

export default function SkillsPageClient() {
  const total = skillGroups.reduce((n, g) => n + g.items.length, 0);

  return (
    <PageShell>
      <PageHero
        eyebrow="Skills"
        title={"Tools of\nthe Trade."}
        intro="The stack I reach for to take a product from a blank repo to production, and keep it fast once it's there."
      >
        <HeroStats
          items={[
            { value: `${total}+`, label: "Core technologies" },
            { value: `${skillGroups.length}`, label: "Disciplines" },
            { value: "40+", label: "Languages sandboxed" },
          ]}
        />
      </PageHero>

      {skillGroups.map((g, gi) => (
        <Section key={g.name} id={g.name.toLowerCase().replace(/[^a-z]+/g, "-")} label={`0${gi + 1} · ${g.name}`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
            <RevealText as="h2" text={`${g.name}.`} className="text-[2.1rem] sm:text-5xl font-medium tracking-[-0.035em] leading-[1.08] text-zinc-950" />
            <Reveal delay={0.15} y={10}>
              <p className="text-sm text-zinc-500 max-w-xs sm:text-right">{g.blurb}</p>
            </Reveal>
          </div>

          <Stagger className={`border-t ${LINE}`} gap={0.06}>
            {g.items.map((s) => (
              <StaggerItem
                key={s.name}
                className={`group grid grid-cols-[40px_minmax(0,1fr)_auto] sm:grid-cols-[48px_200px_minmax(0,1fr)_auto] items-center gap-x-4 sm:gap-x-6 gap-y-2 py-5 border-b ${LINE}`}
              >
                <span className={`w-10 h-10 sm:w-12 sm:h-12 border ${LINE} flex items-center justify-center group-hover:border-zinc-900 transition-colors`}>
                  {s.icon ? (
                    <Image src={s.icon} alt="" width={24} height={24} unoptimized className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-[#EB4A2B]" />
                  )}
                </span>
                <span className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950">{s.name}</span>
                <span className="col-start-2 col-span-2 sm:col-start-auto sm:col-span-1 row-start-2 sm:row-start-auto text-sm text-zinc-500">
                  {s.details.join(" · ")}
                </span>
                <span className="row-start-1 col-start-3 sm:col-start-auto flex items-center gap-3 justify-end">
                  <span className="hidden md:block text-xs font-medium text-zinc-400 w-20 text-right">{s.level}</span>
                  <LevelMeter level={s.level} />
                </span>
              </StaggerItem>
            ))}
          </Stagger>
        </Section>
      ))}

      <section className={`border-b ${LINE} py-14 overflow-hidden`}>
        <div className="relative [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="flex w-max gap-10 animate-[marquee_45s_linear_infinite] will-change-transform">
            {[...stack, ...stack].map((s, i) => (
              <span key={`${s.name}-${i}`} className="flex items-center gap-3 text-3xl sm:text-5xl font-medium tracking-[-0.04em] text-zinc-950 whitespace-nowrap">
                <Image src={s.icon} alt="" width={40} height={40} unoptimized className="w-8 h-8 sm:w-10 sm:h-10 object-contain" />
                {s.name}
                <span className="w-2 h-2 rounded-full bg-[#EB4A2B] ml-7" />
              </span>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
