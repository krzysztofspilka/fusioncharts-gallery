import { loadAllBuilders } from "@/lib/builders";
import { CHARTS, chartHref } from "@/lib/catalog";
import { COMPARISON_TWINS } from "@/lib/comparisons/markdown";
import { docTwin } from "@/lib/docs/markdown";
import { isDocPath } from "@/lib/docs/paths";
import { DATA_SOURCE_TWINS } from "@/lib/data-sources/markdown";
import { DATA_STORY_TWINS } from "@/lib/data-stories/markdown";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { INTEGRATION_TWINS } from "@/lib/integrations/markdown";
import { ROUTES } from "@/lib/routes";
import { chartTwin } from "@/lib/markdown/charts";
import { dashboardsTwin, dashboardTwin } from "@/lib/markdown/dashboards";
import type { MarkdownSite } from "@/lib/markdown/format";
import { mapExampleTwin, mapExplorerTwin, mapsTwin } from "@/lib/markdown/maps";
import { galleryTwin, homeGuide, solutionsTwin, themeEditorTwin } from "@/lib/markdown/pages";
import { storyModel } from "@/components/story/model";
import { showcaseTwin } from "@/components/story/twin";
import { WEBSITE_TWINS } from "@/lib/website/twin";

/** The twins of the pages that have one item each, by page path. */
const SINGLE: Record<string, (site: MarkdownSite) => string | Promise<string>> = {
  ...WEBSITE_TWINS,
  [ROUTES.home]: (site) => homeMarkdown(site),
  [ROUTES.showcase]: (site) => showcaseTwin(storyModel(), site),
  [ROUTES.charts]: (site) => galleryTwin("charts", site),
  [ROUTES.stock]: (site) => galleryTwin("stock", site),
  [ROUTES.maps]: mapsTwin,
  [ROUTES.allMaps]: mapExplorerTwin,
  [ROUTES.dashboards]: dashboardsTwin,
  [ROUTES.themeEditor]: themeEditorTwin,
  [ROUTES.solutions]: solutionsTwin,
  ...DATA_STORY_TWINS,
  ...DATA_SOURCE_TWINS,
  ...INTEGRATION_TWINS,
  ...COMPARISON_TWINS,
};

/** The home page's twin: the page itself, then a guide to the rest of the site. */
export function homeMarkdown(site: MarkdownSite): string {
  return `${WEBSITE_TWINS[ROUTES.home](site).trimEnd()}\n\n${homeGuide(site)}\n`;
}

/**
 * The Markdown twin of any page in `MARKDOWN_PAGES`, by its path without the base, or null for a page without one.
 * The `*.md.ts` endpoints call the generators directly; this is for code that writes many twins at once.
 */
export async function markdownFor(path: string, site: MarkdownSite): Promise<string | null> {
  if (isDocPath(path)) return docTwin(path, site);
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
