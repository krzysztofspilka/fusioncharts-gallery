import { DASH_CHART_TEXT, statusHex, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CIRCUITS,
  circuitName,
  LINKS,
  MIX,
  PROVIDERS,
  SERVICES,
  SGT_LIMIT,
  SGTS,
  SUB_BY_ID,
  type Level,
} from "@/components/dashboards/GridControl.net";
import {
  ampsOf,
  BAND,
  clock,
  LEVEL_SUBS,
  LEVEL_CIRCUITS,
  loadStatus,
  OPEN,
  pctText,
  RATING_A,
  SUB_INDEX,
  TICK_MS,
  type Frame,
  type MinuteRow,
  type MixRow,
} from "@/components/dashboards/GridControl.sim";

export const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
export const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const muted = (mode: ChartMode) => (mode === "dark" ? "#6a7186" : "#8990a2");
const rule = (mode: ChartMode) => (mode === "dark" ? "#353b4a" : "#d5dae4");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** One colour per source in MIX order: wind, solar, gas, nuclear, hydro, biomass, imports, other. */
const MIX_COLORS: Record<ChartMode, string[]> = {
  dark: ["#28d9c5", "#f7d046", "#8b93a7", "#8a6cff", "#5b8def", "#ff9f5a", "#b9a8ff", "#ff6b9d"],
  light: ["#0fb5a4", "#c99a06", "#7a8194", "#6d4bff", "#3f6fd8", "#d9671c", "#9b85f0", "#e0457f"],
};

/**
 * The sources the generation chart draws, as indexes into MIX. Hydro and biomass are small beside the rest,
 * so they join Other and the key fits on one line.
 */
const MIX_SHOWN: { name: string; parts: number[] }[] = [
  { name: MIX[0], parts: [0] },
  { name: MIX[1], parts: [1] },
  { name: MIX[2], parts: [2] },
  { name: MIX[3], parts: [3] },
  { name: MIX[6], parts: [6] },
  { name: MIX[7], parts: [4, 5, 7] },
];

/** The generation chart's key: each drawn source with its colour. */
export const mixKey = (mode: ChartMode) => MIX_SHOWN.map((m) => ({ name: m.name, color: MIX_COLORS[mode][m.parts[m.parts.length - 1]] }));

const mixValues = (r: MixRow) => MIX_SHOWN.map((m) => m.parts.reduce((a, i) => a + r.mix[i], 0));

export const SERIES = {
  freq: { dark: "#b9a8ff", light: "#6d4bff" },
  actual: { dark: "#28d9c5", light: "#0f9f8f" },
  forecast: { dark: "#b9a8ff", light: "#6d4bff" },
  band: { dark: "#8a6cff", light: "#6d4bff" },
  current: { dark: "#b9a8ff", light: "#6d4bff" },
  dynamic: { dark: "#28d9c5", light: "#0f9f8f" },
  ambient: { dark: "#5b8def", light: "#3f6fd8" },
  importFlow: { dark: "#28d9c5", light: "#0f9f8f" },
  exportFlow: { dark: "#b9a8ff", light: "#6d4bff" },
  fault: { dark: "#5b8def", light: "#3f6fd8" },
} as const;

export const PROVIDER_COLORS: Record<ChartMode, string[]> = {
  dark: ["#ff6b9d", "#8b93a7", "#5fdcc0"],
  light: ["#e0457f", "#7a8194", "#0f9f8f"],
};

/** Loading bands for the diagram's links. The top two are the spec's Watch and Critical. */
export const LOAD_BANDS = [
  { max: 60, label: "Under 60%" },
  { max: 75, label: "60 to 75%" },
  { max: 90, label: "75 to 90%" },
  { max: 100, label: "90 to 100%" },
  { max: Infinity, label: "Over 100%" },
];

function loadColor(mode: ChartMode, v: number): string {
  if (v > 100) return statusHex("critical", mode);
  if (v > 90) return statusHex("watch", mode);
  if (v > 75) return mode === "dark" ? "#b9a8ff" : "#7c5cff";
  if (v > 60) return mode === "dark" ? "#5b8def" : "#4c7be8";
  return mode === "dark" ? "#59617a" : "#a3abbd";
}

export const loadBandColor = (mode: ChartMode, i: number) => loadColor(mode, [30, 70, 80, 95, 110][i]);

// ---------------------------------------------------------------- network diagram

