"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { VideoBar } from "./video-bar";
import { useSmoothScroll } from "@/components/motion/smooth-scroll";
import type { Reel } from "@/data/reels";

const round = "w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white hover:text-zinc-950 transition-colors flex items-center justify-center cursor-pointer shrink-0";

/** Full-page player. A native <dialog>, so focus trapping, Escape and stacking come from the browser. */
export function Theatre({ reels, index, onChange, onClose }: { reels: Reel[]; index: number; onChange: (i: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef(0);
  const [controls, setControls] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const { stop, start } = useSmoothScroll();
  const reel = reels[index];

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    stop();
    return () => {
      start();
      window.clearTimeout(hideTimer.current);
    };
  }, [stop, start]);

  const wake = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setControls(false), 2200);
  }, []);

  // Opening and next/previous are clicks, so the browser lets it start with sound
  useEffect(() => {
    setWaiting(true);
    video.current?.play().catch(() => setWaiting(false));
    wake();
  }, [index, wake]);

  const step = (by: number) => onChange((index + by + reels.length) % reels.length);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
    wake();
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`${reel.title}, ${reel.client}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return; // arrows seek there
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      data-lenis-prevent
      className="theatre m-0 w-screen h-[100dvh] max-w-none max-h-none p-0 bg-zinc-950/95 text-white overflow-hidden outline-none"
    >
      <div className="h-full flex flex-col pointer-events-none [&_button]:pointer-events-auto">
        <div className="flex items-center justify-between px-4 sm:px-8 pt-4 sm:pt-6">
          <span className="text-xs font-medium tabular-nums text-white/60">
            {index + 1} / {reels.length}
          </span>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close player" className={round}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center px-3 sm:px-24 py-4">
          <div
            ref={frame}
            onPointerMove={wake}
            style={{
              aspectRatio: reel.wide ? "16 / 9" : "9 / 16",
              width: reel.wide ? "min(100%, calc((100dvh - 210px) * 16 / 9))" : "min(100%, calc((100dvh - 210px) * 9 / 16))",
            }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl sm:rounded-[24px] bg-black [&:fullscreen]:rounded-none"
          >
            <video
              key={reel.id}
              ref={video}
              src={reel.src}
              poster={reel.poster}
              playsInline
              onEnded={() => step(1)}
              preload="auto"
              aria-label={reel.about}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onWaiting={() => setWaiting(true)}
              onPlaying={() => setWaiting(false)}
              className="absolute inset-0 w-full h-full object-contain"
            />
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause video" : "Play video"}
              className={`absolute inset-0 outline-none ${playing && !controls ? "cursor-none" : "cursor-pointer"}`}
            >
              {waiting && <span className="absolute left-1/2 top-1/2 w-10 h-10 -ml-5 -mt-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
            </button>
            <VideoBar key={`${reel.id}-bar`} video={video} frame={frame} duration={reel.duration} visible={controls || !playing} onToggle={toggle} onActivity={wake} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 px-4 sm:px-8 pb-5 sm:pb-7">
          <button type="button" onClick={() => step(-1)} aria-label="Previous edit" className={round}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center min-w-0">
            <p className="text-lg sm:text-xl font-medium tracking-[-0.03em] truncate">{reel.title}</p>
            <p className="text-xs sm:text-sm text-white/60 mt-0.5">
              {reel.client} · {reel.kind}
            </p>
          </div>
          <button type="button" onClick={() => step(1)} aria-label="Next edit" className={round}>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
