import { toneHex, type Tone } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  approvalOf,
  BAND,
  BUCKET,
  BUCKETS,
  CAPACITY,
  CATEGORIES,
  clockOf,
  REASONS,
  REGIONS,
  scoreHistogram,
  TARGET,
  THRESHOLDS,
  TICK_MS,
  WINDOW,
  type Net,
  type Sample,
  type ThresholdPoint,
} from "@/components/dashboards/PaymentsFraud.sim";

type Pair = Record<ChartMode, string>;

export const C: Record<"tps" | "approval" | "genuine" | "fraud" | "good" | "ink" | "surface", Pair> = {
  tps: { dark: "#8a6cff", light: "#6d4bff" },
  approval: { dark: "#28d9c5", light: "#0e9f90" },
  genuine: { dark: "#5b8def", light: "#3b6fd9" },
  fraud: { dark: "#ff6b9d", light: "#d93f75" },
  good: { dark: "#f5a623", light: "#d98a00" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  surface: { dark: "#14161d", light: "#ffffff" },
};

/** One colour per decline reason, in the order of `REASONS`. */
export const REASON_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5b8def", "#f5a623", "#ff6b9d", "#b9a8ff", "#28d9c5", "#7d8497"],
  light: ["#3b6fd9", "#d98a00", "#d93f75", "#8f74f0", "#0e9f90", "#9aa1b2"],
};

const hex = (c: string) => c.replace("#", "");
const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 2000) };
const labelEvery = (narrow: boolean) => (narrow ? 20 : 10);
const showLabel = (s: Sample, narrow: boolean) => (s.sec % labelEvery(narrow) === 0 ? "1" : "0");

/** Bottom margin that keeps the FusionCharts credit clear of the axis labels on a phone, where axis names are hidden. */
const LOGO_ROOM = "28";

function vlineFeed(s: Sample, mode: ChartMode, narrow: boolean): string {
  if (!s.marker) return "";
  const label = narrow ? "" : s.marker.text.replace(/[&|=]/g, " ");
  return `&vline=1&vLineLabel=${label}&vLineColor=${hex(toneHex(s.marker.tone, mode))}&vLineDashed=1&vLineThickness=1`;
}

function categories(samples: Sample[], mode: ChartMode, narrow: boolean) {
  return [
    {
      category: samples.flatMap((s) => [
        ...(s.marker ? [{ vline: "true", label: narrow ? "" : s.marker.text, color: toneHex(s.marker.tone, mode), dashed: "1", thickness: "1" }] : []),
        { label: clockOf(s.sec), showLabel: showLabel(s, narrow) },
      ]),
    },
  ];
}

function streamBase(mode: ChartMode, narrow: boolean) {
  return {
    ...chartSkin(mode),
    ...cadence,
    animation: "0",
    numDisplaySets: String(WINDOW),
    showRealTimeValue: "0",
    showLegend: "0",
    labelDisplay: "none",
    showLabels: "1",
    numDivLines: "3",
    xAxisName: narrow ? "" : `Last ${WINDOW} s`,
    xAxisNameFontSize: "11",
    chartLeftMargin: "2",
    chartRightMargin: "2",
    chartTopMargin: "12",
    chartBottomMargin: narrow ? LOGO_ROOM : "6",
    vLineLabelBgColor: C.surface[mode],
    showVLineLabelBorder: "0",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
  };
}

export function streamSource(net: Net, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      paletteColors: `${C.tps[mode]},${C.approval[mode]}`,
      pYAxisName: narrow ? "" : "Transactions / s",
      sYAxisName: narrow ? "" : "Approval rate",
      pYAxisNameFontColor: C.tps[mode],
      sYAxisNameFontColor: C.approval[mode],
      pYAxisNameFontSize: "11",
      sYAxisNameFontSize: "11",
      pYAxisMinValue: "0",
      pYAxisMaxValue: String(CAPACITY),
      sYAxisMinValue: "70",
      sYAxisMaxValue: "100",
      sNumberSuffix: "%",
      sDecimals: "1",
      lineThickness: "2",
      drawAnchors: "0",
      showToolTip: "1",
      plotToolText: "<b>$seriesName</b>{br}$label: $dataValue",
    },
    categories: categories(net.samples, mode, narrow),
    dataset: [
      { seriesname: "Transactions / s", color: C.tps[mode], data: net.samples.map((s) => ({ value: Math.round(s.attempts).toString() })) },
      { seriesname: "Approval rate", parentYAxis: "S", color: C.approval[mode], data: net.samples.map((s) => ({ value: approvalOf(s).toFixed(2) })) },
    ],
    trendlines: [
      {
        line: [
          {
            startValue: String(TARGET.approval),
            parentYAxis: "S",
            color: C.approval[mode],
            alpha: "60",
            dashed: "1",
            dashLen: "4",
            dashGap: "4",
            thickness: "1",
            displayValue: narrow ? " " : `Target ${TARGET.approval}%`,
            valueOnRight: "1",
          },
        ],
      },
    ],
  };
}

