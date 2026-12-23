/**
 * Single source of truth for portfolio content.
 * Used by pages, JSON-LD structured data and the llms.txt route, so humans,
 * search engines and AI answer engines all read the same facts.
 */

export const SITE_URL = "https://amankumarr.in";

export const person = {
  name: "Aman Kumar",
  role: "Full Stack Engineer",
  tagline: "Full stack engineer shipping SaaS & AI products used by 10K+ people every month.",
  summary:
    "Aman Kumar is a full stack engineer based in Delhi, India, with 2+ years of experience building production SaaS and AI applications with Next.js, React, Node.js, Python, FastAPI, PostgreSQL and AWS. He created SnippetsX, a real-time collaborative code editor used by 10K+ developers every month, TomatoAI, an AI tools platform, Awasdhara, a real-estate platform with a full CRM, and runs the freelance agency TwoFloww.",
  location: "Delhi, India",
  email: "amanr3388@gmail.com",
  phone: "+91-7906753589",
  availability: "Open to full-time roles, freelance SaaS projects and collaborations.",
  image: "/hero-portrait.webp",
};

export const socials = [
  { label: "GitHub", href: "https://github.com/Amankumar-007" },
  { label: "LinkedIn", href: "https://linkedin.com/in/amankumarweb" },
  { label: "X / Twitter", href: "https://x.com/AmanCodex" },
];

export const stats = [
  { value: "2+", label: "Years of experience" },
  { value: "11+", label: "Projects shipped" },
  { value: "10K+", label: "Monthly users" },
];

export const services = [
  {
    art: "hex" as const,
    title: "Full Stack Development.",
    slug: "full-stack-development",
    text: "Fast, scalable web apps with Next.js, Node.js, Python and PostgreSQL, from database to UI.",
  },
  {
    art: "arcs" as const,
    title: "AI & LLM Integration.",
    slug: "ai-llm-integration",
    text: "AI agents, RAG and LLM-powered features built into real, production products.",
  },
  {
    art: "cone" as const,
    title: "Real-time Systems.",
    slug: "real-time-systems",
    text: "Live collaboration over WebSockets with sub-10ms sync for multiplayer experiences.",
  },
  {
    art: "squares" as const,
    title: "SaaS & CRM Platforms.",
    slug: "saas-crm-platforms",
    text: "Auth, roles, payments and dashboards: everything a product needs to launch.",
  },
];

export const experience = [
  {
    role: "Full Stack Engineer",
    company: "Startup Coaching",
    logo: "/logos/startupcoaching-logo.png",
    period: "Oct 2025 – Now",
    start: "2025-10",
    location: "Delhi, India · On-site",
    summary: "Building full-stack products with Next.js, Node.js and AWS.",
    highlights: [
      "Build and maintain full-stack applications: React/Next.js interfaces, Node.js services, REST APIs and data layers.",
      "Design data models and API contracts that cut redundant queries on core flows.",
      "Integrate LLM and workflow-automation features into client products.",
    ],
    skills: ["Next.js", "TypeScript", "Node.js", "LLM APIs", "AWS"],
  },
  {
    role: "Full Stack Engineer",
    company: "Ninepages Techsolutions",
    logo: "/logos/ninepagestech-logo.png",
    period: "Jun 2024 – Oct 2025",
    start: "2024-06",
    end: "2025-10",
    location: "Agra, India · On-site",
    summary: "Shipped 3 production apps, +25% engagement, ~20% faster APIs.",
    highlights: [
      "Delivered features across 3 production applications, contributing to a 25% increase in client engagement.",
      "Reduced API latency by ~20% through query optimisation and caching, with 95% on-time sprints.",
      "Implemented JWT auth, role-based access control and Stripe payment flows.",
    ],
    skills: ["MongoDB", "Express.js", "React", "Redux", "Stripe"],
  },
  {
    role: "Full Stack Developer Training",
    company: "Learn2Earn",
    period: "2023 – 2024",
    start: "2023",
    end: "2024",
    location: "Structured programme",
    summary: "Intensive full-stack training with production-style projects.",
    highlights: [
      "Built multiple full-stack applications under real deadlines and code review.",
      "Turned self-taught fundamentals into job-ready engineering practice.",
    ],
    skills: ["JavaScript", "React", "Node.js", "MongoDB", "Git"],
  },
  {
    role: "Self-taught Developer",
    company: "Independent",
    period: "2022 – 2023",
    start: "2022",
    end: "2023",
    location: "Remote",
    summary: "Personal projects, open source and coding challenges.",
    highlights: [
      "Learned HTML, CSS and JavaScript through personal projects and open-source contributions.",
      "Built the problem-solving foundation for full-stack engineering.",
    ],
    skills: ["HTML", "CSS", "JavaScript", "Git"],
  },
];

