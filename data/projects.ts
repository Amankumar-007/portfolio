export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  video?: string;
  screenshots: Array<{
    url: string;
    alt?: string;
  }>;
  year: string;
  tags?: string[];
  link?: string;
  featured?: boolean;
  /** Short badge, e.g. a headline metric */
  highlight?: string;
  /** Key capabilities, shown as a list on the case study */
  features?: string[];
}

export const getAllProjects = (): Project[] => [
  {
    id: "plotmint",
    title: "PlotMint — Movie Platform & Native Android App",
    description: "High-performance movie discovery, personalized recommendation, and social streaming platform built with an asynchronous Python & FastAPI backend, Supabase PostgreSQL database, and Redis caching. Along with the modern Next.js responsive web application, includes a dedicated native Android mobile application (built with Expo / React Native) featuring gesture navigation, offline watchlists, and instant trailer playback.",
    category: "Full Stack",
    screenshots: [
      { url: "/shockme.vercel.app_20260814_114537/hero_desktop.png", alt: "PlotMint — Movie Platform Web View" },
      { url: "/shockme.vercel.app_20260814_114537/hero_mobile.png", alt: "PlotMint — Native Android App & Mobile View" }
    ],
    year: "2026",
    tags: ["Python", "FastAPI", "Supabase", "PostgreSQL", "Android App (APK)", "React Native", "Redis", "Next.js"],
    link: "https://shockme.vercel.app/",
    featured: true
  },
  {
    id: "snippetsx",
    title: "SnippetsX",
    description: "Real-time collaborative code editor used by 10K+ developers every month. A custom Operational Transformation engine syncs live cursors in under 10ms, and code in 40+ languages runs inside isolated Docker sandboxes with output streamed to every collaborator. Ships with team workspaces, RBAC, expiring and burn-on-view links, an embeddable widget and a REST API.",
    category: "SaaS",
    screenshots: [
      { url: "/shots/snippetsx-home.webp", alt: "SnippetsX homepage: Code moves better together" },
      { url: "/shots/snippetsx-features.webp", alt: "SnippetsX features page" },
      { url: "/shots/snippetsx-how.webp", alt: "SnippetsX how-it-works page" },
      { url: "/shots/snippetsx-explore.webp", alt: "SnippetsX public snippet explorer" },
      { url: "/shots/snippetsx-mobile.webp", alt: "SnippetsX on mobile" }
    ],
    year: "2025",
    tags: ["Real-time Collaboration", "Code Execution", "WebSockets", "Docker", "Redis", "PostgreSQL"],
    link: "https://snippetsx.com",
    featured: true,
    highlight: "10K+ monthly active users",
    features: ["Live multiplayer editing with sub-10ms OT sync", "Sandboxed execution for 40+ languages", "Team workspaces with role-based access", "Expiring, private and burn-on-view links", "Embeddable widget and REST API"],
  },
  {
    id: "tomatoai",
    title: "TomatoAI",
    description: "AI platform with user accounts and a multi-agent assistant that chats with every top model in one place. Includes a 440+ tool AI directory, a web scraper, resume analyser, prompt generator, content tools and a library of n8n automation templates, all server-rendered in Next.js for SEO.",
    category: "AI Tools",
    video: "/ai-tools/ai-tools.mp4",
    screenshots: [
      { url: "/shots/tomatoai-home.webp", alt: "TomatoAI homepage: Everything AI, without the 47 open tabs" },
      { url: "/shots/tomatoai-tools.webp", alt: "TomatoAI AI tools directory" },
      { url: "/shots/tomatoai-prompt.webp", alt: "TomatoAI prompt generator" },
      { url: "/shots/tomatoai-n8n.webp", alt: "TomatoAI n8n automation templates" },
      { url: "/shots/tomatoai-mobile.webp", alt: "TomatoAI on mobile" }
    ],
    year: "2025",
    tags: ["AI", "LLM APIs", "Automation", "Next.js", "TypeScript", "Node.js"],
    link: "https://tomatoai.in",
    featured: true,
    highlight: "AI Platform",
    features: ["User accounts, guest sessions and chat history", "Multi-agent assistant across top LLMs", "Web scraper and resume analyser", "Prompt generator and content tools", "Directory of 440+ AI tools and n8n templates"],
  },
  {
    id: "awasdhara",
    title: "Awasdhara",
    description: "Real estate platform with a complete CRM behind it: lead pipeline, an associate network tree with commission tracking, an interactive plot inventory map, EMI plans and verified listings for buyers and investors.",
    category: "Real Estate",
    screenshots: [
      { url: "/shots/awasdhara-home.webp", alt: "Awasdhara homepage" },
      { url: "/shots/awasdhara-interactive.webp", alt: "Awasdhara interactive plot inventory map" },
      { url: "/shots/awasdhara-mlm.webp", alt: "Awasdhara associate network and commission plan" },
      { url: "/shots/awasdhara-projects.webp", alt: "Awasdhara featured developments" },
      { url: "/shots/awasdhara-mobile.webp", alt: "Awasdhara on mobile" }
    ],
    year: "2025",
    tags: ["Real Estate", "Next.js", "Lead Generation", "MongoDB"],
    link: "https://awasdhara.com",
    featured: true,
    highlight: "Full CRM",
    features: ["Lead pipeline and customer CRM", "Associate network tree with commissions", "Interactive block-by-block plot map", "EMI plans and booking flows", "Verified project listings"],
  },
  {
    id: "twofloww",
    title: "TwoFloww",
    description: "My freelance software agency. TwoFloww designs and builds websites, apps, UI/UX and AI-powered products for startups and growing businesses, with SEO-first builds and published case studies.",
    category: "Web Development",
    screenshots: [
      { url: "/shots/twofloww-home.webp", alt: "TwoFloww homepage: Building Digital Excellence the Agile Way" },
      { url: "/shots/twofloww-services.webp", alt: "TwoFloww services page" },
      { url: "/shots/twofloww-cases.webp", alt: "TwoFloww case studies" },
      { url: "/shots/twofloww-about.webp", alt: "TwoFloww about page" },
      { url: "/shots/twofloww-mobile.webp", alt: "TwoFloww on mobile" }
    ],
    year: "2025",
    tags: ["Next.js", "React", "Flutter", "SEO"],
    link: "https://www.twofloww.in",
    featured: true,
    highlight: "Freelance Agency",
    features: ["Web and mobile app development", "UI/UX design systems", "AI and machine-learning solutions", "SEO-first builds", "Published client case studies"],
  },
  {
    id: "learning-management-system",
    title: "Learning Management System (LMS)",
    description: "Four-role EdTech platform (Admin, Instructor, Student, Examiner) with JWT-protected routes, role-based access control (RBAC) and Stripe course payments. Comprehensive learning management system with interactive courses, detailed assessments, certifications, and student progress tracking for seamless educational experiences.",
    category: "Full Stack",
    video: "/lms/lms.mp4",
    screenshots: [
      { url: "/lms/Screenshot 2025-05-27 131624.png", alt: "Learning management system dashboard" }
    ],
    year: "2025",
    tags: ["Education", "React", "Node.js", "MongoDB", "JWT", "Stripe"]
  },
  {
    id: "real-estate-marketplace",
    title: "Real Estate Marketplace",
    description: "Property portal with separate admin, seller and buyer dashboards and multi-parameter search on indexed MongoDB queries. Built a comprehensive real estate marketplace with advanced filtering by location, price, property type, and amenities. Implemented efficient database queries and real-time property listings for seamless browsing experience.",
    category: "Web Development",
    video: "/real-estate/real-estate.mp4",
    screenshots: [
      { url: "/ss-3.png", alt: "Real estate marketplace property listings" }
    ],
    year: "2025",
    tags: ["Real Estate", "React", "Node.js", "MongoDB", "Express"]
  },
  {
    id: "restaurant-ordering-app",
    title: "Restaurant Ordering App",
    description: "A sleek restaurant application with Lenis smooth scrolling, online ordering, and reservation management for an enhanced dining experience.",
    category: "Restaurant",
    video: "/restro-1/restro-1.mp4",
    screenshots: [
      { url: "/restro-1/restro-1.png", alt: "Restaurant website with online menu and ordering" }
    ],
    year: "2025",
    tags: ["Restaurant", "Lenis", "React"]
  },
  {
    id: "ecommerce-website",
    title: "E-commerce Website",
    description: "A robust e-commerce platform featuring product catalogs, secure user authentication, and integrated payment gateways for smooth transactions.",
    category: "Web Development",
    video: "/ecommerce/ecommerce.mp4",
    screenshots: [
      { url: "/ss-1.png", alt: "E-commerce website storefront" }
    ],
    year: "2023",
    tags: ["E-commerce", "Payment", "React"]
  },
  {
    id: "employee-management-system",
    title: "Employee Management System",
    description: "Employee management web app with separate admin and employee portals: searchable staff records, departments, task assignment and profile management.",
    category: "Web Development",
    video: "/employee/employee.mp4",
    screenshots: [
      { url: "/emp/Screenshot 2025-05-29 122724.png", alt: "Employee management system login screen with admin and employee roles" }
    ],
    year: "2025",
    tags: ["React", "TypeScript", "Tailwind CSS", "Role-based Access", "HR Dashboard"]
  },
  {
    id: "restaurant-reservation-system",
    title: "Restaurant Reservation System",
    description: "A user-friendly reservation system for restaurants, leveraging Lenis for smooth UI transitions and efficient booking management.",
    category: "Restaurant",
    video: "/restro-2/restro-2.mp4",
    screenshots: [
      { url: "/restro-2/restro-2.png", alt: "Restaurant table reservation system" }
    ],
    year: "2025",
    tags: ["Restaurant", "Reservations", "Lenis"]
  },
  {
    id: "type-riser",
    title: "TypeRiser",
    description: "Typing speed test that measures words per minute and accuracy, with word-count and timed modes from 15 to 120 seconds.",
    category: "EdTech",
    video: "/type-riser/type-riser.mp4",
    screenshots: [
      { url: "/type-riser/type-riser.png", alt: "TypeRiser typing speed test with timer and word modes" }
    ],
    year: "2025",
    tags: ["React", "Typing Test", "WPM", "EdTech"],
    link: "https://typing-riser.vercel.app/"
  }
];
