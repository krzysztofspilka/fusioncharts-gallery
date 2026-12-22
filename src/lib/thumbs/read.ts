import { ACCENT, AMBER, BLUE, BRAND, CORAL, GREEN } from "@/lib/thumbs/svg";

/** Loose readers for FusionCharts data sources, which carry numbers as strings. */
export type Raw = Record<string, unknown>;

export const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);

export const num = (v: unknown): number => Number(v ?? 0);

export const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v));

export const opt = (v: unknown): number | undefined => (v === undefined || v === "" ? undefined : Number(v));

export const labels = (ds: Raw): string[] => list(list(ds.categories)[0]?.category).map((c) => str(c.label));

/** The charts' data palette, mapped onto the thumbnail palette. */
const PAINT: Record<string, string> = {
  "#6d4bff": BRAND,
  "#28d9c5": ACCENT,
  "#5b8def": BLUE,
  "#f5a623": AMBER,
  "#ff6b9d": CORAL,
  "#9b6dff": BRAND,
  "#3dd68c": GREEN,
  "#ff7a59": CORAL,
};

export function paint(c: unknown, fallback: string): string {
  const hex = str(c).toLowerCase();
  if (!hex) return fallback;
  return PAINT[hex.startsWith("#") ? hex : `#${hex}`] ?? fallback;
}