/** Horizontal extent of each level's substations, so a phone can stretch the drawing to its width. */
const SPAN = Object.fromEntries(
  (["400", "275", "132"] as Level[]).map((lv) => {
    const xs = LEVEL_SUBS[lv].map((id) => SUB_BY_ID[id].x);
    return [lv, [Math.min(...xs), Math.max(...xs)]];
  }),
) as Record<Level, [number, number]>;

/** On a phone, boxes are about a fifth of the width, so centres keep 12 units clear of each edge. */
const NARROW_X = (level: Level, x: number) => {
  const [lo, hi] = SPAN[level];
  return 12 + ((x - lo) / (hi - lo || 1)) * 76;
};

/** Where a substation sits on the diagram canvas, in axis units. */
export const nodeAt = (id: string, narrow: boolean): [number, number] => {
  const s = SUB_BY_ID[id];
  return [narrow ? NARROW_X(s.level, s.x) : s.x, s.y];
};

/** The diagram's label for a substation. */
export const nodeLabel = (id: string, narrow: boolean) => (narrow ? SUB_BY_ID[id].short : SUB_BY_ID[id].name.replace(/ (275|132)$/, ""));

/**
 * Points a circuit is drawn through, in axis units. A double circuit bends through a waypoint
 * offset to its own side, so the pair reads as two lines and an open one stays visible.
 */
export function circuitPath(ci: number, narrow: boolean): [number, number][] {
  const cd = CIRCUITS[ci];
  const a = nodeAt(cd.from, narrow);
  const b = nodeAt(cd.to, narrow);
  if (!cd.n) return [a, b];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const side = cd.n === 1 ? 1 : -1;
  const off = narrow ? 1.6 : 1.3;
  return [a, [(a[0] + b[0]) / 2 + (side * off * -(b[1] - a[1])) / len, (a[1] + b[1]) / 2 + (side * off * 1.8 * (b[0] - a[0])) / len], b];
}

export interface Picked {
  sub: string | null;
  circuit: string | null;
}

