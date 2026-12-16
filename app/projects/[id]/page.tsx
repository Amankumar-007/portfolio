import { ProjectClient } from "./ProjectClient";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjects } from "@/data/projects";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, projectSchema } from "@/lib/schema";

// Sample project data (in a real app, you'd fetch this from an API or database)
const projects = [
  {
    id: "project-1",
    title: "E-commerce Website Redesign",
    description: "Complete redesign of an e-commerce platform focused on improving user experience and conversion rates.",
    category: "UI/UX Design",
    image: "/e-commerce/Screenshot 2025-05-28 125131.png",
    demoUrl: "https://ecommerce-demo.amanr.dev",
    githubUrl: "https://github.com/Amankumar-007/e-commerce-app",
    year: "2023",
    client: "Fashion Retailer Inc.",
    role: "Lead Designer",
    challenge: "The client's existing e-commerce platform was outdated, had poor usability, and was not optimized for mobile devices, resulting in high bounce rates and abandoned carts.",
    solution: "I conducted extensive user research to identify pain points and opportunities. The redesign focused on creating a responsive, intuitive interface with streamlined navigation and checkout process. I also implemented personalized product recommendations and simplified product filtering.",
    results: "The redesign resulted in a 40% increase in mobile conversions, 25% reduction in cart abandonment, and 30% increase in average time spent on the site.",
    gallery: [
      "/e-commerce/Screenshot 2025-05-28 125131.png",
      "/e-commerce/Screenshot 2025-05-28 125139.png",
      "/e-commerce/Screenshot 2025-05-28 125147.png",
      "/e-commerce/Screenshot 2025-05-28 125155.png",
      "/e-commerce/Screenshot 2025-05-28 125205.png",
      "/e-commerce/Screenshot 2025-05-28 125217.png",
      "/e-commerce/Screenshot 2025-05-28 125227.png",
      "/e-commerce/Screenshot 2025-05-28 125247.png"
    ]
  },
  {
    id: "project-2",
    title: "Real estate Mobile App",
    description: "Built a full-featured real estate web application with advanced role-based access control and interactive user interfaces.",
    category: "Full Stack Web App",
    image: "/real-estate/Screenshot 2025-05-28 120529.png",
    demoUrl: "https://realestate-app.amanr.dev",
    githubUrl: "https://github.com/Amankumar-007/real-estate-app",
    year: "2025",
    client: "Capstone Project",
    role: "Full Stack Developer",
    challenge: "The challenge was to build a scalable and interactive real estate platform that supports three types of users — Admin, Owner, and User — with specific permissions and functionalities while ensuring performance, security, and ease of use.",
    solution: "Developed a Full Stack web application with role-based dashboards. Users can like, save, and message owners; owners can post and manage property listings; admins can block/delete users and listings from the frontend. Integrated MongoDB for dynamic data, used Redux for state management, and ensured responsive design using Tailwind CSS.",
    results: "Successfully deployed the app with real-time interactivity, smooth navigation, and clear separation of roles. The project demonstrated practical knowledge of full stack development, including authentication, CRUD operations, and frontend/backend integration, and received positive feedback from mentors and peers.",

    gallery: [
      "/real-estate/Screenshot 2025-05-28 120529.png",
      "/real-estate/Screenshot 2025-05-28 120553.png",
      "/real-estate/Screenshot 2025-05-28 120608.png",
      "/real-estate/Screenshot 2025-05-28 120626.png",
      "/real-estate/Screenshot 2025-05-28 120654.png",
      "/real-estate/Screenshot 2025-05-28 120734.png",
      "/real-estate/Screenshot 2025-05-28 120746.png"
    ]
  },
  {
    id: "project-3",
    title: "Leaarning Management System (LMS)",
    description: "Complete brand identity and platform development for a role-based Learning Management System (LMS), including admin dashboard, course creation tools, student interface, and examiner functionality.",
    category: "Web Application / EdTech",
    image: "/lms/Screenshot 2025-05-27 131624.png",
    demoUrl: "https://lms.amanr.dev",
    githubUrl: "https://github.com/Amankumar-007/Mern-LMS",
    year: "2025",
    client: "Ninepages Techsolutions Pvt. Ltd.",
    role: "Full-Stack Developer & Product Designer",
    challenge: "The goal was to build a comprehensive LMS that supports multiple user roles—Admin, Trainer, Student, and Examiner—each with tailored access, while maintaining security, usability, and scalability.",
    solution: "I designed and developed a full-stack LMS platform with React for the frontend and Node.js/Express with MongoDB on the backend. The system features role-based dashboards, course creation and management, video lectures, downloadable materials, exams, performance tracking, certification, and secure login with authentication context.",
    results: "The LMS is now fully functional and scalable, supporting role-based operations, exam systems, and content delivery. It has been praised for its clean UI/UX, smooth role-switching, and clear navigation. It’s positioned for deployment in educational institutions and freelance training programs.",
    gallery: [

      "/lms/front-poster.png",
      "/lms/Screenshot 2025-05-27 131655.png",
      "/lms/Screenshot 2025-05-27 131711.png",
      "/lms/Screenshot 2025-05-27 131723.png",
      "/lms/Screenshot 2025-05-27 131742.png",
      "/lms/Screenshot 2025-05-27 131756.png",
      "/lms/Screenshot 2025-05-27 131808.png",
      "/lms/Screenshot 2025-05-27 131820.png"
    ]
  },
  {
    id: "project-4",
    title: "Employee Management System",
    description: "Developed a comprehensive employee management system with role-based access, CRUD operations, and a responsive design for efficient HR management.",
    category: "Web Application",
    image: "/emp/Screenshot 2025-05-29 122724.png",
    demoUrl: "https://uber-clone.amanr.dev",
    githubUrl: "https://github.com/Amankumar-007/Staff-Manager",
    year: "2024",
    client: "Personal Project",
    role: "Full Stack Developer",
    challenge: "Creating a scalable ride-hailing platform that handles real-time location tracking, efficient ride matching, and secure payment processing while ensuring a seamless user experience for both riders and drivers.",
    solution: "Implemented a modern tech stack with Next.js for the frontend, Node.js backend, and MongoDB for data storage. Integrated Google Maps API for real-time tracking, WebSocket for live updates, and Stripe for payments. Built separate interfaces for riders and drivers with real-time communication.",
    results: "Successfully deployed a fully functional Uber clone with features like real-time tracking, automated ride matching, and secure payments. The platform demonstrates excellent performance metrics with low latency in real-time updates.",
    gallery: [
      "/emp/Screenshot 2025-05-29 122724.png",
      "/emp/Screenshot 2025-05-29 122734.png",
      "/emp/Screenshot 2025-05-29 122743.png",
      "/emp/Screenshot 2025-05-29 122756.png",
      "/emp/Screenshot 2025-05-29 122804.png",
      "/emp/Screenshot 2025-05-29 122811.png"
    ]
  },
  {
    id: "project-12",
    title: "PlotMint — Movie Discovery Web Platform & Native Android App",
    description: "Full-stack movie discovery, recommendation, and social streaming ecosystem engineered with an async Python & FastAPI backend, Supabase PostgreSQL, Redis caching, a Next.js web application, and a native Android mobile app for cinephiles.",
    category: "Full Stack & Mobile App",
    image: "/shockme.vercel.app_20260814_114537/hero_desktop.png",
    demoUrl: "https://shockme.vercel.app/",
    githubUrl: "https://github.com/Amankumar-007",
    year: "2026",
    client: "Personal Product & Mobile Release",
    role: "Lead Full Stack & Mobile Engineer",
    challenge: "Movie lovers and casual viewers struggle with fragmented streaming recommendations, sluggish catalog discovery, and clunky mobile browsing. The goal was to build a unified cross-platform ecosystem — powered by an ultra-fast Python & FastAPI backend capable of dynamic catalog filtering, complex relational data (user watchlists, custom collections, multi-tiered genres, social feeds, and reviews) with sub-50ms latency — complemented by both a responsive Next.js web platform and a dedicated native Android mobile app for seamless on-the-go viewing.",
    solution: "Engineered a high-throughput Python backend leveraging FastAPI's async runtime, SQLAlchemy ORM, and Pydantic schema validation. Migrated and optimized relational data layers onto Supabase PostgreSQL with specialized B-tree indexing for user collections, ratings, and social interactions, combined with Redis caching and SlowAPI rate limiting to safeguard endpoints. In addition to the Next.js web platform, architected and published the native PlotMint Android App (built with React Native & Expo Router) featuring 60fps gesture-driven navigation, native video trailer playback, offline watchlists, and instant search.",
    results: "Delivered sub-35ms average API response times across discovery endpoints. Packaged and shipped the standalone Android APK (plotmint.apk) alongside the web platform, achieving seamless cross-platform synchronization between web and Android app, zero-latency catalog browsing, and a 45% increase in mobile session engagement.",
    gallery: [
      "/shockme.vercel.app_20260814_114537/hero_desktop.png",
      "/shockme.vercel.app_20260814_114537/hero_mobile.png"
    ],
    technologies: ["Python", "FastAPI", "Supabase PostgreSQL", "Android App (Expo / React Native)", "Redis", "Next.js", "SQLAlchemy", "JWT Authentication", "SlowAPI"]
  },
  {
    id: "project-9",
    title: "SnippetsX",
    description: "A browser-based platform for developers to share, run, and collaborate on code in real time — a modern alternative to Pastebin with a live collaborative editor.",
    category: "SaaS / Developer Tools",
    image: "/snippetsx.com_20260814_114421/hero_desktop.png",
    demoUrl: "https://snippetsx.com",
    githubUrl: "#",
    year: "2025",
    client: "Personal Product",
    role: "Full Stack Engineer",
    challenge: "Developers still fall back on screenshots, ZIP files, and screen-sharing to review or pair-program on code together. The goal was a single browser-based workspace where code could be shared, edited live, and executed instantly — without local setup.",
    solution: "Built a real-time collaborative editor with live cursors and auto-sync, an in-browser execution engine supporting 40+ languages via isolated containers, shareable links with expiry/burn-after-view privacy controls, and team workspaces with permission management for interviewers, teams, and educators.",
    results: "Now used for pair programming, technical interviews, and quick code sharing — replacing screen-share-based interview flows with live-typed, runnable code rooms.",
    gallery: [
      "/snippetsx.com_20260814_114421/hero_desktop.png",
      "/snippetsx.com_20260814_114421/hero_mobile.png"
    ],
    technologies: ["Next.js", "Node.js", "WebSockets", "Monaco Editor", "Docker", "Real-time Sync"]
  },
  {
    id: "project-10",
    title: "Awasdhara",
    description: "A real estate platform focused on residential plots and land investment, built around verified listings, transparent pricing, and installment-based buying.",
    category: "Real Estate",
    image: "/awasdhara.in_20260814_114713/hero_desktop.png",
    demoUrl: "https://awasdhara.in",
    githubUrl: "#",
    year: "2025",
    client: "Real Estate Client",
    role: "Full Stack Developer",
    challenge: "First-time land buyers and investors need to compare verified plots across cities, understand EMI-based buying options, and get in touch with the sales team without friction.",
    solution: "Built property listing pages with location/budget/type filters, an inquiry and callback-request flow that routes leads to the sales team, EMI plan displays for flexible purchasing, and a verified-plots badge system for RERA-ready projects.",
    results: "Gives buyers a clear browse-to-inquiry journey and gives the sales team a steady, structured stream of qualified leads from the site.",
    gallery: [
      "/awasdhara.in_20260814_114713/hero_desktop.png",
      "/awasdhara.in_20260814_114713/hero_mobile.png"
    ],
    technologies: ["Next.js", "React", "Node.js", "MongoDB", "Lead Generation"]
  },
  {
    id: "project-11",
    title: "TwoFloww",
    description: "A software development and digital agency platform offering website & app development, UI/UX design, AI-powered solutions, and SEO-first builds for startups and businesses.",
    category: "Web Development",
    image: "/projects/twofloww-cover.png",
    demoUrl: "https://www.twofloww.in",
    githubUrl: "#",
    year: "2025",
    client: "Digital Agency",
    role: "Full Stack Developer",
    challenge: "Startups and small businesses across India need a single team that can take them from idea to a shipped website, mobile app, or AI-powered product — without stitching together freelancers for design, dev, and SEO separately.",
    solution: "Built the agency's own platform and delivery workflow spanning website & web app development, Flutter-based mobile apps, UI/UX design, AI strategy/custom solutions, and technical SEO — following a clear requirement → design → development → testing → deployment → maintenance process.",
    results: "Positioned as a one-stop delivery partner for startups, small businesses, and enterprises across Delhi NCR and beyond.",
    gallery: [
      "/projects/twofloww-cover.png"
    ],
    technologies: ["Next.js", "React", "Flutter", "Node.js", "SEO"]
  },
  {
    id: "project-5",
    title: "TomatoAI",
    description: "An all-in-one AI tools platform bringing text generation, image generation, AI search, and data tools into a single modern interface.",
    category: "AI Tools",
    image: "/tomatoai.in_20260814_114450/hero_desktop.png",
    demoUrl: "https://tomatoai.in",
    githubUrl: "#",
    year: "2025",
    client: "Personal Project",
    role: "Full Stack Developer",
    challenge: "Build a unified interface for multiple AI capabilities with reliable prompts, guardrails, and cost-optimized inference while keeping UX simple.",
    solution: "Implemented modular tool architecture with rate-limiting, retry logic, and prompt templates. Added history, export, and share features. Optimized inference through batching and caching.",
    results: "Reduced average response latency by 32% and cut inference costs ~18% with caching. Early users reported 2x faster content creation.",
    gallery: [
      "/tomatoai.in_20260814_114450/hero_desktop.png",
      "/tomatoai.in_20260814_114450/hero_mobile.png"
    ]
  },
  {
    id: "project-6",
    title: "Lenis Restaurant App",
    description: "Modern restaurant web app featuring Lenis smooth scrolling, digital menu, online ordering, and table reservations with a delightful micro-interaction rich UI.",
    category: "Restaurant",
    image: "https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg",
    demoUrl: "#",
    githubUrl: "#",
    year: "2025",
    client: "Restaurant Pilot",
    role: "Front-end Developer",
    challenge: "Deliver a high-performance, mobile-first restaurant experience with buttery-smooth scrolling, quick navigation, and a frictionless checkout.",
    solution: "Integrated Lenis for silky scroll behavior, route-based transitions, and skeleton loading. Implemented cart, ordering, and reservation flows with validation and status updates.",
    results: "Time-on-page increased 24% with a 17% improvement in checkout completion during pilot tests.",
    gallery: [
      "https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg",
      "https://images.pexels.com/photos/376464/pexels-photo-376464.jpeg",
      "https://images.pexels.com/photos/6267/menu-restaurant-vintage-table.jpg"
    ]
  }
  ,
  {
    id: "project-7",
    title: "Lenis Restaurant Reservation System",
    description: "A focused reservation platform for restaurants using Lenis for fluid scrolling, real-time slot availability, waitlist management, and SMS/email reminders.",
    category: "Restaurant",
    image: "https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg",
    demoUrl: "#",
    githubUrl: "#",
    year: "2025",
    client: "Hospitality Labs",
    role: "Full Stack Developer",
    challenge: "Streamline booking management while preventing overbooking and ensuring accessibility across devices.",
    solution: "Built reservation flows with time-slot rules, capacity limits, and blackout dates. Added admin dashboard for table management and integrations for notifications.",
    results: "Cut no-show rates by 12% via reminders and improved table utilization in simulated trials.",
    gallery: [
      "https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg",
      "https://images.pexels.com/photos/887827/pexels-photo-887827.jpeg",
      "https://images.pexels.com/photos/2696064/pexels-photo-2696064.jpeg"
    ]
  }
  ,
  {
    id: "project-8",
    title: "Type Riser – Typing Practice App",
    description: "Practice typing with engaging drills, real-time WPM/accuracy metrics, and progression tracks. Includes custom texts, daily streaks, leaderboards, and dark mode.",
    category: "Productivity / EdTech",
    image: "https://images.pexels.com/photos/574073/pexels-photo-574073.jpeg",
    demoUrl: "https://typing-riser.vercel.app/",
    githubUrl: "#",
    year: "2025",
    client: "Personal Project",
    role: "Full Stack Developer",
    challenge: "Build a highly responsive typing experience with precise timing, error detection, and analytics that works smoothly across devices.",
    solution: "Implemented precise keystroke tracking with debounce-free input, per-character accuracy, adjustable difficulty, and lesson packs. Added charts for WPM/accuracy trends and profiles with streaks.",
    results: "Beta testers improved average WPM by 18% over two weeks and reported higher consistency due to focused drills and instant feedback.",
    gallery: [
      "https://images.pexels.com/photos/574073/pexels-photo-574073.jpeg",
      "https://images.pexels.com/photos/3861972/pexels-photo-3861972.jpeg",
      "https://images.pexels.com/photos/4458554/pexels-photo-4458554.jpeg"
    ]
  }
];

