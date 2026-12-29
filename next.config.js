/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optional separate output folder, so a verification build never collides with a running dev server
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.simpleicons.org',
        port: '',
        pathname: '/**',
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    dangerouslyAllowSVG: true,
    unoptimized: process.env.NODE_ENV === 'development',
  },
  experimental: {
    optimizeCss: true,
    // Only include packages proven stable with optimizePackageImports in Next.js 13.5.1
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  reactStrictMode: true,
  swcMinify: true,
  poweredByHeader: false,
  compress: true,
  generateEtags: true,



  async redirects() {
    // Old numbered project URLs -> readable ones. Keep these: search engines and old links still use them.
    const projects = {
      'project-1': 'ecommerce-website',
      'project-2': 'real-estate-marketplace',
      'project-3': 'learning-management-system',
      'project-4': 'employee-management-system',
      'project-5': 'tomatoai',
      'project-6': 'restaurant-ordering-app',
      'project-7': 'restaurant-reservation-system',
      'project-8': 'type-riser',
      'project-9': 'snippetsx',
      'project-10': 'awasdhara',
      'project-11': 'twofloww',
      'project-12': 'plotmint',
    };
    return [
      // One canonical host, so www doesn't compete with the bare domain
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.amankumarr.in' }],
        destination: 'https://amankumarr.in/:path*',
        permanent: true,
      },
      { source: '/projects/featured', destination: '/projects', permanent: true },
      { source: '/blog', destination: '/thoughts', permanent: true },
      ...Object.entries(projects).map(([from, to]) => ({
        source: `/projects/${from}`,
        destination: `/projects/${to}`,
        permanent: true,
      })),
    ];
  },

  // Performance & Security headers
  async headers() {
    return [
      // Static assets — immutable, long cache
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Showreel — a week, so replays and return visits don't download it again
      {
        source: '/:dir(reel|reels)/:file+',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
      },
      // Public images — long cache
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // All pages — security + performance headers
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
}

module.exports = nextConfig