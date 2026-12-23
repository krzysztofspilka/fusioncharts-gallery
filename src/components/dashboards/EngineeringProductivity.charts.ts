/** FusionCharts data sources for the engineering dashboard. Pure builders: data in, dataSource out. */
import { chartSkin, type ChartMode } from "@/lib/skins";
import { statusHex, toneHex } from "@/components/dashboards/kit";
import { DX_AXES, TEAMS, type Marker } from "@/components/dashboards/EngineeringProductivity.sim";
import {
  BAND_NAMES,
  DORA,
  type Bubble,
  type Child,
  type CiBucket,
  type Metrics,
  type Range,
  type Scope,
} from "@/components/dashboards/EngineeringProductivity.metrics";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const surface = (m: ChartMode) => (m === "dark" ? "#14161d" : "#ffffff");
const ink = (m: ChartMode) => (m === "dark" ? "#e8ebf2" : "#14161d");
const muted = (m: ChartMode) => (m === "dark" ? "#9098aa" : "#5a6175");
const gridLine = (m: ChartMode) => (m === "dark" ? "#262a35" : "#e7eaf1");

type Pair = Record<ChartMode, string>;
const pair = (dark: string, light: string): Pair => ({ dark, light });

export const C = {
  deploys: pair("#28d9c5", "#0f8a7c"),
  lead: pair("#a48bff", "#6d4bff"),
  cfr: pair("#ff6b9d", "#d63d75"),
  recover: pair("#6f9cff", "#3a6fd8"),
  rework: pair("#ffb454", "#b86e00"),
  human: pair("#7d8bab", "#7a86a3"),
  assistant: pair("#8a6cff", "#6d4bff"),
  agent: pair("#ff6b9d", "#d63d75"),
  coding: pair("#5b8def", "#3a6fd8"),
  waiting: pair("#f5a623", "#e08e0b"),
  review: pair("#a48bff", "#7d5cff"),
  deploy: pair("#28d9c5", "#13a594"),
  ci: pair("#6f9cff", "#3a6fd8"),
  defects: pair("#8a6cff", "#6d4bff"),
  cumulative: pair("#28d9c5", "#0f8a7c"),
  now: pair("#a48bff", "#6d4bff"),
  before: pair("#7d8bab", "#8b93a7"),
  release: pair("#7d8bab", "#8b93a7"),
  policy: pair("#a48bff", "#6d4bff"),
  rollout: pair("#28d9c5", "#0f8a7c"),
  window: pair("#6f9cff", "#3a6fd8"),
};

export const STAGES = [
  { label: "Coding", color: C.coding },
  { label: "Waiting for review", color: C.waiting },
  { label: "In review", color: C.review },
  { label: "Merge to deploy", color: C.deploy },
];

/* Formatting ------------------------------------------------------------------------------------- */

export const fmtHours = (h: number | null) => (h === null ? "–" : h < 1 ? `${Math.round(h * 60)} min` : h < 10 ? `${h.toFixed(1)} h` : `${Math.round(h)} h`);
export const fmtPctOf = (v: number | null, digits = 1) => (v === null ? "–" : `${(v * 100).toFixed(digits)}%`);
export const fmtRate = (v: number) => (v >= 10 ? Math.round(v).toString() : v.toFixed(1));

/** A DORA value as shown in a grid cell. */
function doraText(m: Metrics, k: number): string {
  switch (k) {
    case 0:
      return `${fmtRate(m.perDay)}/day`;
    case 1:
      return fmtHours(m.lead);
    case 2:
      return fmtPctOf(m.cfr, 0);
    case 3:
      return fmtHours(m.recover);
    default:
      return fmtPctOf(m.rework, 1);
  }
}

/* Bands ---------------------------------------------------------------------------------------------- */

export interface BandColor {
  label: string;
  dark: string;
  light: string;
}

