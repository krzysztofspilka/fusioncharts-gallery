import { isWithin, ROUTES } from "@/lib/routes";
import { BLOG_URL, FORUM_URL } from "@/lib/site";

/*
 * The site's menu. The bar at the top, the phone's menu and the footer are all drawn from it, so a page added here has
 * its place in all three. The bar stays short: six names, four of which open a panel. Each panel has a main part and a block
 * of color of its own. Products shows only the main four, and the footer lists them all.
 */
export interface MenuLink {
  label: string;
  href: string;
}
export interface MenuGroup {
  title: string;
  links: readonly MenuLink[];
}
/** The pictures of `ProductIcon.astro`. */
export type ProductPicture = "columns" | "candles" | "globe" | "lens" | "panels" | "building" | "book" | "planet" | "sheet";
/** A page with its picture and a few words in the panel. One without an address has no page yet, so it is gray and can't be opened. */
interface MenuCard {
  label: string;
  line: string;
  href?: string;
  icon: ProductPicture;
}
/** A framework, whose logo has the name of its page in the docs. */
interface MenuLogo extends MenuLink {
  logo: string;
}
/** The block of color at the end of a panel: one thing worth a visit, with a drawing or logos. */
interface MenuSide {
  title: string;
  /** Where the block leads, in a few words. */
  link: MenuLink;
  art?: "suite" | "story" | "papers";
  logos?: readonly MenuLogo[];
}
interface MenuPanel {
  label: string;
  cards?: readonly MenuCard[];
  groups?: readonly MenuGroup[];
  side: MenuSide;
}
export type MenuItem = MenuLink | MenuPanel;

const PRODUCTS: readonly MenuCard[] = [
  { label: "FusionCharts", line: "Over 100 chart types", href: ROUTES.fusionCharts, icon: "columns" },
  { label: "FusionStock", line: "Charts for trading", href: ROUTES.fusionStock, icon: "candles" },
  { label: "FusionMaps", line: "Over 2,000 maps", href: ROUTES.fusionMaps, icon: "globe" },
  { label: "FusionLens", line: "Coming soon", icon: "lens" },
];

const DEMO_CARDS: readonly MenuCard[] = [
  { label: "Charts", line: "Every type, live", href: ROUTES.charts, icon: "columns" },
  { label: "Stock", line: "Prices and indicators", href: ROUTES.stock, icon: "candles" },
  { label: "Maps", line: "From the world to a county", href: ROUTES.maps, icon: "globe" },
  { label: "Dashboards", line: "Whole screens at work", href: ROUTES.dashboards, icon: "panels" },
];

const RESOURCE_CARDS: readonly MenuCard[] = [
  { label: "Solutions", line: "Twelve industries", href: ROUTES.solutions, icon: "building" },
  { label: "Showcase", line: "The human story in charts", href: ROUTES.showcase, icon: "planet" },
  { label: "Guides", line: "Which chart, and how", href: ROUTES.resources, icon: "book" },
  { label: "White papers", line: "Longer reads for your team", href: `${ROUTES.resources}#papers`, icon: "sheet" },
];

