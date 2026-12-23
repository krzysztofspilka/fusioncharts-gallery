/** The size of chart text on a dashboard, in px. */
const SIZE = 13;

/**
 * FusionCharts type sizes for every chart on a dashboard: 13 px for axis labels, values, legends and the text outside
 * the canvas, the smallest a reader takes in at a glance. Spread it into a chart's options after the skin, as
 * `chart: { ...chartSkin(mode), ...DASH_CHART_TEXT, ... }`. `LiveChart` and `TimeSeriesChart` raise smaller text
 * to this size on their own, so it is the floor whatever a builder sets.
 */
export const DASH_CHART_TEXT = {
  baseFontSize: "13",
  outCnvBaseFontSize: "13",
  labelFontSize: "13",
  valueFontSize: "13",
  legendItemFontSize: "13",
  yAxisValueFontSize: "13",
  xAxisNameFontSize: "13",
  yAxisNameFontSize: "13",
} as const satisfies Record<string, string>;

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The data source with every `DASH_CHART_TEXT` size it leaves out or sets below 13 px raised to 13 px. Larger sizes
 * stay. Maps keep their own sizes: their labels sit inside shapes of a fixed size.
 */
export function withChartText<T>(dataSource: T, type: string): T {
  if (!isObject(dataSource) || type.toLowerCase().startsWith("maps/")) return dataSource;
  const chart = isObject(dataSource.chart) ? dataSource.chart : {};
  let raised: Json | null = null;
  for (const [key, size] of Object.entries(DASH_CHART_TEXT)) {
    const own = Number(chart[key]);
    if (chart[key] === undefined || !Number.isFinite(own) || own < SIZE) (raised ??= {})[key] = size;
  }
  return raised ? ({ ...dataSource, chart: { ...chart, ...raised } } as T) : dataSource;
}

/** A FusionTime `font-size`, as a number or "11px", raised to 13 px, in the form it came in. */
function raiseFontSize(value: unknown): unknown {
  const px = typeof value === "number" ? value : typeof value === "string" ? parseFloat(value) : NaN;
  if (!Number.isFinite(px) || px >= SIZE) return value;
  return typeof value === "number" ? SIZE : `${SIZE}px`;
}

/** Copies `value` with every `font-size` below 13 px raised. Only plain objects and arrays are walked. */
function raiseTimeText(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(raiseTimeText);
  if (!isObject(value) || Object.getPrototypeOf(value) !== Object.prototype) return value;
  const out: Json = {};
  for (const [key, inner] of Object.entries(value)) out[key] = key === "font-size" ? raiseFontSize(inner) : raiseTimeText(inner);
  return out;
}

/**
 * A FusionTime data source with its text at 13 px or more: the base text style (`chart.style.text`), which axis labels
 * and legends inherit, and every `font-size` the builder set below that. The DataTable in `data` is left as it is.
 */
export function withTimeText<T>(dataSource: T): T {
  if (!isObject(dataSource)) return dataSource;
  const out: Json = {};
  for (const [key, inner] of Object.entries(dataSource)) out[key] = key === "data" ? inner : raiseTimeText(inner);
  const chart = isObject(out.chart) ? out.chart : {};
  const style = isObject(chart.style) ? chart.style : {};
  const text = isObject(style.text) ? style.text : {};
  out.chart = { ...chart, style: { ...style, text: { ...text, "font-size": text["font-size"] === undefined ? `${SIZE}px` : raiseFontSize(text["font-size"]) } } };
  return out as T;
}
