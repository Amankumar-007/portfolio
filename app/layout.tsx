import "./globals.css";
import "./performance.css";
import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import Script from "next/script";
import { MotionProviders } from "@/components/motion/providers";
import { LazyChat } from "@/components/ui/chat-lazy";
import ModernNavbar from "@/components/ModernNavbar";
import { StructuredData } from "@/components/structured-data";
import { SITE_URL } from "@/data/profile";

// Only the weights the site uses (was 7): smaller font payload, faster first paint
const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  preload: true,
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

// Site-wide defaults only. Canonical, Open Graph and keywords come from each page (lib/seo.ts),
// so a route can never inherit the homepage's canonical by accident.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Aman Kumar | Full Stack Engineer & AI Developer, India", template: "%s" },
  description: "Aman Kumar is a full stack engineer in Delhi, India, building SaaS and AI products.",
  applicationName: "Aman Kumar",
  authors: [{ name: "Aman Kumar", url: `${SITE_URL}/about` }],
  creator: "Aman Kumar",
  publisher: "Aman Kumar",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  themeColor: "#EB4A2B",
  appleWebApp: { capable: true, title: "Aman Kumar", statusBarStyle: "default" },
  formatDetection: { email: false, telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
  },
  other: { "geo.region": "IN-DL", "geo.placename": "Delhi" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <StructuredData />
        {/* Without JavaScript nothing would trigger the scroll reveals: show everything */}
        <noscript>
          <style>{`.rv, .rv-item, .rv-draw > * { opacity: 1 !important } .rv-word, .rv-bar > * { transform: none !important }`}</style>
        </noscript>
      </head>

      <body className={`${poppins.variable} font-poppins`}>
        <MotionProviders>
          <ModernNavbar />
          {children}
          <LazyChat />
        </MotionProviders>

        {/* Google Analytics (~185 KB of script) waits until the page is loaded and idle.
            Live site only, so local and preview visits stay out of the stats. */}
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            if (/(^|\\.)amankumarr\\.in$/.test(location.hostname)) {
              window.dataLayer = window.dataLayer || [];
              window.gtag = function(){dataLayer.push(arguments);};
              gtag('js', new Date());
              gtag('config', 'G-ELW5X4DQ5Q');
              var s = document.createElement('script');
              s.async = true;
              s.src = 'https://www.googletagmanager.com/gtag/js?id=G-ELW5X4DQ5Q';
              document.head.appendChild(s);
            }
          `}
        </Script>
      </body>
    </html>
  );
}