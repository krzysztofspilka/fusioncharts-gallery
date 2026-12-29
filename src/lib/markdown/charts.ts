import { demoDescription } from "@/lib/discovery/descriptions";
import { categoryOf, chartHref, docsHref, getChart, groupOf, related, type ChartMeta } from "@/lib/catalog";
import { getContent } from "@/lib/catalog/content";
import { chartName, chartsBasedOn, parentOf } from "@/lib/catalog/families";
import { chartQuestion } from "@/lib/catalog/question";
import { buildDemo, type Demo } from "@/lib/builders";
import { aiPromptFor, installSteps } from "@/lib/chart-export";
import { isCandleFeed, isClockFeed, type Feed } from "@/lib/realtime";
import { settingsPageHref } from "@/lib/docs/guides";
import {
  compactJson,
  count,
  fence,
  inline,
  itemLine,
  link,
  points,
  section,
  sentence,
  table,
  twin,
  type MarkdownSite,
} from "@/lib/markdown/format";

/**
 * The Markdown twin of a Charts or Stock demo, and the sections a map chart example shares with it. Everything comes
 * from the catalog, the page copy and the demo's own builder, in the Nova Dark theme.
 * Builders of lazy families must be loaded first, with `loadAllBuilders()`.
 */

/** Rows of the data summary a twin shows; longer tables say how many rows they have. */
const TABLE_ROWS = 25;

/** A configuration longer than this, in characters of JSON, is shown as its shape. */
const CONFIG_LIMIT = 8_000;

/** A tick interval in words, to follow "every": "second", "2.5 seconds", "250 ms". */
function interval(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  const seconds = ms / 1000;
  return seconds === 1 ? "second" : `${Number(seconds.toFixed(2))} seconds`;
}

/** How a live chart moves. Values that are neither the clock nor a recording are simulated, around the real figures when there are some. */
function liveLine(feed: Feed, real: boolean): string {
  const every = interval(feed.intervalMs);
  if (isClockFeed(feed)) return `Live: the chart shows the current time and updates every ${every}.`;
  if ("kind" in feed && feed.kind === "replay") return `Live: the chart plays back a recording, one frame every ${every}, then starts again.`;
  const item = isCandleFeed(feed) ? "candle" : "value";
  return `Live: the chart takes a new ${item} every ${every}, simulated in the browser${real ? " around the real figures" : ""}.`;
}

/** The line printed under the chart, which names its source or says the data is simulated. */
function sourceLine(demo: Demo): string | null {
  return demo.source?.trim() || null;
}

/** What kind of data the chart draws, as the page says it: real with sources, simulated, or live. */
function dataLines(demo: Demo): string[] {
  const lines: string[] = [];
  const line = sourceLine(demo);
  if (demo.sources?.length) lines.push("Data: real, confirmed by the sources listed below.");
  else if (line && /^simulated/i.test(line)) {
    const why = line.replace(/^simulated( data)?:?\s*/i, "");
    lines.push(why ? `Data: simulated (${why}).` : "Data: simulated.");
  }
  if (demo.config.feed) lines.push(liveLine(demo.config.feed, Boolean(demo.sources?.length)));
  return lines;
}

