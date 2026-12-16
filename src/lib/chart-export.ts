import { getChart, mapAlias, type ChartMeta, type Pack } from "@/lib/catalog";
import { buildChart, type ChartConfig } from "@/lib/builders";
import { CDN, isBundledMap, mapScriptUrl } from "@/lib/cdn";
import type { FeedSpec } from "@/lib/realtime";
import type { ChartMode } from "@/lib/skins";
import { NEXT_LOADER, REACT_FC_GUARD, REACT_FC_IMPORT, typeDeclarations } from "@/lib/react-snippet";

export type Framework = "react" | "typescript" | "angular" | "javascript" | "html";
export type PkgManager = "npm" | "pnpm" | "yarn" | "cdn";

export interface CodeFile {
  name: string;
  code: string;
}

export interface InstallStep {
  title: string;
  code: string;
}

const PACK_MODULE: Record<Pack, { name: string; path: string }> = {
  charts: { name: "Charts", path: "fusioncharts/fusioncharts.charts" },
  powercharts: { name: "PowerCharts", path: "fusioncharts/fusioncharts.powercharts" },
  widgets: { name: "Widgets", path: "fusioncharts/fusioncharts.widgets" },
  treemap: { name: "TreeMap", path: "fusioncharts/fusioncharts.treemap" },
  zoomline: { name: "ZoomLine", path: "fusioncharts/fusioncharts.zoomline" },
  zoomscatter: { name: "ZoomScatter", path: "fusioncharts/fusioncharts.zoomscatter" },
  gantt: { name: "Gantt", path: "fusioncharts/fusioncharts.gantt" },
  timeseries: { name: "TimeSeries", path: "fusioncharts/fusioncharts.timeseries" },
  maps: { name: "Maps", path: "fusioncharts/fusioncharts.maps" },
  overlappedbar2d: { name: "OverlappedBar2D", path: "fusioncharts/fusioncharts.overlappedbar2d" },
  overlappedcolumn2d: { name: "OverlappedColumn2D", path: "fusioncharts/fusioncharts.overlappedcolumn2d" },
  msstackedcolumn2dsplinedy: { name: "MSStackedColumn2DSplineDy", path: "fusioncharts/fusioncharts.msstackedcolumn2dsplinedy" },
};

const THEME_MODULE: Record<string, { name: string; path: string; cdn: string }> = {
  fusion: { name: "FusionTheme", path: "fusioncharts/themes/fusioncharts.theme.fusion", cdn: `${CDN}/themes/fusioncharts.theme.fusion.js` },
  candy: { name: "CandyTheme", path: "fusioncharts/themes/fusioncharts.theme.candy", cdn: `${CDN}/themes/fusioncharts.theme.candy.js` },
};

const MAP_NAMES: Record<string, string> = {
  usa: "USA",
  uk: "UnitedKingdom",
  worldwithcountries: "WorldWithCountries",
  northamerica: "NorthAmerica",
  southamerica: "SouthAmerica",
};

export function mapModuleName(alias: string): string {
  return MAP_NAMES[alias] ?? alias.charAt(0).toUpperCase() + alias.slice(1).replace(/[^A-Za-z0-9]/g, "");
}

export interface SnippetSource {
  title: string;
  type: string;
  packs: Pack[];
  map: string | null;
  config: ChartConfig;
}

interface Module {
  name: string;
  path: string;
  es: string;
}

interface Model extends SnippetSource {
  modules: Module[];
  scripts: string[];
  needsFusionMaps: boolean;
  height: string;
}

const HEIGHTS: Record<string, string> = {
  sparkline: "120",
  sparkcolumn: "120",
  sparkwinloss: "100",
  hbullet: "160",
  hled: "160",
  hlineargauge: "180",
  thermometer: "360",
  vbullet: "360",
  vled: "360",
  cylinder: "360",
  bulb: "240",
};

