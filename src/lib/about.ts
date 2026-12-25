/** The text under the demo of a data source or an integration: what the two products give each other. Words between backticks are code. */
export interface About {
  /** The heading over the partner's own lines, such as "Tailwind CSS". */
  subject: string;
  /** Why the two work well together. */
  pair: string;
  /** What the partner brings. */
  brings: string;
  /** What FusionCharts brings. */
  chart: string;
}

/** The headings over it, for the page and its Markdown twin. */
export const ABOUT_TITLE = "Why they work well together";
export const ABOUT_CHART = "FusionCharts";
export const STEPS_TITLE = "How it works";