/** The files a demo's code fetches, such as a whole year of readings, as links. */
function dataFiles(demo: Demo, site: MarkdownSite): string[] {
  const code = [demo.config.code?.before, demo.config.code?.live].filter(Boolean).join("\n");
  const urls = [
    ...[...code.matchAll(/fetch\(\s*["'`]([^"'`$]+)["'`]/g)].map((m) => m[1]),
    ...(demo.config.packages ?? []).flatMap((p) => (p.fetch ? [p.fetch.url] : [])),
  ];
  return [...new Set(urls)].map((url) => link(url.slice(url.lastIndexOf("/") + 1), url.startsWith("/") ? site.url(url) : url));
}

function dataSection(demo: Demo, site: MarkdownSite): string[] {
  const { caption, head, rows } = demo.table;
  if (!rows.length) return [];
  const shown = rows.slice(0, TABLE_ROWS);
  const lines = [sentence(inline(caption)), "", table(head.map(inline), shown.map((row) => row.map(inline)))];
  if (rows.length > shown.length) {
    lines.push("", `Showing the first ${shown.length} of ${count(rows.length, "row")}. The AI prompt below has the full data.`);
  }
  if (demo.config.code?.before) lines.push("", "The example works some of its values out in code. The page's Code tab shows how.");
  const files = dataFiles(demo, site);
  if (files.length) lines.push("", `The example also loads data from ${files.join(" and ")}.`);
  return section("Data", ...lines);
}

function sourcesSection(demo: Demo): string[] {
  const sources = demo.sources ?? [];
  const line = sourceLine(demo);
  if (!sources.length && !demo.note && !(line && /^source/i.test(line))) return [];
  return section(
    "Sources",
    ...(demo.note ? [demo.note, ""] : []),
    ...(line && /^source/i.test(line) ? [`The chart's source line reads "${line}".`, ""] : []),
    ...sources.map((s) => `- ${link(s.name, s.url)}`),
  );
}

/** The chart as FusionCharts takes it: its type and dataSource, and for FusionStock the schema and rows behind its data table. */
function configOf(demo: Demo): Record<string, unknown> {
  const { config } = demo;
  if (config.grid) return { type: config.type, charts: config.grid.charts };
  if (config.timeseries) {
    const dataSource = { ...config.dataSource };
    delete dataSource.data;
    return { type: config.type, dataSource, schema: config.timeseries.schema, data: config.timeseries.rows };
  }
  return { type: config.type, dataSource: config.dataSource };
}

function configSection(demo: Demo): string[] {
  const { config } = demo;
  const { json, shortened, cut, more } = compactJson(configOf(demo), CONFIG_LIMIT);
  const intro = config.grid
    ? `The example draws ${count(config.grid.charts.length, "small chart")} of the \`${config.type}\` type, one for each item in \`charts\`, in the Nova Dark theme.`
    : `The chart's \`type\` and \`dataSource\`, in the Nova Dark theme.`;
  // Each note is a paragraph of its own.
  const notes = [
    config.timeseries ? ["FusionStock takes its data as a table: pass `new FusionCharts.DataStore().createDataTable(data, schema)` as `dataSource.data`."] : [],
    shortened
      ? ["This configuration is long, so each long list keeps its first 3 items and long strings, such as drawing paths, are cut. The AI prompt below has it in full."]
      : [],
    cut.map((c) => `- \`${c.path}\` has ${count(c.count, "item")}.`),
    more ? ["Other lists like these are cut the same way."] : [],
  ].filter((note) => note.length);
  return section("FusionCharts configuration", intro, "", fence("json", json), ...notes.flatMap((note) => ["", ...note]));
}

/** A short plain-JavaScript render call, from the same code as the page's Install tab. */
function javascriptSection(slug: string, demo: Demo): string[] {
  const render = installSteps(slug, "cdn", "dark").find((step) => step.code.includes("new FusionCharts("));
  if (!render) return [];
  const input = demo.config.grid ? "`charts` set to the list" : "`dataSource` set to the object";
  return section(
    "JavaScript",
    "Load the latest FusionCharts with the modules the AI prompt below lists, and add an element with the id `chart-container`.",
    `Then render the chart, with ${input} in the configuration above:`,
    "",
    fence("js", render.code),
    "",
    "The page's Code tab has complete, runnable code for each framework.",
  );
}

/**
 * The AI prompt the page's Code tab offers, in a fence of its own so it can be copied whole. It comes from
 * `aiPromptFor` in `lib/chart-export`, the same function the AI prompt tab uses.
 */
function promptSection(slug: string): string[] {
  const prompt = aiPromptFor(slug, "dark");
  if (!prompt) return [];
  return section("AI prompt", "Paste this into an AI coding assistant to rebuild the example in your own app. It holds all of the example's data.", "", fence("markdown", prompt));
}

function linksSection(meta: ChartMeta, site: MarkdownSite): string[] {
  return section(
    "Links",
    `- ${link("Live demo with code", site.url(chartHref(meta)))}`,
    `- ${link("Settings", site.url(`${settingsPageHref(meta.type)}.md`))}`,
    `- ${link("Docs", site.url(`${docsHref(meta)}.md`))}`,
  );
}

function relatedSection(slug: string, site: MarkdownSite): string[] {
  const family = chartsBasedOn(slug);
  const items = related(slug).filter((chart) => !family.includes(chart));
  if (!items.length) return [];
  return section("Related demos", ...items.map((item) => itemLine(item.title, item.blurb, chartHref(item), site)));
}

/** The charts that start from this one. */
function familySection(slug: string, site: MarkdownSite): string[] {
  const items = chartsBasedOn(slug);
  if (!items.length) return [];
  return section(`Charts based on the ${chartName(getChart(slug)!)}`, ...items.map((item) => itemLine(item.title, item.blurb, chartHref(item), site)));
}

/** The sections a chart page and a map chart example share, from the data down to the related demos. */
export function chartSections(slug: string, site: MarkdownSite): string[][] {
  const meta = getChart(slug);
  const demo = buildDemo(slug, "dark");
  if (!meta || !demo) return [];
  return [
    dataSection(demo, site),
    sourcesSection(demo),
    configSection(demo),
    javascriptSection(slug, demo),
    promptSection(slug),
    linksSection(meta, site),
    familySection(slug, site),
    relatedSection(slug, site),
  ];
}

/** The facts under a chart twin's title: its type, its section and what kind of data it draws. */
export function chartFacts(slug: string): string[] {
  const meta = getChart(slug);
  const demo = buildDemo(slug, "dark");
  if (!meta || !demo) return [];
  const group = groupOf(slug);
  const packages = demo.config.packages ?? [];
  return [
    `- FusionCharts type: \`${meta.type}\``,
    ...(group ? [`- Section: ${group.label}`] : []),
    ...(meta.custom
      ? [meta.builtFrom ? `- Custom example, built from the ${meta.builtFrom} chart` : "- Custom example, drawn with annotations"]
      : []),
    ...packages.map((p) => `- Also uses \`${p.name}\`, an open-source package that is not part of FusionCharts`),
    ...dataLines(demo).map((line) => `- ${line}`),
  ];
}

/** A demo's line in the lists of demos. */
export function chartDescription(meta: ChartMeta): string {
  return meta.custom ? `${meta.blurb} (custom example)` : meta.blurb;
}

/** The whole twin of a Charts or Stock demo page. */
export function chartTwin(slug: string, site: MarkdownSite): string {
  const meta = getChart(slug);
  const content = getContent(slug);
  if (!meta || !content) throw new Error(`No demo or content for "${slug}"`);
  const path = chartHref(meta);
  const parent = parentOf(slug);
  const about = [content.description, ...(parent ? [`${parent.how}: ${link(chartName(parent.chart), site.url(chartHref(parent.chart)))}.`] : [])];
  return twin(
    { title: meta.title, description: demoDescription(slug, Boolean(buildDemo(slug, "dark")?.sources?.length)), path, type: categoryOf(slug) === "stock" ? "stock-demo" : "chart-demo" },
    site,
    [meta.blurb, "", `- Live demo: ${link(meta.title, site.url(path))}`, ...chartFacts(slug)],
    [section(chartQuestion(meta), about.join("\n\n")), section("Components", ...points(content.components)), section("Where it works best", ...points(content.bestFor)), ...chartSections(slug, site)],
  );
}
