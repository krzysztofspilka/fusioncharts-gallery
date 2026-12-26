import { CATEGORY_HOME, type Category } from "@/lib/catalog";
import type { ProductPicture } from "@/lib/menu";
import { isWithin, ROUTES } from "@/lib/routes";

/** The site sections with a sidebar: the two chart categories, Maps, Dashboards, Comparisons, Data sources, Integrations and Docs. */
export type Section = Category | "maps" | "dashboards" | "comparisons" | "data-sources" | "integrations" | "docs";

export const SECTION_HOME: Record<Section, { label: string; href: string }> = {
  ...CATEGORY_HOME,
  maps: { label: "Maps", href: ROUTES.maps },
  dashboards: { label: "Dashboards", href: ROUTES.dashboards },
  comparisons: { label: "Comparisons", href: ROUTES.comparisons },
  "data-sources": { label: "Data sources", href: ROUTES.dataSources },
  integrations: { label: "Integrations", href: ROUTES.integrations },
  docs: { label: "Docs", href: ROUTES.docs },
};

/** The sections whose demos share one sidebar, with a fold for each under its product's name. */
export const DEMOS: readonly { section: Section; label: string; icon: ProductPicture }[] = [
  { section: "charts", label: "FusionCharts", icon: "columns" },
  { section: "stock", label: "FusionStock", icon: "candles" },
  { section: "maps", label: "FusionMaps", icon: "globe" },
  { section: "dashboards", label: "Dashboards", icon: "panels" },
];

/** The sidebar beside a section's pages: its name, and its overview when it has one. */
export function sidebarOf(section: Section): { label: string; href?: string } {
  return DEMOS.some((demo) => demo.section === section) ? { label: "Demos" } : SECTION_HOME[section];
}

/** The section a page belongs to, which decides what its sidebar lists. Pages outside them have no sidebar. */
export function sectionOf(path: string | null): Section | null {
  if (!path) return null;
  const sections = Object.keys(SECTION_HOME) as Section[];
  return sections.find((section) => isWithin(path, SECTION_HOME[section].href)) ?? null;
}
