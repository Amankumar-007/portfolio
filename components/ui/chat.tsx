"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, ArrowRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Morph, SwapLabel, BurgerIcon, usePanelWidth } from "@/components/motion/morph";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const SUGGESTIONS = ["What has Aman built?", "What's his tech stack?", "Is he open to new work?"];

/**
 * AI assistant. A pill in the corner that morphs into a chat panel, using the same
 * width/height morph as the navbar. Anchored bottom-right, so it grows up and to the left.
 */
export function Chat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const width = usePanelWidth(380, 32);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 380);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user" as const, content }];
    setInput("");
    setMessages(next);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setMessages((m) => [...m, { role: "assistant", content: data.message }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't reach the AI service. Please try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      <Morph
        open={open}
        openWidth={width}
        headerHeight={52}
        radius={26}
        headerClassName="pl-1.5 pr-1.5 gap-0"
        ariaLabel="AI assistant"
        className="bg-zinc-950 border border-white/10 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.55)]"
        left={<span className="block" />}
        right={
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close AI Assistant" : "Open AI Assistant"}
            className="flex items-center gap-3 h-10 pl-4 pr-1.5 rounded-full bg-white text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            <SwapLabel on={open} a="Ask AI" b="Close" />
            <BurgerIcon open={open} />
          </button>
        }
      >
        <div className="px-2 pb-2">
          {/* Messages */}
          <div
            ref={listRef}
            data-lenis-prevent
            className="h-[min(380px,52svh)] overflow-y-auto overscroll-contain px-2 py-3 space-y-3 [scrollbar-width:thin] [scrollbar-color:#3f3f46_transparent]"
          >
            {messages.length === 0 ? (
              <motion.div
                initial={false}
                animate={open ? "show" : "hidden"}
                variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } }, hidden: {} }}
                className="h-full flex flex-col justify-end"
              >
                <motion.p
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
                  className="text-[1.65rem] font-medium tracking-[-0.03em] leading-[1.1] text-white px-1"
                >
                  Hi! Ask me anything
                  <br />
                  <span className="text-zinc-500">about Aman&apos;s work.</span>
                </motion.p>
                <div className="flex flex-col items-start gap-1.5 mt-5">
                  {SUGGESTIONS.map((s) => (
                    <motion.button
                      key={s}
                      variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}
                      onClick={() => send(s)}
                      className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/10 text-[13px] text-zinc-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
                    >
                      {s}
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-[#F05335] group-hover:translate-x-0.5 transition-all" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-2.5 text-[13px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-white text-zinc-950 rounded-[20px] rounded-br-md"
                        : "bg-white/[0.06] text-zinc-200 rounded-[20px] rounded-bl-md"
                    } [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:font-semibold [&_strong]:text-white`}
                  >
                    {m.role === "user" ? (
                      m.content
                    ) : (
                      <ReactMarkdown
                        components={{
                          a: ({ href, children }) => (
                            <Link
                              href={href || "#"}
                              onClick={() => setOpen(false)}
                              className="my-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F05335] hover:bg-[#e04423] text-white text-xs font-semibold no-underline transition-colors"
                            >
                              {children}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    )}
                  </div>
                </motion.div>
              ))
            )}

            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1 px-4 py-3.5 rounded-[20px] rounded-bl-md bg-white/[0.06]"
                  aria-label="Assistant is typing"
                >
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="w-1.5 h-1.5 rounded-full bg-zinc-400"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Input */}
          <motion.form
            initial={false}
            animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.4, delay: open ? 0.2 : 0, ease: EASE }}
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-1.5 p-1.5 rounded-full bg-white/[0.06] border border-white/10 focus-within:border-white/30 transition-colors"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question…"
              aria-label="Message"
              className="flex-1 min-w-0 bg-transparent px-3 text-sm text-white placeholder:text-zinc-500 outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send"
              className="w-9 h-9 shrink-0 rounded-full bg-[#F05335] text-white flex items-center justify-center hover:bg-[#e04423] disabled:bg-white/10 disabled:text-zinc-500 transition-colors cursor-pointer disabled:cursor-default"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </motion.form>
        </div>
      </Morph>
    </div>
  );
}
