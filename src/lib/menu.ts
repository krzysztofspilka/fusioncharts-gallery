import { isWithin, ROUTES } from "@/lib/routes";
import { BLOG_URL, FORUM_URL } from "@/lib/site";

/*
 * The site's menu. The bar at the top, the phone's menu and the footer are all drawn from it, so a page added here has
 * its place in all three. The bar stays short: six names, five of which open a panel. Each panel has a main part and a block
 * of color of its own. Products shows only the main four, and the footer lists them all.
 */
interface MenuLink {
  label: string;
  href: string;
}
export interface MenuGroup {
  title: string;
  links: readonly MenuLink[];
}
/** The pictures of `ProductIcon.astro`. */
export type ProductPicture = "columns" | "candles" | "globe" | "lens" | "panels" | "chat" | "spark" | "plug" | "book" | "shield" | "seal" | "person" | "ring" | "sheet" | "table" | "code";
/** A page with its picture and a few words in the panel. `soon` makes the words a label. */
interface MenuCard extends MenuLink {
  line: string;
  icon: ProductPicture;
  soon?: boolean;
}
/** A framework, whose logo has the name of its page in the docs. */
interface MenuLogo extends MenuLink {
  logo: string;
}
/** The block of color at the end of a panel: one thing worth a visit, with a drawing, a list or logos. */
interface MenuSide {
  title: string;
  /** Where the block leads, in a few words. */
  link: MenuLink;
  art?: "suite" | "prompt" | "desk";
  links?: readonly MenuLink[];
  logos?: readonly MenuLogo[];
}
interface MenuPanel {
  label: string;
  cards?: readonly MenuCard[];
  groups?: readonly MenuGroup[];
  /** Pages with only a name, in a row under the rest. */
  more?: readonly MenuLink[];
  side: MenuSide;
  /** The addresses whose pages belong to the item without a link of their own in it. */
  within?: readonly string[];
}
export type MenuItem = { label: string; href: string } | MenuPanel;

const PRODUCTS: readonly MenuCard[] = [
  { label: "FusionCharts", line: "Over 100 chart types", href: ROUTES.fusionCharts, icon: "columns" },
  { label: "FusionStock", line: "Charts for trading", href: ROUTES.fusionStock, icon: "candles" },
  { label: "FusionMaps", line: "Over 2,000 maps", href: ROUTES.fusionMaps, icon: "globe" },
  { label: "FusionLens", line: "Coming soon", href: ROUTES.lens, icon: "lens", soon: true },
];

const WITH_AI: readonly MenuCard[] = [
  { label: "AI Builder", line: "Describe a chart", href: ROUTES.aiBuilder, icon: "spark" },
  { label: "MCP server", line: "For your assistant", href: ROUTES.aiMcp, icon: "plug" },
  { label: "Skills", line: "Teach it our way", href: ROUTES.aiSkills, icon: "book" },
  { label: "Charts for AI", line: "How it all fits", href: ROUTES.ai, icon: "chat" },
];

const DEMO_CARDS: readonly MenuCard[] = [
  { label: "Charts", line: "Every type, live", href: ROUTES.charts, icon: "columns" },
  { label: "Stock charts", line: "Prices and indicators", href: ROUTES.stock, icon: "candles" },
  { label: "Maps", line: "From the world to a county", href: ROUTES.maps, icon: "globe" },
  { label: "Dashboards", line: "Whole screens at work", href: ROUTES.dashboards, icon: "panels" },
];

