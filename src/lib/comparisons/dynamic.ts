import { RIVALS } from "@/lib/comparisons";

/**
 * Dynamic Comparison: FusionCharts in the first column, then any libraries the reader adds, row by row. The choice lives
 * in the address, `?with=highcharts,echarts`, so a comparison can be shared.
 */

export const DYNAMIC_TITLE = "Dynamic Comparison";
/** Under the heading. */
export const DYNAMIC_TAGLINE = "Compare chart libraries with each other, head to head";
/** On its tile in the overview, and in its description. */
export const DYNAMIC_PITCH = "Pick the libraries on your shortlist and see them beside FusionCharts, row by row.";

/** The address parameter that holds the libraries. */
export const DYNAMIC_PARAM = "with";

/** What Dynamic Comparison shows before the reader picks, beside FusionCharts. */
export const DYNAMIC_DEFAULT: readonly string[] = ["highcharts", "echarts"];

const known = new Set(RIVALS.map((l) => l.slug));

/** The slugs in an address's `with` parameter that name a library, each once, in order; the default when there is none. */
export function parseDynamic(value: string | null): string[] {
  if (value === null) return [...DYNAMIC_DEFAULT];
  return [...new Set(value.split(",").map((s) => s.trim().toLowerCase()))].filter((s) => known.has(s));
}
