import { DASH_CHART_TEXT, statusHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  AREAS,
  BAYS,
  BINS,
  CH_LETTERS,
  chamberName,
  dateLabel,
  DIE_CELLS,
  FAULT_CRITICAL,
  FAULT_WATCH,
  GRID,
  lcl,
  PARAMS,
  PRODUCTS,
  RULE_TEXT,
  stamp,
  STATE_LABEL,
  TOOLS,
  ucl,
  type Flow,
  type LotRec,
  type Outage,
  type Point,
  type ToolState,
  type Violation,
} from "@/components/dashboards/SemiconductorFab.sim";

type Pair = Record<ChartMode, string>;

/** Series colours, with a darker variant for the light theme so lines and text keep their contrast. */
export const C: Record<string, Pair> = {
  cd: { dark: "#8a6cff", light: "#6d4bff" },
  ov: { dark: "#28d9c5", light: "#0e9f90" },
  th: { dark: "#5b8def", light: "#3b6fd9" },
  a: { dark: "#b9a8ff", light: "#6d4bff" },
  b: { dark: "#f5a623", light: "#c27c00" },
  target: { dark: "#e8ebf2", light: "#14161d" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  dim: { dark: "#6a7186", light: "#8990a2" },
  surface: { dark: "#14161d", light: "#ffffff" },
  surface2: { dark: "#1b1e27", light: "#f1f3f8" },
  grid: { dark: "#262a35", light: "#e7eaf1" },
  wip: { dark: "#5b8def", light: "#3b6fd9" },
  defect: { dark: "#8a6cff", light: "#6d4bff" },
  cumulative: { dark: "#28d9c5", light: "#0e9f90" },
  box: { dark: "#5b8def", light: "#3b6fd9" },
};

export const PRODUCT_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#28d9c5", "#5b8def"],
  light: ["#6d4bff", "#0e9f90", "#3b6fd9"],
};



export const BIN_COLORS: Record<ChartMode, string[]> = {
  dark: ["#2a6b5f", "#f5a623", "#b9a8ff", "#ff6b9d", "#5b8def"],
  light: ["#b3e3d7", "#d98a00", "#7d5cff", "#d93f75", "#3b6fd9"],
};

/** Fault score bands for the tool health heat map. Status hues, darkened in dark mode so the score stays readable. */
export const FAULT_BANDS: Record<ChartMode, { min: number; max: number; code: string; label: string }[]> = {
  dark: [
    { min: -1.5, max: -0.5, code: "#2b2f3b", label: "Tool not running" },
    { min: 0, max: 30, code: "#1d3557", label: "Under 30" },
    { min: 30, max: FAULT_WATCH, code: "#2a6f97", label: `30 to ${FAULT_WATCH - 1}` },
    { min: FAULT_WATCH, max: FAULT_CRITICAL, code: "#9a6410", label: `Watch, ${FAULT_WATCH} to ${FAULT_CRITICAL - 1}` },
    { min: FAULT_CRITICAL, max: 101, code: "#b3303f", label: `Inhibit, ${FAULT_CRITICAL} or more` },
  ],
  light: [
    { min: -1.5, max: -0.5, code: "#e3e6ee", label: "Tool not running" },
    { min: 0, max: 30, code: "#d3e1f2", label: "Under 30" },
    { min: 30, max: FAULT_WATCH, code: "#9ec4e6", label: `30 to ${FAULT_WATCH - 1}` },
    { min: FAULT_WATCH, max: FAULT_CRITICAL, code: "#f4c46a", label: `Watch, ${FAULT_WATCH} to ${FAULT_CRITICAL - 1}` },
    { min: FAULT_CRITICAL, max: 101, code: "#f08994", label: `Inhibit, ${FAULT_CRITICAL} or more` },
  ],
};

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
/** Room under the axis labels for the trial watermark, which FusionCharts draws in the bottom-left corner. */
const LOGO_ROOM = "30";
const num = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
const PARAM_COLOR = ["cd", "ov", "th"];

/* SPC (FusionTime, three stacked canvases) ------------------------------------------------- */

export const SPC_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Critical dimension", type: "number" },
  { name: "Overlay", type: "number" },
  { name: "Film thickness", type: "number" },
];

