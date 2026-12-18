/**
 * Chart configs for the Outbreak time-lapse. Pure builders: they read one day of a timeline
 * and return FusionCharts JSON, so the component can push a new frame through `setJSONData`.
 */
import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTRIES, VARIANT_HUB } from "@/components/map-demos/Outbreak.geo";
import { DAYS, dateOf, isoOf, per100k, VARIANT, VARIANT_DAY, type RegionModel, type Series, type Timeline } from "@/components/map-demos/Outbreak.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#2a2e3a", light: "#dcdfe7" };
export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
/** Case circles, red in the style of the classic outbreak dashboards. */
export const CIRCLE: Pair = { dark: "#ff5d6c", light: "#e5384c" };
/** Travel links: a country's first case, and its first variant case. */
export const FIRST: Pair = { dark: "#f5a623", light: "#b86e00" };
export const VARIANT_LINK: Pair = { dark: "#5fdcc0", light: "#0b8a75" };
export const BAR: Pair = { dark: "#ff5d6c", light: "#e5384c" };
export const LINE: Pair = { dark: "#f5a623", light: "#b86e00" };

/** New cases per 100,000 people, 7-day average. Stops sit roughly on a log scale. */
export const RAMP: { value: number; dark: string; light: string }[] = [
  { value: 0, dark: LAND.dark, light: LAND.light },
  { value: 1, dark: "#3b3566", light: "#dcd4fb" },
  { value: 5, dark: "#55449f", light: "#b8a9fb" },
  { value: 15, dark: "#7458e8", light: "#8d71f4" },
  { value: 40, dark: "#a28cff", light: "#5d3bd9" },
  { value: 100, dark: "#ded4ff", light: "#2e1a82" },
];

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

/** The ramp colour for a value, the same interpolation the map's gradient colour range uses. */
function rampColor(value: number, mode: ChartMode): string {
  if (value <= 0) return RAMP[0][mode];
  for (let i = 1; i < RAMP.length; i++) {
    if (value <= RAMP[i].value) return mix(RAMP[i - 1][mode], RAMP[i][mode], (value - RAMP[i - 1].value) / (RAMP[i].value - RAMP[i - 1].value));
  }
  return RAMP[RAMP.length - 1][mode];
}

function colorRange(mode: ChartMode) {
  return {
    gradient: "1",
    minvalue: "0",
    code: RAMP[0][mode],
    startlabel: "0",
    endlabel: "100+",
    color: RAMP.slice(1).map((r) => ({ maxvalue: String(r.value), code: r[mode] })),
  };
}

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const COMPACT_1 = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const COMPACT_2 = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
export const compact = (n: number) => (n >= 1e6 ? COMPACT_2 : COMPACT_1).format(Math.round(n));
export const rate = (n: number) => (n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n >= 0.01 ? n.toFixed(2) : n > 0 ? "<0.01" : "0");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, rows: [string, string][], foot?: string): string {
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:200px;line-height:1.55"><div style="font-weight:600;font-size:13px;margin-bottom:4px">${esc(title)}</div>${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

function placeRows(s: Series, day: number): [string, string][] {
  return [
    ["New cases a day", fmt(s.avg7[day])],
    ["Per 100,000", rate(per100k(s, day))],
    ["Total cases", fmt(s.cum[day])],
    ["Deaths", fmt(s.deaths[day])],
  ];
}

function countryTip(tl: Timeline, c: number, day: number, drill: boolean): string {
  const s = tl.countries[c];
  const f = tl.first[c];
  if (f < 0 || f > day) return card(COUNTRIES[c].name, [], "No cases reported yet");
  const from = tl.firstFrom[c];
  const rows = placeRows(s, day);
  rows.push(["First case", dateOf(f)]);
  if (from >= 0) rows.push(["Linked to travel from", COUNTRIES[from].name]);
  const v = tl.variantFirst[c];
  if (v >= 0 && v <= day) {
    rows.push([`${VARIANT} first seen`, dateOf(v)]);
    rows.push([`${VARIANT} share`, `${Math.round(s.variant[day] * 100)}%`]);
  }
  return card(COUNTRIES[c].name, rows, drill && COUNTRIES[c].alias ? "Click to open its regions" : undefined);
}

/** The date stamp in the corner of the map: FusionCharts annotations, kept clear of the FusionCharts credit below them. */
function stamp(title: string, day: number, total: number, mode: ChartMode) {
  const x = "$chartStartX + 18";
  return {
    autoScale: "0",
    groups: [
      {
        id: "ob-stamp",
        items: [
          { id: "ob-date", type: "text", text: dateOf(day), x, y: "$chartEndY - 78", align: "left", fontSize: 26, bold: "1", color: INK[mode] },
          { id: "ob-day", type: "text", text: `Day ${day} of ${DAYS}`, x, y: "$chartEndY - 55", align: "left", fontSize: 13, color: MUTED[mode] },
          { id: "ob-total", type: "text", text: `${fmt(total)} cases, ${title}`, x, y: "$chartEndY - 38", align: "left", fontSize: 13, color: INK[mode] },
        ],
      },
    ],
  };
}

function mapChart(mode: ChartMode) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    showMarkerLabels: "0",
    showMarkerToolTip: "1",
    nullEntityColor: LAND[mode],
    nullEntityAlpha: "100",
    entityBorderColor: SURFACE[mode],
    entityBorderThickness: "0.5",
    entityBorderAlpha: "100",
    showEntityHoverEffect: "1",
    entityBorderHoverColor: INK[mode],
    entityBorderHoverThickness: "1.2",
    entityBorderHoverAlpha: "80",
    entityFillHoverAlpha: "100",
    markerBorderHoverColor: INK[mode],
    markerBorderHoverThickness: "1.5",
    connectorHoverAlpha: "100",
    chartTopMargin: "0",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
    toolTipBgAlpha: "96",
  };
}