export function streamFeed(s: Sample, mode: ChartMode, narrow: boolean): string {
  return `&label=${clockOf(s.sec)}&showLabel=${showLabel(s, narrow)}&value=${Math.round(s.attempts)}|${approvalOf(s).toFixed(2)}${vlineFeed(s, mode, narrow)}`;
}

export function declinesSource(net: Net, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      yAxisName: narrow ? "" : "Declines / s",
      yAxisNameFontSize: "11",
      yAxisMinValue: "0",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      plotSpacePercent: "20",
      showToolTip: "1",
      plotToolText: "<b>$seriesName</b>{br}$label: $dataValue / s",
    },
    categories: categories(net.samples, mode, narrow),
    dataset: REASONS.map((name, i) => ({
      seriesname: name,
      color: REASON_COLORS[mode][i],
      data: net.samples.map((s) => ({ value: Math.round(s.reasons[i]).toString() })),
    })),
  };
}

export function declinesFeed(s: Sample, mode: ChartMode, narrow: boolean): string {
  return `&label=${clockOf(s.sec)}&showLabel=${showLabel(s, narrow)}&value=${s.reasons.map((v) => Math.round(v)).join("|")}${vlineFeed(s, mode, narrow)}`;
}

/** Score histogram on a log scale, with the block threshold and the 3-D Secure band marked. */
export function scoreSource(net: Net, mode: ChartMode, narrow: boolean) {
  const { genuine, fraud } = scoreHistogram(net);
  const { threshold, threeDS } = net.levers;
  const line = (label: string, tone: Tone) => ({ vline: "true", label, color: toneHex(tone, mode), dashed: "1", dashLen: "4", dashGap: "3", thickness: "2", labelPosition: "0", labelHAlign: "left" });
  const value = (v: number) => (v >= 1 ? Math.round(v).toString() : "");
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      logBase: "10",
      showLegend: "0",
      yAxisName: narrow ? "" : "Payments, last minute (log)",
      yAxisNameFontSize: "11",
      xAxisName: narrow ? "" : "Fraud score",
      chartBottomMargin: narrow ? LOGO_ROOM : "6",
      xAxisNameFontSize: "11",
      plotSpacePercent: "18",
      labelDisplay: "none",
      formatNumberScale: "1",
      numberScaleValue: "1000,1000",
      numberScaleUnit: "k,M",
      paletteColors: `${C.genuine[mode]},${C.fraud[mode]}`,
      vLineLabelBgColor: C.surface[mode],
      showVLineLabelBorder: "0",
      chartTopMargin: "18",
    },
    categories: [
      {
        category: Array.from({ length: BUCKETS }, (_, i) => {
          const from = i * BUCKET;
          const marks = [
            ...(threeDS && from === threshold - BAND ? [line(narrow ? "3DS" : "3-D Secure", "info")] : []),
            ...(from === threshold ? [line(narrow ? "Block" : `Block ${threshold}`, "bad")] : []),
          ];
          return [...marks, { label: String(from), showLabel: from % (narrow ? 200 : 100) === 0 ? "1" : "0", toolText: `${from} to ${from + BUCKET - 1}` }];
        }).flat(),
      },
    ],
    dataset: [
      { seriesname: "Genuine", color: C.genuine[mode], data: genuine.map((v, i) => ({ value: value(v), toolText: `<b>Genuine</b>{br}Score ${i * BUCKET} to ${i * BUCKET + BUCKET - 1}: ${Math.round(v).toLocaleString("en-US")}` })) },
      { seriesname: "Fraud", color: C.fraud[mode], data: fraud.map((v, i) => ({ value: value(v), toolText: `<b>Fraud</b>{br}Score ${i * BUCKET} to ${i * BUCKET + BUCKET - 1}: ${Math.round(v).toLocaleString("en-US")}` })) },
    ],
  };
}