/** One row per lot, plus empty rows at the window edges so the time axis always spans the whole window, idle time included. */
export function spcRows(points: Point[], from: number, to: number): (string | number | null)[][] {
  const rows: (string | number | null)[][] = points.map((p) => [stamp(p.t), +p.v[0].toFixed(3), +p.v[1].toFixed(3), +p.v[2].toFixed(3)]);
  const first = points[0]?.t ?? to;
  const last = points[points.length - 1]?.t ?? from;
  if (first - from >= 2) rows.unshift([stamp(Math.ceil(from)), null, null, null]);
  if (to - last >= 2) rows.push([stamp(Math.floor(to)), null, null, null]);
  return rows;
}

/** What happened to the chamber, in words, for the charts that tell it on their own. Each stands on a point with its number. */
export const SPC_STORY = { 1: "Seven lots rise in a row", 2: "Over the limit, lot on hold", 3: "Back on target" } as const;

/** The words on the bands. A chart of a whole shift has room for one on the short test, and on a phone for none. */
const OUTAGE_LABEL: Record<"full" | "told" | "short", Record<Outage["kind"], string>> = {
  full: { inhibit: "Tool inhibited", clean: "Chamber clean", qual: "Qualification lot" },
  told: { inhibit: "Tool inhibited", clean: "Chamber clean", qual: "Test" },
  short: { inhibit: "Stop", clean: "Clean", qual: " " },
};

export interface SpcInput {
  points: Point[];
  violations: Violation[];
  outages: Outage[];
  from: number;
  to: number;
  selected: number | null;
  /** Marks the points of `SPC_STORY` in place of every broken rule. */
  told: boolean;
}

export function spcSource(table: unknown, s: SpcInput, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": FONT, fill: C.muted[mode], "font-size": narrow ? "12px" : "13px" };
  const bad = statusHex("critical", mode);
  const watch = statusHex("watch", mode);
  const limit = (label: string, value: number) => ({
    label: narrow ? "" : label,
    value: +value.toFixed(3),
    style: { marker: { stroke: bad, "stroke-dasharray": "4 3", "stroke-width": 1.2 }, text: { ...text, fill: bad } },
  });
  const axes = PARAMS.map((p, i) => {
    const vals = s.points.map((x) => x.v[i]);
    const lo = Math.min(lcl(p) - 0.9 * p.sigma, ...vals.map((v) => v - 0.3 * p.sigma));
    // A flag stands over its point, and the words of the story over the flags, so a high point needs room above it.
    const room = s.told && i === 0 ? 2.4 : s.violations.some((v) => v.p === i) ? 1.2 : 0.3;
    const hi = Math.max(ucl(p) + 0.9 * p.sigma, ...vals.map((v) => v + room * p.sigma));
    return {
      plot: [{ value: p.name, type: "line", style: { line: { "stroke-width": 1.8 } } }],
      title: narrow ? "" : `${p.short}, ${p.unit}`,
      min: +lo.toFixed(2),
      max: +hi.toFixed(2),
      referenceLine: [
        limit("UCL", ucl(p)),
        { label: narrow ? "" : "Mean", value: p.target, style: { marker: { stroke: C.dim[mode], "stroke-dasharray": "2 3", "stroke-width": 1 }, text } },
        limit("LCL", lcl(p)),
      ],
      style: { title: text, label: text, "grid-line": { stroke: C.grid[mode] } },
    };
  });
  const byKey = new Map(s.points.map((p) => [`${p.ch}|${p.k}`, p]));
  const flag = (at: Point, param: number, identifier: string, tooltext: string, fill: string) => ({
    value: PARAMS[param].name,
    time: stamp(at.t),
    timeFormat: "%Y-%m-%d %H:%M",
    identifier,
    tooltext: `${tooltext}, lot ${at.lot}`,
    style: { marker: { fill, stroke: C.surface[mode] }, text: { fill: mode === "dark" ? "#14161d" : "#ffffff", "font-weight": 700 } },
  });
  const broken = s.violations.flatMap((v) => {
    const at = byKey.get(`${v.ch}|${v.k}`);
    return at ? [{ ...v, at }] : [];
  });
  const markers = broken.map(({ at, p, rule }) => flag(at, p, rule === "beyond" ? "!" : "W", RULE_TEXT[rule], rule === "beyond" ? bad : watch));
  if (s.told) {
    const rising = broken.find((v) => v.rule === "trend");
    const over = broken.find((v) => v.rule === "beyond");
    const tested = s.outages.find((o) => o.kind === "qual");
    const back = tested && s.points.find((p) => p.t >= tested.to);
    markers.length = 0;
    if (rising) markers.push(flag(rising.at, rising.p, "1", SPC_STORY[1], watch));
    if (over) markers.push(flag(over.at, over.p, "2", SPC_STORY[2], bad));
    if (back) markers.push(flag(back, 0, "3", SPC_STORY[3], statusHex("normal", mode)));
  }
  const sel = s.selected !== null ? s.points.find((p) => p.k === s.selected) : undefined;
  const ink = C.ink[mode];
  const markerStyle = (color: string, box: number) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color, opacity: box },
    "marker-box:hover": { fill: color, stroke: color, opacity: box + 0.1 },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.6 },
    "marker-line:hover": { stroke: color, opacity: 0.9 },
    text: { ...text, fill: ink },
    "text:hover": { ...text, fill: ink },
  });
  const times: object[] = s.outages.flatMap((o) => {
    if (o.to <= s.from || o.from >= s.to) return [];
    const label = OUTAGE_LABEL[s.told ? (narrow ? "short" : "told") : "full"][o.kind];
    return [
      {
        start: stamp(Math.max(o.from, s.from)),
        end: stamp(Math.min(o.to, s.to)),
        label,
        timeFormat: "%Y-%m-%d %H:%M",
        style: markerStyle(o.kind === "inhibit" ? bad : C.dim[mode], o.kind === "inhibit" ? 0.14 : 0.16),
      },
    ];
  });
  if (sel) times.push({ start: stamp(sel.t), label: `Lot ${sel.lot}{br}Open in the wafer map`, timeFormat: "%Y-%m-%d %H:%M", style: markerStyle(C.a[mode], 0.2) });
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: PARAMS.map((_, i) => C[PARAM_COLOR[i]][mode]).join(","),
      style: { background: { fill: C.surface[mode] }, canvas: { fill: C.surface[mode], stroke: C.grid[mode], "stroke-width": 0 } },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    navigator: { enabled: "0" },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" }, standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    crossline: { style: { line: { stroke: C.muted[mode], opacity: 0.5 } } },
    tooltip: {
      // The click handler reads the hovered lot time back from this text, so keep the day and month in it.
      outputTimeFormat: { minute: "%d %b %H:%M", hour: "%d %b %H:%M", day: "%d %b %H:%M" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "13px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": FONT, "font-size": "13px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: axes,
    xAxis: { plot: "Time", timemarker: times, style: { "label-major": text, "label-minor": text, "label-context": text } },
    dataMarker: markers,
  };
}

