import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { expect, test } from "@playwright/test";
import { CHARTS } from "@/lib/catalog";
import { buildChart } from "@/lib/builders";
import { codeFiles, installSteps, snippetFiles, type CodeFile, type SnippetSource } from "@/lib/chart-export";
import { CHART_TYPES, SAMPLE_DATA, exportFiles } from "@/lib/builder/theme";
import { DEFAULT_PRESET } from "@/lib/builder/presets";
import { REACT_FC_GUARD } from "@/lib/react-snippet";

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
  return [...demos, ...builder];
}

const ALL = [...cases("react"), ...cases("typescript")];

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

test.describe("React snippets", () => {
  test("register FusionCharts through the modular ES entry points", () => {
    for (const { id, files } of ALL) {
      const code = chartCode(files);
      expect(code, id).toContain(`import FusionCharts from "fusioncharts/core";`);
      expect(code, id).toContain(REACT_FC_GUARD);
      expect(code, id).not.toMatch(/from "fusioncharts"|fusioncharts\/fusioncharts\.|fusionmaps\/maps\/fusioncharts\.|themes\/fusioncharts\.theme/);
      expect(code, id).not.toMatch(/^\s*(\/\/|\/\*)|\s\/\/ /m);
    }
  });

  test("register every module they import, in import order", () => {
    for (const { id, files } of ALL) {
      const code = chartCode(files);
      const modules = defaultImports(code)
        .filter((i) => i.from !== "react-fusioncharts" && i.from !== "fusioncharts/core")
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
      [...ALL.map(({ files }) => files), ...mapFiles].flatMap((files) => specifiers(chartCode(files))).filter((s) => s.startsWith("fusioncharts/")),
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
        expect(steps.length, `${chart.slug} ${pm}`).toBe(4);
        expect(steps[1].code, chart.slug).toContain(REACT_FC_GUARD);
        expect(steps[1].code, chart.slug).toContain(`import FusionCharts from "fusioncharts/core";`);
        expect(steps[3].title).toBe("In Next.js, load the chart in the browser only");
        expect(steps[3].code).toMatch(/^"use client";/);
        expect(steps[3].code).toContain(`dynamic(() => import("./Chart"), { ssr: false })`);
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
