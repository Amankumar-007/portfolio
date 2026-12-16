"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import Lenis from "lenis";

type ScrollTarget = number | string | HTMLElement;
interface SmoothScrollApi {
  lenis: Lenis | null;
  scrollTo: (target: ScrollTarget, opts?: { immediate?: boolean; offset?: number }) => void;
  stop: () => void;
  start: () => void;
  /** Re-measure the page (call after the DOM height changes, e.g. a route change). */
  resize: () => void;
}

const fallback: SmoothScrollApi = {
  lenis: null,
  scrollTo: (target, opts) => {
    if (typeof target === "number") return window.scrollTo({ top: target, behavior: opts?.immediate ? "auto" : "smooth" });
    const el = typeof target === "string" ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: opts?.immediate ? "auto" : "smooth" });
  },
  stop: () => {},
  start: () => {},
  resize: () => {},
};

const SmoothScrollContext = createContext<SmoothScrollApi>(fallback);
export const useSmoothScroll = () => useContext(SmoothScrollContext);

/**
 * One Lenis instance for the whole app. Lenis drives the native window scroll,
 * so framer-motion's useScroll / whileInView keep working unchanged.
 * Disabled for users who prefer reduced motion.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const instance = new Lenis({
      autoRaf: true,
      lerp: 0.1,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      // Let elements opt out (chat panel, menus) with data-lenis-prevent
      prevent: (node) => node.closest?.("[data-lenis-prevent]") != null,
    });
    setLenis(instance);
    return () => {
      instance.destroy();
      setLenis(null);
    };
  }, []);

  const api = useMemo<SmoothScrollApi>(
    () =>
      lenis
    ? {
        lenis,
        scrollTo: (target, opts) =>
          lenis.scrollTo(target, {
            offset: opts?.offset ?? 0,
            immediate: opts?.immediate,
            force: true,
            duration: opts?.immediate ? undefined : 1.25,
            easing: (t) => 1 - Math.pow(1 - t, 4),
          }),
        stop: () => lenis.stop(),
        start: () => lenis.start(),
        resize: () => lenis.resize(),
      }
    : fallback,
    [lenis]
  );

  return <SmoothScrollContext.Provider value={api}>{children}</SmoothScrollContext.Provider>;
}