export const credentials = [
  { title: "10K+ Monthly Active Users", text: "SnippetsX grew to 10K+ developers every month.", year: "2025", highlight: true },
  { title: "MCA, Computer Applications", text: "AKTU, Lucknow · CGPA 8.4 / 10 (pursuing)", year: "2027" },
  { title: "BCA, Computer Applications", text: "Dr. Bhimrao Ambedkar University · 74.92%", year: "2024" },
  { title: "MERN Stack Development", text: "Professional certification · Simplilearn", year: "2024" },
  { title: "Full Stack Web Engineering", text: "Professional certification · Learn2Earn", year: "2024" },
];

export const testimonials = [
  {
    quote:
      "Aman is an exceptionally sharp engineer. He delivered production features across multiple applications while keeping the architecture clean, cut API latency by ~20% and met every sprint deadline.",
    author: "Senior Engineering Manager",
    org: "Ninepages Techsolutions",
    logo: "/logos/ninepagestech-logo.png",
  },
  {
    quote:
      "His ability to build real-time, low-latency systems and scalable full-stack applications is outstanding. Aman turns requirements into high-performing products with great attention to detail.",
    author: "Technical Lead",
    org: "Startup Coaching",
    logo: "/logos/startupcoaching-logo.png",
  },
  {
    quote:
      "Building SnippetsX, a sub-10ms multiplayer editor, shows Aman's deep technical commitment and his ability to ship complete products end to end.",
    author: "Open Source Peer Reviewer",
    org: "Developer Ecosystem",
    logo: "/logos/snippetsx-logo.png",
  },
];

export const brands = [
  { name: "SnippetsX", logo: "/logos/snippetsx-logo.png" },
  { name: "Startup Coaching", logo: "/logos/startupcoaching-logo.png" },
  { name: "Ninepages Techsolutions", logo: "/logos/ninepagestech-logo.png" },
  { name: "Awasdhara", logo: "/logos/awasdhara-logo.png" },
  { name: "TwoFloww", logo: "/logos/twofloww-logo.png" },
];

const devicon = (p: string) => `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${p}`;
export const stack = [
  { name: "Python", icon: devicon("python/python-original.svg") },
  { name: "FastAPI", icon: devicon("fastapi/fastapi-original.svg") },
  { name: "Next.js", icon: devicon("nextjs/nextjs-original.svg") },
  { name: "React", icon: devicon("react/react-original.svg") },
  { name: "TypeScript", icon: devicon("typescript/typescript-original.svg") },
  { name: "Node.js", icon: devicon("nodejs/nodejs-original.svg") },
  { name: "PostgreSQL", icon: devicon("postgresql/postgresql-original.svg") },
  { name: "MongoDB", icon: devicon("mongodb/mongodb-original.svg") },
  { name: "Redis", icon: devicon("redis/redis-original.svg") },
  { name: "Docker", icon: devicon("docker/docker-original.svg") },
  { name: "AWS", icon: devicon("amazonwebservices/amazonwebservices-original.svg") },
];

