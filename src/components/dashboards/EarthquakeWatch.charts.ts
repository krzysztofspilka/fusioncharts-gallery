import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTIES, distanceKm, SITE_TYPES, STATIONS, type Point } from "@/components/dashboards/EarthquakeWatch.geo";
import {
  clock,
  expectedInMinute,
  grCurve,
  level,
  minuteProgress,
  mmiAt,
  roman,
  shakingWord,
  STATION_POINTS,
  TICK_MS,
  TRACE_LEN,
  type Quake,
  type QuakeState,
  type Site,
  type Status,
} from "@/components/dashboards/EarthquakeWatch.sim";

type Pair = Record<ChartMode, string>;

export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#262a35", light: "#e4e8ef" };
const LAND_HOVER: Pair = { dark: "#30353f", light: "#d6dce6" };
const GRID: Pair = { dark: "#353b4a", light: "#cdd4e0" };

/** Shaking intensity colours, from weak to extreme. Shared by the map, the rings and the legend. */
const MMI_COLORS: Record<number, string> = {
  3: "#93c5fd",
  4: "#6ee7c8",
  5: "#c5e46a",
  6: "#f7d046",
  7: "#f5a623",
  8: "#ff6b3d",
  9: "#e5384c",
  10: "#a3123a",
};

export const mmiColor = (lv: number) => MMI_COLORS[Math.min(10, Math.max(3, lv))];

export type ColourBy = "age" | "depth";

interface ColourClass {
  label: string;
  max: number;
  color: Pair;
  alpha: number;
}

export const AGE_CLASSES: ColourClass[] = [
  { label: "Last 10 min", max: 600, color: { dark: "#ff6b9d", light: "#d93a72" }, alpha: 90 },
  { label: "Last hour", max: 3600, color: { dark: "#f5a623", light: "#c77d00" }, alpha: 78 },
  { label: "Last 24 h", max: Infinity, color: { dark: "#8a6cff", light: "#6d4bff" }, alpha: 55 },
];

export const DEPTH_CLASSES: ColourClass[] = [
  { label: "0 to 5 km deep", max: 5, color: { dark: "#5fdcc0", light: "#0e9f90" }, alpha: 82 },
  { label: "5 to 10 km deep", max: 10, color: { dark: "#5b8def", light: "#3b6fd8" }, alpha: 78 },
  { label: "Deeper than 10 km", max: Infinity, color: { dark: "#b9a8ff", light: "#7c5cff" }, alpha: 72 },
];

export const STATION_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5fdcc0", "#b9a8ff", "#f5a623", "#5b8def"],
  light: ["#0e9f90", "#7c5cff", "#c77d00", "#3b6fd8"],
};

function quakeClass(q: Quake, t: number, by: ColourBy): ColourClass {
  const list = by === "age" ? AGE_CLASSES : DEPTH_CLASSES;
  const v = by === "age" ? t - q.t : q.depth;
  return list.find((c) => v < c.max) ?? list[list.length - 1];
}

export const bubbleRadius = (mag: number, narrow: boolean) => (2.2 + 1.55 * Math.max(0, mag - 1) ** 1.2) * (narrow ? 0.72 : 1);

const STATUS_TEXT: Record<Status, string> = {
  normal: "No action needed",
  inspect: "Inspection needed",
  enroute: "Crew on the way",
  inspecting: "Crew inspecting",
  cleared: "Cleared",
  damage: "Damage found",
};

export const statusText = (s: Status) => STATUS_TEXT[s];

function siteFill(site: Site, mode: ChartMode): string {
  const dark = mode === "dark";
  switch (site.status) {
    case "inspect":
      return level(site.mmi) >= 7 ? (dark ? "#ff5d6c" : "#e5384c") : dark ? "#f5a623" : "#e08e0b";
    case "enroute":
    case "inspecting":
      return dark ? "#8fa8ff" : "#4c6ef5";
    case "cleared":
      return dark ? "#3dd68c" : "#1fae6a";
    case "damage":
      return dark ? "#ff5d6c" : "#e5384c";
    default:
      return dark ? "#c2c8d6" : "#5a6175";
  }
}

export interface MarkerItem {
  id: string;
  shapeid: string;
  x: string;
  y: string;
  radius: string;
  fillcolor: string;
  fillalpha: string;
  bordercolor: string;
  borderthickness: string;
  borderalpha: string;
  tooltext: string;
}

const num = (n: number) => n.toFixed(1);

export function quakeMarker(q: Quake, t: number, by: ColourBy, mode: ChartMode, narrow: boolean, selected: boolean): MarkerItem {
  const c = quakeClass(q, t, by);
  return {
    id: `q${q.id}`,
    shapeid: "circle",
    x: num(q.x),
    y: num(q.y),
    radius: num(bubbleRadius(q.mag, narrow)),
    fillcolor: c.color[mode],
    fillalpha: String(c.alpha),
    bordercolor: selected ? INK[mode] : SURFACE[mode],
    borderthickness: selected ? "2" : "1",
    borderalpha: selected ? "100" : "70",
    tooltext: `<b>M${q.mag.toFixed(1)}</b> ${q.zone}{br}${q.county} County{br}Depth ${q.depth.toFixed(1)} km, at ${clock(q.t).slice(0, 5)}`,
  };
}

