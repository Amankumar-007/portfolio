"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { PageShell, PageHero, Section, Heading, Pill, FaqList, LINE } from "@/components/editorial/kit";
import { Reveal, Stagger, StaggerItem, EASE_OUT } from "@/components/motion/reveal";
import { person, socials, faqs } from "@/data/profile";

const TOPICS = ["Full-time role", "Freelance project", "Collaboration", "Just saying hi"];

const field =
  "w-full bg-transparent border-b border-zinc-200 focus:border-zinc-950 outline-none py-3 text-base sm:text-lg text-zinc-950 placeholder:text-zinc-400 transition-colors";

export default function ContactPageClient() {
  const [topic, setTopic] = useState(TOPICS[1]);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = `${topic} — ${form.name}`;
    const body = `${form.message}\n\n— ${form.name}${form.email ? ` (${form.email})` : ""}`;
    // No backend: hand the drafted message to the visitor's own mail app
    window.location.href = `mailto:${person.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Contact"
        title={"Hire a Full\nStack Developer."}
        intro={`${person.availability} I usually reply within a day.`}
      />

      <Section id="message" label="Message">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-14 lg:gap-16">
          <Reveal>
            <form onSubmit={submit} className="space-y-10">
              <fieldset>
                <legend className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400 mb-4">I&apos;m reaching out about</legend>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setTopic(t)}
                      aria-pressed={topic === t}
                      className={`relative px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                        topic === t ? "bg-zinc-950 border-zinc-950 text-white" : "border-zinc-200 text-zinc-600 hover:border-zinc-950"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid sm:grid-cols-2 gap-8">
                <label className="block">
                  <span className="sr-only">Your name</span>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    autoComplete="name"
                    className={field}
                  />
                </label>
                <label className="block">
                  <span className="sr-only">Your email</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email (optional)"
                    autoComplete="email"
                    className={field}
                  />
                </label>
              </div>
              <label className="block">
                <span className="sr-only">Message</span>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell me about the project, role or idea…"
                  className={`${field} resize-none`}
                  data-lenis-prevent
                />
              </label>

              <div className="flex flex-wrap items-center gap-5">
                <Pill>Send Message</Pill>
                <AnimatePresence>
                  {sent && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE_OUT }}
                      className="inline-flex items-center gap-2 text-sm text-zinc-500"
                    >
                      <Check className="w-4 h-4 text-[#EB4A2B]" /> Your mail app should open with the message ready.
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </form>
          </Reveal>

          <Stagger className="space-y-8">
            {[
              { label: "Email", value: person.email, href: `mailto:${person.email}` },
              { label: "Phone", value: person.phone, href: `tel:${person.phone}` },
              { label: "Based in", value: person.location },
            ].map((c) => (
              <StaggerItem key={c.label}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{c.label}</div>
                {c.href ? (
                  <a href={c.href} className="block text-base font-semibold tracking-tight text-zinc-950 mt-2 hover:text-[#EB4A2B] transition-colors break-words">
                    {c.value}
                  </a>
                ) : (
                  <div className="text-base font-semibold tracking-tight text-zinc-950 mt-2">{c.value}</div>
                )}
              </StaggerItem>
            ))}
            <StaggerItem>
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Elsewhere</div>
              <div className={`mt-2 border-t ${LINE}`}>
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`group flex items-center justify-between py-3 border-b ${LINE} text-sm font-medium text-zinc-950 hover:text-[#EB4A2B] transition-colors`}
                  >
                    {s.label}
                    <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-[#EB4A2B] transition-colors" />
                  </a>
                ))}
              </div>
            </StaggerItem>
          </Stagger>
        </div>
      </Section>

      <Section id="faq" label="FAQ">
        <Heading title={"Before You\nAsk."} />
        <FaqList items={faqs} open={openFaq} onToggle={setOpenFaq} />
      </Section>
    </PageShell>
  );
}
