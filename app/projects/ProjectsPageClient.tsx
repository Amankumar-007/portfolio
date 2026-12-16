"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PageShell, PageHero, HeroStats, Section, Heading, FeaturedProject } from "@/components/editorial/kit";
import { EASE_OUT } from "@/components/motion/reveal";
import { getAllProjects } from "@/data/projects";
import { stats } from "@/data/profile";

const FLAGSHIP = ["project-9", "project-5", "project-10", "project-11", "project-12"];

export default function ProjectsPageClient() {
  const all = getAllProjects();
  const featured = FLAGSHIP.map((id) => all.find((p) => p.id === id)!).filter(Boolean);
  const archive = all.filter((p) => !FLAGSHIP.includes(p.id));
  const categories = useMemo(() => ["All", ...Array.from(new Set(archive.map((p) => p.category)))], [archive]);
  const [filter, setFilter] = useState("All");
  const shown = archive.filter((p) => filter === "All" || p.category === filter);

  return (
    <PageShell>
      <PageHero
        eyebrow="Projects"
        title={"Selected Work,\nBuilt to Ship."}
        intro="Products I've designed, built and run in production, from a 10K-user code editor to a full real-estate CRM."
      >
        <HeroStats items={stats} />
      </PageHero>

      <Section id="featured" label="Featured">
        <Heading title={"Flagship\nProducts."} />
        <div className="space-y-24 sm:space-y-32">
          {featured.map((p, i) => (
            <FeaturedProject key={p.id} project={p} index={i} priority={i === 0} />
          ))}
        </div>
      </Section>

      <Section id="archive" label="Archive">
        <Heading title={"More Things\nI've Built."} />

        <LayoutGroup>
          <div className="flex flex-wrap gap-2 mb-10" role="tablist" aria-label="Filter projects">
            {categories.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={filter === c}
                onClick={() => setFilter(c)}
                className={`relative px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  filter === c ? "text-white" : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {filter === c && (
                  <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-zinc-950" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
                )}
                <span className="relative">{c}</span>
              </button>
            ))}
          </div>

          <motion.div layout className="grid sm:grid-cols-2 gap-x-6 gap-y-12">
            <AnimatePresence mode="popLayout">
              {shown.map((p, i) => (
                <motion.article
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.05, ease: EASE_OUT } }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.25 } }}
                >
                  <Link href={`/projects/${p.id}`} className="group block">
                    <div className={`relative aspect-[16/10] overflow-hidden bg-zinc-100 ring-1 ring-inset ring-zinc-200/80`}>
                      {p.screenshots[0] && (
                        <Image
                          src={p.screenshots[0].url}
                          alt={p.screenshots[0].alt ?? p.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 430px"
                          className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                      )}
                      <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white text-zinc-950 flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 mt-4">
                      <h3 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">
                        {p.title}
                      </h3>
                      <span className="text-sm text-zinc-400 shrink-0">{p.year}</span>
                    </div>
                    <p className="text-sm text-zinc-500 mt-1">{p.category}</p>
                  </Link>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </Section>
    </PageShell>
  );
}
