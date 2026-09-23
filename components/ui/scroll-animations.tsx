"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

/* ─────────────────────────────────────────────────
   AnimatedNumber
   Counts up from 0 → target when element enters viewport.
   Initializes with target value to guarantee mobile/SSR
   never displays stuck '0' experience or stats.
───────────────────────────────────────────────── */
interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
  duration = 1.2,
  className = "",
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Trigger earlier with positive bottom margin so mobile devices start animating smoothly
  const inView = useInView(ref, { once: true, margin: "0px 0px 80px 0px" });
  // Start with target value so SSR and slow mobile connections never render '0'
  const [count, setCount] = useState(value);
  // Ref (not state) so flipping it doesn't re-run the effect and cancel the animation
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (hasAnimated.current) return;

    if (inView) {
      hasAnimated.current = true;
      setCount(0);

      let startTime: number | null = null;
      let animationFrameId: number;
      const animDuration = Math.max(duration * 1000, 400);

      const step = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / animDuration, 1);
        // Snappy easeOutCubic: 1 - (1 - progress)^3
        const ease = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(ease * value);
        setCount(current);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else {
          setCount(value);
        }
      };

      animationFrameId = requestAnimationFrame(step);

      return () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    }

    // Safety fallback: if inView doesn't trigger within 700ms on mobile,
    // guarantee the value is firmly set to the real value
    const timer = setTimeout(() => {
      setCount(value);
    }, 700);

    return () => clearTimeout(timer);
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {count}
      {suffix}
    </span>
  );
}

/* ─────────────────────────────────────────────────
   FadeInView
   Fades + slides element in when it enters viewport
───────────────────────────────────────────────── */
interface FadeInViewProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "none";
  once?: boolean;
}

export function FadeInView({
  children,
  className = "",
  delay = 0,
  direction = "up",
  once = true,
}: FadeInViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, margin: "0px 0px -20px 0px" });

  const initial = {
    opacity: 0,
    y: direction === "up" ? 32 : 0,
    x: direction === "left" ? -32 : direction === "right" ? 32 : 0,
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={initial}
      animate={inView ? { opacity: 1, y: 0, x: 0 } : initial}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────
   StaggerContainer
   Wraps children with staggered FadeIn
───────────────────────────────────────────────── */
interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  className = "",
  staggerDelay = 0.1,
}: StaggerContainerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -20px 0px" });

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: staggerDelay } },
      }}
    >
      {children}
    </motion.div>
  );
}

export const staggerChild = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};