/** DORA performance, Low to Elite, then no data. One text colour reads on every cell in each theme. */
export const DORA_BANDS: BandColor[] = [
  { label: "Low", dark: "#8c2c52", light: "#f4b3c8" },
  { label: "Medium", dark: "#7a5418", light: "#f5d79e" },
  { label: "High", dark: "#24566b", light: "#b9d7ec" },
  { label: "Elite", dark: "#177a66", light: "#7fd3c0" },
];
export const NO_DATA: BandColor = { label: "No data", dark: "#262a35", light: "#e3e7ef" };

export const RHYTHM_WORK: BandColor[] = [
  { label: "", dark: "#1c212c", light: "#eef1f6" },
  { label: "", dark: "#2a3156", light: "#dcd8fb" },
  { label: "", dark: "#3f3f8f", light: "#b8adf6" },
  { label: "", dark: "#5b55c8", light: "#8f7ef0" },
  { label: "", dark: "#8a6cff", light: "#6d4bff" },
];
export const RHYTHM_AFTER: BandColor[] = [
  { label: "", dark: "#2a2418", light: "#fbf1e1" },
  { label: "", dark: "#5a4012", light: "#f7d9a6" },
  { label: "", dark: "#99661a", light: "#efb456" },
  { label: "", dark: "#f5a623", light: "#d17f00" },
];
const WORK_STEPS = [0, 4, 20, 45, 70, 101];
const AFTER_STEPS = [0, 3, 8, 15, 101];

export const CFR_BANDS = [
  { label: "5% or less", max: 5, color: pair("#28d9c5", "#0f8a7c") },
  { label: "5 to 10%", max: 10, color: pair("#6f9cff", "#3a6fd8") },
  { label: "10 to 15%", max: 15, color: pair("#a48bff", "#7d5cff") },
  { label: "Above 15%", max: 1000, color: pair("#f5a623", "#e08e0b") },
];

export const bandHex = (b: BandColor, mode: ChartMode) => (mode === "dark" ? b.dark : b.light);

/* Shared bits ------------------------------------------------------------------------------------- */

const mark = (c: Child) => (c.current ? `◆ ${c.label}` : c.label);

function short(label: string, max: number): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

/* Team DORA grid (heat map) ------------------------------------------------------------------------ */

export interface GridRow {
  child: Child;
  m: Metrics;
  bands: (number | null)[];
}

const LETTER = ["L", "M", "H", "E"];

export function gridSource(rows: GridRow[], dense: boolean, mode: ChartMode, narrow: boolean) {
  const cols = DORA.map((d, i) => ({ id: `m${i}`, label: narrow ? d.tiny : dense ? d.short : d.label }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisPosition: "top",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: dense ? "1" : "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      plotFillHoverAlpha: "85",
      showHoverEffect: "1",
      showValues: "1",
      valueFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      valueFontSize: dense ? "10" : narrow ? "10" : "11",
      valueFontBold: "1",
      labelFontSize: dense ? "10" : "11",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      mapByPercent: "0",
    },
    rows: { row: rows.map((r, i) => ({ id: `c${i}`, label: short(mark(r.child), narrow ? 14 : 18) })) },
    columns: { column: cols },
    dataset: [
      {
        data: rows.flatMap((r, i) =>
          DORA.map((d, k) => {
            const band = r.bands[k];
            const word = band === null ? (k === 3 ? "no failed deploys" : NO_DATA.label) : BAND_NAMES[band];
            const text = band === null ? "–" : doraText(r.m, k);
            return {
              rowid: `c${i}`,
              columnid: `m${k}`,
              value: String(band ?? -1),
              displayValue: dense ? (band === null ? "–" : LETTER[band]) : `${text}{br}${word}`,
              toolText: `<b>${r.child.label}</b>${r.child.context ? `, ${r.child.context}` : ""}{br}${d.label}: ${text}, ${word}{br}Last 7 days. Click to open`,
            };
          }),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "-1.5",
      color: [
        { code: bandHex(NO_DATA, mode), minValue: "-1.5", maxValue: "-0.5", label: NO_DATA.label },
        ...DORA_BANDS.map((b, i) => ({ code: bandHex(b, mode), minValue: String(i - 0.5), maxValue: String(i + 0.5), label: b.label })),
      ],
    },
  };
}

/* PR cycle time ---------------------------------------------------------------------------------------- */

export function cycleSource(rows: { child: Child; m: Metrics }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      showSum: narrow ? "0" : "1",
      sumFontColor: muted(mode),
      decimals: "1",
      numberSuffix: " h",
      plotSpacePercent: "38",
      numDivLines: "3",
      xAxisName: "",
      yAxisName: narrow ? "" : "Median hours, last 7 days",
      plotToolText: "<b>$label</b>{br}$seriesName: $dataValue",
      chartRightMargin: "28",
    },
    categories: [{ category: rows.map((r) => ({ label: short(mark(r.child), narrow ? 13 : 18) })) }],
    dataset: STAGES.map((s, k) => ({
      seriesname: s.label,
      color: s.color[mode],
      data: rows.map((r) => ({ value: r.m.stages ? r.m.stages[k].toFixed(1) : "" })),
    })),
  };
}

