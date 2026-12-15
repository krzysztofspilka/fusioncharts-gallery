import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/off-the-charts", destination: "/", permanent: true },
      { source: "/off-the-charts/:slug", destination: "/advanced/:slug", permanent: true },
      { source: "/advanced", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
