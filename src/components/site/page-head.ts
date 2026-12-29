import { categoryOf, getChart, groupOf } from "@/lib/catalog";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { FRAMEWORKS } from "@/lib/frameworks";
import { dashboardCategoryHref, getDashboard } from "@/lib/dashboards";
import { demoDescription } from "@/lib/discovery/descriptions";
import { absoluteUrl, isSitePage } from "@/lib/discovery/pages";
import { structuredData, type DemoSchema, type PageSchema, type SchemaCrumb } from "@/lib/discovery/structured-data";
import { getMapDemo, isMapChartDemo } from "@/lib/map-demos";
import { markdownPathFor } from "@/lib/markdown/paths";
import { isWithin, ROUTES } from "@/lib/routes";
import { demoHome } from "@/lib/sections";
import { FUSIONCHARTS, getLibrary } from "@/lib/comparisons";
import { comparisonTitle } from "@/lib/comparisons/pages";
import { DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { DATA_STORIES_TITLE, getDataStory } from "@/lib/data-stories";
import { LOGO_URL, pageTitle, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS } from "@/lib/site";
import { SOLUTIONS } from "@/lib/solutions";
import { docTrail } from "@/lib/docs/nav";
import { getDocPage } from "@/lib/docs/pages";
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

/** The titles of the overviews, the tools and the website's pages, without the brand. */
const TITLES: Record<string, string> = {
  ...Object.fromEntries(WEBSITE_PAGES.map(({ path, title }) => [path, title])),
  [ROUTES.showcase]: "Showcase: the human story in live charts",
  [ROUTES.charts]: "Interactive JavaScript chart demos with code",
  [ROUTES.stock]: "Stock and trading chart demos in JavaScript",
  [ROUTES.maps]: "JavaScript map demos: 2,000+ interactive maps",
  [ROUTES.allMaps]: "Map explorer: browse 2,000+ JavaScript maps",
  [ROUTES.dashboards]: "Live JavaScript dashboard demos with charts",
  [ROUTES.themeEditor]: "Theme Editor: style and export a chart theme",
  [ROUTES.solutions]: `Solutions: dashboards for ${numberWord(SOLUTIONS.length)} industries`,
  [DOCS_ROOT]: "Documentation: guides, live examples and API",
  [DYNAMIC_PATH]: "Dynamic Comparison: compare chart libraries",
  [ROUTES.dataStories]: "Data stories: real numbers in live charts",
  [ROUTES.comparisons]: "Comparisons with popular chart libraries",
};

const COLLECTIONS = new Set<string>([DOCS_ROOT, ROUTES.home, ROUTES.products, ROUTES.enterprise, ROUTES.resources, ROUTES.customers, ROUTES.charts, ROUTES.stock, ROUTES.maps, ROUTES.dashboards, ROUTES.solutions, ROUTES.dataStories, ROUTES.comparisons]);
const TOOLS = new Set<string>([ROUTES.themeEditor, DYNAMIC_PATH]);

/** The section of the docs a page is in, or whose landing page it is. */
const docsSectionOf = (path: string) => OUTLINE.find(({ slug }) => isWithin(path, sectionHref(slug)));

/** What the title of a page drawn from the reference says after its name. The longest that fits wins. */
const REFERENCE = [": JavaScript charts API reference", ": JavaScript charts API", ": JavaScript API", ": API reference", " reference", ""];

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
  const home = demoHome(categoryOf(slug));
  return [
    home,
    ...(group ? [{ label: group.label, href: `${home.href}#${group.id}` }] : []),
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
      description: demoDescription(chartSlug, real),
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
      title: fitTitle(`${library.name} vs FusionCharts`, [", fact by fact", ", compared", ""]),
      description: fitDescription(description, []),
      image: SHARE_IMAGES.home,
    };
  }
  const section = docsSectionOf(path);
  if (section && title) {
    const search = path === sectionHref(section.slug) ? section.search : getDocPage(path)?.search;
    if (search) return { title: fitTitle(search, []), description, image: SHARE_IMAGES.home };
    return {
      // Two chart types have names too long for a search result, so theirs leaves out what other names need.
      title: fitTitle(title.length > 55 ? title.replace(", two axes chart", "") : title, REFERENCE),
      description: fitDescription(description, ["Search the list, and copy what you need.", "From the FusionCharts API reference."]),
      image: SHARE_IMAGES.home,
    };
  }
  const story = getDataStory(slugAfter(path, ROUTES.dataStories) ?? undefined);
  if (story) {
    return {
      title: fitTitle(story.title, [": a data story in live charts", ": a data story", ", in charts", ""]),
      description,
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
  const fixed = TITLES[path];
  const item = fixed ? null : await itemSeo(path, title, description);
  const picture = item?.image ?? sectionImage(path);
  const image = { ...picture, url: url(picture.path) };
  const seo = {
    title: fixed ? fitTitle(fixed, []) : (item?.title ?? pageTitle(title)),
    description: item?.description ?? description,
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
  const docsSection = docsSectionOf(path);
  const story = getDataStory(slugAfter(path, ROUTES.dataStories) ?? undefined);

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
    schema = { kind: "page", ...common, crumbs: crumbs([demoHome("maps")], "Map explorer") };
  } else if (path === ROUTES.showcase) {
    schema = { kind: "page", ...common, crumbs: [] };
  } else if (isWebsite(path)) {
    const parent = [ROUTES.products, ROUTES.enterprise, ROUTES.customers, ROUTES.resources].find((root) => path.startsWith(`${root}/`));
    schema = { kind: "page", ...common, crumbs: crumbs(parent ? [{ label: websiteName(parent), href: parent }] : [], websiteName(path)) };
  } else if (chartSlug) {
    const meta = getChart(chartSlug);
    const demo = meta && (await demoSchema(chartSlug, meta.title, markdown ?? undefined));
    if (meta && demo) schema = { kind: "demo", ...common, crumbs: crumbs(chartCrumbs(chartSlug), meta.title), demo };
  } else if (exampleSlug) {
    const item = getMapDemo(exampleSlug);
    // As MapExamplePage in components/map-demos shows it: the Maps page, then its section of advanced examples.
    const trail = [
      demoHome("maps"),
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
        demoHome("dashboards"),
        { label: item.category, href: dashboardCategoryHref(item.category) },
      ];
      schema = { kind: "page", ...common, crumbs: crumbs(trail, item.title) };
    }
  } else if (comparisonSlug) {
    const library = getLibrary(comparisonSlug);
    if (library) schema = { kind: "page", ...common, crumbs: crumbs([{ label: "Comparisons", href: ROUTES.comparisons }], comparisonTitle(library)) };
  } else if (docsSection) {
    schema = { kind: "page", ...common, crumbs: crumbs(docTrail(path), title ?? docsSection.label) };
  } else if (story) {
    schema = { kind: "page", ...common, crumbs: crumbs([{ label: DATA_STORIES_TITLE, href: ROUTES.dataStories }], story.title) };
  }

  // A single demo, map example or dashboard is an article. The map explorer, the galleries and the website's pages are not.
  const single = path !== ROUTES.allMaps && !isWebsite(path) && (schema?.kind === "demo" || schema?.kind === "page");
  return { ...seo, canonical, markdown, ogType: single ? "article" : "website", jsonLd: schema && structuredData(schema) };
}