/** The single-line diagram for one voltage level as a drag-node chart. */
export function networkSource(level: Level, fr: Frame, mode: ChartMode, narrow: boolean, picked: Picked, blink: boolean) {
  const subs = LEVEL_SUBS[level].map((id) => SUB_BY_ID[id]);
  const showLinks = level === "400" && !narrow;
  const nodeW = narrow ? 60 : 98;
  const nodeH = narrow ? 22 : 26;
  const nodes = subs.map((s) => {
    const sel = picked.sub === s.id;
    const fault = fr.fault[SUB_INDEX[s.id]];
    return {
      id: s.id,
      label: nodeLabel(s.id, narrow),
      x: String(nodeAt(s.id, narrow)[0]),
      y: String(s.y),
      shape: "rect",
      width: String(nodeW),
      height: String(nodeH),
      radius: String(nodeW / 2 + 10),
      color: sel ? (mode === "dark" ? "#2a2545" : "#ebe6ff") : tile(mode),
      alpha: "100",
      borderColor: sel ? (mode === "dark" ? "#b9a8ff" : "#6d4bff") : rule(mode),
      borderThickness: sel ? "2" : "1",
      toolText: `<b>${s.name}</b>{br}${s.level} kV substation{br}Fault level ${fault.toFixed(1)} kA of ${s.breaker} kA`,
    };
  });
  const linkNodes = showLinks
    ? LINKS.map((l, i) => ({
        id: `L-${l.id}`,
        label: l.name,
        x: String(l.x),
        y: String(l.y),
        shape: "rect",
        width: "86",
        height: "20",
        radius: "54",
        color: tile(mode),
        alpha: "55",
        borderColor: fr.up[i] ? muted(mode) : statusHex("offline", mode),
        borderThickness: "1",
        toolText: `<b>${l.name}</b>{br}${fr.up[i] ? `${fr.links[i] >= 0 ? "Importing" : "Exporting"} ${fmt(Math.abs(fr.links[i]))} MW` : "Tripped, out of service"}{br}Capacity ${fmt(l.cap)} MW`,
      }))
    : [];

  // A double circuit is two links between the same substations. Each runs through a waypoint
  // offset to its own side, so the pair reads as two lines and an open one stays visible.
  const waypoints: object[] = [];
  const circuits = LEVEL_CIRCUITS[level].flatMap((ci) => {
    const cd = CIRCUITS[ci];
    const v = fr.load[ci];
    const sel = picked.circuit === cd.id;
    const flow = fr.flow[ci];
    const open = OPEN[ci];
    const status = loadStatus(v);
    const color = open ? statusHex("offline", mode) : loadColor(mode, v);
    const dyn = RATING_A[ci] * fr.dlr[SUB_BY_ID[cd.from].region];
    const showLabel = !open && (v > 75 || sel) && !narrow;
    const toolText = open
      ? `<b>${circuitName(cd)}</b>{br}Out for maintenance, breakers open`
      : `<b>${circuitName(cd)}</b>{br}${fmt(Math.abs(flow))} MW, ${fmt(ampsOf(ci, flow))} A{br}${pctText(v)}% of static rating ${fmt(RATING_A[ci])} A{br}Dynamic rating ${fmt(dyn)} A`;
    const style = {
      color,
      alpha: status === "critical" && blink ? "30" : open ? "80" : "100",
      strength: String(open ? 0.6 : sel ? 1.9 : Math.min(1.7, 0.7 + Math.abs(flow) / 1400)),
      dashed: open ? "1" : "0",
      dashLen: "4",
      dashGap: "4",
      toolText,
    };
    const forward = !open && flow > 1;
    const backward = !open && flow < -1;
    if (!cd.n) return [{ ...style, from: cd.from, to: cd.to, arrowAtStart: backward ? "1" : "0", arrowAtEnd: forward ? "1" : "0", label: showLabel ? `${pctText(v)}%` : "" }];
    const [wx, wy] = circuitPath(ci, narrow)[1];
    const id = `W-${cd.id}`;
    waypoints.push({
      id,
      label: "",
      x: String(wx),
      y: String(wy),
      shape: "circle",
      radius: "1",
      color,
      alpha: "0",
      borderAlpha: "0",
      toolText,
    });
    return [
      { ...style, from: cd.from, to: id, arrowAtStart: backward ? "1" : "0", arrowAtEnd: "0", label: "" },
      { ...style, from: id, to: cd.to, arrowAtStart: "0", arrowAtEnd: forward ? "1" : "0", label: showLabel && cd.n === 2 ? `${pctText(v)}%` : "" },
    ];
  });
  const linkConnectors = showLinks
    ? LINKS.map((l, i) => {
        const mw = fr.links[i];
        const up = fr.up[i];
        return {
          from: `L-${l.id}`,
          to: l.bus,
          color: up ? SERIES.importFlow[mode] : statusHex("offline", mode),
          alpha: up ? "75" : "60",
          strength: String(up ? 0.6 + Math.abs(mw) / 2200 : 0.6),
          arrowAtStart: up && mw < 0 ? "1" : "0",
          arrowAtEnd: up && mw > 0 ? "1" : "0",
          dashed: up ? "0" : "1",
          dashLen: "3",
          dashGap: "3",
          label: "",
          toolText: `<b>${l.name}</b>{br}${up ? `${mw >= 0 ? "Import" : "Export"} ${fmt(Math.abs(mw))} MW` : "Tripped"}`,
        };
      })
    : [];

  return {
    chart: {
      ...chartSkin(mode),
      // The dots of PowerFlow run behind the chart.
      bgAlpha: "0",
      canvasBgAlpha: "0",
      animation: "0",
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      baseFontSize: "12",
      baseFontColor: ink(mode),
      valueFontColor: ink(mode),
      valueFontSize: "12",
      valueBgColor: surface(mode),
      valueBgAlpha: "85",
      chartTopMargin: "6",
      chartBottomMargin: "30",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      canvasPadding: "0",
    },
    dataset: [{ data: [...waypoints, ...nodes, ...linkNodes] }],
    connectors: [{ stdThickness: narrow ? "2" : "3", connector: [...circuits, ...linkConnectors] }],
  };
}

/**
 * The grid on Home, as a single-line schema that reads from left to right: the plants that make the power, the two
 * voltage levels of the grid with a transformer on each way between them, and the places that use it.
 */
export const LAYOUT = {
  sources: [
    { id: "wind", label: "Wind", y: 88, color: "#12b981", mix: 0 },
    { id: "nuclear", label: "Nuclear", y: 69, color: "#7127ea", mix: 3 },
    { id: "solar", label: "Solar", y: 50, color: "#ffb81f", mix: 1 },
    { id: "gas", label: "Gas", y: 31, color: "#ff7a3d", mix: 2 },
    { id: "imports", label: "Imports", y: 12, color: "#2f8cff", mix: 6 },
  ],
  uses: [
    { id: "homes", label: "Homes", y: 85 },
    { id: "industry", label: "Factories", y: 62 },
    { id: "rail", label: "Trains", y: 38 },
    { id: "offices", label: "Offices", y: 14 },
  ],
  transformers: [78, 50, 22],
  /** Where the columns stand: the sources, the 400 kV and the 132 kV busbar with the transformers between them, and the users. */
  x: { sources: 9, high: 37, transformers: 50, low: 63, uses: 91 },
  /** The power has one color once the sources have mixed. */
  mixed: "#a06bff",
  use: "#e0479e",
} as const;

