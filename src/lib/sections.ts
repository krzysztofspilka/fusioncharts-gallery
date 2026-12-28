import { CATEGORY_HOME, type Category } from "@/lib/catalog";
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

const DEMO_NAMES = { charts: "Chart demos", stock: "Stock demos", maps: "Map demos", dashboards: "Dashboard demos" };
/** The first step of a demo's breadcrumbs: the gallery it belongs to. It says demos, as the docs have parts with the same names. */
export const demoHome = (section: keyof typeof DEMO_NAMES): { label: string; href: string } => ({ label: DEMO_NAMES[section], href: SECTION_HOME[section].href });

/** The sections that list demos, and what the search above each list looks for. The bar's second row leads from one to the next. */
export const DEMOS: Partial<Record<Section, string>> = { charts: "charts", stock: "stock charts", maps: "maps", dashboards: "dashboards" };

/** The section a page belongs to, which decides what its sidebar lists. Pages outside them have no sidebar. */
export function sectionOf(path: string | null): Section | null {
  if (!path) return null;
  const sections = Object.keys(SECTION_HOME) as Section[];
  return sections.find((section) => isWithin(path, SECTION_HOME[section].href)) ?? null;
}
