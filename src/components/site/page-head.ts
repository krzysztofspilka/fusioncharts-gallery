import { GROUP_PARAM } from "@/components/DetailNav";
import { dashboardCategoryHref } from "@/components/dashboards/DashboardGallery";
import { CATEGORY_HOME, categoryOf, getChart, groupOf } from "@/lib/catalog";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { FRAMEWORKS } from "@/lib/chart-export";
import { getDashboard } from "@/lib/dashboards";
import { absoluteUrl, isSitePage } from "@/lib/discovery/pages";
import { structuredData, type DemoSchema, type PageSchema, type SchemaCrumb } from "@/lib/discovery/structured-data";
import { getMapDemo, isMapChartDemo } from "@/lib/map-demos";
import { markdownPathFor } from "@/lib/markdown/paths";
import { ROUTES } from "@/lib/routes";
import { LOGO_URL, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS } from "@/lib/site";

/** What the layout puts in a page's `<head>` besides its title: the links and the structured data that describe it. */
export interface PageHead {
  /** The page's one address, absolute. Null for the 404 page, which has none. */
  canonical: string | null;
  /** The page's Markdown twin, absolute, where it has one. */
  markdown: string | null;
  /** Open Graph's kind: the home page, galleries and tools are a website; a single demo or dashboard is an article. */
  ogType: "website" | "article";
  /** JSON-LD for the page, or null where none fits. */
  jsonLd: object | null;
}

interface PageInput {
  /** The page's address without the base path, as `withoutBase` gives it. */
  path: string;
  /** The page's own title, without the site's name. */
  title?: string;
  description: string;
  site: URL;
  base: string;
  /** The share image, absolute. */
  image: string;
}

const COLLECTIONS = new Set<string>([ROUTES.charts, ROUTES.stock, ROUTES.maps, ROUTES.dashboards, ROUTES.solutions]);
const TOOLS = new Set<string>([ROUTES.themeEditor, ROUTES.lens]);

/** The Code tab's languages and the frameworks it has snippets for, read from its own list so the two never drift. */
const LANGUAGE_IDS = new Set(["typescript", "javascript", "html"]);
const LANGUAGES = FRAMEWORKS.filter((f) => LANGUAGE_IDS.has(f.id)).map((f) => f.label);
const CODE_FRAMEWORKS = FRAMEWORKS.filter((f) => !LANGUAGE_IDS.has(f.id) && f.id !== "prompt").map((f) => f.label);

const slugAfter = (path: string, root: string): string | null =>
  path.startsWith(`${root}/`) && !path.slice(root.length + 1).includes("/") ? path.slice(root.length + 1) : null;

/**
 * The trail a chart demo shows above its heading, as `Breadcrumbs` in `components/DetailNav` draws it: the category,
 * the group, then the demo. tests/discovery.spec.ts checks the JSON-LD against the trail on the page.
 */
function chartCrumbs(slug: string): { label: string; href: string }[] {
  const meta = getChart(slug);
  const group = groupOf(slug);
  if (!meta) return [];
  const home = CATEGORY_HOME[categoryOf(slug)];
  return [
    { label: home.label, href: home.href },
    ...(group ? [{ label: group.label, href: `${home.href}?${GROUP_PARAM}=${group.id}` }] : []),
  ];
}

/** A chart demo's code, and its dataset when the demo draws real data with sources. */
async function demoSchema(slug: string, title: string, markdownUrl: string | undefined): Promise<DemoSchema | null> {
  const meta = getChart(slug);
  if (!meta) return null;
  await loadAllBuilders();
  const demo = buildDemo(slug, "light");
  const sources = demo?.sources ?? [];
  // Real data carries its own title in the chart's caption; the data table's caption is the fallback.
  const caption = (demo?.config.dataSource.chart as { caption?: unknown } | undefined)?.caption;
  const name = typeof caption === "string" && caption.trim() ? caption.trim() : (demo?.table.caption ?? title);
  return {
    chartType: meta.type,
    languages: LANGUAGES,
    frameworks: CODE_FRAMEWORKS,
    markdownUrl,
    dataset:
      demo && sources.length > 0
        ? {
            name,
            description: [`${name}.`, demo.note, `The data behind the ${title} demo, with every value in the page's data table.`]
              .filter(Boolean)
              .join(" "),
            columns: demo.table.head,
            sources,
          }
        : undefined,
  };
}

