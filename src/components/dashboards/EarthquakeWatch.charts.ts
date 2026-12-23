import { DASH_CHART_TEXT } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { COUNTIES, STATIONS, type Point } from "@/components/dashboards/EarthquakeWatch.geo";
import { level, roman, shakingWord, V_P, V_S, type Impact, type Scenario } from "@/components/dashboards/EarthquakeWatch.model";
import { grCurve, TICK_MS, TRACE_LEN, type Quake } from "@/components/dashboards/EarthquakeWatch.sim";

type Pair = Record<ChartMode, string>;

/* Colours for both site themes. The base map stays quiet so quakes, waves and shaking carry the colour. */

export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
export const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
const LAND: Pair = { dark: "#262b37", light: "#e8ebf1" };
const COUNTY_LINE: Pair = { dark: "#4a5266", light: "#b4bccb" };
export const OCEAN: Pair = { dark: "#0d1828", light: "#d8e7f6" };
export const NEIGHBOUR: Pair = { dark: "#191c25", light: "#f4f5f8" };
export const COAST_GLOW: Pair = { dark: "#3e78d6", light: "#ffffff" };
export const GRATICULE: Pair = { dark: "#22324c", light: "#b7cbe3" };
export const SEA_TEXT: Pair = { dark: "#5d7aa6", light: "#5a7aa3" };
export const FAULT: Pair = { dark: "#c97a64", light: "#b0533b" };
export const FAULT_HOT: Pair = { dark: "#ffb59e", light: "#8c2611" };
export const PLATE: Pair = { dark: "#7fa3e3", light: "#2f5fb8" };
export const P_WAVE: Pair = { dark: "#5fdcc0", light: "#0b8f80" };
export const S_WAVE: Pair = { dark: "#ffffff", light: "#14161d" };

/** Shaking intensity colours, from weak to extreme. Shared by the zones, the rings, the counties and the legend. */
const MMI_COLORS: Record<number, string> = {
  2: "#b7d7ff",
  3: "#93c5fd",
  4: "#6ee7c8",
  5: "#c5e46a",
  6: "#f7d046",
  7: "#f5a623",
  8: "#ff6b3d",
  9: "#e5384c",
  10: "#a3123a",
};

export const mmiColor = (lv: number) => MMI_COLORS[Math.min(10, Math.max(2, lv))];

export type ColourBy = "age" | "depth";

interface ColourClass {
  label: string;
  max: number;
  color: Pair;
  alpha: number;
}

export const AGE_CLASSES: ColourClass[] = [
  { label: "Last 10 min", max: 600, color: { dark: "#ff6b9d", light: "#d93a72" }, alpha: 0.92 },
  { label: "Last hour", max: 3600, color: { dark: "#f5a623", light: "#c77d00" }, alpha: 0.8 },
  { label: "Earlier today", max: Infinity, color: { dark: "#8a6cff", light: "#6d4bff" }, alpha: 0.6 },
];

export const DEPTH_CLASSES: ColourClass[] = [
  { label: "0 to 5 km deep", max: 5, color: { dark: "#5fdcc0", light: "#0e9f90" }, alpha: 0.85 },
  { label: "5 to 10 km deep", max: 10, color: { dark: "#5b8def", light: "#3b6fd8" }, alpha: 0.8 },
  { label: "Deeper than 10 km", max: Infinity, color: { dark: "#b9a8ff", light: "#7c5cff" }, alpha: 0.75 },
];

export const STATION_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5fdcc0", "#b9a8ff", "#f5a623", "#5b8def"],
  light: ["#0e9f90", "#7c5cff", "#c77d00", "#3b6fd8"],
};

export function quakeClass(q: Quake, t: number, by: ColourBy): ColourClass {
  const list = by === "age" ? AGE_CLASSES : DEPTH_CLASSES;
  const v = by === "age" ? t - q.t : q.depth;
  return list.find((c) => v < c.max) ?? list[list.length - 1];
}

/** Bubble radius in pixels. */
export const bubbleRadius = (mag: number, narrow: boolean) => (1.6 + 1.5 * Math.max(0, mag - 0.5) ** 1.25) * (narrow ? 0.78 : 1);

/* The county base map. Its background is see-through, so the ocean and coast drawn under it show. */

export interface CountyShade {
  /** Shaking level the county is painted with, 0 for none. */
  level: number;
  /** Shaking level its tooltip gives. */
  felt: number;
  text: string;
}

/**
 * Each county's shaking at its centroid, from `mmiOf`. With `colour` off, counties keep the land colour and only
 * their tooltips carry the estimate.
 */
export function countyShades(mmiOf: (p: Point) => number | null, colour: boolean): Record<string, CountyShade> {
  const out: Record<string, CountyShade> = {};
  for (const [id, name, x, y] of COUNTIES) {
    const mmi = mmiOf({ x, y });
    const lv = mmi === null ? 0 : level(mmi);
    out[id] = {
      level: colour && lv >= 3 ? lv : 0,
      felt: lv,
      text: lv >= 2 ? `${name} County{br}Estimated shaking ${roman(lv)}, ${shakingWord(lv).toLowerCase()}` : `${name} County{br}Not felt`,
    };
  }
  return out;
}

