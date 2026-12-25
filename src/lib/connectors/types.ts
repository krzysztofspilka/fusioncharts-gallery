/**
 * The Connectors catalog: every source FusionCharts can draw from and every place a chart can go, each with an honest
 * line on how the two meet. Most entries are not products of FusionCharts. The route says who does the work.
 */

/** Who does the work, and where the code runs. */
export type Route = "built-in" | "add-on" | "browser" | "server" | "inside";

export interface RouteInfo {
  /** The route's name on a tile, sentence case. */
  label: string;
}

export const ROUTE_INFO: Record<Route, RouteInfo> = {
  // FusionCharts does it by itself.
  "built-in": { label: "Built in" },
  // An official FusionCharts package or product.
  "add-on": { label: "Add-on" },
  // A few lines of the reader's own code on the page.
  browser: { label: "In the browser" },
  // The reader's server reads it and sends JSON.
  server: { label: "Through your server" },
  // The reader's wrapper puts the chart in another product.
  inside: { label: "Runs inside" },
};

export interface Connector {
  /** The product, format or protocol, as its owner writes it. */
  name: string;
  /** How it meets a chart, or what people chart from it: at most 80 characters, sentence case, no full stop. */
  how: string;
  route: Route;
  /** The driver, parser or kind of API a developer would reach for, named after the route. */
  via?: string;
  /** The official documentation: FusionCharts' own page for anything it does itself, otherwise the owner's. */
  docs: string;
  /** A guide written for FusionCharts and this source, where a current one has been published. */
  guide?: string;
  /**
   * The slug of the connector's own page on this site, /connectors/json, where the reader tries it on sample data. Its
   * tile and its sidebar row open that page; a connector without one opens its documentation. The page's demo and
   * words are in `pages.ts`, under the same slug.
   */
  page?: string;
}

export interface ConnectorGroup {
  /** Sub-heading inside a section, sentence case. */
  title: string;
  items: Connector[];
}

export interface ConnectorSection {
  /** The section's anchor on the page. */
  id: string;
  /** Heading, sentence case, no full stop. */
  title: string;
  groups: ConnectorGroup[];
}
