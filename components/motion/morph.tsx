"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Track an element's rendered size. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Width a panel may open to: `max` px, but never wider than the viewport minus `gutter`. */
export function usePanelWidth(max: number, gutter = 24) {
  const [w, setW] = useState(max);
  useEffect(() => {
    const update = () => setW(Math.min(max, window.innerWidth - gutter));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [max, gutter]);
  return w;
}

export const MORPH_SPRING = { type: "spring", stiffness: 340, damping: 34, mass: 0.9 } as const;

/**
 * A pill that morphs into a panel. Width and height are animated as real pixel values
 * (no scale transforms), so nothing inside is ever stretched or re-measured mid-flight.
 *
 * - `left` / `right`: the header row. Closed, the pill hugs them; open, they spread to the edges.
 * - `children`: the panel body. It's always mounted at the open width (so its height is known
 *   up front) and simply clipped while closed.
 */
export function Morph({
  open,
  left,
  right,
  children,
  openWidth,
  headerHeight = 48,
  headerClassName = "pl-5 pr-1.5 gap-6",
  className = "",
  radius = 25,
  ariaLabel,
  as = "div",
}: {
  open: boolean;
  left: ReactNode;
  right: ReactNode;
  children: ReactNode;
  openWidth: number;
  headerHeight?: number;
  headerClassName?: string;
  className?: string;
  radius?: number;
  ariaLabel?: string;
  as?: "div" | "nav";
}) {
  const [leftRef, leftSize] = useSize<HTMLDivElement>();
  const [rightRef, rightSize] = useSize<HTMLDivElement>();
  const [bodyRef, bodySize] = useSize<HTMLDivElement>();
  const headerRef = useRef<HTMLDivElement>(null);
  const [chrome, setChrome] = useState(0);

  // Padding + gap + border of the header, so the closed pill is exactly content-sized
  useIsoLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    setChrome(parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.columnGap || "0") + 2);
  }, [headerClassName]);

  // Keep keyboard focus out of the clipped body while closed
  useEffect(() => {
    if (bodyRef.current) (bodyRef.current as HTMLElement & { inert: boolean }).inert = !open;
  }, [open, bodyRef]);

  const closedWidth = leftSize.w + rightSize.w + chrome;
  const measured = closedWidth > chrome;
  const M = as === "nav" ? motion.nav : motion.div;

  return (
    <M
      aria-label={ariaLabel}
      initial={false}
      animate={
        measured
          ? { width: open ? openWidth : closedWidth, height: open ? headerHeight + bodySize.h : headerHeight }
          : undefined
      }
      transition={MORPH_SPRING}
      style={{ borderRadius: radius, height: headerHeight, contain: "layout paint" }}
      className={`relative overflow-hidden ${measured ? "" : "w-max"} ${className}`}
    >
      <div ref={headerRef} style={{ height: headerHeight }} className={`flex items-center justify-between ${headerClassName}`}>
        <div ref={leftRef} className="shrink-0">
          {left}
        </div>
        <div ref={rightRef} className="shrink-0">
          {right}
        </div>
      </div>
      <div
        ref={bodyRef}
        style={{ width: openWidth, top: headerHeight }}
        className={`absolute left-0 transition-opacity duration-200 ${open ? "opacity-100 delay-100" : "opacity-0 pointer-events-none"}`}
        aria-hidden={!open}
      >
        {children}
      </div>
    </M>
  );
}

/** Two words stacked in one grid cell, swapping with a vertical slide (no layout animation). */
export function SwapLabel({ on, a, b }: { on: boolean; a: string; b: string }) {
  return (
    <span className="grid overflow-hidden h-5 leading-5" aria-hidden>
      <motion.span className="[grid-area:1/1]" initial={false} animate={{ y: on ? "-100%" : "0%", opacity: on ? 0 : 1 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        {a}
      </motion.span>
      <motion.span className="[grid-area:1/1]" initial={false} animate={{ y: on ? "0%" : "100%", opacity: on ? 1 : 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        {b}
      </motion.span>
    </span>
  );
}

/** Two-line icon that rotates into an ✕. */
export function BurgerIcon({ open, dark = true }: { open: boolean; dark?: boolean }) {
  const line = `absolute w-3 h-[1.5px] rounded-full ${dark ? "bg-white" : "bg-zinc-950"}`;
  return (
    <span className={`relative w-7 h-7 rounded-full ${dark ? "bg-zinc-950" : "bg-white"} flex items-center justify-center`}>
      <motion.span initial={false} animate={open ? { rotate: 45, y: 0 } : { rotate: 0, y: -2.5 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={line} />
      <motion.span initial={false} animate={open ? { rotate: -45, y: 0 } : { rotate: 0, y: 2.5 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={line} />
    </span>
  );
}
