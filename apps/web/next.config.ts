import type { NextConfig } from "next"

// SEO-10: scoped to what the app actually loads — the YouTube IFrame Player
// API (components/watch-view.tsx) and its thumbnails — not a generic
// boilerplate policy. 'unsafe-inline' stays: the app ships inline JSON-LD
// <script> tags on most pages and there's no nonce plumbing to replace it
// with; a nonce-based CSP is a bigger change than this ticket's scope.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://i.ytimg.com https://yt3.ggpht.com https://*.googleusercontent.com",
  "font-src 'self' data:",
  "frame-src https://www.youtube.com",
  "connect-src 'self' https://vitals.vercel-insights.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ")

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  images: {
    // YouTube Data API serves all thumbnails from i.ytimg.com. Allowing it lets
    // next/image proxy + resize + re-encode them (AVIF/WebP) instead of us
    // shipping full-size JPEGs straight from YouTube.
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
    formats: ["image/avif", "image/webp"],
  },
  // Tree-shake lucide's barrel so only the icons actually used are bundled.
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ]
  },
}

export default nextConfig