function model(src: SnippetSource): Model {
  const theme = String((src.config.dataSource.chart as Record<string, unknown> | undefined)?.theme ?? "fusion");
  const themeKey = THEME_MODULE[theme] ? theme : "fusion";
  const themeModule = THEME_MODULE[themeKey];
  const mapRoot = src.map && (isBundledMap(src.map) ? "fusioncharts/maps" : "fusionmaps/maps");
  const mapModule: Module | null = src.map
    ? {
        name: mapModuleName(src.map),
        path: `${mapRoot}/fusioncharts.${src.map}`,
        es: `${mapRoot}/es/fusioncharts.${src.map}`,
      }
    : null;
  return {
    ...src,
    modules: [
      ...src.packs.map((p) => ({ ...PACK_MODULE[p], es: `fusioncharts/${p}` })),
      ...(mapModule ? [mapModule] : []),
      { ...themeModule, es: `fusioncharts/themes/es/fusioncharts.theme.${themeKey}` },
    ],
    scripts: [
      `${CDN}/fusioncharts.js`,
      ...src.packs.map((p) => `${CDN}/fusioncharts.${p}.js`),
      ...(src.map ? [mapScriptUrl(src.map)] : []),
      themeModule.cdn,
    ],
    needsFusionMaps: !!src.map && !isBundledMap(src.map),
    height: HEIGHTS[src.type] ?? "420",
  };
}

function sourceFor(meta: ChartMeta, mode: ChartMode, seed: number): SnippetSource | null {
  const config = buildChart(meta.slug, mode, seed);
  if (!config) return null;
  return { title: meta.title, type: meta.type, packs: meta.packs, map: mapAlias(meta), config };
}

const json = (value: unknown, indent = 0) => JSON.stringify(value, null, 2).replace(/\n/g, `\n${" ".repeat(indent)}`);

const indentBlock = (code: string, indent: number) =>
  code
    .split("\n")
    .map((line) => (line ? " ".repeat(indent) + line : line))
    .join("\n");

function rowsLiteral(rows: [string, number][]): string {
  const lines: string[] = [];
  for (let i = 0; i < rows.length; i += 4) lines.push(`  ${rows.slice(i, i + 4).map((r) => JSON.stringify(r)).join(", ")},`);
  return `[\n${lines.join("\n")}\n]`;
}

function dataBlock(m: Model): string {
  const t = m.config.timeseries;
  if (!t) return `const dataSource = ${json(m.config.dataSource)};`;
  const { chart, caption, yaxis, extensions } = m.config.dataSource;
  return [
    `const schema = ${json(t.schema)};`,
    "",
    `const data = ${rowsLiteral(t.rows)};`,
    "",
    "const dataSource = {",
    `  chart: ${json(chart, 2)},`,
    `  caption: ${json(caption, 2)},`,
    `  yaxis: ${json(yaxis, 2)},`,
    ...(extensions ? [`  extensions: ${json(extensions, 2)},`] : []),
    "  data: new FusionCharts.DataStore().createDataTable(data, schema),",
    "};",
  ].join("\n");
}

function feedBlock(feed: FeedSpec, ts: boolean): string {
  const stream = feed.series.map((s) => ({ value: s.start, min: s.min, max: s.max, step: s.step }));
  const label = feed.withLabel ? "&label=${new Date().toLocaleTimeString()}" : "";
  return [
    `const stream${ts ? ": { value: number; min: number; max: number; step: number }[]" : ""} = ${json(stream)};`,
    "",
    `function nextFeed()${ts ? ": string" : ""} {`,
    "  const values = stream.map((s) => {",
    "    s.value = Math.round(Math.min(s.max, Math.max(s.min, s.value + (Math.random() - 0.5) * 2 * s.step)));",
    "    return s.value;",
    "  });",
    `  return \`${label}&value=\${values.join("|")}\`;`,
    "}",
  ].join("\n");
}

function imports(m: Model, extra: string[] = []): string {
  return [
    ...extra,
    `import FusionCharts from "fusioncharts";`,
    ...m.modules.map((mod) => `import ${mod.name} from "${mod.path}";`),
  ].join("\n");
}

function reactSetup(m: Model, extra: string[] = []): string {
  return [
    ...extra,
    REACT_FC_IMPORT,
    `import FusionCharts from "fusioncharts/core";`,
    ...m.modules.map((mod) => `import ${mod.name} from "${mod.es}";`),
    "",
    REACT_FC_GUARD,
    "",
    `ReactFC.fcRoot(${["FusionCharts", ...m.modules.map((mod) => mod.name)].join(", ")});`,
  ].join("\n");
}

