/**
 * Pure FusionCharts dataSource builders for E-commerce Live Ops. No React, no state:
 * every builder takes plain numbers already converted to the chosen currency.
 */
import { chartSkin, type ChartMode } from "@/lib/skins";
import type { Status } from "@/components/dashboards/kit";
import { statusHex } from "@/components/dashboards/kit";

export type Currency = "USD" | "EUR";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

export const BRAND_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#28d9c5", "#f5a623", "#ff6b9d", "#5b8def", "#ff8a5c"],
  light: ["#6d4bff", "#0f9e8e", "#c97c08", "#d63d72", "#3d6fd8", "#d9562f"],
};

export const PROVIDER_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#28d9c5", "#5b8def", "#f5a623", "#ff6b9d"],
  light: ["#6d4bff", "#0f9e8e", "#3d6fd8", "#c97c08", "#d63d72"],
};

export const STAGE_COLORS: Record<ChartMode, string[]> = {
  dark: ["#f5a623", "#8a6cff", "#5b8def", "#28d9c5"],
  light: ["#d98a0b", "#6d4bff", "#3d6fd8", "#0f9e8e"],
};

export const C = {
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  surface: { dark: "#14161d", light: "#ffffff" },
  grid: { dark: "#262a35", light: "#e7eaf1" },
  land: { dark: "#262b38", light: "#e3e7ef" },
  violet: { dark: "#8a6cff", light: "#6d4bff" },
  teal: { dark: "#28d9c5", light: "#0f9e8e" },
  blue: { dark: "#5b8def", light: "#3d6fd8" },
} as const;

/** Heat map bands for GMV as a share of today's target. Text stays readable on each. */
export const HEAT_BANDS: { min: number; max: number; label: string; color: Record<ChartMode, string> }[] = [
  { min: 0, max: 60, label: "Under 60%", color: { dark: "#2a2740", light: "#f1eff8" } },
  { min: 60, max: 80, label: "60 to 80%", color: { dark: "#3f3480", light: "#dcd3fb" } },
  { min: 80, max: 100, label: "80 to 100%", color: { dark: "#6a4ee0", light: "#ae9bf6" } },
  { min: 100, max: 1000, label: "Target hit", color: { dark: "#16804f", light: "#8fdcb3" } },
];

const sym = (cur: Currency) => (cur === "EUR" ? "€" : "$");

/** Money with a compact unit: $41.2M, €214k, $86.40. */
export function money(v: number, cur: Currency, small = false): string {
  const s = sym(cur);
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (small && a < 1000) return `${sign}${s}${a.toFixed(2)}`;
  if (a >= 1e9) return `${sign}${s}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}${s}${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}${s}${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}k`;
  return `${sign}${s}${Math.round(a)}`;
}

const scale = { formatNumberScale: "1", numberScaleValue: "1000,1000,1000", numberScaleUnit: "k,M,B" };

function base(mode: ChartMode, extra: Record<string, string> = {}) {
  return { ...chartSkin(mode), baseFont: FONT, animation: "0", ...extra };
}

// ---------------------------------------------------------------- sales stream (FusionTime)

export const STREAM_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Brand", type: "string" },
  { name: "Sales", type: "number" },
  { name: "Last year", type: "number" },
  { name: "Ref", type: "string" },
];

export const LY_NAME = "Same minute last year";

export interface StreamOptions {
  mode: ChartMode;
  cur: Currency;
  colors: string[];
  from: string;
  to: string;
  marker: { at: string; label: string } | null;
  narrow: boolean;
}

