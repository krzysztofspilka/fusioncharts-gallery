/**
 * "Take it away" artifacts, all derived from the live `dataSource` so they match
 * what's on screen:
 *   - `installCommand`  → install line for npm / pnpm / yarn / CDN
 *   - `codeSnippet`     → the chart in React / TypeScript / Angular / plain HTML
 *   - `openInCodePen`   → a runnable, framework-free CodePen (define-API form)
 */
import { getChart, type Pack } from "@/lib/catalog";
import { buildChart, type ChartConfig } from "@/lib/chart-build";
import type { ChartMode } from "@/lib/skins";

export type Framework = "react" | "typescript" | "angular" | "html";
export type PkgManager = "npm" | "pnpm" | "yarn" | "cdn";

const CDN = "https://cdn.fusioncharts.com/fusioncharts/latest";

/** npm import name + path for each render pack. */
const PACK_IMPORT: Record<Pack, { name: string; path: string }> = {
  charts: { name: "Charts", path: "fusioncharts/fusioncharts.charts" },
  powercharts: { name: "PowerCharts", path: "fusioncharts/fusioncharts.powercharts" },
  widgets: { name: "Widgets", path: "fusioncharts/fusioncharts.widgets" },
  treemap: { name: "TreeMap", path: "fusioncharts/fusioncharts.treemap" },
  zoomline: { name: "ZoomLine", path: "fusioncharts/fusioncharts.zoomline" },
  zoomscatter: { name: "ZoomScatter", path: "fusioncharts/fusioncharts.zoomscatter" },
  gantt: { name: "Gantt", path: "fusioncharts/fusioncharts.gantt" },
  timeseries: { name: "TimeSeries", path: "fusioncharts/fusioncharts.timeseries" },
  maps: { name: "FusionMaps", path: "fusioncharts/fusioncharts.maps" },
  "map-world": { name: "World", path: "fusioncharts/maps/fusioncharts.world" },
  "map-usa": { name: "Usa", path: "fusioncharts/maps/fusioncharts.usa" },
};

/** CDN script per pack for the standalone HTML / CodePen (core ships `charts`). */
const PACK_CDN: Partial<Record<Pack, string>> = {
  powercharts: `${CDN}/fusioncharts.powercharts.js`,
  widgets: `${CDN}/fusioncharts.widgets.js`,
  treemap: `${CDN}/fusioncharts.treemap.js`,
  zoomline: `${CDN}/fusioncharts.zoomline.js`,
  zoomscatter: `${CDN}/fusioncharts.zoomscatter.js`,
  gantt: `${CDN}/fusioncharts.gantt.js`,
  timeseries: `${CDN}/fusioncharts.timeseries.js`,
  maps: `${CDN}/fusioncharts.maps.js`,
  "map-world": `${CDN}/maps/fusioncharts.world.js`,
  "map-usa": `${CDN}/maps/fusioncharts.usa.js`,
};

const INSTALL_PKGS = "fusioncharts react-fusioncharts";

const INSTALL_CMD: Record<Exclude<PkgManager, "cdn">, string> = {
  npm: `npm install ${INSTALL_PKGS}`,
  pnpm: `pnpm add ${INSTALL_PKGS}`,
  yarn: `yarn add ${INSTALL_PKGS}`,
};

/** Extensive install → register → render guide, tailored to the chart + manager. */
export function installGuide(slug: string, pm: PkgManager): string {
  const meta = getChart(slug);
  const type = meta?.type ?? "column2d";
  const packs = meta?.packs ?? ["charts"];

  if (pm === "cdn") {
    const scripts = [
      `${CDN}/fusioncharts.js`,
      ...packs.map((p) => PACK_CDN[p]).filter((u): u is string => Boolean(u)),
      `${CDN}/themes/fusioncharts.theme.fusion.js`,
    ]
      .map((src) => `<script src="${src}"></script>`)
      .join("\n");
    return `<!-- 1 · Add the scripts (no build step needed) -->
${scripts}

<!-- 2 · Add a container -->
<div id="chart-container"></div>

<!-- 3 · Render -->
<script>
  FusionCharts.ready(function () {
    new FusionCharts({
      type: "${type}",
      renderAt: "chart-container",
      width: "100%",
      height: "420",
      dataFormat: "json",
      dataSource: dataSource, // see the Code tab
    }).render();
  });
</script>`;
  }

  return `# 1 · Install the packages
${INSTALL_CMD[pm]}

# 2 · Register the renderer + theme once (e.g. in your app entry)
import ReactFC from "react-fusioncharts";
import FusionCharts from "fusioncharts";
${packImports(packs)}
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";

ReactFC.fcRoot(${rootArgs(packs)});

# 3 · Render the chart (dataSource is on the Code tab)
<ReactFC
  type="${type}"
  width="100%"
  height="420"
  dataFormat="json"
  dataSource={dataSource}
/>`;
}

export function codeSnippet(slug: string, mode: ChartMode, framework: Framework, seed = 0): string {
  const meta = getChart(slug);
  const cfg = buildChart(slug, mode, seed);
  if (!meta || !cfg) return "";

  switch (framework) {
    case "react":
      return reactSnippet(cfg, meta.packs, false);
    case "typescript":
      return reactSnippet(cfg, meta.packs, true);
    case "angular":
      return angularSnippet(cfg, meta.packs);
    case "html":
      return htmlSnippet(cfg, meta.packs);
  }
}