function body(m: Model, ts: boolean): string {
  return [dataBlock(m), ...(m.config.feed ? ["", feedBlock(m.config.feed, ts)] : [])].join("\n");
}

function reactFile(m: Model, ts: boolean): string {
  const feed = m.config.feed;
  const reactImports = feed ? [`import { useEffect, useRef } from "react";`] : [];
  const lines = [
    reactSetup(m, reactImports),
    "",
    body(m, ts),
    "",
    "export default function Chart() {",
  ];
  if (feed) {
    lines.push(
      `  const chartRef = useRef${ts ? "<{ feedData: (data: string) => void } | null>" : ""}(null);`,
      "",
      "  useEffect(() => {",
      `    const timer = setInterval(() => chartRef.current?.feedData(nextFeed()), ${feed.intervalMs});`,
      "    return () => clearInterval(timer);",
      "  }, []);",
      "",
    );
  }
  lines.push(
    "  return (",
    "    <ReactFC",
    `      type="${m.type}"`,
    `      width="100%"`,
    `      height="${m.height}"`,
    `      dataFormat="json"`,
    "      dataSource={dataSource}",
    ...(feed ? [`      onRender={(chart${ts ? ": { feedData: (data: string) => void }" : ""}) => {`, "        chartRef.current = chart;", "      }}"] : []),
    "    />",
    "  );",
    "}",
  );
  return lines.join("\n");
}

function angularFile(m: Model): string {
  const feed = m.config.feed;
  const template = [
    "<fusioncharts",
    `  type="${m.type}"`,
    `  width="100%"`,
    `  height="${m.height}"`,
    `  dataFormat="json"`,
    `  [dataSource]="dataSource"`,
    ...(feed ? [`  (initialized)="initialized($event)"`] : []),
    "></fusioncharts>",
  ];
  const cls = feed
    ? [
        "export class ChartComponent implements OnDestroy {",
        "  dataSource = dataSource;",
        "  private timer?: ReturnType<typeof setInterval>;",
        "",
        "  initialized(event: { chart: { feedData: (data: string) => void } }) {",
        `    this.timer = setInterval(() => event.chart.feedData(nextFeed()), ${feed.intervalMs});`,
        "  }",
        "",
        "  ngOnDestroy() {",
        "    clearInterval(this.timer);",
        "  }",
        "}",
      ]
    : ["export class ChartComponent {", "  dataSource = dataSource;", "}"];
  return [
    imports(m, [
      `import { Component${feed ? ", OnDestroy" : ""} } from "@angular/core";`,
      `import { FusionChartsModule } from "angular-fusioncharts";`,
    ]),
    "",
    `FusionChartsModule.fcRoot(${["FusionCharts", ...m.modules.map((mod) => mod.name)].join(", ")});`,
    "",
    body(m, true),
    "",
    "@Component({",
    `  selector: "app-chart",`,
    "  standalone: true,",
    "  imports: [FusionChartsModule],",
    "  template: `",
    indentBlock(template.join("\n"), 4),
    "  `,",
    "})",
    ...cls,
  ].join("\n");
}

function instance(m: Model, renderAt: string): string {
  return [
    "const chart = new FusionCharts({",
    `  type: "${m.type}",`,
    `  renderAt: "${renderAt}",`,
    `  width: "100%",`,
    `  height: "${m.height}",`,
    `  dataFormat: "json",`,
    "  dataSource,",
    "});",
    "",
    "chart.render();",
    ...(m.config.feed ? ["", `setInterval(() => chart.feedData(nextFeed()), ${m.config.feed.intervalMs});`] : []),
  ].join("\n");
}

function javascriptFiles(m: Model): CodeFile[] {
  return [
    {
      name: "index.html",
      code: [
        "<!doctype html>",
        `<html lang="en">`,
        "  <body>",
        `    <div id="chart-container"></div>`,
        `    <script type="module" src="./main.js"></script>`,
        "  </body>",
        "</html>",
      ].join("\n"),
    },
    {
      name: "main.js",
      code: [
        imports(m),
        "",
        ...m.modules.map((mod) => `${mod.name}(FusionCharts);`),
        "",
        body(m, false),
        "",
        instance(m, "chart-container"),
      ].join("\n"),
    },
  ];
}