/** A line on a diagram, in its axis units, and the power along it. A minus means from its end to its start. */
export interface FlowLine {
  points: [number, number][];
  mw: number;
  /** The color of its dots. */
  color?: string;
}

/** The lines of the schema, each in the direction the power flows. */
export function schemaLines(fr: Frame): (FlowLine & { id: string })[] {
  const { sources, uses, transformers, x, mixed } = LAYOUT;
  return [
    ...sources.map(({ id, y, color, mix }) => ({ id, points: [[x.sources, y], [x.high, y]] as [number, number][], mw: Math.max(0, fr.mix[mix]), color })),
    ...transformers.map((y, i) => ({ id: `t${i}`, points: [[x.high, y], [x.low, y]] as [number, number][], mw: fr.demand / transformers.length, color: mixed })),
    ...uses.map(({ id, y }) => ({ id, points: [[x.low, y], [x.uses, y]] as [number, number][], mw: fr.demand / uses.length, color: mixed })),
  ];
}

/** The lines of one voltage level, as they stand on the full diagram. */
export const levelLines = (level: Level, fr: Frame, narrow: boolean): FlowLine[] => LEVEL_CIRCUITS[level].filter((ci) => !OPEN[ci]).map((ci) => ({ points: circuitPath(ci, narrow), mw: fr.flow[ci] }));

/** Power as people say it: 9.4 GW. */
const inGw = (mw: number) => `${(Math.max(0, mw) / 1000).toFixed(1)} GW`;

