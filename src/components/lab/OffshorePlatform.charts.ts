import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CAUSES,
  EFFICIENCY_TARGET,
  FLARE_ALLOWANCE,
  isoDay,
  PRODUCTS,
  UPTIME_TARGET,
  WELLS,
  type Bucket,
  type CauseId,
  type DayRecord,
  type Product,
  type Range,
} from "@/components/lab/OffshorePlatform.model";
import { TICK_MS, type Sample } from "@/components/lab/OffshorePlatform.sim";

export type Tone = "ok" | "warn" | "bad";

const THEME = {
  dark: {
    oil: "#8a6cff",
    gas: "#28d9c5",
    water: "#5b8def",
    boe: "#c2c8d6",
    wc: "#5b8def",
    uptime: "#c2c8d6",
    ok: "#3dd68c",
    warn: "#f5a623",
    bad: "#ff5d6c",
    p3: "#6ea8ff",
    normal: "#3a4050",
    ink: "#e8ebf2",
    text: "#9098aa",
    grid: "#262a35",
    surface: "#14161d",
    surface2: "#1b1e27",
    scroller: "#353b4a",
    tipBg: "#1b1e27",
    tipBorder: "#353b4a",
    tipText: "#c2c8d6",
    whp: "#f5a623",
    hs: "#5b8def",
    wind: "#c2c8d6",
    ma7: "#ff6b9d",
  },
  light: {
    oil: "#6d4bff",
    gas: "#0fa596",
    water: "#3b78e7",
    boe: "#4a5066",
    wc: "#3b78e7",
    uptime: "#4a5066",
    ok: "#14935a",
    warn: "#d98a00",
    bad: "#e0334a",
    p3: "#2f6fe0",
    normal: "#dfe3ec",
    ink: "#14161d",
    text: "#5a6175",
    grid: "#e7eaf1",
    surface: "#ffffff",
    surface2: "#f1f3f8",
    scroller: "#d5dae4",
    tipBg: "#14161d",
    tipBorder: "#14161d",
    tipText: "#d5dae4",
    whp: "#d98a00",
    hs: "#3b78e7",
    wind: "#4a5066",
    ma7: "#d9467c",
  },
} as const;

export const color = (mode: ChartMode, key: keyof (typeof THEME)["dark"]) => THEME[mode][key];
export const toneColor = (mode: ChartMode, t: Tone) => THEME[mode][t];

const CAUSE_COLORS: Record<ChartMode, Record<CauseId, string>> = {
  dark: { trip: "#5b8def", compression: "#9b6dff", weather: "#28d9c5", backlog: "#f5a623", sand: "#ff6b9d", planned: "#6a7186" },
  light: { trip: "#3b78e7", compression: "#7a52f0", weather: "#0fa596", backlog: "#d98a00", sand: "#d9467c", planned: "#8990a2" },
};

export const causeColor = (mode: ChartMode, id: CauseId) => CAUSE_COLORS[mode][id];

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 2000) };

export function fmt(v: number, digits = 0): string {
  return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

const bucketLabel = (b: Bucket) => (b.live ? (b.days <= 1 ? "Today" : `${b.label} (live)`) : b.label);

export const digitsOf = (p: Product) => PRODUCTS.find((x) => x.id === p)?.digits ?? 0;
export const unitOf = (p: Product) => PRODUCTS.find((x) => x.id === p)?.unit ?? "";
export const labelOf = (p: Product) => PRODUCTS.find((x) => x.id === p)?.label ?? "";

export function sparkSource(samples: Sample[], value: (s: Sample) => number, c: string, mode: ChartMode, digits: number, range: [number, number]) {
  const last = samples.slice(-120);
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      animation: "0",
      numDisplaySets: "120",
      showRealTimeValue: "0",
      showLegend: "0",
      showLabels: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      showZeroPlane: "0",
      yAxisMinValue: String(range[0]),
      yAxisMaxValue: String(range[1]),
      showToolTip: "0",
      chartTopMargin: "6",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      paletteColors: c,
      lineThickness: "1.6",
      decimals: String(digits),
      drawAnchors: "0",
      anchorAlpha: "0",
      showCanvasBorder: "0",
      canvasBorderAlpha: "0",
      showAxisLines: "0",
      numVDivLines: "0",
      vDivLineAlpha: "0",
      showShadow: "0",
    },
    categories: [{ category: last.map((s) => ({ label: s.label })) }],
    dataset: [{ seriesname: "Live", color: c, data: last.map((s) => ({ value: value(s).toFixed(digits) })) }],
  };
}

