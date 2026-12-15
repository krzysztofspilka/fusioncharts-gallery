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

export interface BestFor {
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
}

export interface ChartContent {
  description: string;
  bestFor: BestFor;
}

export interface ChartGroup {
  id: string;
  label: string;
  items: ChartMeta[];
}
