import { ROUTES } from "@/lib/routes";

/**
 * The libraries the Comparisons section covers, by slug, and the addresses of its pages. This module reads no library
 * file, so the site lists (the sitemap and the Markdown twins) and the Playwright specs, which run in Node without Vite,
 * can import it. `index.ts` loads the files themselves, in this order.
 */

/**
 * FusionCharts first, then each library it is compared with, in the order the section shows them: the commercial ones,
 * then the open-source and free ones. Each file's `kind` says which group it joins in the sidebar and the overview.
 */
export const COMPARISON_ORDER = [
  "fusioncharts",
  // Commercial
  "highcharts",
  "amcharts",
  "ag-charts",
  "apexcharts",
  "mui-x-charts",
  "syncfusion",
  "kendo-ui",
  // Open source and free
  "chart-js",
  "echarts",
  "d3",
  "recharts",
  "plotly",
  "google-charts",
  "vega-lite",
  "nivo",
  "visx",
  "victory",
  "ngx-charts",
  "antv-g2",
  "matplotlib",
  "bokeh",
  "quickchart",
] as const;

/** Dynamic Comparison, where FusionCharts stands beside any libraries the reader picks. */
export const DYNAMIC_PATH = `${ROUTES.comparisons}/dynamic`;

/** A comparison's page: /comparisons/chart-js. */
export const comparisonHref = (slug: string): string => `${ROUTES.comparisons}/${slug}`;

/** Every page of the section, in sitemap order: the overview, Dynamic Comparison, then one page per library FusionCharts is compared with. */
export const COMPARISON_PAGES: readonly string[] = [
  ROUTES.comparisons,
  DYNAMIC_PATH,
  ...COMPARISON_ORDER.filter((slug) => slug !== "fusioncharts").map((slug) => comparisonHref(slug)),
];
