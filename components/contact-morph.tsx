"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Morph, SwapLabel, usePanelWidth } from "@/components/motion/morph";
import { person } from "@/data/profile";

const TOPICS = ["Project", "Full-time role", "Collaboration", "Just hi"];
const EASE = [0.22, 1, 0.36, 1] as const;
const input =
  "w-full bg-zinc-100/80 rounded-xl px-4 py-3 text-sm text-zinc-950 placeholder:text-zinc-400 outline-none ring-1 ring-transparent focus:ring-zinc-950 focus:bg-white transition";

/**
 * "Contact Me" pill that morphs into a compact contact form, using the same morph as the menu.
 * No backend: sending hands a drafted email to the visitor's mail app.
 */
export function ContactMorph({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const width = usePanelWidth(400, 40);
  const root = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLInputElement>(null);

  // Escape / click outside closes; focus the first field once the panel has opened
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => root.current && !root.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    const t = window.setTimeout(() => firstField.current?.focus({ preventScroll: true }), 380);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.clearTimeout(t);
    };
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = `${topic} — ${form.name}`;
    const body = `${form.message}\n\n— ${form.name}${form.email ? ` (${form.email})` : ""}`;
    window.location.href = `mailto:${person.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const stagger = (i: number) => ({
    initial: false as const,
    animate: open ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    transition: { duration: 0.45, delay: open ? 0.12 + i * 0.05 : 0, ease: EASE },
  });

  return (
    <div ref={root} className={className}>
      <Morph
        open={open}
        openWidth={width}
        headerHeight={44}
        radius={22}
        headerClassName="pl-1.5 pr-1 gap-0"
        className="bg-white text-zinc-950 border border-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]"
        left={
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close contact form" : "Open contact form"}
            className="group flex items-center gap-2.5 h-[44px] text-sm font-semibold cursor-pointer"
          >
            <motion.span
              initial={false}
              animate={{ rotate: open ? 135 : 0, backgroundColor: open ? "#EB4A2B" : "#09090b" }}
              transition={{ duration: 0.4, ease: EASE }}
              className="w-8 h-8 rounded-full text-white flex items-center justify-center"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.span>
            <SwapLabel on={open} a="Contact Me" b="Say hello" />
          </button>
        }
        right={<span className="block w-3" />}
      >
        <form onSubmit={submit} className="px-4 pb-4 pt-2 space-y-3">
          <motion.div {...stagger(0)} className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setTopic(t)}
                aria-pressed={topic === t}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                  topic === t ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {t}
              </button>
            ))}
          </motion.div>
          <motion.div {...stagger(1)} className="grid grid-cols-2 gap-2">
            <input
              ref={firstField}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Name"
              autoComplete="name"
              aria-label="Your name"
              className={input}
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              autoComplete="email"
              aria-label="Your email"
              className={input}
            />
          </motion.div>
          <motion.div {...stagger(2)}>
            <textarea
              required
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="What are you building?"
              aria-label="Message"
              data-lenis-prevent
              className={`${input} resize-none`}
            />
          </motion.div>
          <motion.div {...stagger(3)} className="flex items-center justify-between gap-3 pt-1">
            <AnimatePresence mode="wait" initial={false}>
              {sent ? (
                <motion.span
                  key="sent"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-500"
                >
                  <Check className="w-3.5 h-3.5 text-[#EB4A2B]" /> Opening your mail app…
                </motion.span>
              ) : (
                <motion.a key="mail" href={`mailto:${person.email}`} className="text-xs text-zinc-400 hover:text-zinc-950 transition-colors truncate">
                  {person.email}
                </motion.a>
              )}
            </AnimatePresence>
            <button
              type="submit"
              className="group inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#EB4A2B] text-white text-sm font-semibold hover:bg-[#d63d1f] transition-colors cursor-pointer shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-white text-[#EB4A2B] flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
              Send
            </button>
          </motion.div>
        </form>
      </Morph>
    </div>
  );
}
