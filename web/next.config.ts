import type { NextConfig } from "next";

/**
 * Browser security headers (security audit 2026-12-13, SEC-09).
 *
 * ENFORCED now, because none of them can break a page:
 *  - frame-ancestors 'none' + X-Frame-Options DENY: no other site can frame
 *    /login or /delete-account (clickjacking). The certificate pictures are
 *    srcdoc frames made BY the page, not framings of it, so they still draw.
 *  - base-uri / object-src / form-action: no injected <base>, no plugins, and
 *    forms post only to this site (the gate form posts to /api/unlock).
 *  - Referrer-Policy: the token pages (/u/…, /registry/…, /e/…) never send
 *    their full address to another site.
 *  - nosniff and a Permissions-Policy that turns off camera, microphone,
 *    location and payment, which the site never uses.
 *
 * REPORT-ONLY for now: the full script/connect/image policy. Next.js renders
 * inline scripts, and the certificate frames inherit the page's policy, so it
 * is watched in the browser console on a preview first and switched to
 * enforced once it is quiet (owner GO; see the 2026-12-16 security report).
 */
const SUPABASE = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPABASE_WS = SUPABASE.replace(/^https:/, "wss:");
const isDev = process.env.NODE_ENV !== "production";

const enforced = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const reportOnly = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: https:",
  `connect-src 'self'${SUPABASE ? ` ${SUPABASE} ${SUPABASE_WS}` : ""}${isDev ? " ws:" : ""}`,
  "frame-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: enforced },
  { key: "Content-Security-Policy-Report-Only", value: reportOnly },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  // The web app is self-contained under /web (it does not import from ../shared),
  // so pin the workspace root to this directory. This keeps file tracing correct
  // and avoids "turbopack root is outside the Root Directory" when the Vercel
  // project Root Directory is set to `web/`.
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
