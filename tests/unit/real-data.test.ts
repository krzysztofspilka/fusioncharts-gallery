import { describe, expect, it } from "vitest";
import { categoricalTable, cited, copyAttrs, needReal, points, realData, sample, siteOf, sourceLine, unitText, type Real } from "@/lib/real-data";
import { COLUMN_BAR } from "@/lib/real-data/column-bar";

/**
 * Every group module in src/lib/real-data, including those only lazy builders import. A `-shared` module holds plain
 * series that several groups' modules draw on, not datasets keyed by demo.
 */
const MODULES = import.meta.glob<Record<string, unknown>>(["../../src/lib/real-data/*.ts", "!../../src/lib/real-data/index.ts", "!../../src/lib/real-data/types.ts", "!../../src/lib/real-data/*-shared.ts"], {
  eager: true,
});

const ENTRIES = Object.entries(MODULES).flatMap(([file, mod]) =>
  Object.values(mod).flatMap((table) => Object.entries(table as Record<string, Real>).map(([slug, set]) => ({ file, slug, set }))),
);

/**
 * Datasets whose sources all sit on one site, each with the reason it is still sound. Keep this list short: a second,
 * independent site is always the better fix.
 */
const ONE_SITE: Record<string, string> = {};

describe("real data modules", () => {
  it("are found, one entry per demo", () => {
    expect(Object.keys(MODULES).length).toBeGreaterThan(0);
    expect(new Set(ENTRIES.map((e) => e.slug)).size).toBe(ENTRIES.length);
  });

  it("give every dataset a short caption and a source line of one or two names", () => {
    for (const { slug, set } of ENTRIES) {
      const { caption, source } = set.copy;
      expect(caption.length, slug).toBeLessThanOrEqual(60);
      expect(caption, slug).toMatch(/^[A-Z0-9]/);
      expect(caption, slug).not.toMatch(/[.·]$|·/);
      expect(source.length, slug).toBeGreaterThanOrEqual(1);
      expect(source.length, slug).toBeLessThanOrEqual(2);
      // A name with "and" or a comma in it would make the line list three or more.
      for (const name of source) expect(name, slug).not.toMatch(/ and |, |·/);
    }
  });

  it("confirm every dataset in at least two pages, each linked once", () => {
    for (const { slug, set } of ENTRIES) {
      expect(set.sources.length, slug).toBeGreaterThanOrEqual(2);
      expect(new Set(set.sources.map((s) => s.url)).size, slug).toBe(set.sources.length);
      for (const s of set.sources) {
        expect(s.url, slug).toMatch(/^https?:\/\/[^\s]+$/);
        expect(s.name.trim(), slug).not.toBe("");
        expect(s.name, slug).not.toContain("·");
      }
      if (set.note) expect(set.note, slug).not.toContain("·");
    }
  });

  it("confirm every dataset on at least two different sites, apart from the listed exceptions", () => {
    const oneSite = ENTRIES.filter(({ set }) => new Set(set.sources.map((s) => siteOf(s.url))).size < 2).map((e) => e.slug);
    expect(oneSite.filter((slug) => !(slug in ONE_SITE)), "datasets whose sources all sit on one site").toEqual([]);
    expect(Object.keys(ONE_SITE).filter((slug) => !oneSite.includes(slug)), "exceptions that are no longer needed").toEqual([]);
    for (const [slug, why] of Object.entries(ONE_SITE)) expect(why.length, slug).toBeGreaterThan(40);
  });

  it("give every series one value per category", () => {
    for (const { slug, set } of ENTRIES) {
      const data = set.data as { kind?: string };
      if (data.kind === "categorical") {
        const d = set.data as { categories: string[]; series: { values: unknown[] }[]; detail?: { values: unknown[] }; widths?: number[] };
        for (const s of d.series) expect(s.values.length, slug).toBe(d.categories.length);
        if (d.detail) expect(d.detail.values.length, slug).toBe(d.categories.length);
        if (d.widths) {
          expect(d.widths.length, slug).toBe(d.categories.length);
          expect(Math.round(d.widths.reduce((a, b) => a + b, 0) * 10) / 10, slug).toBe(100);
        }
      }
      if (data.kind === "stack-groups") {
        const d = set.data as { categories: string[]; groups: { stacks: { values: unknown[] }[] }[]; colourBy: string; hues: number[] };
        for (const g of d.groups) for (const s of g.stacks) expect(s.values.length, slug).toBe(d.categories.length);
        const hues = d.colourBy === "group" ? d.groups.length : Math.max(...d.groups.map((g) => g.stacks.length));
        expect(d.hues.length, slug).toBe(hues);
      }
    }
  });
});

