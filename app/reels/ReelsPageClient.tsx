"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { PageShell, PageHero, HeroStats, Heading, Pill, LINE } from "@/components/editorial/kit";
import { Stagger, StaggerItem } from "@/components/motion/reveal";
import { Theatre } from "@/components/video/theatre";
import { reels, clock, type Reel } from "@/data/reels";

const rows = Array.from({ length: Math.ceil((reels.length + 1) / 3) }, (_, i) => reels.slice(i * 3, i * 3 + 3));
/** Widths in proportion to each video's shape, so everything in a row comes out the same height */
const share = (wide?: boolean) => ({ flexGrow: wide ? 16 / 9 : 9 / 16 });
const cell = "lg:basis-0 min-w-0";
const minutes = Math.floor(reels.reduce((n, r) => n + r.duration, 0) / 60);

/** Cover image; a silent preview fades in on hover, or on touch screens while it's mid-screen. */
function ReelCard({ reel, sizes, onOpen }: { reel: Reel; sizes: string; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const canPreview = useRef(false);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    canPreview.current = !connection?.saveData && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canPreview.current || window.matchMedia("(hover: hover)").matches || !ref.current) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "-45% 0px -45% 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!active) setReady(false);
  }, [active]);

  const hover = (on: boolean) => canPreview.current && setActive(on);

  return (
    <button
      ref={ref}
      type="button"
      id={reel.id}
      onClick={onOpen}
      onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && hover(true)}
      onBlur={() => hover(false)}
      aria-label={`Play ${reel.title}, ${reel.client}`}
      className="group block w-full text-left cursor-pointer outline-none scroll-mt-24"
    >
      <span
        className={`relative block overflow-hidden rounded-2xl sm:rounded-[22px] bg-zinc-100 ring-1 ring-inset ring-zinc-950/5 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-[#EB4A2B] ${
          reel.wide ? "aspect-video" : "aspect-[9/16]"
        }`}
      >
        <Image src={reel.poster} alt={reel.about} fill sizes={sizes} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
        {active && (
          <video
            src={reel.preview}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden
            onPlaying={() => setReady(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <span className="absolute left-2.5 bottom-2.5 sm:left-3.5 sm:bottom-3.5 inline-flex items-center gap-1.5 rounded-full bg-zinc-950/80 text-white pl-2.5 pr-3 py-1.5 text-[11px] font-medium tabular-nums transition-colors duration-300 group-hover:bg-[#EB4A2B]">
          <Play className="w-2.5 h-2.5 fill-current" />
          {clock(reel.duration)}
        </span>
      </span>
      <span className="block mt-3 sm:mt-4 text-[15px] sm:text-lg font-medium tracking-[-0.02em] leading-tight text-zinc-950">{reel.title}</span>
      <span className="block mt-1 text-xs sm:text-sm text-zinc-500">
        {reel.client} · {reel.kind}
      </span>
    </button>
  );
}

export default function ReelsPageClient() {
  const [playing, setPlaying] = useState<number | null>(null);

  return (
    <PageShell>
      <PageHero eyebrow="Reels" title={"Reels &\nMotion Edits."} intro="Short films, ads and launch videos. Every one has sound, so turn it up.">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <HeroStats
            items={[
              { value: `${reels.length}`, label: "Edits" },
              { value: `${new Set(reels.map((r) => r.client)).size}`, label: "Brands" },
              { value: `${minutes} min`, label: "Total runtime" },
            ]}
          />
          <div className="shrink-0">
            <Pill variant="light" onClick={() => setPlaying(0)}>
              Play All
            </Pill>
          </div>
        </div>
      </PageHero>

      <section id="edits" className={`border-b ${LINE}`}>
        <div className={`max-w-[1200px] mx-auto lg:border-x ${LINE} px-4 sm:px-10 lg:px-14 py-16 sm:py-24`}>
          <Heading title={"Made to Be\nWatched."} />
          <div className="space-y-8 sm:space-y-12">
            {rows.map((row, i) => (
              <Stagger key={i} className="grid grid-cols-2 [grid-auto-flow:dense] gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:flex" gap={0.08}>
                {row.map((r) => (
                  <StaggerItem key={r.id} style={share(r.wide)} className={`${cell} ${r.wide ? "col-span-2" : ""}`}>
                    <ReelCard
                      reel={r}
                      sizes={r.wide ? "(max-width: 1023px) 94vw, 640px" : "(max-width: 1023px) 47vw, 210px"}
                      onOpen={() => setPlaying(reels.indexOf(r))}
                    />
                  </StaggerItem>
                ))}
                {i === rows.length - 1 && (
                  <StaggerItem style={share()} className={cell}>
                    <Link
                      href="/contact"
                      className="group aspect-[9/16] rounded-2xl sm:rounded-[22px] bg-[#EB4A2B] text-white p-4 sm:p-5 flex flex-col justify-between hover:bg-[#d63d1f] transition-colors"
                    >
                      <ArrowUpRight className="w-6 h-6 sm:w-8 sm:h-8 self-end transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                      <span className="text-2xl sm:text-3xl font-medium tracking-[-0.04em] leading-[1.05]">Your reel goes here.</span>
                    </Link>
                  </StaggerItem>
                )}
              </Stagger>
            ))}
          </div>
        </div>
      </section>

      {playing !== null && <Theatre reels={reels} index={playing} onChange={setPlaying} onClose={() => setPlaying(null)} />}
    </PageShell>
  );
}