/** The schema as a drag-node chart. The signs of the plants and of the places that use the power are drawn over it. */
export function schemaSource(fr: Frame, mode: ChartMode, narrow: boolean) {
  const { sources, uses, transformers, x, use } = LAYOUT;
  const { chart } = networkSource("400", fr, mode, narrow, { sub: null, circuit: null }, false);
  const wire = mode === "dark" ? "#454a60" : "#d3cdea";
  const line = ink(mode);
  const size = narrow ? 34 : 46;
  /** An end of a busbar or of a line, which has no mark of its own. */
  const end = (id: string, px: number, y: number) => ({ id, x: String(px), y: String(y), label: "", shape: "circle", radius: "1", alpha: "0", showToolTip: "0" });
  const box = (id: string, px: number, y: number, color: string, toolText: string) => ({ id, x: String(px), y: String(y), label: "", shape: "rectangle", width: String(size), height: String(size), color, alpha: "100", toolText });
  const words = (text: string, px: number, y: number, extra = {}) => ({ text, x: String(px), y: String(y), fontSize: narrow ? "11" : "13", color: line, allowDrag: "0", ...extra });
  const link = (from: string, to: string, strength: number, color = wire) => ({ from, to, color, strength: String(strength), arrowAtStart: "0", arrowAtEnd: "0", label: "", showToolTip: "0" });
  /** A transformer: what the pointer finds under its two rings, which are drawn over the chart. */
  const transformer = (id: string, y: number) => ({ id, x: String(x.transformers), y: String(y), label: "", shape: "rectangle", width: narrow ? "30" : "42", height: narrow ? "20" : "28", color: surface(mode), alpha: "100", toolText: "<b>Transformer</b>{br}400 kV to 132 kV" });
  const under = narrow ? 7 : 7.6;
  return {
    chart: { ...chart, showPlotBorder: "0" },
    dataset: [
      {
        data: [
          ...[["high", x.high], ["low", x.low]].flatMap(([id, px]) => [end(`${id}-top`, px as number, 95), end(`${id}-end`, px as number, 4)]),
          ...sources.flatMap(({ id, label, y, color, mix }) => [box(id, x.sources, y, color, `<b>${label}</b>{br}${inGw(fr.mix[mix])} into the grid`), end(`${id}-high`, x.high, y)]),
          ...transformers.flatMap((y, i) => [end(`t${i}-high`, x.high, y), end(`t${i}-low`, x.low, y), transformer(`t${i}`, y)]),
          ...uses.flatMap(({ id, label, y }) => [end(`${id}-low`, x.low, y), box(id, x.uses, y, use, `<b>${label}</b>{br}Takes power from the 132 kV grid`)]),
        ],
      },
    ],
    labels: {
      label: [
        ...sources.map(({ label, y, mix }) => words(narrow ? label : `${label}, ${inGw(fr.mix[mix])}`, x.sources, y - under)),
        ...uses.map(({ label, y }) => words(label, x.uses, y - under)),
        words("400 kV", x.high, 98.5),
        words("132 kV", x.low, 98.5),
      ],
    },
    connectors: [
      {
        stdThickness: "2",
        connector: [
          ...sources.map(({ id }) => link(id, `${id}-high`, 1)),
          ...transformers.map((_, i) => link(`t${i}-high`, `t${i}-low`, 1)),
          ...uses.map(({ id }) => link(`${id}-low`, id, 1)),
          link("high-top", "high-end", 4, line),
          link("low-top", "low-end", 4, line),
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------- frequency

const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 1000) };

function streamBase(mode: ChartMode, narrow: boolean, count: number) {
  return {
    ...chartSkin(mode),
    ...DASH_CHART_TEXT,
    ...cadence,
    animation: "0",
    numDisplaySets: String(count),
    showRealTimeValue: "0",
    showLegend: "0",
    labelDisplay: "none",
    showLabels: "1",
    chartLeftMargin: narrow ? "4" : "2",
    chartRightMargin: "6",
    chartTopMargin: "10",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
    drawAnchors: "0",
  };
}

export interface Point {
  t: number;
  v: number;
  /** Whether this point carries a time label on the x axis. */
  show?: boolean;
  /** Label text when it differs from the point's own time, such as the round hour it follows. */
  label?: string;
}

const crossed = (prev: number, t: number, every: number) => Math.floor(t / every) > Math.floor(prev / every);

/** Frequency trace with the operational band shaded and the statutory limits drawn. */
export function freqSource(points: Point[], mode: ChartMode, narrow: boolean, count = points.length) {
  const warn = toneHex("warn", mode);
  const bad = toneHex("bad", mode);
  return {
    chart: {
      ...streamBase(mode, narrow, count),
      chartBottomMargin: "30",
      yAxisMinValue: "49.4",
      yAxisMaxValue: "50.6",
      setAdaptiveYMin: "0",
      setAdaptiveSYMin: "0",
      numDivLines: "5",
      yAxisValueDecimals: "1",
      forceYAxisValueDecimals: "1",
      decimals: "3",
      numberSuffix: " Hz",
      lineThickness: "2",
      plotToolText: "$label, <b>$dataValue</b>",
      showToolTip: "1",
      yAxisName: narrow ? "" : "Hz",
    },
    categories: [{ category: points.map((p) => ({ label: p.label ?? clock(p.t, false), showLabel: p.show ? "1" : "0" })) }],
    dataset: [{ seriesname: "Frequency", color: SERIES.freq[mode], data: points.map((p) => ({ value: p.v.toFixed(3) })) }],
    trendlines: [
      {
        line: [
          { startValue: String(BAND.op[0]), endValue: String(BAND.op[1]), isTrendZone: "1", color: toneHex("ok", mode), alpha: mode === "dark" ? "10" : "9", displayValue: " " },
          { startValue: String(BAND.op[0]), color: warn, alpha: "55", dashed: "1", dashLen: "3", dashGap: "3", thickness: "1", displayValue: " " },
          { startValue: String(BAND.op[1]), color: warn, alpha: "55", dashed: "1", dashLen: "3", dashGap: "3", thickness: "1", displayValue: " " },
          { startValue: String(BAND.stat[0]), color: bad, alpha: "65", dashed: "1", dashLen: "5", dashGap: "3", thickness: "1", displayValue: " " },
          { startValue: String(BAND.stat[1]), color: bad, alpha: "65", dashed: "1", dashLen: "5", dashGap: "3", thickness: "1", displayValue: " " },
        ],
      },
    ],
  };
}

export const freqFeed = (p: Point) => `&label=${clock(p.t, false)}&showLabel=${p.show ? "1" : "0"}&value=${p.v.toFixed(3)}`;

// ---------------------------------------------------------------- generation mix

const gw = (mw: number) => (Math.max(0, mw) / 1000).toFixed(2);

const tripIn = (prev: number, t: number, trips: number[]) => trips.some((x) => x > prev && x <= t);
const tripColor = (mode: ChartMode) => toneHex("bad", mode).replace("#", "");

export function mixSource(rows: MixRow[], mode: ChartMode, narrow: boolean, labelEvery: number, trips: number[], count = rows.length) {
  return {
    chart: {
      ...streamBase(mode, narrow, count),
      chartBottomMargin: "30",
      yAxisMinValue: "0",
      yAxisMaxValue: "45",
      setAdaptiveYMin: "0",
      numDivLines: "4",
      numberSuffix: " GW",
      decimals: "1",
      yAxisName: narrow ? "" : "GW",
      plotFillAlpha: "88",
      showPlotBorder: "0",
      plotToolText: "$seriesName, $label{br}<b>$dataValue</b>",
      showToolTip: "1",
      vLineLabelBgColor: surface(mode),
      showVLineLabelBorder: "0",
    },
    categories: [
      {
        category: rows.flatMap((r, i) => {
          const show = i > 0 && crossed(rows[i - 1].t, r.t, labelEvery);
          const cat = { label: clock(show ? Math.floor(r.t / labelEvery) * labelEvery : r.t, false), showLabel: show ? "1" : "0" };
          const trip = i > 0 && tripIn(rows[i - 1].t, r.t, trips);
          return trip ? [{ vline: "true", label: "Trip", color: toneHex("bad", mode), dashed: "1", thickness: "1" }, cat] : [cat];
        }),
      },
    ],
    dataset: mixKey(mode).map((m, i) => ({ seriesname: m.name, color: m.color, data: rows.map((r) => ({ value: gw(mixValues(r)[i]) })) })),
  };
}

export const mixFeed = (r: MixRow, show: boolean, prev: number, trips: number[], mode: ChartMode) =>
  `${tripIn(prev, r.t, trips) ? `&vline=1&vLineLabel=Trip&vLineColor=${tripColor(mode)}&vLineDashed=1&vLineThickness=1` : ""}&label=${clock(r.t, false)}&showLabel=${show ? "1" : "0"}&value=${mixValues(r).map(gw).join("|")}`;

// ---------------------------------------------------------------- interconnectors

export function linksSource(fr: Frame, mode: ChartMode, narrow: boolean) {
  const span = Math.max(1500, Math.ceil(Math.max(...fr.links.map(Math.abs)) / 500) * 500);
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      chartBottomMargin: "30",
      animation: "0",
      showValues: "1",
      showLegend: "0",
      yAxisMinValue: String(-span),
      yAxisMaxValue: String(span),
      setAdaptiveYMin: "0",
      numDivLines: "5",
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
      numberSuffix: " MW",
      decimals: "0",
      valueFontColor: ink(mode),
      valueFontSize: "12",
      placeValuesInside: "0",
      plotSpacePercent: "38",
      showZeroPlane: "1",
      zeroPlaneColor: ink(mode),
      zeroPlaneAlpha: "45",
      zeroPlaneThickness: "1",
      chartLeftMargin: "0",
      chartRightMargin: "10",
      plotToolText: "$label{br}<b>$displayValue</b>",
    },
    data: LINKS.map((l, i) => {
      const up = fr.up[i];
      const mw = fr.links[i];
      return {
        label: narrow ? l.id : l.name,
        tooltext: `${l.name}, ${l.short}{br}<b>${up ? `${mw >= 0 ? "Import" : "Export"} ${fmt(Math.abs(mw))} MW` : "Tripped"}</b>{br}Capacity ${fmt(l.cap)} MW`,
        value: up ? mw.toFixed(0) : "0",
        color: up ? (mw >= 0 ? SERIES.importFlow[mode] : SERIES.exportFlow[mode]) : statusHex("offline", mode),
        displayValue: up ? `${mw >= 0 ? "+" : "−"}${fmt(Math.abs(mw))}` : "Tripped",
      };
    }),
  };
}

// ---------------------------------------------------------------- top circuits

// ---------------------------------------------------------------- transformers

export const HEAT_BANDS = [
  { min: -50, max: 50, label: "Under 50 °C" },
  { min: 50, max: 70, label: "50 to 70 °C" },
  { min: 70, max: 90, label: "70 to 90 °C" },
  { min: 90, max: SGT_LIMIT, label: `90 to ${SGT_LIMIT} °C` },
  { min: SGT_LIMIT, max: 400, label: `Over ${SGT_LIMIT} °C` },
];

const HEAT_COLORS: Record<ChartMode, string[]> = {
  dark: ["#1c3a40", "#2f6b78", "#8a6418", "#c9621f", "#ff5d6c"],
  light: ["#d9eff2", "#9fd0dc", "#f8cf7c", "#f2934a", "#e5384c"],
};
export const heatColor = (mode: ChartMode, i: number) => HEAT_COLORS[mode][i];

export interface HeatCell {
  hour: number;
  values: number[];
}

/** Hottest reading in each of the last 24 hours, one row per transformer. */
export function heatCells(minutes: MinuteRow[], now: Frame): HeatCell[] {
  const end = Math.floor(now.t / 3600);
  const cells: HeatCell[] = [];
  for (let h = end - 23; h <= end; h++) cells.push({ hour: h, values: SGTS.map(() => -Infinity) });
  const put = (t: number, hot: number[]) => {
    const k = Math.floor(t / 3600) - (end - 23);
    if (k < 0 || k > 23) return;
    hot.forEach((v, i) => (cells[k].values[i] = Math.max(cells[k].values[i], v)));
  };
  for (let i = minutes.length - 1; i >= 0; i--) {
    if (minutes[i].t < (end - 23) * 3600) break;
    if (minutes[i].t <= now.t) put(minutes[i].t, minutes[i].hot);
  }
  put(now.t, now.hot);
  return cells;
}

export function heatSource(cells: HeatCell[], mode: ChartMode, narrow: boolean, picked: number) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showValues: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: narrow ? "1" : "1.5",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      chartTopMargin: "2",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      chartBottomMargin: "30",
      labelFontSize: "12",
      showHoverEffect: "1",
      plotFillHoverAlpha: "80",
      xAxisLabelsOnTop: "0",
    },
    rows: { row: SGTS.map((g, i) => ({ id: g.id, label: `${i === picked ? "› " : ""}${narrow ? g.name.replace(/ SGT/, " ").replace("Thurlow Edge", "Thurlow").replace("Hollin Cross", "Hollin").replace("Corrin Moor", "Corrin") : g.name}` })) },
    columns: { column: cells.map((c, k) => ({ id: `h${k}`, label: (23 - k) % (narrow ? 12 : 6) === 0 ? `${String(((c.hour % 24) + 24) % 24).padStart(2, "0")}:00` : " " })) },
    dataset: [
      {
        data: SGTS.flatMap((g, i) =>
          cells.map((c, k) => {
            const v = c.values[i];
            return {
              rowid: g.id,
              columnid: `h${k}`,
              value: Number.isFinite(v) ? v.toFixed(0) : "",
              toolText: `<b>${g.name}</b>{br}${String(((c.hour % 24) + 24) % 24).padStart(2, "0")}:00 hour{br}Hottest ${Number.isFinite(v) ? v.toFixed(0) : "–"} °C, limit ${SGT_LIMIT} °C`,
            };
          }),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "-50",
      color: HEAT_BANDS.map((b, i) => ({ code: HEAT_COLORS[mode][i], minValue: String(b.min), maxValue: String(b.max), label: b.label })),
    },
  };
}

