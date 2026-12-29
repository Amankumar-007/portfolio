"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { Play } from "lucide-react";
import { Pill } from "@/components/editorial/kit";
import { VideoBar } from "@/components/video/video-bar";
import { Reveal } from "@/components/motion/reveal";

const DURATION = 41;

/**
 * Showreel. A silent preview loops while it's on screen; Play swaps in the full reel with sound.
 * Nothing heavy loads up front: the preview (~400 KB) waits until the frame is near the viewport,
 * and the reel itself is only requested on click.
 */
export default function Showreel() {
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const reel = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef(0);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [controls, setControls] = useState(true);
  const [previewOn, setPreviewOn] = useState(false);

  // The frame grows to full size as it scrolls in (transform only)
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "start 0.15"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.84, 1]);

  // The play button leans towards the cursor
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 180, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 180, damping: 22, mass: 0.6 });

  // Preview plays only while visible; the reel pauses when it's scrolled away
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData;
    const io = new IntersectionObserver(
      ([e]) => {
        const v = preview.current;
        if (e.isIntersecting) {
          if (v && !still && !started) {
            if (!v.src) v.src = "/reel/preview.mp4";
            v.play().catch(() => {});
          }
        } else {
          v?.pause();
          if (!document.fullscreenElement) reel.current?.pause();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [started]);

  const wake = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setControls(false), 2200);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const toggle = () => {
    const v = reel.current;
    if (!v) return;
    if (!v.src) v.src = window.innerWidth < 768 ? "/reel/reel-720.mp4" : "/reel/reel-1080.mp4";
    if (v.paused) {
      setStarted(true);
      preview.current?.pause();
      v.play().catch(() => setWaiting(false));
      wake();
    } else v.pause();
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (started) wake();
    if (e.pointerType !== "mouse" || playing) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width * 0.5) * 0.75);
    y.set((e.clientY - r.top - r.height * 0.5) * 0.7);
  };
  const recenter = () => {
    x.set(0);
    y.set(0);
  };

  const finish = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (reel.current) reel.current.currentTime = 0;
    setStarted(false);
    recenter();
  };

  const showBar = started && (controls || !playing);

  return (
    <section ref={section} id="reel" className="scroll-mt-6 border-b border-zinc-200/80 bg-white px-3 sm:px-6 pt-10 pb-12 sm:pt-16 sm:pb-20">
      <motion.div style={{ scale }} className="mx-auto max-w-[min(1320px,142svh)] origin-top">
        <div
          ref={frame}
          onPointerMove={onMove}
          onPointerLeave={recenter}
          className="group/reel relative isolate aspect-video overflow-hidden rounded-2xl sm:rounded-[28px] bg-[#F7EFD6] shadow-[0_50px_100px_-50px_rgba(158,36,16,0.55)] [&:fullscreen]:rounded-none [&:fullscreen]:bg-black"
        >
          <Image
            src="/reel/poster.jpg"
            alt="Aman Kumar showreel: websites, apps, AI, SaaS, graphic and motion design"
            fill
            sizes="(max-width: 1368px) 100vw, 1320px"
            className="object-cover"
          />
          <video ref={preview} muted loop playsInline preload="none" aria-hidden onPlaying={() => setPreviewOn(true)} className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${previewOn ? "opacity-100" : "opacity-0"}`} />
          <video
            ref={reel}
            playsInline
            preload="none"
            aria-label="Aman Kumar showreel"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onWaiting={() => setWaiting(true)}
            onPlaying={() => setWaiting(false)}
            onEnded={finish}
            className={`absolute inset-0 w-full h-full object-contain bg-black transition-opacity duration-500 ${started ? "opacity-100" : "opacity-0"}`}
          />

          {/* The whole frame is the button; the disc is what you see */}
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause showreel" : "Play showreel"}
            className={`absolute inset-0 outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#EB4A2B] ${playing && !controls ? "cursor-none" : "cursor-pointer"}`}
          >
            <span className={`absolute inset-0 bg-black/20 transition-opacity duration-500 ${playing ? "opacity-0" : "opacity-100"}`} />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <motion.span style={{ x: sx, y: sy }} className="block">
                {/* A small glass disc; the label slides open on hover */}
                <span
                  className={`relative flex items-center rounded-full border border-white/25 bg-zinc-950/60 backdrop-blur-md text-white transition duration-300 group-hover/reel:bg-zinc-950/80 ${
                    playing ? "opacity-0 scale-75" : ""
                  }`}
                >
                  <span className="reel-pulse absolute inset-0 rounded-full border border-white/50" aria-hidden />
                  <span className="w-11 h-11 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current translate-x-px" />
                  </span>
                  <span className="grid grid-cols-[0fr] group-hover/reel:grid-cols-[1fr] transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
                    <span className="overflow-hidden min-w-0 whitespace-nowrap text-sm font-medium tracking-tight">
                      <span className="block pr-5">{started ? "Resume" : "Play reel"}</span>
                    </span>
                  </span>
                </span>
              </motion.span>
            </span>
            {waiting && playing && <span className="absolute left-1/2 top-1/2 w-10 h-10 -ml-5 -mt-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
          </button>

          <VideoBar video={reel} frame={frame} duration={DURATION} visible={showBar} onToggle={toggle} onActivity={wake} />
        </div>
      </motion.div>

      <Reveal y={16} className="mx-auto max-w-[min(1320px,142svh)] mt-6 sm:mt-8 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.03em] text-zinc-950">Everything I do, in {DURATION} seconds.</h2>
        <Pill href="/reels" variant="outline">
          All reels
        </Pill>
      </Reveal>
    </section>
  );
}
