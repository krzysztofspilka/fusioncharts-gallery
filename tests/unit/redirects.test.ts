import { describe, expect, it } from "vitest";
import { REDIRECTS } from "@/lib/redirects";
import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { isWithin, ROUTES } from "@/lib/routes";

const NEW_ROOTS = ["/demos", "/tools", ROUTES.solutions];

describe("redirects from old addresses", () => {
  it("has one rule for each old address", () => {
    const from = REDIRECTS.map((r) => r.from);
    expect(new Set(from).size).toBe(from.length);
  });

  it("never covers a page of the new site", () => {
    const allowed = new Set<string>([ROUTES.mapExamples]);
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
});