// ---------------------------------------------------------------- response holding

export function responseSource(held: number[][], req: number[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      chartBottomMargin: "30",
      animation: "1",
      animationDuration: "0.4",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "1200",
      setAdaptiveYMin: "0",
      numDivLines: "4",
      numberSuffix: " MW",
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
      decimals: "0",
      plotSpacePercent: "45",
      labelFontSize: narrow ? "12" : "13",
      labelDisplay: narrow ? "rotate" : "auto",
      slantLabel: "1",
      lineThickness: "2",
      drawAnchors: "1",
      anchorRadius: "4",
      anchorBorderThickness: "0",
      chartRightMargin: "8",
      plotToolText: "$label{br}$seriesName <b>$dataValue</b>",
    },
    categories: [{ category: SERVICES.map((s) => ({ label: s })) }],
    dataset: [
      ...PROVIDERS.map((p, k) => ({ seriesname: p, color: PROVIDER_COLORS[mode][k], data: held.map((row) => ({ value: row[k].toFixed(0) })) })),
      {
        seriesname: "Requirement",
        renderAs: "line",
        color: ink(mode),
        alpha: "85",
        dashed: "1",
        dashLen: "4",
        dashGap: "3",
        anchorBgColor: ink(mode),
        anchorBorderColor: ink(mode),
        data: req.map((v) => ({ value: v.toFixed(0) })),
      },
    ],
  };
}

