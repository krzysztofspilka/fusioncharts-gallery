import type { Tint } from "@/lib/tint";

/**
 * The Data sources catalog: the ways to get data into a chart that have a page on this site, each with an honest line
 * on how it meets a chart. The route says who does the work.
 */

/** Who does the work, and where the code runs. */
export type Route = "built-in" | "add-on" | "browser";

export interface RouteInfo {
  /** The route's name in the Markdown twins and for the search box, sentence case. */
  label: string;
}

export const ROUTE_INFO: Record<Route, RouteInfo> = {
  // FusionCharts does it by itself.
  "built-in": { label: "Built in" },
  // An official FusionCharts package or product.
  "add-on": { label: "Add-on" },
  // A few lines of the reader's own code on the page.
  browser: { label: "In the browser" },
};

/** A data source with a page of its own, where the reader tries it on sample data. */
export interface DataSource {
  /** The page's slug, as in /data-sources/json. The page's demo and words are in `pages.ts`, under the same slug. */
  page: string;
  /** The format, protocol or way in, as its owner writes it. */
  name: string;
  /** How it meets a chart: at most 80 characters, sentence case, no full stop. */
  how: string;
  route: Route;
  /** The setting, parser or kind of API a developer would reach for, named after the route. */
  via: string;
  /** The official documentation: FusionCharts' own page for anything it does itself, otherwise the owner's. */
  docs: string;
}

/** One of the overview's groups: a heading, sentence case, and the data sources under it. */
export interface DataSourceGroup {
  title: string;
  /** The color of its tiles. */
  tint: Tint;
  items: readonly DataSource[];
}
