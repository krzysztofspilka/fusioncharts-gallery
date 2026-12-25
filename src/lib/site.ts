const FC = "https://www.fusioncharts.com";

/** The site's name, the browser tab title of a page without its own, and the description of a page without its own. */
export const SITE_NAME = "FusionCharts Demo Catalog";
export const SITE_DESCRIPTION = "Live FusionCharts demos, with the code to use them in your own app.";

/**
 * A page's browser tab title, for a page without a fuller one: its own title, then the brand. Most pages get a
 * longer title for search results from `components/site/page-head`.
 */
export const pageTitle = (title?: string) => (title ? `${title} | FusionCharts` : SITE_NAME);

/** The colour of the header bar, the same in both themes, for the browser's own toolbar on phones. */
export const THEME_COLOR = "#0c0817";

export interface NavLink {
  label: string;
  href: string;
}

/**
 * Each product's own page on fusioncharts.com, by the address it answers at. The older /time/, /grid/, /maps/ and
 * /gantts/ only redirect to these.
 */
const NAV_PRODUCTS: NavLink[] = [
  { label: "Charts", href: `${FC}/charts` },
  { label: "Time", href: `${FC}/fusiontime` },
  { label: "Grid", href: `${FC}/fusiongrid` },
  { label: "Maps", href: `${FC}/fusionmaps` },
  { label: "Gantts", href: `${FC}/charts/gantt-charts` },
];

/** FusionDev AI, shown in the site as "AI Builder". */
export const AI_BUILDER_URL = `${FC}/askfusiondev-ai`;

export const DOCS_URL = `${FC}/dev/`;
const CART_URL = "https://cart.fusioncharts.com/";
/** The header logo, a plain copy of fusioncharts.com's own in public/brand, since the CSP allows only this site's pictures. */
export const LOGO_URL = "/brand/fusion-logo.svg";

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  { title: "Product", links: NAV_PRODUCTS },
  {
    title: "Developer",
    links: [
      { label: "Blog", href: `${FC}/blog/` },
      { label: "Documentation", href: `${FC}/dev/` },
      { label: "Integrations", href: `${FC}/integrations/` },
      { label: "Pricing", href: CART_URL },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact Us", href: `${FC}/contact-sales/` },
      { label: "Careers", href: "https://www.ideracorp.com/careers" },
      { label: "Legal", href: "https://www.ideracorp.com/legal/fusioncharts" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Privacy Policy", href: "https://www.ideracorp.com/en/legal/privacypolicy" },
      { label: "Support and Upgrades", href: `${FC}/contact-support/` },
    ],
  },
];

export type SocialIconName = "x" | "linkedin" | "facebook" | "github" | "rss";

export const SOCIAL_LINKS: { label: string; href: string; icon: SocialIconName }[] = [
  { label: "X (Twitter)", href: "https://x.com/fusioncharts", icon: "x" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/fusioncharts/", icon: "linkedin" },
  { label: "Facebook", href: "https://www.facebook.com/FusionChart/", icon: "facebook" },
  { label: "GitHub", href: "https://github.com/fusioncharts/", icon: "github" },
  { label: "Blog", href: `${FC}/blog/`, icon: "rss" },
];

/** The event a page sends to open its section's sidebar as a menu on phones, such as the Browse maps button. */
export const OPEN_SIDEBAR = "fc:open-sidebar";

export const COPYRIGHT = "© 2026 FusionCharts – An Idera, Inc. Company. All Rights Reserved.";