export const sparkFeed = (s: Sample, value: (s: Sample) => number, digits: number) => `&label=${s.label}&value=${value(s).toFixed(digits)}`;

const gaugeBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...cadence,
  showValue: "0",
  showGaugeBorder: "0",
  gaugeFillMix: "{light-0}",
  gaugeFillRatio: "100",
  majorTMColor: THEME[mode].text,
  minorTMColor: THEME[mode].text,
  majorTMAlpha: "60",
  minorTMAlpha: "35",
  majorTMHeight: "5",
  minorTMHeight: "3",
  tickValueDistance: "3",
  placeTicksInside: "0",
  pivotRadius: "4",
  pivotFillColor: THEME[mode].ink,
  pivotFillAlpha: "100",
  showPivotBorder: "0",
  chartTopMargin: "4",
  chartBottomMargin: "2",
  chartLeftMargin: "4",
  chartRightMargin: "4",
  animation: "1",
  animationDuration: "0.3",
  tickValueStep: "1",
  labelFontSize: "10",
  baseFontSize: "10",
});

const dial = (value: number, mode: ChartMode) => ({
  dial: [{ value: value.toFixed(2), bgColor: THEME[mode].ink, borderAlpha: "0", baseWidth: "5", topWidth: "1", rearExtension: "0", radius: "88%" }],
});

export type BudgetKind = "volume" | "uptime" | "efficiency";

export function budgetLimits(kind: BudgetKind) {
  if (kind === "uptime") return { lo: 85, hi: 100, red: 93, amber: UPTIME_TARGET, target: UPTIME_TARGET };
  if (kind === "efficiency") return { lo: 70, hi: 100, red: 80, amber: EFFICIENCY_TARGET, target: EFFICIENCY_TARGET };
  return { lo: 80, hi: 120, red: 92, amber: 98, target: 100 };
}

export function budgetTone(kind: BudgetKind, v: number): Tone {
  const l = budgetLimits(kind);
  return v < l.red ? "bad" : v < l.amber ? "warn" : "ok";
}

export function budgetGauge(kind: BudgetKind, value: number, mode: ChartMode, name: string) {
  const l = budgetLimits(kind);
  const t = THEME[mode];
  return {
    chart: {
      ...gaugeBase(mode),
      lowerLimit: String(l.lo),
      upperLimit: String(l.hi),
      gaugeStartAngle: "180",
      gaugeEndAngle: "0",
      gaugeInnerRadius: "74%",
      gaugeOuterRadius: "100%",
      majorTMNumber: kind === "volume" ? "5" : "4",
      minorTMNumber: "1",
      numberSuffix: "%",
      plotToolText: `${name} <b>$value%</b>`,
    },
    colorRange: {
      color: [
        { minValue: String(l.lo), maxValue: String(l.red), code: t.bad, alpha: "80" },
        { minValue: String(l.red), maxValue: String(l.amber), code: t.warn, alpha: "80" },
        { minValue: String(l.amber), maxValue: String(l.hi), code: t.ok, alpha: "75" },
      ],
    },
    dials: dial(Math.min(l.hi, Math.max(l.lo, value)), mode),
    trendPoints: {
      point: [{ startValue: String(l.target), useMarker: "1", markerColor: t.ink, markerBorderColor: t.surface, markerRadius: "5", displayValue: " ", color: t.ink, thickness: "2", alpha: "90" }],
    },
  };
}

export type ProcessId = "hp" | "oilExport" | "gasExport" | "flare";

