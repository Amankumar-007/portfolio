"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PageShell, PageHero, Section, LINE } from "@/components/editorial/kit";
import { Stagger, StaggerItem, ImageReveal } from "@/components/motion/reveal";
import { getAllProjects } from "@/data/projects";

const IDS = ["project-9", "project-5", "project-10", "project-11", "project-12"];

export default function CaseStudyClient() {
  const projects = IDS.map((id) => getAllProjects().find((p) => p.id === id)!).filter(Boolean);
  const [hover, setHover] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 28 });
  const sy = useSpring(y, { stiffness: 260, damping: 28 });

  return (
    <PageShell>
      <PageHero
        eyebrow="Case Studies"
        title={"How the Work\nGot Made."}
        intro="Deep dives into the problems, decisions and results behind my flagship products."
      />

      <Section id="studies" label="Studies">
        <div
          ref={listRef}
          className="relative"
          onMouseMove={(e) => {
            const r = listRef.current!.getBoundingClientRect();
            x.set(e.clientX - r.left);
            y.set(e.clientY - r.top);
          }}
          onMouseLeave={() => setHover(null)}
        >
          {/* Cursor-following preview (desktop pointer only) */}
          <motion.div
            style={{ x: sx, y: sy }}
            className="pointer-events-none absolute left-0 top-0 z-10 hidden lg:block w-[320px] -translate-x-1/2 -translate-y-1/2"
          >
            <AnimatePresence>
              {hover !== null && (
                <motion.div
                  key={hover}
                  initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative aspect-[16/10] -ml-[160px] -mt-[100px] overflow-hidden rounded-lg shadow-[0_25px_50px_-15px_rgba(0,0,0,0.45)] bg-zinc-100"
                >
                  <Image src={projects[hover].screenshots[0].url} alt="" fill sizes="320px" className="object-cover object-top" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <Stagger className={`border-t ${LINE}`}>
            {projects.map((p, i) => (
              <StaggerItem key={p.id} className={`border-b ${LINE}`}>
                <Link
                  href={`/projects/${p.id}`}
                  onMouseEnter={() => setHover(i)}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 py-8 sm:py-10"
                >
                  <span>
                    <span className="flex items-center gap-3 text-xs text-zinc-400">
                      <span className="font-mono">0{i + 1}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-300" />
                      {p.category} · {p.year}
                    </span>
                    <span className="block text-3xl sm:text-5xl font-medium tracking-[-0.045em] leading-[1.05] text-zinc-950 mt-3 transition-transform duration-500 group-hover:translate-x-2">
                      {p.title.split(" — ")[0]}
                    </span>
                    {p.highlight && <span className="block text-sm text-zinc-500 mt-2">{p.highlight}</span>}
                  </span>
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-zinc-200 flex items-center justify-center group-hover:bg-[#EB4A2B] group-hover:border-[#EB4A2B] group-hover:text-white group-hover:rotate-45 transition-all duration-500">
                    <ArrowUpRight className="w-5 h-5" />
                  </span>
                </Link>
                {/* Touch screens get the preview inline instead */}
                <ImageReveal className="lg:hidden relative aspect-[16/10] overflow-hidden bg-zinc-100 mb-8 ring-1 ring-inset ring-zinc-200/80">
                  <Image src={p.screenshots[0].url} alt={p.screenshots[0].alt ?? p.title} fill sizes="100vw" className="object-cover object-top" />
                </ImageReveal>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </Section>
    </PageShell>
  );
}
