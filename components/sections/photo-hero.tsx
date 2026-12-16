"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, Flame } from "lucide-react";
import { ContactMorph } from "@/components/contact-morph";
import { RevealText, EASE_OUT } from "@/components/motion/reveal";

/** Warm photo-studio backdrop, shared with the inner page heroes. Pure gradients: no blur filters to repaint. */
export function WarmBackdrop() {
  return (
    <>
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(120%_90%_at_50%_0%,#F05335_0%,#E2401F_45%,#9E2410_100%)]" />
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(45%_45%_at_10%_95%,rgba(255,154,92,0.45),transparent_70%),radial-gradient(35%_40%_at_95%_15%,rgba(122,27,11,0.45),transparent_70%)]" />
    </>
  );
}

export default function PhotoHero({ onNavigate }: { onNavigate: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const portraitScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);

  return (
    <section
      ref={ref}
      id="hero"
      className="relative h-[100svh] min-h-[640px] max-h-[1100px] overflow-hidden isolate bg-[#9E2410]"
    >
      <WarmBackdrop />

      {/* Portrait. Centring lives on the wrapper; framer-motion owns the inner transforms */}
      <div className="absolute inset-x-0 bottom-0 h-[74%] sm:h-[80%] lg:h-[86%] flex justify-center -z-10 pointer-events-none">
        <motion.div style={{ y: portraitY, scale: portraitScale }} className="relative h-full aspect-[1260/1084] shrink-0 origin-bottom will-change-transform">
          <motion.div
            initial={{ opacity: 0, scale: 1.05, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.3, ease: EASE_OUT }}
            className="absolute inset-0 origin-bottom"
          >
            <Image
              src="/hero-portrait-bw.webp"
              alt="Aman Kumar, full stack engineer"
              fill
              priority
              sizes="(max-width: 640px) 160vw, 75vw"
              quality={90}
              className="object-contain object-bottom [filter:brightness(0.9)_contrast(1.1)]"
            />
          </motion.div>
        </motion.div>
      </div>

      {/* Warm tint + bottom fade for legibility */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_30%,transparent_0%,rgba(158,36,16,0.35)_100%)] mix-blend-multiply" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] -z-10 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

      <div className="relative h-full max-w-[1440px] mx-auto px-5 sm:px-12 lg:px-24 xl:px-32 flex flex-col">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE_OUT }}
          className="relative z-30 hidden md:flex items-center justify-between pt-5 h-[68px]"
        >
          <button
            onClick={() => onNavigate("hero")}
            className="flex items-center gap-2 text-white font-semibold text-[15px] tracking-tight cursor-pointer"
          >
            <span className="w-7 h-7 rounded-lg bg-white text-[#F05335] flex items-center justify-center">
              <Flame className="w-4 h-4 fill-current" />
            </span>
            Aman Kumar.
          </button>

          {/* Morphs into a contact form; absolutely placed so it can grow without moving the bar */}
          <ContactMorph className="absolute right-0 top-[22px] z-30" />
        </motion.div>

        <motion.div style={{ y: copyY }} className="relative mt-auto pb-10 sm:pb-14 lg:pb-16 will-change-transform">
          <RevealText
            as="h1"
            immediate
            delay={0.3}
            text={"Building Digital\nProducts."}
            className="text-white font-semibold tracking-[-0.045em] leading-[0.95] text-[clamp(3rem,7vw,7.25rem)] lg:whitespace-nowrap drop-shadow-[0_2px_24px_rgba(0,0,0,0.25)]"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.7, ease: EASE_OUT }}
            className="mt-6 lg:mt-0 lg:absolute lg:right-0 lg:bottom-[4.5rem] max-w-[320px]"
          >
            <p className="text-white/90 text-lg sm:text-xl font-medium leading-snug tracking-tight">
              Full stack engineer shipping SaaS &amp; AI products used by 10K+ people every month.
            </p>
            <button
              onClick={() => onNavigate("about")}
              className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
              Scroll to explore
            </button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
