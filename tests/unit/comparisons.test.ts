import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FUSIONCHARTS, KINDS, LIBRARIES, RIVALS, rivalsOf } from "@/lib/comparisons";
import { comparisonDescription, siteOf, sourcesOf } from "@/lib/comparisons/pages";
import { DYNAMIC_DEFAULT, parseDynamic } from "@/lib/comparisons/dynamic";
import { COMPARISON_PAGES, DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";
import { ROW_GROUPS, ROWS, rowsOf } from "@/lib/comparisons/rows";
import { STATS } from "@/lib/comparisons/stats.gen";
import { SITE_PAGES } from "@/lib/discovery/pages";
import { MARKDOWN_PAGES } from "@/lib/markdown/paths";
import { ROUTES } from "@/lib/routes";

/** The Comparisons section's data: every library's facts, sources and points, and the section's place in the site lists. */

describe("comparison data", () => {
  it("has FusionCharts and the libraries it is compared with", () => {
    expect(FUSIONCHARTS).toBeDefined();
    expect(RIVALS.length).toBeGreaterThanOrEqual(22);
  });

  it("puts every library in one of the two groups, each with libraries in it", () => {
    for (const library of LIBRARIES) expect(KINDS.map((k) => k.kind), library.slug).toContain(library.kind);
    for (const { kind } of KINDS) expect(rivalsOf(kind).length, kind).toBeGreaterThan(0);
    expect(KINDS.flatMap(({ kind }) => rivalsOf(kind)).length).toBe(RIVALS.length);
  });

  it("has a logo for every library, and counts for every library with packages", () => {
    for (const library of LIBRARIES) {
      expect(library.logo, library.slug).toBe(`/brand/libraries/${library.slug}.webp`);
      if (library.slug !== FUSIONCHARTS?.slug) expect(existsSync(join(process.cwd(), "public", library.logo)), library.logo).toBe(true);
      expect(library.changelog, library.slug).toMatch(/^https:\/\//);
      // Counts are numbers a page can print: a null or a missing one means the stats script met an answer it didn't expect.
      if (library.packages.npm?.length || library.packages.pypi) {
        expect(STATS[library.slug]?.downloads?.count, `${library.slug}: downloads`).toBeGreaterThan(0);
        expect(STATS[library.slug]?.releases?.perYear, `${library.slug}: releases`).toBeGreaterThanOrEqual(0);
      }
      if (library.packages.github) expect(STATS[library.slug]?.stars, `${library.slug}: stars`).toBeGreaterThan(0);
    }
  });

  it("gives every library every row, each a short answer with at least one source", () => {
    for (const library of LIBRARIES) {
      for (const row of ROWS) {
        const fact = library.facts[row.key];
        expect(fact, `${library.slug}: ${row.key}`).toBeDefined();
        expect(fact.value.trim().length, `${library.slug}: ${row.key}`).toBeGreaterThan(0);
        expect(fact.value.length, `${library.slug}: ${row.key} "${fact.value}"`).toBeLessThanOrEqual(40);
        expect(fact.sources.length, `${library.slug}: ${row.key}`).toBeGreaterThanOrEqual(1);
        for (const source of fact.sources) {
          expect(source.url, `${library.slug}: ${row.key}`).toMatch(/^https:\/\//);
          expect(source.name.trim().length, `${library.slug}: ${row.key}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("confirms each library's facts on at least two different sites", () => {
    for (const library of LIBRARIES) {
      const sites = new Set(sourcesOf(library).map((source) => siteOf(source.url)));
      expect(sites.size, `${library.slug}: ${[...sites].join(", ")}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("gives every library FusionCharts is compared with its strengths, and where FusionCharts fits better", () => {
    for (const library of RIVALS) {
      expect(library.strengths.length, library.slug).toBeGreaterThan(0);
      expect(library.fusionFits.length, library.slug).toBeGreaterThan(0);
      for (const point of [...library.strengths, ...library.fusionFits]) expect(point.trim().length, library.slug).toBeGreaterThan(0);
    }
  });

  it("keeps the copy short and plain", () => {
    for (const library of LIBRARIES) {
      expect(library.tagline.length, `${library.slug}: "${library.tagline}"`).toBeLessThanOrEqual(40);
      expect(library.checked, library.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const copy = [library.tagline, library.intro, ...library.strengths, ...library.fusionFits, ...Object.values(library.facts).flatMap((f) => [f.value, f.note ?? ""])];
      for (const text of copy) expect(text, library.slug).not.toContain("·");
    }
  });

  it("opens each comparison the way the owner asked: what the two share, then that they differ", () => {
    for (const library of RIVALS) {
      expect(library.intro, library.slug).toMatch(new RegExp(`^We compare FusionCharts with ${library.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.`));
      expect(library.intro.split(/\s+/).length, library.slug).toBeLessThanOrEqual(60);
    }
  });

  it("splits the rows into the four groups, in order", () => {
    expect(ROW_GROUPS.map((g) => g.label)).toEqual(["Licensing", "Features", "Adoption", "Enterprise maturity"]);
    expect(ROW_GROUPS.flatMap((g) => rowsOf(g.key))).toEqual(ROWS);
  });

  it("uses each slug once, and only the rows the tables know", () => {
    const slugs = LIBRARIES.map((library) => library.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const keys = new Set(ROWS.map((row) => row.key));
    expect(keys.size).toBe(ROWS.length);
  });
});

describe("comparison pages", () => {
  it("are the overview, Dynamic Comparison and one page per library, FusionCharts aside", () => {
    expect(COMPARISON_PAGES).toEqual([ROUTES.comparisons, DYNAMIC_PATH, ...RIVALS.map((library) => comparisonHref(library.slug))]);
    expect(RIVALS.map((l) => l.slug)).not.toContain("dynamic");
    expect(COMPARISON_PAGES).not.toContain(comparisonHref("fusioncharts"));
  });

  it("describe themselves for search results in whole sentences of the page's intro, each its own", () => {
    const seen = new Set<string>();
    for (const library of RIVALS) {
      const description = comparisonDescription(library);
      expect(description.length, description).toBeGreaterThanOrEqual(100);
      expect(description.length, description).toBeLessThanOrEqual(160);
      expect(description.startsWith(library.intro.split(" ").slice(0, 5).join(" ")), description).toBe(true);
      expect(seen.has(description), description).toBe(false);
      seen.add(description);
    }
  });

  it("are in the sitemap list and have Markdown twins", () => {
    for (const path of COMPARISON_PAGES) {
      expect(SITE_PAGES, path).toContain(path);
      expect(MARKDOWN_PAGES, path).toContain(path);
    }
  });
});

describe("Dynamic Comparison", () => {
  it("starts with Highcharts and ECharts beside FusionCharts, when the address names none", () => {
    expect(parseDynamic(null)).toEqual(["highcharts", "echarts"]);
    for (const slug of DYNAMIC_DEFAULT) expect(RIVALS.map((l) => l.slug)).toContain(slug);
  });

  it("reads the address: known libraries only, each once, in order, and none for an empty list", () => {
    expect(parseDynamic("chart-js,nope,Chart-JS,highcharts,fusioncharts")).toEqual(["chart-js", "highcharts"]);
    expect(parseDynamic("")).toEqual([]);
  });
});