/* Wafer map ------------------------------------------------------------------------------- */

/** Pixel radius of the wafer outline: the chart is 300 px wide with 6 px side margins. */
const WAFER_PX = 300;
const WAFER_R = (WAFER_PX - 12) / 2 + 3;

export function waferSource(bins: number[], mode: ChartMode, label: string) {
  const colors = BIN_COLORS[mode];
  const onWafer = new Set(DIE_CELLS.map((d) => d.y * GRID + d.x));
  const outside: object[] = [];
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) if (!onWafer.has(y * GRID + x)) outside.push({ rowid: `y${y}`, columnid: `x${x}`, value: "0", displayValue: " ", toolText: "Outside the wafer" });
  const rows = Array.from({ length: GRID }, (_, y) => ({ id: `y${y}`, label: " " }));
  const cols = Array.from({ length: GRID }, (_, x) => ({ id: `x${x}`, label: " " }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "0",
      showLabels: "0",
      showPlotBorder: "1",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      mapByCategory: "0",
      chartTopMargin: "6",
      chartBottomMargin: "28",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      canvasPadding: "0",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      showHoverEffect: "1",
      plotFillHoverAlpha: "75",
      labelFontSize: "1",
      yAxisValueFontSize: "1",
      plotToolText: `${label}{br}Die $columnLabel, $rowLabel{br}<b>$displayValue</b>`,
    },
    rows: { row: rows },
    columns: { column: cols },
    dataset: [
      {
        data: DIE_CELLS.map((d, i) => ({
          rowid: `y${d.y}`,
          columnid: `x${d.x}`,
          value: String(bins[i] + 1),
          displayValue: BINS[bins[i]],
          toolText: `Die ${d.x + 1}, ${d.y + 1}{br}<b>${BINS[bins[i]]}</b>`,
        })).concat(outside as never[]),
      },
    ],
    colorRange: {
      gradient: "0",
      color: [{ minValue: "-0.5", maxValue: "0.5", code: C.surface[mode], label: "Outside" }, ...BINS.map((b, i) => ({ minValue: String(i + 0.5), maxValue: String(i + 1.5), code: colors[i], label: b }))],
    },
    annotations: {
      autoScale: "0",
      groups: [
        {
          id: "wafer",
          items: [
            {
              id: "edge",
              type: "circle",
              x: "$canvasCenterX",
              y: "$canvasCenterY",
              radius: String(WAFER_R),
              fillAlpha: "0",
              showBorder: "1",
              borderColor: C.muted[mode],
              borderThickness: "1.5",
              borderAlpha: "80",
            },
            {
              id: "notch",
              type: "circle",
              x: "$canvasCenterX",
              y: "$canvasEndY + 3",
              radius: "4",
              fillColor: C.surface[mode],
              fillAlpha: "100",
              showBorder: "1",
              borderColor: C.muted[mode],
              borderThickness: "1.5",
              borderAlpha: "80",
            },
          ],
        },
      ],
    },
  };
}

