import { describe, expect, it } from "vitest";
import { sectionOf, SECTION_HOME } from "@/lib/sections";
import { neighboursIn } from "@/lib/neighbours";
import { CHARTS, categoryOf, chartHref, groupsIn, neighbors } from "@/lib/catalog";
import { MAP_CHARTS } from "@/lib/catalog/map-charts";

describe("site sections", () => {
  it("maps every page with a sidebar to its section", () => {
    expect(sectionOf("/demos/charts")).toBe("charts");
    expect(sectionOf("/demos/charts/column-chart")).toBe("charts");
    expect(sectionOf("/demos/stock")).toBe("stock");
    expect(sectionOf("/demos/stock/candlestick")).toBe("stock");
    expect(sectionOf("/demos/maps")).toBe("maps");
    expect(sectionOf("/demos/maps/browse")).toBe("maps");
    expect(sectionOf("/demos/maps/examples/route-map")).toBe("maps");
    expect(sectionOf("/demos/dashboards")).toBe("dashboards");
    expect(sectionOf("/demos/dashboards/trading-desk")).toBe("dashboards");
    expect(sectionOf("/comparisons")).toBe("comparisons");
    expect(sectionOf("/data-sources")).toBe("data-sources");
    expect(sectionOf("/integrations/zustand")).toBe("integrations");
    expect(sectionOf("/docs/charts/radar")).toBe("docs");
  });

  it("gives other pages no sidebar", () => {
    for (const path of ["/", "/tools/theme-editor", "/solutions", "/demos/mapsx", "/demos", null]) expect(sectionOf(path)).toBeNull();
  });

  it("links each section's home to its overview", () => {
    expect(Object.values(SECTION_HOME).map((h) => h.href)).toEqual(["/demos/charts", "/demos/stock", "/demos/maps", "/demos/dashboards", "/comparisons", "/data-sources", "/integrations", "/docs"]);
  });
});

describe("neighbours in a list", () => {
  const list = ["a", "b", "c"];
  const link = (s: string) => ({ href: `/${s}`, title: s });

  it("has no previous item at the start and no next item at the end", () => {
    expect(neighboursIn(list, 0, link)).toEqual({ prev: undefined, next: { href: "/b", title: "b" } });
    expect(neighboursIn(list, 2, link)).toEqual({ prev: { href: "/b", title: "b" }, next: undefined });
  });

  it("has neither for an item that isn't in the list", () => {
    expect(neighboursIn(list, -1, link)).toEqual({ prev: undefined, next: undefined });
  });
});

describe("chart catalog", () => {
  it("has a unique slug for every demo", () => {
    const slugs = CHARTS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("puts every demo in exactly one category page", () => {
    const listed = [...groupsIn("charts"), ...groupsIn("stock")].flatMap((g) => g.items.map((c) => c.slug));
    expect(new Set(listed).size).toBe(listed.length);
    for (const slug of listed) expect(["charts", "stock"]).toContain(categoryOf(slug));
  });

  it("keeps Prev and Next inside a demo's own category", () => {
    for (const c of CHARTS) {
      const { prev, next } = neighbors(c.slug);
      for (const n of [prev, next]) if (n) expect(categoryOf(n.slug), c.slug).toBe(categoryOf(c.slug));
    }
  });

  it("opens each demo from its own category, and map chart examples from the Maps section", () => {
    for (const m of MAP_CHARTS) expect(chartHref(m)).toBe(`/demos/maps/examples/${m.slug}`);
    for (const category of ["charts", "stock"] as const) {
      for (const c of groupsIn(category).flatMap((g) => g.items)) expect(chartHref(c)).toBe(`/demos/${category}/${c.slug}`);
    }
  });
});
