/**
 * Titles, descriptions and target keywords for every route, in one place.
 * Titles stay under ~60 characters and descriptions under ~160 so Google doesn't cut them.
 * Each page targets its own search intent; two pages should never chase the same main phrase.
 */
export interface SeoEntry {
  title: string;
  description: string;
  keywords: string[];
}

export const pageSeo = {
  "/": {
    title: "Aman Kumar | Full Stack Engineer & AI Developer, India",
    description:
      "Aman Kumar is a full stack engineer in Delhi, India, building SaaS and AI products with Next.js, React, Node.js and Python. Creator of SnippetsX and TomatoAI.",
    keywords: ["Aman Kumar", "Aman Kumar full stack developer", "Aman Kumar portfolio", "full stack engineer India", "full stack developer Delhi", "AI developer India", "Next.js developer India", "React developer India", "SaaS developer", "Python FastAPI developer", "freelance full stack developer"],
  },
  "/about": {
    title: "About Aman Kumar | Full Stack Engineer in Delhi, India",
    description:
      "Who is Aman Kumar? A self-taught full stack engineer in Delhi with 2+ years of production experience, now at Startup Coaching and creator of SnippetsX.",
    keywords: ["about Aman Kumar", "who is Aman Kumar", "Aman Kumar engineer", "Aman Kumar Delhi", "self-taught developer India", "full stack engineer Delhi"],
  },
  "/services": {
    title: "Full Stack & AI Development Services | Aman Kumar",
    description:
      "Hire a freelance full stack developer for web apps, AI and LLM features, SaaS and CRM platforms, real-time systems, web scraping, automation and SEO websites.",
    keywords: ["full stack development services", "freelance web developer India", "AI development services", "SaaS development services", "CRM development", "web scraping services", "n8n automation", "web development services Delhi", "MVP development for startups"],
  },
  "/projects": {
    title: "Full Stack & AI Projects by Aman Kumar | Portfolio",
    description:
      "12 full stack projects by Aman Kumar: SnippetsX (10K+ monthly users), TomatoAI, the Awasdhara real estate CRM, PlotMint and more, built with Next.js and Python.",
    keywords: ["full stack developer portfolio", "Next.js projects", "React projects", "AI projects portfolio", "SaaS portfolio", "MERN stack projects", "FastAPI projects", "web developer portfolio India"],
  },
  "/reels": {
    title: "Reels & Motion Design Edits | Aman Kumar",
    description:
      "Watch reels, ads and launch films edited by Aman Kumar for Twofloww, Awas Dhara and TomatoAI: kinetic type, character animation, UI motion and brand films.",
    keywords: ["Aman Kumar reels", "motion design portfolio", "Instagram reel editor India", "video editor Delhi", "kinetic typography reel", "product launch video", "real estate video ad", "brand film animation"],
  },
  "/case-study": {
    title: "Full Stack Case Studies: SaaS, AI & CRM | Aman Kumar",
    description:
      "How five products were built: a real-time code editor, an AI tools platform, a real estate CRM, an agency site and a movie app. Problem, solution and outcome.",
    keywords: ["full stack case study", "SaaS case study", "real-time editor architecture", "AI platform case study", "real estate CRM case study", "software engineering case studies"],
  },
  "/experience": {
    title: "Full Stack Engineer Work Experience | Aman Kumar",
    description:
      "Aman Kumar's work history: Full Stack Engineer at Startup Coaching (2025 to now) and Ninepages Techsolutions (2024 to 2025), with results, stack and projects.",
    keywords: ["Aman Kumar experience", "full stack engineer experience", "Aman Kumar Startup Coaching", "Ninepages Techsolutions engineer", "Next.js engineer experience", "Aman Kumar resume"],
  },
  "/career": {
    title: "Self-Taught to Full Stack Engineer | Aman Kumar's Career",
    description:
      "From learning HTML in 2022 to shipping products with 10K+ monthly users: Aman Kumar's path from self-taught developer to full-time full stack engineer.",
    keywords: ["self-taught developer journey", "how to become a full stack engineer", "developer career path India", "self-taught full stack developer", "Aman Kumar career"],
  },
  "/skills": {
    title: "Tech Stack: Next.js, React, Python, AI | Aman Kumar",
    description:
      "Aman Kumar's skills with honest levels: Python, FastAPI, Next.js, React, TypeScript, Node.js, PostgreSQL, MongoDB, Redis, Docker, AWS, LLM agents and RAG.",
    keywords: ["full stack developer skills", "Next.js developer", "React TypeScript developer", "Python FastAPI developer", "Node.js developer", "PostgreSQL developer", "LLM engineer skills", "RAG developer", "AWS Docker developer"],
  },
  "/thoughts": {
    title: "Full Stack Engineering Blog | Aman Kumar",
    description:
      "First-person engineering notes by Aman Kumar on building SnippetsX and TomatoAI, sandboxing code, wiring up AI APIs, and shipping on a product team.",
    keywords: ["full stack engineering blog", "software engineer blog India", "building a SaaS", "real-time code editor", "AI API integration", "developer blog"],
  },
  "/contact": {
    title: "Hire a Full Stack Developer in India | Contact Aman Kumar",
    description:
      "Hire Aman Kumar, a full stack developer in Delhi, India, for freelance SaaS, AI and web projects or a full-time role. Email amanr3388@gmail.com.",
    keywords: ["hire full stack developer India", "hire Next.js developer", "hire React developer India", "hire AI developer", "freelance developer Delhi", "hire freelance web developer", "contact Aman Kumar"],
  },
  "/roadmap": {
    title: "Developer Roadmap: What I'm Learning Next | Aman Kumar",
    description:
      "What Aman Kumar is working on now, learning next and exploring: a working full stack engineer's roadmap across AI, infrastructure and product engineering.",
    keywords: ["full stack developer roadmap", "software engineer learning roadmap", "AI engineer roadmap", "Aman Kumar roadmap"],
  },
} satisfies Record<string, SeoEntry>;

