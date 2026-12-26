import type { ChartMode } from "@/lib/skins";

/*
 * The AI Builder: a request in plain words, or pasted data, becomes a chart that later messages change.
 *
 * It all runs in the reader's browser. `reply` is the one door in: give it a message and the chart so far, and it
 * returns the answer. A hosted model could stand behind the same door, as long as it returns the same `Reply`.
 */

/** The chart types the builder can fill with a reader's own data. */
export type Kind = "column" | "bar" | "line" | "area" | "combo" | "pie" | "doughnut" | "funnel" | "pyramid" | "radar" | "waterfall" | "pareto" | "heatmap" | "scatter" | "sankey" | "chord" | "gauge" | "map";

export interface Unit {
  prefix: string;
  suffix: string;
}

export interface Series {
  name: string;
  unit: Unit;
  values: (number | null)[];
}

/** Rows with a name each, and one or more columns of numbers. */
export interface Table {
  /** What the names are, such as "Region". */
  dimension: string;
  labels: string[];
  series: Series[];
  /** For a flow: where each row's value goes to. `labels` says where it comes from. */
  targets?: string[];
}

type Order = "down" | "up" | "name" | null;

/** Who published a chart's figures, and where. Counts gathered from many places have no single address. */
export interface Source {
  label: string;
  href?: string;
}

/** A chart of the reader's data, of published figures, or of sample data when there are neither. */
export interface Drawing {
  from: "table";
  kind: Kind;
  title: string;
  table: Table;
  /** The numbers are made up, which the page says. */
  sample: boolean;
  sources?: readonly Source[];
  mode: ChartMode;
  stacked: boolean;
  solid: boolean;
  smooth: boolean;
  order: Order;
  top: number | null;
  values: boolean;
  legend: boolean;
  colors: string[] | null;
  /** A line across the chart, such as a target or the average. */
  line: { value: number | "average"; label: string } | null;
}

/** One of the site's own examples, with its real data. */
interface Example {
  from: "example";
  slug: string;
  title: string;
  mode: ChartMode;
  href: string;
}

export type Chart = Drawing | Example;

export interface Reply {
  text: string;
  /** The chart to show from now on. Without one the last chart stays. */
  chart?: Chart;
  link?: { label: string; href: string };
  /** What the reader may want to say next, as short messages to send. */
  next: string[];
}

/** An example the builder can offer: its name, what its data is about, and its page. */
export type ExampleEntry = readonly [slug: string, title: string, about: string, href: string];
