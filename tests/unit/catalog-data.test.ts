import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
// The lazy builder families, imported up front so the test runner resolves their "@/" paths.
import "@/lib/builders/stock";
import "@/lib/builders/creative";
import "@/lib/builders/market";
import "@/lib/builders/globe";
import "@/lib/builders/hierarchy";
import "@/lib/builders/voronoi";
import "@/lib/builders/shapes";
import "@/lib/builders/heatmap-advanced";
import "@/lib/builders/pictorial";
import { CHARTS, GROUPS } from "@/lib/catalog";
import { getContent } from "@/lib/catalog/content";
import { buildDemo, loadAllBuilders, type Demo } from "@/lib/builders";
import { codeFiles, installSteps, snippetFiles, type Framework, type SnippetSource } from "@/lib/chart-export";

const mapSource = (map: string, title: string): SnippetSource => ({
  title,
  type: `maps/${map}`,
  packs: ["maps"],
  map,
  config: { type: `maps/${map}`, dataSource: { chart: { caption: title }, data: [] } },
});

// The code tabs; the AI prompt tab is Markdown, checked in tests/unit/ai-prompt.test.ts.
const FRAMEWORKS: Framework[] = ["react", "typescript", "angular", "svelte", "javascript", "html"];

function packageChartTypes(): string[] {
  const root = join(process.cwd(), "node_modules/fusioncharts");
  const types = new Set<string>();
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const index = join(root, dir.name, "index.js");
    let source = "";
    try {
      source = readFileSync(index, "utf8");
    } catch {
      continue;
    }
    for (const match of source.matchAll(/from ?"\.\.\/viz\/([a-z0-9-]+)"/g)) types.add(match[1]);
  }
  return [...types].sort();
}


/**
 * Charts groups that still draw generated sample data. Each moves to real data, confirmed in two sources, as described
 * in docs/real-world-data/README.md: remove a group here when all its data lands. Until then, a demo of the group that
 * already cites sources is checked as real.
 */
const GENERATED = new Set<string>([]);

/**
 * Stock & Trading demos with no open source behind them: trading volume, intraday prices and order books are not
 * published under terms that allow a public site, and real prices rarely hold five textbook patterns in a row. They
 * draw simulated data and say so; every other Stock & Trading demo draws real data (docs/real-world-data/stock.md).
 */
const SIMULATED = new Set<string>([
  "stock-chart-with-volume",
  "real-time-candlestick",
  "money-flow-chart",
  "intraday-with-vwap",
  "depth-chart",
  "volume-profile",
  "order-book",
  "on-balance-volume",
  "anchored-vwap",
  "chaikin-money-flow",
  "candlestick-patterns",
]);

const demosIn = (pick: (group: (typeof GROUPS)[number]) => boolean) => GROUPS.filter(pick).flatMap((g) => g.items);

const groupOf = (slug: string) => GROUPS.find((g) => g.items.some((c) => c.slug === slug))!.id;

/** Everything a reader sees of a demo's data: its config, its FusionTime rows and its data summary. */
const drawn = (demo: Demo) => JSON.stringify([demo.config.dataSource, demo.config.timeseries?.rows, demo.table.rows]);

beforeAll(loadAllBuilders);