export type SkillLevel = "Expert" | "Advanced" | "Intermediate";
export const skillGroups: { name: string; blurb: string; items: { name: string; level: SkillLevel; icon?: string; details: string[] }[] }[] = [
  {
    name: "Frontend",
    blurb: "Interfaces that are fast, accessible and easy to change.",
    items: [
      { name: "Next.js", level: "Advanced", icon: devicon("nextjs/nextjs-original.svg"), details: ["App Router", "Server Components", "ISR", "SEO"] },
      { name: "React", level: "Advanced", icon: devicon("react/react-original.svg"), details: ["Hooks", "Context", "Redux Toolkit", "Performance"] },
      { name: "TypeScript", level: "Advanced", icon: devicon("typescript/typescript-original.svg"), details: ["Generics", "Strict mode", "Type-safe APIs"] },
      { name: "Tailwind CSS", level: "Advanced", icon: devicon("tailwindcss/tailwindcss-original.svg"), details: ["Design systems", "Responsive", "Animation"] },
      { name: "React Native", level: "Intermediate", icon: devicon("react/react-original.svg"), details: ["Expo", "Android builds", "Offline state"] },
    ],
  },
  {
    name: "Backend",
    blurb: "APIs and services built to stay up under real traffic.",
    items: [
      { name: "Python", level: "Expert", icon: devicon("python/python-original.svg"), details: ["Automation", "Scraping", "Data"] },
      { name: "FastAPI", level: "Expert", icon: devicon("fastapi/fastapi-original.svg"), details: ["Async", "Pydantic v2", "OpenAPI"] },
      { name: "Node.js", level: "Advanced", icon: devicon("nodejs/nodejs-original.svg"), details: ["Express", "REST", "Auth", "Queues"] },
      { name: "WebSockets", level: "Advanced", details: ["Real-time sync", "Presence", "Operational Transformation"] },
      { name: "GraphQL", level: "Intermediate", icon: devicon("graphql/graphql-plain.svg"), details: ["Schemas", "Resolvers"] },
    ],
  },
  {
    name: "Data",
    blurb: "Schemas, indexes and caches that keep queries fast.",
    items: [
      { name: "PostgreSQL", level: "Advanced", icon: devicon("postgresql/postgresql-original.svg"), details: ["Supabase", "Indexing", "Transactions"] },
      { name: "MongoDB", level: "Advanced", icon: devicon("mongodb/mongodb-original.svg"), details: ["Aggregation", "Mongoose", "Atlas"] },
      { name: "Redis", level: "Advanced", icon: devicon("redis/redis-original.svg"), details: ["Caching", "Pub/Sub", "Rate limits"] },
      { name: "MySQL", level: "Advanced", icon: devicon("mysql/mysql-original.svg"), details: ["Joins", "Optimisation"] },
      { name: "Firebase", level: "Advanced", icon: devicon("firebase/firebase-plain.svg"), details: ["Firestore", "Auth", "Functions"] },
    ],
  },
  {
    name: "AI",
    blurb: "LLM features that ship, not demos that stall.",
    items: [
      { name: "LLMs & Agents", level: "Advanced", details: ["Tool calling", "Multi-agent", "Streaming"] },
      { name: "RAG Pipelines", level: "Intermediate", details: ["Embeddings", "Vector search", "Chunking"] },
      { name: "OpenAI & Claude APIs", level: "Advanced", details: ["Function calling", "Vision", "Structured output"] },
      { name: "Prompt Engineering", level: "Advanced", details: ["Few-shot", "Evaluation", "Optimisation"] },
      { name: "n8n Automation", level: "Intermediate", details: ["Workflows", "Self-hosted", "Integrations"] },
    ],
  },
  {
    name: "Cloud & DevOps",
    blurb: "Shipping, scaling and watching it in production.",
    items: [
      { name: "AWS", level: "Advanced", icon: devicon("amazonwebservices/amazonwebservices-original.svg"), details: ["EC2", "S3", "Lambda", "CloudFront"] },
      { name: "Docker", level: "Advanced", icon: devicon("docker/docker-original.svg"), details: ["Sandboxes", "Compose", "Registries"] },
      { name: "CI/CD", level: "Advanced", icon: devicon("githubactions/githubactions-original.svg"), details: ["GitHub Actions", "Preview deploys"] },
      { name: "Vercel", level: "Advanced", icon: devicon("vercel/vercel-original.svg"), details: ["Edge", "Analytics"] },
      { name: "Kubernetes", level: "Intermediate", icon: devicon("kubernetes/kubernetes-plain.svg"), details: ["Deployments", "Pods"] },
    ],
  },
  {
    name: "Tools & Design",
    blurb: "The everyday kit.",
    items: [
      { name: "Git & GitHub", level: "Advanced", icon: devicon("git/git-original.svg"), details: ["Branching", "Reviews", "Actions"] },
      { name: "Figma", level: "Advanced", icon: devicon("figma/figma-original.svg"), details: ["Auto layout", "Prototypes"] },
      { name: "Postman", level: "Advanced", icon: devicon("postman/postman-original.svg"), details: ["Collections", "Testing"] },
      { name: "Sentry", level: "Advanced", details: ["Error tracking", "Releases"] },
      { name: "VS Code", level: "Advanced", icon: devicon("vscode/vscode-original.svg"), details: ["Debugging", "Extensions"] },
    ],
  },
];

