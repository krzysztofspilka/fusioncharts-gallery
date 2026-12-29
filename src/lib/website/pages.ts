import { ROUTES } from "@/lib/routes";
import { GUIDE_PAGES } from "@/lib/website/guide-pages";
import { STORY_PAGES } from "@/lib/website/story-pages";

/**
 * Every website page, for the places that list them: search, the sitemap, llms.txt and the page titles in search
 * results. The words on the pages are in the files beside this one.
 */
export interface WebsiteEntry {
  path: string;
  name: string;
  /** What the page holds, in a line. */
  line: string;
  /** The title in search results, without the brand. The brand and this fit in 60 characters together. */
  title: string;
}

export const WEBSITE_PAGES: readonly WebsiteEntry[] = [
  { path: ROUTES.home, name: "Home", line: "What FusionCharts offers, one idea at a time", title: "JavaScript charts and maps for your app" },
  { path: ROUTES.products, name: "Products", line: "The products in the FusionCharts suite, and what each one draws", title: "Products: one suite for charts and maps" },
  { path: ROUTES.fusionCharts, name: "FusionCharts", line: "Over 100 chart types that share one way of working", title: "Interactive JavaScript charts: over 100 types" },
  { path: ROUTES.fusionStock, name: "FusionStock", line: "Stock charts with the indicators traders look for", title: "FusionStock: JavaScript stock charts" },
  { path: ROUTES.fusionMaps, name: "FusionMaps", line: "Over 2,000 maps that take their color from your data", title: "FusionMaps: over 2,000 JavaScript maps" },
  { path: ROUTES.fusionGrid, name: "FusionGrid", line: "A data grid that reads the same data as your charts", title: "FusionGrid: a data grid for JavaScript" },
  { path: ROUTES.fusionExport, name: "FusionExport", line: "Whole dashboards as PDFs or images, made on your own servers", title: "FusionExport: dashboards as PDF or image" },
  { path: ROUTES.enterprise, name: "Enterprise", line: "What each team in a company needs to approve FusionCharts", title: "Enterprise: answers for every approver" },
  { path: ROUTES.security, name: "Security", line: "Where your data goes, and how the code is protected", title: "Security: your data stays in your app" },
  { path: ROUTES.accessibility, name: "Accessibility", line: "How charts work with a keyboard and a screen reader", title: "Accessible charts that every reader can use" },
  { path: ROUTES.support, name: "Support", line: "The support levels, and what maintenance covers", title: "Support and maintenance for your charts" },
  { path: ROUTES.licensing, name: "Licensing", line: "The license agreement in plain words", title: "Licensing: the agreement in plain words" },
  { path: ROUTES.releases, name: "Releases", line: "What changed in recent releases", title: "Releases: what changed and how to upgrade" },
  { path: ROUTES.customers, name: "Customers", line: "Who uses FusionCharts, and what they built", title: "Customers: who uses it and what they built" },
  ...STORY_PAGES,
  { path: ROUTES.resources, name: "Resources", line: "Guides to charts and dashboards, and the white papers", title: "Resources: guides to charts and dashboards" },
  ...GUIDE_PAGES,
  { path: ROUTES.partners, name: "Partners", line: "What you get when you resell FusionCharts", title: "Partner program: resell our chart library" },
  { path: ROUTES.resellers, name: "Resellers", line: "Companies that sell FusionCharts, by country", title: "Resellers: buy charts in your own country" },
  { path: ROUTES.company, name: "Company", line: "The story of FusionCharts since 2002", title: "Our story: making charts since 2002" },
  { path: ROUTES.contact, name: "Contact", line: "How to reach sales, support and partners", title: "Contact sales, or get help from support" },
  { path: ROUTES.download, name: "Download", line: "Install FusionCharts from npm or the CDN, with prompts for AI assistants", title: "Download from npm or the CDN, with AI prompts" },
  { path: ROUTES.trial, name: "Free trial", line: "Every chart and map for 14 days, with no credit card", title: "Free trial: every chart and map for 14 days" },
  { path: ROUTES.pricing, name: "Pricing", line: "Every plan, its price and what it includes", title: "Pricing: plans for teams of every size" },
];

const PATHS = new Set(WEBSITE_PAGES.map((page) => page.path));

/** True for a page with the website's own header and footer. */
export const isWebsite = (path: string): boolean => PATHS.has(path);
