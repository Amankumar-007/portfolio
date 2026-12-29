"use client";

import { Fragment, useEffect, useRef, type ElementType, type CSSProperties, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
/*
 * Scroll reveals. One shared observer marks an element with `data-in` the first time it is seen and
 * the CSS in globals.css (.rv*) does the rest, so they run on the compositor and nothing re-renders.
 */
let observer: IntersectionObserver | null = null;
const getObserver = () =>
  (observer ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer!.unobserve(target);
        const gap = Number((target as HTMLElement).dataset.gap);
        if (gap) target.querySelectorAll<HTMLElement>(".rv-item").forEach((el, i) => (el.style.animationDelay = `${(i * gap).toFixed(2)}s`));
        target.setAttribute("data-in", "");
      }
    },
    // Fires just after the element enters. The huge top margin counts everything above the viewport as
    // seen, so jumping or flicking past a section never leaves it blank for the scroll back up.
    { rootMargin: "100000px 0px -10% 0px" }
  ));

/** Attach to an element whose .rv* styles should play once, when it first scrolls into view. */
export function useRevealRef<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = getObserver();
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return ref;
}

/* Fade + rise, once. */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 28,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "li" | "article" | "section" | "span";
}) {
  const ref = useRevealRef<HTMLElement>();
  const Tag = as as ElementType;
  return (
    <Tag ref={ref} className={`rv ${className}`} style={{ "--rise": `${y}px`, animationDelay: delay ? `${delay}s` : undefined }}>
      {children}
    </Tag>
  );
}

/* Children reveal one after another. Wrap each child in <StaggerItem>. */
export function Stagger({ children, className, gap = 0.08 }: { children: ReactNode; className?: string; gap?: number }) {
  const ref = useRevealRef<HTMLDivElement>();
  return (
    <div ref={ref} data-gap={gap} className={`rv-group ${className ?? ""}`}>
      {children}
    </div>
  );
}

export function StaggerItem({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div style={style} className={`rv-item ${className ?? ""}`}>{children}</div>;
}

/**
 * Headline reveal: each word slides up out of a mask. "\n" in `text` forces a line break.
 */
export function RevealText({
  text,
  as = "h2",
  className,
  delay = 0,
  immediate = false,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  /** Animate on load instead of on scroll (for above-the-fold headings). Doesn't wait for JavaScript. */
  immediate?: boolean;
}) {
  const Tag = as;
  const ref = useRevealRef<HTMLSpanElement>();
  const lines = text.split("\n");
  let index = 0;

  return (
    <Tag className={className} aria-label={text.replace(/\n/g, " ")}>
      <span ref={ref} className={immediate ? "block" : "rv-text block"} aria-hidden>
        {lines.map((line, li) => (
          <span key={li} className="block">
            {line.split(" ").map((word, wi, words) => {
              const i = index++;
              // The space sits outside the mask, so text extraction (crawlers, copy) sees separate words
              return (
                <Fragment key={wi}>
                  <span className="inline-block overflow-hidden align-bottom pt-[0.12em] -mt-[0.12em] pb-[0.26em] -mb-[0.26em]">
                    <span
                      className={`inline-block ${immediate ? "hero-word" : "rv-word"}`}
                      style={{ animationDelay: `${(delay + i * 0.05).toFixed(2)}s` }}
                    >
                      {word}
                    </span>
                  </span>
                  {wi < words.length - 1 || li < lines.length - 1 ? " " : null}
                </Fragment>
              );
            })}
          </span>
        ))}
      </span>
    </Tag>
  );
}

/**
 * Statement text that brightens word by word as you scroll through it.
 * Progress only moves forward, so scrolling back up never fades it again.
 */
export function ScrollWords({ text, className, muted }: { text: string; className?: string; muted?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.55"] });
  const max = useMotionValue(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => v > max.get() && max.set(v));

  const words = text.split(" ");
  const mutedWords = muted ? muted.split(" ") : [];
  const total = words.length + mutedWords.length;

  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word key={i} progress={max} range={[i / total, (i + 1) / total]}>
          {w}
        </Word>
      ))}
      {mutedWords.map((w, i) => (
        <Word key={`m${i}`} progress={max} range={[(words.length + i) / total, (words.length + i + 1) / total]} muted>
          {w}
        </Word>
      ))}
    </p>
  );
}

function Word({
  children,
  progress,
  range,
  muted,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  muted?: boolean;
}) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  return (
    <>
      <motion.span style={{ opacity }} className={muted ? "text-zinc-400" : undefined}>
        {children}
      </motion.span>{" "}
    </>
  );
}

/* Scroll-linked vertical drift for images and decorative layers. */
export function Parallax({
  children,
  className,
  amount = 60,
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-amount, amount]);
  return (
    <div ref={ref} className={`relative overflow-hidden ${className ?? ""}`}>
      {/* Oversized by `amount` on each side so the drift never exposes an edge */}
      <motion.div style={{ y, top: -amount, bottom: -amount }} className="absolute inset-x-0 will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/* Image frame that wipes open from the bottom when it scrolls in. */
export function ImageReveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRevealRef<HTMLDivElement>();
  return (
    <div ref={ref} className={`rv rv-wipe ${className}`} style={{ animationDelay: delay ? `${delay}s` : undefined }}>
      {children}
    </div>
  );
}

/* Thin progress bar along the top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 inset-x-0 h-[2px] bg-[#EB4A2B] origin-left z-[60] pointer-events-none"
      aria-hidden
    />
  );
}
