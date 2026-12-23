/** A page that confirms a dataset. */
export interface Source {
  /** Publisher and page, short enough for one line, such as "NASA: Planetary fact sheet". */
  name: string;
  url: string;
}

/** The words around the data: axis names and the unit printed with every value. Generated sample data has them too. */
export interface Copy {
  /** What the categories are, for the data summary, where the x-axis name says something else. */
  category?: string;
  xAxis?: string;
  yAxis?: string;
  /** Printed before every value, such as "$". */
  prefix?: string;
  /** Printed after every value, such as " m" or "%". */
  suffix?: string;
  /** Shortens large values on the axis to K, M and B. Off by default, so "8,849 m" stays whole. */
  scale?: boolean;
  /** Fixed limits for the value axis, where the data has natural ones, such as 0 to 24 hours; `steps` divides it evenly. */
  range?: { min: number; max: number; steps?: number };
}

/** The copy of a real dataset, which always has a title and a source line. */
export interface RealCopy extends Copy {
  /** What the data shows, in sentence case: 60 characters or fewer. */
  caption: string;
  /** One or two short publisher names for the subtitle "Source: …". The demo page lists every source in full. */
  source: readonly [string] | readonly [string, string];
}

export interface Series {
  name: string;
  /** One value per category; null where there is none, as a log axis can't draw zero. */
  values: readonly (number | null)[];
}

/** Categories with one or more series: the shape of most column, bar, line, area and pie demos. */
export interface Categorical {
  kind: "categorical";
  categories: readonly string[];
  series: readonly Series[];
  /** A second label for each category, shown in its tooltip and as a column of the data summary. */
  detail?: { head: string; values: readonly string[] };
  /** One reference value, drawn as a line across the chart. */
  target?: { value: number; label: string };
  /** The width of each category in percent, adding up to 100, for variable-width columns. */
  widths?: readonly number[];
}

/** Categories where each group is a bar made of stacked series, such as medals by colour at two Games. */
interface StackGroups {
  kind: "stack-groups";
  categories: readonly string[];
  groups: readonly { name: string; stacks: readonly Series[] }[];
  /**
   * Which of the two gets its own hue: every group, with its stacks in lighter and darker shades of it, or every
   * stack, with the first group paler than the rest.
   */
  colourBy: "group" | "stack";
  /** Theme palette positions, one per group or stack. */
  hues: readonly number[];
}

/** Shapes several builders read, told apart by `kind`. A builder that draws one demo may read a shape of its own. */
export type RealData = Categorical | StackGroups;

/** A dataset as a builder draws it: real data, or generated sample data in the same shape. */
export interface Dataset<D = RealData> {
  copy: Copy;
  data: D;
}

/** A real dataset: its values, its title and source line, and every page that confirms it. */
export interface Real<D = unknown> extends Dataset<D> {
  copy: RealCopy;
  /** At least two independent pages. */
  sources: readonly Source[];
  /** One or two sentences a reader needs, such as how a value was measured. */
  note?: string;
}
