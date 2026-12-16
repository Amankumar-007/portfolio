"use client";

import { useRef, type ElementType, type ReactNode } from "react";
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
// Fire a little before the element is fully in view; once = stays revealed when scrolling back up
const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" } as const;

/* Fade + rise, once. */
export function Reveal({
  children,
  className,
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
  const M = motion[as] as typeof motion.div;
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.9, ease: EASE_OUT, delay }}
    >
      {children}
    </M>
  );
}

/* Children reveal one after another. Wrap each child in <StaggerItem>. */
export function Stagger({ children, className, gap = 0.08 }: { children: ReactNode; className?: string; gap?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      variants={{ show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 24 },
        show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT } },
      }}
    >
      {children}
    </motion.div>
  );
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
  /** Animate on mount instead of on scroll (for above-the-fold headings). */
  immediate?: boolean;
}) {
  const Tag = as;
  const lines = text.split("\n");
  let index = 0;
  const trigger = immediate ? { animate: "show" } : { whileInView: "show", viewport: VIEWPORT };

  return (
    <Tag className={className} aria-label={text.replace(/\n/g, " ")}>
      <motion.span className="block" initial="hidden" {...trigger} aria-hidden>
        {lines.map((line, li) => (
          <span key={li} className="block">
            {line.split(" ").map((word, wi) => {
              const i = index++;
              return (
                <span key={wi} className="inline-block overflow-hidden align-bottom pt-[0.12em] -mt-[0.12em] pb-[0.26em] -mb-[0.26em]">
                  <motion.span
                    className="inline-block will-change-transform"
                    variants={{
                      hidden: { y: "140%" },
                      show: { y: "0%", transition: { duration: 0.9, ease: EASE_OUT, delay: delay + i * 0.05 } },
                    }}
                  >
                    {word}
                    {wi < line.split(" ").length - 1 ? " " : ""}
                  </motion.span>
                </span>
              );
            })}
          </span>
        ))}
      </motion.span>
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
export function ImageReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ clipPath: "inset(18% 0% 0% 0%)", opacity: 0 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
      viewport={VIEWPORT}
      transition={{ duration: 1.1, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.div>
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
