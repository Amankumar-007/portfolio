"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Trophy } from "lucide-react";
import PhotoHero from "@/components/sections/photo-hero";
import Showreel from "@/components/sections/showreel";
import { Reveal, ScrollWords, Stagger, StaggerItem, ImageReveal } from "@/components/motion/reveal";
import { useSmoothScroll } from "@/components/motion/smooth-scroll";
import { Section, Heading, Pill, LineArt, FeaturedProject, PageShell, FaqList, LINE } from "@/components/editorial/kit";
import { getAllThoughts } from "@/data/thoughts";
import { postCovers } from "@/data/post-covers";
import { getAllProjects } from "@/data/projects";
import { stats, services, experience, credentials, testimonials, brands, stack, faqs } from "@/data/profile";

const FLAGSHIP = ["snippetsx", "tomatoai", "awasdhara", "twofloww"];
const projects = FLAGSHIP.map((id) => getAllProjects().find((p) => p.id === id)!).filter(Boolean);

const posts = getAllThoughts().slice(0, 3);

export default function EditorialHomepage() {
  const [active, setActive] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { scrollTo } = useSmoothScroll();
  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) scrollTo(el);
  };
  const t = testimonials[active];

  return (
    <PageShell>
      <PhotoHero onNavigate={goTo} />
      <Showreel />

      {/* ABOUT */}
      <Section id="about" label="About">
        <ScrollWords
          className="text-[1.6rem] sm:text-[2.2rem] font-medium tracking-[-0.03em] leading-[1.25] text-zinc-950 max-w-3xl"
          text="I'm Aman, a full stack engineer who turns ideas into fast, reliable products."
          muted="From real-time code editors to AI platforms and full CRMs."
        />

        <Stagger className={`grid grid-cols-3 mt-14 sm:mt-20 border-t ${LINE}`}>
          {stats.map((s, i) => (
            <StaggerItem key={s.label} className={`pt-6 sm:pt-8 ${i > 0 ? `pl-4 sm:pl-8 border-l ${LINE}` : ""}`}>
              <div className="text-3xl sm:text-5xl font-medium tracking-[-0.04em] text-zinc-950">{s.value}</div>
              <div className="text-xs sm:text-sm text-zinc-500 mt-2">{s.label}</div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      {/* WORK */}
      <Section id="projects" label="Work Showcase">
        <Heading title={"A Selection of My\nBest Work."} action={<Pill href="/projects">View All</Pill>} />
        <div className="space-y-24 sm:space-y-32">
          {projects.map((p, i) => (
            <FeaturedProject key={p.id} project={p} index={i} />
          ))}
        </div>
      </Section>

      {/* SERVICES */}
      <Section id="services" label="Services">
        <Heading title={"Solutions That\nActually Ship."} action={<Pill href="/services" variant="outline">All Services</Pill>} />
        <Stagger className="grid sm:grid-cols-2 gap-x-14 gap-y-14" gap={0.12}>
          {services.map((s) => (
            <StaggerItem key={s.title}>
              <LineArt variant={s.art} />
              <h3 className="text-lg font-semibold tracking-tight text-zinc-950 mt-6">
                <Link href={`/services/${s.slug}`} className="hover:text-[#EB4A2B] transition-colors">{s.title}</Link>
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed mt-3 max-w-sm">{s.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      {/* EXPERIENCE */}
      <Section id="experience" label="Experience">
        <Heading title={"Where I've\nBuilt Things."} action={<Pill href="/experience" variant="outline">Full Career</Pill>} />
        <Stagger className={`border-t ${LINE}`}>
          {experience.map((e) => (
            <StaggerItem
              key={e.company}
              className={`grid grid-cols-[1fr_auto] md:grid-cols-[1.1fr_1.4fr_auto] gap-x-8 gap-y-1.5 py-7 border-b ${LINE}`}
            >
              <div>
                <div className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950">{e.role}</div>
                <div className="text-sm text-zinc-500 mt-0.5">{e.company}</div>
              </div>
              <p className="col-span-2 md:col-span-1 row-start-2 md:row-start-auto text-sm text-zinc-500 leading-relaxed md:pt-1">
                {e.summary}
              </p>
              <div className="text-sm sm:text-base font-semibold text-zinc-950 text-right md:pt-0.5 whitespace-nowrap">
                {e.period.replace(/^[A-Z][a-z]{2} /, "").replace(/ [A-Z][a-z]{2} /, " ")}
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      {/* CREDENTIALS */}
      <Section id="education" label="Credentials">
        <Heading title={"Education &\nRecognition."} />
        <Stagger className={`border-t ${LINE}`}>
          {credentials.map((c) => (
            <StaggerItem
              key={c.title}
              className={`grid grid-cols-[1fr_auto] md:grid-cols-[1.1fr_1.4fr_auto] items-start gap-x-8 gap-y-1.5 py-7 border-b ${LINE}`}
            >
              <div className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950">{c.title}</div>
              <p className="col-span-2 md:col-span-1 row-start-2 md:row-start-auto text-sm text-zinc-500 leading-relaxed md:pt-1">
                {c.text}
              </p>
              <div className="flex items-center gap-3 justify-end">
                {c.highlight && (
                  <span className="w-8 h-8 rounded-full bg-[#EB4A2B]/10 text-[#EB4A2B] flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </span>
                )}
                <span className="text-base sm:text-lg font-semibold text-zinc-950">{c.year}</span>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      {/* TESTIMONIALS */}
      <Section id="testimonials" label="Testimonials">
        <Heading
          title={"Kind Words from\nPeople I've Worked With."}
          action={
            <div className="flex items-center gap-2">
              <button
                aria-label="Previous testimonial"
                onClick={() => setActive((active - 1 + testimonials.length) % testimonials.length)}
                className="w-11 h-11 bg-zinc-100 text-zinc-900 flex items-center justify-center hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                aria-label="Next testimonial"
                onClick={() => setActive((active + 1) % testimonials.length)}
                className="w-11 h-11 bg-zinc-950 text-white flex items-center justify-center hover:bg-[#EB4A2B] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          }
        />

        <Reveal>
          <AnimatePresence mode="wait">
            <motion.figure
              key={active}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="grid sm:grid-cols-[180px_1fr] gap-8 sm:gap-14 items-start"
            >
              <div className="w-32 sm:w-full aspect-square bg-zinc-50 border border-zinc-100 flex items-center justify-center p-8">
                <Image src={t.logo} alt={t.org} width={120} height={120} className="w-full h-auto object-contain" />
              </div>
              <div>
                <blockquote className="text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-[1.4] text-zinc-950">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-8">
                  <div className="text-sm font-semibold text-zinc-950">{t.author}</div>
                  <div className="text-sm text-zinc-500 mt-1">{t.org}</div>
                </figcaption>
                <div className="flex gap-1.5 mt-8">
                  {testimonials.map((_, i) => (
                    <span key={i} className={`h-1 rounded-full transition-all duration-500 ${i === active ? "w-8 bg-zinc-950" : "w-3 bg-zinc-200"}`} />
                  ))}
                </div>
              </div>
            </motion.figure>
          </AnimatePresence>
        </Reveal>
      </Section>

      {/* BLOG */}
      <Section id="thoughts" label="Journal">
        <Heading title={"From My Desk:\nNotes & Thoughts."} action={<Pill href="/thoughts">View All</Pill>} />
        <div className="grid md:grid-cols-[1.45fr_1fr_1fr] gap-x-6 gap-y-12 items-start">
          {posts.map((post, i) => {
            const cover = postCovers[post.id];
            return (
              <Reveal key={post.id} delay={i * 0.1}>
                <Link href={`/thoughts/${post.id}`} className="group block">
                  <ImageReveal
                    delay={i * 0.1}
                    className={`relative overflow-hidden ${i === 0 ? "aspect-[4/3.6]" : "aspect-square"} ${
                      cover ? "bg-zinc-950" : i % 2 ? "bg-[#EB4A2B]" : "bg-zinc-950"
                    }`}
                  >
                    {cover ? (
                      <Image
                        src={cover}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 400px"
                        className="object-cover object-left-top group-hover:scale-[1.04] transition-transform duration-700"
                      />
                    ) : (
                      <div className="absolute inset-0 p-6 flex flex-col justify-between text-white">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-70">{post.tags[0]}</span>
                        <span className="text-2xl lg:text-[1.65rem] xl:text-3xl font-medium tracking-[-0.03em] leading-[1.05] [overflow-wrap:anywhere] group-hover:translate-x-1 transition-transform duration-500">
                          {post.tags[1] ?? post.tags[0]}.
                        </span>
                      </div>
                    )}
                  </ImageReveal>
                  <div className="text-xs text-zinc-400 mt-4">{post.displayDate}</div>
                  <h3 className="text-base sm:text-lg font-semibold tracking-tight leading-snug text-zinc-950 mt-1.5 group-hover:text-[#EB4A2B] transition-colors">
                    {post.title}
                  </h3>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* BRANDS + STACK */}
      <Section id="tools" label="Brands & Stack" bodyClassName="lg:!py-20">
        <Stagger className="flex flex-wrap gap-3" gap={0.06}>
          {brands.map((b) => (
            <StaggerItem key={b.name}>
              <div
                title={b.name}
                className={`w-[72px] h-[72px] sm:w-20 sm:h-20 border ${LINE} bg-white flex items-center justify-center p-3.5 hover:border-zinc-900 transition-colors`}
              >
                <Image src={b.logo} alt={b.name} width={64} height={64} className="w-full h-full object-contain" />
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal className="relative overflow-hidden mt-10 [content-visibility:auto] [contain-intrinsic-size:auto_48px] [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="flex w-max gap-3 animate-[marquee_40s_linear_infinite] hover:[animation-play-state:paused] will-change-transform">
            {[...stack, ...stack].map((s, i) => (
              <div
                key={`${s.name}-${i}`}
                className={`flex items-center gap-2.5 px-4 h-12 border ${LINE} text-sm font-medium text-zinc-700 whitespace-nowrap`}
              >
                <Image src={s.icon} alt="" width={20} height={20} unoptimized className="w-5 h-5 object-contain" />
                {s.name}
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* FAQ */}
      <Section id="faq" label="FAQ">
        <Heading title={"Questions,\nAnswered."} />
        <FaqList items={faqs} open={openFaq} onToggle={setOpenFaq} />
      </Section>
    </PageShell>
  );
}
