import { CHARTS, chartHref } from "@/lib/catalog";
import { COMPARISON_PAGES } from "@/lib/comparisons/paths";
import { DATA_SOURCE_PAGE_PATHS } from "@/lib/data-sources/pages";
import { DOC_PATHS } from "@/lib/docs/paths";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { INTEGRATION_PATHS } from "@/lib/integrations";
import { DATA_STORY_PATHS } from "@/lib/data-stories";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { twinPath } from "@/lib/markdown/twin-path";

/**
 * Every page that has a Markdown twin at the same address plus `.md`, such as /demos/charts/column-chart.md. The twins
 * are written by the `*.md.ts` endpoints in `src/pages`, from the same catalogs the pages use. Paths leave out the base
 * path, as every address in `lib/routes` does; callers add it with `withBase`.
 */
export const MARKDOWN_PAGES: readonly string[] = [
  ...WEBSITE_PAGES.map((page) => page.path),
  ROUTES.showcase,
  ROUTES.charts,
  ROUTES.stock,
  ROUTES.maps,
  ROUTES.allMaps,
  ROUTES.dashboards,
  ROUTES.themeEditor,
  ROUTES.solutions,
  ROUTES.dataStories,
  ...DATA_STORY_PATHS,
  ROUTES.dataSources,
  ...DATA_SOURCE_PAGE_PATHS,
  ROUTES.integrations,
  ...INTEGRATION_PATHS,
  ...CHARTS.map((chart) => chartHref(chart)),
  ...MAP_EXAMPLES.map((example) => mapDemoHref(example.slug)),
  ...DASHBOARDS.map((dashboard) => dashboardHref(dashboard.slug)),
  ...COMPARISON_PAGES,
  ...DOC_PATHS,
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