export const PROCESS: { id: ProcessId; label: string; unit: string; lo: number; hi: number; ticks: number; bands: [number, number, Tone | null][]; digits: number }[] = [
  { id: "hp", label: "HP separator", unit: "barg", lo: 10, hi: 35, ticks: 6, digits: 1, bands: [[10, 15, "warn"], [15, 25, null], [25, 28, "warn"], [28, 35, "bad"]] },
  { id: "oilExport", label: "Oil export", unit: "barg", lo: 40, hi: 140, ticks: 6, digits: 0, bands: [[40, 60, "warn"], [60, 115, null], [115, 125, "warn"], [125, 140, "bad"]] },
  { id: "gasExport", label: "Gas export", unit: "barg", lo: 100, hi: 180, ticks: 5, digits: 0, bands: [[100, 120, "bad"], [120, 137, "warn"], [137, 165, null], [165, 172, "warn"], [172, 180, "bad"]] },
  { id: "flare", label: "Flare", unit: "MMscf/d", lo: 0, hi: 30, ticks: 7, digits: 1, bands: [[0, 3, null], [3, 12, "warn"], [12, 30, "bad"]] },
];

export function processTone(id: ProcessId, v: number): Tone | null {
  const spec = PROCESS.find((p) => p.id === id);
  const band = spec?.bands.find(([a, b]) => v >= a && v < b) ?? spec?.bands[spec.bands.length - 1];
  return band ? band[2] : null;
}

export function processGauge(id: ProcessId, value: number, mode: ChartMode) {
  const spec = PROCESS.find((p) => p.id === id) ?? PROCESS[0];
  const t = THEME[mode];
  return {
    chart: {
      ...gaugeBase(mode),
      lowerLimit: String(spec.lo),
      upperLimit: String(spec.hi),
      gaugeStartAngle: "210",
      gaugeEndAngle: "-30",
      gaugeInnerRadius: "80%",
      placeTicksInside: "1",
      placeValuesInside: "1",
      majorTMNumber: String(spec.ticks),
      minorTMNumber: "4",
      tickValueStep: "2",
      chartTopMargin: "10",
      plotToolText: `${spec.label} <b>$value ${spec.unit}</b>`,
    },
    colorRange: {
      color: spec.bands.map(([a, b, tone]) => ({
        minValue: String(a),
        maxValue: String(b),
        code: tone ? t[tone] : t.normal,
        alpha: tone ? "85" : "100",
      })),
    },
    dials: dial(Math.min(spec.hi, Math.max(spec.lo, value)), mode),
  };
}

export const valueFeed = (v: number, digits = 2) => `&value=${v.toFixed(digits)}`;

export function flareBullet(volume: number, mode: ChartMode) {
  const t = THEME[mode];
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "0",
      upperLimit: "3",
      numberSuffix: "",
      showValue: "0",
      showTickValues: "1",
      majorTMNumber: "4",
      minorTMNumber: "1",
      plotFillColor: t.ink,
      plotFillAlpha: "90",
      plotFillPercent: "40",
      targetColor: t.bad,
      targetThickness: "2",
      targetCapStyle: "butt",
      targetFillPercent: "70",
      showShadow: "0",
      showGaugeBorder: "0",
      colorRangeFillMix: "{light-0}",
      chartTopMargin: "2",
      chartBottomMargin: "2",
      chartLeftMargin: "2",
      chartRightMargin: "10",
      plotToolText: "Flared today <b>$value MMscf</b>",
      animation: "0",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(FLARE_ALLOWANCE), code: t.normal, alpha: "100" },
        { minValue: String(FLARE_ALLOWANCE), maxValue: "3", code: t.bad, alpha: "35" },
      ],
    },
    value: volume.toFixed(2),
    target: String(FLARE_ALLOWANCE),
  };
}

export function bucketTone(actual: number, target: number, product: Product): Tone | null {
  if (product === "water") return actual > target * 1.06 ? "warn" : null;
  const r = actual / target;
  return r < 0.92 ? "bad" : r < 0.98 ? "warn" : null;
}