const LIBRARIES: MenuGroup = {
  title: "Libraries",
  links: [
    { label: "FusionCharts", href: ROUTES.fusionCharts },
    { label: "FusionStock", href: ROUTES.fusionStock },
    { label: "FusionMaps", href: ROUTES.fusionMaps },
    { label: "FusionGrid", href: ROUTES.fusionGrid },
    { label: "FusionExport", href: ROUTES.fusionExport },
    { label: "All products", href: ROUTES.products },
  ],
};
const GALLERIES: MenuGroup = {
  title: "Demos",
  links: [
    { label: "Charts", href: ROUTES.charts },
    { label: "Stock", href: ROUTES.stock },
    { label: "Maps", href: ROUTES.maps },
    { label: "Dashboards", href: ROUTES.dashboards },
    { label: "Data stories", href: ROUTES.dataStories },
  ],
};
const RESOURCES: MenuGroup = {
  title: "Resources",
  links: [
    { label: "Solutions", href: ROUTES.solutions },
    { label: "Showcase", href: ROUTES.showcase },
    { label: "Guides", href: ROUTES.resources },
    { label: "White papers", href: `${ROUTES.resources}#papers` },
    { label: "Blog", href: BLOG_URL },
  ],
};
const BUILD: MenuGroup = {
  title: "Build",
  links: [
    { label: "Documentation", href: ROUTES.docs },
    { label: "API reference", href: ROUTES.docsApi },
    { label: "Integrations", href: ROUTES.integrations },
    { label: "Data sources", href: ROUTES.dataSources },
    { label: "Theme Editor", href: ROUTES.themeEditor },
  ],
};
const LEARN: MenuGroup = {
  title: "Learn",
  links: [
    { label: "Releases", href: ROUTES.releases },
    { label: "Comparisons", href: ROUTES.comparisons },
    { label: "Blog", href: BLOG_URL },
    { label: "Forum", href: FORUM_URL },
  ],
};
export const LOGOS: readonly MenuLogo[] = [
  { label: "React", logo: "react" },
  { label: "Angular", logo: "angular" },
  { label: "Vue", logo: "vue" },
  { label: "Svelte", logo: "svelte" },
  { label: "Next.js", logo: "nextjs" },
  { label: "JavaScript", logo: "javascript" },
  { label: "Blazor", logo: "blazor" },
  { label: "Java", logo: "java" },
  { label: "PHP", logo: "php" },
].map((item) => ({ ...item, href: `${ROUTES.docs}/frameworks/${item.logo}` }));
const REVIEW: MenuGroup = {
  title: "For your review",
  links: [
    { label: "Overview", href: ROUTES.enterprise },
    { label: "Security", href: ROUTES.security },
    { label: "Licensing", href: ROUTES.licensing },
    { label: "Accessibility", href: ROUTES.accessibility },
    { label: "Support", href: ROUTES.support },
  ],
};
const COMPANY: MenuGroup = {
  title: "Company",
  links: [
    { label: "About", href: ROUTES.company },
    { label: "Customers", href: ROUTES.customers },
    { label: "Partners", href: ROUTES.partners },
    { label: "Resellers", href: ROUTES.resellers },
    { label: "Contact", href: ROUTES.contact },
    // Temporary, as the page is: see `lib/report`.
    { label: "Report", href: ROUTES.report },
  ],
};

export const MENU: readonly MenuItem[] = [
  { label: "Products", cards: PRODUCTS, side: { title: "Every product, in every plan", art: "suite", link: { label: "See all products", href: ROUTES.products } } },
  { label: "Demos", cards: DEMO_CARDS, side: { title: "Data stories with live charts", art: "story", link: { label: "See all stories", href: ROUTES.dataStories } } },
  { label: "Developers", groups: [BUILD, LEARN], side: { title: "Works with your stack", logos: LOGOS, link: { label: "All integrations", href: ROUTES.integrations } } },
  { label: "Resources", cards: RESOURCE_CARDS, side: { title: "Tips and news about charts", art: "papers", link: { label: "Read our blog", href: BLOG_URL } } },
  { label: "Enterprise", href: ROUTES.enterprise },
  { label: "Pricing", href: ROUTES.pricing },
];

/** The footer's columns: the menu's groups again, side by side. */
export const FOOTER_GROUPS: readonly MenuGroup[] = [LIBRARIES, GALLERIES, { title: "Developers", links: [...BUILD.links, ...LEARN.links.filter(({ href }) => href !== BLOG_URL)] }, RESOURCES, { ...REVIEW, title: "Enterprise" }, COMPANY];

/** Every link an item of the menu leads to, its block's last. */
export function linksOf(item: MenuItem): readonly MenuLink[] {
  if ("href" in item) return [item];
  const { cards = [], groups = [], side } = item;
  return [...cards.flatMap(({ label, href }) => (href ? [{ label, href }] : [])), ...groups.flatMap((group) => group.links), ...(side.logos ?? []), side.link];
}

/** The menu's link for the page at `path`: its own, or its section's. The longest address wins, so /enterprise/security is not /enterprise. */
export function currentLink(path: string): string | null {
  const hrefs = MENU.flatMap(linksOf).map((link) => link.href);
  return hrefs.filter((href) => isWithin(path, href)).sort((a, b) => b.length - a.length)[0] ?? null;
}

/** The item of the menu the page at `path` belongs to. */
export function currentItem(path: string): MenuItem | null {
  const here = currentLink(path);
  return MENU.find((item) => linksOf(item).some((link) => link.href === here)) ?? null;
}