const LIBRARIES: MenuGroup = {
  title: "Libraries",
  links: [
    { label: "FusionCharts", href: ROUTES.fusionCharts },
    { label: "FusionStock", href: ROUTES.fusionStock },
    { label: "FusionMaps", href: ROUTES.fusionMaps },
    { label: "FusionTime", href: ROUTES.fusionTime },
    { label: "FusionGrid", href: ROUTES.fusionGrid },
    { label: "FusionExport", href: ROUTES.fusionExport },
    { label: "All products", href: ROUTES.products },
  ],
};
const AI: MenuGroup = {
  title: "With AI",
  links: [
    { label: "FusionLens", href: ROUTES.lens },
    { label: "AI Builder", href: ROUTES.aiBuilder },
    { label: "MCP server", href: ROUTES.aiMcp },
    { label: "Skills", href: ROUTES.aiSkills },
    { label: "FusionCharts for AI", href: ROUTES.ai },
  ],
};
const GALLERIES: MenuGroup = {
  title: "Galleries",
  links: [
    { label: "Charts", href: ROUTES.charts },
    { label: "Stock charts", href: ROUTES.stock },
    { label: "Maps", href: ROUTES.maps },
    { label: "Dashboards", href: ROUTES.dashboards },
  ],
};
const IN_USE: MenuGroup = {
  title: "In use",
  links: [
    { label: "Solutions", href: ROUTES.solutions },
    { label: "Data stories", href: ROUTES.dataStories },
    { label: "The human story", href: ROUTES.story },
    { label: "Theme Editor", href: ROUTES.themeEditor },
  ],
};
const BUILD: MenuGroup = {
  title: "Build",
  links: [
    { label: "Documentation", href: ROUTES.docs },
    { label: "API reference", href: ROUTES.docsApi },
    { label: "Integrations", href: ROUTES.integrations },
    { label: "Data sources", href: ROUTES.dataSources },
    { label: "Releases", href: ROUTES.releases },
  ],
};
const LEARN: MenuGroup = {
  title: "Learn",
  links: [
    { label: "Resources", href: ROUTES.resources },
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
const REVIEW_CARDS: readonly MenuCard[] = [
  { label: "Overview", line: "For everyone who signs", href: ROUTES.enterprise, icon: "columns" },
  { label: "Security", line: "Answers for your review", href: ROUTES.security, icon: "shield" },
  { label: "Licensing", line: "Terms in plain words", href: ROUTES.licensing, icon: "sheet" },
  { label: "Accessibility", line: "Charts for everyone", href: ROUTES.accessibility, icon: "person" },
  { label: "Support", line: "People who know charts", href: ROUTES.support, icon: "ring" },
  { label: "Customers", line: "Who builds with us", href: ROUTES.customers, icon: "seal" },
];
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
  { label: "AI", cards: WITH_AI, side: { title: "Ask for a chart. Get its code.", art: "prompt", link: { label: "Try the AI Builder", href: ROUTES.aiBuilder } }, within: [ROUTES.ai] },
  { label: "Demos", cards: DEMO_CARDS, side: { title: "See them at work", links: IN_USE.links.slice(0, 3), link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } } },
  { label: "Developers", groups: [BUILD, LEARN], side: { title: "Works with your stack", logos: LOGOS, link: { label: "All integrations", href: ROUTES.integrations } } },
  {
    label: "Enterprise",
    cards: REVIEW_CARDS,
    side: { title: "Talk to our team", art: "desk", link: { label: "Contact us", href: ROUTES.contact } },
    more: COMPANY.links.filter(({ href }) => href !== ROUTES.customers && href !== ROUTES.contact),
  },
  { label: "Pricing", href: ROUTES.pricing },
];

/** The footer's columns: the menu's groups again, side by side. */
export const FOOTER_GROUPS: readonly MenuGroup[] = [LIBRARIES, AI, { title: "Demos", links: [...GALLERIES.links, ...IN_USE.links] }, { title: "Developers", links: [...BUILD.links, ...LEARN.links] }, { ...REVIEW, title: "Enterprise" }, COMPANY];

/** Every link an item of the menu leads to, its block's last. */
export function linksOf(item: MenuItem): readonly MenuLink[] {
  if ("href" in item) return [item];
  const { cards = [], groups = [], more = [], side } = item;
  return [...cards, ...groups.flatMap((group) => group.links), ...more, ...(side.links ?? []), ...(side.logos ?? []), side.link];
}

/** The menu's link for the page at `path`: its own, or its section's. The longest address wins, so /ai/mcp is not /ai. */
export function currentLink(path: string): string | null {
  const hrefs = MENU.flatMap(linksOf).map((link) => link.href);
  return hrefs.filter((href) => isWithin(path, href)).sort((a, b) => b.length - a.length)[0] ?? null;
}
