import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FUSIONCHARTS, KINDS, LIBRARIES, RIVALS, rivalsOf } from "@/lib/comparisons";
import { siteOf } from "@/lib/comparisons/links";
import { comparisonDescription, sourcesOf } from "@/lib/comparisons/pages";
import { DYNAMIC_DEFAULT, parseDynamic } from "@/lib/comparisons/dynamic";
import { COMPARISON_PAGES, DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";
import { ROW_GROUPS, ROWS, rowsOf } from "@/lib/comparisons/rows";
import { STATS } from "@/lib/comparisons/stats.gen";
import { widgetOf } from "@/lib/comparisons/widgets";
import made from "@/lib/comparisons/made.json";
import { LAST_YEAR, solarIn } from "@/components/integrations/demos/data/solar";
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

describe("the two charts on each comparison", () => {
  const file = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
  const halves = RIVALS.flatMap((library) => widgetOf(library).map((half) => ({ ...half, slug: library.slug })));

  it("puts FusionCharts first, then the library", () => {
    for (const library of RIVALS) expect(widgetOf(library).map((half) => half.name)).toEqual(["FusionCharts", library.name]);
  });

  it("draws the same five countries with the same numbers, as Ember has them for 2024", () => {
    expect(LAST_YEAR).toBe(2024);
    const countries = ["Japan", "Germany", "Brazil", "Spain", "Italy"];
    const values = countries.map((name) => String(solarIn(name).twh.at(-1)));
    for (const { code, file: name } of halves) {
      expect(code.match(/Japan|Germany|Brazil|Spain|Italy/g), name).toEqual(countries);
      expect(code.match(new RegExp(`(?<![\\w.#])(?:${values.map((v) => v.replace(".", "\\.")).join("|")})(?![\\w.])`, "g")), name).toEqual(values);
    }
  });

  it("shows code without comments", () => {
    for (const { code, file: name } of halves) expect(code, name).not.toMatch(/\/\*|(^|\s)\/\/|^\s*#/m);
  });

  it("runs the very file it shows, or a picture or bundle made from it", () => {
    const drawings = file("src/components/comparisons/drawings.ts");
    const hashes: Record<string, string> = made;
    for (const { slug, preview, file: name } of halves) {
      if (preview.kind === "none") continue;
      if (name in hashes) {
        expect(hashes[name], `${name} changed: run pnpm gen:comparison-demos`).toBe(createHash("sha256").update(file(`src/lib/comparisons/code/${name}`)).digest("hex"));
        const files = preview.kind === "picture" ? [`${slug}-light.webp`, `${slug}-dark.webp`] : [`${slug}.js`, `${slug}-licenses.txt`];
        for (const f of files) expect(existsSync(join(process.cwd(), "public/comparisons", f)), f).toBe(true);
      } else {
        expect(preview.kind, slug).toBe("live");
        expect(drawings, name).toContain(`import("@/lib/comparisons/code/${name}")`);
      }
    }
  });

  it("draws no chart of the libraries whose licenses don't cover a page like this, and never installs them", () => {
    const undrawn = halves.filter((half) => half.preview.kind === "none");
    expect(undrawn.map((half) => half.slug)).toEqual(["highcharts", "apexcharts", "syncfusion", "kendo-ui"]);
    const { dependencies, devDependencies } = JSON.parse(file("package.json"));
    for (const name of Object.keys({ ...dependencies, ...devDependencies })) expect(name).not.toMatch(/highcharts|apexcharts|syncfusion|kendo|progress/);
  });

  it("ships amCharts' license beside its files, as the license asks", () => {
    expect(file("public/comparisons/amcharts-license.txt")).toBe(file("node_modules/@amcharts/amcharts5/LICENSE"));
  });
});

describe("comparison pages", () => {
  it("are the overview, Dynamic Comparison and one page per library, FusionCharts aside", () => {
    expect(COMPARISON_PAGES).toEqual([ROUTES.comparisons, DYNAMIC_PATH, ...RIVALS.map((library) => comparisonHref(library.slug))]);
    expect(RIVALS.map((l) => l.slug)).not.toContain("dynamic");
    expect(COMPARISON_PAGES).not.toContain(comparisonHref("fusioncharts"));
  });

  it("describe themselves for search results with what each library is best known for, each in its own words", () => {
    const seen = new Set<string>();
    for (const library of RIVALS) {
      const description = comparisonDescription(library);
      expect(description.length, description).toBeGreaterThanOrEqual(100);
      expect(description.length, description).toBeLessThanOrEqual(160);
      expect(library.intro.endsWith(description.replace(/ Every fact has a source\.$/, "")), description).toBe(true);
      expect(description).toContain("FusionCharts");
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