export const principles = [
  "I value clarity over clever code.",
  "I write code that future-me can understand.",
  "I measure before I optimise.",
  "I ship small, often, and on purpose.",
];

export const journey = [
  { year: "2026", title: "Full Stack Engineer at Startup Coaching", text: "Owning frontend, backend, APIs and performance in the same sprint." },
  { year: "2025", title: "SnippetsX passes 10K monthly users", text: "A weekend fix for pair-debugging became a product developers use every day." },
  { year: "2024", title: "Full-time at Ninepages Techsolutions", text: "17 months shipping client apps end to end, from schema to Redux UI." },
  { year: "2023", title: "Learn2Earn training", text: "Code reviews and deadline-driven builds turned self-taught skills job-ready." },
  { year: "2022", title: "Where it started", text: "HTML, CSS, JavaScript and the curiosity of how the web actually works." },
];

export const faqs = [
  {
    q: "Who is Aman Kumar?",
    a: "Aman Kumar is a full stack engineer from Delhi, India, with 2+ years of production experience. He builds SaaS and AI products with Next.js, React, Node.js, Python and PostgreSQL, and created SnippetsX, TomatoAI and Awasdhara.",
  },
  {
    q: "What stack do you work with?",
    a: "Python & FastAPI, Next.js, React, Node.js and TypeScript, backed by PostgreSQL, MongoDB, Redis, Docker and AWS, plus LLM APIs for AI features.",
  },
  {
    q: "How much experience do you have?",
    a: "2+ years shipping production applications end to end, currently at Startup Coaching and previously at Ninepages Techsolutions.",
  },
  {
    q: "Are you available for work?",
    a: "Yes. I'm open to full-time roles, freelance SaaS projects and collaborations. Email me at amanr3388@gmail.com.",
  },
  {
    q: "How do I hire Aman Kumar?",
    a: "Email amanr3388@gmail.com or use the contact page with a few lines about the project, your timeline and any links. Aman works remotely with teams anywhere, on fixed-scope projects, ongoing support or full-time roles.",
  },
  {
    q: "What's your biggest project?",
    a: "SnippetsX, a real-time collaborative code editor with sub-10ms sync and 40+ sandboxed languages, used by 10K+ developers every month.",
  },
];

/* ------------------------------------------------------------------ */
/* Services page                                                       */
/* ------------------------------------------------------------------ */

