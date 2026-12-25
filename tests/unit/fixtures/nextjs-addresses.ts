/**
 * Every demo address the Next.js site ever answered, frozen. The site moved to Astro on 23 December 2026, and each of
 * these must keep landing on a page for good, because links and search results still point at them.
 *
 * The slugs were read from the repository's history, from its first commit to 3459de9, the last one of the Next.js
 * site. Never add to these lists and never edit them. `src/lib/redirects.ts` builds most redirects from today's
 * catalogs, so a demo that is renamed or removed drops its old address without a word: this list is what notices, and
 * the fix is a rule of its own in `redirects.ts`, as the renamed dashboards have.
 */

/** The 142 demos at /c/<slug>, the map demos that later moved to the Maps page included. */
export const NEXTJS_CHART_SLUGS: readonly string[] = [
  "africa-map", "angular-gauge", "area-chart", "asia-map", "australia-map", "bar-3d", "bar-chart", "box-plot",
  "brazil-map", "bubble-chart", "bullet-graph", "canada-map", "candlestick", "china-map", "chord-diagram",
  "column-3d", "column-chart", "column-line-3d", "column-line-3d-dual-axis", "combination-3d", "combination-chart",
  "data-labels", "donut-3d", "donut-chart", "drag-area", "drag-column", "drag-line", "drag-node", "dual-axis",
  "dual-axis-3d", "dual-axis-spline", "error-bar", "error-line", "error-scatter", "europe-map", "france-map",
  "funnel", "gantt", "germany-map", "heat-map", "horizontal-led", "india-map", "inverse-area", "inverse-column",
  "inverse-line", "japan-map", "kagi", "line-chart", "linear-gauge", "log-axis-line", "log-column",
  "log-stacked-column", "marimekko", "multi-axis-line", "multi-level-pie", "multi-series-area", "multi-series-bar",
  "multi-series-bar-3d", "multi-series-column", "multi-series-column-3d", "multi-series-line", "multi-series-spline",
  "multi-series-spline-area", "multi-series-stacked-bar", "negative-columns", "north-america-map", "oceania-map",
  "overlapped-bar", "overlapped-column", "pareto", "pareto-3d", "pie-3d", "pie-chart", "pie-styling",
  "population-pyramid", "pyramid", "radar", "radial-bar", "realtime-angular-gauge", "realtime-area", "realtime-bulb",
  "realtime-column", "realtime-cylinder", "realtime-line", "realtime-line-dual-axis", "realtime-linear-gauge",
  "realtime-stacked-area", "realtime-stacked-column", "realtime-thermometer", "rotated-labels", "sankey-diagram",
  "scatter-plot", "scroll-area", "scroll-bar", "scroll-column", "scroll-combination", "scroll-dual-axis",
  "scroll-line", "scroll-stacked-bar", "scroll-stacked-column", "scroll-stacked-grouped-column",
  "scroll-stacked-grouped-column-line", "select-scatter", "south-america-map", "spark-column", "sparkline", "spline",
  "spline-area", "stacked-area", "stacked-area-line-dual-axis", "stacked-bar", "stacked-bar-3d", "stacked-column",
  "stacked-column-3d", "stacked-column-3d-line", "stacked-column-3d-line-dual-axis", "stacked-column-line",
  "stacked-column-line-dual-axis", "stacked-grouped-column", "stacked-grouped-column-line",
  "stacked-grouped-column-spline", "stepped-line", "sunburst", "thermometer", "time-series", "tree-map",
  "trend-zones", "uk-map", "usa-choropleth", "usa-coverage-tiers", "usa-state-heat", "vertical-bullet",
  "vertical-led", "waterfall", "win-loss", "world-choropleth", "world-countries", "world-market-tiers",
  "world-region-heat", "zoom-line", "zoom-line-dual-axis", "zoom-scatter",
];

/** The 31 dashboards, at /dashboards/<slug> and, earlier, at /advanced/<slug>. */
export const NEXTJS_DASHBOARD_SLUGS: readonly string[] = [
  "airline-occ", "autonomous-mine", "chart-art", "container-terminal", "earthquake-watch", "ecommerce-ops",
  "election-night", "engineering-productivity", "f1-pit-wall", "gpu-cluster", "grid-control", "hedge-fund",
  "hospital-capacity", "mars-mission", "match-day", "metro-control", "nuclear-plant", "offshore-platform",
  "offshore-wind", "ops-center", "payments-fraud", "rank-race", "retirement-odds", "revenue-drilldown",
  "security-ops", "semiconductor-fab", "ski-resort", "social-monitoring", "taxi-fleet", "trading-desk",
  "warehouse-flow",
];

/** The 12 map examples at /maps/examples/<slug>. */
export const NEXTJS_MAP_EXAMPLE_SLUGS: readonly string[] = [
  "air-traffic", "drought-monitor", "follow-the-sun", "grand-tour", "hurricane-tracker", "outbreak",
  "power-grid-europe", "sales-territories", "song-contest", "space-station", "trade-chokepoints", "wildfire-smoke",
];

/** The dashboard section's roots: its last one, the one before, and one the Next.js site already redirected. */
export const NEXTJS_DASHBOARD_ROOTS: readonly string[] = ["/dashboards", "/advanced", "/off-the-charts"];

/** The pages with an address of their own that moved or were retired. */
export const NEXTJS_PAGES: readonly string[] = ["/maps", "/maps/examples", "/theme-editor", "/chart-builder", "/lens"];
