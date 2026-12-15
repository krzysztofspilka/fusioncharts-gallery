import { chartSkin, type ChartMode } from "@/lib/skins";
import { DEGRADED_BELOW, DOWN_BELOW, showsLabel, TICK_MS, WINDOW, WINDOW_SECONDS, type OpsState, type Sample, type Tone } from "@/components/lab/OpsCenter.sim";

const TONES: Record<ChartMode, Record<Tone, string>> = {
  dark: { ok: "#3dd68c", warn: "#f5a623", bad: "#ff5d6c" },
  light: { ok: "#1fae6a", warn: "#e08e0b", bad: "#e5384c" },
};

export const SERIES = {
  rps: { dark: "#8a6cff", light: "#6d4bff" },
  p95: { dark: "#28d9c5", light: "#0fb5a4" },
  errors: { dark: "#5b8def", light: "#5b8def" },
  queue: { dark: "#5b8def", light: "#5b8def" },
} as const;

export const tone = (mode: ChartMode, t: Tone) => TONES[mode][t];

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const hex = (color: string) => color.replace("#", "");

const cadence = {
  refreshInterval: String(TICK_MS / 1000),
  updateInterval: String(TICK_MS / 2000),
};

export function errorTone(errors: number): Tone | null {
  if (errors >= 150) return "bad";
  if (errors >= 40) return "warn";
  return null;
}

export const errorColor = (mode: ChartMode, errors: number) => {
  const t = errorTone(errors);
  return t ? tone(mode, t) : SERIES.errors[mode];
};

const showLabel = (s: Sample, narrow: boolean) => (showsLabel(s.time, narrow) ? "1" : "0");

function categories(samples: Sample[], mode: ChartMode, narrow: boolean) {
  return [
    {
      category: samples.flatMap((s) => [
        { label: s.label, showLabel: showLabel(s, narrow) },
        ...(s.marker ? [{ vline: "true", label: s.marker.text, color: tone(mode, s.marker.tone), dashed: "1", thickness: "1" }] : []),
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
    numDivLines: "3",
    labelDisplay: "none",
    showLabels: "1",
    xAxisName: narrow ? "" : `Last ${WINDOW_SECONDS} s`,
    xAxisNameFontSize: "11",
    yAxisNameFontSize: "11",
    chartLeftMargin: "2",
    chartRightMargin: "2",
    chartTopMargin: "10",
    vLineLabelBgColor: surface(mode),
    showVLineLabelBorder: "0",
    showToolTip: "0",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
  };
}

function vline(marker: Sample["marker"], mode: ChartMode): string {
  if (!marker) return "";
  return `&vline=1&vLineLabel=${encodeURIComponent(marker.text)}&vLineColor=${hex(tone(mode, marker.tone))}&vLineDashed=1&vLineThickness=1`;
}

export function trafficSource(ops: OpsState, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      paletteColors: `${SERIES.rps[mode]},${SERIES.p95[mode]}`,
      pYAxisName: narrow ? "" : "Requests / s",
      sYAxisName: narrow ? "" : "p95 latency (ms)",
      pYAxisNameFontColor: SERIES.rps[mode],
      sYAxisNameFontColor: SERIES.p95[mode],
      pYAxisNameFontSize: "11",
      sYAxisNameFontSize: "11",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "6000",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "1200",
      sNumberSuffix: " ms",
      lineThickness: "2",
      drawAnchors: "0",
      showLegend: narrow ? "0" : "1",
      legendPosition: "bottom",
      legendItemFontSize: "12",
    },
    categories: categories(ops.samples, mode, narrow),
    dataset: [
      { seriesname: "Requests / s", color: SERIES.rps[mode], anchorBgColor: SERIES.rps[mode], data: ops.samples.map((s) => ({ value: String(s.rps) })) },
      { seriesname: "p95 latency", parentYAxis: "S", color: SERIES.p95[mode], anchorBgColor: SERIES.p95[mode], data: ops.samples.map((s) => ({ value: String(s.p95) })) },
    ],
  };
}

export function trafficFeed(s: Sample, mode: ChartMode, narrow: boolean): string {
  return `&label=${s.label}&showLabel=${showLabel(s, narrow)}&value=${s.rps}|${s.p95}${vline(s.marker, mode)}`;
}

export function errorsSource(ops: OpsState, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      yAxisName: narrow ? "" : "Errors / min",
      yAxisMinValue: "0",
      yAxisMaxValue: "500",
      plotSpacePercent: "25",
    },
    categories: categories(ops.samples, mode, narrow),
    dataset: [{ seriesname: "Errors / min", data: ops.samples.map((s) => ({ value: String(s.errors), color: errorColor(mode, s.errors) })) }],
  };
}

