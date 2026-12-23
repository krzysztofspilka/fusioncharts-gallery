const FC = "https://www.fusioncharts.com";

/** The site's name, the browser tab title of a page without its own, and the description of a page without its own. */
export const SITE_NAME = "FusionCharts Demo Catalog";
export const SITE_DESCRIPTION = "Live FusionCharts demos, with the code to use them in your own app.";

/** A page's browser tab title: its own title, then the site. */
export const pageTitle = (title?: string) => (title ? `${title} | FusionCharts Demo` : SITE_NAME);

/** The picture shown when a page is shared, from `public/`. */
export const SHARE_IMAGE = { path: "/og-image.png", width: 1200, height: 630, alt: "FusionCharts charts" };

export interface NavLink {
  label: string;
  href: string;
}

const NAV_PRODUCTS: NavLink[] = [
  { label: "Charts", href: `${FC}/charts/` },
  { label: "Time", href: `${FC}/time/` },
  { label: "Grid", href: `${FC}/grid/` },
  { label: "Maps", href: `${FC}/maps/` },
  { label: "Gantts", href: `${FC}/gantts/` },
];

/** FusionDev AI, shown in the site as "AI Builder". */
export const AI_BUILDER_URL = `${FC}/askfusiondev-ai`;

export const DOCS_URL = `${FC}/dev/`;
const CART_URL = "https://cart.fusioncharts.com/";
export const LOGO_URL = `${FC}/dist/img/fusion-logo_without_yf.svg`;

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
      { label: "POC", href: `${FC}/fusioncharts-poc/` },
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
