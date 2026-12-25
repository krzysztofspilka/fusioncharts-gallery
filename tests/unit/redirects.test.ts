import { describe, expect, it } from "vitest";
import { REDIRECTS } from "@/lib/redirects";
import { GET, netlifyRedirects } from "@/lib/edge/netlify-redirects";
import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { DATA_SOURCE_PAGES, dataSourceHref } from "@/lib/data-sources/pages";
import { isSitePage } from "@/lib/discovery/pages";
import { isWithin, ROUTES } from "@/lib/routes";
import {
  NEXTJS_CHART_SLUGS,
  NEXTJS_DASHBOARD_ROOTS,
  NEXTJS_DASHBOARD_SLUGS,
  NEXTJS_MAP_EXAMPLE_SLUGS,
  NEXTJS_PAGES,
} from "./fixtures/nextjs-addresses";

const NEW_ROOTS = ["/demos", "/tools", ROUTES.solutions, ROUTES.dataSources];

describe("redirects from old addresses", () => {
  it("has one rule for each old address", () => {
    const from = REDIRECTS.map((r) => r.from);
    expect(new Set(from).size).toBe(from.length);
  });

  it("never covers a page of the new site", () => {
    // Retired addresses under the new roots, which have no page of their own any more.
    const allowed = new Set<string>([ROUTES.mapExamples, "/tools/lens"]);
    for (const r of REDIRECTS) {
      if (allowed.has(r.from)) continue;
      expect(NEW_ROOTS.some((root) => isWithin(r.from, root)), r.from).toBe(false);
    }
  });

  it("sends every old address to a page of the new site, in one step", () => {
    const from = new Set(REDIRECTS.map((r) => r.from));
    for (const r of REDIRECTS) {
      for (const to of [r.to, r.withQuery?.to].filter((t): t is string => t !== undefined)) {
        expect(NEW_ROOTS.some((root) => isWithin(to.split("?")[0], root)), `${r.from} -> ${to}`).toBe(true);
        expect(from.has(to.split("?")[0]), `${r.from} -> ${to}`).toBe(false);
      }
    }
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

  it("sends a retired page to the page closest to it", () => {
    const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
    expect(to.get("/tools/lens")).toBe(ROUTES.themeEditor);
    expect(to.get("/lens")).toBe(ROUTES.themeEditor);
  });

  it("sends Connectors, the first name of Data sources, to the same page under the new one", () => {
    const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
    expect(to.get("/connectors")).toBe(ROUTES.dataSources);
    for (const page of DATA_SOURCE_PAGES) expect(to.get(`/connectors/${page.slug}`)).toBe(dataSourceHref(page.slug));
  });
});

/**
 * The test above reads today's catalogs, as the redirect list does, so it can't see a demo that was renamed or removed.
 * This one reads the addresses the Next.js site had, frozen in a fixture.
 */
describe("addresses the Next.js site answered", () => {
  const to = new Map(REDIRECTS.map((r) => [r.from, r.to]));
  /** The old address has a rule, and the rule ends on a page the site has today. */
  const lands = (from: string) => {
    const target = to.get(from);
    expect(target, `${from} has no redirect`).toBeDefined();
    expect(isSitePage((target ?? "").split("?")[0]), `${from} -> ${target}`).toBe(true);
  };

  it("holds the lists as they were frozen", () => {
    expect(NEXTJS_CHART_SLUGS).toHaveLength(142);
    expect(NEXTJS_DASHBOARD_SLUGS).toHaveLength(31);
    expect(NEXTJS_MAP_EXAMPLE_SLUGS).toHaveLength(12);
  });

  it("still lands every chart demo on a page", () => {
    for (const slug of NEXTJS_CHART_SLUGS) lands(`/c/${slug}`);
  });

  it("still lands every dashboard on a page, from each root the section has had", () => {
    for (const root of NEXTJS_DASHBOARD_ROOTS) {
      lands(root);
      for (const slug of NEXTJS_DASHBOARD_SLUGS) lands(`${root}/${slug}`);
    }
  });

  it("still lands every map example and every moved page on a page", () => {
    for (const slug of NEXTJS_MAP_EXAMPLE_SLUGS) lands(`/maps/examples/${slug}`);
    for (const page of NEXTJS_PAGES) lands(page);
  });
});

describe("Netlify's _redirects file", () => {
  const rules = (text: string) => text.split("\n").filter((line) => line && !line.startsWith("#"));

  it("answers every old address with a forced 301 to its new page", () => {
    const lines = rules(netlifyRedirects(REDIRECTS));
    for (const { from, to } of REDIRECTS) expect(lines, from).toContain(`${from}  ${to}  301!`);
    for (const line of lines) expect(line).toMatch(/^\/\S*  (\S+  )?\/\S*  301!$/);
  });

  it("sends a query it matches on before the plain rule for the same address", () => {
    const lines = rules(netlifyRedirects(REDIRECTS));
    const query = lines.indexOf(`/maps  map=:value  ${ROUTES.allMaps}?map=:value  301!`);
    expect(query).toBeGreaterThanOrEqual(0);
    expect(lines.indexOf(`/maps  ${ROUTES.maps}  301!`)).toBe(query + 1);
    expect(lines.length).toBe(REDIRECTS.length + REDIRECTS.filter((r) => r.withQuery).length);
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
