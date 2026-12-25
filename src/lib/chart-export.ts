import { apiReferenceUrl } from "@/lib/api-reference";
import { apiUrl, docsUrl, getChart, mapAlias, type ChartMeta, type Pack } from "@/lib/catalog";
import { buildChart, type ChartConfig } from "@/lib/builders";
import type { ChartGrid, Package } from "@/lib/builders/shared";
import { CDN, isBundledMap, mapScriptUrl } from "@/lib/cdn";
import { isCandleFeed, isClockFeed, isPlayedFeed, playedFeedCode, type CandleFeedSpec, type Feed, type FeedSpec } from "@/lib/realtime";
import type { ChartMode } from "@/lib/skins";
import { NEXT_LOADER, REACT_FC_GUARD, REACT_FC_IMPORT, typeDeclarations } from "@/lib/react-snippet";
import { DOCS_URL } from "@/lib/site";
import { promptMarkdown } from "@/lib/ai-prompt";
import { SVELTE_FC_IMPORT, svelteScript } from "@/lib/svelte-snippet";

export type Framework = "react" | "typescript" | "angular" | "svelte" | "javascript" | "html" | "prompt";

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
  "nova-light": { name: "NovaLightTheme", path: "fusioncharts/themes/fusioncharts.theme.nova-light", cdn: `${CDN}/themes/fusioncharts.theme.nova-light.js` },
  "nova-dark": { name: "NovaDarkTheme", path: "fusioncharts/themes/fusioncharts.theme.nova-dark", cdn: `${CDN}/themes/fusioncharts.theme.nova-dark.js` },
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

function mapModuleName(alias: string): string {
  return MAP_NAMES[alias] ?? alias.charAt(0).toUpperCase() + alias.slice(1).replace(/[^A-Za-z0-9]/g, "");
}

export interface SnippetSource {
  title: string;
  type: string;
  packs: Pack[];
  map: string | null;
  config: ChartConfig;
  /** The API reference and Docs links the page shows; a source without them gets the general ones for its type. */
  links?: { api: string; docs: string };
  /** A drawing made of annotations, whose chart data stays empty. */
  drawn?: boolean;
  /** A data source that is text rather than an object: XML, or the address of a file the chart fetches itself. */
  text?: { format: "xml" | "jsonurl" | "xmlurl"; value: string };
  /** HTML the chart's code works with, such as a file input. Every snippet puts it above the chart. */
  markup?: string;
}

interface Module {
  name: string;
  path: string;
  es: string;
}

interface Model extends SnippetSource {
  modules: Module[];
  scripts: string[];
  /** Packages the demo's own code needs, such as d3-geo for a globe. */
  packages: Package[];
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
  const theme = String((src.config.dataSource.chart as Record<string, unknown> | undefined)?.theme ?? "nova-light");
  const themeKey = THEME_MODULE[theme] ? theme : "nova-light";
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
      ...(src.config.packages ?? []).flatMap((p) => p.scripts),
    ],
    packages: src.config.packages ?? [],
    needsFusionMaps: !!src.map && !isBundledMap(src.map),
    height: HEIGHTS[src.type] ?? "420",
  };
}

function sourceFor(meta: ChartMeta, mode: ChartMode, seed: number): SnippetSource | null {
  const config = buildChart(meta.slug, mode, seed);
  if (!config) return null;
  const links = { api: apiUrl(meta), docs: docsUrl(meta, DOCS_URL) };
  return { title: meta.title, type: meta.type, packs: meta.packs, map: mapAlias(meta), config, links, drawn: Boolean(meta.custom && !meta.builtFrom) };
}

const json = (value: unknown, indent = 0) => JSON.stringify(value, null, 2).replace(/\n/g, `\n${" ".repeat(indent)}`);

const indentBlock = (code: string, indent: number) =>
  code
    .split("\n")
    .map((line) => (line ? " ".repeat(indent) + line : line))
    .join("\n");

function rowsLiteral(rows: (string | number | null)[][]): string {
  // Two or four rows to a line, so wide rows such as open, high, low, close and volume stay readable.
  const perLine = (rows[0]?.length ?? 0) > 3 ? 2 : 4;
  const lines: string[] = [];
  for (let i = 0; i < rows.length; i += perLine) lines.push(`  ${rows.slice(i, i + perLine).map((r) => JSON.stringify(r)).join(", ")},`);
  return `[\n${lines.join("\n")}\n]`;
}

