"use client";

import { PageShell, PageHero, Section, Heading, Pill, LINE } from "@/components/editorial/kit";
import { Reveal, ScrollWords, Stagger, StaggerItem } from "@/components/motion/reveal";
import { journey } from "@/data/profile";

const lanes = [
  {
    name: "Now",
    items: [
      "Shipping full-stack features at Startup Coaching",
      "Growing SnippetsX beyond 10K monthly users",
      "MCA at AKTU (graduating 2027)",
    ],
  },
  {
    name: "Next",
    items: ["Production AI agents with tool calling and evals", "Deeper Kubernetes and infrastructure work", "More open-source tooling around SnippetsX"],
  },
  {
    name: "Exploring",
    items: ["Rust for performance-critical services", "Distributed systems and real-time sync at scale", "Developer tooling as a product"],
  },
];

export default function RoadmapPageClient() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Roadmap"
        title={"What I'm\nWorking Toward."}
        intro="Where I am, what I'm learning next and what I'm curious about. Updated as it changes."
      />

      <Section id="intro" label="Mindset">
        <ScrollWords
          className="text-[1.6rem] sm:text-[2.2rem] font-medium tracking-[-0.03em] leading-[1.25] text-zinc-950 max-w-3xl"
          text="I don't just follow tutorials. I build, fail, debug and improve."
          muted="Every item below is something I'm actually spending time on."
        />
      </Section>

      <Section id="lanes" label="Plan">
        <Heading title={"Now, Next &\nExploring."} />
        <Stagger className="grid md:grid-cols-3 gap-px bg-zinc-200/80 border border-zinc-200/80" gap={0.12}>
          {lanes.map((l, i) => (
            <StaggerItem key={l.name} className="bg-white p-7 sm:p-8">
              <div className="flex items-center gap-2.5">
                <span className={`w-2 h-2 rounded-full ${i === 0 ? "bg-[#EB4A2B]" : i === 1 ? "bg-zinc-950" : "bg-zinc-300"}`} />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-900">{l.name}</span>
              </div>
              <ul className="mt-8 space-y-5">
                {l.items.map((it) => (
                  <li key={it} className="text-base font-medium tracking-tight leading-snug text-zinc-950">
                    {it}
                  </li>
                ))}
              </ul>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="so-far" label="So Far">
        <Stagger className={`border-t ${LINE}`}>
          {journey.map((j) => (
            <StaggerItem key={j.year} className={`grid grid-cols-[72px_minmax(0,1fr)] gap-6 py-6 border-b ${LINE}`}>
              <span className="text-base font-semibold text-zinc-950">{j.year}</span>
              <span>
                <span className="block text-base font-semibold tracking-tight text-zinc-950">{j.title}</span>
                <span className="block text-sm text-zinc-500 mt-1">{j.text}</span>
              </span>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-10">
          <Pill href="/career" variant="outline">
            Full Career Story
          </Pill>
        </Reveal>
      </Section>
    </PageShell>
  );
}
