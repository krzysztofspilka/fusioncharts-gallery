import { describe, expect, it } from "vitest";
import { FUSIONCHARTS, LIBRARIES, RIVALS } from "@/lib/comparisons";
import { comparisonDescription, siteOf, sourcesOf } from "@/lib/comparisons/pages";
import { COMPARISON_PAGES, comparisonHref } from "@/lib/comparisons/paths";
import { OVERVIEW_ROWS, ROWS } from "@/lib/comparisons/rows";
import { SITE_PAGES } from "@/lib/discovery/pages";
import { MARKDOWN_PAGES } from "@/lib/markdown/paths";
import { ROUTES } from "@/lib/routes";

/** The Comparisons section's data: every library's facts, sources and points, and the section's place in the site lists. */

describe("comparison data", () => {
  it("has FusionCharts and the libraries it is compared with", () => {
    expect(FUSIONCHARTS).toBeDefined();
    expect(RIVALS.length).toBeGreaterThanOrEqual(11);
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
      const copy = [library.tagline, library.summary, ...library.strengths, ...library.fusionFits, ...Object.values(library.facts).flatMap((f) => [f.value, f.note ?? ""])];
      for (const text of copy) expect(text, library.slug).not.toContain("·");
    }
  });

  it("uses each slug once, and only the rows the tables know", () => {
    const slugs = LIBRARIES.map((library) => library.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const keys = new Set(ROWS.map((row) => row.key));
    expect(keys.size).toBe(ROWS.length);
    for (const key of OVERVIEW_ROWS) expect(keys.has(key)).toBe(true);
  });
});

describe("comparison pages", () => {
  it("are the overview and one page per library, FusionCharts aside", () => {
    expect(COMPARISON_PAGES).toEqual([ROUTES.comparisons, ...RIVALS.map((library) => comparisonHref(library.slug))]);
    expect(COMPARISON_PAGES).not.toContain(comparisonHref("fusioncharts"));
  });

  it("describe themselves for search results in whole sentences of the library's summary, each its own", () => {
    const seen = new Set<string>();
    for (const library of RIVALS) {
      const description = comparisonDescription(library);
      expect(description.length, description).toBeGreaterThanOrEqual(100);
      expect(description.length, description).toBeLessThanOrEqual(160);
      expect(description.startsWith(library.summary.split(" ").slice(0, 3).join(" ")), description).toBe(true);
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