export async function generateStaticParams() {
  return projects.map((project) => ({
    id: project.id,
  }));
}

export async function generateMetadata(
  { params }: { params: { id: string } }
): Promise<Metadata> {
  const project = projects.find((p) => p.id === params.id);

  if (!project) {
    return {
      title: "Project Not Found | Aman Kumar",
      description: "The requested project could not be found.",
    };
  }

  const fresh = getAllProjects().find((p) => p.id === project.id);
  const cover = fresh?.screenshots[0]?.url ?? project.image;
  const ogImage = cover.startsWith("http") ? cover : `https://amankumarr.in${cover}`;

  return {
    title: `${project.title} | Aman Kumar`,
    description: `${project.description} Category: ${project.category}. Built by Aman Kumar, Full Stack Developer.`,
    alternates: {
      canonical: `https://amankumarr.in/projects/${project.id}`,
    },
    openGraph: {
      title: `${project.title} — Aman Kumar`,
      description: project.description,
      url: `https://amankumarr.in/projects/${project.id}`,
      images: [
        {
          url: ogImage,
          width: 1440,
          height: 900,
          alt: `${project.title} — Project by Aman Kumar`,
        },
      ],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} | Aman Kumar`,
      description: project.description,
      images: [ogImage],
    },
  };
}

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const caseStudy = projects.find((p) => p.id === params.id);
  if (!caseStudy) notFound();

  const all = getAllProjects();
  const project = all.find((p) => p.id === params.id);
  // Walk the same order as the projects index
  const order = all.map((p) => p.id);
  const nextId = order[(order.indexOf(params.id) + 1) % order.length];
  const next = all.find((p) => p.id === nextId);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Projects", path: "/projects" },
            { name: project?.title ?? caseStudy.title, path: `/projects/${caseStudy.id}` },
          ]),
          ...(project ? [projectSchema(project)] : []),
        ]}
      />
      <ProjectClient
        caseStudy={caseStudy}
        project={project}
        next={next && next.id !== caseStudy.id ? { id: next.id, title: next.title } : undefined}
      />
    </>
  );
}
