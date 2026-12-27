import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { expect, test } from "@playwright/test";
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
import { CHARTS } from "@/lib/catalog";
import { buildChart, loadAllBuilders } from "@/lib/builders";
import { codeFiles, installSteps, snippetBody, snippetFiles, type CodeFile, type SnippetSource } from "@/lib/chart-export";
import { CHART_TYPES, SAMPLE_DATA, exportFiles } from "@/lib/builder/theme";
import { DEFAULT_PRESET } from "@/lib/builder/presets";
import { DATA_SOURCE_PAGES } from "@/lib/data-sources/pages";
import { dataSourceCode } from "@/lib/data-sources/sources";
import { REACT_FC_GUARD } from "@/lib/react-snippet";
import { SVELTE_FC_IMPORT } from "@/lib/svelte-snippet";

const mapSource = (map: string, title: string): SnippetSource => ({
  title,
  type: `maps/${map}`,
  packs: ["maps"],
  map,
  config: { type: `maps/${map}`, dataSource: { chart: { caption: title }, data: [] } },
});

type ReactFramework = "react" | "typescript";

interface Case {
  id: string;
  files: CodeFile[];
}

function cases(framework: ReactFramework): Case[] {
  const demos = CHARTS.map((c) => ({ id: c.slug, files: codeFiles(c.slug, "light", framework) }));
  const builder = CHART_TYPES.map((t) => ({
    id: `builder-${t.id}`,
    files: exportFiles(framework, { theme: DEFAULT_PRESET.theme, mode: "dark", type: t.id, data: SAMPLE_DATA, title: "Quarterly revenue", name: "my-brand" }),
  }));
  const dataSources = DATA_SOURCE_PAGES.flatMap(({ slug }) => {
    const { source } = dataSourceCode(slug, "light");
    return source ? [{ id: `data-source-${slug}`, files: snippetFiles(source, framework) }] : [];
  });
  return [...demos, ...builder, ...dataSources];
}

/** Every case, built when a test runs: the lazy builder families load in `beforeAll`, after this file is read. */
const all = () => [...cases("react"), ...cases("typescript")];

function chartCode(files: CodeFile[]): string {
  const file = files.find((f) => /^Chart\.(jsx|tsx)$/.test(f.name));
  if (!file) throw new Error(`no Chart file in ${files.map((f) => f.name).join(", ")}`);
  return file.code;
}

function defaultImports(code: string): { name: string; from: string }[] {
  return [...code.matchAll(/^import (\w+) from "([^"]+)";$/gm)].map((m) => ({ name: m[1], from: m[2] }));
}

function specifiers(code: string): string[] {
  return [...code.matchAll(/^import .+ from "([^"]+)";$/gm)].map((m) => m[1]);
}

function resolvesInPackage(spec: string): boolean {
  const base = join(process.cwd(), "node_modules", spec);
  return existsSync(`${base}.js`) || existsSync(join(base, "index.js"));
}


