"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { clock } from "@/data/reels";

type IOSVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
const icon = "w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer shrink-0";

/** Slim glass controls: play, seek, mute, full screen. Position it inside `frame`. */
export function VideoBar({
  video,
  frame,
  duration,
  visible,
  onToggle,
  onActivity,
}: {
  video: RefObject<HTMLVideoElement>;
  frame: RefObject<HTMLElement>;
  duration: number;
  visible: boolean;
  onToggle: () => void;
  onActivity: () => void;
}) {
  const bar = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  // Progress is written straight to the DOM while playing, so there's no re-render per frame
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let id = 0;
    const paint = () => {
      if (bar.current) {
        bar.current.value = String(v.currentTime);
        bar.current.style.setProperty("--p", `${(v.currentTime / (v.duration || duration)) * 100}%`);
      }
      if (time.current) time.current.textContent = clock(v.currentTime);
    };
    const tick = () => {
      paint();
      id = requestAnimationFrame(tick);
    };
    const sync = () => {
      setPlaying(!v.paused);
      setMuted(v.muted);
      cancelAnimationFrame(id);
      if (v.paused) paint();
      else tick();
    };
    const events = ["play", "pause", "volumechange", "seeked", "emptied"];
    events.forEach((e) => v.addEventListener(e, sync));
    sync();
    return () => {
      cancelAnimationFrame(id);
      events.forEach((e) => v.removeEventListener(e, sync));
    };
  }, [video, duration]);

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (frame.current?.requestFullscreen) frame.current.requestFullscreen().catch(() => {});
    else (video.current as IOSVideo | null)?.webkitEnterFullscreen?.(); // iPhone
  };

  return (
    <div
      className={`absolute inset-x-2.5 sm:inset-x-5 bottom-2.5 sm:bottom-5 flex items-center gap-1.5 sm:gap-3 rounded-full bg-zinc-950/80 border border-white/10 p-1 sm:p-1.5 pr-2 transition duration-300 ${
        visible ? "opacity-100" : "opacity-0 translate-y-3 pointer-events-none invisible"
      }`}
    >
      <button type="button" onClick={onToggle} aria-label={playing ? "Pause" : "Play"} className={icon}>
        {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
      </button>
      <span ref={time} className="text-xs font-medium text-white tabular-nums w-7 shrink-0">0:00</span>
      <input
        ref={bar}
        type="range"
        min={0}
        max={duration}
        step={0.1}
        defaultValue={0}
        aria-label="Seek"
        onChange={(e) => {
          if (video.current) video.current.currentTime = Number(e.target.value);
          onActivity();
        }}
        className="reel-range flex-1 min-w-0"
      />
      <button
        type="button"
        onClick={() => video.current && (video.current.muted = !video.current.muted)}
        aria-label={muted ? "Unmute" : "Mute"}
        className={icon}
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
      <button type="button" onClick={fullscreen} aria-label="Full screen" className={icon}>
        <Maximize className="w-4 h-4" />
      </button>
    </div>
  );
}
