import { ROUTES } from "@/lib/routes";

/**
 * The libraries the Comparisons section covers, by slug, and the addresses of its pages. This module reads no library
 * file, so the site lists (the sitemap and the Markdown twins) and the Playwright specs, which run in Node without Vite,
 * can import it. `index.ts` loads the files themselves, in this order.
 */

/** FusionCharts first, then each library it is compared with, in the order the section shows them. */
export const COMPARISON_ORDER = [
  "fusioncharts",
  "chart-js",
  "echarts",
  "highcharts",
  "apexcharts",
  "d3",
  "amcharts",
  "plotly",
  "recharts",
  "google-charts",
  "ag-charts",
  "nivo",
  "vega-lite",
] as const;

/** A comparison's page: /comparisons/chart-js. */
export const comparisonHref = (slug: string): string => `${ROUTES.comparisons}/${slug}`;

/** Every page of the section, in sitemap order: the overview, then one page per library FusionCharts is compared with. */
export const COMPARISON_PAGES: readonly string[] = [
  ROUTES.comparisons,
  ...COMPARISON_ORDER.filter((slug) => slug !== "fusioncharts").map((slug) => comparisonHref(slug)),
];
