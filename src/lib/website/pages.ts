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
  /** Sentences that may follow the page's description in search results, to fill the space there. */
  extras: readonly string[];
}

const TRY = "Try it free for 14 days.";

export const WEBSITE_PAGES: readonly WebsiteEntry[] = [
  { path: ROUTES.home, name: "Home", line: "What FusionCharts offers, one idea at a time", title: "JavaScript charts and maps for your app", extras: ["See over 100 chart types and 2,000 maps.", TRY] },
  { path: ROUTES.products, name: "Products", line: "The products in the FusionCharts suite, and what each one draws", title: "Products: one suite for charts and maps", extras: ["One license covers them all.", TRY] },
  { path: ROUTES.fusionCharts, name: "FusionCharts", line: "Over 100 chart types that share one way of working", title: "Interactive JavaScript charts: over 100 types", extras: ["Draw your first one in minutes.", TRY] },
  { path: ROUTES.fusionStock, name: "FusionStock", line: "Stock charts with the indicators traders look for", title: "FusionStock: JavaScript stock charts", extras: ["See 53 live examples.", TRY] },
  { path: ROUTES.fusionTime, name: "FusionTime", line: "Time series and stock charts that stay quick with millions of points", title: "FusionTime: time series charts at scale", extras: ["Zoom a live one here.", TRY] },
  { path: ROUTES.fusionMaps, name: "FusionMaps", line: "Over 2,000 maps that take their color from your data", title: "FusionMaps: over 2,000 JavaScript maps", extras: ["Try a live one here, or browse them all.", TRY] },
  { path: ROUTES.fusionGrid, name: "FusionGrid", line: "A data grid that reads the same data as your charts", title: "FusionGrid: a data grid for JavaScript", extras: ["Try it live here.", TRY] },
  { path: ROUTES.fusionExport, name: "FusionExport", line: "Whole dashboards as PDFs or images, made on your own servers", title: "FusionExport: dashboards as PDF or image", extras: ["It works with any JavaScript chart library.", TRY] },
  { path: ROUTES.lens, name: "FusionLens", line: "An analysis toolbar and a chat that answers from your chart's own data", title: "FusionLens: ask your charts a question", extras: ["Every answer shows its working.", "See how it works."] },
  { path: ROUTES.ai, name: "FusionCharts for AI", line: "How AI assistants and AI products work with FusionCharts", title: "Charts for AI assistants and AI products", extras: ["Your model returns JSON, and FusionCharts draws it.", "Connect Claude Code or Cursor."] },
  { path: ROUTES.aiMcp, name: "MCP server", line: "Connect an AI assistant to the FusionCharts docs and demos", title: "MCP server: connect your AI assistant", extras: ["Set it up in Claude Code or Cursor with one address.", "Every tool only reads."] },
  { path: ROUTES.aiSkills, name: "Skills", line: "Short guides that teach an AI assistant to build with FusionCharts", title: "Agent skills that teach AI to build charts", extras: ["Add them with one command.", "Every skill is plain text, so you can read it first."] },
  { path: ROUTES.aiBuilder, name: "AI Builder", line: "Describe a chart or paste your data, and get a live chart with its code", title: "AI Builder: describe a chart, get its code", extras: ["It runs in your browser, so your data stays there.", "Copy the code for React or Angular."] },
  { path: ROUTES.enterprise, name: "Enterprise", line: "What each team in a company needs to approve FusionCharts", title: "Enterprise: answers for every approver", extras: ["Read the security papers and contract terms online.", "Pick your team to start."] },
  { path: ROUTES.security, name: "Security", line: "Where your data goes, and how the code is protected", title: "Security: your data stays in your app", extras: ["Read the security papers without filling in a form.", "FusionCharts draws in the browser."] },
  { path: ROUTES.accessibility, name: "Accessibility", line: "How charts work with a keyboard and a screen reader", title: "Accessible charts that every reader can use", extras: ["See which keys and screen readers work.", "Built to follow Section 508 and WCAG 2.0."] },
  { path: ROUTES.support, name: "Support", line: "The support levels, and what maintenance covers", title: "Support and maintenance for your charts", extras: ["Compare Standard and Platinum side by side.", "Updates come with every plan you buy."] },
  { path: ROUTES.licensing, name: "Licensing", line: "The license agreement in plain words", title: "Licensing: the agreement in plain words", extras: ["Compare annual and perpetual licenses.", "The full agreements are one click away."] },
  { path: ROUTES.releases, name: "Releases", line: "What changed in recent releases", title: "Releases: what changed and how to upgrade", extras: ["Each release has its date and its main changes.", "Every demo here runs the latest one."] },
  { path: ROUTES.customers, name: "Customers", line: "Who uses FusionCharts, and what they built", title: "Customers: who uses it and what they built", extras: ["Read their stories.", "FusionCharts has 28,000 customers in 118 countries."] },
  ...STORY_PAGES,
  { path: ROUTES.resources, name: "Resources", line: "Guides to charts and dashboards, and the white papers", title: "Resources: guides to charts and dashboards", extras: ["Each chart guide opens with a live demo.", "Read them all free."] },
  ...GUIDE_PAGES,
  { path: ROUTES.partners, name: "Partners", line: "What you get when you resell FusionCharts", title: "Partner program: resell our chart library", extras: ["More than 100 partners sell it today.", "Write to us to start."] },
  { path: ROUTES.resellers, name: "Resellers", line: "Companies that sell FusionCharts, by country", title: "Resellers: buy charts in your own country", extras: ["Search the list by country or city.", "Some resellers sell worldwide."] },
  { path: ROUTES.company, name: "Company", line: "The story of FusionCharts since 2002", title: "Our story: making charts since 2002", extras: ["It started with six charts in 2002.", "Join the team, or become a partner."] },
  { path: ROUTES.contact, name: "Contact", line: "How to reach sales, support and partners", title: "Contact sales, or get help from support", extras: ["Ask for a quote, or for help with a chart you are building."] },
  { path: ROUTES.trial, name: "Free trial", line: "Change a live chart, then take its code into your app", title: "Free trial: every chart and map for 14 days", extras: ["No credit card.", "Start with a live chart."] },
  { path: ROUTES.pricing, name: "Pricing", line: "Every plan, its price and what it includes", title: "Pricing: plans for teams of every size", extras: ["Compare the plans side by side.", TRY] },
];

/** A second take on the free trial page, up for a while to compare the two. No list, sitemap or search result names it. */
export const TRIAL_SPLIT_PATH = "/free-trial-2";

const PATHS = new Set([...WEBSITE_PAGES.map((page) => page.path), TRIAL_SPLIT_PATH]);

/** True for a page with the website's own header and footer. */
export const isWebsite = (path: string): boolean => PATHS.has(path);