describe("realData and needReal", () => {
  it("return a demo's dataset of the kind its builder reads", () => {
    expect(realData("column-chart", "categorical")).toBe(COLUMN_BAR["column-chart"]);
    expect(needReal("stacked-grouped-column", "stack-groups").data.groups.length).toBe(2);
  });

  it("return nothing for a demo still on generated data, which needReal refuses", () => {
    expect(realData("candlestick", "categorical")).toBeUndefined();
    expect(() => needReal("candlestick", "categorical")).toThrow(/No real data/);
  });

  it("throw when the data has another shape than the builder reads", () => {
    expect(() => realData("column-chart", "stack-groups")).toThrow(/categorical/);
  });
});

describe("copy helpers", () => {
  const copy = { caption: "Highest peak on every continent", source: ["USGS", "Explorersweb"] as const, xAxis: "Continent", yAxis: "Height", suffix: " m" };

  it("turn the copy into a caption, a source line, axis names and units", () => {
    expect(sourceLine(copy)).toBe("Source: USGS and Explorersweb");
    expect(sourceLine({ caption: "x", source: ["NASA"] })).toBe("Source: NASA");
    // The source line sits under the chart, so the chart's own subtitle stays empty.
    expect(copyAttrs(copy)).not.toHaveProperty("subCaption");
    expect(copyAttrs(copy)).toMatchObject({
      caption: copy.caption,
      xAxisName: "Continent",
      yAxisName: "Height",
      numberSuffix: " m",
      formatNumberScale: "0",
    });
  });

  it("leave units off for charts that print shares, and add axis limits where the copy has them", () => {
    expect(copyAttrs(copy, false)).not.toHaveProperty("numberSuffix");
    expect(copyAttrs({ ...copy, range: { min: 0, max: 24, steps: 4 } })).toMatchObject({ yAxisMinValue: "0", yAxisMaxValue: "24", numDivLines: "3" });
  });

  it("draw no title for generated data", () => {
    const attrs = copyAttrs({ xAxis: "Quarter", prefix: "$", scale: true });
    expect(attrs).not.toHaveProperty("caption");
    expect(attrs).toMatchObject({ numberPrefix: "$", formatNumberScale: "1" });
  });

  it("print values with their unit and thousands separators", () => {
    expect(unitText(copy)(8849)).toBe("8,849 m");
    expect(unitText({ suffix: " °C" })(-65)).toBe("-65 °C");
    expect(unitText({ prefix: "$" })(1234.5)).toBe("$1,234.5");
    expect(unitText({})(null)).toBe("–");
  });
});

describe("tables and points", () => {
  const set = needReal("column-chart", "categorical");

  it("build the data summary with the detail column and units", () => {
    const table = categoricalTable(set);
    expect(table.head).toEqual(["Continent", "Peak", "Height"]);
    expect(table.rows[0]).toEqual(["Asia", "Everest", "8,849 m"]);
  });

  it("give each point its value and a tooltip that names the detail", () => {
    const [first] = points(set);
    expect(first).toMatchObject({ label: "Asia", value: "8849" });
    expect(first.toolText).toBe("<b>Asia</b><br/>Peak: Everest<br/>8,849 m");
  });

  it("cite the sources of real data and nothing for generated data", () => {
    expect(cited(set).sources).toBe(set.sources);
    expect(cited(sample({}, { kind: "categorical", categories: [], series: [] }))).toEqual({});
  });
});
