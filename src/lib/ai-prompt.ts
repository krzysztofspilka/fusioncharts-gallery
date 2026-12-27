import type { ChartConfig, Package } from "@/lib/builders/shared";
import { isCandleFeed, type Feed } from "@/lib/realtime";

/**
 * The AI prompt behind a chart's "AI prompt" tab: a short brief, shaped like an agent skill, that an AI coding assistant
 * can rebuild the example from. It is plain Markdown built from the same model as the code tabs, with no DOM, so build
 * scripts can use it too.
 */

export interface PromptInput {
  title: string;
  type: string;
  config: ChartConfig;
  /** Where the data comes from, as the line under the chart says it. */
  source?: string;
  /** The modules the snippets import, in order: chart packs, the map file and the theme. */
  modules: { name: string; path: string }[];
  packages: Package[];
  map: string | null;
  needsFusionMaps: boolean;
  links: { api: string; docs: string };
  /** A drawing made of annotations, whose chart data stays empty. */
  drawn: boolean;
  /** The JavaScript that builds the feed values, when the chart takes live data. */
  feedCode?: string;
  /** A data source that is text: XML, or the address of a file the chart fetches itself. */
  text?: { format: "xml" | "jsonurl" | "xmlurl"; value: string };
  /** HTML the example's code works with, above the chart. */
  markup?: string;
  /** The code that works the data out, for an example that has some. */
  dataCode?: string;
  /** What the address or the script that the chart reads holds. */
  also?: { name: string; code: string };
  /** The scripts a plain HTML page loads, in order. */
  scripts: string[];
}

/** The FusionCharts CDN's unversioned address, so a prompt never pins an old release. */
export const LATEST_CDN = "https://cdn.fusioncharts.com/fusioncharts/latest";

/** The longest line that `dataJson` puts a list or an object on. */
const LINE = 110;

/** Chart attributes worth explaining, by their lower-case name. */
const CHART_NOTES: Record<string, string> = {
  caption: "The title above the chart.",
  subcaption: "The line under the title.",
  xaxisname: "The title of the x-axis.",
  yaxisname: "The title of the y-axis.",
  pyaxisname: "The title of the primary y-axis.",
  syaxisname: "The title of the secondary y-axis.",
  numberprefix: "Goes before every value, on the axis and in tooltips.",
  numbersuffix: "Goes after every value, on the axis and in tooltips.",
  snumberprefix: "Goes before values on the secondary axis.",
  snumbersuffix: "Goes after values on the secondary axis.",
  formatnumberscale: "Turns big numbers into short ones with K or M when on.",
  decimals: "The decimal places values keep.",
  forcedecimals: "Keeps trailing zeros, so every value has the same decimals.",
  palettecolors: "The series colors, in order.",
  plottooltext: "The tooltip. Macros such as `$label` and `$value` fill in for each point.",
  showvalues: "Shows or hides the value labels on the plot.",
  showlegend: "Shows or hides the legend.",
  legendposition: "Where the legend sits.",
  numvisibleplot: "How many plots show before the chart scrolls.",
  drawcrossline: "Draws a line that follows the pointer, with one tooltip for every series.",
  yaxisminvalue: "Fixes the bottom of the y-axis.",
  yaxismaxvalue: "Fixes the top of the y-axis.",
  lowerlimit: "The lowest value on the scale.",
  upperlimit: "The highest value on the scale.",
  labeldisplay: "How long category labels fit, such as wrapped or rotated.",
  showpercentvalues: "Labels show percentages instead of values.",
  showpercentintooltip: "Tooltips show percentages instead of values.",
  usedataplotcolorforlabels: "Labels take the color of their slice or plot.",
  nullentitycolor: "The color of areas with no data.",
  entityfillhovercolor: "The color an area takes under the pointer.",
  showlabels: "Shows or hides the labels.",
  centerlabel: "The text in the middle of the chart.",
  defaultcenterlabel: "The text in the middle of the chart before anything is picked.",
  animation: "Turns the drawing animation on or off.",
  realtimevaluepadding: "Room kept for new values.",
  numdisplaysets: "How many values stay on screen as new ones arrive.",
};

/** Top-level dataSource keys worth explaining, by their lower-case name. */
const SOURCE_NOTES: Record<string, string> = {
  annotations: "Shapes and text drawn on top of the chart.",
  trendlines: "Reference lines across the plot.",
  vtrendlines: "Reference bands down the plot.",
  colorrange: "Bands that turn values into colors.",
  linkeddata: "The charts that items open when clicked.",
  lineset: "Lines drawn over the stacked columns.",
  connectors: "The links between nodes.",
  dials: "The gauge needles and their values.",
  pointers: "The gauge pointers and their values.",
  markers: "Points marked on the map.",
  legend: "The legend items.",
  milestones: "Single dates marked on the timeline.",
};

