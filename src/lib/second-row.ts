import { DOC_PRODUCTS, docPlace, productHome } from "@/lib/docs/nav";
import type { MenuLink } from "@/lib/menu";
import { isWithin, ROUTES } from "@/lib/routes";

/** The row under the bar, on the pages it leads to: the kinds of demos, or the products of the docs. */
export interface SecondRow {
  label: string;
  links: readonly MenuLink[];
  /** The address of the link the page belongs to. */
  here: string;
}

const DEMOS: readonly MenuLink[] = [
  { label: "Charts", href: ROUTES.charts },
  { label: "Stock", href: ROUTES.stock },
  { label: "Maps", href: ROUTES.maps },
  { label: "Dashboards", href: ROUTES.dashboards },
];
const DOCS: readonly MenuLink[] = DOC_PRODUCTS.map((product) => ({ label: product.label, href: productHome(product) }));

export function secondRow(path: string): SecondRow | null {
  if (isWithin(path, ROUTES.docs)) return { label: "Docs by product", links: DOCS, here: productHome(docPlace(path).product) };
  const demos = DEMOS.find(({ href }) => isWithin(path, href));
  return demos ? { label: "Demos pages", links: DEMOS, here: demos.href } : null;
}
