import type { DataTable } from "@/lib/builders/shared";
import { COLUMN_BAR } from "@/lib/real-data/column-bar";
import { INTERACTIVE } from "@/lib/real-data/interactive";
import { LINE_AREA } from "@/lib/real-data/line-area";
import { RELATIONSHIP } from "@/lib/real-data/relationship";
import { SCROLL } from "@/lib/real-data/scroll";
import type { Categorical, Copy, Dataset, Real, RealCopy, RealData, Series, Source } from "@/lib/real-data/types";

export type { Categorical, Copy, Dataset, Real, RealData, Source } from "@/lib/real-data/types";

/**
 * Real datasets by slug, for the groups whose builders load with every demo page. A group drawn only by lazy builder
 * families stays out of this list: its builders import its module, so its data loads with them.
 */
const REAL: Readonly<Record<string, Real>> = {
  ...COLUMN_BAR,
  ...LINE_AREA,
  ...RELATIONSHIP,
  ...INTERACTIVE,
  ...SCROLL,
};

type Kind = RealData["kind"];
type Of<K extends Kind> = Extract<RealData, { kind: K }>;

const kindOf = (data: unknown): string | undefined =>
  typeof data === "object" && data !== null && "kind" in data ? String((data as { kind: unknown }).kind) : undefined;

/**
 * A demo's real dataset of one shared shape, or undefined when the demo still draws generated data. Data of another
 * shape is a mistake in the data module, so it throws rather than draw the wrong chart.
 */
export function realData<K extends Kind>(slug: string, kind: K): Real<Of<K>> | undefined {
  const set = REAL[slug];
  if (!set) return undefined;
  if (kindOf(set.data) !== kind) throw new Error(`Real data for "${slug}" is "${kindOf(set.data)}", but its builder reads "${kind}"`);
  return set as Real<Of<K>>;
}

/** A demo's real dataset, for builders that draw only real data. */
export function needReal<K extends Kind>(slug: string, kind: K): Real<Of<K>> {
  const set = realData(slug, kind);
  if (!set) throw new Error(`No real data for "${slug}"`);
  return set;
}

/** Generated values in the shape real data has, so a builder that draws both keeps one code path. */
export const sample = <D extends RealData>(copy: Copy, data: D): Dataset<D> => ({ copy, data });

const isReal = (set: Dataset<unknown>): set is Real => "sources" in set;

/** The line naming a real chart's sources. The chart's card prints it under the chart, not under the title. */
export const sourceLine = (copy: RealCopy): string => `Source: ${copy.source.join(" and ")}`;

/**
 * The copy as FusionCharts attributes: the title and source line of real data, the axis names, and the unit of every
 * value. Number scaling is off unless the copy asks for it, so values keep their precision. Charts that print shares
 * rather than the values, such as 100% stacked columns, leave the unit out with `units: false`.
 */
export function copyAttrs(copy: Copy | RealCopy, units = true): Record<string, string> {
  const range = copy.range;
  return {
    ...("caption" in copy
      ? {
          caption: copy.caption,
          captionFontSize: "15",
          subCaptionFontSize: "12",
          captionFontBold: "1",
          subCaptionFontBold: "0",
          alignCaptionWithCanvas: "0",
          captionPadding: "14",
        }
      : {}),
    ...(copy.xAxis ? { xAxisName: copy.xAxis } : {}),
    ...(copy.yAxis ? { yAxisName: copy.yAxis } : {}),
    ...(units && copy.prefix ? { numberPrefix: copy.prefix } : {}),
    ...(units && copy.suffix ? { numberSuffix: copy.suffix } : {}),
    formatNumberScale: copy.scale ? "1" : "0",
    ...(range ? { yAxisMinValue: String(range.min), yAxisMaxValue: String(range.max) } : {}),
    ...(range?.steps ? { numDivLines: String(range.steps - 1), adjustDiv: "0" } : {}),
  };
}

/** A value with its unit, as the data summary prints it, such as "8,849 m". A missing value prints as a dash. */
export const unitText =
  (copy: Copy) =>
  (n: number | null): string =>
    n === null ? "–" : `${n < 0 ? "-" : ""}${copy.prefix ?? ""}${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 3 })}${copy.suffix ?? ""}`;

/** The tooltip of one value: its category in bold, the category's detail, then the value, named when there are several series. */
function tooltip(set: Real<Categorical>, i: number, series: Series, fmt = unitText(set.copy)): string {
  const { categories, detail } = set.data;
  const value = fmt(series.values[i]);
  return [
    `<b>${categories[i]}</b>`,
    ...(detail ? [`${detail.head}: ${detail.values[i]}`] : []),
    set.data.series.length > 1 ? `${series.name}: ${value}` : value,
  ].join("<br/>");
}

/**
 * One data point per category of a single-series dataset, for charts such as column2d. A category with a detail gets
 * a tooltip that names it, and `extra` adds attributes of a builder's own, such as a colour.
 */
export function points(set: Real<Categorical>, extra: (v: number | null, i: number) => Record<string, string> = () => ({})) {
  const { categories, series, detail } = set.data;
  return categories.map((label, i) => {
    const v = series[0].values[i];
    return { label, ...(v === null ? {} : { value: String(v) }), ...(detail ? { toolText: tooltip(set, i, series[0]) } : {}), ...extra(v, i) };
  });
}

/** The data summary of a categorical dataset: one row per category, with its detail and one column per series. */
export function categoricalTable(set: Real<Categorical>, fmt = unitText(set.copy)): DataTable {
  const { categories, series, detail } = set.data;
  return {
    caption: `${set.copy.caption}.`,
    head: [set.copy.category ?? set.copy.xAxis ?? "Category", ...(detail ? [detail.head] : []), ...series.map((s) => s.name)],
    rows: categories.map((c, i) => [c, ...(detail ? [detail.values[i]] : []), ...series.map((s) => fmt(s.values[i]))]),
  };
}

/** The sources and note of a real dataset, for the demo page; nothing for generated data. */
export function cited(set: Dataset<unknown>): { sources?: readonly Source[]; note?: string; source?: string } {
  if (!isReal(set)) return {};
  return { sources: set.sources, source: sourceLine(set.copy), ...(set.note ? { note: set.note } : {}) };
}

/** Labels that sit under a country code as part of its public suffix, as in gov.uk or com.au. */
const SECOND_LEVEL = new Set(["ac", "co", "com", "edu", "gc", "go", "gob", "gouv", "gov", "govt", "gv", "me", "mil", "ne", "net", "nic", "or", "org", "res"]);

/** Hosts where each subdomain has its own owner, as on GitHub Pages. */
const SHARED_HOSTS = new Set(["github.io", "gitlab.io"]);

/**
 * The site a URL belongs to: its registrable domain. So science.nasa.gov and nssdc.gsfc.nasa.gov are both nasa.gov,
 * while metoffice.gov.uk and ons.gov.uk stay apart. Tests use it to check that two sources come from two sites.
 */
export function siteOf(url: string): string {
  const labels = new URL(url).hostname.toLowerCase().replace(/\.$/, "").split(".");
  const [second = "", top = ""] = labels.slice(-2);
  const longSuffix = (top.length === 2 && SECOND_LEVEL.has(second)) || SHARED_HOSTS.has(`${second}.${top}`);
  return labels.slice(longSuffix ? -3 : -2).join(".");
}