/* Tool health heat map -------------------------------------------------------------------- */

export interface Cell {
  ch: number;
  fault: number;
  state: ToolState;
  inhibited: boolean;
}

export function toolHeatSource(bay: number, cells: Cell[], picked: number[], mode: ChartMode, narrow: boolean) {
  const b = BAYS[bay];
  const chambers = AREAS[b.area].chambers;
  const tools = Array.from({ length: b.count }, (_, i) => b.first + i);
  const toolItems = tools.map((t) => ({ id: `t${t}`, label: TOOLS[t].name }));
  const chamberItems = Array.from({ length: chambers }, (_, c) => ({ id: `c${c}`, label: chambers === 1 ? "Chamber" : `Ch ${CH_LETTERS[c]}` }));
  const bands = FAULT_BANDS[mode];
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      showValues: "1",
      valueFontSize: narrow ? "12" : "13",
      valueFontColor: C.ink[mode],
      valueFontBold: "0",
      showPlotBorder: "1",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      plotFillHoverAlpha: "80",
      showHoverEffect: "1",
      mapByPercent: "0",
      xAxisPosition: "top",
      labelFontSize: narrow ? "12" : "13",
      yAxisValueFontSize: narrow ? "12" : "13",
      yAxisValueFontColor: C.muted[mode],
      chartTopMargin: "0",
      chartBottomMargin: LOGO_ROOM,
      chartLeftMargin: "0",
      chartRightMargin: "4",
    },
    rows: { row: narrow ? toolItems : chamberItems },
    columns: { column: narrow ? chamberItems : toolItems },
    dataset: [
      {
        data: cells.map((cell) => {
          const t = cell.ch >> 2;
          const c = cell.ch & 3;
          const off = cell.state === "pm" || cell.state === "eng" || (cell.state === "down" && !cell.inhibited);
          const score = Math.round(cell.fault);
          const mark = picked.indexOf(cell.ch);
          const word = off ? (cell.state === "pm" ? "PM" : cell.state === "eng" ? "Eng" : "Down") : String(score);
          return {
            rowid: narrow ? `t${t}` : `c${c}`,
            columnid: narrow ? `c${c}` : `t${t}`,
            value: off ? "-1" : String(score),
            displayValue: word,
            toolText: `<b>${chamberName(cell.ch)}</b>{br}${off ? STATE_LABEL[cell.state] : `Fault score ${score}`}${cell.inhibited ? "{br}Tool inhibited" : ""}{br}Click to compare`,
            ...(mark >= 0 ? { borderColor: mark === 0 ? C.a[mode] : C.b[mode], borderThickness: "3", borderAlpha: "100" } : {}),
          };
        }),
      },
    ],
    colorRange: {
      gradient: "0",
      color: bands.map((x) => ({ code: x.code, minValue: String(x.min), maxValue: String(x.max), label: x.label })),
    },
  };
}

/* Chamber comparison ----------------------------------------------------------------------- */

export function compareSource(labels: string[], a: { name: string; values: number[] }, b: { name: string; values: number[] }, mode: ChartMode, narrow: boolean) {
  const every = Math.max(1, Math.round(labels.length / (narrow ? 4 : 6)));
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      numDivLines: "3",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      labelDisplay: "none",
      yAxisName: narrow ? "" : "Fault score",
      chartTopMargin: "8",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$seriesName</b>{br}$label: $dataValue",
    },
    categories: [{ category: labels.map((l, i) => ({ label: l, showLabel: i % every === 0 ? "1" : "0" })) }],
    dataset: [
      { seriesname: a.name, color: C.a[mode], data: a.values.map((v) => ({ value: num(v, 0) })) },
      { seriesname: b.name, color: C.b[mode], dashed: "1", dashLen: "4", dashGap: "3", data: b.values.map((v) => ({ value: num(v, 0) })) },
    ],
    trendlines: [
      {
        line: [
          { startValue: String(FAULT_CRITICAL), color: statusHex("critical", mode), dashed: "1", thickness: "1", alpha: "70", displayValue: narrow ? " " : "Inhibit", valueOnRight: "1" },
          { startValue: String(FAULT_WATCH), color: statusHex("watch", mode), dashed: "1", thickness: "1", alpha: "60", displayValue: narrow ? " " : "Watch", valueOnRight: "1" },
        ],
      },
    ],
  };
}

