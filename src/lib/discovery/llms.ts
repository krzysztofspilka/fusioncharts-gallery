import { chartHref, groupsIn } from "@/lib/catalog";
import { DASHBOARD_ORDER, dashboardHref } from "@/lib/dashboards";
import { RIVALS } from "@/lib/comparisons";
import { comparisonTitle } from "@/lib/comparisons/pages";
import { COMPARISON_ORDER, comparisonHref, DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { DATA_SOURCES_TAGLINE, DATA_SOURCES_TITLE } from "@/lib/data-sources";
import { DATA_SOURCE_PAGES, dataSourceHref } from "@/lib/data-sources/pages";
import { describeDoc } from "@/lib/docs/describe";
import { DOCS_TAGLINE } from "@/lib/docs/home";
import { DOCS_ROOT } from "@/lib/docs/outline";
import { DOC_SECTIONS, getDocPage } from "@/lib/docs/pages";
import { LATEST_CDN } from "@/lib/ai-prompt";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { MAPS } from "@/lib/map-tree";
import { INTEGRATIONS, integrationHref, integrationTitle } from "@/lib/integrations";
import { markdownPathFor } from "@/lib/markdown/paths";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { SITE_NAME } from "@/lib/site";

/** The two plain-text guides for language models, at the root of the site. */
export const LLMS_PATH = "/llms.txt";
export const LLMS_FULL_PATH = "/llms-full.txt";

/** Turns a site path, such as /demos/charts.md, into the absolute address a model can fetch. */
export type UrlOf = (path: string) => string;

const fmt = (n: number) => n.toLocaleString("en-US");

/** A page's Markdown twin where it has one, otherwise the page itself. */
const twin = (path: string): string => markdownPathFor(path) ?? path;

/** One entry of an llms.txt file list: a link, then a colon and a note, as llmstxt.org defines it. */
const item = (url: UrlOf, title: string, path: string, note: string): string => `- [${title}](${url(twin(path))}): ${note}`;

/** Counts the summary and the sections quote, so the text never drifts from the catalogs. */
function siteCounts() {
  return {
    charts: groupsIn("charts").reduce((n, g) => n + g.items.length, 0),
    stock: groupsIn("stock").reduce((n, g) => n + g.items.length, 0),
    maps: MAPS.length,
    mapExamples: MAP_EXAMPLES.length,
    dashboards: DASHBOARD_ORDER.length,
  };
}

/** The blockquote and the paragraph under it, shared by llms.txt and llms-full.txt. */
export function siteSummary(): { summary: string; about: string; notes: string[] } {
  const c = siteCounts();
  return {
    summary:
      `FusionCharts is a JavaScript charting library. This site has its documentation and live demos, each with the code to use it: ${fmt(c.charts)} chart demos, ` +
      `${fmt(c.stock)} stock and market demos, ${fmt(c.maps)} maps with ${fmt(c.mapExamples)} advanced map examples, ` +
      `${fmt(c.dashboards)} live dashboards and two browser tools. Every page has a Markdown copy at its own address plus \`.md\`.`,
    about:
      "FusionCharts draws interactive charts and maps in the browser from one JSON configuration, the `dataSource`. " +
      "Gauges and time series work the same way. It runs in plain JavaScript, and in frameworks such as React. " +
      "Every demo runs the real library. Its Markdown copy holds what the page explains. It also holds the chart's " +
      "data and the code that draws it.",
    notes: [
      `Use the latest FusionCharts. Install \`fusioncharts\` from npm, or load \`${LATEST_CDN}/fusioncharts.js\` from the FusionCharts CDN.`,
      "A chart's `type` is its FusionCharts alias, such as `column2d`. Each demo's Markdown names it, with the modules to register.",
      "The world and usa maps ship in `fusioncharts`. Every other map comes from the `fusionmaps` package or the CDN.",
      "Demos that list sources draw real data, each dataset confirmed by at least two independent pages. The rest draw sample data.",
      "Many dashboards replay real open data, and the rest are simulated. Most map examples are simulated.",
      "Charts show a FusionCharts trial watermark until a license key is set.",
      "The Docs section has the guides. For one chart type's settings, open `/docs/api/settings/<type>.md`, such as `/docs/api/settings/column2d.md`.",
    ],
  };
}

/**
 * The site's /llms.txt, in the llmstxt.org format: an H1 with the site's name, a blockquote summary, notes, then H2
 * sections that list pages as links with a note each. Links point to the Markdown twins. The "Optional" section holds
 * links a model can skip when it needs a shorter context. Built from the catalogs, so every demo is listed.
 */
export function llmsTxt(url: UrlOf): string {
  const { summary, about, notes } = siteSummary();
  const c = siteCounts();

  const chartItems = (category: "charts" | "stock") =>
    groupsIn(category).flatMap((group) =>
      group.items.map((chart) => {
        const title = chart.custom ? `${chart.title} (custom example)` : chart.title;
        return item(url, title, chartHref(chart), `${chart.blurb} (${group.label})`);
      }),
    );

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${summary}`,
    "",
    about,
    "",
    ...notes.map((note) => `- ${note}`),
    "",
    "## Docs",
    "",
    item(url, "Docs", DOCS_ROOT, DOCS_TAGLINE.replace(/\.$/, "")),
    ...DOC_SECTIONS.flatMap(({ section, pages }) => pages.map((page) => item(url, getDocPage(page.path)?.title ?? page.label, page.path, `${(getDocPage(page.path)?.description ?? describeDoc(page.path)).replace(/\.$/, "")} (${section.label})`))),
    "",
    "## Charts",
    "",
    item(url, "Charts gallery", ROUTES.charts, `All ${fmt(c.charts)} chart demos, by section`),
    ...chartItems("charts"),
    "",
    "## Stock",
    "",
    item(url, "Stock gallery", ROUTES.stock, `All ${fmt(c.stock)} stock and market demos, with indicators worked out in code`),
    ...chartItems("stock"),
    "",
    "## Maps",
    "",
    item(url, "Maps", ROUTES.maps, `Every FusionCharts map, and the advanced map examples`),
    item(url, "Map explorer", ROUTES.allMaps, `All ${fmt(c.maps)} FusionCharts maps, from the world down to single regions`),
    ...MAP_EXAMPLES.map((example) => item(url, example.title, mapDemoHref(example.slug), example.summary)),
    "",
    "## Dashboards",
    "",
    item(url, "Dashboards gallery", ROUTES.dashboards, `All ${fmt(c.dashboards)} dashboards, by category`),
    ...DASHBOARD_ORDER.map((dashboard) => item(url, dashboard.title, dashboardHref(dashboard.slug), `${dashboard.tagline} (${dashboard.category})`)),
    "",
    "## Tools",
    "",
    item(url, "Theme Editor", ROUTES.themeEditor, "Style a chart, edit its data and export the theme as code"),
    "",
    "## Optional",
    "",
    `- [All key pages in one file](${url(LLMS_FULL_PATH)}): The Markdown of the overviews, tools and every demo's summary, in one file`,
    item(url, "Solutions", ROUTES.solutions, "How teams in twelve industries use FusionCharts, with dashboards to try"),
    item(url, "Comparisons", ROUTES.comparisons, `FusionCharts beside ${fmt(COMPARISON_ORDER.length - 1)} popular chart libraries, fact by fact, with sources`),
    item(url, "Dynamic Comparison", DYNAMIC_PATH, "Every library's short answers in one place, row by row"),
    ...RIVALS.map((library) => item(url, comparisonTitle(library), comparisonHref(library.slug), `${library.tagline}, beside FusionCharts fact by fact`)),
    item(url, DATA_SOURCES_TITLE, ROUTES.dataSources, `${DATA_SOURCES_TAGLINE}, each with a live demo`),
    ...DATA_SOURCE_PAGES.map((page) => item(url, `Data source: ${page.item.name}`, dataSourceHref(page.slug), `${page.item.how}, with a live demo and its code in every framework`)),
    item(url, "Integrations", ROUTES.integrations, "FusionCharts with popular frameworks and tools, each with a live demo and its code"),
    ...INTEGRATIONS.map((integration) => item(url, `Integration: ${integrationTitle(integration)}`, integrationHref(integration.slug), integration.line)),
    ...WEBSITE_PAGES.map((page) => item(url, page.name, page.path, page.line)),
    item(url, "Showcase", ROUTES.showcase, "A scroll story in real data, from humanity's beginning to AI, drawn in FusionCharts charts"),
    "",
  ].join("\n");
}