/** Keys a reader looks for first; any others follow in the order the builder wrote them. */
const KEY_ORDER = ["chart", "caption", "subcaption", "yaxis", "yAxis"];

/** `const dataSource = {…}`, with some keys given as code instead of values. */
function dataSourceLiteral(source: Record<string, unknown>, fields: Record<string, string>): string {
  const keys = [...KEY_ORDER.filter((k) => k in source || k in fields), ...[...Object.keys(source), ...Object.keys(fields)].filter((k) => !KEY_ORDER.includes(k))];
  const lines = [...new Set(keys)].map((k) => `  ${k}: ${k in fields ? fields[k] : json(source[k], 2)},`);
  return ["const dataSource = {", ...lines, "};"].join("\n");
}

/** How the chart reads its data source, as `dataFormat` names it. */
const formatOf = (m: Model) => m.text?.format ?? "json";

/** A demo's own code steps, with their types where the snippet is TypeScript. */
function codeOf(m: Model, ts: boolean) {
  const steps = m.config.code;
  return ts && steps?.typed ? { ...steps, ...steps.typed } : steps;
}

function dataBlock(m: Model, ts: boolean): string {
  const t = m.config.timeseries;
  const steps = codeOf(m, ts);
  if (m.text) return `const dataSource = ${m.text.format === "xml" ? `\`${m.text.value}\`` : JSON.stringify(m.text.value)};`;
  // A grid of charts: the code builds the list `charts`, or the list is printed as it is.
  if (m.config.grid) return steps?.before || `const charts = ${json(m.config.grid.charts)};`;
  const before = steps?.before ? [steps.before, ""] : [];
  if (!t) {
    if (!steps) return `const dataSource = ${json(m.config.dataSource)};`;
    return [...before, dataSourceLiteral(m.config.dataSource, steps.fields)].join("\n");
  }
  const rest = { ...m.config.dataSource };
  delete rest.data;
  const rows = steps?.rows === undefined ? t.rows : steps.rows;
  return [
    ...before,
    `const schema = ${json(t.schema)};`,
    "",
    ...(rows ? [`const data = ${rowsLiteral(rows)};`, ""] : []),
    ...(steps?.after ? [steps.after, ""] : []),
    dataSourceLiteral(rest, { data: "new FusionCharts.DataStore().createDataTable(data, schema)", ...steps?.fields }),
  ].join("\n");
}

/** What feedData takes: rows for a FusionTime chart, a string for a real-time chart. */
const feedArg = (feed: Feed) => (isCandleFeed(feed) ? "(string | number)[][]" : "string");

function candleBlock(feed: CandleFeedSpec, ts: boolean): string {
  const [date, clock] = feed.time.split(" ");
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = clock.split(":").map(Number);
  return [
    `let last = { time: Date.UTC(${y}, ${mo - 1}, ${d}, ${h}, ${mi}), close: ${feed.close} };`,
    `const step = ${feed.step};`,
    "const cents = (n" + (ts ? ": number" : "") + ") => Math.round(n * 100) / 100;",
    "",
    `function nextFeed()${ts ? ": (string | number)[][]" : ""} {`,
    "  const open = last.close;",
    "  const close = cents(open + (Math.random() - 0.5) * 2 * step);",
    "  const high = cents(Math.max(open, close) + (Math.random() * step) / 2);",
    "  const low = cents(Math.min(open, close) - (Math.random() * step) / 2);",
    "  last = { time: last.time + 60000, close };",
    '  return [[new Date(last.time).toISOString().slice(0, 16).replace("T", " "), open, high, low, close]];',
    "}",
  ].join("\n");
}

function clockBlock(ts: boolean): string {
  return [
    `function nextFeed()${ts ? ": string" : ""} {`,
    "  const now = new Date();",
    "  const s = now.getUTCSeconds();",
    "  const m = now.getUTCMinutes() + s / 60;",
    "  const h = (now.getUTCHours() % 12) + m / 60;",
    "  return `&value=${Math.round(h * 100) / 100}|${Math.round((m / 5) * 100) / 100}|${s / 5}`;",
    "}",
  ].join("\n");
}

function feedBlock(feed: Feed, ts: boolean): string {
  if (isCandleFeed(feed)) return candleBlock(feed, ts);
  if (isClockFeed(feed)) return clockBlock(ts);
  if (isPlayedFeed(feed)) return playedFeedCode(feed, ts);
  return streamBlock(feed, ts);
}

function streamBlock(feed: FeedSpec, ts: boolean): string {
  const stream = feed.series.map((s) => ({ value: s.start, min: s.min, max: s.max, step: s.step }));
  const label = feed.withLabel ? "&label=${new Date().toLocaleTimeString()}" : "";
  const colors = feed.colors;
  return [
    `const stream${ts ? ": { value: number; min: number; max: number; step: number }[]" : ""} = ${json(stream)};`,
    ...(colors ? [`const colors = ${JSON.stringify(colors.list)};`, `let tick = ${colors.from};`] : []),
    "",
    `function nextFeed()${ts ? ": string" : ""} {`,
    "  const values = stream.map((s) => {",
    "    let moved = s.value + (Math.random() - 0.5) * 2 * s.step;",
    "    if (moved > s.max) moved = 2 * s.max - moved;",
    "    if (moved < s.min) moved = 2 * s.min - moved;",
    "    s.value = Math.round(moved);",
    "    return s.value;",
    "  });",
    ...(colors ? ["  const color = colors[tick++ % colors.length];"] : []),
    `  return \`${label}&value=\${values.join("|")}${colors ? "&color=${color}" : ""}\`;`,
    "}",
  ].join("\n");
}

function imports(m: Model, extra: string[] = []): string {
  return [
    ...extra,
    `import FusionCharts from "fusioncharts";`,
    ...m.modules.map((mod) => `import ${mod.name} from "${mod.path}";`),
    ...m.packages.map((p) => p.module),
  ].join("\n");
}

function reactSetup(m: Model, extra: string[] = []): string {
  return [
    ...extra,
    REACT_FC_IMPORT,
    `import FusionCharts from "fusioncharts/core";`,
    ...m.modules.map((mod) => `import ${mod.name} from "${mod.es}";`),
    ...m.packages.map((p) => p.module),
    "",
    REACT_FC_GUARD,
    "",
    `ReactFC.fcRoot(${["FusionCharts", ...m.modules.map((mod) => mod.name)].join(", ")});`,
  ].join("\n");
}

function body(m: Model, ts: boolean): string {
  return [
    dataBlock(m, ts),
    ...(m.config.link ? ["", `const linkSettings = ${json(m.config.link)};`] : []),
    ...(m.config.feed ? ["", feedBlock(m.config.feed, ts)] : []),
  ].join("\n");
}

/** The configureLink call's parameter type, for TypeScript snippets. */
const LINK_TYPE = "{ configureLink: (settings: object) => void }";

/** The chart parts live code uses, for TypeScript snippets. */
const LIVE_TYPE = "{ options: { containerElement: HTMLElement }; annotations: { update: (id: string, attrs: object) => void }; setJSONData: (data: object) => void }";
const LIVE_FEED_TYPE = "{ feedData: (data: object) => void }";
const LIVE_EVENT_TYPE = "{ addEventListener: (name: string, listener: () => void) => void; setJSONData: (data: object) => void }";
const liveType = (live: string) => (live.includes("chart.feedData(") ? LIVE_FEED_TYPE : live.includes("chart.addEventListener(") ? LIVE_EVENT_TYPE : LIVE_TYPE);

/** Live code as the body of a function that runs it and returns its clean-up, indented to sit in a block. */
const liveBlock = (live: string, indent: number) => indentBlock(["(() => {", indentBlock(live, 2), "})()"].join("\n"), indent).trimStart();

function reactFile(m: Model, ts: boolean): string {
  const feed = m.config.feed;
  const live = codeOf(m, ts)?.live;
  const reactImports = feed || live ? [`import { useEffect, useRef } from "react";`] : [];
  const lines = [
    reactSetup(m, reactImports),
    "",
    body(m, ts),
    "",
    "export default function Chart() {",
  ];
  if (feed) {
    lines.push(
      `  const chartRef = useRef${ts ? `<{ feedData: (data: ${feedArg(feed)}) => void } | null>` : ""}(null);`,
      "",
      "  useEffect(() => {",
      `    const timer = setInterval(() => chartRef.current?.feedData(nextFeed()), ${feed.intervalMs});`,
      "    return () => clearInterval(timer);",
      "  }, []);",
      "",
    );
  }
  if (live) lines.push("  const stopLive = useRef(() => {});", "", "  useEffect(() => () => stopLive.current(), []);", "");
  if (m.config.grid) {
    lines.push(indentBlock(gridJsx(m, m.config.grid), 2), "}");
    return lines.join("\n");
  }
  const chart = [
    "<ReactFC",
    `  type="${m.type}"`,
    `  width="100%"`,
    `  height="${m.height}"`,
    `  dataFormat="${formatOf(m)}"`,
    "  dataSource={dataSource}",
    ...(feed ? [`  onRender={(chart${ts ? `: { feedData: (data: ${feedArg(feed)}) => void }` : ""}) => {`, "    chartRef.current = chart;", "  }}"] : []),
    ...(m.config.link ? [`  onRender={(chart${ts ? `: ${LINK_TYPE}` : ""}) => chart.configureLink(linkSettings)}`] : []),
    ...(live ? [`  onRender={(chart${ts ? `: ${liveType(live)}` : ""}) => {`, `    stopLive.current = ${liveBlock(live, 4)};`, "  }}"] : []),
    "/>",
  ].join("\n");
  const markup = m.markup ? ["<>", indentBlock(`${m.markup}\n${chart}`, 2), "</>"].join("\n") : chart;
  lines.push("  return (", indentBlock(markup, 4), "  );", "}");
  return lines.join("\n");
}

function angularFile(m: Model): string {
  const feed = m.config.feed;
  const grid = m.config.grid;
  const template = grid ? gridTemplate(m, grid) : [
    ...(m.markup ? [m.markup] : []),
    "<fusioncharts",
    `  type="${m.type}"`,
    `  width="100%"`,
    `  height="${m.height}"`,
    `  dataFormat="${formatOf(m)}"`,
    `  [dataSource]="dataSource"`,
    ...(feed || m.config.link || m.config.code?.live ? [`  (initialized)="initialized($event)"`] : []),
    "></fusioncharts>",
  ];
  const live = codeOf(m, true)?.live;
  const cls = grid
    ? ["export class ChartComponent {", "  charts = charts;", "}"]
    : live
    ? [
        "export class ChartComponent implements OnDestroy {",
        "  dataSource = dataSource;",
        "  private stopLive = () => {};",
        "",
        `  initialized(event: { chart: ${liveType(live)} }) {`,
        "    const chart = event.chart;",
        `    this.stopLive = ${liveBlock(live, 4)};`,
        "  }",
        "",
        "  ngOnDestroy() {",
        "    this.stopLive();",
        "  }",
        "}",
      ]
    : feed
    ? [
        "export class ChartComponent implements OnDestroy {",
        "  dataSource = dataSource;",
        "  private timer?: ReturnType<typeof setInterval>;",
        "",
        `  initialized(event: { chart: { feedData: (data: ${feedArg(feed)}) => void } }) {`,
        `    this.timer = setInterval(() => event.chart.feedData(nextFeed()), ${feed.intervalMs});`,
        "  }",
        "",
        "  ngOnDestroy() {",
        "    clearInterval(this.timer);",
        "  }",
        "}",
      ]
    : m.config.link
      ? [
          "export class ChartComponent {",
          "  dataSource = dataSource;",
          "",
          `  initialized(event: { chart: ${LINK_TYPE} }) {`,
          "    event.chart.configureLink(linkSettings);",
          "  }",
          "}",
        ]
      : ["export class ChartComponent {", "  dataSource = dataSource;", "}"];
  return [
    imports(m, [
      `import { Component${feed || live ? ", OnDestroy" : ""} } from "@angular/core";`,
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

/**
 * One App.svelte for Svelte 5, with the wrapper's documented pattern: `fcRoot` registers the modules and the config is
 * spread onto SvelteFC. `bind:chart` hands over the chart once it is drawn, as React's `onRender` does, into `$state.raw`
 * so Svelte keeps the FusionCharts instance as it is. A timer starts in `onMount` and stops when the component goes; work
 * that needs the chart, such as linked charts or live code, runs in an `$effect` that returns its clean-up.
 */
function svelteFile(m: Model): string {
  const { feed, link, grid } = m.config;
  const live = m.config.code?.live;
  const script = [
    imports(m, feed && !grid ? [`import { onMount } from "svelte";`] : []),
    SVELTE_FC_IMPORT,
    "",
    `fcRoot(${["FusionCharts", ...m.modules.map((mod) => mod.name)].join(", ")});`,
    "",
    body(m, false),
  ];
  if (grid) return [svelteScript(script), "", ...svelteGrid(m, grid)].join("\n");
  script.push("", "const chartConfigs = {", `  type: "${m.type}",`, `  width: "100%",`, `  height: "${m.height}",`, `  dataFormat: "${formatOf(m)}",`, "  dataSource,", "};");
  const bound = Boolean(feed || link || live);
  if (bound) script.push("", "let chart = $state.raw();");
  if (feed) {
    script.push("", "onMount(() => {", `  const timer = setInterval(() => chart?.feedData(nextFeed()), ${feed.intervalMs});`, "  return () => clearInterval(timer);", "});");
  }
  if (link) script.push("", "$effect(() => {", "  chart?.configureLink(linkSettings);", "});");
  if (live) script.push("", "function startLive(chart) {", indentBlock(live, 2), "}", "", "$effect(() => {", "  if (chart) return startLive(chart);", "});");
  return [svelteScript(script), "", ...(m.markup ? [m.markup, ""] : []), `<SvelteFC {...chartConfigs}${bound ? " bind:chart" : ""} />`].join("\n");
}

function svelteGrid(m: Model, grid: ChartGrid): string[] {
  return [
    `<div style="display: grid; grid-template-columns: ${gridColumns(grid)}; gap: 12px">`,
    "  {#each charts as item (item.name)}",
    "    <div role=\"img\" aria-label={item.name}>",
    `      <SvelteFC type="${m.type}" width="100%" height="${grid.height}" dataFormat="json" dataSource={item.dataSource} />`,
    "    </div>",
    "  {/each}",
    "</div>",
  ];
}

/** CSS columns for a grid of charts: as many as fit, up to the demo's number, none narrower than its minimum. */
const gridColumns = (grid: ChartGrid) => `repeat(auto-fit, minmax(max(${grid.minWidth}px, calc((100% - ${(grid.columns - 1) * 12}px) / ${grid.columns})), 1fr))`;

/** The element the chart, or a grid of charts, renders into, under any HTML its code works with. */
const container = (m: Model) =>
  m.config.grid
    ? `<div id="chart-container" style="display: grid; grid-template-columns: ${gridColumns(m.config.grid)}; gap: 12px"></div>`
    : `${m.markup ? `${m.markup}\n` : ""}<div id="chart-container"></div>`;

/** One chart for each item of `charts`, each in a box named for screen readers. */
function gridJsx(m: Model, grid: ChartGrid): string {
  return [
    "return (",
    `  <div style={{ display: "grid", gridTemplateColumns: "${gridColumns(grid)}", gap: 12 }}>`,
    "    {charts.map((item) => (",
    '      <div key={item.name} role="img" aria-label={item.name}>',
    `        <ReactFC type="${m.type}" width="100%" height="${grid.height}" dataFormat="json" dataSource={item.dataSource} />`,
    "      </div>",
    "    ))}",
    "  </div>",
    ");",
  ].join("\n");
}

function gridTemplate(m: Model, grid: ChartGrid): string[] {
  return [
    `<div style="display: grid; grid-template-columns: ${gridColumns(grid)}; gap: 12px">`,
    "  @for (item of charts; track item.name) {",
    '    <div role="img" [attr.aria-label]="item.name">',
    `      <fusioncharts type="${m.type}" width="100%" height="${grid.height}" dataFormat="json" [dataSource]="item.dataSource"></fusioncharts>`,
    "    </div>",
    "  }",
    "</div>",
  ];
}

function gridInstances(m: Model, grid: ChartGrid, renderAt: string): string {
  return [
    `const container = document.getElementById("${renderAt}");`,
    "charts.forEach((item) => {",
    '  const box = document.createElement("div");',
    '  box.setAttribute("role", "img");',
    '  box.setAttribute("aria-label", item.name);',
    "  container.appendChild(box);",
    "  const chart = new FusionCharts({",
    `    type: "${m.type}",`,
    "    renderAt: box,",
    `    width: "100%",`,
    `    height: "${grid.height}",`,
    `    dataFormat: "json",`,
    "    dataSource: item.dataSource,",
    "  });",
    "  chart.render();",
    "});",
  ].join("\n");
}

function instance(m: Model, renderAt: string): string {
  if (m.config.grid) return gridInstances(m, m.config.grid, renderAt);
  return [
    "const chart = new FusionCharts({",
    `  type: "${m.type}",`,
    `  renderAt: "${renderAt}",`,
    `  width: "100%",`,
    `  height: "${m.height}",`,
    `  dataFormat: "${formatOf(m)}",`,
    "  dataSource,",
    "});",
    "",
    ...(m.config.link ? ["chart.configureLink(linkSettings);"] : []),
    "chart.render();",
    ...(m.config.feed ? ["", `setInterval(() => chart.feedData(nextFeed()), ${m.config.feed.intervalMs});`] : []),
    ...(m.config.code?.live ? ["", `const stopLive = ${liveBlock(m.config.code.live, 0)};`, `window.addEventListener("pagehide", stopLive);`] : []),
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
        indentBlock(container(m), 4),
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
  const script = [body(m, false), "", "FusionCharts.ready(function () {", indentBlock(instance(m, "chart-container"), 2), "});"].join("\n");
  const data = m.packages.flatMap((p) => (p.fetch ? [p.fetch] : []));
  if (!data.length) return script;
  // Data such as country shapes is fetched first; the module snippets import it instead.
  return [
    `Promise.all([${data.map((d) => `fetch("${d.url}").then((response) => response.json())`).join(", ")}]).then(([${data.map((d) => d.as).join(", ")}]) => {`,
    indentBlock(script, 2),
    "});",
  ].join("\n");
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
    indentBlock(container(m), 4),
    "    <script>",
    indentBlock(browserScript(m), 6),
    "    </script>",
    "  </body>",
    "</html>",
  ].join("\n");
}

/** The links for a source that brings none, such as a map the Map explorer draws. */
const defaultLinks = (type: string) => ({ api: apiReferenceUrl(type), docs: DOCS_URL });

function promptFile(m: Model): string {
  return promptMarkdown({
    title: m.title,
    type: m.type,
    config: m.config,
    modules: m.modules,
    packages: m.packages,
    map: m.map,
    needsFusionMaps: m.needsFusionMaps,
    links: m.links ?? defaultLinks(m.type),
    drawn: Boolean(m.drawn),
    feedCode: m.config.feed ? feedBlock(m.config.feed, false) : undefined,
    text: m.text,
    markup: m.markup,
  });
}

export function snippetFiles(src: SnippetSource, framework: Framework): CodeFile[] {
  const m = model(src);
  switch (framework) {
    case "react":
      return [{ name: "Chart.jsx", code: reactFile(m, false) }];
    case "typescript":
      return [
        typeDeclarations(m.needsFusionMaps, m.packages.map((p) => p.module.match(/from "([^"]+)"/)?.[1] ?? p.name)),
        { name: "Chart.tsx", code: reactFile(m, true) },
      ];
    case "angular":
      return [{ name: "chart.component.ts", code: angularFile(m) }];
    case "svelte":
      return [{ name: "App.svelte", code: svelteFile(m) }];
    case "javascript":
      return javascriptFiles(m);
    case "html":
      return [{ name: "index.html", code: htmlFile(m) }];
    case "prompt":
      return [{ name: "prompt.md", code: promptFile(m) }];
  }
}

/**
 * The AI prompt for a demo, in Markdown: what the "AI prompt" tab shows. Pure, so it also runs at build time in Node.
 * `sourcePrompt` does the same for a chart source built elsewhere, such as a live map example.
 */
export function aiPromptFor(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? promptFile(model(src)) : "";
}

export function sourcePrompt(src: SnippetSource): string {
  return promptFile(model(src));
}

export function codeFiles(slug: string, mode: ChartMode, framework: Framework, seed = 0): CodeFile[] {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? snippetFiles(src, framework) : [];
}

/** The code that builds a demo's dataSource, before any fetching or rendering: for tests that run it with the packages. */
export function snippetBody(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? body(model(src), false) : "";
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
  return src ? sourceInstallSteps(src, pm) : [];
}

/** The install steps for any chart source, such as the map a live example draws. */
export function sourceInstallSteps(src: SnippetSource, pm: PkgManager): InstallStep[] {
  const m = model(src);
  if (pm === "cdn") {
    return [
      { title: "Add the FusionCharts scripts to your page", code: m.scripts.map((s) => `<script src="${s}"></script>`).join("\n") },
      { title: "Add a container for the chart", code: container(m) },
      { title: "Render the chart (full data on the Code tab)", code: ["FusionCharts.ready(function () {", indentBlock(instance(m, "chart-container"), 2), "});"].join("\n") },
    ];
  }
  const packages = ["fusioncharts", ...(m.needsFusionMaps ? ["fusionmaps"] : []), "react-fusioncharts", ...m.packages.map((p) => p.name)];
  return [
    { title: "Install the packages", code: `${INSTALL[pm]} ${packages.join(" ")}` },
    {
      title: "Register FusionCharts once, for example in your app entry",
      code: reactSetup(m),
    },
    {
      title: "Render the chart (full data on the Code tab)",
      code: m.config.grid ? gridJsx(m, m.config.grid) : ["<ReactFC", `  type="${m.type}"`, `  width="100%"`, `  height="${m.height}"`, `  dataFormat="${formatOf(m)}"`, "  dataSource={dataSource}", "/>"].join("\n"),
    },
    { title: "In Next.js, load the chart in the browser only", code: NEXT_LOADER },
    { title: "In Svelte, install svelte-fusioncharts in place of react-fusioncharts", code: `${INSTALL[pm]} ${svelteDependencies(m).join(" ")}` },
  ];
}

/** What a Svelte app installs: FusionCharts, its Svelte wrapper and the demo's own packages. */
const svelteDependencies = (m: Model) => ["fusioncharts", ...(m.needsFusionMaps ? ["fusionmaps"] : []), "svelte-fusioncharts", ...m.packages.map((p) => p.name)];

export function openInCodePen(src: SnippetSource): void {
  const m = model(src);
  const data = {
    title: `FusionCharts | ${m.title}`,
    html: container(m),
    css: "body { margin: 16px; font-family: Inter, system-ui, sans-serif; }",
    js: browserScript(m),
    js_external: m.scripts.join(";"),
    editors: "0010",
  };
  postInNewTab("https://codepen.io/pen/define", { data: JSON.stringify(data) });
}

/**
 * The same page as CodePen, as a StackBlitz project (https://developer.stackblitz.com/platform/api/post-api): the
 * scripts load from the CDN in index.html and the chart code is index.js, so nothing has to install from npm. For the
 * Svelte tab it is a Vite and Svelte project instead, which StackBlitz installs and runs.
 */
export function openInStackBlitz(src: SnippetSource, framework: Framework = "html"): void {
  const m = model(src);
  if (framework === "svelte") {
    postInNewTab("https://stackblitz.com/run", svelteProject(m));
    return;
  }
  const html = [
    "<!doctype html>",
    `<html lang="en">`,
    "  <head>",
    `    <meta charset="utf-8" />`,
    `    <title>${m.title} | FusionCharts</title>`,
    ...m.scripts.map((s) => `    <script src="${s}"></script>`),
    `    <style>body { margin: 16px; font-family: Inter, system-ui, sans-serif; }</style>`,
    "  </head>",
    "  <body>",
    indentBlock(container(m), 4),
    "  </body>",
    "</html>",
  ].join("\n");
  postInNewTab("https://stackblitz.com/run", {
    "project[title]": `FusionCharts | ${m.title}`,
    "project[description]": `${m.title}, drawn with FusionCharts`,
    "project[template]": "javascript",
    "project[dependencies]": "{}",
    "project[files][index.html]": html,
    "project[files][index.js]": browserScript(m),
  });
}

/** Versions for a demo's own packages in a StackBlitz project, as the site uses them. */
const FUSIONCHARTS_VERSION = CDN.slice(CDN.lastIndexOf("/") + 1);

const PACKAGE_VERSIONS: Record<string, string> = {
  fusionmaps: "^4.1.0",
  "d3-geo": "^3.1.2",
  "d3-hierarchy": "^3.1.3",
  "d3-voronoi-treemap": "^1.1.2",
  papaparse: "^5.5.0",
  "topojson-client": "^3.1.0",
  "world-atlas": "^2.0.2",
};

/**
 * A Vite and Svelte 5 project that runs the Svelte tab's App.svelte, with the versions of the svelte-fusioncharts
 * README's Svelte 5 example. The wrapper ships .svelte source, so Vite leaves it out of pre-bundling and the Svelte
 * plugin compiles it.
 */
function svelteProject(m: Model): Record<string, string> {
  const dependencies = Object.fromEntries(
    svelteDependencies(m).map((name) => [name, name === "fusioncharts" ? `^${FUSIONCHARTS_VERSION}` : name === "svelte-fusioncharts" ? "^2.0.0" : (PACKAGE_VERSIONS[name] ?? "latest")]),
  );
  const pkg = {
    name: "fusioncharts-svelte",
    private: true,
    type: "module",
    scripts: { dev: "vite", build: "vite build" },
    dependencies,
    devDependencies: { "@sveltejs/vite-plugin-svelte": "^7.0.0", svelte: "^5.0.0", vite: "^8.0.0" },
  };
  const files = {
    "package.json": JSON.stringify(pkg, null, 2),
    "vite.config.js": [
      `import { defineConfig } from "vite";`,
      `import { svelte } from "@sveltejs/vite-plugin-svelte";`,
      "",
      "export default defineConfig({",
      "  plugins: [svelte()],",
      `  optimizeDeps: { exclude: ["svelte-fusioncharts"] },`,
      "});",
    ].join("\n"),
    "index.html": [
      "<!doctype html>",
      `<html lang="en">`,
      "  <head>",
      `    <meta charset="utf-8" />`,
      `    <meta name="viewport" content="width=device-width, initial-scale=1" />`,
      `    <title>${m.title} | FusionCharts</title>`,
      `    <style>body { margin: 16px; font-family: Inter, system-ui, sans-serif; }</style>`,
      "  </head>",
      "  <body>",
      `    <div id="app"></div>`,
      `    <script type="module" src="/src/main.js"></script>`,
      "  </body>",
      "</html>",
    ].join("\n"),
    "src/main.js": [`import { mount } from "svelte";`, `import App from "./App.svelte";`, "", `mount(App, { target: document.getElementById("app") });`].join("\n"),
    "src/App.svelte": svelteFile(m),
    ".stackblitzrc": JSON.stringify({ installDependencies: true, startCommand: "npm run dev" }, null, 2),
  };
  return {
    "project[title]": `FusionCharts | ${m.title} (Svelte)`,
    "project[description]": `${m.title}, drawn with FusionCharts in Svelte`,
    "project[template]": "node",
    ...Object.fromEntries(Object.entries(files).map(([name, code]) => [`project[files][${name}]`, code])),
  };
}

/** Opens a new tab by posting hidden form fields, which is how CodePen and StackBlitz take a project without an SDK. */
function postInNewTab(action: string, fields: Record<string, string>): void {
  const form = document.createElement("form");
  form.action = action;
  form.method = "POST";
  form.target = "_blank";
  form.rel = "noopener";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
  form.remove();
}

export function chartSource(slug: string, mode: ChartMode, seed = 0): SnippetSource | null {
  const meta = getChart(slug);
  return meta ? sourceFor(meta, mode, seed) : null;
}