/** How long a travel link stays on the map, in days: bright for three days, then fading out. */
const LINK_DAYS = 12;

function linkAlpha(age: number): number {
  if (age < 0 || age > LINK_DAYS) return 0;
  return age <= 3 ? 1 : 1 - (age - 3) / (LINK_DAYS - 3);
}

/** Biggest total the circles have to show: the largest country at the end of the variant timeline. */
const CIRCLE_REF = 3e7;

export function circleRadius(cum: number, width: number): number {
  const max = Math.min(30, Math.max(9, width / 44));
  return Math.max(1.6, max * Math.sqrt(cum / CIRCLE_REF));
}

export interface WorldFrame {
  tl: Timeline;
  day: number;
  mode: ChartMode;
  width: number;
  narrow: boolean;
}

export function worldSource({ tl, day, mode, width, narrow }: WorldFrame) {
  const data = COUNTRIES.map((c, i) => {
    const started = tl.first[i] >= 0 && tl.first[i] <= day;
    const value = started ? per100k(tl.countries[i], day) : 0;
    return {
      id: c.id,
      value: value.toFixed(2),
      fillHoverColor: rampColor(value, mode),
      toolText: countryTip(tl, i, day, true),
    };
  });

  const items: object[] = [];
  COUNTRIES.forEach((c, i) => {
    const cum = tl.countries[i].cum[day];
    if (cum <= 0) return;
    const hub = tl.variant && i === VARIANT_HUB.country && day >= VARIANT_DAY && day < VARIANT_DAY + 10;
    items.push({
      id: `c${i}`,
      shapeid: "circle",
      x: String(c.x),
      y: String(c.y),
      radius: circleRadius(cum, width).toFixed(1),
      fillcolor: CIRCLE[mode],
      fillalpha: mode === "dark" ? "38" : "34",
      bordercolor: hub ? VARIANT_LINK[mode] : CIRCLE[mode],
      borderthickness: hub ? "2.5" : "1",
      borderalpha: "90",
      tooltext: countryTip(tl, i, day, true),
    });
  });

  const glow: object[] = [];
  const core: object[] = [];
  for (const e of tl.events) {
    if (e.day > day) break;
    const a = linkAlpha(day - e.day);
    if (a <= 0) continue;
    const color = e.kind === "variant" ? VARIANT_LINK[mode] : FIRST[mode];
    const what = e.kind === "variant" ? `First ${VARIANT} case in ${COUNTRIES[e.to].name}` : `First case in ${COUNTRIES[e.to].name}`;
    const tip = card(what, [["Reported", dateOf(e.day)], ["Linked to travel from", COUNTRIES[e.from].name]], `Click to open ${COUNTRIES[e.to].name}`);
    glow.push({ from: `c${e.from}`, to: `c${e.to}`, color, alpha: String(Math.round(a * (mode === "dark" ? 22 : 18))), thickness: narrow ? "3" : "6", tooltext: tip });
    core.push({ from: `c${e.from}`, to: `c${e.to}`, color, alpha: String(Math.round(8 + a * 87)), thickness: narrow ? "1" : "1.4", tooltext: tip });
  }

  return {
    chart: mapChart(mode),
    colorrange: colorRange(mode),
    data,
    ...(items.length ? { markers: { items, ...(core.length ? { connectors: [...glow, ...core] } : {}) } } : {}),
    // On phones the map is too small for a stamp in its corner; the page shows the date above it instead.
    ...(narrow ? {} : { annotations: stamp("worldwide", day, tl.world.cum[day], mode) }),
  };
}

/** A country map's first draw, before its regions are known. */
export function blankSource(mode: ChartMode) {
  return { chart: { ...mapChart(mode), showToolTip: "0" }, colorrange: colorRange(mode), data: [] };
}

export interface RegionFrame {
  model: RegionModel;
  tl: Timeline;
  day: number;
  mode: ChartMode;
  narrow: boolean;
}