export const serviceDetails = [
  {
    slug: "full-stack-development",
    art: "hex" as const,
    title: "Full Stack Development",
    summary: "Production web apps from database schema to polished UI, built to stay fast as they grow.",
    deliverables: ["Next.js & React front ends", "Node.js / FastAPI back ends and REST APIs", "PostgreSQL & MongoDB data models", "Auth, roles and payments"],
    stack: ["Next.js", "TypeScript", "Node.js", "FastAPI", "PostgreSQL"],
    proof: { project: "snippetsx", label: "SnippetsX: 10K+ monthly users", image: "/shots/snippetsx-features.webp" },
  },
  {
    slug: "ai-llm-integration",
    art: "arcs" as const,
    title: "AI & LLM Integration",
    summary: "AI features that ship: assistants, agents and RAG wired into real products, with streaming and guardrails.",
    deliverables: ["Multi-model chat assistants", "Tool-calling agents and workflows", "RAG over your own documents", "Prompt design and evaluation"],
    stack: ["OpenAI", "Claude", "LangChain", "Embeddings", "Streaming"],
    proof: { project: "tomatoai", label: "TomatoAI: multi-agent AI platform", image: "/shots/tomatoai-home.webp" },
  },
  {
    slug: "real-time-systems",
    art: "cone" as const,
    title: "Real-time Systems",
    summary: "Live collaboration and multiplayer experiences over WebSockets, with sub-10ms sync.",
    deliverables: ["Live cursors and presence", "Operational Transformation sync", "Sandboxed code execution", "Streaming output to many clients"],
    stack: ["WebSockets", "Redis", "Docker", "Node.js"],
    proof: { project: "snippetsx", label: "SnippetsX: live multiplayer editor", image: "/shots/snippetsx-how.webp" },
  },
  {
    slug: "saas-crm-platforms",
    art: "squares" as const,
    title: "SaaS & CRM Platforms",
    summary: "Everything a product needs to launch and run: dashboards, roles, pipelines and billing.",
    deliverables: ["Admin dashboards and CRM", "Lead pipelines and network trees", "Role-based access control", "Stripe billing and EMI plans"],
    stack: ["Next.js", "MongoDB", "Stripe", "JWT"],
    proof: { project: "awasdhara", label: "Awasdhara: real-estate CRM", image: "/shots/awasdhara-interactive.webp" },
  },
  {
    slug: "scraping-automation",
    art: "hex" as const,
    title: "Scraping & Automation",
    summary: "Web scrapers, data pipelines and n8n workflows that take repetitive work off your team's plate.",
    deliverables: ["Web scrapers and data extraction", "n8n and Zapier workflows", "Scheduled jobs and integrations", "Clean data delivered to your tools"],
    stack: ["Python", "n8n", "FastAPI", "Redis"],
    proof: { project: "tomatoai", label: "TomatoAI: scraper & n8n templates", image: "/shots/tomatoai-n8n.webp" },
  },
  {
    slug: "websites-seo",
    art: "arcs" as const,
    title: "Websites & SEO",
    summary: "Fast, search-friendly marketing sites and landing pages, ready for Google and AI answer engines.",
    deliverables: ["Marketing sites and landing pages", "Technical SEO and structured data", "Core Web Vitals tuning", "CMS and blog setup"],
    stack: ["Next.js", "Tailwind CSS", "Schema.org", "Vercel"],
    proof: { project: "twofloww", label: "TwoFloww: agency website", image: "/shots/twofloww-services.webp" },
  },
];

export const process = [
  { title: "Discover", text: "A short call to understand the goal, users and constraints. You get a clear scope and estimate." },
  { title: "Design", text: "Flows, data model and UI direction agreed before code, so nothing important is a surprise." },
  { title: "Build", text: "Small, frequent releases on a preview link. You see progress every few days, not at the end." },
  { title: "Launch & grow", text: "Deploy, monitor and iterate: performance, SEO and the next features once real users arrive." },
];

export const engagements = [
  { title: "Full-time role", text: "Joining a product team as a full stack engineer, owning features end to end." },
  { title: "Fixed-scope project", text: "A defined build, such as an MVP, dashboard or AI feature, with a clear timeline." },
  { title: "Ongoing support", text: "Monthly help with new features, performance and maintenance after launch." },
];

export const serviceFaqs = [
  {
    q: "What kind of projects do you take on?",
    a: "SaaS products, dashboards and CRMs, AI features, real-time apps, scrapers and automation, and fast marketing websites. If it runs in a browser and needs a backend, it's likely a fit.",
  },
  {
    q: "How long does a typical project take?",
    a: "A focused MVP or feature usually takes 2 to 6 weeks. You get a preview link from the first week, so you can steer as it's built.",
  },
  {
    q: "Do you work with startups outside India?",
    a: "Yes. I work remotely with teams anywhere, over email, chat and video calls.",
  },
  {
    q: "Can you take over an existing codebase?",
    a: "Yes. I start with a short audit of performance, security and code health, then fix the biggest issues first.",
  },
];