/* Review load ---------------------------------------------------------------------------------------- */

export function reviewSource(rows: { child: Child; samples: number[] }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      yAxisName: narrow ? "" : "Hours to review",
      numDivLines: "3",
      showMean: "0",
      showAllOutliers: "0",
      plotSpacePercent: "40",
      // Every row on screen: FusionCharts would otherwise scroll the plot once boxes get narrow.
      numVisiblePlot: String(rows.length),
      upperBoxColor: C.review[mode],
      lowerBoxColor: mode === "dark" ? "#5b4bb3" : "#b3a8f6",
      upperWhiskerColor: muted(mode),
      lowerWhiskerColor: muted(mode),
      medianColor: ink(mode),
      medianThickness: "2",
      showValues: "0",
      labelDisplay: "rotate",
      slantLabels: "1",
      plotToolText: "<b>$label</b>{br}Median $median h{br}Middle half $Q1 to $Q3 h{br}Longest $maxDataValue h",
      chartTopMargin: "12",
    },
    categories: [{ category: rows.map((r) => ({ label: short(mark(r.child), narrow ? 9 : 14) })) }],
    dataset: [{ seriesname: "Hours to first review", data: rows.map((r) => ({ value: r.samples.map((v) => v.toFixed(1)).join(",") })) }],
  };
}

/* AI adoption ------------------------------------------------------------------------------------------- */

export function acceptSource(rows: { name: string; rate: number | null }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      showValues: "1",
      valueFontColor: ink(mode),
      decimals: "0",
      numberSuffix: "%",
      yAxisMinValue: "0",
      yAxisMaxValue: "50",
      numDivLines: "4",
      showYAxisValues: narrow ? "0" : "1",
      plotSpacePercent: "35",
      paletteColors: C.assistant[mode],
      plotToolText: "<b>$label</b>{br}$dataValue of suggestions accepted",
      chartRightMargin: "16",
    },
    data: rows.filter((r) => r.rate !== null).map((r) => ({ label: r.name, value: (r.rate as number).toFixed(1) })),
  };
}

/* AI share of code -------------------------------------------------------------------------------------- */

export const AUTHORS = [
  { label: "Human", color: C.human },
  { label: "Assistant", color: C.assistant },
  { label: "Agent", color: C.agent },
];

export function shareSource(rows: { child: Child; lines: number[] }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      stack100Percent: "1",
      showPercentValues: "0",
      decimals: "0",
      numDivLines: "4",
      plotSpacePercent: "30",
      labelDisplay: narrow ? "rotate" : "auto",
      slantLabels: "1",
      yAxisName: narrow ? "" : "Share of merged lines",
      plotToolText: "<b>$label</b>{br}$seriesName: $percentValue of lines merged in 7 days",
    },
    categories: [{ category: rows.map((r) => ({ label: short(mark(r.child), narrow ? 10 : 14) })) }],
    dataset: AUTHORS.map((a, k) => ({ seriesname: a.label, color: a.color[mode], data: rows.map((r) => ({ value: Math.round(r.lines[k]).toString() })) })),
  };
}

