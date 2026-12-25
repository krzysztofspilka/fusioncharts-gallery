import { DASHBOARD_ORDER, dashboardHref, matchesDashboard } from "@/lib/dashboards";
import { CHARTS, chartHref, matchesQuery } from "@/lib/catalog";
import { RIVALS } from "@/lib/comparisons";
import { comparisonTitle } from "@/lib/comparisons/pages";
import { DYNAMIC_TITLE } from "@/lib/comparisons/dynamic";
import { DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";
import { CONNECTOR_PAGES, connectorHref } from "@/lib/connectors/pages";

/** A page the command menu can open: a dashboard, a demo, a comparison or a connector's live page. */
export interface PageResult {
  id: string;
  label: string;
  hint: string;
  href: string;
  custom?: boolean;
}

/**
 * The dashboards, the demos, the comparisons and the connectors' live pages that match a query. The command menu loads
 * this module the first time it opens, so the chart catalog and the dashboard list stay out of every page's first load.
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
  // A connector's live page is found by its name, by what it is used with, such as feedData, and by its group.
  const connectors = CONNECTOR_PAGES.filter((p) => `${p.item.name} ${p.item.via ?? ""} ${p.group.title} connector`.toLowerCase().includes(ql)).map((p) => ({
    id: `connector-${p.slug}`,
    label: p.item.name,
    hint: "Connector",
    href: connectorHref(p.slug),
  }));
  return [...dashboards, ...charts, ...dynamic, ...comparisons, ...connectors];
}
