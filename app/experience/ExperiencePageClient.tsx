"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trophy } from "lucide-react";
import { PageShell, PageHero, HeroStats, Section, Heading, Pill, LINE } from "@/components/editorial/kit";
import { Stagger, StaggerItem, Reveal, EASE_OUT } from "@/components/motion/reveal";
import { experience, credentials, stats } from "@/data/profile";

export default function ExperiencePageClient() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <PageShell>
      <PageHero
        eyebrow="Experience"
        title={"Where I've\nBuilt Things."}
        intro="Two product teams, one intensive training programme and a lot of self-taught late nights. Here's the short version."
      >
        <HeroStats items={stats} />
      </PageHero>

      <Section id="roles" label="Roles">
        <Heading title={"Career\nTimeline."} action={<Pill href="/career" variant="outline">Career Story</Pill>} />

        <Stagger className={`border-t ${LINE}`}>
          {experience.map((e, i) => {
            const isOpen = open === i;
            return (
              <StaggerItem key={e.company} className={`border-b ${LINE}`}>
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="group w-full grid grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-6 py-7 text-left cursor-pointer"
                >
                  <span className={`w-12 h-12 sm:w-14 sm:h-14 border ${LINE} bg-white flex items-center justify-center p-2.5 shrink-0`}>
                    {e.logo ? (
                      <Image src={e.logo} alt={e.company} width={48} height={48} className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-sm font-semibold text-zinc-400">{e.company[0]}</span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base sm:text-lg font-semibold tracking-tight text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">
                      {e.role}
                    </span>
                    <span className="block text-sm text-zinc-500 mt-0.5 truncate">
                      {e.company} · {e.location}
                    </span>
                  </span>
                  <span className="flex items-center gap-4 sm:gap-6">
                    <span className="hidden sm:block text-sm sm:text-base font-semibold text-zinc-950 whitespace-nowrap">{e.period}</span>
                    <Plus className={`w-5 h-5 text-zinc-400 transition-transform duration-500 ${isOpen ? "rotate-45 text-zinc-950" : ""}`} />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                      className="overflow-hidden"
                    >
                      <div className="pb-8 sm:pl-[5rem] grid md:grid-cols-[minmax(0,1fr)_200px] gap-8">
                        <div>
                          <div className="sm:hidden text-sm font-semibold text-zinc-950 mb-4">{e.period}</div>
                          <ul className="space-y-3">
                            {e.highlights.map((h) => (
                              <li key={h} className="flex gap-3 text-sm sm:text-[15px] text-zinc-600 leading-relaxed">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#EB4A2B] mt-2 shrink-0" />
                                {h}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex flex-wrap content-start gap-1.5">
                          {e.skills.map((s) => (
                            <span key={s} className={`px-3 py-1 border ${LINE} rounded-full text-xs font-medium text-zinc-600`}>
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Section>

      <Section id="education" label="Credentials">
        <Heading title={"Education &\nRecognition."} />
        <Stagger className={`border-t ${LINE}`}>
          {credentials.map((c) => (
            <StaggerItem
              key={c.title}
              className={`grid grid-cols-[1fr_auto] md:grid-cols-[1.1fr_1.4fr_auto] items-start gap-x-8 gap-y-1.5 py-7 border-b ${LINE}`}
            >
              <div className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950">{c.title}</div>
              <p className="col-span-2 md:col-span-1 row-start-2 md:row-start-auto text-sm text-zinc-500 leading-relaxed md:pt-1">{c.text}</p>
              <div className="flex items-center gap-3 justify-end">
                {c.highlight && (
                  <span className="w-8 h-8 rounded-full bg-[#EB4A2B]/10 text-[#EB4A2B] flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </span>
                )}
                <span className="text-base sm:text-lg font-semibold text-zinc-950">{c.year}</span>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-12">
          <Pill href="/projects">See What I Shipped</Pill>
        </Reveal>
      </Section>
    </PageShell>
  );
}
