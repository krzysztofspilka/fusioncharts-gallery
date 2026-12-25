import { beforeAll, expect, it } from "vitest";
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
import * as d3geo from "d3-geo";
import * as topojson from "topojson-client";
import * as d3hierarchy from "d3-hierarchy";
import { voronoiTreemap } from "d3-voronoi-treemap";
import world from "world-atlas/countries-110m.json";
import { CHARTS } from "@/lib/catalog";
import { buildChart, loadAllBuilders } from "@/lib/builders";
import { codeFiles, snippetBody, standaloneHtml } from "@/lib/chart-export";

/** What a demo's extra packages are called in its snippets, and the modules that stand in for them here. */
const PACKAGES: Record<string, [string, unknown]> = {
  "d3-geo": ["d3", d3geo],
  "topojson-client": ["topojson", topojson],
  "world-atlas": ["world", world],
  "d3-hierarchy": ["d3", d3hierarchy],
  // The Voronoi Treemap joins both packages into one `d3`, as their browser scripts do. It comes after d3-hierarchy,
  // and of two parameters with the same name the last one counts.
  "d3-voronoi-treemap": ["d3", { ...d3hierarchy, voronoiTreemap }],
};

beforeAll(loadAllBuilders);

// Both tests run every demo's snippet, a few seconds each on a laptop; the limit leaves room for a slow CI runner.

/**
 * Demos whose Code tab works values out (indicators, ranges, positions) must print code that gives the chart's data.
 * This runs the script of each demo's standalone HTML with a stand-in FusionCharts and compares the result.
 */
function runSnippet(slug: string, seed: number) {
  const packages = (buildChart(slug, "light", seed)?.packages ?? []).map((p) => PACKAGES[p.name]);
  const html = standaloneHtml(slug, "light", seed);
  // Demos with packages fetch data in the browser first; here the packages are passed in and the plain code runs.
  const script = packages.length
    ? snippetBody(slug, "light", seed)
    : html.slice(html.lastIndexOf("<script>") + "<script>".length, html.lastIndexOf("</script>"));
  let table: unknown = null;
  const FusionCharts = {
    DataStore: class {
      createDataTable(data: unknown) {
        table = data;
        return { table: true };
      }
    },
    ready: () => undefined,
  };
  // A grid of charts defines the list `charts` in place of one dataSource.
  const result = `return { dataSource: typeof dataSource === "undefined" ? null : dataSource, charts: typeof charts === "undefined" ? null : charts };`;
  const run = new Function("FusionCharts", ...packages.map(([name]) => name), `${script}\n${result}`);
  const { dataSource, charts } = run(FusionCharts, ...packages.map(([, module]) => module)) as { dataSource: Record<string, unknown>; charts: unknown };
  return { dataSource, charts, table };
}

it("demos that calculate their data print code that gives the same data", { timeout: 60_000 }, async () => {
  const checked = CHARTS.filter((c) => buildChart(c.slug, "light")?.code);
  expect(checked.length).toBeGreaterThan(0);
  for (const c of checked) {
    for (const seed of [0, 2]) {
      const config = buildChart(c.slug, "light", seed)!;
      const { dataSource, charts, table } = runSnippet(c.slug, seed);
      if (config.grid) {
        expect(JSON.parse(JSON.stringify(charts)), `${c.slug} seed ${seed}`).toEqual(JSON.parse(JSON.stringify(config.grid.charts)));
      } else if (config.timeseries) {
        expect(table, `${c.slug} seed ${seed}`).toEqual(config.timeseries.rows);
        const rest = { ...dataSource };
        delete rest.data;
        expect(JSON.parse(JSON.stringify(rest)), `${c.slug} seed ${seed}`).toEqual(JSON.parse(JSON.stringify(config.dataSource)));
      } else {
        expect(JSON.parse(JSON.stringify(dataSource)), `${c.slug} seed ${seed}`).toEqual(JSON.parse(JSON.stringify(config.dataSource)));
      }
    }
  }
});

/** What a Svelte snippet's imports stand for here: the demo's packages, and stand-ins for Svelte and FusionCharts. */
const SVELTE_IMPORTS: Record<string, unknown> = {
  "d3-geo": d3geo,
  "topojson-client": topojson,
  "world-atlas/countries-110m.json": world,
  "d3-hierarchy": d3hierarchy,
  "d3-voronoi-treemap": { voronoiTreemap },
};

/**
 * Runs the script of a demo's App.svelte as plain JavaScript, which it is apart from its imports and runes: `fcRoot`,
 * `onMount`, `$state.raw` and `$effect` are stand-ins, so nothing runs that waits for the chart.
 */
function runSvelte(slug: string, seed: number) {
  const code = codeFiles(slug, "light", "svelte", seed)[0].code;
  const script = code.slice("<script>\n".length, code.indexOf("\n</script>")).replace(/^ {2}/gm, "");
  let table: unknown = null;
  const FusionCharts = {
    DataStore: class {
      createDataTable(data: unknown) {
        table = data;
        return { table: true };
      }
    },
  };
  const names: Record<string, unknown> = { fcRoot: () => undefined, $state: { raw: () => undefined }, $effect: () => undefined };
  const body = script
    .split("\n")
    .filter((line) => {
      const named = line.match(/^import \{ ([^}]+) \} from "([^"]+)";$/);
      const all = line.match(/^import \* as (\w+) from "([^"]+)";$/);
      const plain = line.match(/^import (\w+)(?:, \{ \w+ \})? from "([^"]+)";$/);
      if (named) for (const name of named[1].split(", ")) names[name] = named[2] === "svelte" ? () => undefined : (SVELTE_IMPORTS[named[2]] as Record<string, unknown>)[name];
      else if (all) names[all[1]] = SVELTE_IMPORTS[all[2]];
      else if (plain) names[plain[1]] = plain[2] === "fusioncharts" ? FusionCharts : (SVELTE_IMPORTS[plain[2]] ?? (() => undefined));
      return !(named || all || plain);
    })
    .join("\n");
  const result = `return { dataSource: typeof dataSource === "undefined" ? null : dataSource, charts: typeof charts === "undefined" ? null : charts, chartConfigs: typeof chartConfigs === "undefined" ? null : chartConfigs };`;
  const run = new Function(...Object.keys(names), `${body}\n${result}`);
  const out = run(...Object.values(names)) as { dataSource: Record<string, unknown>; charts: unknown; chartConfigs: Record<string, unknown> | null };
  return { ...out, table };
}

it("every Svelte snippet runs and gives the chart's data and type", { timeout: 60_000 }, async () => {
  const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
  for (const c of CHARTS) {
    const config = buildChart(c.slug, "light")!;
    const { dataSource, charts, chartConfigs, table } = runSvelte(c.slug, 0);
    if (config.grid) {
      expect(plain(charts), c.slug).toEqual(plain(config.grid.charts));
      continue;
    }
    expect(chartConfigs?.type, c.slug).toBe(c.type);
    expect(chartConfigs?.dataSource, c.slug).toBe(dataSource);
    if (config.timeseries) {
      expect(table, c.slug).toEqual(config.timeseries.rows);
      const rest = { ...dataSource };
      delete rest.data;
      expect(plain(rest), c.slug).toEqual(plain(config.dataSource));
    } else {
      expect(plain(dataSource), c.slug).toEqual(plain(config.dataSource));
    }
  }
});
