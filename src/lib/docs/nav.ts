import { DOCS_ROOT, docHref, OUTLINE, sectionHref, settingsHref, type OutlineSection } from "@/lib/docs/outline";
import { TYPE_GROUPS } from "@/lib/docs/type-names";

/**
 * How the docs are arranged: a product, its parts, and the groups of pages in each part. The row under the bar has the
 * products, and the sidebar has the parts of the one being read. The trail above a title and the previous and next links all follow it. `tests/unit/docs.test.ts` checks that every page of the outline
 * has exactly one place here.
 */
export interface NavPage {
  label: string;
  path: string;
}

export interface NavGroup {
  label: string;
  pages: NavPage[];
}

/** A heading in the sidebar with its groups, such as "Before you ship". */
interface DocPart {
  label: string;
  groups: NavGroup[];
}

export interface DocProduct {
  /** The section with the product's guides. */
  slug: string;
  label: string;
  parts: DocPart[];
}

const sectionOf = (slug: string): OutlineSection => {
  const section = OUTLINE.find((entry) => entry.slug === slug);
  if (!section) throw new Error(`The docs have no section "${slug}"`);
  return section;
};

/** A page by its place, such as "charts/radar". */
function pageOf(place: string): NavPage {
  const [slug, name] = place.split("/");
  const page = sectionOf(slug).pages.find((entry) => entry.slug === name);
  if (!page) throw new Error(`The docs have no page "${place}"`);
  return { label: page.label, path: docHref(slug, name) };
}

const group = (label: string, places: string): NavGroup => ({ label, pages: places.split(" ").map(pageOf) });

/** A whole section as one group, without the pages that sit somewhere else. */
const all = (slug: string, { but = "", label = sectionOf(slug).label }: { but?: string; label?: string } = {}): NavGroup => ({
  label,
  pages: sectionOf(slug).pages.filter((page) => !but.split(" ").includes(page.slug)).map((page) => pageOf(`${slug}/${page.slug}`)),
});

/** A product with one section of guides, some of which belong under its other parts. */
function product(slug: string, label: string, { api, changes }: { api: string; changes: string }): DocProduct {
  const own = (places: string) => places.split(" ").filter((place) => place.startsWith(`${slug}/`)).map((place) => place.split("/")[1]);
  return {
    slug,
    label,
    parts: [
      { label: "Guides", groups: [all(slug, { but: [...own(api), ...own(changes)].join(" "), label: "Guides" })] },
      { label: "API reference", groups: [group("API reference", api)] },
      { label: "Changelog", groups: [group("Changelog", changes)] },
    ],
  };
}

export const DOC_PRODUCTS: DocProduct[] = [
  {
    slug: "",
    label: "Charts",
    parts: [
      {
        label: "Start",
        groups: [
          all("getting-started", { but: "license browser-support" }),
          group("Frameworks", "frameworks/javascript frameworks/react frameworks/nextjs frameworks/angular frameworks/vue frameworks/nuxt frameworks/svelte frameworks/jquery frameworks/ember frameworks/angularjs"),
          group("Mobile", "frameworks/react-native frameworks/flutter frameworks/ionic"),
          group("Servers", "frameworks/php frameworks/java frameworks/aspnet frameworks/blazor frameworks/django frameworks/ruby-on-rails"),
          all("ai"),
        ],
      },
      {
        label: "Chart types",
        groups: [
          group("Columns, bars and lines", "charts/column-and-bar charts/line-and-area charts/spline-and-step charts/multi-series charts/stacked charts/overlapped charts/combination charts/scroll"),
          group("Parts of a whole", "charts/pie-and-doughnut charts/treemap charts/sunburst charts/marimekko charts/funnel-and-pyramid charts/waterfall charts/pareto"),
          group("Spread and relationships", "charts/scatter-and-bubble charts/heat-map charts/box-and-whisker charts/error-bars charts/radar charts/sankey charts/chord"),
          group("Gauges", "gauges/angular gauges/linear gauges/bullet gauges/radial-bar gauges/led gauges/thermometer gauges/cylinder gauges/bulb"),
          group("Time and finance", "charts/gantt charts/candlestick charts/kagi charts/sparklines"),
          group("Interactive", "charts/zoom-line charts/zoom-scatter charts/select-scatter charts/draggable charts/real-time"),
          group("Special axes", "charts/logarithmic charts/inverse-axis charts/multi-axis"),
        ],
      },
      {
        label: "Build your charts",
        groups: [
          all("data", { but: "special-characters", label: "Data" }),
          group("Parts of a chart", "customization/titles customization/axes customization/grid-lines customization/trend-lines customization/labels customization/values customization/legend customization/tooltips customization/crosshair customization/annotations customization/toolbar customization/logo customization/messages"),
          group("Design and style", "themes/overview themes/create-your-own customization/colors customization/columns-lines-and-markers customization/fonts customization/background-and-borders customization/spacing customization/size customization/animation"),
          group("Languages and numbers", "customization/numbers customization/localization customization/right-to-left data/special-characters"),
          all("interactivity"),
          all("export"),
        ],
      },
      {
        label: "Integrations",
        groups: [
          group("Web frameworks and tools", "integrations/astro integrations/sveltekit integrations/solidjs integrations/vite integrations/react-router integrations/tanstack-start integrations/expo"),
          group("Servers and databases", "integrations/nestjs integrations/hono integrations/trpc integrations/prisma integrations/drizzle integrations/typeorm integrations/sqlalchemy integrations/duckdb"),
          group("Data, state and forms", "integrations/axios integrations/tanstack integrations/zustand integrations/redux-toolkit integrations/react-hook-form integrations/nuqs"),
          group("Design and layout", "integrations/tailwind integrations/shadcn-ui integrations/mui integrations/motion integrations/next-themes integrations/dnd-kit integrations/resizable-panels"),
          group("AI, tests and languages", "integrations/ai-sdk integrations/storybook integrations/playwright integrations/i18next"),
        ],
      },
      {
        label: "Before you ship",
        groups: [
          all("accessibility"),
          all("security"),
          group("Performance", "advanced/performance advanced/bundle-size advanced/server-rendering"),
          group("Tools and tests", "advanced/modules advanced/typescript advanced/testing"),
          group("Browsers and licenses", "getting-started/browser-support getting-started/license advanced/third-party-licenses"),
        ],
      },
      {
        label: "API reference",
        groups: [
          group("JavaScript API", "api/methods api/events api/properties api/components"),
          { label: "Chart settings", pages: [pageOf("api/settings")] },
          ...TYPE_GROUPS.map(({ label, types }) => ({ label, pages: Object.entries(types).map(([type, name]) => ({ label: name, path: settingsHref(type) })) })),
        ],
      },
      { label: "Changelog", groups: [group("Versions", "changelog/version-4 changelog/version-3 changelog/upgrade")] },
      { label: "Help", groups: [all("help")] },
    ],
  },
  product("fusionmaps", "Maps", { api: "api/map-settings fusionmaps/regions", changes: "changelog/fusionmaps" }),
  product("fusionstock", "Stock", { api: "api/fusionstock-settings api/fusionstock-methods api/fusionstock-events", changes: "fusionstock/release-notes" }),
  product("fusiongrid", "Grid", { api: "fusiongrid/options fusiongrid/events-and-methods", changes: "fusiongrid/release-notes" }),
  product("fusionexport", "Export", { api: "fusionexport/options fusionexport/command-line", changes: "fusionexport/release-notes" }),
  { slug: "dashboards", label: "Dashboards", parts: [{ label: "Guides", groups: [{ label: "Guides", pages: [...all("dashboards").pages, pageOf("advanced/many-charts")] }] }] },
];

