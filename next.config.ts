import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // gzip-compress HTML and other responses from the Node server (also the
  // default; set explicitly so it survives config changes).
  compress: true,
  // Drop the `X-Powered-By: Next.js` header from every response.
  poweredByHeader: false,
};

export default nextConfig;