/* AI against outcomes ------------------------------------------------------------------------------------- */

/** Bubbles split by change failure band, one dataset each. Click events report the dataset and index. */
export function bubbleGroups(points: Bubble[]): Bubble[][] {
  return CFR_BANDS.map((b, bi) => points.filter((p) => (bi === 0 ? p.cfr <= b.max : p.cfr > CFR_BANDS[bi - 1].max && p.cfr <= b.max)));
}

export function bubbleSource(points: Bubble[], fit: { a: number; b: number } | null, labelAll: boolean, mode: ChartMode, narrow: boolean) {
  const maxY = Math.max(40, ...points.map((p) => p.y));
  const top = Math.ceil((maxY * 1.12) / 10) * 10;
  const lo = fit ? fit.a : 0;
  const hi = fit ? fit.a + fit.b * 100 : 0;
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: "3",
      numVDivLines: "4",
      xNumberSuffix: "%",
      numberSuffix: " h",
      xAxisName: narrow ? "" : "AI-assisted share of merged PRs",
      yAxisName: narrow ? "" : "PR cycle time, hours",
      bubbleScale: labelAll ? (narrow ? "0.6" : "0.75") : narrow ? "0.45" : "0.55",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      plotBorderAlpha: "60",
      plotFillAlpha: "70",
      showValues: "1",
      valueFontColor: ink(mode),
      valueFontSize: "10",
      chartRightMargin: "12",
      chartTopMargin: "14",
    },
    categories: [{ category: [0, 20, 40, 60, 80, 100].map((x) => ({ label: `${x}%`, x: String(x), showVerticalLine: "0" })) }],
    dataset: bubbleGroups(points).map((group, bi) => ({
      seriesname: `Change failure ${CFR_BANDS[bi].label}`,
      color: CFR_BANDS[bi].color[mode],
      plotBorderColor: CFR_BANDS[bi].color[mode],
      data: group.map((p) => ({
          x: p.x.toFixed(1),
          y: p.y.toFixed(1),
          z: Math.max(1, Math.round(p.z)).toString(),
          id: `t${p.team}`,
          displayValue: labelAll || p.current ? (p.current ? `◆ ${TEAMS[p.team].name}` : TEAMS[p.team].name) : " ",
          showValue: labelAll || p.current ? "1" : "0",
          alpha: p.current ? "95" : "70",
          toolText: `<b>${TEAMS[p.team].name}</b>{br}AI-assisted PRs ${p.x.toFixed(0)}%{br}PR cycle time ${fmtHours(p.y)}{br}${Math.round(p.z)} PRs merged in 7 days{br}Change failure rate ${p.cfr.toFixed(1)}%{br}Click for the team's full DORA history`,
        })),
    })),
    trendlines: fit
      ? [
          {
            line: [
              {
                startValue: lo.toFixed(1),
                endValue: hi.toFixed(1),
                color: muted(mode),
                thickness: "1.5",
                dashed: "1",
                dashLen: "5",
                dashGap: "4",
                alpha: "80",
                displayValue: " ",
                toolText: `Trend: ${fit.b >= 0 ? "+" : "−"}${Math.abs(fit.b * 10).toFixed(1)} h for every 10 points of AI share`,
              },
            ],
          },
        ]
      : [],
  };
}

/* Review safety net ------------------------------------------------------------------------------------------ */

export function safetySource(rows: { label: string; human: number | null; agent: number | null }[], mode: ChartMode, narrow: boolean) {
  const max = Math.max(8, ...rows.map((r) => Math.max(r.human ?? 0, r.agent ?? 0)));
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      numberSuffix: "%",
      decimals: "1",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil(max / 2) * 2),
      numDivLines: "3",
      labelStep: narrow ? "14" : "7",
      drawAnchors: "0",
      lineThickness: "2",
      plotToolText: "<b>$label</b>{br}$seriesName: $dataValue merged without review, last 7 days",
    },
    categories: [{ category: rows.map((r) => ({ label: r.label })) }],
    dataset: [
      { seriesname: "Human PRs", color: C.human[mode], data: rows.map((r) => ({ value: r.human === null ? "" : r.human.toFixed(2) })) },
      { seriesname: "Agent PRs", color: C.agent[mode], data: rows.map((r) => ({ value: r.agent === null ? "" : r.agent.toFixed(2) })) },
    ],
    trendlines: [
      {
        line: [{ startValue: "5", color: statusHex("critical", mode), thickness: "1.5", dashed: "1", dashLen: "4", dashGap: "3", displayValue: narrow ? "5%" : "Agent limit 5%", valueOnRight: "1" }],
      },
    ],
  };
}