/** The guides of the .NET library. They have no place in the row: the ASP.NET page leads to them. */
export const DOTNET_DOCS: DocProduct = product("dotnet", "FusionCharts.NET", { api: "dotnet/classes", changes: "dotnet/release-notes" });

/** Where a product's docs start. */
export const productHome = ({ slug }: DocProduct): string => (slug ? sectionHref(slug) : DOCS_ROOT);

interface DocPlace {
  product: DocProduct;
  /** The group a page is in. A landing page is in none. */
  group?: NavGroup;
}

const PLACES = new Map<string, DocPlace>();
for (const entry of [...DOC_PRODUCTS, DOTNET_DOCS]) {
  for (const { groups } of entry.parts) for (const within of groups) for (const page of within.pages) PLACES.set(page.path, { product: entry, group: within });
}

/** Where an address of the docs sits. A landing page takes the place of its section's first page. */
export function docPlace(path: string): DocPlace {
  const exact = PLACES.get(path);
  if (exact) return exact;
  const first = path === DOCS_ROOT ? undefined : [...PLACES].find(([page]) => page.startsWith(`${path}/`))?.[1];
  return { product: first?.product ?? DOC_PRODUCTS[0] };
}

/** The links above a page's title: the docs, the page that leads to the .NET guides, the section, and for one chart type's settings the list of them all. */
export function docTrail(path: string): { label: string; href: string }[] {
  const [slug] = path.slice(DOCS_ROOT.length + 1).split("/");
  const trail = [{ label: "Docs", href: DOCS_ROOT }];
  if (slug === DOTNET_DOCS.slug) trail.push({ label: "ASP.NET", href: docHref("frameworks", "aspnet") });
  if (path !== DOCS_ROOT && path !== sectionHref(slug)) trail.push({ label: sectionOf(slug).label, href: sectionHref(slug) });
  if (path.startsWith(`${docHref("api", "settings")}/`)) trail.push({ label: "Chart settings", href: docHref("api", "settings") });
  return trail;
}

/** What a section's landing page lists: its groups, or for a product and for the parts all products share, a group for each. */
export function landingGroups(section: string): NavGroup[] {
  const own = [...DOC_PRODUCTS, DOTNET_DOCS].find(({ slug }) => slug === section);
  if (own) return own.parts.map(({ label, groups }) => ({ label, pages: groups.flatMap((entry) => entry.pages) }));
  const shared = { api: "API reference", changelog: "Changelog" }[section];
  if (shared) {
    return DOC_PRODUCTS.map(({ label, parts }) => ({
      label,
      pages: parts.filter((entry) => entry.label === shared).flatMap((entry) => entry.groups.flatMap(({ pages }) => pages)).filter(({ path }) => !path.startsWith(`${docHref("api", "settings")}/`)),
    })).filter(({ pages }) => pages.length > 0);
  }
  const inSection = ({ path }: NavPage) => path.startsWith(`${sectionHref(section)}/`);
  const [charts, ...others] = DOC_PRODUCTS;
  return [
    ...charts.parts.flatMap(({ groups }) => groups).filter(({ pages }) => pages.some(inSection)),
    // A page of this section that another product's list holds, under that product's name.
    ...others.map(({ label, parts }) => ({ label, pages: parts.flatMap(({ groups }) => groups.flatMap(({ pages }) => pages)).filter(inSection) })).filter(({ pages }) => pages.length > 0),
  ];
}

/** The pages before and after one, in the order of the sidebar. */
export function docNeighbours(path: string): { prev?: NavPage; next?: NavPage } {
  const pages = PLACES.get(path)?.product.parts.flatMap(({ groups }) => groups.flatMap((entry) => entry.pages)) ?? [];
  const at = pages.findIndex((page) => page.path === path);
  return at < 0 ? {} : { prev: pages[at - 1], next: pages[at + 1] };
}