export function siteMarker(site: Site, focusMmi: number | null, mode: ChartMode, narrow: boolean): MarkerItem {
  const shake = focusMmi === null ? "" : `{br}Shaking from selected quake ${roman(focusMmi)}, ${shakingWord(focusMmi).toLowerCase()}`;
  return {
    id: `s${site.id}`,
    shapeid: "diamond",
    x: num(site.x),
    y: num(site.y),
    radius: narrow ? "5" : "6.5",
    fillcolor: siteFill(site, mode),
    fillalpha: "100",
    bordercolor: SURFACE[mode],
    borderthickness: "1.5",
    borderalpha: "100",
    tooltext: `<b>${site.name}</b>{br}${SITE_TYPES[site.type].label}${shake}{br}${STATUS_TEXT[site.status]}`,
  };
}

export function stationMarkers(mode: ChartMode, narrow: boolean): MarkerItem[] {
  return STATIONS.map((st, i) => ({
    id: `t${st.code.toLowerCase()}`,
    shapeid: "triangle",
    x: num(STATION_POINTS[i].x),
    y: num(STATION_POINTS[i].y),
    radius: narrow ? "4.5" : "5.5",
    fillcolor: STATION_COLORS[mode][i],
    fillalpha: "100",
    bordercolor: INK[mode],
    borderthickness: "1",
    borderalpha: "80",
    tooltext: `<b>Station ${st.code}</b>{br}${st.name}`,
  }));
}

/** Shaking level per county from one quake, at the county centroid. Counties the wave has not reached yet stay blank. */
export function countyLevels(q: Quake | null, reachKm: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (!q || q.mag < 4) return out;
  for (const [id, , x, y] of COUNTIES) {
    const p: Point = { x, y };
    if (distanceKm(q, p) > reachKm) continue;
    const lv = level(mmiAt(q, p));
    if (lv >= 3) out[id] = lv;
  }
  return out;
}

export function mapSource(levels: Record<string, number>, markers: MarkerItem[], mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "0",
      showMarkerToolTip: "1",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: SURFACE[mode],
      entityBorderThickness: "0.8",
      entityBorderAlpha: "100",
      showEntityHoverEffect: "1",
      entityFillHoverColor: LAND_HOVER[mode],
      entityFillHoverAlpha: "100",
      entityBorderHoverColor: INK[mode],
      entityBorderHoverThickness: "1",
      entityBorderHoverAlpha: "60",
      markerBorderHoverColor: INK[mode],
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: COUNTIES.map(([id, name]) => {
      const lv = levels[id];
      if (!lv) return { id, toolText: `${name} County{br}No shaking estimate` };
      const color = mmiColor(lv);
      return {
        id,
        color,
        alpha: mode === "dark" ? "58" : "80",
        fillHoverColor: color,
        fillHoverAlpha: "100",
        toolText: `${name} County{br}Estimated shaking ${roman(lv)}, ${shakingWord(lv).toLowerCase()}`,
      };
    }),
    markers: { items: markers },
  };
}

/* Seismograph. */

const TRACE_OFFSETS = [3, 1, -1, -3];

const cadence = {
  refreshInterval: String(TICK_MS / 1000),
  updateInterval: String(TICK_MS / 2000),
};

export function traceSource(trace: number[][], mode: ChartMode) {
  const colors = STATION_COLORS[mode];
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      animation: "0",
      numDisplaySets: String(TRACE_LEN),
      showRealTimeValue: "0",
      showLegend: "0",
      yAxisMinValue: "-4.1",
      yAxisMaxValue: "4.1",
      adjustDiv: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      showYAxisValues: "0",
      showLabels: "0",
      labelDisplay: "none",
      lineThickness: "1.3",
      drawAnchors: "0",
      showToolTip: "0",
      showHoverEffect: "0",
      drawCrossLine: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "2",
      chartBottomMargin: "2",
      canvasPadding: "0",
      paletteColors: colors.join(","),
    },
    categories: [{ category: trace[0].map(() => ({ label: "" })) }],
    dataset: STATIONS.map((st, i) => ({
      seriesname: st.code,
      color: colors[i],
      data: trace[i].map((v) => ({ value: (TRACE_OFFSETS[i] + v).toFixed(3) })),
    })),
    trendlines: [
      {
        line: TRACE_OFFSETS.map((o) => ({ startValue: String(o), color: GRID[mode], alpha: "70", thickness: "1", displayValue: " " })),
      },
    ],
  };
}