/* Defects ------------------------------------------------------------------------------------------------------ */

export function defectsSource(rows: { name: string; count: number }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showCumulativeLine: "1",
      lineColor: C.cumulative[mode],
      lineThickness: "2",
      anchorBgColor: C.cumulative[mode],
      anchorBorderColor: surface(mode),
      anchorRadius: "3",
      showLineValues: "0",
      sYAxisMaxValue: "100",
      sNumberSuffix: "%",
      pYAxisName: narrow ? "" : "Escaped defects, 28 days",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelDisplay: "rotate",
      slantLabels: "1",
      showValues: narrow ? "0" : "1",
      valueFontColor: ink(mode),
      placeValuesInside: "0",
      paletteColors: C.defects[mode],
      plotToolText: "<b>$label</b>{br}$dataValue escaped defects",
      chartTopMargin: "14",
    },
    data: rows.map((r) => ({ label: narrow ? short(r.name, 12) : r.name, value: String(r.count) })),
  };
}

/* CI health ---------------------------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0");

export function ciLabel(startMin: number, range: Range, dayText: (day: number) => string): string {
  const day = Math.floor(startMin / 1440);
  const m = startMin % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  if (range === "24h" || range === "replay") return hh === 0 ? dayText(day) : `${pad(hh)}:00`;
  return `${pad(hh)}:${pad(mm)}`;
}

export function ciSource(buckets: CiBucket[], labels: string[], mode: ChartMode, narrow: boolean) {
  const step = narrow ? Math.ceil(buckets.length / 6) : Math.ceil(buckets.length / 12);
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      halfErrorBar: "1",
      errorBarColor: muted(mode),
      errorBarThickness: "1.5",
      errorBarWidthPercent: "45",
      errorBarAlpha: "100",
      numberSuffix: " min",
      decimals: "1",
      numDivLines: "3",
      yAxisMinValue: "0",
      plotSpacePercent: "35",
      labelStep: String(step),
      labelDisplay: "rotate",
      slantLabels: "1",
      yAxisName: narrow ? "" : "Build minutes",
      paletteColors: C.ci[mode],
    },
    categories: [{ category: labels.map((label) => ({ label })) }],
    dataset: [
      {
        seriesname: "Median build",
        data: buckets.map((b, i) =>
          b.p50 === null || b.p95 === null
            ? { value: "0", errorValue: "0", toolText: "No builds" }
            : {
                value: b.p50.toFixed(1),
                errorValue: Math.max(0, b.p95 - b.p50).toFixed(1),
                toolText: `<b>${labels[i] || "Build window"}</b>{br}Median ${b.p50.toFixed(1)} min{br}95th percentile ${b.p95.toFixed(1)} min{br}${Math.round(b.builds)} builds, ${b.success === null ? "–" : `${(b.success * 100).toFixed(1)}%`} passed`,
              },
        ),
      },
    ],
  };
}

export const CI_WATCH = 92;
export const CI_CRITICAL = 85;

export function gaugeSource(value: number, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      lowerLimit: "70",
      upperLimit: "100",
      numberSuffix: "%",
      decimals: "1",
      showValue: "0",
      showLimits: "0",
      gaugeFillMix: "{light-0}",
      gaugeOuterRadius: "70",
      gaugeInnerRadius: "52",
      showTickMarks: "1",
      showTickValues: "1",
      majorTMNumber: "4",
      minorTMNumber: "2",
      tickValueDistance: "6",
      pivotRadius: "5",
      pivotFillColor: ink(mode),
      pivotFillMix: "{light-0}",
      chartTopMargin: "8",
      chartBottomMargin: "30",
    },
    colorRange: {
      color: [
        { minValue: "70", maxValue: String(CI_CRITICAL), code: toneHex("bad", mode) },
        { minValue: String(CI_CRITICAL), maxValue: String(CI_WATCH), code: toneHex("warn", mode) },
        { minValue: String(CI_WATCH), maxValue: "100", code: toneHex("ok", mode) },
      ],
    },
    dials: { dial: [{ value: value.toFixed(1), bgColor: ink(mode), borderAlpha: "0", baseWidth: "6", radius: "82%" }] },
  };
}

export const valueFeed = (v: number) => `&value=${v.toFixed(1)}`;

/* Commit rhythm ------------------------------------------------------------------------------------------------- */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function rhythmSource(grid: number[][], mode: ChartMode, narrow: boolean) {
  let max = 0;
  for (const row of grid) for (const v of row) max = Math.max(max, v);
  const steps = (s: number[], base: number, bands: BandColor[]) =>
    bands.map((b, i) => ({ code: bandHex(b, mode), minValue: String(base + s[i]), maxValue: String(base + s[i + 1]) }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisPosition: "top",
      showValues: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: narrow ? "1" : "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      plotFillHoverAlpha: "85",
      labelFontSize: narrow ? "10" : "11",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      mapByPercent: "0",
    },
    rows: { row: DAYS.map((label, i) => ({ id: `d${i}`, label })) },
    columns: { column: Array.from({ length: 24 }, (_, h) => ({ id: `h${h}`, label: h % (narrow ? 6 : 3) === 0 ? pad(h) : " " })) },
    dataset: [
      {
        data: grid.flatMap((row, d) =>
          row.map((v, h) => {
            const off = d >= 5 || h < 8 || h > 18;
            const k = max > 0 ? (v / max) * 100 : 0;
            return {
              rowid: `d${d}`,
              columnid: `h${h}`,
              value: (off ? 1000 + k : k).toFixed(2),
              toolText: `<b>${DAYS[d]} ${pad(h)}:00</b>{br}${Math.round(v)} commits in 4 weeks{br}${off ? "After hours" : "Working hours"}`,
            };
          }),
        ),
      },
    ],
    colorRange: { gradient: "0", minValue: "0", color: [...steps(WORK_STEPS, 0, RHYTHM_WORK), ...steps(AFTER_STEPS, 1000, RHYTHM_AFTER)] },
  };
}