export function productionSource(buckets: Bucket[], product: Product, mode: ChartMode) {
  const t = THEME[mode];
  const c = t[product];
  const digits = digitsOf(product);
  const few = buckets.length <= 12;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      drawCrossLine: "1",
      crossLineAlpha: "12",
      showLegend: "0",
      yAxisName: unitOf(product),
      yAxisNameFontSize: "11",
      numDivLines: "4",
      decimals: "1",
      yAxisValueDecimals: "0",
      forceDecimals: product === "gas" ? "1" : "0",
      formatNumberScale: product === "gas" ? "0" : "1",
      showValues: few ? "1" : "0",
      valueFontSize: "10",
      placeValuesInside: "0",
      rotateValues: buckets.length > 8 ? "1" : "0",
      plotSpacePercent: buckets.length > 20 ? "25" : "40",
      labelDisplay: buckets.length > 16 ? "rotate" : "auto",
      slantLabel: "1",
      labelStep: buckets.length > 20 ? String(Math.ceil(buckets.length / 15)) : "1",
      chartTopMargin: "14",
      setAdaptiveYMin: "1",
      plotToolText: `$label, $seriesName <b>$dataValue</b> ${unitOf(product)}`,
    },
    categories: [{ category: buckets.map((b) => ({ label: bucketLabel(b) })) }],
    dataset: [
      {
        seriesname: "Actual",
        renderAs: "column",
        color: c,
        data: buckets.map((b) => {
          const tone = bucketTone(b.values[product], b.target[product], product);
          return {
            value: b.values[product].toFixed(digits),
            color: tone ? t[tone] : c,
            alpha: b.live ? "55" : "92",
          };
        }),
      },
      {
        seriesname: "Target",
        renderAs: "line",
        color: t.ink,
        lineThickness: "1.5",
        dashed: "1",
        dashLen: "4",
        dashGap: "3",
        drawAnchors: few ? "1" : "0",
        anchorRadius: "3",
        anchorBgColor: t.ink,
        anchorBorderThickness: "0",
        showValues: "0",
        data: buckets.map((b) => ({ value: b.target[product].toFixed(digits) })),
      },
    ],
  };
}

export function deferSource(buckets: Bucket[], mode: ChartMode) {
  const few = buckets.length <= 10;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      drawCrossLine: "1",
      crossLineAlpha: "12",
      stack100Percent: "1",
      showPercentValues: few ? "1" : "0",
      showValues: few ? "1" : "0",
      valueFontColor: "#ffffff",
      valueFontSize: "9",
      decimals: "0",
      showSum: "0",
      numberSuffix: "",
      showLegend: "0",
      numDivLines: "4",
      plotSpacePercent: buckets.length > 20 ? "20" : "35",
      labelDisplay: buckets.length > 16 ? "rotate" : "auto",
      slantLabel: "1",
      labelStep: buckets.length > 20 ? String(Math.ceil(buckets.length / 12)) : "1",
      yAxisName: "Share of deferment",
      yAxisNameFontSize: "11",
      plotToolText: "$label, $seriesName <b>$percentValue</b>, $dataValue boe",
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
    },
    categories: [{ category: buckets.map((b) => ({ label: bucketLabel(b) })) }],
    dataset: CAUSES.map((c) => ({
      seriesname: c.label,
      color: causeColor(mode, c.id),
      data: buckets.map((b) => ({ value: Math.round(b.defer[c.id]).toString(), alpha: b.live ? "60" : "95" })),
    })),
  };
}

const perMinute = (samples: Sample[]) => samples.filter((_, i) => (samples.length - 1 - i) % 2 === 0);

function minuteCategories(points: Sample[], mode: ChartMode, every: number) {
  return [
    {
      category: points.flatMap((p) => [
        { label: p.label, showLabel: Number(p.label.slice(3)) % every === 0 ? "1" : "0" },
        ...(p.marker ? [{ vline: "true", label: p.marker, color: THEME[mode].ink, alpha: "50", dashed: "1", thickness: "1", labelPosition: "0.02" }] : []),
      ]),
    },
  ];
}

