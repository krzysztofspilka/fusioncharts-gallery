/**
 * The address of every section, in one place. Pages, menus and the redirects from old addresses read from here.
 *
 * Demos sit under /demos and tools under /tools. Landing pages, such as /solutions, sit at the top level. Addresses here
 * leave out the base path the site may be served under; `withBase` in `lib/base-path` adds it where a link is drawn.
 */
export const ROUTES = {
  home: "/",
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
} as const;

/** True for a section's own page and every page under it. */
export function isWithin(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`);
}

/** A gallery tile's picture, drawn at build time by `pages/thumbs/[mode]/[slug].svg.ts`. */
export function thumbnailPath(mode: "light" | "dark", slug: string): string {
  return `/thumbs/${mode}/${slug}.svg`;
}