/* ----------------------------------------------------------------- helpers */

function rootArgs(packs: Pack[]): string {
  return ["FusionCharts", ...packs.map((p) => PACK_IMPORT[p].name), "FusionTheme"].join(", ");
}

function packImports(packs: Pack[]): string {
  return packs.map((p) => `import ${PACK_IMPORT[p].name} from "${PACK_IMPORT[p].path}";`).join("\n");
}

/** Time-series needs a DataStore; show its schema + a few rows + the call. */
function dataSourceBlock(cfg: ChartConfig): string {
  if (cfg.tsSchema) {
    const schema = JSON.stringify(cfg.tsSchema, null, 2);
    const sample = JSON.stringify((cfg.tsData ?? []).slice(0, 6), null, 2);
    return `const schema = ${schema};
// rows: [date, value] — full dataset omitted for brevity
const data = ${sample};

const store = new FusionCharts.DataStore();
const dataSource = {
  chart: {},
  caption: { text: "Active users" },
  yaxis: [{ plot: { value: "Active users", type: "line" } }],
  data: store.createDataTable(data, schema),
};`;
  }
  return `const dataSource = ${JSON.stringify(cfg.dataSource, null, 2)};`;
}

function reactSnippet(cfg: ChartConfig, packs: Pack[], ts: boolean): string {
  return `import ReactFC from "react-fusioncharts";
import FusionCharts from "fusioncharts";
${packImports(packs)}
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";

ReactFC.fcRoot(${rootArgs(packs)});

${dataSourceBlock(cfg)}

export default function Chart()${ts ? ": React.JSX.Element" : ""} {
  return (
    <ReactFC
      type="${cfg.type}"
      width="100%"
      height="420"
      dataFormat="json"
      dataSource={dataSource}
    />
  );
}`;
}

function angularSnippet(cfg: ChartConfig, packs: Pack[]): string {
  return `// app.module.ts
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts";
${packImports(packs)}
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";

FusionChartsModule.fcRoot(${rootArgs(packs)});

// chart.component.ts
@Component({
  selector: "app-chart",
  template: \`<fusioncharts width="100%" height="420" type="${cfg.type}" dataFormat="json" [dataSource]="dataSource"></fusioncharts>\`,
})
export class ChartComponent {
  ${dataSourceBlock(cfg).replace(/^const /gm, "")}
}`;
}

function htmlSnippet(cfg: ChartConfig, packs: Pack[]): string {
  const scripts = [
    `${CDN}/fusioncharts.js`,
    ...packs.map((p) => PACK_CDN[p]).filter((u): u is string => Boolean(u)),
    `${CDN}/themes/fusioncharts.theme.fusion.js`,
  ]
    .map((src) => `  <script src="${src}"></script>`)
    .join("\n");

  const instance = cfg.tsSchema
    ? `    var store = new FusionCharts.DataStore();\n    ${dataSourceBlock(cfg)
        .split("\n")
        .join("\n    ")}\n    new FusionCharts({ type: "${cfg.type}", renderAt: "chart", width: "100%", height: "420", dataFormat: "json", dataSource: dataSource }).render();`
    : `    new FusionCharts(${JSON.stringify(
        { type: cfg.type, renderAt: "chart", width: "100%", height: "420", dataFormat: "json", dataSource: cfg.dataSource },
        null,
        2,
      )
        .split("\n")
        .join("\n    ")}).render();`;

  return `<!doctype html>
<html>
<head>
${scripts}
</head>
<body>
  <div id="chart"></div>
  <script>
    FusionCharts.ready(function () {
${instance}
    });
  </script>
</body>
</html>`;
}

/* --------------------------------------------------------------- CodePen */

export function openInCodePen(slug: string, mode: ChartMode): void {
  const meta = getChart(slug);
  const cfg = buildChart(slug, mode);
  if (!meta || !cfg || cfg.tsSchema) return; // time series needs a DataStore — skip CodePen

  const externals = [
    `${CDN}/fusioncharts.js`,
    ...meta.packs.map((p) => PACK_CDN[p]).filter((u): u is string => Boolean(u)),
    `${CDN}/themes/fusioncharts.theme.fusion.js`,
  ].join(";");

  const instance = {
    type: cfg.type,
    renderAt: "chart-container",
    width: "100%",
    height: "440",
    dataFormat: "json",
    dataSource: cfg.dataSource,
  };

  const data = {
    title: `FusionCharts · ${meta.title}`,
    html: '<div id="chart-container"></div>',
    css: "body{margin:16px;font-family:Inter,system-ui,sans-serif;background:#14161d}",
    js: `FusionCharts.ready(function () {\n  new FusionCharts(${JSON.stringify(instance, null, 2)}).render();\n});`,
    js_external: externals,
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
  input.value = JSON.stringify(data).replace(/"/g, "&quot;").replace(/'/g, "&apos;");

  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
  form.remove();
}
