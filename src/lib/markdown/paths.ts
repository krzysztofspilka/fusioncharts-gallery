import { CHARTS, chartHref } from "@/lib/catalog";
import { COMPARISON_PAGES } from "@/lib/comparisons/paths";
import { CONNECTOR_PAGE_PATHS } from "@/lib/connectors/pages";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { twinPath } from "@/lib/markdown/twin-path";

/**
 * Every page that has a Markdown twin at the same address plus `.md`, such as /demos/charts/column-chart.md. The twins
 * are written by the `*.md.ts` endpoints in `src/pages`, from the same catalogs the pages use. Paths leave out the base
 * path, as every address in `lib/routes` does; callers add it with `withBase`.
 */
export const MARKDOWN_PAGES: readonly string[] = [
  ROUTES.home,
  ROUTES.charts,
  ROUTES.stock,
  ROUTES.maps,
  ROUTES.allMaps,
  ROUTES.dashboards,
  ROUTES.themeEditor,
  ROUTES.solutions,
  ROUTES.connectors,
  ...CONNECTOR_PAGE_PATHS,
  ...CHARTS.map((chart) => chartHref(chart)),
  ...MAP_EXAMPLES.map((example) => mapDemoHref(example.slug)),
  ...DASHBOARDS.map((dashboard) => dashboardHref(dashboard.slug)),
  ...COMPARISON_PAGES,
];

const HAS_TWIN = new Set(MARKDOWN_PAGES);

/**
 * The address of a page's Markdown twin, or null when the page has none. It takes a page path without the base, and
 * ignores a query, a #fragment, a trailing slash and a `.html` ending: /demos/charts/column-chart gives
 * /demos/charts/column-chart.md, and / gives /index.md.
 */
export function markdownPathFor(htmlPath: string): string | null {
  const path = htmlPath.replace(/[?#].*$/, "").replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  const page = path === "/index" ? ROUTES.home : path;
  return HAS_TWIN.has(page) ? twinPath(page) : null;
}
