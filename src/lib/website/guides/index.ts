import { ROUTES } from "@/lib/routes";
import { GUIDE_PAGES, type GuideGroup } from "@/lib/website/guide-pages";
import { CHART_GUIDES } from "@/lib/website/guides/charts";
import { DASHBOARD_GUIDES } from "@/lib/website/guides/dashboards";
import { PAPER_GUIDES } from "@/lib/website/guides/papers";
import { PRACTICE_GUIDES } from "@/lib/website/guides/practice";
import { DEMOS } from "@/lib/website/links";
import type { Part, WebsitePage } from "@/lib/website/types";

const tiles = (group: GuideGroup, id: string, heading: string): Part => ({
  kind: "points",
  id,
  heading,
  items: GUIDE_PAGES.filter((guide) => guide.group === group).map(({ name, line, path }) => ({ title: name, text: line, href: path })),
});

export const RESOURCES: WebsitePage = {
  path: ROUTES.resources,
  title: "Resources",
  description: "Free guides to every kind of chart and to clear dashboards, and the FusionCharts white papers. Each chart guide opens with a live demo.",
  hero: {
    heading: "Guides to better charts",
    line: "Learn which chart to use, and how to make it clear.",
    shape: "book",
    actions: [{ label: "Choose the right chart", href: `${ROUTES.resources}/charting-best-practices/selecting-the-right-chart-type-for-your-data` }, { label: "Browse the guides", href: "#charts" }],
  },
  parts: [
    tiles("chart-primers", "charts", "Chart types"),
    tiles("charting-best-practices", "practice", "Clear charts"),
    tiles("dashboard-primers", "dashboards", "Dashboards"),
    tiles("whitepapers", "papers", "White papers"),
  ],
  closing: { heading: { first: "See your data", second: "on a live chart" }, line: "Every demo comes with its code.", action: DEMOS },
};

/** Every guide, in the order of `GUIDE_PAGES`. */
export const GUIDE_WEBSITE: readonly WebsitePage[] = [...CHART_GUIDES, ...PRACTICE_GUIDES, ...DASHBOARD_GUIDES, ...PAPER_GUIDES];