/** Behaviour for FusionStock charts, which take their settings as objects. */
const TIME_NOTES: Record<string, string> = {
  caption: "The title, as `{ text }`.",
  subcaption: "The line under the title, as `{ text }`.",
  yaxis: "The plots and their number format.",
  xaxis: "The time axis, such as its initial range.",
  navigator: "The small overview chart under the plot.",
  datamarker: "Markers pinned to dates.",
  extensions: "Extras such as the custom range selector.",
  series: "The column that splits the data into series.",
  plotconfig: "How each plot is drawn.",
};

const ATTR_VALUE_LIMIT = 60;

const fence = (lang: string, code: string) => ["```" + lang, code, "```"].join("\n");

const isPlain = (value: unknown) => value === null || typeof value !== "object";

/**
 * Data as JSON, with each short list or object on a line of its own. It reads as well as indented JSON at about a third of
 * the length, so a prompt can hold all of an example's data. An assistant that gets a part of it asks for the rest.
 */
export function dataJson(value: unknown, indent = ""): string {
  const flat = JSON.stringify(value) ?? "null";
  if (isPlain(value) || indent.length + flat.length <= LINE || (Array.isArray(value) && value.every(isPlain))) return flat;
  const inner = `${indent}  `;
  const list = Array.isArray(value);
  const parts = list
    ? value.map((item) => inner + dataJson(item, inner))
    : Object.entries(value as object).flatMap(([key, item]) => (item === undefined ? [] : [`${inner}${JSON.stringify(key)}: ${dataJson(item, inner)}`]));
  return [list ? "[" : "{", parts.join(",\n"), indent + (list ? "]" : "}")].join("\n");
}

/** What the example draws. An example that works its data out in code gives the code where that is shorter, or where later steps build on it. */
function drawnData(p: PromptInput): string[] {
  const { config, dataCode } = p;
  const { grid, timeseries } = config;
  const rest = { ...config.dataSource };
  if (timeseries) delete rest.data;
  const json = dataJson(grid ? grid.charts : timeseries ? [timeseries.rows, rest] : rest);
  if (dataCode && (config.code?.live || dataCode.length < json.length)) {
    const makes = grid ? "`charts`, a list with the name and the `dataSource` of each small chart" : "the whole `dataSource`";
    return [`This code makes ${makes}. Use it as it is:`, "", fence("js", dataCode)];
  }
  if (grid) return ["The full list, with the name and the `dataSource` of each small chart:", "", fence("json", json)];
  if (!timeseries) return ["The full `dataSource`:", "", fence("json", json)];
  return [
    "The data is a FusionStock table. Its schema:",
    "",
    fence("json", dataJson(timeseries.schema)),
    "",
    `All ${timeseries.rows.length} rows:`,
    "",
    fence("json", dataJson(timeseries.rows)),
    "",
    "The rest of the `dataSource`, without `data`:",
    "",
    fence("json", dataJson(rest)),
  ];
}

function dataSection(p: PromptInput): string[] {
  const { config } = p;
  const lines = ["## Data", ""];
  const also = p.also ? ["", `\`${p.also.name}\` holds:`, "", fence(p.also.name.match(/\.(json|xml|js)$/)?.[1] ?? "text", p.also.code)] : [];
  if (p.text) {
    const { format, value } = p.text;
    lines.push(`Set \`dataFormat\` to \`${format}\`. The \`dataSource\` is ${format === "xml" ? "this XML string" : "the address of a file, which the chart fetches itself"}:`, "", fence(format === "xml" ? "xml" : "text", value), ...also);
    return lines;
  }
  if (p.markup) lines.push("The page holds this HTML, above the chart. The code under Behavior reads it:", "", fence("html", p.markup), "");
  if (config.grid) lines.push(`The example draws ${config.grid.charts.length} small \`${p.type}\` charts.`, "");
  if (p.drawn) lines.push("The picture is drawn with annotations. The chart data stays empty on purpose.", "");
  lines.push(...drawnData(p), ...also, ...fetchNote(config));
  if (p.source?.trim()) lines.push("", `Show this line under the chart: "${p.source.trim()}"`);
  return lines;
}

/** For a demo that loads its full data after the first draw: where it comes from. */
function fetchNote(config: ChartConfig): string[] {
  const url = config.code?.live?.match(/fetch\("([^"]+)"\)/)?.[1];
  if (!url) return [];
  const { data } = config.dataSource as { data?: unknown };
  if (Array.isArray(data) && data.length === 0) return ["", `The chart starts empty. Once it has rendered, it loads its data from \`${url}\`. Put your own address there. The steps are under Behavior.`];
  return [
    "",
    `The example draws these rows first. Once the chart has rendered, it loads the full series from \`${url}\` on the demo site.`,
    "Host that file yourself, or load your own data the same way. The steps are under Behavior.",
  ];
}

