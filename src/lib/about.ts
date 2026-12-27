/** The text under the demo of a data source or an integration, written as docs/writing-demos.md says. Words between backticks are code. */
export interface About {
  /** What the tool or the format is, and what it allows. */
  what: string;
  /** What the users of a chart can do because the two work together, and why. */
  gain: string;
  /** Where it works best, each as "Industry: use case". */
  bestFor: string[];
}

/** The heading over it, for the page and its Markdown twin. */
export type AboutKind = "integration" | "data source";
export const aboutTitle = (kind: AboutKind): string => `About this ${kind}`;
