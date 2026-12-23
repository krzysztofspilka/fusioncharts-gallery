import { CHARTS, chartHref, groupsIn, type Category } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_EXAMPLES } from "@/lib/map-demos";
import { MAPS } from "@/lib/map-tree";
import { ROUTES } from "@/lib/routes";
import { SITE_DESCRIPTION } from "@/lib/site";
import { SOLUTIONS, solutionDashboards } from "@/lib/solutions";
import { ACCESSIBLE_PRESETS, PRESETS } from "@/lib/builder/presets";
import { HARMONIES } from "@/lib/builder/palette";
import { CHART_TYPES, EXPORT_FRAMEWORKS } from "@/lib/builder/theme";
import { EXAMPLES, FUNCTIONS } from "@/components/lens/library";
import { KINDS } from "@/components/lens/FigureKinds";
import { chartDescription } from "@/lib/markdown/charts";
import { count, heading, inline, itemLine, link, section, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";

/** The Markdown twins of the home page, the Charts and Stock galleries, the two tools and Solutions. */

const livePage = (title: string, path: string, site: MarkdownSite) => `- Live page: ${link(title, site.url(path))}`;

const GALLERY: Record<Category, { title: string; subtitle: string; description: string; path: string }> = {
  charts: { title: "Charts", subtitle: "High-performance, beautiful charts for your app.", description: SITE_DESCRIPTION, path: ROUTES.charts },
  stock: {
    title: "Stock",
    subtitle: "Price charts and the indicators traders read.",
    description: "Stock and trading charts with the indicators traders read, built with FusionCharts.",
    path: ROUTES.stock,
  },
};

/** The Charts or Stock gallery: every demo, section by section, as the page lists them. */
export function galleryTwin(category: Category, site: MarkdownSite): string {
  const page = GALLERY[category];
  const groups = groupsIn(category);
  const demos = groups.reduce((n, g) => n + g.items.length, 0);
  return twin(
    { title: page.title, description: page.description, path: page.path, type: "gallery" },
    site,
    [
      page.subtitle,
      "",
      livePage(page.title, page.path, site),
      `- ${count(demos, "demo")} in ${count(groups.length, "section")}. Each one links to a Markdown version with its data and code.`,
    ],
    groups.map((group) =>
      section(group.label, ...(group.note ? [group.note, ""] : []), ...group.items.map((chart) => itemLine(chart.title, chartDescription(chart), chartHref(chart), site))),
    ),
  );
}

/** The home page: what the site holds, section by section, each with its own twin. */
export function homeTwin(site: MarkdownSite): string {
  const sections: { title: string; path: string; text: string }[] = [
    { title: "Charts", path: ROUTES.charts, text: `${count(groupsIn("charts").flatMap((g) => g.items).length, "live chart demo")}, each with its data and code` },
    { title: "Stock", path: ROUTES.stock, text: `${count(groupsIn("stock").flatMap((g) => g.items).length, "stock and trading chart")}, with the indicators traders read` },
    { title: "Lens", path: ROUTES.lens, text: "An analysis toolbar and a chat for FusionCharts charts" },
    { title: "Dashboards", path: ROUTES.dashboards, text: `${count(DASHBOARDS.length, "live dashboard")} built with FusionCharts` },
    { title: "Maps", path: ROUTES.maps, text: `${count(MAP_EXAMPLES.length, "map example")}, and every FusionCharts map` },
    { title: "Map explorer", path: ROUTES.allMaps, text: `All ${count(MAPS.length, "map")}, from the world down to regions` },
    { title: "Theme Editor", path: ROUTES.themeEditor, text: "Style a chart and export a ready-to-use theme" },
    { title: "Solutions", path: ROUTES.solutions, text: `How teams in ${SOLUTIONS.length} industries use FusionCharts` },
  ];
  const first = CHARTS[0];
  return twin(
    { title: "FusionCharts", description: SITE_DESCRIPTION, path: ROUTES.home, type: "home" },
    site,
    [SITE_DESCRIPTION, "", livePage("Home", ROUTES.home, site)],
    [
      section("What this site holds", ...sections.map((s) => itemLine(s.title, s.text, s.path, site))),
      section(
        "Markdown versions",
        `Every demo and overview page has a Markdown version at its own address plus \`.md\`, such as ${twinLink(first.title, chartHref(first), site)}. This page's is \`/index.md\`.`,
        "",
        "A chart demo's Markdown holds its data as a table and its FusionCharts configuration as JSON. It ends with an AI prompt that rebuilds the chart.",
      ),
    ],
  );
}

/** The Theme Editor: what it edits and what it exports. The editor itself runs only in the browser. */
export function themeEditorTwin(site: MarkdownSite): string {
  const path = ROUTES.themeEditor;
  return twin(
    { title: "Theme Editor", description: "Style a FusionCharts chart and edit its data. Then export a ready-to-use theme.", path, type: "tool" },
    site,
    ["Customize the charts to match your design system.", "", livePage("Theme Editor", path, site)],
    [
      section(
        "What it does",
        "Pick a chart type and a preset, then restyle the chart while it redraws. Edit its data in the grid beside it. Every palette is checked for contrast and for colour-blind readers.",
        "",
        `The Code tab exports the theme with the chart, ready to paste. It has ${count(EXPORT_FRAMEWORKS.length, "tab")}, one of them an AI prompt.`,
        "",
        "The editor keeps its state in the address after the `#`, so a link shares the exact chart and theme.",
      ),
      section("Chart types", table(["Chart", "FusionCharts type"], CHART_TYPES.map((t) => [inline(t.label), `\`${t.alias}\``]))),
      section("Presets", ...PRESETS.map((p) => `- ${p.name}`)),
      section("Accessible presets", ...ACCESSIBLE_PRESETS.map((p) => `- **${p.name}.** ${p.note ?? ""}`.trim())),
      section("Palette harmonies", "A palette can be generated from one base colour, in one of these harmonies:", "", ...HARMONIES.map((h) => `- ${h.label}`)),
    ],
  );
}

/** Lens: what its answers are, and the example decisions it can be tried on. */
export function lensTwin(site: MarkdownSite): string {
  const path = ROUTES.lens;
  const word = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1);
  return twin(
    {
      title: "FusionLens",
      description:
        "FusionLens adds an analysis toolbar and a chat to FusionCharts charts. Every answer is worked out in the browser and shows its working.",
      path,
      type: "tool",
    },
    site,
    [
      "Lens puts an analysis toolbar and a chat on the charts and data your app already has. It works out every answer in the browser and shows its working.",
      "",
      livePage("FusionLens", path, site),
      "- Add-on for FusionCharts",
    ],
    [
      section(
        "What kind of figure each answer is",
        "Every answer carries one of three labels, in the chat and in the drawer. Exact figures are kept apart from model-based ones.",
        "",
        ...KINDS.flatMap((k) => [`- **${word(k.kind)}.** ${k.text}`, ...k.items.map((item) => `  - ${item}`)]),
      ),
      section(
        "Example decisions",
        `${count(EXAMPLES.length, "decision")} across ${count(FUNCTIONS.length, "business function")}. Each opens live on the page. A chart example is a FusionCharts chart with Lens attached, and a rows example hands its data to \`lens.explore\`.`,
        ...FUNCTIONS.flatMap((fn) => [
          "",
          heading(3, fn.name),
          "",
          table(
            ["Decision", "Who decides", "Industry", "Source"],
            EXAMPLES.filter((e) => e.fn === fn.id).map((e) => [e.title, e.role, e.industry, e.source === "chart" ? "Chart" : "Rows"].map(inline)),
          ),
        ]),
      ),
      section("Install", `The ${link("Install section", `${site.url(path)}#install`)} of the page shows the two ways to add Lens. Both use the FusionCharts your app already loads.`),
    ],
  );
}

/** Solutions: each industry, with its use cases and the dashboards that show them. */
export function solutionsTwin(site: MarkdownSite): string {
  const path = ROUTES.solutions;
  return twin(
    { title: "Solutions", description: "How teams in twelve industries use FusionCharts, with live dashboards to try.", path, type: "landing" },
    site,
    ["How teams in each industry put FusionCharts to work.", "", livePage("Solutions", path, site)],
    SOLUTIONS.map((s) => {
      const dashboards = solutionDashboards(s);
      return section(
        s.title,
        `${s.description}.`,
        "",
        ...s.useCases.map((u) => `- ${u}`),
        ...(dashboards.length ? ["", "Live dashboards:", "", ...dashboards.map((d) => itemLine(d.title, d.tagline, dashboardHref(d.slug), site))] : []),
      );
    }),
  );
}
