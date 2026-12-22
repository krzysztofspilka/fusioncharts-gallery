import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { CHARTS, GROUPS } from "@/lib/catalog";
import { getContent } from "@/lib/catalog/content";
import { buildDemo } from "@/lib/builders";
import { codeFiles, installSteps, snippetFiles, type Framework, type SnippetSource } from "@/lib/chart-export";

const mapSource = (map: string, title: string): SnippetSource => ({
  title,
  type: `maps/${map}`,
  packs: ["maps"],
  map,
  config: { type: `maps/${map}`, dataSource: { chart: { caption: title }, data: [] } },
});

const FRAMEWORKS: Framework[] = ["react", "typescript", "angular", "javascript", "html"];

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

test.describe("catalog data", () => {
  test("every chart type in the fusioncharts package has a demo", () => {
    const covered = new Set(CHARTS.map((c) => c.type));
    const available = packageChartTypes();
    expect(available.length).toBeGreaterThan(100);
    expect(available.filter((t) => !covered.has(t))).toEqual([]);
  });

  test("slugs are unique and every group has demos", () => {
    expect(new Set(CHARTS.map((c) => c.slug)).size).toBe(CHARTS.length);
    for (const group of GROUPS) expect(group.items.length).toBeGreaterThan(0);
  });

  test("every demo has complete copy", () => {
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

  test("every demo builds a config and a data table", () => {
    for (const c of CHARTS) {
      for (const mode of ["light", "dark"] as const) {
        const demo = buildDemo(c.slug, mode, 0);
        expect(demo, `${c.slug} ${mode}`).not.toBeNull();
        expect(demo!.config.type).toBe(c.type);
        expect(demo!.table.rows.length, c.slug).toBeGreaterThan(0);
      }
    }
  });

  test("shuffle changes the data of every demo", () => {
    for (const c of CHARTS) {
      const a = buildDemo(c.slug, "light", 0)!;
      const b = buildDemo(c.slug, "light", 3)!;
      const before = JSON.stringify([a.config.dataSource, a.config.timeseries?.rows, a.table.rows]);
      const after = JSON.stringify([b.config.dataSource, b.config.timeseries?.rows, b.table.rows]);
      expect(after, c.slug).not.toBe(before);
    }
  });

  test("every snippet is complete and free of comments", () => {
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
        if (fw === "react" || fw === "typescript") expect(all).toContain("ReactFC.fcRoot(");
      }
      for (const pm of ["npm", "pnpm", "yarn", "cdn"] as const) {
        expect(installSteps(c.slug, pm).length, `${c.slug} ${pm}`).toBe(pm === "cdn" ? 3 : 4);
      }
    }
  });

  test("real-time demos stream data in their snippets", () => {
    for (const c of CHARTS.filter((x) => buildDemo(x.slug, "light")?.config.feed)) {
      for (const fw of FRAMEWORKS) {
        expect(codeFiles(c.slug, "light", fw).map((f) => f.code).join("\n"), `${c.slug} ${fw}`).toContain("feedData(nextFeed())");
      }
    }
  });

  test("the Charts page holds no map demos: maps have their own page", () => {
    expect(CHARTS.filter((c) => c.type.startsWith("maps/"))).toEqual([]);
    expect(GROUPS.map((g) => g.id)).not.toContain("maps");
  });

  test("map snippets import maps outside the core package from fusionmaps", () => {
    expect(snippetFiles(mapSource("france", "France"), "react")[0].code).toContain('from "fusionmaps/maps/es/fusioncharts.france"');
    expect(snippetFiles(mapSource("world", "World"), "react")[0].code).not.toContain("fusionmaps");
  });
});