// ---------------------------------------------------------------- balancing cost

export const money = (pounds: number) => {
  const sign = pounds < 0 ? "−" : "";
  const a = Math.abs(pounds);
  return a >= 1e6 ? `${sign}£${(a / 1e6).toFixed(2)}m` : `${sign}£${Math.round(a / 1000)}k`;
};

export function costSource(cost: number[], mode: ChartMode, narrow: boolean) {
  const steps = narrow ? ["Energy", "Constraints", "Reserve"] : ["Energy imbalance", "Constraints", "Reserve and response"];
  // Each step its own colour; a step that saved money shows in the "good" tone.
  const colors = mode === "dark" ? ["#b9a8ff", "#ff9f5a", "#5b8def"] : ["#6d4bff", "#d9671c", "#3f6fd8"];
  const total = cost[0] + cost[1] + cost[2];
  const partials = [cost[0], cost[0] + cost[1], total];
  const top = Math.max(0, ...partials);
  const bottom = Math.min(0, ...partials);
  // Round axis steps of £500k, or £1m on a big day, with room above the tallest bar.
  const stepK = top - bottom > 4e6 ? 1000 : 500;
  const highK = Math.max(stepK, Math.ceil((top * 1.15) / 1000 / stepK) * stepK);
  const lowK = Math.floor((bottom * 1.15) / 1000 / stepK) * stepK;
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      chartBottomMargin: "30",
      animation: "1",
      animationDuration: "0.4",
      showValues: "1",
      showSumAtEnd: "0",
      // A waterfall scrolls by itself once a bar gets narrower than about 40 px. The three steps and the total stay in view.
      numVisiblePlot: "4",
      yAxisMinValue: String(lowK),
      numDivLines: String(Math.max(1, Math.round((highK - lowK) / stepK) - 1)),
      adjustDiv: "0",
      numberPrefix: "£",
      numberSuffix: "k",
      formatNumberScale: "0",
      decimals: "0",
      valueFontColor: ink(mode),
      placeValuesInside: "0",
      yAxisMaxValue: String(highK),
      plotSpacePercent: "40",
      connectorDashed: "1",
      connectorColor: muted(mode),
      labelFontSize: narrow ? "12" : "13",
      chartRightMargin: "8",
      plotToolText: "$label{br}<b>$displayValue</b>",
    },
    data: [
      ...steps.map((label, i) => ({ label, value: (cost[i] / 1000).toFixed(0), color: cost[i] < 0 ? toneHex("ok", mode) : colors[i], displayValue: money(cost[i]) })),
      { label: "Total today", isSum: "1", color: mode === "dark" ? "#5fdcc0" : "#0f9f8f", displayValue: money(total) },
    ],
  };
}