function markerAt(samples: Sample[], idx: number) {
  return samples[idx]?.marker ?? (idx > 0 ? samples[idx - 1]?.marker : null) ?? null;
}

const withMarkers = (samples: Sample[]) => perMinute(samples).map((p) => {
  const i = samples.indexOf(p);
  return { ...p, marker: markerAt(samples, i) };
});

const lineBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  animation: "0",
  drawCrossLine: "1",
  crossLineAlpha: "40",
  showLegend: "0",
  numDivLines: "4",
  drawAnchors: "0",
  lineThickness: "2",
  labelDisplay: "none",
  pYAxisNameFontSize: "11",
  sYAxisNameFontSize: "11",
  showVLineLabelBorder: "0",
  vLineLabelBgColor: THEME[mode].surface,
  chartTopMargin: "12",
  plotFillAlpha: "14",
  showPlotBorder: "0",
});

export function wellSource(samples: Sample[], well: number, product: Product, mode: ChartMode) {
  const t = THEME[mode];
  const points = withMarkers(samples);
  const spec = WELLS[well];
  const digits = digitsOf(product);
  const potBoe = spec.pot * (1 + (spec.gor / 1e6) * 172.4);
  const peak = { oil: spec.pot, gas: (spec.pot * spec.gor) / 1e6, water: (spec.pot * spec.wc) / (1 - spec.wc), boe: potBoe }[product] * 1.15;
  const unit = product === "gas" ? 4 : 4000;
  const max = Math.ceil(peak / unit) * unit;
  return {
    chart: {
      ...lineBase(mode),
      pYAxisName: unitOf(product),
      sYAxisName: "WHP (barg)",
      pYAxisMinValue: "0",
      pYAxisMaxValue: String(max),
      numDivLines: "3",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "200",
      pYAxisNameFontColor: t[product],
      sYAxisNameFontColor: t.whp,
      decimals: String(digits),
      sDecimals: "0",
      formatNumberScale: "1",
      numberSuffix: "",
      sNumberSuffix: "",
    },
    categories: minuteCategories(points, mode, 30),
    dataset: [
      {
        seriesname: `${labelOf(product)} rate (${unitOf(product)})`,
        renderAs: "area",
        color: t[product],
        plotBorderColor: t[product],
        showPlotBorder: "1",
        plotBorderThickness: "2",
        data: points.map((p) => ({ value: p.wells[well][product].toFixed(digits) })),
      },
      {
        seriesname: "Wellhead pressure (barg)",
        renderAs: "line",
        parentYAxis: "S",
        color: t.whp,
        data: points.map((p) => ({ value: p.wells[well].whp.toFixed(0) })),
      },
    ],
  };
}

export function metSource(samples: Sample[], mode: ChartMode) {
  const t = THEME[mode];
  const points = withMarkers(samples);
  return {
    chart: {
      ...lineBase(mode),
      pYAxisName: "Hs (m)",
      sYAxisName: "Wind (kn)",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "9",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "72",
      numDivLines: "2",
      pYAxisNameFontColor: t.hs,
      sYAxisNameFontColor: t.text,
      decimals: "1",
      sDecimals: "0",
    },
    categories: minuteCategories(points, mode, 30),
    dataset: [
      {
        seriesname: "Wave height Hs (m)",
        renderAs: "area",
        color: t.hs,
        plotBorderColor: t.hs,
        showPlotBorder: "1",
        plotBorderThickness: "2",
        data: points.map((p) => ({ value: p.hs.toFixed(1) })),
      },
      {
        seriesname: "Mean wind (kn)",
        renderAs: "line",
        parentYAxis: "S",
        color: t.wind,
        data: points.map((p) => ({ value: p.wind.toFixed(0) })),
      },
    ],
    trendlines: [
      {
        line: [
          { startValue: "4", color: t.warn, alpha: "80", dashed: "1", thickness: "1", displayValue: " " },
          { startValue: "6", color: t.bad, alpha: "80", dashed: "1", thickness: "1", displayValue: " " },
        ],
      },
    ],
  };
}