export function regionSource({ model, tl, day, mode, narrow }: RegionFrame) {
  const country = COUNTRIES[model.country];
  return {
    chart: mapChart(mode),
    colorrange: colorRange(mode),
    data: model.ids.map((id, i) => {
      const s = model.series[i];
      const started = model.first[i] >= 0 && model.first[i] <= day;
      const value = started ? per100k(s, day) : 0;
      const rows = started ? placeRows(s, day) : [];
      if (started) rows.push(["First case", dateOf(model.first[i])]);
      if (tl.variant && started && s.variant[day] > 0.005) rows.push([`${VARIANT} share`, `${Math.round(s.variant[day] * 100)}%`]);
      return {
        id,
        value: value.toFixed(2),
        fillHoverColor: rampColor(value, mode),
        toolText: card(model.names[i], rows, started ? undefined : "No cases reported yet"),
      };
    }),
    ...(narrow ? {} : { annotations: stamp(`in ${country.name}`, day, tl.countries[model.country].cum[day], mode) }),
  };
}

/* Top 10: a bar chart that re-sorts every frame. */

export type Rank = "total" | "rate";

export interface RankRow {
  /** Country index in the world view, region index in the drill-down. */
  index: number;
  label: string;
  value: number;
}

export function rankRows(series: Series[], labels: string[], day: number, by: Rank): RankRow[] {
  return series
    .map((s, index) => ({ index, label: labels[index], value: by === "total" ? s.cum[day] : per100k(s, day) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

export function rankSource(rows: RankRow[], by: Rank, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      showLegend: "0",
      valueFontColor: INK[mode],
      valueFontSize: "11",
      placeValuesInside: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      plotSpacePercent: "28",
      chartLeftMargin: "4",
      chartRightMargin: narrow ? "8" : "14",
      chartTopMargin: "2",
      chartBottomMargin: "28",
      labelFontSize: narrow ? "11" : "12",
      labelFontColor: INK[mode],
      maxLabelWidthPercent: "36",
      yAxisMinValue: "0",
      // An all-zero chart has no range and draws NaN positions.
      ...(rows.length ? {} : { yAxisMaxValue: "1" }),
      formatNumberScale: by === "total" ? "1" : "0",
      numberScaleValue: "1000,1000,1000",
      numberScaleUnit: "K,M,B",
      decimals: by === "total" ? "2" : "1",
      forceDecimals: "0",
      showToolTip: "1",
    },
    data: rows.length
      ? rows.map((r) => ({
          label: r.label,
          value: by === "total" ? String(Math.round(r.value)) : r.value.toFixed(1),
          color: by === "total" ? BAR[mode] : rampColor(Math.max(r.value, 6), mode),
          alpha: "90",
          toolText: by === "total" ? `${esc(r.label)}{br}${fmt(r.value)} cases so far` : `${esc(r.label)}{br}${rate(r.value)} new cases per 100,000 a day, 7-day average`,
        }))
      : [{ label: "No cases yet", value: "0", alpha: "0", showValue: "0", toolText: "No cases yet" }],
  };
}

/* Daily cases: FusionTime, columns and a 7-day line, growing as the frames advance. */

export const TIME_SCHEMA = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daily cases", type: "number" },
  { name: "7-day average", type: "number" },
];

/** One row per day. Days after the current frame are empty, so the axis keeps the full 400 days. */
export function timeRows(s: Series, day: number): (string | number | null)[][] {
  const rows: (string | number | null)[][] = new Array(DAYS);
  for (let t = 0; t < DAYS; t++) rows[t] = t <= day ? [isoOf(t), s.daily[t], Math.round(s.avg7[t])] : [isoOf(t), null, null];
  return rows;
}

export function timeSource(table: unknown, tl: Timeline, day: number, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: MUTED[mode] };
  const markers = [
    {
      start: isoOf(day),
      label: `${dateOf(day)}, day ${day}`,
      timeFormat: "%Y-%m-%d",
      style: { marker: { fill: INK[mode], stroke: INK[mode], opacity: 0.18 }, text: { ...text, fill: INK[mode] } },
    },
  ];
  if (tl.variant && day >= VARIANT_DAY) {
    markers.unshift({
      start: isoOf(VARIANT_DAY),
      label: `${VARIANT} identified`,
      timeFormat: "%Y-%m-%d",
      style: { marker: { fill: VARIANT_LINK[mode], stroke: VARIANT_LINK[mode], opacity: 0.35 }, text: { ...text, fill: VARIANT_LINK[mode] } },
    });
  }
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: [BAR[mode], LINE[mode]].join(","),
      style: {
        background: { fill: SURFACE[mode] },
        canvas: { fill: SURFACE[mode], stroke: SURFACE[mode], "stroke-width": 0 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" }, standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    crossline: { style: { line: { stroke: INK[mode], opacity: 0.3 } } },
    tooltip: {
      outputTimeFormat: { day: "%-d %b %Y" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: [
          { value: "Daily cases", type: "column", style: { column: { opacity: mode === "dark" ? 0.55 : 0.5 }, plot: { opacity: mode === "dark" ? 0.55 : 0.5 } } },
          { value: "7-day average", type: "line", style: { line: { "stroke-width": 2.2 }, plot: { "stroke-width": 2.2 } } },
        ],
        title: narrow ? "" : "New cases",
        min: 0,
        format: { suffix: "" },
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: { plot: "Date", timemarker: markers, style: { "tick-text": text } },
  };
}
