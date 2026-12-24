import type { Source } from "@/lib/real-data/types";

/** One row of the comparison for one library: a short answer, and the pages that confirm it. */
export interface Fact {
  /** The short answer the table shows, such as "MIT" or "SVG and Canvas": 40 characters or fewer. */
  value: string;
  /** One plain sentence that qualifies the answer, where it needs one. */
  note?: string;
  /** Pages that confirm it, the library's own documentation first. */
  sources: readonly Source[];
}

/** The rows every comparison has, in the order they show. Their names and meanings live in `rows.ts`. */
export type RowKey =
  | "licence"
  | "cost"
  | "rendering"
  | "chartTypes"
  | "maps"
  | "stock"
  | "gantt"
  | "gauges"
  | "frameworks"
  | "typescript"
  | "accessibility"
  | "export"
  | "size";

/** A charting library, FusionCharts included, as the Comparisons section shows it. */
export interface Library {
  /** The address part, such as "chart-js". */
  slug: string;
  /** The name as its makers write it, such as "Chart.js". */
  name: string;
  /** What it is, in 40 characters or fewer. */
  tagline: string;
  website: string;
  repo?: string;
  /** Two or three short sentences: what the library is and who it suits. Plain and fair. */
  summary: string;
  facts: Record<RowKey, Fact>;
  /** Where the library is strongest: three or four short points, each one sentence. */
  strengths: readonly string[];
  /** When FusionCharts is the better fit: two or three short points, each one sentence. Empty for FusionCharts itself. */
  fusionFits: readonly string[];
  /** The date the facts were last checked, as YYYY-MM-DD. */
  checked: string;
}
