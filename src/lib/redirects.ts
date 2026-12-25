import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { DATA_SOURCE_PAGES, dataSourceHref } from "@/lib/data-sources/pages";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { mapHref } from "@/lib/map-selection";
import { ROUTES } from "@/lib/routes";

/** An old address and the page that replaced it. `pages/[...legacy].astro` writes one small redirect page for each. */
export interface Redirect {
  from: string;
  to: string;
  /** Where the old address goes instead when it carries this query parameter, as /maps?map=asia goes to the map browser. */
  withQuery?: { param: string; to: string };
}

/** Map demos that once sat in the Charts gallery, and the map each one opens in the map browser. */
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

/** Dashboards that were renamed, by their old slug. */
const RENAMED_DASHBOARDS: Record<string, string> = {
  "social-command": "social-monitoring",
  "offshore-platform": "offshore-wind",
};

/** Pages the site no longer has, each sent to the page closest to it. A retired tool goes to the Theme Editor. */
const RETIRED_PAGES: Redirect[] = [
  { from: "/tools/lens", to: ROUTES.themeEditor },
  { from: "/lens", to: ROUTES.themeEditor },
];

/** Data sources was called Connectors for a day. */
const dataSourceRedirects: Redirect[] = [
  { from: "/connectors", to: ROUTES.dataSources },
  ...DATA_SOURCE_PAGES.map((page) => ({ from: `/connectors/${page.slug}`, to: dataSourceHref(page.slug) })),
];

/** Before Dashboards had its name, the section lived at these addresses. */
const FORMER_DASHBOARD_ROOTS = ["/dashboards", "/off-the-charts", "/advanced"];

const dashboardRedirects: Redirect[] = FORMER_DASHBOARD_ROOTS.flatMap((root) => [
  { from: root, to: ROUTES.dashboards },
  ...DASHBOARDS.map((d) => ({ from: `${root}/${d.slug}`, to: dashboardHref(d.slug) })),
  ...Object.entries(RENAMED_DASHBOARDS).map(([old, slug]) => ({ from: `${root}/${old}`, to: dashboardHref(slug) })),
]);

/**
 * Every address the Next.js site answered, or once redirected, with the page that now has its content. The home page
 * at / is new, so the Charts gallery that used to be there moved without a redirect. Retired pages come last.
 */
export const REDIRECTS: Redirect[] = [
  { from: "/stock", to: ROUTES.stock },
  { from: "/maps", to: ROUTES.maps, withQuery: { param: "map", to: ROUTES.allMaps } },
  { from: "/maps/browse", to: ROUTES.allMaps },
  { from: "/maps/examples", to: ROUTES.maps },
  { from: ROUTES.mapExamples, to: ROUTES.maps },
  { from: "/theme-editor", to: ROUTES.themeEditor },
  { from: "/chart-builder", to: ROUTES.themeEditor },
  ...CHARTS.map((c) => ({ from: `/c/${c.slug}`, to: chartHref(c) })),
  ...FORMER_MAP_DEMOS.map(([slug, map]) => ({ from: `/c/${slug}`, to: mapHref(map) })),
  ...MAP_EXAMPLES.map((d) => ({ from: `/maps/examples/${d.slug}`, to: mapDemoHref(d.slug) })),
  { from: "/maps/examples/honeycomb-tile-map", to: chartHref({ slug: "honeycomb-tile-map" }) },
  ...dashboardRedirects,
  ...dataSourceRedirects,
  ...RETIRED_PAGES,
];
