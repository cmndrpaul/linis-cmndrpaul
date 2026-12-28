import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
// Only our own site may load scripts, send data or show Linis inside another page.
// Next.js and app/layout.tsx use small inline scripts, so those stay allowed. Development tools also need eval and a websocket.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data:", "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`, "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=(), usb=()" },
      ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
    ] },
    // A changed photo needs a new file name, because browsers keep these for a month.
    { source: "/photos/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
  ],
};
export default config;
