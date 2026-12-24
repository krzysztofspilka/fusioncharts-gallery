import { CATEGORY_HOME, type Category } from "@/lib/catalog";
import { isWithin, ROUTES } from "@/lib/routes";

/** The site sections with a sidebar: the two chart categories, Maps, Dashboards and Comparisons. */
export type Section = Category | "maps" | "dashboards" | "comparisons";

export const SECTION_HOME: Record<Section, { label: string; href: string }> = {
  ...CATEGORY_HOME,
  maps: { label: "Maps", href: ROUTES.maps },
  dashboards: { label: "Dashboards", href: ROUTES.dashboards },
  comparisons: { label: "Comparisons", href: ROUTES.comparisons },
};

/** The section a page belongs to, which decides what its sidebar lists. Pages outside them have no sidebar. */
export function sectionOf(path: string | null): Section | null {
  if (!path) return null;
  const sections = Object.keys(SECTION_HOME) as Section[];
  return sections.find((section) => isWithin(path, SECTION_HOME[section].href)) ?? null;
}
