/** Loose readers for FusionCharts data sources, which carry numbers as strings. */
export type Raw = Record<string, unknown>;

export const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);

export const num = (v: unknown): number => Number(v ?? 0);

export const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v));

export const opt = (v: unknown): number | undefined => (v === undefined || v === "" ? undefined : Number(v));

/** A vertical line drawn among the categories or points (`vLine` true), which is not a category itself. */
export const isVLine = (d: Raw): boolean => ["true", "1"].includes(str(attr(d, "vLine")).toLowerCase());

/** A label on one line, for drawers that print it so: its line breaks ({br} or <br>) become spaces. */
export const labelText = (v: unknown): string => str(v).replace(/\{br\}|<br\s*\/?>/gi, " ");

/** Category labels, leaving out the vertical lines listed among them. */
export const labels = (ds: Raw): string[] =>
  list(list(ds.categories)[0]?.category)
    .filter((c) => !isVLine(c))
    .map((c) => str(c.label));

/** A colour the chart sets itself, drawn as is; anything that is not a hex colour gets the fallback. */
export function paint(c: unknown, fallback: string): string {
  const hex = str(c).replace(/^#?/, "#");
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback;
}

/** An attribute by name, matched without regard to case as FusionCharts does (`includeInLegend` or `includeinlegend`). */
export function attr(o: Raw | undefined, name: string): unknown {
  if (!o) return undefined;
  if (name in o) return o[name];
  const lower = name.toLowerCase();
  const key = Object.keys(o).find((k) => k.toLowerCase() === lower);
  return key === undefined ? undefined : o[key];
}

/**
 * A helper series the chart draws but nobody sees: fully transparent (`alpha` 0 on the series or on every point), or
 * switched off (`visible` 0). Waterfalls, streamgraphs and floating bars stack on such a series; a thumbnail keeps it
 * in the stack but neither paints it nor lists it in the legend.
 */
export function isHidden(set: Raw): boolean {
  if (str(attr(set, "visible")) === "0" || str(attr(set, "alpha")) === "0") return true;
  const points = list(set.data).filter((d) => d.value !== undefined && d.value !== "");
  return points.length > 0 && points.every((d) => str(attr(d, "alpha")) === "0");
}

/** Whether the legend lists a series: not when it opts out (`includeInLegend` 0) or is hidden. */
export const inLegend = (set: Raw): boolean => str(attr(set, "includeInLegend")) !== "0" && !isHidden(set);