/** Good customers declined (columns) against share of fraud stopped (line) for every threshold. */
export function tradeoffSource(points: ThresholdPoint[], threshold: number, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      pYAxisName: narrow ? "" : "Good customers declined / min",
      sYAxisName: narrow ? "" : "Fraud stopped",
      pYAxisNameFontColor: C.good[mode],
      sYAxisNameFontColor: C.fraud[mode],
      pYAxisNameFontSize: "11",
      sYAxisNameFontSize: "11",
      xAxisName: narrow ? "" : "Block threshold",
      chartBottomMargin: narrow ? LOGO_ROOM : "6",
      xAxisNameFontSize: "11",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "100",
      sNumberSuffix: "%",
      sDecimals: "0",
      pYAxisMinValue: "0",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      plotSpacePercent: "35",
      lineThickness: "2",
      drawAnchors: "1",
      anchorRadius: "4",
      anchorBorderThickness: "2",
      numDivLines: "3",
      chartTopMargin: "10",
    },
    categories: [{ category: THRESHOLDS.map((t) => ({ label: String(t) })) }],
    dataset: [
      {
        seriesname: "Good customers declined / min",
        color: C.good[mode],
        data: points.map((p) => ({
          value: Math.round(p.goodPerMin).toString(),
          alpha: p.threshold === threshold ? "100" : "38",
          toolText: `<b>Threshold ${p.threshold}</b>{br}${Math.round(p.goodPerMin).toLocaleString("en-US")} good customers declined a minute`,
        })),
      },
      {
        seriesname: "Fraud stopped",
        renderAs: "line",
        parentYAxis: "S",
        color: C.fraud[mode],
        anchorBgColor: C.surface[mode],
        anchorBorderColor: C.fraud[mode],
        data: points.map((p) => ({
          value: p.caught.toFixed(1),
          anchorBgColor: p.threshold === threshold ? C.fraud[mode] : C.surface[mode],
          anchorRadius: p.threshold === threshold ? "6" : "4",
          toolText: `<b>Threshold ${p.threshold}</b>{br}${p.caught.toFixed(0)}% of fraud stopped`,
        })),
      },
    ],
  };
}

// Calm blue while decline rates are normal, amber when a cell drifts, red when it breaks.
const HEAT: Record<ChartMode, { low: string; color: { code: string; maxValue: string }[] }> = {
  dark: {
    low: "#1f2a44",
    color: [
      { code: "#2c3d66", maxValue: "7" },
      { code: "#7a5a1c", maxValue: "14" },
      { code: "#b0354d", maxValue: "30" },
      { code: "#e5384c", maxValue: "100" },
    ],
  },
  light: {
    low: "#eef2fb",
    color: [
      { code: "#d9e3f7", maxValue: "7" },
      { code: "#fbe0a6", maxValue: "14" },
      { code: "#f4a08f", maxValue: "30" },
      { code: "#e5384c", maxValue: "100" },
    ],
  },
};

/** Decline rate by merchant category and region. */
export function heatSource(net: Net, mode: ChartMode, narrow: boolean) {
  const regions = narrow ? ["North", "South", "East", "West", "Intl"] : REGIONS;
  const categories = narrow ? ["Groceries", "Fuel", "Dining", "Travel", "Electronics", "Digital"] : CATEGORIES;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      decimals: "1",
      forceDecimals: "1",
      numberSuffix: "%",
      valueFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      valueFontSize: narrow ? "10" : "11",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderColor: C.surface[mode],
      plotBorderAlpha: "100",
      mapByPercent: "0",
      chartTopMargin: "0",
      chartBottomMargin: narrow ? "34" : "24",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "<b>$rowLabel, $columnLabel</b>{br}$dataValue of payments declined",
    },
    rows: { row: categories.map((label, i) => ({ id: `c${i}`, label })) },
    columns: { column: regions.map((label, i) => ({ id: `r${i}`, label })) },
    dataset: [{ data: net.heat.flatMap((row, c) => row.map((v, r) => ({ rowid: `c${c}`, columnid: `r${r}`, value: v.toFixed(1) }))) }],
    colorRange: { gradient: "1", minValue: "0", code: HEAT[mode].low, color: HEAT[mode].color },
  };
}

export interface BulletSpec {
  min: number;
  max: number;
  target: number;
  /** Upper edge of each band, in order, with the band's tone. */
  bands: [number, Tone][];
}

export const BULLETS: Record<"tps" | "approval" | "fraud" | "good", BulletSpec> = {
  tps: { min: 0, max: CAPACITY, target: 5500, bands: [[4500, "ok"], [5500, "warn"], [CAPACITY, "bad"]] },
  approval: { min: 80, max: 100, target: TARGET.approval, bands: [[90, "bad"], [TARGET.approval, "warn"], [100, "ok"]] },
  fraud: { min: 0, max: 20, target: TARGET.fraudBps, bands: [[TARGET.fraudBps, "ok"], [12, "warn"], [20, "bad"]] },
  good: { min: 0, max: 1, target: TARGET.goodPct, bands: [[TARGET.goodPct, "ok"], [0.5, "warn"], [1, "bad"]] },
};