/* Developer experience -------------------------------------------------------------------------------------- */

export function radarSource(current: number[], previous: number[] | null, labels: { current: string; previous: string }, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      chartBottomMargin: "30",
      animation: "1",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      numberSuffix: "%",
      decimals: "0",
      plotFillAlpha: "22",
      plotBorderThickness: "2",
      showPlotBorder: "1",
      anchorRadius: "3",
      radarFillColor: surface(mode),
      radarBorderColor: gridLine(mode),
      radarBorderAlpha: "100",
      radarSpikeColor: gridLine(mode),
      labelFontSize: narrow ? "10" : "11",
      plotToolText: "<b>$label</b>{br}$seriesName: $dataValue favourable",
    },
    categories: [{ category: DX_AXES.map((label) => ({ label })) }],
    dataset: [
      ...(previous
        ? [
            {
              seriesname: labels.previous,
              color: C.before[mode],
              anchorBgColor: C.before[mode],
              plotFillAlpha: "8",
              dashed: "1",
              data: previous.map((v) => ({ value: v.toFixed(0) })),
            },
          ]
        : []),
      { seriesname: labels.current, color: C.now[mode], anchorBgColor: C.now[mode], data: current.map((v) => ({ value: v.toFixed(0) })) },
    ],
  };
}

/* DORA trends (FusionTime) ---------------------------------------------------------------------------------- */