function captionOf(config: ChartConfig): string | null {
  const source = config.dataSource as Record<string, unknown>;
  const chart = source.chart as Record<string, unknown> | undefined;
  const caption = chart?.caption ?? (source.caption as { text?: string } | undefined)?.text;
  return typeof caption === "string" && caption ? caption.replace(/\{br\}/g, " ") : null;
}

function keySettings(p: PromptInput): string[] {
  const source = p.config.dataSource as Record<string, unknown>;
  const out: string[] = [];
  if (p.config.timeseries) {
    for (const key of Object.keys(source)) {
      const note = TIME_NOTES[key.toLowerCase()];
      if (note) out.push(`- \`${key}\`. ${note}`);
    }
  } else {
    const chart = (source.chart ?? {}) as Record<string, unknown>;
    for (const [key, value] of Object.entries(chart)) {
      const note = CHART_NOTES[key.toLowerCase()];
      if (!note || value === "") continue;
      const shown = typeof value === "string" && value.length <= ATTR_VALUE_LIMIT ? ` is ${JSON.stringify(value)}` : "";
      out.push(`- \`${key}\`${shown}. ${note}`);
    }
    for (const key of Object.keys(source)) {
      const note = SOURCE_NOTES[key.toLowerCase()];
      if (note) out.push(`- \`${key}\`. ${note}`);
    }
    const items = (source.data as Record<string, unknown>[] | undefined) ?? [];
    const own = (key: string) => Array.isArray(items) && items.some((d) => d && typeof d === "object" && key in d);
    if (own("color")) out.push("- Each data item sets its own `color`, so the colors carry meaning.");
    if (own("toolText")) out.push("- Each data item sets its own `toolText`, so every tooltip tells its own story.");
  }
  if (p.config.alt) out.push(`- Screen readers get this description: "${p.config.alt}"`);
  return out.length ? ["## Key settings", "", ...out] : [];
}

const feedWords = (feed: Feed) => (isCandleFeed(feed) ? "a new row that matches the schema" : "a string such as `&value=12`");

function behaviourSection(p: PromptInput): string[] {
  const { feed, link } = p.config;
  const live = p.config.code?.live;
  if (!feed && !link && !live) return [];
  const lines = ["## Behavior", ""];
  if (feed) {
    lines.push(
      `- The chart takes live data. Every ${feed.intervalMs} ms, call \`chart.feedData(nextFeed())\`.`,
      `- \`nextFeed()\` returns ${feedWords(feed)}.`,
      "",
      fence("js", p.feedCode ?? ""),
      "",
    );
  }
  if (link) {
    lines.push("- Items open linked charts. Call `chart.configureLink()` with these settings to style the Back button:", "", fence("json", dataJson(link)), "");
  }
  if (live) {
    lines.push(
      "- Run this once the chart has rendered, with `chart` as the FusionCharts instance.",
      "- It returns a function. Call that function when the chart goes away.",
      "",
      fence("js", live),
      "",
    );
  }
  return lines.slice(0, -1);
}

const SCROLLING = /^scroll/;
const DRAG_COLUMN = /^dragcolumn/;
const DRAG_POINT = /^drag(line|area)/;

function gotchas(p: PromptInput): string[] {
  const { type, config } = p;
  const out: string[] = [];
  const pack = p.modules[0];
  if (pack && !p.map) out.push(`- The \`${type}\` type lives in the \`${pack.name}\` module. Without it, FusionCharts says the chart type is not supported.`);
  if (DRAG_COLUMN.test(type)) out.push("- A column drags from its top edge, not from its middle.", "- Set `allowDrag` to 0 on any series that should stay still.");
  if (DRAG_POINT.test(type)) out.push("- Points drag up and down only.", "- Set `allowDrag` to 0 on any series that should stay still.");
  if (type === "dragnode") out.push("- Dragging leaves the data you passed as it was. Set it again to put every node back.");
  if (type === "selectscatter") out.push("- Users drag across the plot to select points.");
  if (SCROLLING.test(type)) out.push("- Scroll charts scroll on their own. Set `numVisiblePlot` to choose how many plots show at once.");
  if (type === "boxandwhisker2d") out.push("- A box plot scrolls by itself once a box gets narrower than 40 px. Set `numVisiblePlot` to the number of boxes to keep them all in view.");
  if (config.timeseries) {
    out.push(
      "- FusionStock needs a `DataStore`. Build the table with `new FusionCharts.DataStore().createDataTable(data, schema)`.",
      "- Pass that table as `dataSource.data`. Dates must match the `format` in the schema.",
    );
  }
  if (p.map) {
    const file = p.modules.find((m) => m.path.includes("/maps/"));
    out.push(`- Maps need their definition file. Load \`${file?.path ?? `fusioncharts.${p.map}`}\` and register it with the Maps module.`);
    out.push("- Each data `id` must match an entity id of the map.");
    if (p.needsFusionMaps) out.push("- This map is in the `fusionmaps` package, not in `fusioncharts`. Install both.");
  }
  if (config.feed) out.push("- Clear the timer when the chart is removed, or it keeps feeding a chart that is gone.");
  if (config.link) out.push("- Drill-down data sits in `linkeddata`. Each item opens its child chart through a `link` such as `newchart-json-<id>`.");
  if (config.grid) out.push("- Each small chart is its own FusionCharts instance, with its own `dataSource`.");
  if (p.drawn) out.push("- The picture is made of annotations. Look up each shape type in the API reference below.");
  return out.length ? ["## Gotchas", "", ...out] : [];
}