export const TREND_SCHEMA = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Actual", type: "number" },
  { name: "7-day avg", type: "number" },
  { name: "30-day avg", type: "number" },
  { name: "Target", type: "number" },
];

export function trendRows(history: DayRecord[], product: Product): (string | number)[][] {
  const digits = digitsOf(product) + 1;
  const vals = history.map((d) => d[product]);
  const avg = (i: number, n: number) => {
    const from = Math.max(0, i - n + 1);
    const slice = vals.slice(from, i + 1);
    return slice.reduce((a, v) => a + v, 0) / slice.length;
  };
  return history.map((d, i) => [isoDay(d.t), +d[product].toFixed(digits), +avg(i, 7).toFixed(digits), +avg(i, 30).toFixed(digits), +d.target[product].toFixed(digits)]);
}

export function trendSource(table: unknown, history: DayRecord[], product: Product, range: Range, mode: ChartMode) {
  const t = THEME[mode];
  const text = { "font-family": FONT, fill: t.text, "font-size": 11 };
  const c = t[product];
  const last = history[history.length - 1].t;
  const from = Math.max(history[0].t, Math.min(range.from, last));
  const to = Math.min(last, Math.max(range.to, from));
  const markers = history.filter((d) => d.events.length).map((d) => ({
    start: isoDay(d.t),
    timeFormat: "%Y-%m-%d",
    label: d.events.join(", "),
    style: {
      marker: { fill: t.text, stroke: t.text },
      "marker:hover": { fill: t.ink, stroke: t.ink },
      "marker-box": { fill: t.text, stroke: t.text, opacity: 0.35 },
      "marker-box:hover": { fill: t.ink, stroke: t.ink, opacity: 0.6 },
      "marker-notch": { fill: t.text, stroke: t.text },
      "marker-notch:hover": { fill: t.ink, stroke: t.ink },
      "marker-line": { stroke: t.text, opacity: 0.3 },
      "marker-line:hover": { stroke: t.ink, opacity: 0.6 },
      text: { ...text, fill: t.ink },
      "text:hover": { ...text, fill: t.ink },
    },
  }));
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: [c, t.ma7, t.gas === c ? t.oil : t.gas, t.ink].join(","),
      style: {
        background: { fill: t.surface },
        canvas: { fill: t.surface, stroke: t.grid, "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    yAxis: [
      {
        plot: [
          { value: "Actual", type: "line", style: { line: { "stroke-width": 1.2, opacity: 0.85 } } },
          { value: "7-day avg", type: "line", style: { line: { "stroke-width": 1.8 } } },
          { value: "30-day avg", type: "line", style: { line: { "stroke-width": 1.8 } } },
          { value: "Target", type: "line", style: { line: { "stroke-width": 1.2, "stroke-dasharray": "4 3" } } },
        ],
        title: unitOf(product),
        format: { suffix: "" },
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Date",
      initialInterval: { from: isoDay(from), to: isoDay(to) },
      timemarker: markers,
      style: { "tick-text": text },
    },
    navigator: {
      enabled: 1,
      height: 46,
      scrollbar: {
        style: { track: { fill: t.surface2 }, scroller: { fill: t.scroller }, button: { fill: t.surface2 }, arrow: { fill: t.text }, grip: { fill: t.text } },
      },
      window: {
        style: {
          handle: { fill: t.scroller },
          "handle-grip": { fill: t.text },
          mask: { fill: c, opacity: 0.08, stroke: c, "stroke-width": 1 },
        },
      },
    },
    crossline: { style: { line: { stroke: t.text, opacity: 0.6 } } },
    extensions: {
      standardrangeselector: {
        enabled: 1,
        style: {
          "button-text": { ...text, "font-size": 11 },
          "button-text:hover": { fill: t.ink },
          "button-text:active": { fill: c, "font-weight": 600 },
          separator: { stroke: t.grid },
        },
      },
      customrangeselector: { enabled: "0" },
    },
    tooltip: {
      outputTimeFormat: { day: "%a %-d %b %Y" },
      style: {
        container: { "background-color": t.tipBg, border: `1px solid ${t.tipBorder}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: t.tipText },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

