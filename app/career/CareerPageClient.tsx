"use client";

import { PageShell, PageHero, Section, Heading, Pill, LINE } from "@/components/editorial/kit";
import { Reveal, RevealText, ScrollWords, Stagger, StaggerItem } from "@/components/motion/reveal";
import { journey, principles, credentials } from "@/data/profile";

export default function CareerPageClient() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Career"
        title={"From Curious\nto Shipping."}
        intro="How a self-taught developer ended up building products used by thousands of people every month."
      />

      <Section id="story" label="Story">
        <ScrollWords
          className="text-[1.6rem] sm:text-[2.2rem] font-medium tracking-[-0.03em] leading-[1.25] text-zinc-950 max-w-3xl"
          text="I started with JavaScript, broke things, fixed them, and slowly learned how the web fits together."
          muted="Today I own features end to end, from the database schema to the pixels."
        />
      </Section>

      <Section id="journey" label="Journey">
        <Heading title={"Year by\nYear."} />
        <div className={`border-t ${LINE}`}>
          {journey.map((j) => (
            <div key={j.year} className={`grid grid-cols-[88px_minmax(0,1fr)] sm:grid-cols-[180px_minmax(0,1fr)] gap-6 sm:gap-10 py-10 sm:py-14 border-b ${LINE}`}>
              <RevealText
                as="div"
                text={j.year}
                className="text-4xl sm:text-6xl font-medium tracking-[-0.05em] leading-none text-zinc-950"
              />
              <Reveal delay={0.1}>
                <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-950">{j.title}</h3>
                <p className="text-sm sm:text-base text-zinc-500 leading-relaxed mt-2 max-w-lg">{j.text}</p>
              </Reveal>
            </div>
          ))}
        </div>
      </Section>

      <Section id="principles" label="How I Work">
        <Heading title={"Principles I\nBuild By."} />
        <Stagger className="grid sm:grid-cols-2 gap-px bg-zinc-200/80 border border-zinc-200/80">
          {principles.map((p, i) => (
            <StaggerItem key={p} className="bg-white p-8 sm:p-10 min-h-[180px] flex flex-col justify-between">
              <span className="text-xs font-mono text-zinc-400">0{i + 1}</span>
              <p className="text-xl sm:text-2xl font-medium tracking-[-0.025em] leading-snug text-zinc-950 mt-8">{p}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="education" label="Credentials">
        <Heading title={"Learning,\nOn Record."} action={<Pill href="/experience" variant="outline">Experience</Pill>} />
        <Stagger className={`border-t ${LINE}`}>
          {credentials.map((c) => (
            <StaggerItem key={c.title} className={`flex items-start justify-between gap-6 py-6 border-b ${LINE}`}>
              <div>
                <div className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950">{c.title}</div>
                <p className="text-sm text-zinc-500 mt-1">{c.text}</p>
              </div>
              <span className="text-base sm:text-lg font-semibold text-zinc-950">{c.year}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </PageShell>
  );
}
