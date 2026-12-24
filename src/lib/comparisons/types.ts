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

/** The groups the comparison table is split into, in the order they show. Their names live in `rows.ts`. */
export type RowGroup = "licensing" | "features" | "adoption" | "maturity";

/** The rows each library's file fills in by hand, from the pages its sources name. */
type ResearchedKey =
  // Licensing
  | "licence"
  | "cost"
  // Features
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
  // Adoption
  | "since"
  | "maker"
  // Enterprise maturity
  | "support"
  | "extendedSupport"
  | "securityFixes"
  | "consulting"
  | "largeData"
  | "size"
  | "hosting";

/** The rows counted from GitHub, npm and PyPI by `scripts/comparison-stats.mjs`, which writes `stats.gen.ts`. */
export type StatKey = "stars" | "downloads" | "releases";

/** Every row of the comparison. */
export type RowKey = ResearchedKey | StatKey;

/** Whether a company sells licenses for it, open-core included, or it is free: open source, or free to use. */
export type LibraryKind = "commercial" | "open";

/** Where a library's numbers are counted. */
interface Packages {
  /** The npm packages whose weekly downloads add up to the library's, the main one first. Its releases are the first one's. */
  npm?: readonly string[];
  /** The PyPI package of a Python library, counted instead of npm. */
  pypi?: string;
  /** The GitHub repo that holds the library's source code, as owner/name. Leave it out when the code isn't public. */
  github?: string;
}

/** A charting library as its file in `libraries/` writes it. The counted rows join it in `index.ts`. */
export interface LibraryEntry {
  /** The address part, such as "chart-js". */
  slug: string;
  /** The name as its makers write it, such as "Chart.js". */
  name: string;
  /** What it is, in 40 characters or fewer. */
  tagline: string;
  kind: LibraryKind;
  website: string;
  repo?: string;
  /** The square logo under `public/`, such as "/brand/libraries/chart-js.webp". */
  logo: string;
  /** The logo is a wordmark four times as wide as it is tall, as the library has no square mark. Its tile draws it wide. */
  logoWide?: boolean;
  /**
   * The opening of its comparison page, two or three short sentences: "We compare FusionCharts with Highcharts." Then
   * what the two share, and that they differ where it matters. Warm to both, never against FusionCharts.
   */
  intro: string;
  packages: Packages;
  /** The page that lists its releases and what changed in each. */
  changelog: string;
  facts: Record<ResearchedKey, Fact>;
  /**
   * A hand-written answer for a counted row, where the count alone would mislead: stars on a repo that holds only
   * builds, say. It replaces the count, so say what the number would and wouldn't show.
   */
  statFacts?: Partial<Record<StatKey, Fact>>;
  /** One sentence of context added under a counted row, such as which packages the downloads add up. */
  statNotes?: Partial<Record<StatKey, string>>;
  /** Where the library is strongest: three or four short points, each one sentence. */
  strengths: readonly string[];
  /** When FusionCharts is the better fit: two or three short points, each one sentence. Empty for FusionCharts itself. */
  fusionFits: readonly string[];
  /** The date the facts were last checked, as YYYY-MM-DD. */
  checked: string;
}

/** A library as the pages show it, every row filled in. */
export interface Library extends Omit<LibraryEntry, "facts" | "statFacts" | "statNotes"> {
  facts: Record<RowKey, Fact>;
}
