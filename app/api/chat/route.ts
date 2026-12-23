import { NextResponse } from "next/server";

interface ResponseTemplate {
  patterns: string[];
  responses: string[];
}

// Knowledge base for the AI assistant
const knowledge: { [key: string]: ResponseTemplate } = {
  skills: {
    patterns: ["skill", "what can you do", "what can he do", "capabilities", "expertise", "what do you know", "stack", "tech", "tool", "technology", "technologies", "language", "framework", "python", "fastapi", "react", "next.js", "nextjs", "node"],
    responses: [
      "Aman Kumar is a **Full Stack & SaaS Specialist** with extensive experience in modern web and mobile technologies.\n\n**Core Technical Stack:**\n• **Backend & AI:** Python, FastAPI, LLMs & AI Agents, Node.js, Express.js, REST APIs\n• **Frontend & Mobile:** Next.js (App Router), React, React Native / Expo (Android), TypeScript, Tailwind CSS\n• **Databases & Cloud:** Supabase, PostgreSQL, MongoDB, Redis, AWS, Docker\n\n[Explore All Skills & Tools](/skills)",
      "Aman specializes in building scalable end-to-end SaaS applications, Python/FastAPI microservices, native Android apps, and high-throughput web apps.\n\n[View Full Tech Stack](/skills)"
    ]
  },
  projects: {
    patterns: ["project", "portfolio", "work", "example", "showcase", "built", "created", "app", "plotmint", "movie", "snippetsx", "tomatoai", "awasdhara", "twofloww"],
    responses: [
      "Aman has engineered and shipped several high-impact production SaaS platforms, AI tools, and mobile applications:\n\n• **PlotMint:** Movie recommendation platform & native Android app powered by Python, FastAPI, and Supabase PostgreSQL\n• **TomatoAI:** All-in-one AI tools platform for creative generation & workflows\n• **SnippetsX:** Real-time collaborative code editor with live syntax sharing\n• **Awasdhara:** Real estate & land investment platform with smart filters\n• **TwoFloww:** Digital agency web platform & software architecture\n\n[Explore Projects Directory](/projects)",
      "Aman's portfolio includes full-stack Python/FastAPI platforms, native Android applications, real-time collaborative editors, and AI productivity platforms.\n\n[View All Featured Projects](/projects)"
    ]
  },
  services: {
    patterns: ["service", "services", "offer", "help me", "build me", "can he build", "price", "pricing", "cost", "charge", "rate", "budget", "quote"],
    responses: [
      "Aman offers six services:\n\n• [Full Stack Development](/services/full-stack-development)\n• [AI & LLM Integration](/services/ai-llm-integration)\n• [Real-time Systems](/services/real-time-systems)\n• [SaaS & CRM Platforms](/services/saas-crm-platforms)\n• [Scraping & Automation](/services/scraping-automation)\n• [Websites & SEO](/services/websites-seo)\n\nCost depends on the scope, so the quickest way to get a quote is to [send a few lines about your project](/contact)."
    ]
  },
  contact: {
    patterns: ["contact", "reach", "hire", "email", "phone", "message", "get in touch", "connect", "call", "freelance", "available", "availability", "open to", "new work", "work with", "work together"],
    responses: [
      "Looking to hire Aman or collaborate on a project?\n\n• **Services:** Full-stack SaaS builds, custom web apps, API architecture, frontend redesigns\n• **Availability:** Freelance contracts, project engagements, and full-time roles\n• **Response Time:** Typically within 24 hours!\n\n[Send a Message to Aman](/contact)",
      "The best way to reach Aman is through the interactive contact form on this site. He's always open to discussing innovative project ideas.\n\n[Go to Contact Form](/contact)"
    ]
  },
  experience: {
    patterns: ["experience", "career", "background", "history", "worked", "work at", "job", "role", "company", "employer", "startupcoaching", "ninepages"],
    responses: [
      "Aman brings solid industry experience in full-stack engineering and software deployment:\n\n• **StartupCoaching** *(Oct 2025 - Present)* — Full Stack Engineer building web applications, database schemas, and dashboards.\n• **Ninepages Techsolutions** *(Jun 2024 - Oct 2025)* — Full Stack Engineer (1.5 yrs) delivering client platforms end-to-end.\n• **Learn2Earn** *(2023 - 2024)* — Full Stack Developer Intensive Training & Code Reviews.\n\n[View Full Career & Experience](/career)",
      "Aman's experience covers database schema design, RESTful API development, state management, and modern React frontends.\n\n[Check Career Experience Page](/career)"
    ]
  },
  about: {
    patterns: ["about aman", "about him", "who is aman", "who is he", "who are you", "bio", "personal", "where is he", "based", "located", "location"],
    responses: [
      "Aman Kumar is a **Full Stack Engineer based in India** dedicated to transforming complex client ideas into fast, production-ready SaaS products.\n\nHe specializes in clean code, modern UI/UX aesthetics, scalable backend APIs, and performance optimization.\n\n[Read Full Bio on About Page](/about)"
    ]
  },
  thoughts: {
    patterns: ["thoughts", "blog", "articles", "writings", "design thoughts", "posts"],
    responses: [
      "Aman writes technical articles covering full-stack architecture, Next.js performance optimizations, and modern web UI/UX patterns.\n\n[Read Design Thoughts & Articles](/thoughts)"
    ]
  },
  roadmap: {
    patterns: ["roadmap", "path", "learning", "journey"],
    responses: [
      "Explore Aman's developer roadmap and technical skill progression over time!\n\n[View Developer Roadmap](/roadmap)"
    ]
  },
  greeting: {
    patterns: ["hi", "hello", "hey", "greetings", "good morning", "good afternoon", "good evening"],
    responses: [
      "Hello! 👋 I'm Aman's AI Assistant. How can I help you today?\n\nFeel free to ask me anything about his work, or jump directly to a page:\n\n[Read About Aman](/about)\n\n[Explore Skills & Tools](/skills)\n\n[View Featured Projects](/projects)\n\n[Check Career Experience](/career)\n\n[Contact / Hire Aman](/contact)",
      "Hi there! Ask me anything about Aman's development skills, projects, or background, or jump directly to any page:\n\n[View Projects Directory](/projects)\n\n[Check Tech Stack & Skills](/skills)\n\n[Send a Message to Aman](/contact)"
    ]
  }
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Whole words only (plus a plural "s"): a plain substring test finds "hi" inside "which" and "this"
const matchers = Object.values(knowledge).map((template) => ({
  template,
  patterns: template.patterns.map((p) => ({
    regex: new RegExp(`(^|[^a-z0-9])${escapeRegex(p)}s?(?![a-z0-9])`, "i"),
    // Longer phrases are more specific: "new work" (contact) beats "work" (projects)
    weight: p.split(" ").length,
  })),
}));
const greeting = knowledge.greeting;

function generateResponse(message: string): string {
  let best: ResponseTemplate | null = null;
  let bestScore = 0;
  for (const { template, patterns } of matchers) {
    const score = patterns.reduce((sum, p) => (p.regex.test(message) ? sum + p.weight : sum), 0);
    // A greeting only wins when nothing else matched ("hi, what has he built?" is a projects question)
    if (score > bestScore || (score > 0 && best === greeting)) {
      best = template;
      bestScore = score;
    }
  }
  if (best) return best.responses[Math.floor(Math.random() * best.responses.length)];

  // Default response if no patterns match
  return "I'm here to help you explore Aman's work! You can ask about his skills, projects, experience, or use these direct links:\n\n• 👉 [About Aman](/about)\n• 👉 [Skills & Tools](/skills)\n• 👉 [Projects Directory](/projects)\n• 👉 [Career Experience](/career)\n• 👉 [Contact Page](/contact)";
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const latestMessage = Array.isArray(body?.messages) ? body.messages[body.messages.length - 1]?.content : undefined;

    if (typeof latestMessage !== "string" || !latestMessage.trim()) {
      return NextResponse.json(
        { error: "A message is required" },
        { status: 400 }
      );
    }

    // Generate a response based on the message
    const response = generateResponse(latestMessage.slice(0, 1000));

    return NextResponse.json({ message: response });

  } catch (error: any) {
    console.error("Error processing chat request:", error);
    return NextResponse.json(
      { error: "An error occurred while processing your request" },
      { status: 500 }
    );
  }
}
