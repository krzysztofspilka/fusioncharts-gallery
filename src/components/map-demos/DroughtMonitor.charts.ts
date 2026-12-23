/**
 * Chart configs for the drought monitor. Pure builders: each reads one weekly frame of the model and
 * returns FusionCharts JSON, so the component can push it through `setJSONData`.
 */

import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { RESERVOIRS, STATES, toUs, type Reservoir, type StateFrame, type StateGeo } from "./DroughtMonitor.geo";
import {
  CAT_CODE,
  CAT_NAME,
  changeOver,
  dateText,
  droughtRun,
  FRAMES,
  inDrought,
  level,
  LOW_LEVEL,
  monthOf,
  severe,
  shares,
  WEEKS,
  YEAR_START,
  type CountyModel,
  type Model,
} from "./DroughtMonitor.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#2a2e3a", light: "#e3e6ed" };
const EDGE: Pair = { dark: "#14161d", light: "#ffffff" };
const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };

/** The Drought Monitor's own colours, from pale yellow D0 to dark red D4, nudged for a dark page. */
export const CAT_COLOR: Pair[] = [
  LAND,
  { dark: "#ece070", light: "#ffe45c" },
  { dark: "#f4c77c", light: "#fbcd72" },
  { dark: "#ff9f1c", light: "#ffa200" },
  { dark: "#e8412c", light: "#e01d0b" },
  { dark: "#a3171f", light: "#730000" },
];

/** Change maps: greens for better, oranges for worse, buckets -3 to +3. */
export const CHANGE_COLOR: Pair[] = [
  { dark: "#1f8f5f", light: "#18784b" },
  { dark: "#3fbf7f", light: "#47a96b" },
  { dark: "#93d5a9", light: "#a6dab4" },
  LAND,
  { dark: "#f7cb8e", light: "#fdd29a" },
  { dark: "#f08a24", light: "#ee7d14" },
  { dark: "#b8500f", light: "#a8430a" },
];

/** Water for reservoir markers and gauges. */
export const WATER: Pair = { dark: "#5b8def", light: "#2f66d6" };
export const LOW: Pair = { dark: "#ff5d6c", light: "#d92d3f" };
const WATCH: Pair = { dark: "#f5a623", light: "#b86e00" };

/** States: share of area in severe drought or worse. Stops sit low because a few percent already matters. */
export const SEVERE_RAMP: { value: number; c: Pair }[] = [
  { value: 0, c: LAND },
  { value: 2, c: CAT_COLOR[2] },
  { value: 15, c: CAT_COLOR[3] },
  { value: 40, c: CAT_COLOR[4] },
  { value: 80, c: CAT_COLOR[5] },
];

export const CHANGE_WINDOWS = [1, 4, 12, 52] as const;
export type Window = (typeof CHANGE_WINDOWS)[number];
export type MapMode = "current" | "change";
export type View = "US" | string;

/** State net change buckets, in percent of area that got worse minus area that got better. */
const NET_BUCKETS = [-40, -15, -3, 3, 15, 40];

export const fmtPct = (x: number) => `${Math.round(x * 100)}%`;
const pts = (x: number) => {
  const n = Math.round(x * 100);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} ${Math.abs(n) === 1 ? "pt" : "pts"}`;
};
export const windowText = (n: number) => (n === 1 ? "1 week" : n === 52 ? "52 weeks" : `${n} weeks`);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, rows: [string, string][], foot?: string, swatch?: string): string {
  const dot = swatch ? `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:${swatch}"></span>` : "";
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:210px;line-height:1.55"><div style="font-weight:600;font-size:13px;margin-bottom:4px">${dot}${esc(title)}</div>${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Change bucket index (0 to 6) for a category difference. */
const diffBucket = (d: number) => clamp(Math.round(d), -3, 3) + 3;

/** Change bucket index (0 to 6) for a state's net change in percent. */
function netBucket(net: number): number {
  let i = 0;
  while (i < NET_BUCKETS.length && net > NET_BUCKETS[i]) i++;
  // Buckets: <=-40, -40..-15, -15..-3, -3..3, 3..15, 15..40, >=40
  return i;
}

/* The maps ---------------------------------------------------------------------------------------- */