test.beforeAll(loadAllBuilders);
test.describe("React snippets", () => {
  test("register FusionCharts through the modular ES entry points", () => {
    for (const { id, files } of all()) {
      const code = chartCode(files);
      expect(code, id).toContain(`import FusionCharts from "fusioncharts/core";`);
      expect(code, id).toContain(REACT_FC_GUARD);
      expect(code, id).not.toMatch(/from "fusioncharts"|fusioncharts\/fusioncharts\.|fusionmaps\/maps\/fusioncharts\.|themes\/fusioncharts\.theme/);
      expect(code, id).not.toMatch(/^\s*(\/\/|\/\*)|\s\/\/ /m);
    }
  });

  test("register every module they import, in import order", () => {
    for (const { id, files } of all()) {
      const code = chartCode(files);
      // Every module import is registered, except Papa Parse and data a demo imports, such as the world-atlas shapes (JSON).
      const modules = defaultImports(code)
        .filter((i) => !["react-fusioncharts", "fusioncharts/core", "papaparse"].includes(i.from) && !i.from.endsWith(".json"))
        .map((i) => i.name);
      const call = code.match(/ReactFC\.fcRoot\(([^)]*)\);/);
      expect(call, id).not.toBeNull();
      expect(call![1].split(", "), id).toEqual(["FusionCharts", ...modules]);
    }
  });

  test("only import fusioncharts paths that exist in the installed package", () => {
    // The Maps explorer's snippets for the two bundled maps import from fusioncharts too.
    const mapFiles = [mapSource("world", "World"), mapSource("usa", "USA")].map((src) => snippetFiles(src, "react"));
    const paths = new Set(
      [...all().map(({ files }) => files), ...mapFiles].flatMap((files) => specifiers(chartCode(files))).filter((s) => s.startsWith("fusioncharts/")),
    );
    expect(paths.size).toBeGreaterThanOrEqual(15);
    expect([...paths].filter((p) => !resolvesInPackage(p))).toEqual([]);
  });

  test("import maps outside the core package from the fusionmaps ES folder", () => {
    // Map snippets come from the Maps explorer, which builds them from a source like this one.
    const france = snippetFiles(mapSource("france", "France"), "react");
    for (const spec of specifiers(chartCode(france)).filter((s) => s.startsWith("fusionmaps/"))) {
      expect(spec).toMatch(/^fusionmaps\/maps\/es\/fusioncharts\.[a-z0-9]+$/);
    }
    expect(chartCode(france)).toContain('import France from "fusionmaps/maps/es/fusioncharts.france";');
    expect(chartCode(snippetFiles(mapSource("world", "World"), "react"))).toContain('from "fusioncharts/maps/es/fusioncharts.world";');
  });

  test("carry every top-level dataSource key of the demo", () => {
    for (const chart of CHARTS) {
      const config = buildChart(chart.slug, "light");
      const code = chartCode(codeFiles(chart.slug, "light", "react"));
      for (const key of Object.keys(config?.dataSource ?? {})) {
        expect(code, `${chart.slug} ${key}`).toMatch(new RegExp(`^\\s*"?${key}"?: `, "m"));
      }
    }
    expect(chartCode(codeFiles("time-series", "light", "react"))).toContain('"customrangeselector"');
  });
});

