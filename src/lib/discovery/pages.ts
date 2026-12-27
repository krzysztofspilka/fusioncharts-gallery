import { chartHref, groupsIn } from "@/lib/catalog";
import { COMPARISON_PAGES } from "@/lib/comparisons/paths";
import { DOC_PATHS } from "@/lib/docs/paths";
import { DATA_SOURCE_PAGE_PATHS } from "@/lib/data-sources/pages";
import { DATA_STORY_PATHS } from "@/lib/data-stories";
import { DASHBOARD_ORDER, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { INTEGRATION_PATHS } from "@/lib/integrations";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";

/**
 * Every HTML page of the site, in the order a reader meets them: the home page, each section's overview and its
 * pages, then the tools and landing pages. The sitemap lists these, and each gets a canonical link. Redirect pages,
 * the 404 page and the gallery tile pictures stay out. Paths leave out the base path, as in `lib/routes`.
 */
export const SITE_PAGES: readonly string[] = [
  ...WEBSITE_PAGES.map((page) => page.path),
  ROUTES.showcase,
  ROUTES.charts,
  ...groupsIn("charts").flatMap((group) => group.items.map((chart) => chartHref(chart))),
  ROUTES.stock,
  ...groupsIn("stock").flatMap((group) => group.items.map((chart) => chartHref(chart))),
  ROUTES.maps,
  ROUTES.allMaps,
  ...MAP_EXAMPLES.map((example) => mapDemoHref(example.slug)),
  ROUTES.dashboards,
  ...DASHBOARD_ORDER.map((dashboard) => dashboardHref(dashboard.slug)),
  ...COMPARISON_PAGES,
  ROUTES.themeEditor,
  ROUTES.solutions,
  ROUTES.dataStories,
  ...DATA_STORY_PATHS,
  ROUTES.dataSources,
  ...DATA_SOURCE_PAGE_PATHS,
  ROUTES.integrations,
  ...INTEGRATION_PATHS,
  ...DOC_PATHS,
];

const PAGES = new Set(SITE_PAGES);

/** True for a page of the site, false for a redirect, the 404 page or an address that doesn't exist. */
export const isSitePage = (path: string): boolean => PAGES.has(path);

/**
 * A site address as an absolute URL, with the base path the site is served under, such as /fusion. It builds the
 * address as `withBase` in `lib/base-path` does, but takes the base as an argument, so build-time files and tests in
 * Node can use it too.
 */
export function absoluteUrl(path: string, site: URL | string, base = "/"): string {
  const prefix = base.replace(/\/+$/, "");
  const full = path === "/" ? prefix || "/" : `${prefix}${path}`;
  return new URL(full, site).href;
}
