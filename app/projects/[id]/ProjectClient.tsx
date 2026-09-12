"use client";

import { memo, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Github,
  ChevronRight,
  ChevronLeft,
  Code2,
  Sparkles,
  CheckCircle2,
  Smartphone,
  Globe,
  Layers,
  Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ProjectClientProps {
  project: {
    id: string;
    title: string;
    description: string;
    category: string;
    image: string;
    year: string;
    client: string;
    role: string;
    challenge: string;
    solution: string;
    results: string;
    gallery: string[];
    technologies?: string[];
    demoUrl?: string;
    githubUrl?: string;
    metrics?: { label: string; value: string }[];
  };
}

function ProjectClientComponent({ project }: ProjectClientProps) {
  const gallery = project.gallery && project.gallery.length > 0 ? project.gallery : [project.image];
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Default project engineering metrics (NO GitHub stars on any project)
  const metrics = (project.metrics || [
    { label: "Performance Score", value: "99/100" },
    { label: "API Response Time", value: "< 35ms" },
    { label: "Production Reliability", value: "99.9%" }
  ]).filter(
    (m) =>
      !m.label.toLowerCase().includes("star") &&
      !m.label.toLowerCase().includes("github")
  );

  const handleNext = () => {
    setActiveImageIndex((prev) => (prev + 1) % gallery.length);
  };

  const handlePrev = () => {
    setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Split title if it contains delimiter for better horizontal hierarchy
  const titleParts = project.title.includes(" — ")
    ? project.title.split(" — ")
    : project.title.includes(" - ")
    ? project.title.split(" - ")
    : [project.title];

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white selection:bg-[#F05335] selection:text-white font-sans relative overflow-x-hidden pt-28 sm:pt-36 pb-24">
      
      {/* Background Subtle Gradient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] bg-radial from-[#F05335]/15 via-transparent to-transparent pointer-events-none z-0 blur-3xl" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10">
        
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 text-xs font-bold uppercase tracking-wider transition-all hover:-translate-x-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Projects</span>
          </Link>

          <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-zinc-900/80 border border-zinc-800 text-xs font-mono uppercase font-bold text-zinc-400 tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F05335]" />
            <span className="text-[#F05335]">{project.category}</span>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* HORIZONTAL HERO HEADER: Clean, Proportional, Aesthetic              */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-5 pb-6 border-b border-zinc-900/90">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-[#F05335]/10 border border-[#F05335]/30 text-[#F05335] text-xs font-bold uppercase tracking-wider">
                {project.category}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono font-semibold text-zinc-400">
                {project.year}
              </span>
              {project.role && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="text-xs font-medium text-zinc-400">
                    {project.role}
                  </span>
                </>
              )}
            </div>

            {/* Horizontal CTA Action Buttons (Live & Code) */}
            <div className="flex flex-wrap items-center gap-3">
              {project.demoUrl && (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F05335] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#d94426] shadow-[0_4px_20px_rgba(240,83,53,0.3)] transition-all hover:scale-105 active:scale-95 group"
                >
                  <ExternalLink className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
                  <span>Visit Website</span>
                </a>
              )}

              {project.githubUrl && project.githubUrl !== "#" && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold text-xs uppercase tracking-wider hover:text-white hover:bg-zinc-800 hover:border-zinc-700 transition-all hover:scale-105 active:scale-95"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>Source Code</span>
                </a>
              )}
            </div>
          </div>

          {/* Aesthetic Horizontal Title */}
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white tracking-tight font-poppins leading-[1.2]">
              {titleParts.length > 1 ? (
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-white font-black">{titleParts[0]}</span>
                  <span className="text-[#F05335] font-light">—</span>
                  <span className="text-zinc-300 font-semibold text-lg sm:text-xl md:text-2xl lg:text-3xl">
                    {titleParts.slice(1).join(" — ")}
                  </span>
                </span>
              ) : (
                <span>{project.title}</span>
              )}
            </h1>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* MAIN DEVICE MOCKUP SHOWCASE (LAPTOP + IPHONE DYNAMIC ISLAND)       */}
        {/* ------------------------------------------------------------------- */}
        <div className="relative w-full py-4 pb-8">
          
          {/* Prev / Next Slide Controls */}
          <button
            onClick={handlePrev}
            className="absolute -left-3 sm:-left-6 md:-left-10 lg:-left-14 top-1/2 -translate-y-1/2 z-40 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/90 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-[#F05335] hover:border-[#F05335] transition-all duration-300 shadow-2xl cursor-pointer hover:scale-110 active:scale-95"
            title="Previous Image"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <button
            onClick={handleNext}
            className="absolute -right-3 sm:-right-6 md:-right-10 lg:-right-14 top-1/2 -translate-y-1/2 z-40 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/90 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-[#F05335] hover:border-[#F05335] transition-all duration-300 shadow-2xl cursor-pointer hover:scale-110 active:scale-95"
            title="Next Image"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Laptop Screen Upper Lid Frame */}
          <div className="relative bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border-4 border-zinc-800/90 rounded-t-[20px] sm:rounded-t-[28px] rounded-b-[4px] sm:rounded-b-[6px] p-2 sm:p-4 pb-2 sm:pb-3 shadow-[0_25px_70px_rgba(0,0,0,0.95)] transition-all">
            
            {/* Camera / Header Sensor Dot */}
            <div className="flex justify-center mb-1.5 sm:mb-2">
              <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-zinc-800 border border-zinc-700/80" />
            </div>

            {/* Display Viewport - Image Shown FULLY on Full Screen */}
            <div className="relative w-full aspect-[16/9.5] rounded-[10px] sm:rounded-[14px] overflow-hidden bg-black border border-zinc-800/80 shadow-inner group">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImageIndex}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="relative w-full h-full"
                >
                  <Image
                    src={gallery[activeImageIndex]}
                    alt={`${project.title} screenshot ${activeImageIndex + 1}`}
                    fill
                    priority
                    quality={100}
                    unoptimized={false}
                    sizes="(max-width: 1200px) 100vw, 1200px"
                    className="object-cover object-top"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Laptop Aluminum Base & Hinge (Bottom Chin) */}
          <div className="relative mx-auto w-[104%] -ml-[2%] h-4 sm:h-6 bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 rounded-b-xl sm:rounded-b-2xl border-t border-zinc-700/80 flex items-start justify-center shadow-2xl">
            <div className="w-16 sm:w-28 h-1 sm:h-1.5 bg-zinc-700/80 rounded-b-md" />
          </div>

          {/* Overlapping Mobile iPhone Mockup with Dynamic Island (Bottom-Right Corner) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="absolute right-1 sm:right-2 -bottom-4 sm:-bottom-8 w-[120px] xs:w-[150px] sm:w-[210px] md:w-[250px] aspect-[9/18.5] bg-zinc-950 border-[3px] sm:border-4 border-zinc-700/80 rounded-[28px] sm:rounded-[42px] p-1.5 sm:p-2.5 shadow-[0_25px_60px_rgba(0,0,0,0.95)] z-30 block overflow-hidden"
          >
            {/* iPhone Dynamic Island */}
            <div className="absolute top-2.5 sm:top-3.5 left-1/2 -translate-x-1/2 w-16 sm:w-24 h-4 sm:h-6 bg-black rounded-full z-30 flex items-center justify-between px-2 sm:px-2.5 border border-white/10 shadow-lg">
              <div className="w-1.5 sm:w-2.5 h-1.5 sm:h-2.5 rounded-full bg-zinc-900 border border-white/15" />
              <div className="w-1.5 sm:w-2.5 h-1.5 sm:h-2.5 rounded-full bg-indigo-500/30 border border-indigo-400/40" />
            </div>

            {/* iPhone Display Viewport - Image Shown Fully on Full Screen */}
            <div className="relative w-full h-full rounded-[20px] sm:rounded-[32px] overflow-hidden bg-black border border-zinc-800">
              <Image
                src={gallery[activeImageIndex]}
                alt={`${project.title} mobile view`}
                fill
                quality={100}
                unoptimized={false}
                sizes="300px"
                className="object-cover object-top"
              />
            </div>
          </motion.div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* PROJECT DEEP DIVE: METRICS, TECH STACK & ARCHITECTURE               */}
        {/* ------------------------------------------------------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pt-6 border-t border-zinc-900">
          
          {/* LEFT COLUMN: Key Engineering Metrics & Technologies Used */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* Engineering Metrics (NO GITHUB STARS) */}
            <div>
              <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3.5">
                Key Performance Metrics
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                {metrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 hover:border-zinc-700 transition-colors"
                  >
                    <div className="text-2xl font-black text-white tracking-tight font-poppins">
                      {metric.value}
                    </div>
                    <div className="text-xs font-medium text-zinc-400 mt-1">
                      {metric.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tech Stack Chips */}
            {project.technologies && project.technologies.length > 0 && (
              <div>
                <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">
                  Technologies Used
                </div>
                <div className="flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Project Specs Card */}
            <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800/60 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-zinc-800/60 text-zinc-400">
                <span>Client / Project Type</span>
                <span className="text-white font-medium">{project.client}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800/60 text-zinc-400">
                <span>Role</span>
                <span className="text-white font-medium">{project.role}</span>
              </div>
              <div className="flex justify-between py-1 text-zinc-400">
                <span>Release Year</span>
                <span className="text-white font-medium">{project.year}</span>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Overview, Challenge, Solution & Impact */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Overview & Description */}
            <div className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-poppins">
                Project Overview
              </h2>
              <p className="text-sm sm:text-base font-normal text-zinc-300 leading-relaxed">
                {project.description}
              </p>
            </div>

            {/* Challenge & Solution */}
            {project.challenge && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                  The Challenge
                </h3>
                <p className="text-sm sm:text-base font-normal text-zinc-300 leading-relaxed">
                  {project.challenge}
                </p>
              </div>
            )}

            {project.solution && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                  Architecture & Solution
                </h3>
                <p className="text-sm sm:text-base font-normal text-zinc-300 leading-relaxed">
                  {project.solution}
                </p>
              </div>
            )}

            {/* Key Results & Impact Card */}
            {project.results && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-zinc-900/90 to-zinc-900/40 border border-zinc-800 text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed shadow-lg">
                <div className="flex items-center gap-2 text-[#F05335] font-bold uppercase tracking-wider mb-2.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Impact & Key Results</span>
                </div>
                <p>{project.results}</p>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}

export const ProjectClient = memo(ProjectClientComponent);