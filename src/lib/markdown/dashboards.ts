import { CHARTS, chartHref, type ChartMeta } from "@/lib/catalog";
import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, dashboardHref, getDashboard, type Dashboard } from "@/lib/dashboards";
import { mapHref } from "@/lib/map-selection";
import { BY_ALIAS } from "@/lib/map-tree";
import { ROUTES } from "@/lib/routes";
import { inline, itemLine, link, section, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";

/** The Markdown twins of the Dashboards section: the gallery and each dashboard. */

/**
 * Each dashboard's own source files, as text. A dashboard draws its charts inside its components, so the chart types
 * it uses are read from there: `type="sankey"` on a chart, or `type: "sankey"` in a chart's settings.
 */
const SOURCES = import.meta.glob<string>("/src/components/dashboards/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

/** The component each dashboard loads, from the registry's `"slug": () => import("./Name")` lines. */
const COMPONENT: Record<string, string> = Object.fromEntries(
  [...(SOURCES["/src/components/dashboards/registry.tsx"] ?? "").matchAll(/"([a-z0-9-]+)":\s*\(\)\s*=>\s*import\("\.\/([A-Za-z0-9]+)"\)/g)].map((m) => [
    m[1],
    m[2],
  ]),
);

/** The demo that stands for each chart type: the first plain one in the catalog, else the first of any kind. */
const DEMO_OF_TYPE = new Map<string, ChartMeta>();
for (const chart of [...CHARTS].sort((a, b) => Number(Boolean(a.custom || a.variant)) - Number(Boolean(b.custom || b.variant)))) {
  if (!DEMO_OF_TYPE.has(chart.type)) DEMO_OF_TYPE.set(chart.type, chart);
}

/**
 * Words that are both a chart type and something else in a dashboard's settings: an annotation's `type: "line"`, or a
 * FusionTime plot's `type: "candlestick"`. They count only as a chart's own `type="..."`.
 */
const AMBIGUOUS = new Set(["line", "candlestick", "ohlc"]);

/** The FusionCharts types a dashboard draws, in the order its code first names them. */
export function dashboardChartTypes(slug: string): string[] {
  const name = COMPONENT[slug];
  const dashboard = getDashboard(slug);
  if (!name || !dashboard) return [];
  const code = Object.entries(SOURCES)
    .filter(([file]) => {
      const base = file.slice(file.lastIndexOf("/") + 1);
      return base === `${name}.tsx` || base.startsWith(`${name}.`);
    })
    .map(([, text]) => text)
    .join("\n");
  const found = new Set<string>();
  for (const m of code.matchAll(/\btype(=|:\s*)"([a-z0-9]+(?:\/[a-z0-9]+)?)"/g)) {
    const [, how, type] = m;
    if (how !== "=" && AMBIGUOUS.has(type)) continue;
    if (DEMO_OF_TYPE.has(type) || type.startsWith("maps/")) found.add(type);
  }
  // Packs named after a chart type, such as timeseries, are drawn through the shared kit when not named in the code.
  for (const pack of dashboard.packs) if (DEMO_OF_TYPE.has(pack)) found.add(pack);
  return [...found];
}

function typeLine(type: string, site: MarkdownSite): string {
  const demo = DEMO_OF_TYPE.get(type);
  if (demo) return `- \`${type}\`: ${twinLink(demo.title, chartHref(demo), site)}`;
  const alias = type.startsWith("maps/") ? type.slice("maps/".length) : null;
  return alias ? `- \`${type}\`: ${link(BY_ALIAS.get(alias)?.[1] ?? alias, site.url(mapHref(alias)))}, in the Map explorer` : `- \`${type}\``;
}

function chartsSection(item: Dashboard, site: MarkdownSite): string[] {
  const types = dashboardChartTypes(item.slug);
  const maps = item.packs.includes("maps") && !types.some((t) => t.startsWith("maps/"));
  return section(
    "Charts it contains",
    "The FusionCharts types this dashboard draws, each with a demo of its own:",
    "",
    ...types.map((type) => typeLine(type, site)),
    ...(maps ? ["- Maps from FusionMaps"] : []),
  );
}

/** The twin of one dashboard, laid out as its page: the notes first, then the charts it is made of. */
export function dashboardTwin(slug: string, site: MarkdownSite): string {
  const item = getDashboard(slug);
  if (!item) throw new Error(`No dashboard "${slug}"`);
  const path = dashboardHref(slug);
  const siblings = DASHBOARD_ORDER.filter((d) => d.category === item.category && d.slug !== slug);
  return twin(
    { title: item.title, description: item.summary, path, type: "dashboard" },
    site,
    [
      item.tagline,
      "",
      `- Live dashboard: ${link(item.title, site.url(path))}`,
      `- Category: ${item.category}`,
      `- Designed for: ${item.audience}`,
      `- FusionCharts modules: ${item.packs.map((p) => `\`${p}\``).join(", ")}`,
      `- Data: ${item.data ?? "simulated in the browser, so the screen moves as you watch."}`,
    ],
    [
      section("About this dashboard", [item.summary, ...item.about].join("\n\n")),
      section("What matters most", ...item.elements.map((e) => `- **${inline(e.name)}.** ${e.text}`)),
      chartsSection(item, site),
      section(
        `More ${item.category} dashboards`,
        ...siblings.map((d) => itemLine(d.title, d.tagline, dashboardHref(d.slug), site)),
        ...(siblings.length ? [""] : []),
        `Every dashboard is listed in ${twinLink("Dashboards", ROUTES.dashboards, site)}.`,
      ),
    ],
  );
}

/** The Dashboards gallery: every dashboard, category by category. */
export function dashboardsTwin(site: MarkdownSite): string {
  return twin(
    {
      title: "Dashboards",
      description: "Live dashboards built with FusionCharts, running in your browser. Many replay real open data, and the rest are simulated.",
      path: ROUTES.dashboards,
      type: "gallery",
    },
    site,
    ["Complete screens built with FusionCharts, running live in your browser.", "", `- Live page: ${link("Dashboards", site.url(ROUTES.dashboards))}`],
    DASHBOARD_CATEGORIES.map((category) =>
      section(
        category,
        ...DASHBOARD_ORDER.filter((d) => d.category === category).map((d) => itemLine(d.title, d.tagline, dashboardHref(d.slug), site)),
      ),
    ),
  );
}