function browserScript(m: Model): string {
  return [body(m, false), "", "FusionCharts.ready(function () {", indentBlock(instance(m, "chart-container"), 2), "});"].join("\n");
}

function htmlFile(m: Model): string {
  return [
    "<!doctype html>",
    `<html lang="en">`,
    "  <head>",
    `    <meta charset="utf-8" />`,
    `    <title>${m.title} | FusionCharts</title>`,
    ...m.scripts.map((src) => `    <script src="${src}"></script>`),
    "  </head>",
    "  <body>",
    `    <div id="chart-container"></div>`,
    "    <script>",
    indentBlock(browserScript(m), 6),
    "    </script>",
    "  </body>",
    "</html>",
  ].join("\n");
}

export function snippetFiles(src: SnippetSource, framework: Framework): CodeFile[] {
  const m = model(src);
  switch (framework) {
    case "react":
      return [{ name: "Chart.jsx", code: reactFile(m, false) }];
    case "typescript":
      return [
        typeDeclarations(m.needsFusionMaps),
        { name: "Chart.tsx", code: reactFile(m, true) },
      ];
    case "angular":
      return [{ name: "chart.component.ts", code: angularFile(m) }];
    case "javascript":
      return javascriptFiles(m);
    case "html":
      return [{ name: "index.html", code: htmlFile(m) }];
  }
}

export function codeFiles(slug: string, mode: ChartMode, framework: Framework, seed = 0): CodeFile[] {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? snippetFiles(src, framework) : [];
}

export function standaloneHtml(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? htmlFile(model(src)) : "";
}

const INSTALL: Record<Exclude<PkgManager, "cdn">, string> = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add" };

export function installSteps(slug: string, pm: PkgManager, mode: ChartMode = "light"): InstallStep[] {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, 0);
  if (!src) return [];
  const m = model(src);
  if (pm === "cdn") {
    return [
      { title: "Add the FusionCharts scripts to your page", code: m.scripts.map((s) => `<script src="${s}"></script>`).join("\n") },
      { title: "Add a container for the chart", code: `<div id="chart-container"></div>` },
      { title: "Render the chart (full data on the Code tab)", code: ["FusionCharts.ready(function () {", indentBlock(instance(m, "chart-container"), 2), "});"].join("\n") },
    ];
  }
  const packages = ["fusioncharts", ...(m.needsFusionMaps ? ["fusionmaps"] : []), "react-fusioncharts"];
  return [
    { title: "Install the packages", code: `${INSTALL[pm]} ${packages.join(" ")}` },
    {
      title: "Register FusionCharts once, for example in your app entry",
      code: reactSetup(m),
    },
    {
      title: "Render the chart (full data on the Code tab)",
      code: ["<ReactFC", `  type="${m.type}"`, `  width="100%"`, `  height="${m.height}"`, `  dataFormat="json"`, "  dataSource={dataSource}", "/>"].join("\n"),
    },
    { title: "In Next.js, load the chart in the browser only", code: NEXT_LOADER },
  ];
}

export function openInCodePen(src: SnippetSource): void {
  const m = model(src);
  const data = {
    title: `FusionCharts | ${m.title}`,
    html: `<div id="chart-container"></div>`,
    css: "body { margin: 16px; font-family: Inter, system-ui, sans-serif; }",
    js: browserScript(m),
    js_external: m.scripts.join(";"),
    editors: "0010",
  };
  const form = document.createElement("form");
  form.action = "https://codepen.io/pen/define";
  form.method = "POST";
  form.target = "_blank";
  form.rel = "noopener";
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "data";
  input.value = JSON.stringify(data);
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
  form.remove();
}

export function chartSource(slug: string, mode: ChartMode, seed = 0): SnippetSource | null {
  const meta = getChart(slug);
  return meta ? sourceFor(meta, mode, seed) : null;
}
