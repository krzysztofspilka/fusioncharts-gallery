const FC = "https://www.fusioncharts.com";

/** The site's name, the browser tab title of a page without its own, and the description of a page without its own. */
export const SITE_NAME = "FusionCharts";
export const SITE_DESCRIPTION = "Charts and maps for web apps, with live demos and the code to use them in your own.";

/**
 * A page's browser tab title, for a page without a fuller one: the brand, then its own title. Most pages get a
 * longer title for search results from `components/site/page-head`.
 */
export const pageTitle = (title?: string) => (title ? `${SITE_NAME} | ${title}` : SITE_NAME);

/** The colour of the header bar, the same in both themes, for the browser's own toolbar on phones. */
export const THEME_COLOR = "#0b0c10";

export interface NavLink {
  label: string;
  href: string;
}

/** The docs for code people take away. The address works today, and leads to this site's docs once the site is live. */
export const DOCS_URL = `${FC}/dev/`;
export const CART_URL = "https://cart.fusioncharts.com/";
export const TRIAL_URL = "https://resources.fusioncharts.com/download-14-days-trial/";
/** The header logo, a plain copy of fusioncharts.com's own in public/brand, since the CSP allows only this site's pictures. */
export const LOGO_URL = "/brand/fusion-logo.svg";

export const BLOG_URL = `${FC}/blog/`;
export const FORUM_URL = "https://forum.fusioncharts.com/";

/** Pages Idera, the parent company, publishes for all its products. */
export const LEGAL_LINKS: readonly NavLink[] = [
  { label: "Legal", href: "https://www.ideracorp.com/legal/fusioncharts" },
  { label: "Privacy", href: "https://www.ideracorp.com/legal/privacypolicy" },
  { label: "Careers", href: "https://www.ideracorp.com/careers" },
];

export type SocialIconName = "x" | "linkedin" | "facebook" | "github" | "rss";

export const SOCIAL_LINKS: { label: string; href: string; icon: SocialIconName }[] = [
  { label: "X (Twitter)", href: "https://x.com/fusioncharts", icon: "x" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/fusioncharts/", icon: "linkedin" },
  { label: "Facebook", href: "https://www.facebook.com/FusionChart/", icon: "facebook" },
  { label: "GitHub", href: "https://github.com/fusioncharts/", icon: "github" },
  { label: "Blog", href: BLOG_URL, icon: "rss" },
];

/** The event a page sends to open its section's sidebar as a menu on phones, such as the Browse maps button. */
export const OPEN_SIDEBAR = "fc:open-sidebar";

/** The event that opens the command menu, for a page with a search box of its own. */
export const OPEN_SEARCH = "fc:open-search";

/** Who holds the copyright. The footer puts the sign and the current year before it. */
export const COPYRIGHT_HOLDER = "FusionCharts – An Idera, Inc. Company. All Rights Reserved.";
