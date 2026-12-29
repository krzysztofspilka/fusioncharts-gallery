import { DASHBOARD_ORDER, dashboardHref, matchesDashboard } from "@/lib/dashboards";
import { CHARTS, chartHref, matchesQuery } from "@/lib/catalog";
import { RIVALS } from "@/lib/comparisons";
import { comparisonTitle } from "@/lib/comparisons/pages";
import { DYNAMIC_TITLE } from "@/lib/comparisons/dynamic";
import { DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";

/** A page the command menu can open: a dashboard, a demo, a comparison or a data source. */
export interface PageResult {
  id: string;
  label: string;
  hint: string;
  href: string;
  custom?: boolean;
}

/**
 * The dashboards, the demos, and the comparisons that match a query. The command menu
 * loads this module the first time it opens, so the chart catalog and the dashboard list stay out of every page's first load.
 */
export function searchPages(query: string): PageResult[] {
  const q = query.trim();
  const dashboards = DASHBOARD_ORDER.filter((d) => matchesDashboard(d, q)).map((d) => ({
    id: `dashboard-${d.slug}`,
    label: d.title,
    hint: "Dashboard",
    href: dashboardHref(d.slug),
  }));
  const charts = CHARTS.filter((c) => matchesQuery(c, q)).map((c) => ({
    id: c.slug,
    label: c.title,
    hint: c.tags.slice(0, 3).join(", "),
    href: chartHref(c),
    custom: c.custom,
  }));
  const ql = q.toLowerCase();
  const comparisons = RIVALS.filter((l) => `${l.name} ${l.slug} comparison`.toLowerCase().includes(ql)).map((l) => ({
    id: `comparison-${l.slug}`,
    label: comparisonTitle(l),
    hint: "Comparison",
    href: comparisonHref(l.slug),
  }));
  const dynamic = `${DYNAMIC_TITLE} comparison libraries head to head`.toLowerCase().includes(ql)
    ? [{ id: "comparison-dynamic", label: DYNAMIC_TITLE, hint: "Compare many libraries", href: DYNAMIC_PATH }]
    : [];
  return [...dashboards, ...charts, ...dynamic, ...comparisons];
}
