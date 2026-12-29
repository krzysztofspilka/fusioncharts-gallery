import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { SOURCE_SLUGS, sourceHref } from "@/lib/data-sources/cards";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { mapHref } from "@/lib/map-selection";
import { FUSIONCHARTS_REDIRECTS } from "@/lib/redirects/fusioncharts";
import { docHref, sectionHref } from "@/lib/docs/outline";
import { INTEGRATIONS, integrationHref } from "@/lib/integrations";
import { ROUTES } from "@/lib/routes";

/**
 * An old address, without a trailing slash, and the page that replaced it. A `from` that ends in "/*" stands for a whole
 * folder, and ":splat" in its `to` for the rest of the address. A `to` may also be a full address on another site.
 */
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

/** Pages of the website that moved. Home had an address of its own while the scroll story was at /, and AI had pages here before the docs had them all. */
const MOVED_PAGES: Redirect[] = [
  { from: "/story", to: ROUTES.showcase },
  { from: "/ai", to: docHref("ai", "overview") },
  { from: "/ai/builder", to: docHref("ai", "overview") },
  { from: "/ai/mcp", to: docHref("ai", "mcp-server") },
  { from: "/ai/skills", to: docHref("ai", "agent-skills") },
  { from: "/home", to: ROUTES.home },
  { from: "/docs/getting-started/installation", to: docHref("getting-started", "quick-start") },
  { from: "/tools/lens", to: ROUTES.products },
  { from: "/lens", to: ROUTES.products },
];

/** Data sources and Integrations were sections of their own before the docs had them. Data sources was called Connectors for a day. */
const movedToDocs: Redirect[] = [
  ...["/data-sources", "/connectors"].flatMap((root) => [{ from: root, to: docHref("data", "sources") }, ...SOURCE_SLUGS.map((slug) => ({ from: `${root}/${slug}`, to: sourceHref(slug) }))]),
  { from: "/integrations", to: sectionHref("integrations") },
  ...INTEGRATIONS.map(({ slug }) => ({ from: `/integrations/${slug}`, to: integrationHref(slug) })),
];

/** Before Dashboards had its name, the section lived at these addresses. */
const FORMER_DASHBOARD_ROOTS = ["/dashboards", "/off-the-charts", "/advanced"];

const dashboardRedirects: Redirect[] = FORMER_DASHBOARD_ROOTS.flatMap((root) => [
  { from: root, to: ROUTES.dashboards },
  ...DASHBOARDS.map((d) => ({ from: `${root}/${d.slug}`, to: dashboardHref(d.slug) })),
  ...Object.entries(RENAMED_DASHBOARDS).map(([old, slug]) => ({ from: `${root}/${old}`, to: dashboardHref(slug) })),
]);

/**
 * The addresses this site itself has had: every one the Next.js site answered, or once redirected, and those that moved
 * since. The home page at / is new, so the Charts gallery that used to be there moved without a redirect.
 *
 * `pages/[...legacy].astro` writes a small redirect page at each, because this site has been served from hosts that can't
 * answer with a real redirect.
 */
export const OWN_REDIRECTS: Redirect[] = [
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
  ...movedToDocs,
  ...MOVED_PAGES,
];

/**
 * Every old address. The ones from the old fusioncharts.com get no page of their own: its domain moves to Netlify, which
 * answers with a 301 from its `_redirects` file. No other host is ever asked for them, so pages there would only add
 * hundreds of files to the build. They come second, since the first rule that matches wins.
 */
export const REDIRECTS: Redirect[] = [...OWN_REDIRECTS, ...FUSIONCHARTS_REDIRECTS];