/**
 * Works out a page's head from its address: canonical, Markdown twin, Open Graph kind and JSON-LD. The breadcrumbs it
 * describes are the ones each page shows, from the same catalogs and helpers.
 */
export async function pageHead({ path, title, description, site, base, image }: PageInput): Promise<PageHead> {
  if (!isSitePage(path)) return { canonical: null, markdown: null, ogType: "website", jsonLd: null };

  const url = (p: string) => absoluteUrl(p, site, base);
  const canonical = url(path);
  const twin = markdownPathFor(path);
  const markdown = twin ? url(twin) : null;
  const siteInfo = { name: SITE_NAME, description: SITE_DESCRIPTION, url: url(ROUTES.home) };
  const common = { site: siteInfo, url: canonical, name: title ?? SITE_NAME, description, image };
  const crumbs = (trail: { label: string; href: string }[], current: string): SchemaCrumb[] => [
    ...trail.map((c) => ({ name: c.label, url: url(c.href) })),
    { name: current, url: canonical },
  ];

  let schema: PageSchema | null = null;
  const chartSlug = slugAfter(path, ROUTES.charts) ?? slugAfter(path, ROUTES.stock);
  const exampleSlug = slugAfter(path, ROUTES.mapExamples);
  const dashboardSlug = slugAfter(path, ROUTES.dashboards);

  if (path === ROUTES.home) {
    schema = {
      kind: "home",
      ...common,
      publisher: {
        name: "FusionCharts",
        url: "https://www.fusioncharts.com",
        logo: LOGO_URL,
        sameAs: SOCIAL_LINKS.filter((link) => link.icon !== "rss").map((link) => link.href),
      },
    };
  } else if (COLLECTIONS.has(path)) {
    schema = { kind: "collection", ...common };
  } else if (TOOLS.has(path)) {
    schema = { kind: "tool", ...common };
  } else if (path === ROUTES.allMaps) {
    // As src/pages/demos/maps/browse.astro shows it.
    schema = { kind: "page", ...common, crumbs: crumbs([{ label: "Maps", href: ROUTES.maps }], "Map explorer") };
  } else if (chartSlug) {
    const meta = getChart(chartSlug);
    const demo = meta && (await demoSchema(chartSlug, meta.title, markdown ?? undefined));
    if (meta && demo) schema = { kind: "demo", ...common, crumbs: crumbs(chartCrumbs(chartSlug), meta.title), demo };
  } else if (exampleSlug) {
    const item = getMapDemo(exampleSlug);
    // As MapExamplePage in components/map-demos shows it: the Maps page, then its section of advanced examples.
    const trail = [
      { label: "Maps", href: ROUTES.maps },
      { label: "Advanced examples", href: `${ROUTES.maps}#mh-advanced` },
    ];
    if (item && isMapChartDemo(exampleSlug)) {
      const demo = await demoSchema(exampleSlug, item.title, markdown ?? undefined);
      if (demo) schema = { kind: "demo", ...common, crumbs: crumbs(trail, item.title), demo };
    } else if (item) {
      schema = { kind: "page", ...common, crumbs: crumbs(trail, item.title) };
    }
  } else if (dashboardSlug) {
    const item = getDashboard(dashboardSlug);
    if (item) {
      const trail = [
        { label: "Dashboards", href: ROUTES.dashboards },
        { label: item.category, href: dashboardCategoryHref(item.category) },
      ];
      schema = { kind: "page", ...common, crumbs: crumbs(trail, item.title) };
    }
  }

  // A single demo, map example or dashboard is an article; the map explorer, like the galleries, is a website.
  const single = path !== ROUTES.allMaps && (schema?.kind === "demo" || schema?.kind === "page");
  return { canonical, markdown, ogType: single ? "article" : "website", jsonLd: schema && structuredData(schema) };
}