/** Changes whenever a county's colour or tooltip does. */
export const shadesKey = (shades: Record<string, CountyShade> | null) =>
  shades
    ? Object.entries(shades)
        .map(([id, s]) => `${id}:${s.level}:${s.felt}`)
        .join(",")
    : "none";

export function mapSource(shades: Record<string, CountyShade> | null, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      bgAlpha: "0",
      canvasBgAlpha: "0",
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: COUNTY_LINE[mode],
      entityBorderThickness: "0.6",
      entityBorderAlpha: mode === "dark" ? "70" : "80",
      ...mapHover(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: COUNTIES.map(([id, name]) => {
      const shade = shades?.[id];
      const lv = shade?.level ?? 0;
      const color = lv ? mmiColor(lv) : LAND[mode];
      const alpha = lv ? (mode === "dark" ? "55" : "75") : "100";
      return {
        id,
        color,
        alpha,
        showHoverEffect: "1",
        ...hoverFill(color, mode),
        fillHoverAlpha: alpha,
        toolText: shade?.text ?? `${name} County`,
      };
    }),
  };
}

/* Live: seismograph. */

const TRACE_OFFSETS = [3, 1, -1, -3];
const GRID: Pair = { dark: "#353b4a", light: "#cdd4e0" };

export function traceSource(trace: number[][], mode: ChartMode) {
  const colors = STATION_COLORS[mode];
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      refreshInterval: String(TICK_MS / 1000),
      updateInterval: String(TICK_MS / 2000),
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

/* Live: quakes per hour. */

/** Colour of an hour's column, from the largest quake in it. */
export const HOUR_CLASSES: { label: string; min: number; color: Pair }[] = [
  { label: "Largest below M2", min: 0, color: { dark: "#5fdcc0", light: "#0e9f90" } },
  { label: "M2 to M3", min: 2, color: { dark: "#5b8def", light: "#3b6fd8" } },
  { label: "M3 to M4", min: 3, color: { dark: "#f5a623", light: "#c77d00" } },
  { label: "M4 or more", min: 4, color: { dark: "#ff6b9d", light: "#d93a72" } },
];

const hourColor = (top: number, mode: ChartMode) => [...HOUR_CLASSES].reverse().find((c) => top >= c.min)!.color[mode];

export function hourlySource(hours: { count: number; top: number }[], current: number, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      numDivLines: "3",
      plotSpacePercent: "28",
      showValues: "0",
      yAxisName: narrow ? "" : "Quakes",
      labelStep: narrow ? "6" : "3",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      plotToolText: "$label:00 to $label:59{br}<b>$dataValue</b> quakes",
    },
    data: hours.map((h, i) => ({
      label: String(i).padStart(2, "0"),
      ...(i <= current ? { value: String(h.count), color: hourColor(h.top, mode), alpha: i === current ? "100" : "80" } : {}),
    })),
  };
}

/* Live: magnitude and frequency. */

export const GR_COLOR: Pair = { dark: "#5fdcc0", light: "#0e9f90" };
export const GR_FIT_COLOR: Pair = { dark: "#ff6b9d", light: "#d93a72" };

export function grSource(mags: number[], mode: ChartMode, narrow: boolean) {
  const c = grCurve(mags);
  const color = GR_COLOR[mode];
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      logBase: "10",
      showLegend: "0",
      yAxisName: narrow ? "" : "Quakes at or above",
      showValues: "0",
      drawAnchors: "1",
      anchorRadius: "4",
      lineThickness: "2",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      labelStep: "2",
      plotToolText: "$seriesName{br}M$label and above <b>$dataValue</b>",
    },
    categories: [{ category: c.mags.map((m) => ({ label: m.toFixed(1) })) }],
    dataset: [
      {
        seriesname: "Recorded today",
        color,
        anchorBgColor: color,
        anchorBorderColor: SURFACE[mode],
        anchorBorderThickness: "1",
        anchorAlpha: "100",
        alpha: "0",
        data: c.cumulative.map((v) => (v > 0 ? { value: String(v) } : {})),
      },
      {
        seriesname: "Gutenberg-Richter fit",
        color: GR_FIT_COLOR[mode],
        alpha: "80",
        drawAnchors: "0",
        dashed: "1",
        data: c.fit.map((v) => (v === null || v < 0.5 ? {} : { value: v.toFixed(2) })),
      },
    ],
  };
}

/* What if: people at each shaking level. */

const BANDS = [3, 4, 5, 6, 7, 8, 9, 10];

