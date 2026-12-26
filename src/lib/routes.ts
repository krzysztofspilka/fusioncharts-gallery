/**
 * The address of every section, in one place. Pages, menus and the redirects from old addresses read from here.
 *
 * Demos sit under /demos and tools under /tools. Landing pages, such as /solutions, and the documentation sit at the top level. Addresses here
 * leave out the base path the site may be served under; `withBase` in `lib/base-path` adds it where a link is drawn.
 */
export const ROUTES = {
  home: "/",
  /** The scroll story in real data, which was the home page until the website had one of its own. */
  story: "/story",
  pricing: "/pricing",
  trial: "/free-trial",
  products: "/products",
  fusionCharts: "/products/fusioncharts",
  fusionStock: "/products/fusionstock",
  fusionTime: "/products/fusiontime",
  fusionMaps: "/products/fusionmaps",
  fusionGrid: "/products/fusiongrid",
  fusionExport: "/products/fusionexport",
  lens: "/products/lens",
  ai: "/ai",
  aiMcp: "/ai/mcp",
  aiSkills: "/ai/skills",
  aiBuilder: "/ai/builder",
  enterprise: "/enterprise",
  security: "/enterprise/security",
  accessibility: "/enterprise/accessibility",
  support: "/enterprise/support",
  licensing: "/enterprise/licensing",
  releases: "/enterprise/releases",
  customers: "/customers",
  partners: "/partners",
  resellers: "/resellers",
  company: "/company",
  contact: "/contact",
  /** Temporary: the numbers page for people joining the project. `lib/report` says how to remove it. */
  report: "/report",
  charts: "/demos/charts",
  stock: "/demos/stock",
  maps: "/demos/maps",
  allMaps: "/demos/maps/browse",
  mapExamples: "/demos/maps/examples",
  dashboards: "/demos/dashboards",
  themeEditor: "/tools/theme-editor",
  solutions: "/solutions",
  comparisons: "/comparisons",
  dataSources: "/data-sources",
  integrations: "/integrations",
  docs: "/docs",
  docsApi: "/docs/api",
  /** Guides to charts and dashboards, and the white papers. */
  resources: "/resources",
  dataStories: "/data-stories",
} as const;

/** True for a section's own page and every page under it. */
export function isWithin(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`);
}

/** A gallery tile's picture, drawn at build time by `pages/thumbs/[mode]/[slug].svg.ts`. */
export function thumbnailPath(mode: "light" | "dark", slug: string): string {
  return `/thumbs/${mode}/${slug}.svg`;
}
