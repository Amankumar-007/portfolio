import type { SeoEntry } from "./seo";

/**
 * Long-form content for /services/[slug]. Each page answers one search intent.
 * Keep claims to work that can be seen in the projects; no invented prices or results.
 */
export interface ServicePage {
  slug: string;
  seo: SeoEntry;
  /** Page heading; "\n" forces a line break */
  heading: string;
  /** Direct, quotable answer shown first: what this is, who does it, with what */
  answer: string;
  useCases: { title: string; text: string }[];
  approach: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
  /** Project ids that prove the service */
  projects: string[];
  /** Related blog post ids */
  posts: string[];
}

export const servicePages: ServicePage[] = [
  {
    slug: "full-stack-development",
    seo: {
      title: "Full Stack Web Development Services | Aman Kumar",
      description:
        "Hire a freelance full stack developer in India for Next.js, React, Node.js and FastAPI web apps. One engineer from database to UI, by the creator of SnippetsX.",
      keywords: ["full stack web development services", "hire full stack developer", "freelance full stack developer India", "Next.js development services", "React developer for hire", "Node.js API development", "FastAPI developer", "MVP development", "web app development India", "MERN stack developer"],
    },
    heading: "Full Stack\nDevelopment.",
    answer:
      "Full stack development means one engineer builds the whole web app: the database, the API and the interface. Aman Kumar does this with Next.js, React, TypeScript, Node.js, Python FastAPI, PostgreSQL and MongoDB, for startups that need an MVP and teams that need an extra pair of hands.",
    useCases: [
      { title: "MVPs for startups", text: "The smallest version of your product that real users can sign up for, use and pay for." },
      { title: "Web app rebuilds", text: "Moving a slow or hard-to-change app to a modern Next.js and TypeScript codebase, one part at a time." },
      { title: "APIs and back ends", text: "REST APIs in Node.js or FastAPI with authentication, validation, caching and clear documentation." },
      { title: "New features", text: "Adding dashboards, search, payments or roles to a product you already have." },
    ],
    approach: [
      { title: "Data model first", text: "Tables, relations and indexes are settled before the UI. It's the part that is hardest to change later." },
      { title: "Typed from end to end", text: "TypeScript on the front end and typed schemas on the API, so mistakes surface while coding and not in production." },
      { title: "Fast by default", text: "Server rendering, image optimisation and caching go in from the start, not as a clean-up at the end." },
    ],
    faqs: [
      { q: "What does a full stack developer do?", a: "A full stack developer builds both sides of a web app: the interface people see and the server, database and APIs behind it. One person owning both means fewer hand-offs and faster decisions." },
      { q: "Which stack do you use for a new web app?", a: "Usually Next.js with TypeScript on the front end, Node.js or Python FastAPI on the back end, and PostgreSQL for data. MongoDB, Redis, Docker and AWS come in when the product needs them." },
      { q: "Should I choose Next.js or plain React?", a: "Choose Next.js if the pages need to rank on Google or load quickly on first visit, because it renders on the server. Plain React is fine for internal tools behind a login." },
      { q: "Can you work with my existing team?", a: "Yes. I work through pull requests, code review and small releases, the same way I do in my full-time engineering role." },
    ],
    projects: ["snippetsx", "plotmint", "real-estate-marketplace"],
    posts: ["fullstack-in-production-ninepages", "building-snippetsx"],
  },
  {
    slug: "ai-llm-integration",
    seo: {
      title: "AI & LLM Integration Services, RAG, Agents | Aman Kumar",
      description:
        "Add AI chat, RAG and tool-calling agents to your product with OpenAI and Claude APIs. AI integration by Aman Kumar, the developer who built TomatoAI.",
      keywords: ["AI integration services", "LLM integration", "hire AI developer India", "RAG development", "AI agent development", "AI chatbot development", "OpenAI API integration", "Claude API integration", "generative AI developer", "custom AI assistant"],
    },
    heading: "AI & LLM\nIntegration.",
    answer:
      "AI and LLM integration means adding language-model features, such as chat, document search and agents, to a real product. Aman Kumar builds these with the OpenAI and Claude APIs, embeddings and tool calling, and runs his own AI platform, TomatoAI.",
    useCases: [
      { title: "Chat over your documents", text: "Retrieval-augmented generation (RAG) that answers from your files and shows where each answer came from." },
      { title: "AI agents", text: "Assistants that call your APIs and tools to finish a task, with limits on what they may do." },
      { title: "Smart features", text: "Summaries, classification, extraction and drafting built into screens your users already know." },
      { title: "Support assistants", text: "A chatbot trained on your help content that hands over to a person when it isn't sure." },
    ],
    approach: [
      { title: "Start with test questions", text: "A small set of real questions and expected answers comes first, so every prompt or model change can be measured." },
      { title: "Plan for failure", text: "Models time out and hit rate limits. Retries, fallbacks between providers and streaming keep the product usable when they do." },
      { title: "Watch the cost", text: "Caching, shorter context and the smallest model that passes the tests keep the monthly bill predictable." },
    ],
    faqs: [
      { q: "What is RAG and when do I need it?", a: "RAG (retrieval-augmented generation) finds relevant passages in your own data and gives them to the model before it answers. You need it when answers must come from your documents rather than the model's general knowledge." },
      { q: "Do I need to train my own AI model?", a: "Almost never. Most products do well with an existing model plus good prompts, retrieval and tool calling. Fine-tuning is worth a look only after those stop improving your test results." },
      { q: "OpenAI or Claude: which should I use?", a: "Both work well, and the best choice depends on your task, so I test them on your own examples. I also keep the integration provider-neutral so you can switch later." },
      { q: "How do you stop an AI assistant from making things up?", a: "You can't remove the risk fully, but you can cut it: answer only from retrieved sources, show citations, let the assistant say it doesn't know, and test against known questions before release." },
    ],
    projects: ["tomatoai"],
    posts: ["building-tomatoai"],
  },
  {
    slug: "real-time-systems",
    seo: {
      title: "Real-Time App Development with WebSockets | Aman Kumar",
      description:
        "Live collaboration, presence, chat and dashboards over WebSockets, by the engineer behind SnippetsX, a real-time code editor used by 10K+ developers monthly.",
      keywords: ["real-time app development", "WebSocket developer", "collaborative editor development", "live collaboration software", "operational transformation", "Socket development Node.js", "real-time dashboard development", "multiplayer web app", "live chat development"],
    },
    heading: "Real-Time\nSystems.",
    answer:
      "A real-time system pushes changes to every connected user the moment they happen, without a page refresh. Aman Kumar builds them with WebSockets, Redis and Node.js, and created SnippetsX, a collaborative code editor with live cursors and sub-10ms sync.",
    useCases: [
      { title: "Collaborative editing", text: "Several people in one document, board or form, with live cursors and no lost changes." },
      { title: "Live dashboards", text: "Orders, metrics or device data that update on screen as they arrive." },
      { title: "Chat and presence", text: "Messages, typing indicators and who's-online status inside your product." },
      { title: "Interactive sessions", text: "Interview rooms, classrooms and shared workspaces where everyone sees the same thing." },
    ],
    approach: [
      { title: "Conflicts handled properly", text: "When two people edit the same line, Operational Transformation merges both changes so neither is lost." },
      { title: "Built for bad networks", text: "Phones drop connections. Clients reconnect, catch up on what they missed and carry on." },
      { title: "Ready for more servers", text: "Redis pub/sub links the server instances, so users on different machines still share one session." },
    ],
    faqs: [
      { q: "WebSockets or polling: which do I need?", a: "Use WebSockets when updates must appear within a second or users send changes too, such as chat or shared editing. Polling every 30 seconds or so is simpler and fine for slow-changing data." },
      { q: "What is Operational Transformation?", a: "Operational Transformation (OT) is a method for merging edits made at the same time by different people. Each edit is adjusted against the others, so every screen ends with the same text." },
      { q: "Can you add real-time features to an existing app?", a: "Yes. The usual route is a small WebSocket service beside your current back end, starting with one screen, so the rest of the app stays untouched." },
      { q: "How do you run untrusted code safely?", a: "SnippetsX runs user code in isolated Docker containers with limits on time and resources, and streams the output back to everyone in the session." },
    ],
    projects: ["snippetsx"],
    posts: ["building-snippetsx"],
  },
  {
    slug: "saas-crm-platforms",
    seo: {
      title: "SaaS & Custom CRM Development Services | Aman Kumar",
      description:
        "Custom CRM and SaaS development in India: lead pipelines, dashboards, role-based access, Stripe billing and EMI plans. By the developer of the Awasdhara CRM.",
      keywords: ["SaaS development services", "custom CRM development", "CRM developer India", "real estate CRM development", "admin dashboard development", "SaaS MVP development", "Stripe integration developer", "role-based access control", "lead management software", "SaaS developer India"],
    },
    heading: "SaaS & CRM\nPlatforms.",
    answer:
      "A custom SaaS or CRM platform gives your business software shaped around how it works: your pipeline, your roles and your billing. Aman Kumar builds them with Next.js, MongoDB or PostgreSQL and Stripe, including the Awasdhara real estate CRM.",
    useCases: [
      { title: "Real estate CRM", text: "Leads, site visits, plot inventory, EMI plans and associate commissions in one place." },
      { title: "SaaS products", text: "Accounts, teams, subscriptions and an admin panel, ready for your first customers." },
      { title: "Internal dashboards", text: "One screen to replace the spreadsheets your team passes around." },
      { title: "Learning platforms", text: "Courses, exams, certificates and payments with separate student and instructor areas." },
    ],
    approach: [
      { title: "Roles before screens", text: "Who may see and change what is agreed first, and enforced on the server as well as hidden in the interface." },
      { title: "Follow the real workflow", text: "The pipeline copies the steps your team already takes, so people use it from the first week." },
      { title: "Your data stays yours", text: "Exports, backups and a readable schema mean you're never locked in." },
    ],
    faqs: [
      { q: "Should I build a custom CRM or buy one?", a: "Buy one if your sales process is standard. Build one when your process is unusual, such as plot inventory with EMI plans and associate commissions, and you'd spend more bending an off-the-shelf tool to fit." },
      { q: "What should a SaaS MVP include?", a: "Sign-up, the one feature people will pay for, billing and a basic admin panel. Most other things can wait until customers ask for them." },
      { q: "Which payment options can you integrate?", a: "I've built Stripe course payments and checkout flows, plus EMI plan and booking flows for real estate. Other gateways with a documented API follow the same pattern." },
      { q: "Can you move our data from spreadsheets?", a: "Yes. I write an import that checks and cleans the rows, run it on a copy first, and go live once you've confirmed the numbers match." },
    ],
    projects: ["awasdhara", "learning-management-system", "employee-management-system"],
    posts: ["11-months-at-startupcoaching"],
  },
  {
    slug: "scraping-automation",
    seo: {
      title: "Web Scraping & n8n Automation Services | Aman Kumar",
      description:
        "Python web scrapers, data pipelines and n8n workflow automation by Aman Kumar. Collect clean data and take repetitive work off your team's plate.",
      keywords: ["web scraping services", "Python web scraping developer", "n8n automation expert", "n8n developer India", "workflow automation services", "data extraction services", "business process automation", "Zapier alternative", "data pipeline development"],
    },
    heading: "Scraping &\nAutomation.",
    answer:
      "Web scraping collects public data from websites automatically, and workflow automation moves data between your tools without copy and paste. Aman Kumar builds both with Python, FastAPI and n8n, and ships a scraper and n8n templates inside TomatoAI.",
    useCases: [
      { title: "Market and price data", text: "Product, price or listing data collected on a schedule and saved in a format you can use." },
      { title: "Lead routing", text: "New enquiries checked, tagged and sent to your CRM, sheet or chat within moments." },
      { title: "Reports on autopilot", text: "Numbers pulled from several tools and delivered as one weekly summary." },
      { title: "AI-assisted workflows", text: "n8n flows where a language model sorts, summarises or drafts, and a person approves." },
    ],
    approach: [
      { title: "Check the rules first", text: "Official APIs come before scraping, and site terms, robots rules and personal-data law are reviewed up front." },
      { title: "Expect pages to change", text: "Layouts change without warning. Checks on the output raise an alert before bad data reaches you." },
      { title: "Hand over something you can run", text: "Workflows are documented, and n8n can be self-hosted so you control the data and the cost." },
    ],
    faqs: [
      { q: "Is web scraping legal?", a: "It depends on the site, the data and your country. Public, non-personal data is lower risk; personal data, logins and copyrighted content are higher risk. I check site terms first, and you should get legal advice for sensitive cases." },
      { q: "What is n8n?", a: "n8n is a workflow automation tool that connects apps and APIs, similar to Zapier. You can host it yourself, which keeps data in your control and avoids paying for each task." },
      { q: "n8n or custom Python: which is better?", a: "Use n8n when you're connecting tools that already have integrations and want to edit the flow yourself. Use Python for heavy scraping, complex logic or large volumes. Many projects use both." },
      { q: "What format will the data arrive in?", a: "Whatever your team uses: CSV, Google Sheets, a database, or an API endpoint your own app can call." },
    ],
    projects: ["tomatoai"],
    posts: ["building-tomatoai"],
  },
  {
    slug: "websites-seo",
    seo: {
      title: "SEO-Friendly Website Development in Next.js | Aman Kumar",
      description:
        "Fast Next.js websites with technical SEO, structured data and Core Web Vitals built in, ready for Google and AI search. By freelance developer Aman Kumar.",
      keywords: ["SEO friendly website development", "Next.js website developer", "technical SEO services", "Core Web Vitals optimisation", "business website development India", "landing page development", "answer engine optimization", "generative engine optimization", "structured data schema markup", "website developer Delhi"],
    },
    heading: "Websites\n& SEO.",
    answer:
      "An SEO-friendly website loads fast, gives every topic its own page and is easy for search engines and AI assistants to read. Aman Kumar builds these in Next.js, with technical SEO, structured data and Core Web Vitals handled during the build.",
    useCases: [
      { title: "Business websites", text: "A clear, quick site that explains what you do and turns visitors into enquiries." },
      { title: "Landing pages", text: "One page for one offer, built to load quickly on mobile data." },
      { title: "Technical SEO fixes", text: "Duplicate pages, missing metadata, broken redirects and slow templates found and repaired." },
      { title: "Restaurant and booking sites", text: "Digital menus, online ordering and table reservations." },
    ],
    approach: [
      { title: "One page, one question", text: "Each page answers a single search intent, so your own pages don't compete with each other." },
      { title: "Readable by machines", text: "Server-rendered HTML, clean headings, schema.org markup and a sitemap help Google and AI engines understand the content." },
      { title: "Speed is part of the design", text: "Images, fonts and scripts are budgeted from the first layout, which protects Core Web Vitals." },
    ],
    faqs: [
      { q: "How long does SEO take to work?", a: "Technical fixes can show up within weeks of Google re-crawling the site. Ranking for competitive terms usually takes months, and depends on your content and on other sites linking to you." },
      { q: "Can you guarantee a number one ranking?", a: "No, and nobody honestly can, because Google decides. What I can do is remove technical blockers, build pages that match what people search for, and measure the results in Search Console." },
      { q: "What are AEO and GEO?", a: "Answer engine optimisation (AEO) and generative engine optimisation (GEO) mean making content easy for assistants such as ChatGPT, Perplexity and Google AI Overviews to quote: direct answers, clear facts and crawlable pages." },
      { q: "Is Next.js good for SEO?", a: "Yes. Next.js sends finished HTML from the server, so crawlers see the content straight away, and it has built-in tools for metadata, sitemaps and image optimisation." },
    ],
    projects: ["twofloww", "restaurant-ordering-app"],
    posts: [],
  },
];

export const getServicePage = (slug: string) => servicePages.find((s) => s.slug === slug);
