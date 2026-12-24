import { chartHref } from "@/lib/catalog";
import type { RowKey } from "@/lib/comparisons/types";
import { ROUTES } from "@/lib/routes";

/** A part of this site that shows a row of the comparison at work in FusionCharts. */
export interface DemoLink {
  title: string;
  /** What it shows, in 60 characters or fewer. */
  text: string;
  href: string;
  /** The row of the comparison it shows, where it matches one. */
  row?: RowKey;
}

/** The demos a comparison page points to, so a reader can try what the table describes. */
export const COMPARISON_DEMOS: readonly DemoLink[] = [
  { title: "Maps", text: "Every FusionCharts map, from the world down to regions", href: ROUTES.maps, row: "maps" },
  { title: "Stock charts", text: "Candlesticks and the indicators traders read", href: ROUTES.stock, row: "stock" },
  { title: "Gantt charts", text: "Project schedules with tasks and dependencies", href: chartHref({ slug: "gantt" }), row: "gantt" },
  { title: "Gauges", text: "Dials and other single-value displays", href: chartHref({ slug: "angular-gauge" }), row: "gauges" },
  { title: "Dashboards", text: "Complete screens running live in your browser", href: ROUTES.dashboards },
];