export function traceFeed(fresh: number[][]): string {
  const labels = fresh[0].map(() => "").join(",");
  return `&label=${labels}&value=${fresh.map((c, i) => c.map((v) => (TRACE_OFFSETS[i] + v).toFixed(3)).join(",")).join("|")}`;
}

/* Aftershock forecast. */

const FORECAST_PAST = 15;
const FORECAST_AHEAD = 10;

export function forecastKey(s: QuakeState): string {
  return `${s.minute}|${s.minutes[s.minutes.length - 1]}|${s.sequence?.mainId ?? 0}`;
}

export const FORECAST_COLORS: Record<"bar" | "line", Pair> = {
  bar: { dark: "#8a6cff", light: "#6d4bff" },
  line: { dark: "#f5a623", light: "#c77d00" },
};

export function forecastSource(s: QuakeState, mode: ChartMode, narrow: boolean) {
  const bar = FORECAST_COLORS.bar[mode];
  const line = FORECAST_COLORS.line[mode];
  const progress = minuteProgress(s.t);
  const past = s.minutes.slice(-FORECAST_PAST);
  const model = [
    ...past.map((_, i) => expectedInMinute(s, -(FORECAST_PAST - 1 - i) * 60 - progress)),
    ...Array.from({ length: FORECAST_AHEAD }, (_, i) => expectedInMinute(s, (i + 1) * 60 - progress)),
  ];
  const label = (i: number) => {
    const rel = i - (FORECAST_PAST - 1);
    if (rel === 0) return "Now";
    return rel < 0 ? `${rel} min` : `+${rel} min`;
  };
  const shown = (i: number) => (i - (FORECAST_PAST - 1)) % 5 === 0;
  const categories = model.flatMap((_, i) => {
    const cat = { label: label(i), showLabel: shown(i) ? "1" : "0" };
    return i === FORECAST_PAST - 1 ? [cat, { vline: "true", color: INK[mode], alpha: "35", dashed: "1", thickness: "1" }] : [cat];
  });
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      numDivLines: "3",
      plotSpacePercent: "30",
      drawAnchors: "0",
      lineThickness: "2",
      showValues: "0",
      decimals: "1",
      yAxisName: narrow ? "" : "Events per minute",
      yAxisNameFontSize: "11",
      labelDisplay: "none",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      plotToolText: "$seriesName{br}<b>$dataValue</b> events in the minute",
    },
    categories: [{ category: categories }],
    dataset: [
      { seriesname: "Recorded", renderAs: "column", color: bar, data: [...past.map((v) => ({ value: String(v) })), ...Array(FORECAST_AHEAD).fill({})] },
      {
        seriesname: s.sequence ? "Expected, aftershock model" : "Expected, background",
        renderAs: "line",
        color: line,
        data: model.map((v, i) => ({ value: v.toFixed(2), ...(i >= FORECAST_PAST ? { dashed: "1" } : {}) })),
      },
    ],
  };
}

/* Magnitude and frequency. */

export function grKey(s: QuakeState): string {
  return String(s.total);
}

export const GR_COLORS: Record<"background" | "sequence", Pair> = {
  background: { dark: "#5fdcc0", light: "#0e9f90" },
  sequence: { dark: "#ff6b9d", light: "#d93a72" },
};

export const hasSequence = (grSeq: number[]) => grSeq.reduce((a, n) => a + n, 0) >= 5;

function grSeries(name: string, gr: number[], color: string, mode: ChartMode, sequence: boolean) {
  const c = grCurve(gr, sequence);
  return [
    {
      seriesname: name,
      color,
      anchorBgColor: color,
      anchorBorderColor: SURFACE[mode],
      anchorBorderThickness: "1",
      anchorAlpha: "100",
      alpha: "0",
      data: c.cumulative.map((v) => (v > 0 ? { value: String(v) } : {})),
    },
    {
      seriesname: `${name}, fitted`,
      color,
      alpha: "70",
      drawAnchors: "0",
      dashed: "1",
      data: c.fit.map((v) => (v === null || v < 0.05 ? {} : { value: v.toFixed(2) })),
    },
  ];
}

export function grSource(gr: number[], grSeq: number[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      logBase: "10",
      showLegend: "0",
      yAxisName: narrow ? "" : "Events at or above",
      yAxisNameFontSize: "11",
      showValues: "0",
      drawAnchors: "1",
      anchorRadius: "4",
      lineThickness: "2",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      labelStep: "2",
      plotToolText: "$seriesName{br}M$label and above <b>$dataValue</b>",
    },
    categories: [{ category: grCurve(gr).mags.map((m) => ({ label: m.toFixed(1) })) }],
    dataset: [
      ...grSeries("Background", gr, GR_COLORS.background[mode], mode, false),
      ...(hasSequence(grSeq) ? grSeries("Main shock and aftershocks", grSeq, GR_COLORS.sequence[mode], mode, true) : []),
    ],
  };
}