function mapChart(mode: ChartMode, narrow: boolean, county: boolean) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    toolTipBgAlpha: "96",
    showMarkerLabels: narrow ? "0" : "1",
    showMarkerToolTip: "1",
    markerFontSize: "11",
    markerFontColor: INK[mode],
    markerFont: "Inter, system-ui, sans-serif",
    // Percent-full labels sit on a small plate so they stay readable over any category colour.
    markerLabelBgColor: SURFACE[mode],
    markerLabelBorderColor: SURFACE[mode],
    adjustViewPortForMarkers: "0",
    nullEntityColor: LAND[mode],
    nullEntityAlpha: "100",
    entityBorderColor: EDGE[mode],
    entityBorderThickness: county ? "0.4" : "0.8",
    entityBorderAlpha: county ? "70" : "100",
    ...mapHover(mode),
    showMarkerHoverEffect: "1",
    markerBorderHoverColor: INK[mode],
    markerBorderHoverThickness: "2",
    chartTopMargin: "4",
    chartBottomMargin: "4",
    chartLeftMargin: "0",
    chartRightMargin: "0",
  };
}

function severeRange(mode: ChartMode) {
  return {
    gradient: "1",
    minvalue: "0",
    code: SEVERE_RAMP[0].c[mode],
    color: SEVERE_RAMP.slice(1).concat([{ value: 100, c: CAT_COLOR[5] }]).map((r) => ({ maxvalue: String(r.value), code: r.c[mode] })),
  };
}

function catRange(mode: ChartMode) {
  return { gradient: "0", color: CAT_COLOR.map((c, i) => ({ minvalue: String(i - 0.5), maxvalue: String(i + 0.5), code: c[mode] })) };
}