function setupSection(p: PromptInput): string[] {
  const theme = p.modules[p.modules.length - 1];
  const rest = p.modules.slice(0, -1);
  const lines = [
    "## Setup",
    "",
    `- Use the latest FusionCharts. Install \`fusioncharts\` from npm, or load \`${LATEST_CDN}/fusioncharts.js\` from the FusionCharts CDN.`,
    `- Chart type alias: \`${p.type}\`.`,
    "- Load these modules, then register each one with FusionCharts:",
    ...rest.map((m) => `  - \`${m.path}\` as \`${m.name}\``),
    ...(p.needsFusionMaps ? ["- Install `fusionmaps` as well. The map file above comes from it."] : []),
    ...p.packages.map((pkg) => `- Also install \`${pkg.name}\`. The example imports it as \`${pkg.module.split("\n")[0]}\``),
    "",
    "A plain HTML page loads these scripts instead, in this order:",
    "",
    fence("html", p.scripts.map((src) => `<script src="${src}"></script>`).join("\n")),
    ...p.packages.flatMap((pkg) => (pkg.fetch ? ["", `It also fetches \`${pkg.fetch.url}\` as JSON, and calls it \`${pkg.fetch.as}\`.`] : [])),
  ];
  if (theme) {
    const name = theme.path.slice(theme.path.lastIndexOf(".theme.") + ".theme.".length);
    lines.push(
      "",
      "## Theme",
      "",
      `- The chart uses the \`${name}\` theme, which ships with FusionCharts.`,
      `- Load \`${theme.path}\` as \`${theme.name}\` and register it with the other modules.`,
      `- \`chart.theme\` in the data already names it.`,
    );
  }
  return lines;
}

/**
 * What the assistant should do, first in every prompt. It says to start, and what to do without a project: an assistant
 * that finds a blank to fill in, such as [my data], stops there and asks.
 */
export const taskSection = (...lines: string[]): string[] => ["## Your task", "", ...lines.flatMap((line, i) => (i ? ["", line] : [line]))];

/** How to do it well, last in every prompt. */
export const rulesSection = (format = "JSON"): string[] => [
  "## Rules",
  "",
  `- Use the FusionCharts ${format} data format.`,
  "- Do not invent attributes. Check each one in the references above.",
  "- No license key is needed to try FusionCharts. The chart shows a small trial mark without one.",
  "- Keep it accessible. Keep the caption and any source line, and offer the data as a table too.",
];

export function promptMarkdown(p: PromptInput): string {
  const caption = captionOf(p.config);
  const sections = [
    [`# Build "${p.title}" with FusionCharts`],
    taskSection(
      "Build this chart now. Everything you need is in this message, so start right away. Don't ask me for data or a framework.",
      "If you can see my project, add the chart to it, the way the project is built. If not, give me one HTML page that I can open in a browser.",
      "Use the data below exactly as it is. Once the chart works, tell me in one sentence where to put my own data.",
    ),
    ["## What to build", "", `A FusionCharts \`${p.type}\` chart${caption ? ` titled "${caption}"` : ""}.`],
    setupSection(p),
    dataSection(p),
    keySettings(p),
    behaviourSection(p),
    gotchas(p),
    ["## References", "", `- API reference: ${p.links.api}`, `- Docs: ${p.links.docs}`],
    rulesSection(p.text?.format.startsWith("xml") ? "XML" : "JSON"),
  ];
  return sections
    .filter((s) => s.length)
    .map((s) => s.join("\n"))
    .join("\n\n");
}
