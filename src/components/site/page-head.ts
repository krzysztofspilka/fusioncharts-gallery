import { GROUP_PARAM } from "@/components/DetailNav";
import { dashboardCategoryHref } from "@/components/dashboards/DashboardGallery";
import { CATEGORY_HOME, categoryOf, getChart, groupOf } from "@/lib/catalog";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { FRAMEWORKS } from "@/lib/frameworks";
import { getDashboard } from "@/lib/dashboards";
import { absoluteUrl, isSitePage } from "@/lib/discovery/pages";
import { structuredData, type DemoSchema, type PageSchema, type SchemaCrumb } from "@/lib/discovery/structured-data";
import { getMapDemo, isMapChartDemo } from "@/lib/map-demos";
import { markdownPathFor } from "@/lib/markdown/paths";
import { isWithin, ROUTES } from "@/lib/routes";
import { FUSIONCHARTS, getLibrary } from "@/lib/comparisons";
import { comparisonTitle } from "@/lib/comparisons/pages";
import { DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { DATA_SOURCES_TITLE } from "@/lib/data-sources";
import { dataSourcePageSeo, getDataSourcePage } from "@/lib/data-sources/pages";
import { DATA_STORIES_TITLE, getDataStory } from "@/lib/data-stories";
import { getIntegration, integrationDescription, INTEGRATIONS_TITLE } from "@/lib/integrations";
import { integrationAbout } from "@/lib/integrations/about";
import { LOGO_URL, pageTitle, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS } from "@/lib/site";
import { SOLUTIONS } from "@/lib/solutions";
import { docTrail } from "@/lib/docs/nav";
import { DOCS_ROOT, OUTLINE, sectionHref } from "@/lib/docs/outline";
import { isWebsite, WEBSITE_PAGES } from "@/lib/website/pages";
import { demoShareImage, SHARE_IMAGES, type ShareImage } from "@/lib/discovery/share-images";
import { endsWithChart, fitDescription, fitTitle, numberWord } from "@/components/site/seo";

/** What the layout puts in a page's `<head>`: its words for search results, its links and its structured data. */
export interface PageHead {
  /** The browser tab's title, also the title of link previews: 50 to 60 characters where the page's name allows. */
  title: string;
  /** The search result's snippet, also the description of link previews: 120 to 160 characters. */
  description: string;
  /** The page's one address, absolute. Null for the 404 page, which has none. */
  canonical: string | null;
  /** The page's Markdown twin, absolute, where it has one. */
  markdown: string | null;
  /** Open Graph's kind: the home page, galleries and tools are a website; a single demo or dashboard is an article. */
  ogType: "website" | "article";
  /** The picture link previews show, with its address made absolute. */
  image: ShareImage & { url: string };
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
}

/** The Code tab's frameworks, as a word: "six". */
const FRAMEWORK_COUNT = numberWord(FRAMEWORKS.filter((f) => f.id !== "prompt").length);
const CODE_LINE = `Copy its code in ${FRAMEWORK_COUNT} frameworks, or as a prompt for an AI assistant.`;

/**
 * Titles and descriptions for the pages that have one each. The galleries' own lines are short taglines, so search
 * results get a fuller title here, and a second sentence after the page's own line.
 */
const FIXED: Record<string, { title: string; extras: string[] }> = {
  [ROUTES.story]: {
    title: fitTitle("The human story, told in live charts", []),
    extras: ["Every chart in it is a live FusionCharts demo, with code for your own app.", "Every chart in it is a live FusionCharts demo."],
  },
  ...Object.fromEntries(WEBSITE_PAGES.map((page) => [page.path, { title: fitTitle(page.title, []), extras: [...page.extras] }])),
  [ROUTES.charts]: {
    title: fitTitle("Interactive JavaScript chart demos with code", []),
    extras: ["Every chart type, drawn live with real data where it exists.", `Open any demo for its data table and its code in ${FRAMEWORK_COUNT} frameworks.`],
  },
  [ROUTES.stock]: {
    title: fitTitle("Stock and trading chart demos in JavaScript", []),
    extras: ["Each one draws live in your browser, with its data and code.", "Each demo comes with its data and code."],
  },
  [ROUTES.maps]: {
    title: fitTitle("JavaScript map demos: 2,000+ interactive maps", []),
    extras: ["Browse every map from the world down to regions, each with the code to draw it.", "Every example runs live in your browser."],
  },
  [ROUTES.allMaps]: {
    title: fitTitle("Map explorer: browse 2,000+ JavaScript maps", []),
    extras: ["Each map shows its name in FusionCharts and the code to draw it.", "Search any country or region by name."],
  },
  [ROUTES.dashboards]: {
    title: fitTitle("Live JavaScript dashboard demos with charts", []),
    extras: ["Pick a field, such as finance or transport, and open a full screen of charts.", "Each one shows the charts it is made of."],
  },
  [ROUTES.themeEditor]: {
    title: fitTitle("Theme Editor: style and export a chart theme", []),
    extras: ["It runs in your browser, with nothing to install.", "The theme works with every FusionCharts chart."],
  },
  [ROUTES.solutions]: {
    title: fitTitle(`Solutions: dashboards for ${numberWord(SOLUTIONS.length)} industries`, []),
    extras: ["Each industry links to the dashboards that show its work best.", "Every dashboard runs live in your browser."],
  },
  [ROUTES.dataStories]: { title: fitTitle("Data stories: real numbers in live charts", []), extras: ["Open any one to see its numbers."] },
  [ROUTES.comparisons]: { title: fitTitle("Comparisons with popular chart libraries", []), extras: [] },
  [ROUTES.dataSources]: {
    title: fitTitle("Data sources: get your data into a chart", []),
    extras: ["Each one opens a live page to try, with its code in every framework.", "Find a source by name in the list."],
  },
  [ROUTES.integrations]: {
    title: fitTitle("Integrations: charts in the tools you use", []),
    extras: ["Each integration has a live demo, with its code.", "Pick your tool in the list."],
  },
  [DOCS_ROOT]: { title: fitTitle("Documentation: guides, live examples and API", []), extras: ["Every example is live, and its code follows your framework."] },
  [DYNAMIC_PATH]: {
    title: fitTitle("Dynamic Comparison", [": chart libraries head to head", ": compare chart libraries", ""]),
    extras: ["The table grows to the right as you add libraries.", "Share a comparison by its address."],
  },
};

const COLLECTIONS = new Set<string>([DOCS_ROOT, ROUTES.home, ROUTES.products, ROUTES.ai, ROUTES.enterprise, ROUTES.resources, ROUTES.customers, ROUTES.charts, ROUTES.stock, ROUTES.maps, ROUTES.dashboards, ROUTES.solutions, ROUTES.dataStories, ROUTES.comparisons, ROUTES.dataSources, ROUTES.integrations]);
const TOOLS = new Set<string>([ROUTES.themeEditor, DYNAMIC_PATH]);

/** The section of the docs a page is in, or whose landing page it is. */
const docsSectionOf = (path: string) => OUTLINE.find(({ slug }) => isWithin(path, sectionHref(slug)));

/**
 * What a docs page's title says after its name in search results. Many names are one word, such as Tooltips, and three
 * products have a page called License key, so the words around it carry the subject. The longest that fits wins.
 */
function docsQualifiers({ slug, label }: (typeof OUTLINE)[number], title: string): string[] {
  const product = /^(?:FusionTime|FusionMaps|FusionGrid|FusionExport|FusionCharts\.NET)$/.test(label) && !title.includes(label) ? ` in ${label}` : "";
  if (product) return [" guide with live examples", " guide with examples", " guide with code", " guide", ""].map((words) => product + words.replace(/^ guide/, ": guide"));
  if (slug === "api") return [": JavaScript charts API reference", ": JavaScript charts API", ": JavaScript API", ": API reference", " reference", ""];
  if (slug === "changelog") return [": release notes and changes", ": release notes", ""];
  const kind = { charts: "JavaScript chart", gauges: "JavaScript gauge" }[slug] ?? "JavaScript charts";
  return [`: ${kind} guide with live examples`, `: ${kind} guide with examples`, `: ${kind} guide with code`, `: ${kind} guide`, `: ${kind}`, ": chart guide", " guide", ""];
}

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

/** A demo's or dashboard's title and description for search results, built from its catalog entry. */
async function itemSeo(path: string, title: string | undefined, description: string): Promise<{ title: string; description: string; image: ShareImage } | null> {
  const chartSlug = slugAfter(path, ROUTES.charts) ?? slugAfter(path, ROUTES.stock);
  if (chartSlug) {
    const meta = getChart(chartSlug);
    if (!meta) return null;
    const stock = categoryOf(chartSlug) === "stock";
    const name = title ?? meta.title;
    const kind = stock ? "stock" : "chart";
    const qualifiers = endsWithChart(name)
      ? [": interactive JavaScript demo with code", ": JavaScript demo with code", ": JavaScript demo", " demo", ""]
      : [
          `: interactive JavaScript ${stock ? "stock chart" : "chart"} demo`,
          `: JavaScript ${stock ? "stock chart" : "chart"} demo with code`,
          `: JavaScript ${stock ? "stock chart" : "chart"} demo`,
          `: JavaScript ${kind} demo`,
          `: ${stock ? "stock chart" : "chart"} demo`,
          `: ${kind} demo`,
          " demo",
          "",
        ];
    await loadAllBuilders();
    const real = (buildDemo(chartSlug, "light")?.sources?.length ?? 0) > 0;
    return {
      title: fitTitle(name, qualifiers),
      description: fitDescription(description, [
        real ? "A live FusionCharts demo drawn from real, sourced data." : "A live, interactive FusionCharts demo.",
        CODE_LINE,
        "Its numbers sit in a table under the chart.",
      ]),
      image: demoShareImage(chartSlug, meta.title),
    };
  }
  const exampleSlug = slugAfter(path, ROUTES.mapExamples);
  if (exampleSlug) {
    const item = getMapDemo(exampleSlug);
    if (!item) return null;
    // A title that already ends in "Map" isn't followed by "map example".
    const qualifiers = /\bmap$/i.test(item.title)
      ? [": interactive JavaScript example", ": live JavaScript example", ": JavaScript example", " example", ""]
      : [": interactive JavaScript map example", ": JavaScript map example", ": map example", " map example", ""];
    return {
      title: fitTitle(item.title, qualifiers),
      description: fitDescription(item.summary, [
        item.sources?.length ? "Built with FusionCharts maps on real data." : "Built with FusionCharts maps.",
        "Open the code to build your own.",
        "It runs live in your browser, with nothing to install.",
      ]),
      image: SHARE_IMAGES.maps,
    };
  }
  const dashboardSlug = slugAfter(path, ROUTES.dashboards);
  if (dashboardSlug) {
    const item = getDashboard(dashboardSlug);
    if (!item) return null;
    return {
      title: fitTitle(item.title, [": live JavaScript dashboard demo", ": JavaScript dashboard demo", ": dashboard demo", " dashboard", ""]),
      description: fitDescription(item.summary, ["A live FusionCharts dashboard, running in your browser.", "Built with FusionCharts."]),
      image: SHARE_IMAGES.dashboards,
    };
  }
  const comparisonSlug = slugAfter(path, ROUTES.comparisons);
  if (comparisonSlug) {
    const library = getLibrary(comparisonSlug);
    if (!library || comparisonSlug === FUSIONCHARTS?.slug) return null;
    return {
      title: fitTitle(`Comparison with ${library.name}`, [": features and price", ": features", ""]),
      description: fitDescription(description, []),
      image: SHARE_IMAGES.home,
    };
  }
  const dataSourceSlug = slugAfter(path, ROUTES.dataSources);
  if (dataSourceSlug) {
    const page = getDataSourcePage(dataSourceSlug);
    return page ? { ...dataSourcePageSeo(page), image: SHARE_IMAGES.home } : null;
  }
  const section = docsSectionOf(path);
  if (section && title) {
    const reference = section.slug === "api";
    return {
      // Two chart types have names too long for a search result, so theirs leaves out what other names need.
      title: fitTitle(title.length > 55 ? title.replace(", two axes chart", "") : title, docsQualifiers(section, title)),
      description: fitDescription(description, reference ? ["Search the list, and copy what you need.", "From the FusionCharts API reference."] : ["With live examples you can edit, and code for your framework.", "With live examples you can edit.", "From the FusionCharts docs."]),
      image: SHARE_IMAGES.home,
    };
  }
  const story = getDataStory(slugAfter(path, ROUTES.dataStories) ?? undefined);
  if (story) {
    return {
      title: fitTitle(story.title, [": a data story in live charts", ": a data story", ", in charts", ""]),
      description: fitDescription(`${story.line}.`, ["Told with live FusionCharts charts, with the numbers in a table under each one.", "See the live charts and the numbers behind them.", "See it in live charts."]),
      image: SHARE_IMAGES.home,
    };
  }
  const integration = getIntegration(slugAfter(path, ROUTES.integrations) ?? undefined);
  if (integration) {
    return {
      title: fitTitle(`Charts with ${integration.name}`, [": live demo and code", ": code", ""]),
      description: fitDescription(integrationDescription(integration), [integrationAbout(integration.slug).pair.split(/(?<=\.)\s/)[0], "Copy it into your own app."]),
      image: SHARE_IMAGES.home,
    };
  }
  return null;
}

const websiteName = (path: string): string => WEBSITE_PAGES.find((page) => page.path === path)!.name;

/** The section picture for a page without its own. */
function sectionImage(path: string): ShareImage {
  if (isWebsite(path)) return SHARE_IMAGES.website;
  if (path.startsWith(ROUTES.stock)) return SHARE_IMAGES.stock;
  if (path.startsWith(ROUTES.charts)) return SHARE_IMAGES.charts;
  if (path.startsWith(ROUTES.maps)) return SHARE_IMAGES.maps;
  if (path.startsWith(ROUTES.dashboards) || path === ROUTES.solutions) return SHARE_IMAGES.dashboards;
  return SHARE_IMAGES.home;
}

/**
 * Works out a page's head from its address: its title and description for search results, canonical, Markdown twin,
 * Open Graph kind, share picture and JSON-LD. The breadcrumbs it describes are the ones each page shows, from the
 * same catalogs and helpers.
 */
export async function pageHead({ path, title, description, site, base }: PageInput): Promise<PageHead> {
  const url = (p: string) => absoluteUrl(p, site, base);
  const fixed = FIXED[path];
  const item = fixed ? null : await itemSeo(path, title, description);
  const picture = item?.image ?? sectionImage(path);
  const image = { ...picture, url: url(picture.path) };
  const seo = {
    title: fixed?.title ?? item?.title ?? pageTitle(title),
    description: item?.description ?? fitDescription(description, fixed?.extras ?? []),
    image,
  };
  if (!isSitePage(path)) return { ...seo, canonical: null, markdown: null, ogType: "website", jsonLd: null };

  const canonical = url(path);
  const twin = markdownPathFor(path);
  const markdown = twin ? url(twin) : null;
  const siteInfo = { name: SITE_NAME, description: SITE_DESCRIPTION, url: url(ROUTES.home) };
  const common = { site: siteInfo, url: canonical, name: title ?? SITE_NAME, description: seo.description, image: image.url };
  const crumbs = (trail: { label: string; href: string }[], current: string): SchemaCrumb[] => [
    ...trail.map((c) => ({ name: c.label, url: url(c.href) })),
    { name: current, url: canonical },
  ];

  let schema: PageSchema | null = null;
  const chartSlug = slugAfter(path, ROUTES.charts) ?? slugAfter(path, ROUTES.stock);
  const exampleSlug = slugAfter(path, ROUTES.mapExamples);
  const dashboardSlug = slugAfter(path, ROUTES.dashboards);
  const comparisonSlug = slugAfter(path, ROUTES.comparisons);
  const dataSourceSlug = slugAfter(path, ROUTES.dataSources);
  const docsSection = docsSectionOf(path);
  const story = getDataStory(slugAfter(path, ROUTES.dataStories) ?? undefined);
  const integration = getIntegration(slugAfter(path, ROUTES.integrations) ?? undefined);

  if (path === ROUTES.home) {
    schema = {
      kind: "home",
      ...common,
      publisher: {
        name: "FusionCharts",
        url: "https://www.fusioncharts.com",
        logo: url(LOGO_URL),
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
  } else if (path === ROUTES.story) {
    schema = { kind: "page", ...common, crumbs: [] };
  } else if (isWebsite(path)) {
    const parent = [ROUTES.products, ROUTES.ai, ROUTES.enterprise, ROUTES.customers, ROUTES.resources].find((root) => path.startsWith(`${root}/`));
    schema = { kind: "page", ...common, crumbs: crumbs(parent ? [{ label: websiteName(parent), href: parent }] : [], websiteName(path)) };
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
  } else if (comparisonSlug) {
    const library = getLibrary(comparisonSlug);
    if (library) schema = { kind: "page", ...common, crumbs: crumbs([{ label: "Comparisons", href: ROUTES.comparisons }], comparisonTitle(library)) };
  } else if (dataSourceSlug) {
    // As src/pages/data-sources/[slug].astro shows it: the overview, then the data source.
    const page = getDataSourcePage(dataSourceSlug);
    if (page) schema = { kind: "page", ...common, crumbs: crumbs([{ label: DATA_SOURCES_TITLE, href: ROUTES.dataSources }], page.item.name) };
  } else if (docsSection) {
    schema = { kind: "page", ...common, crumbs: crumbs(docTrail(path), title ?? docsSection.label) };
  } else if (story) {
    schema = { kind: "page", ...common, crumbs: crumbs([{ label: DATA_STORIES_TITLE, href: ROUTES.dataStories }], story.title) };
  } else if (integration) {
    schema = { kind: "page", ...common, crumbs: crumbs([{ label: INTEGRATIONS_TITLE, href: ROUTES.integrations }], integration.name) };
  }

  // A single demo, map example or dashboard is an article. The map explorer, the galleries and the website's pages are not.
  const single = path !== ROUTES.allMaps && !isWebsite(path) && (schema?.kind === "demo" || schema?.kind === "page");
  return { ...seo, canonical, markdown, ogType: single ? "article" : "website", jsonLd: schema && structuredData(schema) };
}