function changeRange(mode: ChartMode) {
  return { gradient: "0", color: CHANGE_COLOR.map((c, i) => ({ minvalue: String(i - 0.5), maxvalue: String(i + 0.5), code: c[mode] })) };
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

/** The ramp colour for a share in percent, the same interpolation the map's gradient uses. */
function severeColor(value: number, mode: ChartMode): string {
  if (value <= 0) return SEVERE_RAMP[0].c[mode];
  for (let i = 1; i < SEVERE_RAMP.length; i++) {
    const a = SEVERE_RAMP[i - 1];
    const b = SEVERE_RAMP[i];
    if (value <= b.value) return mix(a.c[mode], b.c[mode], (value - a.value) / (b.value - a.value));
  }
  return SEVERE_RAMP[SEVERE_RAMP.length - 1].c[mode];
}

export interface Frame {
  model: Model;
  /** Week index, YEAR_START to WEEKS - 1. */
  w: number;
  mode: MapMode;
  window: Window;
  theme: ChartMode;
  narrow: boolean;
  /** Map width in pixels: marker sizes follow it. */
  width: number;
  selectedReservoir: string | null;
  selectedCounty: string | null;
}

/** The valid date in the map's corner, kept clear of the FusionCharts credit on the left. */
function stamp(f: Frame, sub: string) {
  if (f.narrow) return undefined;
  const ink = INK[f.theme];
  return {
    autoScale: "0",
    groups: [
      {
        id: "dm-stamp",
        items: [
          { id: "dm-bg", type: "rectangle", x: "$chartEndX - 214", y: "$chartEndY - 74", toX: "$chartEndX - 10", toY: "$chartEndY - 12", radius: "8", fillColor: SURFACE[f.theme], fillAlpha: "82", alpha: "82", color: SURFACE[f.theme], showBorder: "0" },
          { id: "dm-valid", type: "text", text: `Valid ${dateText(f.w)}`, x: "$chartEndX - 24", y: "$chartEndY - 54", align: "right", fontSize: 16, bold: "1", color: ink },
          { id: "dm-sub", type: "text", text: sub, x: "$chartEndX - 24", y: "$chartEndY - 30", align: "right", fontSize: 11, color: MUTED[f.theme] },
        ],
      },
    ],
  };
}

function weekNo(w: number) {
  return `Week ${w - YEAR_START} of ${FRAMES - 1}`;
}

/** Marker radius in pixels from capacity: area follows capacity. */
export function reservoirRadius(capacity: number, width: number): number {
  const s = clamp(width / 1180, 0.5, 1.1);
  return (3.6 + 10.5 * Math.sqrt(capacity / 26.1)) * s;
}

export function levelTone(pct: number): "low" | "watch" | "ok" {
  return pct < LOW_LEVEL ? "low" : pct < 55 ? "watch" : "ok";
}

function levelColor(pct: number, mode: ChartMode): string {
  const t = levelTone(pct);
  return t === "low" ? LOW[mode] : t === "watch" ? WATCH[mode] : WATER[mode];
}

function reservoirTip(model: Model, k: number, w: number, foot: string): string {
  const r = RESERVOIRS[k];
  const now = level(model, k, w);
  const before = level(model, k, Math.max(0, w - 4));
  const d = now - before;
  return card(
    r.name,
    [
      ["Full", `${Math.round(now)}%`],
      ["4 weeks ago", `${Math.round(before)}%`],
      ["Change", `${d >= 0 ? "+" : "−"}${Math.abs(Math.round(d))} pts`],
      ["Capacity", `${r.capacity.toFixed(1)}M acre-feet`],
      ["State", r.states.join(", ")],
    ],
    now < LOW_LEVEL ? `Below ${LOW_LEVEL}%. ${foot}` : foot,
    levelColor(now, "dark"),
  );
}

function reservoirMarkers(f: Frame, place: (r: Reservoir) => { x: number; y: number } | null) {
  const items: object[] = [];
  RESERVOIRS.forEach((r, k) => {
    const p = place(r);
    if (!p) return;
    const pct = level(f.model, k, f.w);
    const sel = f.selectedReservoir === r.id;
    items.push({
      id: `r-${r.id}`,
      shapeid: "circle",
      x: p.x.toFixed(2),
      y: p.y.toFixed(2),
      radius: reservoirRadius(r.capacity, f.width).toFixed(1),
      fillcolor: WATER[f.theme],
      fillalpha: f.theme === "dark" ? "55" : "45",
      bordercolor: sel ? INK[f.theme] : levelColor(pct, f.theme),
      borderthickness: sel ? "3" : pct < LOW_LEVEL ? "2.4" : "1.4",
      borderalpha: "100",
      label: `${Math.round(pct)}%`,
      labelpos: r.labelPos,
      tooltext: reservoirTip(f.model, k, f.w, "Click to show its gauge"),
    });
  });
  return items;
}

function stateTip(f: Frame, i: number): string {
  const st = STATES[i];
  const s = shares(f.model, i, f.w);
  const top = s.reduce((best, v, c) => (c > 0 && v > 0.005 ? c : best), 0);
  if (f.mode === "change") {
    const ch = changeOver(f.model, f.w, f.window);
    return card(
      st.name,
      [
        [`Worse than ${windowText(f.window)} ago`, fmtPct(ch.worse[i])],
        ["Better", fmtPct(ch.better[i])],
        ["Severe or worse now", fmtPct(severe(s))],
        ["Worst category", top ? CAT_CODE[top] : "None"],
      ],
      st.drill ? "Click to open its counties" : undefined,
      CHANGE_COLOR[netBucket((ch.worse[i] - ch.better[i]) * 100)][f.theme],
    );
  }
  const before = shares(f.model, i, Math.max(0, f.w - 1));
  return card(
    st.name,
    [
      ["Severe or worse (D2 to D4)", fmtPct(severe(s))],
      ["In drought (D1 to D4)", fmtPct(inDrought(s))],
      ["Abnormally dry or worse", fmtPct(1 - s[0])],
      ["Since last week", pts(severe(s) - severe(before))],
      ["Worst category", top ? CAT_CODE[top] : "None"],
    ],
    st.drill ? "Click to open its counties" : undefined,
    severeColor(severe(s) * 100, f.theme),
  );
}

/** The national map: states shaded by severe drought, or by how much of each got worse. */
export function nationalSource(f: Frame) {
  const ch = f.mode === "change" ? changeOver(f.model, f.w, f.window) : null;
  const range = ch ? changeRange(f.theme) : severeRange(f.theme);
  const data = STATES.map((st, i) => {
    const value = ch ? netBucket((ch.worse[i] - ch.better[i]) * 100) : clamp(severe(shares(f.model, i, f.w)) * 100, 0, 100);
    return {
      id: st.code,
      value: value.toFixed(2),
      showLabel: "0",
      toolText: stateTip(f, i),
      ...hoverFill(rangeColor(value.toFixed(2), range), f.theme),
    };
  });
  const items = reservoirMarkers(f, (r) => toUs(r.lat, r.lon));
  const s = shares(f.model, null, f.w);
  const ann = stamp(f, f.mode === "change" ? `Change over ${windowText(f.window)}` : `${weekNo(f.w)}, ${fmtPct(severe(s))} severe or worse`);
  return {
    chart: mapChart(f.theme, f.narrow, false),
    colorrange: range,
    data,
    ...(items.length ? { markers: { items } } : {}),
    ...(ann ? { annotations: ann } : {}),
  };
}

/** A state map's first draw, before its counties are known. It carries the full chart settings: a bare map draws labels at NaN. */
export function blankSource(theme: ChartMode, narrow: boolean) {
  return { chart: { ...mapChart(theme, narrow, true), showToolTip: "0" }, colorrange: catRange(theme), data: [] };
}

function countyTip(f: Frame, cm: CountyModel, i: number, st: StateGeo): string {
  const now = cm.cat[i * WEEKS + f.w];
  const from = cm.cat[i * WEEKS + Math.max(0, f.w - f.window)];
  const run = droughtRun(cm, i, f.w);
  const d = now - from;
  const name = /county|parish|borough|city|area/i.test(cm.names[i]) || st.code === "AK" ? cm.names[i] : `${cm.names[i]} ${st.code === "LA" ? "Parish" : "County"}`;
  return card(
    name,
    [
      ["Now", now === 0 ? "No drought" : `${CAT_CODE[now]} ${CAT_NAME[now]}`],
      [`${windowText(f.window)} ago`, from === 0 ? "No drought" : `${CAT_CODE[from]} ${CAT_NAME[from]}`],
      ["Change", d === 0 ? "No change" : `${Math.abs(d)} ${Math.abs(d) === 1 ? "category" : "categories"} ${d > 0 ? "worse" : "better"}`],
      ["In drought for", run === 0 ? "Not in drought" : `${run} ${run === 1 ? "week" : "weeks"}`],
    ],
    "Click for details",
    f.mode === "change" ? CHANGE_COLOR[diffBucket(d)][f.theme] : CAT_COLOR[now][f.theme],
  );
}

/** A state's counties: drought category, or how many categories each moved. */
export function countySource(f: Frame, st: StateGeo, cm: CountyModel, frame: StateFrame) {
  const range = f.mode === "change" ? changeRange(f.theme) : catRange(f.theme);
  const data = cm.ids.map((id, i) => {
    const now = cm.cat[i * WEEKS + f.w];
    const value = f.mode === "change" ? diffBucket(now - cm.cat[i * WEEKS + Math.max(0, f.w - f.window)]) : now;
    const sel = f.selectedCounty === id;
    return {
      id,
      value: String(value),
      toolText: countyTip(f, cm, i, st),
      ...hoverFill(rangeColor(value, range), f.theme),
      ...(sel ? { borderColor: INK[f.theme], borderThickness: "2.2", borderAlpha: "100" } : {}),
    };
  });
  // Only the state's own reservoirs: a marker outside the state would stretch the view.
  const items = st.conus
    ? reservoirMarkers(f, (r) => {
        if (!r.states.includes(st.code)) return null;
        const p = toUs(r.lat, r.lon);
        return frame.fromUs(p.x, p.y);
      })
    : [];
  const s = shares(f.model, st.index, f.w);
  const sub = f.mode === "change" ? `${st.name}, change over ${windowText(f.window)}` : `${st.name}, ${fmtPct(severe(s))} severe or worse`;
  const ann = stamp(f, sub);
  return {
    chart: mapChart(f.theme, f.narrow, true),
    colorrange: range,
    data,
    ...(items.length ? { markers: { items } } : {}),
    ...(ann ? { annotations: ann } : {}),
  };
}

/* Share of area in each category over the year (stacked area) ------------------------------------- */

export function areaSource(model: Model, state: number | null, w: number, theme: ChartMode, narrow: boolean) {
  const weeks: number[] = [];
  for (let t = YEAR_START; t < WEEKS; t++) weeks.push(t);
  const series = [5, 4, 3, 2, 1].map((c) => ({
    seriesname: `${CAT_CODE[c]} ${CAT_NAME[c]}`,
    color: CAT_COLOR[c][theme],
    data: weeks.map((t) => {
      if (t > w) return { value: "" };
      const s = shares(model, state, t);
      const cum = s.slice(c).reduce((a, b) => a + b, 0);
      return {
        value: (s[c] * 100).toFixed(2),
        toolText: `<b>${dateText(t)}</b>{br}${CAT_CODE[c]} ${CAT_NAME[c]}: ${(s[c] * 100).toFixed(1)}%{br}${CAT_CODE[c]} or worse: ${(cum * 100).toFixed(1)}%`,
      };
    }),
  }));
  let lastMonth = -1;
  const category = weeks.map((t) => {
    const m = monthOf(t);
    const show = m !== lastMonth && (!narrow || m % 3 === 0);
    lastMonth = m;
    return { label: dateText(t, false).split(" ")[0], showLabel: show ? "1" : "0" };
  });
  return {
    chart: {
      ...chartSkin(theme),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      numberSuffix: "%",
      decimals: "0",
      plotFillAlpha: "92",
      showPlotBorder: "0",
      drawAnchors: "0",
      drawCrossLine: "1",
      crossLineAlpha: theme === "dark" ? "30" : "20",
      labelDisplay: "none",
      chartTopMargin: "10",
      chartBottomMargin: "28",
      chartRightMargin: "14",
      showToolTipShadow: "0",
    },
    categories: [{ category }],
    dataset: series,
  };
}

/* Biggest weekly degradation (bar chart) ---------------------------------------------------------- */

export interface WorseRow {
  state: number;
  worse: number;
  better: number;
}

export function worseRows(model: Model, w: number, pinned: number | null): WorseRow[] {
  const ch = changeOver(model, w, 1);
  const rows = STATES.map((_, i) => ({ state: i, worse: ch.worse[i], better: ch.better[i] }))
    .filter((r) => STATES[r.state].code !== "DC")
    .sort((a, b) => b.worse - a.worse || a.state - b.state)
    .slice(0, 8);
  if (pinned !== null && !rows.some((r) => r.state === pinned)) rows[rows.length - 1] = { state: pinned, worse: ch.worse[pinned], better: ch.better[pinned] };
  return rows;
}

export function worseSource(rows: WorseRow[], pinned: number | null, w: number, theme: ChartMode, narrow: boolean) {
  const top = Math.max(0.05, ...rows.map((r) => r.worse));
  return {
    chart: {
      ...chartSkin(theme),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      valueFontColor: INK[theme],
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil((top * 100) / 10) * 10),
      numDivLines: "1",
      showYAxisValues: "0",
      divLineAlpha: "0",
      plotSpacePercent: "34",
      chartTopMargin: "4",
      chartBottomMargin: "26",
      chartRightMargin: "28",
      labelFontSize: narrow ? "11" : "12",
      showToolTipShadow: "0",
    },
    data: rows.map((r) => {
      const st = STATES[r.state];
      const sel = r.state === pinned;
      return {
        label: st.name,
        value: (r.worse * 100).toFixed(1),
        color: sel ? INK[theme] : CHANGE_COLOR[r.worse >= 0.15 ? 5 : 4][theme],
        alpha: sel ? "85" : "100",
        toolText: card(st.name, [["Got worse this week", fmtPct(r.worse)], ["Got better", fmtPct(r.better)], ["Week", dateText(w)]], st.drill ? "Click to open its counties" : undefined),
      };
    }),
  };
}

/* Reservoir gauge (cylinder) ---------------------------------------------------------------------- */

export function cylinderSource(pct: number, theme: ChartMode) {
  return {
    chart: {
      ...chartSkin(theme),
      animation: "1",
      lowerLimit: "0",
      upperLimit: "100",
      showValue: "0",
      numberSuffix: "%",
      cylFillColor: levelColor(pct, theme),
      cylGlassColor: theme === "dark" ? "#2a2f3d" : "#e9edf5",
      cylFillHoverColor: levelColor(pct, theme),
      cylRadius: "22",
      cylYScale: "16",
      showTickMarks: "1",
      showTickValues: "0",
      majorTMNumber: "3",
      minorTMNumber: "0",
      tickValueDistance: "4",
      chartTopMargin: "12",
      chartBottomMargin: "8",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      plotToolText: "$value% full",
    },
    value: pct.toFixed(1),
    trendpoints: { point: [{ startValue: String(LOW_LEVEL), color: LOW[theme], thickness: "1", alpha: "80", dashed: "1" }] },
  };
}

