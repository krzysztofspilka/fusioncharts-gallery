import type { NextConfig } from "next";

/** Map demos that used to sit on the Charts page, and the map each one opens in the Maps explorer. */
const FORMER_MAP_DEMOS: [string, string][] = [
  ["world-choropleth", "world"],
  ["world-region-heat", "world"],
  ["world-market-tiers", "world"],
  ["world-countries", "worldwithcountries"],
  ["usa-choropleth", "usa"],
  ["usa-state-heat", "usa"],
  ["usa-coverage-tiers", "usa"],
  ["europe-map", "europe"],
  ["asia-map", "asia"],
  ["africa-map", "africa"],
  ["north-america-map", "northamerica"],
  ["south-america-map", "southamerica"],
  ["oceania-map", "oceania"],
  ["uk-map", "uk"],
  ["germany-map", "germany"],
  ["france-map", "france"],
  ["india-map", "india"],
  ["china-map", "china"],
  ["japan-map", "japan"],
  ["brazil-map", "brazil"],
  ["canada-map", "canada"],
  ["australia-map", "australia"],
];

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
      ...FORMER_MAP_DEMOS.map(([slug, map]) => ({ source: `/c/${slug}`, destination: `/maps?map=${map}`, permanent: true })),
    ];
  },
};

export default nextConfig;
