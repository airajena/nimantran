import type { NextConfig } from "next";

/** Where the API runs. The browser only ever talks to our own address, so its cookies stay first-party. Read when the site is built. */
const api = process.env.API_URL ?? "http://localhost:8080", dev = process.env.NODE_ENV === "development";
/**
 * One policy for every page, because moving from the shop to checkout does not load a new document. Next puts small
 * scripts into the page, so inline scripts stay allowed; a nonce would make every shop page wait for the server.
 * Razorpay's own window needs the three addresses below.
 */
const policy = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""} https://lumberjack.razorpay.com`, "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com", "object-src 'none'", "base-uri 'self'", "form-action 'self' https://api.razorpay.com", "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 82] },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: policy },
      ],
    },
    { source: "/s/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex" }] },
  ],
};

export default nextConfig;
