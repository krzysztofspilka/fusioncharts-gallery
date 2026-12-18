import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/off-the-charts", destination: "/dashboards", permanent: true },
      { source: "/off-the-charts/:slug", destination: "/dashboards/:slug", permanent: true },
      { source: "/advanced", destination: "/dashboards", permanent: true },
      { source: "/advanced/:slug", destination: "/dashboards/:slug", permanent: true },
      { source: "/chart-builder", destination: "/theme-editor", permanent: true },
      { source: "/dashboards/social-command", destination: "/dashboards/social-monitoring", permanent: true },
      { source: "/dashboards/offshore-platform", destination: "/dashboards/offshore-wind", permanent: true },
      { source: "/maps/examples", destination: "/maps", permanent: false },
    ];
  },
};

export default nextConfig;
