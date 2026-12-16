"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { usePageTransition } from "@/components/motion/page-transition";
import { useSmoothScroll } from "@/components/motion/smooth-scroll";
import { Morph, SwapLabel, BurgerIcon, usePanelWidth } from "@/components/motion/morph";
import { person, socials } from "@/data/profile";

interface NavItem {
  id: string;
  title: string;
  href: string;
  isSection: boolean;
}

const mainItems: NavItem[] = [
  { id: "hero", title: "Home", href: "/#hero", isSection: true },
  { id: "projects", title: "Projects", href: "/projects", isSection: false },
  { id: "services", title: "Services", href: "/services", isSection: false },
  { id: "experience", title: "Experience", href: "/experience", isSection: false },
  { id: "thoughts", title: "Thoughts", href: "/thoughts", isSection: false },
  { id: "contact", title: "Contact", href: "/contact", isSection: false },
];

const moreItems: NavItem[] = [
  { id: "about", title: "About", href: "/about", isSection: false },
  { id: "career", title: "Career", href: "/career", isSection: false },
  { id: "skills", title: "Skills", href: "/skills", isSection: false },
  { id: "education", title: "Education", href: "/#education", isSection: true },
  { id: "faq", title: "FAQ", href: "/#faq", isSection: true },
];

// Homepage sections, mapped to the label the closed pill shows while you're in them
const SECTION_LABELS: Record<string, string> = {
  hero: "Home",
  about: "About",
  projects: "Work",
  services: "Services",
  experience: "Experience",
  education: "Education",
  testimonials: "Testimonials",
  thoughts: "Journal",
  tools: "Stack",
  faq: "FAQ",
  contact: "Contact",
};

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ModernNavbar() {
  const pathname = usePathname();
  const { navigate } = usePageTransition();
  const { stop, start } = useSmoothScroll();
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const panelWidth = usePanelWidth(440, 24);

  // Scroll spy on the homepage: the section crossing the upper third of the viewport is "current"
  useEffect(() => {
    if (pathname !== "/") return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = window.innerHeight * 0.33;
        for (const id of Object.keys(SECTION_LABELS)) {
          const r = document.getElementById(id)?.getBoundingClientRect();
          if (r && r.top <= line && r.bottom > line) {
            setActiveSection(id);
            break;
          }
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  // Close on Escape and whenever the route changes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  // Freeze the page under the open menu
  useEffect(() => {
    if (open) stop();
    else start();
  }, [open, stop, start]);

  const go = useCallback(
    (item: NavItem) => {
      setOpen(false);
      start(); // release Lenis before scrolling, not after the effect runs
      // Let the panel start collapsing, then scroll / play the page transition
      window.setTimeout(() => navigate(item.isSection ? `/#${item.id}` : item.href), 160);
    },
    [navigate, start]
  );

  const isActive = (item: NavItem) =>
    item.isSection
      ? pathname === "/" && activeSection === item.id
      : item.id === "hero"
      ? false
      : pathname === item.href || pathname.startsWith(item.href + "/");
  const homeActive = pathname === "/" && activeSection === "hero";

  const label =
    pathname === "/"
      ? SECTION_LABELS[activeSection] ?? "Home"
      : [...mainItems, ...moreItems].find((i) => !i.isSection && (pathname === i.href || pathname.startsWith(i.href + "/")))?.title ??
        "Aman Kumar";

  return (
    <>
      {/* Dim the page. Plain opacity: a full-screen backdrop blur was the main source of jank */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-zinc-950/[0.45]"
          />
        )}
      </AnimatePresence>

      <header className="fixed top-3 sm:top-5 inset-x-0 z-50 flex justify-center px-3 pointer-events-none">
        <Morph
          as="nav"
          ariaLabel="Main"
          open={open}
          openWidth={panelWidth}
          className="pointer-events-auto bg-zinc-950 border border-white/10 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)]"
          left={
            <button onClick={() => go(mainItems[0])} className="flex items-center gap-2 text-sm font-semibold tracking-tight cursor-pointer">
              <span className="w-2 h-2 rounded-full bg-[#F05335]" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          }
          right={
            <button
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              className="flex items-center gap-3 h-9 pl-4 pr-1 rounded-full bg-white text-zinc-950 text-sm font-semibold cursor-pointer"
            >
              <SwapLabel on={open} a="Menu" b="Close" />
              <BurgerIcon open={open} />
            </button>
          }
        >
          <div className="px-3 pb-3">
            <motion.ul
              initial={false}
              animate={open ? "show" : "hidden"}
              variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } }, hidden: {} }}
              className="pt-3"
            >
              {mainItems.map((item, i) => {
                const active = item.id === "hero" ? homeActive : isActive(item);
                return (
                  <motion.li
                    key={item.id}
                    variants={{
                      hidden: { opacity: 0, y: 12, transition: { duration: 0.15 } },
                      show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
                    }}
                  >
                    <button
                      onClick={() => go(item)}
                      className="group w-full flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="text-[11px] font-mono text-zinc-500 w-5">0{i + 1}</span>
                        <span
                          className={`text-[1.65rem] font-medium tracking-[-0.03em] leading-none transition-colors ${
                            active ? "text-white" : "text-zinc-400 group-hover:text-white"
                          }`}
                        >
                          {item.title}
                        </span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#F05335] self-center" />}
                      </span>
                      <ArrowUpRight className="w-5 h-5 text-zinc-600 group-hover:text-white transition-colors" />
                    </button>
                  </motion.li>
                );
              })}
            </motion.ul>

            <motion.div
              initial={false}
              animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.4, delay: open ? 0.28 : 0, ease: EASE }}
              className="mt-3 pt-4 px-3 border-t border-white/10"
            >
              <div className="flex flex-wrap gap-1.5">
                {moreItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => go(item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      isActive(item) ? "bg-white text-zinc-950 border-white" : "border-white/10 text-zinc-400 hover:text-white hover:border-white/30"
                    }`}
                  >
                    {item.title}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 mt-5 mb-1">
                <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
                  {socials.map((s) => (
                    <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                      {s.label.replace(" / Twitter", "")}
                    </a>
                  ))}
                </div>
                <a
                  href={`mailto:${person.email}`}
                  className="group inline-flex items-center gap-2 pl-1 pr-3.5 py-1 rounded-full bg-[#F05335] text-white text-xs font-semibold hover:bg-[#e04423] transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-white text-[#F05335] flex items-center justify-center">
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                  Let&apos;s talk
                </a>
              </div>
            </motion.div>
          </div>
        </Morph>
      </header>
    </>
  );
}
