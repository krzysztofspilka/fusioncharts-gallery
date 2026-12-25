export type Pack =
  | "charts"
  | "powercharts"
  | "widgets"
  | "treemap"
  | "zoomline"
  | "zoomscatter"
  | "gantt"
  | "timeseries"
  | "maps"
  | "overlappedbar2d"
  | "overlappedcolumn2d"
  | "msstackedcolumn2dsplinedy";

interface BestFor {
  intro: string;
  points: string[];
}

export interface ChartMeta {
  slug: string;
  title: string;
  type: string;
  packs: Pack[];
  variant?: string;
  blurb: string;
  tags: string[];
  /**
   * A demo of a chart FusionCharts has no type for, listed under Custom. Its label, the "custom" tag and "(custom
   * example)" in the page title all come from this flag. Without `builtFrom` it is drawn with annotations; with
   * `builtFrom` it is that chart type with calculated positions.
   */
  custom?: boolean;
  /** Slugs to list under Related charts, in order. Without it, the demo's own section comes first. */
  related?: string[];
  /** FusionCharts type whose glyph stands for this demo, when its own type's glyph would mislead. */
  icon?: string;
  /** Needs a taller box than the usual 16:9, for charts with stacked panels. */
  tall?: boolean;
  /** Builder module loaded only when the demo opens, which keeps its data and geometry out of the main bundle. */
  family?: "stock" | "creative" | "globe" | "hierarchy" | "voronoi" | "shapes" | "market" | "heatmaps" | "pictorial";
  /** FusionCharts type the demo is built from when it shows a chart FusionCharts has no type for; ends the description on its page. */
  builtFrom?: string;
  /** Width over height the chart keeps at every size, for drawings that distort when stretched. */
  ratio?: number;
  /** Shape of the chart box on phones (a CSS aspect ratio such as "3/4"), for charts that need more height there. */
  phoneAspect?: string;
  /** Shape of the chart box from small screens up (a CSS aspect ratio such as "1/1"), for charts taller than `tall` gives. */
  aspect?: string;
  /** Narrowest width in pixels the chart reads at; narrower screens keep this width and scroll the chart sideways. */
  minWidth?: number;
  /** Several small charts in a grid: the frame is named as a group, so the name of each chart reaches screen readers. */
  grid?: boolean;
}

export interface ChartContent {
  description: string;
  bestFor: BestFor;
}

export interface ChartGroup {
  id: string;
  label: string;
  /** A line under the section heading in the overview. */
  note?: string;
  /** The top-menu category the section belongs to: Stock has its own page and sidebar; the rest are Charts. */
  category?: "stock";
  items: ChartMeta[];
}