export const HERO_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d" },
  { name: "Deploys a day", type: "number" },
  { name: "Lead time", type: "number" },
  { name: "Change failure rate", type: "number" },
  { name: "Recovery time", type: "number" },
  { name: "Rework rate", type: "number" },
];

const HERO_SERIES = [
  { column: "Deploys a day", title: "Deploys a day", short: "Deploys", suffix: "", color: C.deploys },
  { column: "Lead time", title: "Lead time", short: "Lead", suffix: " h", color: C.lead },
  { column: "Change failure rate", title: "Failure rate", short: "CFR", suffix: "%", color: C.cfr },
  { column: "Recovery time", title: "Recovery", short: "Recover", suffix: " h", color: C.recover },
  { column: "Rework rate", title: "Rework", short: "Rework", suffix: "%", color: C.rework },
];

export interface HeroMarker {
  start: string;
  end?: string;
  label: string;
  color: string;
  band?: boolean;
}

export function heroMarkers(events: Marker[], scope: Scope, iso: (day: number) => string, mode: ChartMode, narrow: boolean): HeroMarker[] {
  const own = (e: Marker) => e.team === null || scope.kind === "org" || (scope.kind === "group" ? TEAMS[e.team].group === scope.group : scope.team === e.team);
  return events
    .filter((e) => own(e) && (!narrow || e.kind !== "release"))
    .map((e) => ({ start: iso(e.day), label: e.label, color: (e.kind === "release" ? C.release : e.kind === "policy" ? C.policy : C.rollout)[mode] }));
}

export function heroSource(table: unknown, markers: HeroMarker[], interval: { from: string; to: string }, cfrMax: number, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": FONT, fill: muted(mode), "font-size": 11 };
  const style = (color: string, band?: boolean) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": band ? { fill: color, stroke: color, opacity: 0.1 } : { fill: color, stroke: color },
    "marker-box:hover": band ? { fill: color, stroke: color, opacity: 0.18 } : { fill: color, stroke: ink(mode) },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.5 },
    "marker-line:hover": { stroke: color, opacity: 0.95 },
    text: { ...text, fill: ink(mode) },
    "text:hover": { ...text, fill: ink(mode) },
  });
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: HERO_SERIES.map((s) => s.color[mode]).join(","),
      multiCanvasTooltip: 1,
      animation: 0,
      style: {
        background: { fill: surface(mode) },
        canvas: { fill: surface(mode), stroke: gridLine(mode), "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    yAxis: HERO_SERIES.map((s) => ({
      plot: [{ value: s.column, type: "line", connectnulldata: false, style: { line: { "stroke-width": 1.8 } } }],
      title: narrow ? s.short : s.title,
      format: { suffix: s.suffix },
      min: 0,
      style: { title: text, "tick-text": text },
      ...(s.column === "Change failure rate"
        ? {
            max: cfrMax,
            referenceline: [
              {
                label: "Watch above 15%",
                value: 15,
                style: {
                  marker: { fill: statusHex("watch", mode), stroke: statusHex("watch", mode), "stroke-width": 1.4, "stroke-dasharray": "4 3", "stroke-opacity": 0.9, "fill-opacity": 1 },
                  text: { ...text, fill: ink(mode) },
                },
              },
            ],
          }
        : {}),
    })),
    xAxis: {
      plot: "Time",
      style: { "tick-text": text },
      timemarker: markers.map((m) => ({ start: m.start, ...(m.end ? { end: m.end } : {}), timeFormat: "%Y-%m-%d", label: m.label, style: style(m.color, m.band) })),
      initialinterval: interval,
    },
    navigator: { enabled: 0 },
    crossline: { style: { line: { stroke: muted(mode), opacity: 0.5 } } },
    extensions: { standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    tooltip: {
      style: {
        container: {
          "background-color": mode === "dark" ? "#1b1e27" : "#14161d",
          border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`,
          "border-radius": "6px",
          padding: "8px",
          opacity: 1,
        },
        text: { "font-family": FONT, "font-size": "12px", color: mode === "dark" ? "#c2c8d6" : "#d5dae4" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

