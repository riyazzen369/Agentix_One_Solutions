const isDev = process.env.NODE_ENV !== "production";
const SITE_ORIGIN = "https://agentix.stellaragents.in";

/*
  Content-Security-Policy. Everything (fonts, three.js robot, images) is self-hosted and there is no analytics or
  third-party embed, so only 'self' is allowed. Zoho/ZeptoMail are called server-side only and never from the browser.
  script-src keeps 'unsafe-inline' because Next.js streams inline hydration scripts on statically rendered pages; a
  nonce would force every page to render per request. No user content is ever rendered as HTML, which keeps that risk low.
*/
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "media-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // includeSubDomains only covers *.agentix.stellaragents.in (all HTTPS on Vercel). No "preload": preload needs the
  // apex stellaragents.in, which is a separate site this repo does not control.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  // Vercel adds "Access-Control-Allow-Origin: *" to static files by default; pin it to the real domain.
  { key: "Access-Control-Allow-Origin", value: SITE_ORIGIN },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: { inlineCss: true },
  // Any request on a *.vercel.app host (the old agentixonesolutions.vercel.app and deployment URLs) gets a permanent
  // redirect to the real domain with the same path and query. The real domain never matches, so it never redirects.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?<sub>.+)\\.vercel\\.app" }],
        destination: "https://agentix.stellaragents.in/:path*",
        statusCode: 301,
      },
    ];
  },
  async headers() {
    return [
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/(.*)", headers: securityHeaders },
    ];
  },
};
export default nextConfig;
