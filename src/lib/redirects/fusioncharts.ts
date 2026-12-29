import type { Redirect } from "@/lib/redirects";
import { OLD_CHART_GROUPS, OLD_CHART_OVERVIEWS, OLD_CHARTS } from "@/lib/redirects/old-charts";
import { OLD_COMPARISONS, OLD_DASHBOARDS, OLD_DATA_STORIES, OLD_FOLDERS, OLD_FRAMEWORKS, OLD_GUIDES, OLD_MAPS, OLD_PAGES, OLD_RESOURCES } from "@/lib/redirects/old-pages";
import { OLD_DOCS_REDIRECTS } from "@/lib/redirects/old-docs";
import { OLD_TIME_EXAMPLES } from "@/lib/redirects/old-time";
import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { integrationHref } from "@/lib/integrations";
import { mapDemoHref } from "@/lib/map-demos";
import { mapHref } from "@/lib/map-selection";
import { ROUTES } from "@/lib/routes";

/**
 * The addresses of the old fusioncharts.com, each with the page that replaced it. Two parts of that site are not here.
 * The blog stays on WordPress, and the new docs name the old /dev pages they replace themselves. An address that kept
 * its page, such as /customers or most of /resources, needs no rule.
 *
 * Only Netlify's `_redirects` file gets these. `redirects.ts` explains why no page is written for them.
 */

/** A demo by its slug, or an address as it is. */
const demo = (value: string) => (value.startsWith("/") ? value : chartHref({ slug: value }));
/** A dashboard by its slug, or the gallery on one category. */
const dashboard = (value: string) => (value.startsWith("#") ? `${ROUTES.dashboards}${value}` : dashboardHref(value));

const rules = (list: Record<string, string>, to: (value: string) => string, from: (key: string) => string = (key) => key): Redirect[] =>
  Object.entries(list).map(([key, value]) => ({ from: from(key), to: to(value) }));

export const FUSIONCHARTS_REDIRECTS: Redirect[] = [
  ...rules(OLD_PAGES, (to) => to),
  ...rules(OLD_FRAMEWORKS, integrationHref),
  ...rules(OLD_COMPARISONS, (slug) => `${ROUTES.comparisons}/${slug}`),
  ...rules(OLD_GUIDES, (to) => to),
  ...[ROUTES.resources, ""].flatMap((root) => rules(OLD_RESOURCES, (to) => to, (path) => `${root}${path}`)),
  ...["/datastories", "/demos/datastories", ROUTES.dataStories].flatMap((root) => OLD_DATA_STORIES.map((slug) => ({ from: `${root}/${slug}`, to: ROUTES.dataStories }))),
  ...rules(OLD_CHART_OVERVIEWS, demo, (name) => `/charts/${name}`),
  ...rules(OLD_CHART_GROUPS, (group) => `${ROUTES.charts}#${group}`, (name) => `/charts/${name}`),
  ...Object.entries(OLD_CHARTS).flatMap(([group, charts]) => rules(charts, demo, (name) => `/charts/${group}/${name}`)),
  // One example that sat under Maps by mistake.
  { from: "/fusionmaps/charts/heat-map-charts/heat-map-with-numeric-values", to: demo("heat-map") },
  ...rules(OLD_TIME_EXAMPLES, demo, (name) => `/fusiontime/examples/${name}`),
  ...Object.entries(OLD_MAPS).map(([path, to]) => ({ from: `/fusionmaps/${path}`, to: typeof to === "string" ? mapDemoHref(to) : mapHref(to.map) })),
  // Each dashboard had a page, and a bare copy of itself under /demos.
  ...["/dashboards", "/demos/dashboards"].flatMap((root) => rules(OLD_DASHBOARDS, dashboard, (slug) => `${root}/${slug}`)),
  ...OLD_DOCS_REDIRECTS,
  ...OLD_FOLDERS.map(([folder, to]) => ({ from: `${folder}/*`, to })),
];
