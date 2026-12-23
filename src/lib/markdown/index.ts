import { loadAllBuilders } from "@/lib/builders";
import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { chartTwin } from "@/lib/markdown/charts";
import { dashboardsTwin, dashboardTwin } from "@/lib/markdown/dashboards";
import type { MarkdownSite } from "@/lib/markdown/format";
import { mapExampleTwin, mapExplorerTwin, mapsTwin } from "@/lib/markdown/maps";
import { galleryTwin, homeTwin, lensTwin, solutionsTwin, themeEditorTwin } from "@/lib/markdown/pages";

/** The twins of the pages that have one item each, by page path. */
const SINGLE: Record<string, (site: MarkdownSite) => string> = {
  [ROUTES.home]: homeTwin,
  [ROUTES.charts]: (site) => galleryTwin("charts", site),
  [ROUTES.stock]: (site) => galleryTwin("stock", site),
  [ROUTES.maps]: mapsTwin,
  [ROUTES.allMaps]: mapExplorerTwin,
  [ROUTES.dashboards]: dashboardsTwin,
  [ROUTES.themeEditor]: themeEditorTwin,
  [ROUTES.lens]: lensTwin,
  [ROUTES.solutions]: solutionsTwin,
};

/**
 * The Markdown twin of any page in `MARKDOWN_PAGES`, by its path without the base, or null for a page without one.
 * The `*.md.ts` endpoints call the generators directly; this is for code that writes many twins at once.
 */
export async function markdownFor(path: string, site: MarkdownSite): Promise<string | null> {
  const single = SINGLE[path];
  if (single) return single(site);
  const chart = CHARTS.find((c) => chartHref(c) === path);
  if (chart) {
    await loadAllBuilders();
    return chartTwin(chart.slug, site);
  }
  const example = MAP_EXAMPLES.find((d) => mapDemoHref(d.slug) === path);
  if (example) {
    await loadAllBuilders();
    return mapExampleTwin(example.slug, site);
  }
  const dashboard = DASHBOARDS.find((d) => dashboardHref(d.slug) === path);
  return dashboard ? dashboardTwin(dashboard.slug, site) : null;
}
