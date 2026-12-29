import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHARTS, chartHref } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_DEMOS, MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { BY_ALIAS } from "@/lib/map-tree";
import { ROUTES } from "@/lib/routes";
import { MARKDOWN_PAGES, markdownPathFor } from "@/lib/markdown/paths";
import { compactJson, prettyJson, table, type MarkdownSite } from "@/lib/markdown/format";
import { dashboardChartTypes } from "@/lib/markdown/dashboards";
import { EXAMPLE_MAPS } from "@/lib/markdown/maps";
import { markdownFor } from "@/lib/markdown";

const SITE: MarkdownSite = { url: (path) => `https://example.com${path}`, updated: "2026-12-23" };

describe("Markdown twin addresses", () => {
  it("cover every demo, map example and dashboard in the catalogs", () => {
    const pages = new Set(MARKDOWN_PAGES);
    for (const chart of CHARTS) expect(pages, chart.slug).toContain(chartHref(chart));
    for (const example of MAP_EXAMPLES) expect(pages, example.slug).toContain(mapDemoHref(example.slug));
    for (const dashboard of DASHBOARDS) expect(pages, dashboard.slug).toContain(dashboardHref(dashboard.slug));
  });

  it("cover every section page, each once", () => {
    const sections = Object.entries(ROUTES).filter(([key]) => key !== "mapExamples" && key !== "report" && key !== "roadmap").map(([, path]) => path);
    for (const path of sections) expect(MARKDOWN_PAGES).toContain(path);
    expect(new Set(MARKDOWN_PAGES).size).toBe(MARKDOWN_PAGES.length);
  });

  it("put each twin at its page's address plus .md, and the home page's at /index.md", () => {
    expect(markdownPathFor("/")).toBe("/index.md");
    expect(markdownPathFor("/demos/charts/column-chart")).toBe("/demos/charts/column-chart.md");
    expect(markdownPathFor("/demos/charts")).toBe("/demos/charts.md");
    expect(markdownPathFor("/solutions")).toBe("/solutions.md");
  });

  it("ignore a query, a fragment, a trailing slash and an .html ending", () => {
    expect(markdownPathFor("/demos/maps/browse?map=europe")).toBe("/demos/maps/browse.md");
    expect(markdownPathFor("/tools/theme-editor#state")).toBe("/tools/theme-editor.md");
    expect(markdownPathFor("/demos/stock/")).toBe("/demos/stock.md");
    expect(markdownPathFor("/demos/dashboards/trading-desk.html")).toBe("/demos/dashboards/trading-desk.md");
    expect(markdownPathFor("/index.html")).toBe("/index.md");
  });

  it("give pages without a twin none", () => {
    for (const path of ["/demos/maps/examples", "/demos/charts/no-such-chart", "/thumbs/light/column-chart.svg", "/404"]) expect(markdownPathFor(path)).toBeNull();
  });
});

describe("Markdown helpers", () => {
  it("keep a pipe or a line break in a cell from breaking the table", () => {
    expect(table(["A", "B"], [["x | y", "two\nlines"]])).toBe("| A | B |\n| --- | --- |\n| x \\| y | two lines |");
  });

  it("set small objects on one line and larger ones over several", () => {
    expect(prettyJson({ data: [{ label: "A", value: "1" }] })).toBe('{\n  "data": [\n    { "label": "A", "value": "1" }\n  ]\n}');
  });

  it("show a long configuration as its shape, naming the lists it cut", () => {
    const long = { data: Array.from({ length: 2000 }, (_, i) => ({ value: String(i) })) };
    const { json, shortened, cut } = compactJson(long, 1000);
    expect(shortened).toBe(true);
    expect(JSON.parse(json).data).toHaveLength(3);
    expect(cut).toEqual([{ path: "data", count: 2000 }]);
    expect(compactJson({ a: 1 }, 1000).shortened).toBe(false);
  });
});

describe("Map example twins", () => {
  /** The source files of each live example, by slug, from its registry's `"slug": () => import("./Name")` lines. */
  const dir = join(process.cwd(), "src/components/map-demos");
  const registry = readFileSync(join(dir, "registry.tsx"), "utf8");
  const component = new Map([...registry.matchAll(/"([a-z0-9-]+)":\s*\(\)\s*=>\s*import\("\.\/([A-Za-z0-9]+)"\)/g)].map((m) => [m[1], m[2]]));
  const filesOf = (name: string) => readdirSync(dir).filter((file) => file === `${name}.tsx` || file.startsWith(`${name}.`));
  /** An example's own files, and the files they import from other examples, such as a shared projection. */
  const sourceOf = (name: string) => {
    const own = filesOf(name).map((file) => readFileSync(join(dir, file), "utf8"));
    const shared = new Set(own.flatMap((text) => [...text.matchAll(/from "\.\/([A-Za-z]+)\./g)].map((m) => m[1])).filter((other) => other !== name));
    return [...own, ...[...shared].flatMap((other) => filesOf(other).map((file) => readFileSync(join(dir, file), "utf8")))].join("\n");
  };

  it("name the map each live example opens on, from the map catalogue and the example's own code", () => {
    for (const demo of MAP_DEMOS) {
      const alias = EXAMPLE_MAPS[demo.slug];
      expect(alias, demo.slug).toBeDefined();
      expect(BY_ALIAS.has(alias), `${demo.slug}: ${alias}`).toBe(true);
      const name = component.get(demo.slug);
      expect(name, demo.slug).toBeDefined();
      expect(sourceOf(name ?? ""), `${demo.slug} uses ${alias}`).toContain(alias);
    }
  });
});

describe("Dashboard twins", () => {
  it("find the chart types every dashboard draws", () => {
    for (const dashboard of DASHBOARDS) {
      const types = dashboardChartTypes(dashboard.slug);
      expect(types.length, dashboard.slug).toBeGreaterThan(0);
    }
  });
});

describe("Every twin", () => {
  it(
    "has front matter, an H1 that matches its title, and a link to its page",
    async () => {
      for (const path of MARKDOWN_PAGES) {
        const md = await markdownFor(path, SITE);
        expect(md, path).toBeTruthy();
        const text = md ?? "";
        const [, front = ""] = text.match(/^---\n([\s\S]*?)\n---\n/) ?? [];
        const title = JSON.parse(front.match(/^title: (.*)$/m)?.[1] ?? '""') as string;
        expect(title, path).not.toBe("");
        expect(front, path).toContain(`url: "${SITE.url(path)}"`);
        expect(front, path).toMatch(/^updated: "\d{4}-\d{2}-\d{2}"$/m);
        expect(text, path).toContain(`\n# ${title}\n`);
        expect(text, path).toContain(`](${SITE.url(path)})`);
        // Outside code, such as the AI prompt's fence, there is one H1 and no HTML.
        const prose = text.replace(/(`{3,})[^\n]*\n[\s\S]*?\n\1/g, "").replace(/`[^`\n]*`/g, "");
        expect(prose.match(/^# /gm), path).toHaveLength(1);
        expect(prose, path).not.toMatch(/<\/?[a-z][a-z0-9]*(\s[^>]*)?>/i);
      }
    },
    120_000,
  );
});