// ---------------------------------------------------------------- circuit detail

export function circuitSource(ci: number, rows: MinuteRow[], fr: Frame, mode: ChartMode, narrow: boolean, step: number) {
  const region = SUB_BY_ID[CIRCUITS[ci].from].region;
  const r = RATING_A[ci];
  const pts = rows.filter((_, i) => (rows.length - 1 - i) % step === 0);
  const amps = (row: MinuteRow) => (row.load[ci] / 100) * r;
  const labelEvery = step === 1 ? 15 : 16;
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil((r * 1.3) / 500) * 500),
      setAdaptiveYMin: "0",
      numDivLines: "4",
      yAxisName: narrow ? "" : "Amps",
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
      decimals: "0",
      lineThickness: "2",
      drawAnchors: "0",
      labelDisplay: "none",
      chartRightMargin: "4",
      plotToolText: "$label{br}$seriesName <b>$dataValue</b>",
    },
    categories: [
      {
        category: [
          ...pts.map((row, i) => ({ label: clock(row.t, false), showLabel: (pts.length - 1 - i) % labelEvery === 0 && i < pts.length - 8 ? "1" : "0" })),
          { label: "Now", showLabel: "1" },
        ],
      },
    ],
    dataset: [
      { seriesname: "Current", renderAs: "line", color: SERIES.current[mode], data: [...pts.map((row) => ({ value: amps(row).toFixed(0) })), { value: ampsOf(ci, fr.flow[ci]).toFixed(0) }] },
      {
        seriesname: "Static rating",
        renderAs: "line",
        color: toneHex("warn", mode),
        dashed: "1",
        dashLen: "5",
        dashGap: "3",
        lineThickness: "1.5",
        data: [...pts.map(() => ({ value: String(r) })), { value: String(r) }],
      },
      {
        seriesname: "Dynamic rating",
        renderAs: "line",
        color: SERIES.dynamic[mode],
        dashed: "1",
        dashLen: "2",
        dashGap: "2",
        lineThickness: "1.5",
        data: [...pts.map((row) => ({ value: (r * row.dlr[region]).toFixed(0) })), { value: (r * fr.dlr[region]).toFixed(0) }],
      },
    ],
  };
}