export function streamSource(table: unknown, o: StreamOptions) {
  const { mode } = o;
  const text = { "font-family": FONT, fill: C.muted[mode], "font-size": "11px" };
  const ink = C.ink[mode];
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: o.colors.join(","),
      animation: "0",
      style: {
        background: { fill: C.surface[mode] },
        canvas: { fill: C.surface[mode], stroke: C.grid[mode], "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    series: "Brand",
    navigator: { enabled: 0 },
    extensions: { customrangeselector: { enabled: "0" }, standardrangeselector: { enabled: "0" } },
    legend: { enabled: 0 },
    crossline: { style: { line: { stroke: C.violet[mode], opacity: 0.5 } } },
    xAxis: {
      plot: "Time",
      outputTimeFormat: { year: "%Y", month: "%b", day: "%a %-d", hour: "%H:%M", minute: "%H:%M" },
      initialInterval: { from: o.from, to: o.to },
      timemarker: o.marker
        ? [
            {
              start: o.marker.at,
              label: o.marker.label,
              timeFormat: "%Y-%m-%d %H:%M",
              type: "full",
              style: {
                marker: { fill: statusHex("normal", mode), stroke: statusHex("normal", mode), opacity: 0.9, "stroke-width": 2 },
                "marker:hover": { fill: statusHex("normal", mode), stroke: statusHex("normal", mode), opacity: 1, "stroke-width": 2 },
                "marker-line": { stroke: statusHex("normal", mode), opacity: 0.9, "stroke-width": 2 },
                "marker-line:hover": { stroke: statusHex("normal", mode), opacity: 1, "stroke-width": 2 },
                text: { ...text, fill: ink, "font-weight": 600 },
              },
            },
          ]
        : [],
      style: { "tick-text": text, "tick-mark": { stroke: C.grid[mode] } },
    },
    yAxis: [
      {
        plot: [
          { value: "Sales", type: "area", aggregation: "Average", style: { area: { "fill-opacity": 0.82 }, "plot.null": { "fill-opacity": 0 } } },
          {
            value: "Last year",
            type: "line",
            group: "Ref",
            aggregation: "Average",
            style: { line: { stroke: ink, "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.85 } },
          },
        ],
        title: "",
        format: { prefix: sym(o.cur) },
        style: { "tick-text": text },
      },
    ],
    tooltip: {
      outputTimeFormat: { minute: "%a %-d %b, %H:%M" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: mode === "dark" ? "#c2c8d6" : "#d5dae4" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

// ---------------------------------------------------------------- order map

export interface MapPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  value: number;
  text: string;
  selected: boolean;
  live: boolean;
}

export function mapSource(points: MapPoint[], mode: ChartMode) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLabels: "0",
      showLegend: "0",
      entityFillColor: C.land[mode],
      entityFillHoverColor: C.land[mode],
      nullEntityColor: C.land[mode],
      nullEntityAlpha: "100",
      showEntityHoverEffect: "0",
      showEntityToolTip: "0",
      entityBorderColor: C.surface[mode],
      entityBorderThickness: "0.6",
      showMarkerLabels: "0",
      markerFillAlpha: "88",
      markerBorderThickness: "1.5",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      baseFont: FONT,
    },
    data: [],
    markers: {
      items: points.map((p) => ({
        id: p.id,
        shapeid: "circle",
        x: p.x.toFixed(1),
        y: p.y.toFixed(1),
        radius: (3 + 11 * Math.sqrt(p.value / max)).toFixed(1),
        fillcolor: p.live ? C.teal[mode] : C.blue[mode],
        bordercolor: p.selected ? C.ink[mode] : C.surface[mode],
        borderthickness: p.selected ? "2.5" : "1.2",
        tooltext: `<b>${p.name}</b>{br}${p.text}`,
      })),
    },
  };
}

// ---------------------------------------------------------------- brand × storefront grid

export function heatSource(
  rows: { id: string; label: string }[],
  cols: { id: string; label: string }[],
  pct: number[][],
  tips: string[][],
  pick: { row: number | null; col: number | null },
  mode: ChartMode,
  narrow: boolean,
) {
  return {
    chart: {
      ...base(mode),
      showLegend: "0",
      showValues: narrow ? "0" : "1",
      valueFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      valueFontSize: "10",
      xAxisPosition: "top",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "2",
      showPlotBorder: "1",
      plotBorderAlpha: "100",
      labelFontSize: narrow ? "10" : "11",
      canvasPadding: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      valueFontBold: "1",
      showHoverEffect: "1",
      plotHoverEffect: "1",
    },
    rows: { row: rows.map((r, i) => ({ id: r.id, label: pick.row === i ? `▸ ${r.label}` : r.label })) },
    columns: { column: cols.map((c, j) => ({ id: c.id, label: pick.col === j ? `▾${c.label}` : c.label })) },
    dataset: [
      {
        data: rows.flatMap((r, i) =>
          cols.map((c, j) => {
            const dim = (pick.row !== null && pick.row !== i) || (pick.col !== null && pick.col !== j);
            return {
              rowid: r.id,
              columnid: c.id,
              value: pct[i][j].toFixed(1),
              displayValue: `${Math.round(pct[i][j])}`,
              toolText: tips[i][j],
              alpha: dim ? "35" : "100",
            };
          }),
        ),
      },
    ],
    colorrange: {
      gradient: "0",
      color: HEAT_BANDS.map((b) => ({ code: b.color[mode], minvalue: String(b.min), maxvalue: String(b.max), label: b.label })),
    },
  };
}

// ---------------------------------------------------------------- funnel

export function funnelSource(stages: { label: string; value: number; display: string; tip: string }[], mode: ChartMode, narrow: boolean) {
  const shades = mode === "dark" ? ["#b9a8ff", "#9f88ff", "#8a6cff", "#7354f0", "#28d9c5"] : ["#9b85f5", "#8366f2", "#6d4bff", "#5634e8", "#0f9e8e"];
  return {
    chart: {
      ...base(mode),
      chartBottomMargin: "30",
      showLegend: "0",
      is2D: "1",
      isHollow: "0",
      streamlinedData: "1",
      useSameSlantAngle: "0",
      showLabels: "1",
      showValues: "1",
      showPercentValues: "0",
      labelDistance: narrow ? "4" : "8",
      enableSmartLabels: "1",
      labelFontSize: "10",
      labelFontColor: C.muted[mode],
      valueFontColor: C.ink[mode],
      plotFillAlpha: "92",
      showPlotBorder: "1",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "2",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      plotToolText: "$label",
    },
    // Drawn on a compressed scale (value to the power 0.3) so the late stages stay visible; labels carry the real numbers.
    data: stages.map((s, i) => ({ label: s.label, value: Math.max(1, s.value ** 0.3).toFixed(3), color: shades[i], toolText: s.tip, displayValue: s.display })),
  };
}

// ---------------------------------------------------------------- hero products (Pareto)

export interface ParetoItem {
  label: string;
  value: number;
  status: Status;
  tip: string;
}

export function paretoSource(items: ParetoItem[], mode: ChartMode, cur: Currency, narrow: boolean) {
  return {
    chart: {
      ...base(mode),
      ...scale,
      chartBottomMargin: "30",
      numberPrefix: sym(cur),
      showLegend: "0",
      showCumulativeLine: "1",
      lineColor: C.teal[mode],
      lineThickness: "2",
      anchorRadius: "2.5",
      anchorBgColor: C.teal[mode],
      anchorBorderColor: C.teal[mode],
      showLineValues: "0",
      sNumberSuffix: "%",
      showSecondaryLimits: "1",
      showDivLineSecondaryValue: "1",
      showLabels: narrow ? "0" : "1",
      labelDisplay: "rotate",
      slantLabel: "1",
      labelFontSize: "10",
      maxLabelHeight: "92",
      plotSpacePercent: "28",
      plotToolText: "$label",
    },
    data: items.map((it) => ({
      label: it.label,
      value: Math.round(it.value).toString(),
      color: it.status === "normal" ? C.violet[mode] : statusHex(it.status, mode),
      toolText: it.tip,
    })),
  };
}

// ---------------------------------------------------------------- stock risk (bubble)

export interface BubblePoint {
  k: number;
  x: number;
  y: number;
  z: number;
  tip: string;
}

export const COVER_MAX = 30;

export function bubbleSource(groups: { name: string; status: Status; points: BubblePoint[] }[], mode: ChartMode, selected: number | null) {
  const ticks = [0, 1, 3, 7, 14, 21, 30];
  return {
    chart: {
      ...base(mode),
      showLegend: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: String(COVER_MAX),
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      yNumberSuffix: "%",
      xAxisName: "Days of cover",
      yAxisName: "Sold this week",
      showXAxisLine: "0",
      drawQuadrant: "1",
      quadrantXVal: "7",
      quadrantYVal: "50",
      quadrantLineColor: C.muted[mode],
      quadrantLineAlpha: "40",
      quadrantLineThickness: "1",
      quadrantLineDashed: "1",
      quadrantLabelTL: "Restock first",
      quadrantLabelTR: "Selling well",
      quadrantLabelBL: "Thin and slow",
      quadrantLabelBR: "Overstocked",
      quadrantLabelFontColor: C.muted[mode],
      quadrantLabelFontSize: "11",
      bubbleScale: "0.6",
      negativeColor: C.muted[mode],
      plotFillAlpha: "70",
      showPlotBorder: "1",
      plotBorderAlpha: "90",
      plotBorderThickness: "1",
      use3DLighting: "0",
      plotToolText: "$name",
    },
    categories: [{ category: ticks.map((t) => ({ label: t === COVER_MAX ? `${t}+` : String(t), x: String(t), showVerticalLine: "0" })) }],
    dataset: groups.map((g) => ({
      seriesname: g.name,
      color: g.status === "normal" ? C.violet[mode] : statusHex(g.status, mode),
      plotBorderColor: g.status === "normal" ? C.violet[mode] : statusHex(g.status, mode),
      data: g.points.map((p) => ({
        x: p.x.toFixed(2),
        y: p.y.toFixed(1),
        z: Math.max(1, Math.round(p.z)).toString(),
        name: p.tip,
        ...(p.k === selected ? { alpha: "100", borderColor: C.ink[mode], borderThickness: "2.5" } : {}),
      })),
    })),
    vTrendlines: [
      {
        line: [
          {
            startValue: "0",
            endValue: "1",
            isTrendZone: "1",
            color: statusHex("watch", mode),
            alpha: mode === "dark" ? "14" : "12",
            displayValue: " ",
          },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------- payments

export interface DeclinePoint {
  label: string;
  values: number[];
}

export function declinesSource(points: DeclinePoint[], names: string[], mode: ChartMode, display: number) {
  return {
    chart: {
      ...base(mode),
      chartBottomMargin: "30",
      numDisplaySets: String(display),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      labelStep: String(Math.max(1, Math.round(display / 5))),
      yAxisMinValue: "0",
      numDivLines: "3",
      yAxisName: "",
      showToolTip: "1",
      decimals: "1",
      plotToolText: "$seriesName: $value declines a minute at $label",
    },
    categories: [{ category: points.map((p) => ({ label: p.label })) }],
    dataset: names.map((n, i) => ({
      seriesname: n,
      color: PROVIDER_COLORS[mode][i],
      data: points.map((p) => ({ value: p.values[i].toFixed(1) })),
    })),
  };
}

export const feedOf = (label: string, values: number[], digits = 0) => `&label=${label}&value=${values.map((v) => v.toFixed(digits)).join("|")}`;

// ---------------------------------------------------------------- marketing

export function marketingSource(rows: { name: string; short: string; spend: number; roas: number }[], mode: ChartMode, cur: Currency, narrow: boolean) {
  return {
    chart: {
      ...base(mode),
      ...scale,
      chartBottomMargin: "30",
      numberPrefix: sym(cur),
      sNumberSuffix: "×",
      sDecimals: "0",
      sYAxisMinValue: "0",
      pYAxisName: "",
      sYAxisName: "",
      numDivLines: "3",
      showLegend: "0",
      plotSpacePercent: "40",
      labelFontSize: "11",
      lineThickness: "2",
      anchorRadius: "3.5",
      anchorBgColor: C.teal[mode],
      anchorBorderColor: C.surface[mode],
      anchorBorderThickness: "1.5",
      labelDisplay: "auto",
    },
    categories: [{ category: rows.map((r) => ({ label: narrow ? r.short : r.name })) }],
    dataset: [
      { seriesname: "Spend", color: C.violet[mode], data: rows.map((r) => ({ value: Math.round(r.spend).toString(), toolText: `${r.name}: ${money(r.spend, cur)} spent today` })) },
      {
        seriesname: "Return on ad spend",
        renderAs: "line",
        parentYAxis: "S",
        color: C.teal[mode],
        data: rows.map((r) => ({ value: r.roas.toFixed(2), toolText: `${r.name}: ${r.roas.toFixed(1)}× return on spend` })),
      },
    ],
  };
}

// ---------------------------------------------------------------- fulfilment

export const STAGES = ["Waiting to pick", "Waiting to pack", "Waiting for carrier", "Shipped in the last hour"];

export function fulfilSource(rows: { name: string; stages: number[] }[], mode: ChartMode) {
  return {
    chart: {
      ...base(mode),
      ...scale,
      chartBottomMargin: "30",
      showLegend: "0",
      numDivLines: "3",
      plotSpacePercent: "34",
      labelFontSize: "11",
      showSum: "0",
      plotToolText: "$label, $seriesName: $dataValue orders",
    },
    categories: [{ category: rows.map((r) => ({ label: r.name })) }],
    dataset: STAGES.map((s, i) => ({
      seriesname: s,
      color: STAGE_COLORS[mode][i],
      data: rows.map((r) => ({ value: Math.round(r.stages[i]).toString() })),
    })),
  };
}

// ---------------------------------------------------------------- revenue bridge

export function bridgeSource(parts: { plan: number; traffic: number; conversion: number; aov: number }, mode: ChartMode, cur: Currency, narrow: boolean) {
  const step = (label: string, v: number, text: string) => ({
    label,
    value: Math.round(v).toString(),
    color: v >= 0 ? statusHex("normal", mode) : statusHex("critical", mode),
    displayValue: `${v >= 0 ? "+" : ""}${money(v, cur)}`,
    toolText: text,
  });
  return {
    chart: {
      ...base(mode),
      ...scale,
      chartBottomMargin: "30",
      numberPrefix: sym(cur),
      showValues: "1",
      valueFontColor: C.ink[mode],
      valueFontSize: "11",
      showSumAtEnd: "0",
      numVisiblePlot: "5",
      connectorColor: C.muted[mode],
      connectorAlpha: "60",
      connectorDashed: "1",
      numDivLines: "3",
      plotSpacePercent: "38",
      labelFontSize: "11",
    },
    data: [
      { label: "Plan", value: Math.round(parts.plan).toString(), color: C.blue[mode], displayValue: money(parts.plan, cur), toolText: `Plan to now: ${money(parts.plan, cur)}` },
      step("Traffic", parts.traffic, `More or fewer sessions than planned: ${money(parts.traffic, cur)}`),
      step(narrow ? "Convert" : "Conversion", parts.conversion, `Conversion against plan: ${money(parts.conversion, cur)}`),
      step(narrow ? "AOV" : "Order value", parts.aov, `Average order value against plan: ${money(parts.aov, cur)}`),
      {
        label: "Actual",
        isSum: "1",
        color: C.violet[mode],
        displayValue: money(parts.plan + parts.traffic + parts.conversion + parts.aov, cur),
        toolText: `Actual to now: ${money(parts.plan + parts.traffic + parts.conversion + parts.aov, cur)}`,
      },
    ],
  };
}

// ---------------------------------------------------------------- site performance

export interface SitePoint {
  label: string;
  p95: number;
  err: number;
}

export function siteSource(points: SitePoint[], mode: ChartMode, display: number) {
  return {
    chart: {
      ...base(mode),
      chartBottomMargin: "30",
      numDisplaySets: String(display),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      labelStep: String(Math.max(1, Math.round(display / 3))),
      pYAxisMinValue: "0",
      pYAxisMaxValue: "4",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "1.5",
      numDivLines: "3",
      pNumberSuffix: " s",
      sNumberSuffix: "%",
      pDecimals: "1",
      sDecimals: "1",
      forceDecimals: "1",
      pYAxisName: "",
      sYAxisName: "",
      plotToolText: "$seriesName $dataValue at $label",
    },
    categories: [{ category: points.map((p) => ({ label: p.label })) }],
    dataset: [
      { seriesname: "p95 page load", color: C.violet[mode], parentYAxis: "P", data: points.map((p) => ({ value: p.p95.toFixed(2) })) },
      { seriesname: "Error rate", color: C.teal[mode], parentYAxis: "S", data: points.map((p) => ({ value: p.err.toFixed(2) })) },
    ],
    trendlines: [
      {
        line: [{ startValue: "3", color: statusHex("watch", mode), thickness: "1.5", dashed: "1", dashLen: "4", dashGap: "3", displayValue: " ", parentYAxis: "P" }],
      },
    ],
  };
}
