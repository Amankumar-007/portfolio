"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useInView, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { Reveal, RevealText, ImageReveal, Stagger, StaggerItem, EASE_OUT } from "@/components/motion/reveal";
import { WarmBackdrop } from "@/components/sections/photo-hero";
import { person, socials } from "@/data/profile";
import type { Project } from "@/data/projects";

export const LINE = "border-zinc-200/80";
export const ACCENT = "#EB4A2B";

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function Section({
  id,
  label,
  children,
  bodyClassName = "",
}: {
  id?: string;
  label: string;
  children: React.ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-16 border-b ${LINE}`}>
      <div className={`max-w-[1200px] mx-auto lg:border-x ${LINE} grid lg:grid-cols-[220px_minmax(0,1fr)]`}>
        <div className={`px-6 sm:px-10 lg:px-8 pt-16 sm:pt-20 lg:py-28 lg:border-r ${LINE}`}>
          <Reveal y={10} className="lg:sticky lg:top-28 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-900">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EB4A2B]" />
            {label}
          </Reveal>
        </div>
        <div className={`px-6 sm:px-10 lg:px-14 pt-8 pb-16 sm:pb-20 lg:py-28 min-w-0 ${bodyClassName}`}>{children}</div>
      </div>
    </section>
  );
}

/** Section heading. Use "\n" in `title` for the line break. */
export function Heading({ title, action, as = "h2" }: { title: string; action?: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12 sm:mb-16">
      <RevealText
        as={as}
        text={title}
        className="text-[2.1rem] sm:text-5xl font-medium tracking-[-0.035em] leading-[1.08] text-zinc-950 max-w-xl"
      />
      {action && (
        <Reveal delay={0.2} y={12} className="shrink-0">
          {action}
        </Reveal>
      )}
    </div>
  );
}

export function Pill({
  href,
  children,
  variant = "solid",
  external,
  onClick,
}: {
  href?: string;
  children: React.ReactNode;
  variant?: "solid" | "outline" | "light";
  external?: boolean;
  onClick?: () => void;
}) {
  const styles = {
    solid: "bg-[#EB4A2B] text-white hover:bg-[#d63d1f]",
    outline: "bg-white text-zinc-900 border border-zinc-200 hover:border-zinc-900",
    light: "bg-white text-zinc-950 hover:bg-zinc-100",
  }[variant];
  const dotStyle = {
    solid: "bg-white text-[#EB4A2B]",
    outline: "bg-zinc-950 text-white",
    light: "bg-zinc-950 text-white",
  }[variant];
  const cls = `group inline-flex items-center gap-2.5 pl-1.5 pr-5 py-1.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${styles}`;
  const inner = (
    <>
      <span className={`w-7 h-7 rounded-full flex items-center justify-center overflow-hidden ${dotStyle}`}>
        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
      </span>
      {children}
    </>
  );
  if (!href)
    return (
      <button type={onClick ? "button" : "submit"} onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return external ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** Minimal line-art marks used for services and capability grids. */
export function LineArt({ variant }: { variant: "hex" | "arcs" | "cone" | "squares" }) {
  const n = [0, 1, 2, 3, 4, 5, 6];
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(" ");

  return (
    <motion.svg
      viewBox="0 0 64 64"
      className="w-14 h-14 text-zinc-950"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
    >
      {n.map((i) => {
        const draw = {
          hidden: { pathLength: 0, opacity: 0 },
          show: { pathLength: 1, opacity: 1, transition: { duration: 1.2, delay: i * 0.07, ease: EASE_OUT } },
        };
        if (variant === "hex") return <motion.polygon key={i} variants={draw} points={hex(32 + i * 1.6, 32 - i * 1.6, 28 - i * 3.6)} />;
        if (variant === "arcs")
          return <motion.path key={i} variants={draw} d={`M${6 + i * 3} 58 V${30 - i * 2} A${24 - i} ${24 - i} 0 0 1 ${54 - i} ${30 - i * 2} V58`} />;
        if (variant === "cone") return <motion.circle key={i} variants={draw} cx={30 + i * 3.6} cy={32} r={26 - i * 3.4} />;
        return (
          <motion.rect
            key={i}
            variants={draw}
            x={8 + i * 3}
            y={8 + i * 3}
            width={48 - i * 6}
            height={48 - i * 6}
            rx={10 - i}
            transform={`rotate(${i * 9} 32 32)`}
          />
        );
      })}
    </motion.svg>
  );
}

/* ------------------------------------------------------------------ */
/* Inner page hero                                                     */
/* ------------------------------------------------------------------ */

export function PageHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const ringY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-[#9E2410] text-white">
      <WarmBackdrop />
      {/* Decorative concentric rings, drifting slower than the copy */}
      <motion.svg
        style={{ y: ringY }}
        viewBox="0 0 400 400"
        className="absolute -right-24 -top-16 w-[520px] sm:w-[680px] -z-10 text-white/[0.09]"
        fill="none"
        stroke="currentColor"
        aria-hidden
      >
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={220 + i * 6} cy={180} r={190 - i * 20} />
        ))}
      </motion.svg>
      <div className="absolute inset-x-0 bottom-0 h-2/3 -z-10 bg-gradient-to-t from-black/[0.45] to-transparent" />

      <motion.div
        style={{ y }}
        className="relative max-w-[1200px] mx-auto px-6 sm:px-10 lg:px-14 pt-36 sm:pt-44 pb-14 sm:pb-20 min-h-[72svh] sm:min-h-[560px] flex flex-col justify-end will-change-transform"
      >
        <motion.nav
          aria-label="Breadcrumb"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: EASE_OUT }}
          className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
        >
          <Link href="/" className="hover:text-white transition-colors">
            Aman Kumar
          </Link>
          <span className="w-1 h-1 rounded-full bg-white/50" />
          <span className="text-white">{eyebrow}</span>
        </motion.nav>

        <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8 lg:gap-14 items-end">
          <RevealText
            as="h1"
            immediate
            delay={0.15}
            text={title}
            className="font-semibold tracking-[-0.045em] leading-[0.98] text-[clamp(2.75rem,6.4vw,6rem)]"
          />
          {intro && (
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.55, ease: EASE_OUT }}
              className="text-white/[0.85] text-base sm:text-lg font-medium leading-snug tracking-tight lg:pb-3"
            >
              {intro}
            </motion.p>
          )}
        </div>

        {children && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.7, ease: EASE_OUT }}
            className="mt-10 sm:mt-14"
          >
            {children}
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}

/** Row of stat figures for the dark hero. */
export function HeroStats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <div className="grid grid-cols-3 border-t border-white/20 max-w-2xl">
      {items.map((s, i) => (
        <div key={s.label} className={`pt-5 ${i > 0 ? "pl-4 sm:pl-8 border-l border-white/20" : ""}`}>
          <div className="text-2xl sm:text-4xl font-medium tracking-[-0.04em]">{s.value}</div>
          <div className="text-[11px] sm:text-xs text-white/[0.65] mt-1.5">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Project showcase                                                    */
/* ------------------------------------------------------------------ */

const PAGE_LABELS: Record<string, string> = {
  home: "Home",
  features: "Features",
  how: "How it works",
  explore: "Explore",
  tools: "AI Tools",
  prompt: "Prompt Generator",
  n8n: "n8n Templates",
  interactive: "Plot Map",
  mlm: "Network Plan",
  projects: "Developments",
  services: "Services",
  cases: "Case Studies",
  about: "About",
};
const pageKey = (url: string) => url.match(/-([a-z0-9]+)\.webp$/)?.[1] ?? "";
export const pageLabel = (url: string, fallback = "Screen") => PAGE_LABELS[pageKey(url)] ?? fallback;

/**
 * Browser frame that cycles through a project's pages (auto-advances while visible),
 * with a phone mockup drifting on its own parallax layer.
 */
export function ProjectShowcase({ project, href, priority }: { project: Project; href?: string; priority?: boolean }) {
  const desktop = project.screenshots.filter((s) => !s.url.includes("mobile"));
  const mobile = project.screenshots.find((s) => s.url.includes("mobile"));
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px -20% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const phoneY = useTransform(scrollYProgress, [0, 1], [45, -45]);

  useEffect(() => {
    if (!inView || paused || desktop.length < 2) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % desktop.length), 3800);
    return () => window.clearInterval(t);
  }, [inView, paused, desktop.length]);

  const shot = desktop[active] ?? desktop[0];
  const frame = (
    <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
      <AnimatePresence initial={false}>
        {/* Opacity-only crossfade: composited, no repaint of the large image */}
        <motion.div
          key={shot.url}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="absolute inset-0"
        >
          <Image
            src={shot.url}
            alt={shot.alt ?? `${project.title} screenshot`}
            fill
            priority={priority && active === 0}
            sizes="(max-width: 1024px) 100vw, 860px"
            className="object-cover object-top transition-transform duration-700 ease-out group-hover/frame:scale-[1.02]"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <ImageReveal className="relative">
        <div className="group/frame relative overflow-hidden rounded-xl sm:rounded-2xl ring-1 ring-inset ring-zinc-200/80 shadow-[0_30px_60px_-34px_rgba(0,0,0,0.35)]">
          {href ? (
            <Link href={href} aria-label={`Open ${project.title} case study`} className="block">
              {frame}
            </Link>
          ) : (
            frame
          )}
        </div>
      </ImageReveal>

      {mobile && (
        <motion.div
          style={{ y: phoneY }}
          className="hidden sm:block absolute -right-3 lg:-right-8 bottom-[9%] w-[19%] max-w-[170px] will-change-transform pointer-events-none"
        >
          <div className="relative aspect-[640/1300] rounded-[22px] bg-zinc-950 p-[5px] shadow-[0_30px_50px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
            <div className="relative w-full h-full rounded-[17px] overflow-hidden bg-zinc-900">
              <Image src={mobile.url} alt={mobile.alt ?? `${project.title} on mobile`} fill sizes="170px" className="object-cover object-top" />
            </div>
          </div>
        </motion.div>
      )}

      {desktop.length > 1 && (
        <div className="relative mt-5 sm:mt-6 flex flex-wrap gap-x-5 gap-y-2 pr-[22%]" role="tablist" aria-label={`${project.title} pages`}>
          {desktop.map((s, i) => (
            <button
              key={s.url}
              role="tab"
              aria-selected={i === active}
              onClick={() => {
                setActive(i);
                setPaused(true);
              }}
              className={`relative pb-1.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                i === active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-700"
              }`}
            >
              {pageLabel(s.url, `Screen ${i + 1}`)}
              <span className="absolute left-0 bottom-0 h-px w-full bg-zinc-200" />
              {i === active && (
                <motion.span
                  key={`${active}-${paused}`}
                  className="absolute left-0 bottom-0 h-px w-full bg-zinc-950 origin-left"
                  initial={{ scaleX: paused ? 1 : 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: paused ? 0 : 3.8, ease: "linear" }}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Showcase + title row, used on the homepage and the projects index. */
export function FeaturedProject({ project, index, priority }: { project: Project; index?: number; priority?: boolean }) {
  return (
    <article className="group">
      <ProjectShowcase project={project} href={`/projects/${project.id}`} priority={priority} />
      <Reveal className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 mt-7">
        <div className="max-w-lg">
          <div className="flex items-baseline gap-3">
            {index !== undefined && <span className="text-xs font-mono text-zinc-400">0{index + 1}</span>}
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950">{project.title}.</h3>
          </div>
          {project.highlight && (
            <span className="inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-full bg-[#EB4A2B]/10 text-[11px] font-semibold text-[#EB4A2B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EB4A2B]" />
              {project.highlight}
            </span>
          )}
          <p className="text-sm text-zinc-500 leading-relaxed mt-2 line-clamp-3">{project.description}</p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-zinc-950 transition-colors"
            >
              Live <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          <Pill href={`/projects/${project.id}`} variant="outline">
            View Work
          </Pill>
        </div>
      </Reveal>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Footer / contact                                                    */
/* ------------------------------------------------------------------ */

export function SiteFooter() {
  const links = [
    { label: person.email, href: `mailto:${person.email}` },
    ...socials,
  ];
  return (
    <footer id="contact" className="scroll-mt-16 bg-white">
      <div className={`max-w-[1200px] mx-auto lg:border-x ${LINE}`}>
        <div className="px-6 sm:px-10 lg:px-14 py-20 sm:py-28 grid lg:grid-cols-[1fr_auto_1.3fr] gap-12 lg:gap-16 items-center">
          <Reveal className="flex flex-col gap-4 order-3 lg:order-1">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target={l.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className="group w-fit inline-flex items-center gap-2 text-lg font-medium tracking-tight text-zinc-950 hover:text-[#EB4A2B] transition-colors"
              >
                {l.label}
                <ArrowUpRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
              </a>
            ))}
          </Reveal>

          <ImageReveal className="group/portrait relative w-48 sm:w-56 lg:w-60 aspect-[1096/1436] overflow-hidden rounded-2xl bg-[#C81E0A] shadow-[0_30px_60px_-30px_rgba(200,30,10,0.55)] order-1 lg:order-2">
            <Image
              src="/footer-portrait.webp"
              alt="Aman Kumar in profile against a crimson backdrop"
              fill
              sizes="(max-width: 640px) 192px, 240px"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover/portrait:scale-[1.04]"
            />
          </ImageReveal>

          <div className="order-2 lg:order-3">
            <RevealText
              as="h2"
              text={"Let's Build\nTogether."}
              className="text-[2.6rem] sm:text-6xl font-medium tracking-[-0.045em] leading-[1.02] text-zinc-950"
            />
            <Reveal delay={0.25} className="mt-8 flex flex-wrap gap-3">
              <Pill href={`mailto:${person.email}`} external>
                Contact Me
              </Pill>
              <Pill href="/contact" variant="outline">
                Start a Project
              </Pill>
            </Reveal>
          </div>
        </div>

        <div className={`border-t ${LINE} px-6 sm:px-10 lg:px-14 py-8 flex flex-col sm:flex-row items-center justify-between gap-5`}>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm font-medium text-zinc-900">
            {[
              ["Home", "/"],
              ["Projects", "/projects"],
              ["Services", "/services"],
              ["Experience", "/experience"],
              ["Skills", "/skills"],
              ["Blog", "/thoughts"],
              ["Contact", "/contact"],
            ].map(([label, href]) => (
              <Link key={href} href={href} className="hover:text-[#EB4A2B] transition-colors">
                {label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-zinc-400">© {new Date().getFullYear()} Aman Kumar. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

/** Standard page shell: white canvas, selection colour, footer. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white text-zinc-900 antialiased selection:bg-[#EB4A2B] selection:text-white">
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ accordion                                                       */
/* ------------------------------------------------------------------ */

export function FaqList({
  items,
  open,
  onToggle,
}: {
  items: { q: string; a: string }[];
  open: number | null;
  onToggle: (i: number | null) => void;
}) {
  return (
    <Stagger className={`border-t ${LINE}`}>
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <StaggerItem key={f.q} className={`border-b ${LINE}`}>
            <h3>
              <button
                onClick={() => onToggle(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-6 py-6 text-left cursor-pointer group"
              >
                <span className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950 group-hover:text-[#EB4A2B] transition-colors">
                  {f.q}
                </span>
                <Plus className={`w-5 h-5 shrink-0 text-zinc-400 transition-transform duration-500 ${isOpen ? "rotate-45 text-zinc-950" : ""}`} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="pb-6 pr-10 text-sm text-zinc-500 leading-relaxed max-w-2xl">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}