/* Yield trend (zoom line) ----------------------------------------------------------------- */

export function trendSource(lots: LotRec[], mode: ChartMode, narrow: boolean) {
  const colors = PRODUCT_COLORS[mode];
  const sep = "|";
  // A non-breaking space keeps each date on one line under the axis.
  const labels = lots.map((l) => dateLabel(l.t).replace(" ", "\u00a0"));
  const series = PRODUCTS.map((p, pi) => ({
    seriesname: p.name,
    color: colors[pi],
    anchorRadius: "0",
    anchorAlpha: "0",
    data: lots.map((l) => (l.product === pi ? num(l.yield, 1) : "")).join(sep),
  }));
  const exc = {
    seriesname: "Excursion lot",
    color: statusHex("critical", mode),
    lineThickness: "0",
    lineAlpha: "0",
    anchorRadius: "4",
    anchorBgColor: statusHex("critical", mode),
    anchorBorderColor: C.surface[mode],
    data: lots.map((l) => (l.exc ? num(l.yield, 1) : "")).join(sep),
  };
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      compactDataMode: "1",
      dataSeparator: sep,
      showLegend: "0",
      connectNullData: "1",
      lineThickness: "1.4",
      drawAnchors: "1",
      anchorMinRenderDistance: "0",
      rotateLabels: "0",
      scrollColor: C.surface2[mode],
      scrollHeight: "10",
      scrollShowButtons: "0",
      flatScrollBars: "1",
      pixelsPerPoint: "0",
      pixelsPerLabel: narrow ? "110" : "130",
      yAxisMinValue: "60",
      yAxisMaxValue: "100",
      numDivLines: "3",
      numberSuffix: "%",
      yAxisName: narrow ? "" : "Die yield",
      chartTopMargin: "8",
      chartBottomMargin: LOGO_ROOM,
      toolTipSepChar: " ",
      crossLineColor: C.muted[mode],
      crossLineAlpha: "40",
      showToolBarButtonToolText: "1",
      toolbarButtonColor: C.surface2[mode],
      toolbarButtonFontColor: C.ink[mode],
      btnResetChartTitle: "Show all 30 days",
      btnZoomOutTitle: "Zoom out",
    },
    categories: [{ category: labels.join(sep) }],
    dataset: [...series, exc],
  };
}

/* Commonality (Sankey) --------------------------------------------------------------------- */

export function sankeySource(flows: Flow[], culprit: string | null, mode: ChartMode, narrow: boolean, selected: string | null) {
  const nodes: string[] = [];
  for (const f of flows) for (const n of [f.from, f.to]) if (!nodes.includes(n)) nodes.push(n);
  const colors = PRODUCT_COLORS[mode];
  const color = (n: string) => {
    const p = PRODUCTS.findIndex((x) => `${x.name} lots` === n);
    if (p >= 0) return colors[p];
    if (culprit && (n === culprit || culprit.startsWith(`${n} `))) return statusHex("critical", mode);
    return mode === "dark" ? "#7d8497" : "#8b93a7";
  };
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      orientation: "horizontal",
      nodeLabelPosition: narrow ? "inside" : "start",
      nodeLabelFontSize: narrow ? "12" : "13",
      nodeLabelFontColor: C.ink[mode],
      nodeLabelFontBold: "0",
      textOutline: "0",
      nodeWidth: "10",
      nodeSpacing: narrow ? "4" : "8",
      linkAlpha: selected ? "18" : "34",
      linkHoverAlpha: "70",
      linkColor: "source",
      showLegend: "0",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$fromLabel to $toLabel</b>{br}$value failing lots{br}Click to list them",
    },
    nodes: nodes.map((label) => ({ label, color: color(label) })),
    links: flows.map((l) => ({ from: l.from, to: l.to, value: String(l.value), ...(selected === `${l.from}|${l.to}` ? { alpha: "80" } : {}) })),
  };
}