export function errorsFeed(s: Sample, mode: ChartMode, narrow: boolean): string {
  return `&label=${s.label}&showLabel=${showLabel(s, narrow)}&value=${s.errors}&color=${hex(errorColor(mode, s.errors))}${vline(s.marker, mode)}`;
}

const gaugeBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...cadence,
  lowerLimit: "0",
  upperLimit: "100",
  numberSuffix: "%",
  showGaugeBorder: "0",
  gaugeFillMix: "{light-0}",
  gaugeFillRatio: "100",
  majorTMColor: mode === "dark" ? "#6a7186" : "#8990a2",
  minorTMColor: mode === "dark" ? "#6a7186" : "#8990a2",
  majorTMAlpha: "70",
  minorTMAlpha: "45",
  animation: "1",
  animationDuration: "0.35",
});

export function cpuSource(ops: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      showValue: "0",
      gaugeInnerRadius: "80%",
      majorTMNumber: "6",
      minorTMNumber: "3",
      majorTMHeight: "7",
      minorTMHeight: "4",
      tickValueDistance: "6",
      placeTicksInside: "0",
      pivotRadius: "6",
      pivotFillColor: ink(mode),
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      plotToolText: "CPU <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "70", code: tone(mode, "ok"), alpha: "85" },
        { minValue: "70", maxValue: "85", code: tone(mode, "warn"), alpha: "90" },
        { minValue: "85", maxValue: "100", code: tone(mode, "bad"), alpha: "95" },
      ],
    },
    dials: { dial: [{ value: String(ops.cpu), bgColor: ink(mode), borderAlpha: "0", baseWidth: "7", topWidth: "1", rearExtension: "0" }] },
  };
}

export function memorySource(ops: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      showValue: "0",
      pointerRadius: "7",
      pointerBgColor: ink(mode),
      pointerBorderAlpha: "0",
      gaugeRoundRadius: "4",
      ticksBelowGauge: "1",
      majorTMNumber: "5",
      minorTMNumber: "1",
      majorTMHeight: "5",
      minorTMHeight: "3",
      tickValueDistance: "4",
      chartTopMargin: "18",
      chartBottomMargin: "2",
      chartLeftMargin: "10",
      chartRightMargin: "14",
      plotToolText: "Memory <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "75", code: tone(mode, "ok"), alpha: "70" },
        { minValue: "75", maxValue: "90", code: tone(mode, "warn"), alpha: "80" },
        { minValue: "90", maxValue: "100", code: tone(mode, "bad"), alpha: "90" },
      ],
    },
    pointers: { pointer: [{ value: String(ops.memory) }] },
  };
}

export function queueSource(ops: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      upperLimit: "10000",
      numberSuffix: "",
      showValue: "0",
      cylFillColor: SERIES.queue[mode],
      cylGlassColor: mode === "dark" ? "#2a2f3d" : "#e9edf5",
      cylRadius: "28",
      cylYScale: "18",
      showTickMarks: "1",
      showTickValues: "1",
      majorTMNumber: "5",
      minorTMNumber: "1",
      tickValueDistance: "4",
      formatNumberScale: "1",
      chartTopMargin: "14",
      chartBottomMargin: "10",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      plotToolText: "Queue <b>$value</b> jobs",
    },
    value: String(ops.queue),
  };
}

export function bulbSource(health: number, region: string, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      bgColor: tile(mode),
      canvasBgColor: tile(mode),
      lowerLimit: "0",
      upperLimit: "100",
      is3D: "0",
      showValue: "0",
      useColorNameAsValue: "1",
      showGaugeBorder: "0",
      gaugeFillAlpha: "100",
      chartTopMargin: "2",
      chartBottomMargin: "2",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      plotToolText: `<b>${region}</b>{br}$value% health`,
      animation: "1",
      animationDuration: "0.35",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(DOWN_BELOW), code: tone(mode, "bad"), label: "Down" },
        { minValue: String(DOWN_BELOW), maxValue: String(DEGRADED_BELOW), code: tone(mode, "warn"), label: "Degraded" },
        { minValue: String(DEGRADED_BELOW), maxValue: "100", code: tone(mode, "ok"), label: "Healthy" },
      ],
    },
    value: String(health),
  };
}

export const valueFeed = (v: number) => `&value=${v}`;
