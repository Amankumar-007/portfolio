"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useSmoothScroll } from "./smooth-scroll";

type Phase = "idle" | "cover" | "reveal";
const TransitionContext = createContext<{ navigate: (href: string) => void }>({ navigate: () => {} });
export const usePageTransition = () => useContext(TransitionContext);

const LABELS: Record<string, string> = {
  "/": "Home",
  "/projects": "Projects",
  "/reels": "Reels",
  "/services": "Services",
  "/experience": "Experience",
  "/career": "Career",
  "/skills": "Skills",
  "/thoughts": "Thoughts",
  "/contact": "Contact",
  "/about": "About",
  "/case-study": "Case Study",
  "/roadmap": "Roadmap",
};
const labelFor = (path: string) =>
  LABELS[path] ?? LABELS["/" + path.split("/")[1]] ?? "Aman Kumar";

const ease = [0.76, 0, 0.24, 1] as const;
const COVER_MS = 650;

/**
 * Curtain transition: two layers sweep up over the page, the route changes underneath,
 * then they sweep off the top. Only transforms are animated, so it stays on the GPU.
 * Every same-origin <a> click is routed through here, including next/link.
 */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { scrollTo, resize } = useSmoothScroll();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const pending = useRef<string | null>(null);
  const hashTarget = useRef<string | null>(null);

  /** Scroll so the section's top edge sits exactly at the top of the viewport. */
  const scrollToHash = useCallback(
    (hash: string, immediate = false) => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!el) return false;
      resize();
      const top = el.getBoundingClientRect().top + window.scrollY;
      scrollTo(Math.round(top), { immediate });
      return true;
    },
    [scrollTo, resize]
  );

  const navigate = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.href = href;
        return;
      }
      // Same page: just glide to the anchor (or the top)
      if (url.pathname === window.location.pathname) {
        if (url.hash) {
          scrollToHash(url.hash);
          history.replaceState(null, "", url.hash);
        } else if (url.search === window.location.search) scrollTo(0);
        else router.push(url.pathname + url.search);
        return;
      }
      if (pending.current) return;
      pending.current = url.pathname;
      hashTarget.current = url.hash || null;
      router.prefetch(url.pathname + url.search);
      setLabel(labelFor(url.pathname));
      setPhase("cover");
      window.setTimeout(() => router.push(url.pathname + url.search + url.hash, { scroll: false }), COVER_MS);
    },
    [router, scrollTo, scrollToHash]
  );

  // Route committed under the curtain: measure the new page, jump into place, then reveal
  useEffect(() => {
    if (!pending.current) return;
    if (pathname !== pending.current) return;
    pending.current = null;
    const hash = hashTarget.current;
    hashTarget.current = null;
    let cancelled = false;
    const settle = () => {
      resize();
      if (!hash || !scrollToHash(hash, true)) scrollTo(0, { immediate: true });
    };
    settle();
    // Two frames for layout + images with reserved aspect ratios, then confirm and reveal
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (cancelled) return;
        settle();
        setPhase("reveal");
        // Late layout (fonts, lazy content) can still shift things: correct once more, invisibly
        window.setTimeout(() => !cancelled && hash && scrollToHash(hash, true), 350);
      })
    );
    return () => {
      cancelled = true;
    };
  }, [pathname, scrollTo, scrollToHash, resize]);

  // Safety net: never leave the curtain down
  useEffect(() => {
    if (phase !== "cover") return;
    const t = window.setTimeout(() => {
      pending.current = null;
      setPhase("reveal");
    }, 6000);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Arriving on a page with a #hash (e.g. a shared link)
  useEffect(() => {
    if (window.location.hash) setTimeout(() => scrollToHash(window.location.hash, true), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Intercept internal link clicks globally (runs before next/link, which then bails on defaultPrevented)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition != null) return;
      const raw = a.getAttribute("href") ?? "";
      if (/^(mailto:|tel:|javascript:)/i.test(raw)) return;
      const url = new URL(a.href);
      if (url.origin !== window.location.origin) return;
      if (/\.(pdf|png|jpe?g|webp|zip|xml|txt)$/i.test(url.pathname)) return;
      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}
      {phase !== "idle" && (
          <div key="curtain" className="fixed inset-0 z-[100] pointer-events-auto" aria-hidden>
            <motion.div
              className="absolute inset-0 bg-[#EB4A2B] will-change-transform"
              initial={{ y: "100%" }}
              animate={{ y: phase === "cover" ? "0%" : "-100%" }}
              transition={{ duration: phase === "cover" ? 0.55 : 0.7, ease, delay: phase === "cover" ? 0 : 0.1 }}
              onAnimationComplete={() => phase === "reveal" && setPhase("idle")}
            />
            <motion.div
              className="absolute inset-0 bg-zinc-950 will-change-transform flex items-center justify-center"
              initial={{ y: "100%" }}
              animate={{ y: phase === "cover" ? "0%" : "-100%" }}
              transition={{ duration: phase === "cover" ? 0.55 : 0.7, ease, delay: phase === "cover" ? 0.08 : 0 }}
            >
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={phase === "cover" ? { opacity: 1, y: 0 } : { opacity: 0, y: -24 }}
                transition={{ duration: 0.4, delay: phase === "cover" ? 0.25 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3 text-white text-4xl sm:text-6xl font-medium tracking-[-0.04em]"
              >
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#EB4A2B]" />
                {label}
              </motion.div>
            </motion.div>
          </div>
      )}
    </TransitionContext.Provider>
  );
}