test.describe("TypeScript snippets", () => {
  test("declare every untyped module they import, and nothing more", () => {
    for (const { id, files } of cases("typescript")) {
      const declarations = files.find((f) => f.name === "fusioncharts.d.ts");
      expect(declarations, id).toBeDefined();
      const patterns = [...declarations!.code.matchAll(/^declare module "([^"]+)";$/gm)].map((m) => m[1]);
      const bare = specifiers(chartCode(files)).filter((s) => s !== "react" && !s.startsWith("."));
      const covers = (pattern: string, spec: string) => (pattern.endsWith("/*") ? spec.startsWith(pattern.slice(0, -1)) : spec === pattern);
      for (const spec of bare) expect(patterns.some((p) => covers(p, spec)), `${id} ${spec}`).toBe(true);
      for (const pattern of patterns) expect(bare.some((s) => covers(pattern, s)), `${id} ${pattern}`).toBe(true);
    }
  });

  test("compile under strict mode", () => {
    test.setTimeout(180_000);
    const root = test.info().outputPath("snippets");
    const roots: string[] = [];
    for (const { id, files } of cases("typescript")) {
      const dir = join(root, id);
      mkdirSync(dir, { recursive: true });
      for (const f of files) {
        const path = join(dir, f.name);
        writeFileSync(path, f.code);
        roots.push(path);
      }
    }
    const program = ts.createProgram(roots, {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      lib: ["lib.dom.d.ts", "lib.es2022.d.ts"],
      types: [],
    });
    const errors = ts.getPreEmitDiagnostics(program).map((d) => {
      const where = d.file ? `${d.file.fileName.slice(root.length + 1)}:${d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1}` : "";
      return `${where} ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
    });
    // Two files for each of the 120 chart demos, and more for the ones with helpers.
    expect(roots.length).toBeGreaterThan(250);
    expect(errors).toEqual([]);
  });
});

test.describe("install steps", () => {
  test("end with a Next.js loader for package managers", () => {
    for (const chart of CHARTS) {
      for (const pm of ["npm", "pnpm", "yarn"] as const) {
        const steps = installSteps(chart.slug, pm);
        expect(steps.length, `${chart.slug} ${pm}`).toBe(5);
        expect(steps[1].code, chart.slug).toContain(REACT_FC_GUARD);
        expect(steps[1].code, chart.slug).toContain(`import FusionCharts from "fusioncharts/core";`);
        expect(steps[3].title).toBe("In Next.js, load the chart in the browser only");
        expect(steps[3].code).toMatch(/^"use client";/);
        expect(steps[3].code).toContain(`dynamic(() => import("./Chart"), { ssr: false })`);
        expect(steps[4].title).toBe("In Svelte, install svelte-fusioncharts in place of react-fusioncharts");
        const react = steps[0].code.split(" ").filter((p) => p !== "react-fusioncharts");
        const svelte = steps[4].code.split(" ").filter((p) => p !== "svelte-fusioncharts");
        expect(steps[4].code, chart.slug).toContain(" svelte-fusioncharts");
        expect(svelte, `${chart.slug} ${pm}`).toEqual(react);
      }
      const cdn = installSteps(chart.slug, "cdn");
      expect(cdn.length, chart.slug).toBe(3);
      expect(cdn.map((s) => s.code).join("\n"), chart.slug).not.toContain("next/dynamic");
    }
  });
});

test.describe("other frameworks", () => {
  test("keep the bundled FusionCharts files", () => {
    for (const chart of CHARTS) {
      for (const fw of ["angular", "javascript"] as const) {
        const code = codeFiles(chart.slug, "light", fw).map((f) => f.code).join("\n");
        expect(code, `${chart.slug} ${fw}`).toContain(`import FusionCharts from "fusioncharts";`);
        expect(code, `${chart.slug} ${fw}`).not.toContain("fusioncharts/core");
      }
    }
  });
});

/** The Svelte tab's one file, its script with the indent of the block taken off, and the markup after it. */
function svelteParts(files: CodeFile[]) {
  expect(files.map((f) => f.name)).toEqual(["App.svelte"]);
  const code = files[0].code;
  const end = code.indexOf("\n</script>\n");
  expect(code.startsWith("<script>\n")).toBe(true);
  expect(end).toBeGreaterThan(0);
  const script = code
    .slice("<script>\n".length, end)
    .split("\n")
    .map((line) => line.replace(/^ {2}/, ""))
    .join("\n");
  return { code, script, markup: code.slice(end + "\n</script>\n".length).trim() };
}

/** Demos that cover what the Svelte snippets translate: a timer feed, dragging, a globe, FusionStock, fetched data, links, a grid and maps. */
const SVELTE_CASES = [
  "column-chart",
  "drag-column",
  "realtime-angular-gauge",
  "real-time-candlestick",
  "globe-with-bubbles",
  "time-series",
  "half-a-million-points",
  "large-time-series",
  "drill-down-column",
  "mini-chart-grid",
  "bubble-map",
];

test.describe("Svelte snippets", () => {
  test("are one App.svelte with the wrapper's imports, fcRoot and no comments", () => {
    for (const chart of CHARTS) {
      const { code, script, markup } = svelteParts(codeFiles(chart.slug, "light", "svelte"));
      expect(script, chart.slug).toContain(`import FusionCharts from "fusioncharts";`);
      expect(script, chart.slug).toContain(SVELTE_FC_IMPORT);
      expect(script, chart.slug).not.toContain("fusioncharts/core");
      expect(code, chart.slug).not.toMatch(/^\s*(\/\/|\/\*)|\s\/\/ |<!--/m);
      // Every default import but Svelte's own, the wrapper and JSON data is registered, in import order.
      const modules = defaultImports(script)
        .filter((i) => i.from !== "svelte-fusioncharts" && i.from !== "fusioncharts" && !i.from.endsWith(".json"))
        .map((i) => i.name);
      const call = script.match(/^fcRoot\(([^)]*)\);$/m);
      expect(call, chart.slug).not.toBeNull();
      expect(call![1].split(", "), chart.slug).toEqual(["FusionCharts", ...modules]);
      expect(markup, chart.slug).toMatch(/^<SvelteFC \{\.\.\.chartConfigs\}( bind:chart)? \/>$|^<div style="display: grid/);
    }
  });

  test("carry the JavaScript snippet's data and chart settings", () => {
    for (const slug of SVELTE_CASES) {
      const { script } = svelteParts(codeFiles(slug, "light", "svelte"));
      const js = codeFiles(slug, "light", "javascript").find((f) => f.name === "main.js")!.code;
      expect(script, slug).toContain(snippetBody(slug, "light"));
      // The chart's own settings, line for line as the JavaScript snippet gives them to FusionCharts.
      for (const line of js.split("\n").filter((l) => /^ {2}(type|width|height|dataFormat): /.test(l))) {
        expect(script.split("\n"), `${slug} ${line}`).toContain(line);
      }
      // The same modules as the JavaScript snippet, from the same bundled files.
      expect(specifiers(script).filter((s) => s !== "svelte" && s !== "svelte-fusioncharts"), slug).toEqual(specifiers(js));
    }
  });

  test("start live behaviour the way the React snippets do", () => {
    const parts = (slug: string) => svelteParts(codeFiles(slug, "light", "svelte"));
    // A timer feed starts on mount and stops when the component goes away, through the bound chart.
    for (const slug of ["realtime-angular-gauge", "real-time-candlestick"]) {
      const { script, markup } = parts(slug);
      expect(script, slug).toContain(`import { onMount } from "svelte";`);
      expect(script, slug).toContain("let chart = $state.raw();");
      expect(script, slug).toMatch(/onMount\(\(\) => \{\n {2}const timer = setInterval\(\(\) => chart\?\.feedData\(nextFeed\(\)\), \d+\);\n {2}return \(\) => clearInterval\(timer\);\n\}\);/);
      expect(markup, slug).toBe("<SvelteFC {...chartConfigs} bind:chart />");
    }
    // Live code runs in an effect once the chart is bound, and the effect's clean-up stops it, for dragging and for
    // fetched data alike.
    for (const slug of ["globe-with-bubbles", "half-a-million-points", "large-time-series"]) {
      const { script, markup } = parts(slug);
      const live = buildChart(slug, "light")?.code?.live;
      expect(live, slug).toBeTruthy();
      expect(script, slug).not.toContain(`from "svelte";`);
      expect(script, slug).toContain("let chart = $state.raw();");
      expect(script, slug).toContain(`function startLive(chart) {\n${live!.split("\n").map((l) => (l ? `  ${l}` : l)).join("\n")}\n}`);
      expect(script, slug).toContain("$effect(() => {\n  if (chart) return startLive(chart);\n});");
      expect(markup, slug).toBe("<SvelteFC {...chartConfigs} bind:chart />");
    }
    expect(parts("half-a-million-points").script).toContain("fetch(");
    expect(parts("drill-down-column").script).toContain("$effect(() => {\n  chart?.configureLink(linkSettings);\n});");
    // Snippets without a bound chart use no runes, so they compile in any Svelte mode.
    expect(parts("column-chart").script).not.toMatch(/\$state|\$effect/);
    // A FusionStock chart builds its DataStore table as the other snippets do.
    expect(parts("time-series").script).toContain("data: new FusionCharts.DataStore().createDataTable(data, schema),");
    // A grid draws one chart for each item.
    expect(parts("mini-chart-grid").markup).toContain("{#each charts as item (item.name)}");
  });

  test("import maps from their package, and the Theme Editor registers its theme", () => {
    const france = svelteParts(snippetFiles(mapSource("france", "France"), "svelte"));
    expect(france.script).toContain('import France from "fusionmaps/maps/fusioncharts.france";');
    expect(france.script).toContain("fcRoot(FusionCharts, Maps, France, NovaLightTheme);");
    const files = exportFiles("svelte", { theme: DEFAULT_PRESET.theme, mode: "light", type: "column", data: SAMPLE_DATA, title: "Quarterly revenue", name: "my-brand" });
    expect(files.map((f) => f.name)).toEqual(["my-brand.theme.js", "App.svelte"]);
    const editor = svelteParts([files[1]]);
    expect(editor.script).toContain('import myBrandTheme from "./my-brand.theme";');
    expect(editor.script).toContain("fcRoot(FusionCharts, Charts, myBrandTheme);");
    expect(editor.markup).toBe("<SvelteFC {...chartConfigs} />");
  });
});
