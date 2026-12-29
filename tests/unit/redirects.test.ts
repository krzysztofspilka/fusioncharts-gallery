import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OWN_REDIRECTS, REDIRECTS, type Redirect } from "@/lib/redirects";
import { FUSIONCHARTS_REDIRECTS } from "@/lib/redirects/fusioncharts";
import { GET, netlifyRedirects } from "@/lib/edge/netlify-redirects";
import { CHARTS, chartHref, groupsIn } from "@/lib/catalog";
import { dashboardCategoryHref, DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { SOURCE_SLUGS, sourceHref } from "@/lib/data-sources/cards";
import { INTEGRATIONS, integrationHref } from "@/lib/integrations";
import { isSitePage, SITE_PAGES } from "@/lib/discovery/pages";
import mapCatalog from "@/lib/map-catalog.json";
import { mapHref } from "@/lib/map-selection";
import { ROUTES } from "@/lib/routes";
import {
  NEXTJS_CHART_SLUGS,
  NEXTJS_DASHBOARD_ROOTS,
  NEXTJS_DASHBOARD_SLUGS,
  NEXTJS_MAP_EXAMPLE_SLUGS,
  NEXTJS_PAGES,
} from "./fixtures/nextjs-addresses";

const pathOf = (address: string) => address.split(/[?#]/)[0];
const isFolder = ({ from }: Redirect) => from.endsWith("/*");
const targetsOf = (r: Redirect) => [r.to, r.withQuery?.to].filter((to): to is string => to !== undefined);

/** Every address that opens a page at a place of its own: a gallery at a group, a category or a map, or a guide at a live card. */
const OPENED = new Set([
  ...groupsIn("charts").map((group) => `${ROUTES.charts}#${group.id}`),
  ...groupsIn("stock").map((group) => `${ROUTES.stock}#${group.id}`),
  ...DASHBOARDS.map((dashboard) => dashboardCategoryHref(dashboard.category)),
  ...mapCatalog.map(([alias]) => mapHref(alias)),
  // The rule for the old map sheets passes the name of the map on.
  mapHref(":splat"),
  // `data-sources.test.ts` checks that each section is there.
  ...SOURCE_SLUGS.map(sourceHref),
]);

/** True for a page the site has. The rule for a folder names its section. */
function lands(to: string): boolean {
  const path = pathOf(to).replace("/whitepapers/:splat", "").replace("/:splat", "");
  return isSitePage(path);
}

describe("redirects from old addresses", () => {
  it("has one rule for each old address", () => {
    const from = REDIRECTS.map((r) => r.from);
    expect(new Set(from).size).toBe(from.length);
  });

  it("names every old address without a slash at its end", () => {
    for (const { from } of REDIRECTS) expect(from).toMatch(/^\/\S*[^/\s]$/);
  });

  it("never covers a page of the new site", () => {
    const folders = REDIRECTS.filter(isFolder).map((r) => r.from.slice(0, -2));
    for (const r of REDIRECTS) expect(isSitePage(r.from), r.from).toBe(false);
    for (const page of SITE_PAGES) expect(folders.filter((folder) => page.startsWith(`${folder}/`)), page).toEqual([]);
  });

  it("sends every old address to a page of the new site, in one step", () => {
    const from = new Set(REDIRECTS.map((r) => r.from));
    const folders = REDIRECTS.filter(isFolder).map((r) => r.from.slice(0, -2));
    for (const r of REDIRECTS) {
      for (const to of targetsOf(r).filter((address) => address.startsWith("/"))) {
        expect(lands(to), `${r.from} -> ${to}`).toBe(true);
        expect(from.has(pathOf(to)), `${r.from} -> ${to}`).toBe(false);
        expect(folders.some((folder) => to.startsWith(`${folder}/`)), `${r.from} -> ${to}`).toBe(false);
      }
    }
  });

  it("leaves the site only for the privacy policy", () => {
    const outside = REDIRECTS.flatMap(targetsOf).filter((to) => !to.startsWith("/"));
    expect([...new Set(outside)].sort()).toEqual(["https://www.ideracorp.com/Legal/PrivacyPolicy"]);
  });

  it("opens a page only at a group, a category, a map or a card it has", () => {
    const opened = REDIRECTS.map((r) => r.to).filter((to) => to.startsWith("/") && /[?#]/.test(to));
    expect(opened.length).toBeGreaterThan(20);
    for (const to of opened) expect(OPENED.has(to), to).toBe(true);
  });

  it("moves every demo and dashboard from its Next.js address", () => {
    const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
    for (const c of CHARTS) expect(to.get(`/c/${c.slug}`)).toBe(chartHref(c));
    for (const d of DASHBOARDS) {
      for (const root of ["/dashboards", "/off-the-charts", "/advanced"]) expect(to.get(`${root}/${d.slug}`)).toBe(dashboardHref(d.slug));
    }
  });

  it("keeps the legacy redirects of the Next.js site", () => {
    const to = new Map(REDIRECTS.map((r) => [r.from, r]));
    expect(to.get("/chart-builder")?.to).toBe(ROUTES.themeEditor);
    expect(to.get("/dashboards/social-command")?.to).toBe(dashboardHref("social-monitoring"));
    expect(to.get("/advanced/offshore-platform")?.to).toBe(dashboardHref("offshore-wind"));
    expect(to.get("/c/asia-map")?.to).toBe(`${ROUTES.allMaps}?map=asia`);
    expect(to.get("/c/world-choropleth")?.to).toBe(ROUTES.allMaps);
    expect(to.get("/maps/examples/honeycomb-tile-map")?.to).toBe("/demos/charts/honeycomb-tile-map");
    expect(to.get("/maps")?.withQuery).toEqual({ param: "map", to: ROUTES.allMaps });
  });

  it("sends a page of the website that moved to its new address", () => {
    const to = new Map(OWN_REDIRECTS.map((r) => [r.from, r.to]));
    expect(to.get("/home")).toBe(ROUTES.home);
    expect(to.get("/tools/lens")).toBe(ROUTES.products);
    expect(to.get("/lens")).toBe(ROUTES.products);
  });

  it("sends the former Data sources and Integrations sections to the docs", () => {
    const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
    for (const root of ["/data-sources", "/connectors"]) {
      expect(to.get(root)).toBe("/docs/data/sources");
      for (const slug of SOURCE_SLUGS) expect(to.get(`${root}/${slug}`)).toBe(sourceHref(slug));
    }
    expect(to.get("/integrations")).toBe("/docs/integrations");
    for (const { slug } of INTEGRATIONS) expect(to.get(`/integrations/${slug}`)).toBe(integrationHref(slug));
    expect(to.get("/integrations/rails")).toBe("/docs/frameworks/ruby-on-rails");
    expect(to.get("/integrations/prisma")).toBe("/docs/integrations/prisma");
  });
});

/**
 * The test above reads today's catalogs, as the redirect list does, so it can't see a demo that was renamed or removed.
 * This one reads the addresses the Next.js site had, frozen in a fixture.
 */
describe("addresses the Next.js site answered", () => {
  const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
  /** The old address has a rule, and the rule ends on a page the site has today. */
  const landsOnPage = (from: string) => {
    const target = to.get(from);
    expect(target, `${from} has no redirect`).toBeDefined();
    expect(lands(target ?? ""), `${from} -> ${target}`).toBe(true);
  };

  it("holds the lists as they were frozen", () => {
    expect(NEXTJS_CHART_SLUGS).toHaveLength(142);
    expect(NEXTJS_DASHBOARD_SLUGS).toHaveLength(31);
    expect(NEXTJS_MAP_EXAMPLE_SLUGS).toHaveLength(12);
  });

  it("still lands every chart demo on a page", () => {
    for (const slug of NEXTJS_CHART_SLUGS) landsOnPage(`/c/${slug}`);
  });

  it("still lands every dashboard on a page, from each root the section has had", () => {
    for (const root of NEXTJS_DASHBOARD_ROOTS) {
      landsOnPage(root);
      for (const slug of NEXTJS_DASHBOARD_SLUGS) landsOnPage(`${root}/${slug}`);
    }
  });

  it("still lands every map example and every moved page on a page", () => {
    for (const slug of NEXTJS_MAP_EXAMPLE_SLUGS) landsOnPage(`/maps/examples/${slug}`);
    for (const page of NEXTJS_PAGES) landsOnPage(page);
  });
});

/** The same for the old fusioncharts.com, whose addresses are frozen in a fixture too. */
describe("addresses the old fusioncharts.com answered", () => {
  const old = readFileSync(new URL("./fixtures/fusioncharts-addresses.txt", import.meta.url), "utf8").split("\n").filter((line) => line.startsWith("/"));
  const exact = new Map(REDIRECTS.filter((r) => !isFolder(r)).map((r) => [r.from, r.to]));
  const folders = REDIRECTS.filter(isFolder);
  /** The address of the page a reader ends on: the exact rule, then the first folder that holds it, then the address itself. */
  const follow = (address: string): string => {
    const folder = folders.find((r) => address.startsWith(r.from.slice(0, -1)));
    return exact.get(address) ?? folder?.to.replace(":splat", address.slice(folder.from.length - 1)) ?? address;
  };

  it("holds the list as it was frozen", () => {
    expect(old).toHaveLength(527);
    expect(new Set(old).size).toBe(old.length);
  });

  it("still lands every one of them", () => {
    for (const address of old) {
      const to = follow(address);
      // The customers' stories and most of the guides keep their addresses.
      expect(!to.startsWith("/") || lands(to), `${address} -> ${to}`).toBe(true);
    }
  });

  it("names each page itself, and never falls back on Home", () => {
    // A folder's rule is for the pages it moves as they are, and for links that were broken already.
    const fallen = old.filter((address) => !exact.has(address) && !follow(address).endsWith(address.split("/").pop()!));
    expect(fallen).toEqual(["/devfusiontime/fusiontime-attributes", "/download/fusioncharts-suite-xt", "/download/fusionexport", "/download/fusiongrid", "/download/fusiontime", "/university/create-funnel-chart-fusioncharts-mvc-dotnet"]);
    for (const { from, to } of FUSIONCHARTS_REDIRECTS) expect(to, from).not.toBe(ROUTES.home);
  });

  it("has no page of its own for any of them, only a rule", () => {
    const own = new Set(OWN_REDIRECTS.map((r) => r.from));
    for (const { from } of FUSIONCHARTS_REDIRECTS) expect(own.has(from), from).toBe(false);
  });
});

describe("Netlify's _redirects file", () => {
  const rules = (text: string) => text.split("\n").filter((line) => line && !line.startsWith("#"));

  it("answers every old address with a forced 301 to its new page", () => {
    const lines = rules(netlifyRedirects(REDIRECTS));
    for (const { from, to } of REDIRECTS) expect(lines, from).toContain(`${from}  ${to}  301!`);
    for (const line of lines) expect(line).toMatch(/^\/\S*  (\S+  )?(\/|https:\/\/)\S*  301!$/);
  });

  it("sends a query it matches on before the plain rule for the same address", () => {
    const lines = rules(netlifyRedirects(REDIRECTS));
    const query = lines.indexOf(`/maps  map=:value  ${ROUTES.allMaps}?map=:value  301!`);
    expect(query).toBeGreaterThanOrEqual(0);
    expect(lines.indexOf(`/maps  ${ROUTES.maps}  301!`)).toBe(query + 1);
    expect(lines.length).toBe(REDIRECTS.length + REDIRECTS.filter((r) => r.withQuery).length);
  });

  it("puts the rules for whole folders last, since the first match wins", () => {
    const lines = rules(netlifyRedirects([{ from: "/old/*", to: "/new/:splat" }, { from: "/old/page", to: "https://example.com/page" }], "/fusion"));
    expect(lines).toEqual(["/fusion/old/page  https://example.com/page  301!", "/fusion/old/*  /fusion/new/:splat  301!"]);
  });

  it("keeps a new address's own query, and adds the base path when the site has one", () => {
    const text = netlifyRedirects(
      [
        { from: "/c/asia-map", to: "/demos/maps/browse?map=asia" },
        { from: "/old", to: "/new?a=1", withQuery: { param: "map", to: "/new?a=1" } },
      ],
      "/fusion/",
    );
    expect(rules(text)).toEqual([
      "/fusion/c/asia-map  /fusion/demos/maps/browse?map=asia  301!",
      "/fusion/old  map=:value  /fusion/new?a=1&map=:value  301!",
      "/fusion/old  /fusion/new?a=1  301!",
    ]);
  });

  it("is what the build writes to /_redirects", async () => {
    const response = await GET({} as Parameters<typeof GET>[0]);
    expect(await response.text()).toBe(netlifyRedirects(REDIRECTS));
  });
});