export function peopleSource(impact: Impact | null, mode: ChartMode, narrow: boolean) {
  const top = impact ? Math.max(3, ...BANDS.filter((lv) => impact.people[lv] > 0)) : 6;
  const bands = BANDS.filter((lv) => lv <= top);
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "1",
      animationDuration: "0.5",
      showLegend: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      formatNumberScale: "1",
      numberScaleValue: "1000,1000,1000",
      numberScaleUnit: "K,M,B",
      decimals: "1",
      yAxisMinValue: "0",
      numDivLines: "3",
      showYAxisValues: "0",
      divLineAlpha: "0",
      plotSpacePercent: "30",
      chartLeftMargin: "0",
      chartRightMargin: narrow ? "8" : "16",
      plotToolText: "Shaking $label{br}<b>$dataValue</b> people",
    },
    data: [...bands].reverse().map((lv) => ({
      label: narrow ? roman(lv) : `${roman(lv)} ${shakingWord(lv).toLowerCase()}`,
      value: String(impact?.people[lv] ?? 0),
      color: mmiColor(lv),
    })),
  };
}

/* What if: warning time by city. */

export function warningSource(impact: Impact | null, mode: ChartMode, narrow: boolean) {
  const rows = impact?.cities.slice(0, narrow ? 8 : 10) ?? [];
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "1",
      animationDuration: "0.5",
      showLegend: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      yAxisMinValue: "0",
      numDivLines: "3",
      showYAxisValues: "0",
      divLineAlpha: "0",
      plotSpacePercent: "28",
      chartLeftMargin: "0",
      chartRightMargin: narrow ? "8" : "16",
    },
    data: rows.map((c) => {
      const late = c.warning < 0.5;
      const lv = level(c.mmi);
      return {
        label: c.city.name,
        value: late ? "0" : c.warning.toFixed(0),
        displayValue: late ? "Shaking first" : `${c.warning.toFixed(0)} s`,
        color: mmiColor(Math.max(3, lv)),
        toolText: `<b>${c.city.name}</b>, ${Math.round(c.km)} km away{br}${late ? "Shaking arrives before the alert" : `About ${c.warning.toFixed(0)} s of warning`}{br}Shaking ${roman(lv)}, ${shakingWord(lv).toLowerCase()}`,
      };
    }),
  };
}

/* What if: wave arrival against distance. */

export function arrivalSource(sc: Scenario | null, impact: Impact | null, mode: ChartMode, narrow: boolean) {
  const cities = impact?.cities.slice(0, narrow ? 6 : 10) ?? [];
  const far = Math.max(100, Math.ceil(((cities[cities.length - 1]?.km ?? 200) * 1.08) / 50) * 50);
  const depth = sc?.depth ?? 10;
  const line = (v: number) => Array.from({ length: 21 }, (_, i) => far * (i / 20)).map((d) => ({ x: d.toFixed(0), y: (Math.hypot(d, depth) / v).toFixed(1) }));
  const p = P_WAVE[mode];
  const s = mode === "dark" ? "#ff6b9d" : "#d93a72";
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: String(far),
      yAxisMinValue: "0",
      numDivLines: "4",
      numVDivLines: "3",
      xAxisName: "Distance, km",
      yAxisName: narrow ? "" : "Seconds after the quake",
      showValues: "0",
      anchorRadius: "4",
      chartLeftMargin: "2",
      chartRightMargin: "10",
      showAlternateVGridColor: "0",
    },
    categories: [{ category: [0, 0.25, 0.5, 0.75, 1].map((f) => ({ x: String(Math.round(far * f)), label: String(Math.round(far * f)) })) }],
    dataset: impact
      ? [
          { seriesname: "P wave", color: p, drawLine: "1", lineThickness: "2", anchorAlpha: "0", data: line(V_P), plotToolText: "P wave{br}$xValue km at <b>$yValue s</b>" },
          { seriesname: "S wave", color: s, drawLine: "1", lineThickness: "2.5", anchorAlpha: "0", data: line(V_S), plotToolText: "S wave{br}$xValue km at <b>$yValue s</b>" },
          {
            seriesname: "Cities",
            color: INK[mode],
            anchorBgColor: INK[mode],
            anchorBorderColor: SURFACE[mode],
            anchorBorderThickness: "1.5",
            anchorRadius: "4.5",
            data: cities.map((c) => ({
              x: c.km.toFixed(0),
              y: c.sArrival.toFixed(1),
              toolText: `<b>${c.city.name}</b>{br}${Math.round(c.km)} km{br}P wave at ${c.pArrival.toFixed(0)} s, S wave at ${c.sArrival.toFixed(0)} s`,
            })),
          },
        ]
      : [],
    trendlines: impact
      ? [{ line: [{ startValue: impact.alert.toFixed(1), color: mode === "dark" ? "#f7d046" : "#a16a00", thickness: "1.5", dashed: "1", displayValue: narrow ? "Alert" : "Alert sent", valueOnRight: "1" }] }]
      : [],
  };
}