// Each test builds every demo, in under a second on a laptop; the limit leaves room for a slow CI runner.
describe("catalog data", { timeout: 60_000 }, () => {
  it("every chart type in the fusioncharts package has a demo", () => {
    const covered = new Set(CHARTS.map((c) => c.type));
    const available = packageChartTypes();
    expect(available.length).toBeGreaterThan(100);
    expect(available.filter((t) => !covered.has(t))).toEqual([]);
  });

  it("slugs are unique and every group has demos", () => {
    expect(new Set(CHARTS.map((c) => c.slug)).size).toBe(CHARTS.length);
    for (const group of GROUPS) expect(group.items.length).toBeGreaterThan(0);
  });

  it("every demo has complete copy", () => {
    for (const c of CHARTS) {
      const content = getContent(c.slug);
      expect(content, c.slug).toBeDefined();
      expect(c.blurb, c.slug).not.toBe("");
      expect(c.blurb, c.slug).not.toMatch(/\.$/);
      expect(content!.description.split(/\s+/).length, c.slug).toBeGreaterThan(20);
      expect(c.tags.length, c.slug).toBeGreaterThanOrEqual(3);
      expect(content!.bestFor.intro, c.slug).not.toBe("");
      expect(content!.bestFor.points.length, c.slug).toBeGreaterThanOrEqual(4);
      for (const point of content!.bestFor.points) expect(point, c.slug).toMatch(/^[^:]+: .+/);
    }
  });

  it("every demo builds a config and a data table", () => {
    for (const c of CHARTS) {
      for (const mode of ["light", "dark"] as const) {
        const demo = buildDemo(c.slug, mode, 0);
        expect(demo, `${c.slug} ${mode}`).not.toBeNull();
        expect(demo!.config.type).toBe(c.type);
        expect(demo!.table.rows.length, c.slug).toBeGreaterThan(0);
      }
    }
  });

  it("demos show real data: the same for every seed, with a source line and two sources or more", () => {
    const cites = (slug: string) => Boolean(buildDemo(slug, "light", 0)?.sources);
    const real = [
      ...demosIn((g) => !g.category).filter((c) => !GENERATED.has(groupOf(c.slug)) || cites(c.slug)),
      ...demosIn((g) => g.id === "stock").filter((c) => !SIMULATED.has(c.slug)),
      // Market & Economy: every demo draws real data, so one that cites nothing fails here.
      ...demosIn((g) => Boolean(g.category) && g.id !== "stock"),
    ];
    expect(real.length).toBeGreaterThan(0);
    for (const c of real) {
      const demo = buildDemo(c.slug, "light", 0)!;
      expect(drawn(buildDemo(c.slug, "light", 3)!), c.slug).toBe(drawn(demo));
      // The source line sits under the chart, outside the chart's own subtitle.
      expect(demo.source, c.slug).toMatch(/^Source: /);
      expect(JSON.stringify(demo.config.dataSource), c.slug).not.toContain("Source: ");
      expect(demo.sources?.length ?? 0, c.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it("Stock demos with no open source say their data is simulated, and cite nothing", () => {
    const stock = new Set(demosIn((g) => g.id === "stock").map((c) => c.slug));
    for (const slug of SIMULATED) {
      expect(stock.has(slug), slug).toBe(true);
      const demo = buildDemo(slug, "light", 0)!;
      expect(demo.sources, slug).toBeUndefined();
      expect(demo.source, slug).toMatch(/^Simulated data: /);
      expect(JSON.stringify(demo.config.dataSource), slug).not.toContain("Source: ");
    }
  });

  it("demos on generated data change with the seed, so none of it is fixed", () => {
    const generated = demosIn((g) => g.category === "stock" || GENERATED.has(g.id)).filter((c) => !buildDemo(c.slug, "light", 0)?.sources);
    for (const c of generated) {
      expect(drawn(buildDemo(c.slug, "light", 3)!), c.slug).not.toBe(drawn(buildDemo(c.slug, "light", 0)!));
    }
  });

  it("every snippet is complete and free of comments", () => {
    for (const c of CHARTS) {
      for (const fw of FRAMEWORKS) {
        const files = codeFiles(c.slug, "light", fw, 0);
        expect(files.length, `${c.slug} ${fw}`).toBeGreaterThan(0);
        const all = files.map((f) => f.code).join("\n");
        expect(all, `${c.slug} ${fw}`).toContain(c.type);
        expect(all, `${c.slug} ${fw}`).not.toMatch(/^\s*(\/\/|\/\*)|\s\/\/ |<!--/m);
        if (fw === "javascript") expect(all).toMatch(/\w+\(FusionCharts\);/);
        if (fw === "html") expect(all).toContain("chart.render();");
        if (fw === "angular") expect(all).toContain("FusionChartsModule.fcRoot(");
        if (fw === "svelte") expect(all).toMatch(/^ {2}fcRoot\(FusionCharts, /m);
        if (fw === "react" || fw === "typescript") expect(all).toContain("ReactFC.fcRoot(");
      }
      for (const pm of ["npm", "pnpm", "yarn", "cdn"] as const) {
        expect(installSteps(c.slug, pm).length, `${c.slug} ${pm}`).toBe(pm === "cdn" ? 3 : 5);
      }
    }
  });

  it("real-time demos stream data in their snippets", () => {
    for (const c of CHARTS.filter((x) => buildDemo(x.slug, "light")?.config.feed)) {
      for (const fw of FRAMEWORKS) {
        expect(codeFiles(c.slug, "light", fw).map((f) => f.code).join("\n"), `${c.slug} ${fw}`).toContain("feedData(nextFeed())");
      }
    }
  });

  it("the Charts page holds no map demos: maps have their own page", () => {
    expect(CHARTS.filter((c) => c.type.startsWith("maps/"))).toEqual([]);
    expect(GROUPS.map((g) => g.id)).not.toContain("maps");
  });

  it("map snippets import maps outside the core package from fusionmaps", () => {
    expect(snippetFiles(mapSource("france", "France"), "react")[0].code).toContain('from "fusionmaps/maps/es/fusioncharts.france"');
    expect(snippetFiles(mapSource("world", "World"), "react")[0].code).not.toContain("fusionmaps");
  });
});