export const projectSeo: Record<string, SeoEntry & { service: string }> = {
  snippetsx: {
    title: "SnippetsX: Real-Time Collaborative Code Editor Case Study",
    description:
      "How Aman Kumar built SnippetsX, an online collaborative code editor with live cursors and sandboxed execution in 40+ languages, used by 10K+ developers monthly.",
    keywords: ["SnippetsX", "real-time collaborative code editor", "online code editor", "Pastebin alternative", "code sharing platform", "pair programming tool", "technical interview code editor", "operational transformation", "WebSockets"],
    service: "real-time-systems",
  },
  tomatoai: {
    title: "TomatoAI: All-in-One AI Tools Platform Case Study",
    description:
      "How Aman Kumar built TomatoAI: a multi-agent AI assistant, 440+ tool directory, web scraper, resume analyser and n8n automation templates in Next.js.",
    keywords: ["TomatoAI", "AI tools platform", "AI tools directory", "multi-agent AI assistant", "AI resume analyser", "n8n templates", "LLM app development"],
    service: "ai-llm-integration",
  },
  awasdhara: {
    title: "Awasdhara: Real Estate CRM & Plot Booking Case Study",
    description:
      "How Aman Kumar built Awasdhara, a real estate platform with a CRM, lead pipeline, associate network tree, interactive plot map and EMI booking flows.",
    keywords: ["Awasdhara", "real estate CRM", "real estate website development", "plot booking software", "property lead management", "real estate MLM software", "interactive plot map"],
    service: "saas-crm-platforms",
  },
  twofloww: {
    title: "TwoFloww: Software Agency Website Case Study",
    description:
      "How Aman Kumar built TwoFloww, a freelance software agency offering websites, mobile apps, UI/UX and AI products for startups, with an SEO-first Next.js site.",
    keywords: ["TwoFloww", "software agency website", "web development agency India", "SEO-first website", "Next.js agency site", "freelance software agency"],
    service: "websites-seo",
  },
  plotmint: {
    title: "PlotMint: Movie App in FastAPI, Next.js & React Native",
    description:
      "PlotMint is a movie discovery platform and Android app by Aman Kumar, built with Python, FastAPI, Supabase PostgreSQL, Redis, Next.js and React Native.",
    keywords: ["PlotMint", "movie recommendation app", "FastAPI project", "Supabase PostgreSQL project", "React Native Android app", "Expo app", "Next.js movie app"],
    service: "full-stack-development",
  },
  "learning-management-system": {
    title: "Learning Management System (LMS) in MERN | Aman Kumar",
    description:
      "A role-based LMS by Aman Kumar with admin, instructor, student and examiner portals, course creation, exams, certificates and Stripe payments. MERN stack.",
    keywords: ["learning management system project", "MERN LMS", "LMS development", "EdTech platform development", "online course platform", "role-based access control", "Stripe payments"],
    service: "saas-crm-platforms",
  },
  "real-estate-marketplace": {
    title: "Real Estate Marketplace in React & Node.js | Aman Kumar",
    description:
      "A property portal by Aman Kumar with admin, owner and buyer dashboards, multi-filter search, saved listings and messaging. Built in React, Node.js and MongoDB.",
    keywords: ["real estate marketplace project", "property listing website", "MERN real estate app", "React Node.js MongoDB project", "property portal development"],
    service: "full-stack-development",
  },
  "restaurant-ordering-app": {
    title: "Restaurant Website with Online Ordering | Aman Kumar",
    description:
      "A restaurant web app by Aman Kumar with a digital menu, online ordering and table reservations, built mobile-first in React with Lenis smooth scrolling.",
    keywords: ["restaurant website development", "online food ordering app", "digital menu website", "React restaurant app", "Lenis smooth scroll"],
    service: "websites-seo",
  },
  "restaurant-reservation-system": {
    title: "Restaurant Table Reservation System | Aman Kumar",
    description:
      "A restaurant booking system by Aman Kumar with time-slot rules, capacity limits, waitlists, reminders and an admin dashboard for managing tables.",
    keywords: ["restaurant reservation system", "table booking system", "booking system development", "restaurant management dashboard", "waitlist management"],
    service: "full-stack-development",
  },
  "ecommerce-website": {
    title: "E-commerce Website Design & Development | Aman Kumar",
    description:
      "An e-commerce website redesign by Aman Kumar with product catalogues, filtering, secure sign-in and a streamlined checkout, built responsive in React.",
    keywords: ["ecommerce website development", "ecommerce redesign", "React ecommerce website", "online store development", "checkout optimisation"],
    service: "full-stack-development",
  },
  "employee-management-system": {
    title: "Employee Management System in React | Aman Kumar",
    description:
      "An HR dashboard by Aman Kumar with admin and employee portals, searchable staff records, departments and tasks. Built with React, TypeScript and Tailwind CSS.",
    keywords: ["employee management system", "HR dashboard React", "staff management app", "React TypeScript project", "admin dashboard", "role-based login"],
    service: "saas-crm-platforms",
  },
  "type-riser": {
    title: "TypeRiser: Typing Speed Test App | Aman Kumar",
    description:
      "TypeRiser is a free typing speed test by Aman Kumar with word and timed modes from 15 to 120 seconds, measuring words per minute, accuracy and streaks.",
    keywords: ["TypeRiser", "typing speed test", "WPM test", "typing practice app", "React typing test project"],
    service: "full-stack-development",
  },
};

/** Search-result titles and descriptions for posts whose headline or excerpt is too long to show in full. */
export const postSeo: Record<string, SeoEntry> = {
  "building-snippetsx": {
    title: "Why I Built SnippetsX, a Pastebin Alternative",
    description:
      "Why Aman Kumar built SnippetsX instead of using Pastebin, and why sandboxing 40+ languages was harder than syncing live cursors over WebSockets.",
    keywords: ["Pastebin alternative", "building a code editor", "sandboxed code execution", "WebSockets", "SnippetsX"],
  },
  "11-months-at-startupcoaching": {
    title: "11 Months as a Full Stack Engineer: Lessons on Shipping",
    description:
      "What a full-time full stack role at StartupCoaching taught Aman Kumar about throughput, polish and shipping on a product team.",
    keywords: ["full stack engineer lessons", "startup engineering", "shipping software", "product team engineering"],
  },
  "self-taught-to-full-stack-engineer": {
    title: "From Self-Taught to Full Stack Engineer: What Changed",
    description:
      "It wasn't the frameworks. Aman Kumar on what really changes between self-taught coding and working as a professional full stack engineer.",
    keywords: ["self-taught developer", "become a full stack engineer", "first developer job", "developer career advice"],
  },
  "fullstack-in-production-ninepages": {
    title: "Full Stack in Production: 17 Months of Lessons",
    description:
      "Seventeen months of client work at Ninepages Techsolutions: what Aman Kumar learned about Redux, APIs and keeping full stack apps healthy in production.",
    keywords: ["full stack development in production", "Redux lessons", "MERN in production", "Ninepages Techsolutions"],
  },
  "open-source-after-fulltime-job": {
    title: "Open Source After a Full-Time Job: Why I Still Do It",
    description:
      "The projects that got Aman Kumar hired were self-directed. Why he keeps contributing to open source and side projects after landing a full-time job.",
    keywords: ["open source contribution", "side projects for developers", "open source with a full-time job"],
  },
  "building-tomatoai": {
    title: "Building TomatoAI: Integrating Multiple AI APIs",
    description:
      "Lessons from wiring several AI APIs into one product: rate limits, fallbacks between providers and reusable prompt templates, from building TomatoAI.",
    keywords: ["integrate multiple AI APIs", "LLM API fallback", "AI rate limiting", "prompt templates", "TomatoAI"],
  },
};
