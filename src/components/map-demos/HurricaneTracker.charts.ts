/**
 * Chart configuration for the hurricane tracker: the FusionMaps data source (entities, markers,
 * connectors and the annotation group placed by latitude and longitude), the intensity forecast
 * and the people-under-warnings chart. Pure builders, no React.
 */

import type { MapScale } from "@/components/dashboards/kit";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  ring,
  SEA_LABELS,
  STATES,
  toMap,
  US_ANCHORS,
  US_PROJ,
  US_STATE_NAMES,
  isStateCode,
  type LatLon,
  type Projection,
  type StateCode,
} from "./HurricaneTracker.geo";
import {
  advisory,
  advisoryHour,
  clockText,
  fixAt,
  letterOf,
  mph,
  radiusKm,
  strengthText,
  STORM,
  WARN_NAME,
  WARN_ORDER,
  type Advisory,
  type Letter,
  type Warn,
} from "./HurricaneTracker.storm";

type Pair = Record<ChartMode, string>;

export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const SEA: Pair = { dark: "#111620", light: "#eef3f9" };
const LAND: Pair = { dark: "#272c37", light: "#ffffff" };
const LAND_EDGE: Pair = { dark: "#111620", light: "#b3bdcc" };
const MUTED: Pair = { dark: "#8a93a6", light: "#5a6175" };

/** NHC colours: hurricane warning red, hurricane watch pink, tropical storm warning blue, tropical storm watch yellow. */
export const WARN_COLOR: Record<Exclude<Warn, 0>, Pair> = {
  4: { dark: "#ff4d5e", light: "#e5384c" },
  3: { dark: "#ff9bcb", light: "#f07ab3" },
  2: { dark: "#4f8dff", light: "#3b78e7" },
  1: { dark: "#f2d544", light: "#f0c419" },
};

/** Strength colours shared by track points, forecast points and the wind field. */
export const LETTER_COLOR: Record<Letter, Pair> = {
  D: { dark: "#8b93a7", light: "#6b7385" },
  S: { dark: "#5fdcc0", light: "#0e9f90" },
  H: { dark: "#f5a623", light: "#c77d00" },
  M: { dark: "#b9a8ff", light: "#6d4bff" },
};

const LETTER_TEXT: Pair = { dark: "#0c0b14", light: "#ffffff" };

export const fmtPeople = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(Math.round(n)));
const num = (v: number) => v.toFixed(2);

/* Views ------------------------------------------------------------------------------------------ */

export type View = "US" | StateCode;

interface ViewDef {
  alias: string;
  proj: Projection;
  anchors: LatLon[];
  /** Latitude and longitude box markers must stay inside, so they never stretch the view. */
  box: { s: number; n: number; w: number; e: number } | null;
}

export function viewDef(view: View): ViewDef {
  if (view === "US") return { alias: "usa", proj: US_PROJ, anchors: US_ANCHORS, box: null };
  const st = STATES[view];
  const [[s, w], [n, e]] = st.anchors;
  return { alias: st.alias, proj: st.proj, anchors: st.anchors, box: { s, n, w, e } };
}

/* Markers and connectors --------------------------------------------------------------------------- */

export interface MarkerItem {
  id: string;
  shapeId: string;
  x: string;
  y: string;
  radius?: string;
  fillColor?: string;
  fillAlpha?: string;
  borderColor?: string;
  borderThickness?: string;
  borderAlpha?: string;
  label?: string;
  labelPos?: string;
  labelColor?: string;
  labelBgColor?: string;
  labelPadding?: string;
  tooltext?: string;
  showTooltip?: string;
}

interface Connector {
  from: string;
  to: string;
  color: string;
  alpha: string;
  thickness: string;
  dashed?: string;
  dashLen?: string;
  dashGap?: string;
  tooltext?: string;
  showTooltip?: string;
}

const inside = (box: ViewDef["box"], lat: number, lon: number) => !box || (lat >= box.s && lat <= box.n && lon >= box.w && lon <= box.e);

/** Where a segment leaves the view box, as a fraction along it (Liang-Barsky). */
function clipT(box: NonNullable<ViewDef["box"]>, a: LatLon, b: LatLon): [number, number] | null {
  let t0 = 0;
  let t1 = 1;
  const dLat = b[0] - a[0];
  const dLon = b[1] - a[1];
  const checks: [number, number][] = [
    [-dLon, a[1] - box.w],
    [dLon, box.e - a[1]],
    [-dLat, a[0] - box.s],
    [dLat, box.n - a[0]],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
  }
  return t0 <= t1 ? [t0, t1] : null;
}

/** A chain of track points as markers joined by connectors, clipped to the view. */
function chain(
  points: { id: string; lat: number; lon: number; marker: Omit<MarkerItem, "id" | "x" | "y"> }[],
  view: ViewDef,
  style: Omit<Connector, "from" | "to">,
): { markers: MarkerItem[]; connectors: Connector[] } {
  const at = (lat: number, lon: number) => toMap(view.proj, lat, lon);
  const markers: MarkerItem[] = [];
  const connectors: Connector[] = [];
  const shown = new Set<string>();
  for (const p of points) {
    if (!inside(view.box, p.lat, p.lon)) continue;
    const q = at(p.lat, p.lon);
    markers.push({ id: p.id, x: num(q.x), y: num(q.y), ...p.marker });
    shown.add(p.id);
  }
  const edge = (id: string, ll: LatLon) => {
    const q = at(ll[0], ll[1]);
    markers.push({ id, shapeId: "circle", x: num(q.x), y: num(q.y), radius: "0.1", fillAlpha: "0", borderAlpha: "0", showTooltip: "0" });
    return id;
  };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (shown.has(a.id) && shown.has(b.id)) {
      connectors.push({ from: a.id, to: b.id, ...style });
      continue;
    }
    if (!view.box) continue;
    const t = clipT(view.box, [a.lat, a.lon], [b.lat, b.lon]);
    if (!t) continue;
    const lerp = (f: number): LatLon => [a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f];
    const from = shown.has(a.id) ? a.id : edge(`${a.id}x`, lerp(t[0] + 1e-4));
    const to = shown.has(b.id) ? b.id : edge(`${b.id}y`, lerp(t[1] - 1e-4));
    connectors.push({ from, to, ...style });
  }
  return { markers, connectors };
}

const deg = (lat: number, lon: number) => `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(1)}° ${lon <= 0 ? "W" : "E"}`;

function stormTip(h: number, adv: Advisory): string {
  const f = fixAt(h);
  return `<b>${STORM}, estimated position</b>{br}${clockText(h)} CDT{br}${deg(f.lat, f.lon)}{br}${strengthText(adv.fix.wind)}, ${mph(adv.fix.wind)} mph`;
}

/**
 * The moving storm centre. A shape marker, because updateMarker moves shapes correctly but puts
 * image markers in the wrong place and leaves labels behind; the symbol's arms are annotations.
 */
export function stormMarker(view: View, h: number, adv: Advisory, mode: ChartMode, narrow: boolean): MarkerItem | null {
  const v = viewDef(view);
  const f = fixAt(h);
  if (!inside(v.box, f.lat, f.lon)) return null;
  const q = toMap(v.proj, f.lat, f.lon);
  return {
    id: "storm",
    shapeId: "circle",
    x: num(q.x),
    y: num(q.y),
    radius: narrow ? "5" : "6.5",
    fillColor: LETTER_COLOR[letterOf(adv.fix.wind)][mode],
    fillAlpha: "100",
    borderColor: SEA[mode],
    borderThickness: "2",
    borderAlpha: "100",
    tooltext: stormTip(h, adv),
  };
}

function anchors(v: ViewDef): MarkerItem[] {
  return v.anchors.map(([lat, lon], i) => {
    const q = toMap(v.proj, lat, lon);
    return { id: `anchor${i}`, shapeId: "circle", x: num(q.x), y: num(q.y), radius: "0.1", fillAlpha: "0", borderAlpha: "0", showTooltip: "0" };
  });
}

function trackLayers(view: View, adv: Advisory, h: number, mode: ChartMode, narrow: boolean) {
  const v = viewDef(view);
  const r = narrow ? 3 : 4;
  const past = [];
  for (let n = 1; n <= adv.n; n++) {
    const a = advisory(n);
    const L = letterOf(a.fix.wind);
    past.push({
      id: `p${n}`,
      lat: a.fix.lat,
      lon: a.fix.lon,
      marker: {
        shapeId: "circle",
        radius: String(n === adv.n ? r + 1.5 : r),
        fillColor: LETTER_COLOR[L][mode],
        fillAlpha: "100",
        borderColor: SEA[mode],
        borderThickness: "1",
        borderAlpha: "100",
        tooltext: `<b>Advisory ${n}</b>, ${clockText(a.h, true)} CDT{br}${strengthText(a.fix.wind)}{br}${mph(a.fix.wind)} mph, ${a.fix.pressure} mb`,
      },
    });
  }
  const pastLayer = chain(past, v, { color: INK[mode], alpha: mode === "dark" ? "55" : "60", thickness: narrow ? "1.5" : "2", showTooltip: "0" });

  const fr = narrow ? 7 : 9;
  const forecast = adv.forecast.slice(1).map((p) => ({
    id: `f${p.lead}`,
    lat: p.lat,
    lon: p.lon,
    marker: {
      shapeId: "circle",
      radius: String(fr),
      fillColor: LETTER_COLOR[p.letter][mode],
      fillAlpha: "100",
      borderColor: SEA[mode],
      borderThickness: "1.5",
      borderAlpha: "100",
      label: p.letter,
      labelPos: "center",
      labelColor: LETTER_TEXT[mode],
      labelPadding: "0",
      tooltext: `<b>Forecast for ${clockText(p.h, true)} CDT</b>, ${p.lead} h ahead{br}${strengthText(p.wind)}{br}${mph(p.wind)} mph, gusts ${mph(p.wind * 1.22)} mph{br}${p.pressure} mb`,
    },
  }));
  const start = { id: `p${adv.n}`, lat: adv.fix.lat, lon: adv.fix.lon, marker: past[past.length - 1].marker };
  const fcLayer = chain([start, ...forecast], v, {
    color: INK[mode],
    alpha: mode === "dark" ? "85" : "80",
    thickness: narrow ? "1.5" : "2",
    dashed: "1",
    dashLen: "5",
    dashGap: "4",
    showTooltip: "0",
  });
  const fcMarkers = fcLayer.markers.filter((m) => m.id !== start.id);

  const extra: MarkerItem[] = [];
  const lf = adv.landfall;
  if (lf && inside(v.box, lf.lat, lf.lon)) {
    const q = toMap(v.proj, lf.lat, lf.lon);
    extra.push({
      id: "landfall",
      shapeId: "diamond",
      x: num(q.x),
      y: num(q.y),
      radius: narrow ? "6" : "8",
      fillColor: INK[mode],
      fillAlpha: "100",
      borderColor: SEA[mode],
      borderThickness: "2",
      borderAlpha: "100",
      label: narrow || view === "US" ? "" : `Landfall ${clockText(lf.h, true)}`,
      labelPos: "left",
      labelColor: INK[mode],
      labelBgColor: SEA[mode],
      labelPadding: "8",
      tooltext: `<b>Forecast landfall</b>{br}${clockText(lf.h, true)} CDT, ${Math.round(lf.lead)} h ahead{br}${strengthText(lf.wind)}, ${mph(lf.wind)} mph`,
    });
  }
  const storm = stormMarker(view, h, adv, mode, narrow);
  return {
    markers: [...pastLayer.markers, ...fcMarkers, ...extra, ...(storm ? [storm] : []), ...anchors(v)],
    connectors: [...pastLayer.connectors, ...fcLayer.connectors],
  };
}

/*
 * The annotation group: cone, coast warnings, wind field, storm arms and sea names, all placed by
 * latitude and longitude. Coordinates are converted to the map's base units with the fitted
 * projection, then to pixels with the map's own scale. FusionCharts keeps a group's first
 * translation when a chart is redrawn, so the group itself stays at the origin, and every item id is
 * always present (empty when unused) so no item from an earlier advisory lingers.
 */

export const GEO_GROUP = "hurricanegeo";
const COAST_SLOTS = 12;
const EMPTY = "M0,0";

function pixel(view: View, scale: MapScale) {
  const v = viewDef(view);
  return (lat: number, lon: number) => {
    const q = toMap(v.proj, lat, lon);
    return { x: scale.tx + scale.s * q.x, y: scale.ty + scale.s * q.y };
  };
}

function pathOf(px: ReturnType<typeof pixel>, pts: LatLon[], close: boolean): string {
  if (pts.length < 2) return EMPTY;
  let d = "";
  pts.forEach(([lat, lon], i) => {
    const q = px(lat, lon);
    d += `${i ? "L" : "M"}${q.x.toFixed(1)},${q.y.toFixed(1)} `;
  });
  return close ? `${d}Z` : d.trim();
}

export interface MovingPaths {
  ts: string;
  hu: string;
  arms: string;
}

/** Wind field and storm arms around the estimated position, redrawn every tick through the annotations API. */
export function movingPaths(view: View, h: number, adv: Advisory, scale: MapScale, narrow: boolean): MovingPaths {
  const px = pixel(view, scale);
  const f = fixAt(h);
  const r34 = radiusKm(adv.fix.wind, 34);
  const r64 = radiusKm(adv.fix.wind, 64);
  const c = px(f.lat, f.lon);
  const L = letterOf(adv.fix.wind);
  const k = narrow ? 0.8 : 1;
  const R = 13 * k;
  const r = 7.5 * k;
  const p = (x: number, y: number) => `${(c.x + x).toFixed(1)},${(c.y + y).toFixed(1)}`;
  let arms = EMPTY;
  if (L === "H" || L === "M")
    arms = `M${p(0, -R)} A${R},${R} 0 0 1 ${p(R, 0)} L${p(r, 0)} A${r},${r} 0 0 0 ${p(0, -r)} Z M${p(0, R)} A${R},${R} 0 0 1 ${p(-R, 0)} L${p(-r, 0)} A${r},${r} 0 0 0 ${p(0, r)} Z`;
  else if (L === "S") arms = `M${p(0, -R + 1)} A${R - 1},${R - 1} 0 0 1 ${p(R - 1, 0)} M${p(0, R - 1)} A${R - 1},${R - 1} 0 0 1 ${p(-R + 1, 0)}`;
  return {
    ts: r34 ? pathOf(px, ring(f.lat, f.lon, r34), true) : EMPTY,
    hu: r64 ? pathOf(px, ring(f.lat, f.lon, r64), true) : EMPTY,
    arms,
  };
}

function geoGroup(view: View, adv: Advisory, h: number, mode: ChartMode, narrow: boolean, scale: MapScale) {
  const px = pixel(view, scale);
  const items: object[] = [];
  const cone = adv.forecast.length > 1 ? pathOf(px, adv.cone, true) : EMPTY;
  items.push({ id: "conefill", type: "path", path: cone, color: INK[mode], alpha: mode === "dark" ? "13" : "10", borderThickness: "0" });
  items.push({ id: "coneline", type: "path", path: cone, fillColor: INK[mode], fillAlpha: mode === "dark" ? "60" : "55", borderThickness: "1.4" });
  // Coast warnings, NHC style, on the US map only: at county scale the counties carry them.
  const runs = view === "US" ? adv.coast.filter((r) => r.warn && r.points.length > 1).slice(0, COAST_SLOTS) : [];
  const width = narrow ? 2.6 : 3.6;
  for (let i = 0; i < COAST_SLOTS; i++) {
    const run = runs[i];
    const path = run ? pathOf(px, run.points, false) : EMPTY;
    // A casing in the sea colour keeps the coast line readable over a state of the same colour.
    items.push({ id: `coastcase${i}`, type: "path", path, fillColor: SEA[mode], fillAlpha: run ? "100" : "0", borderThickness: String(width + 3) });
    items.push({ id: `coast${i}`, type: "path", path, fillColor: run ? WARN_COLOR[run.warn as Exclude<Warn, 0>][mode] : INK[mode], fillAlpha: run ? "100" : "0", borderThickness: String(width) });
  }
  const moving = movingPaths(view, h, adv, scale, narrow);
  const ts = LETTER_COLOR.S[mode];
  const hu = LETTER_COLOR.H[mode];
  const sym = LETTER_COLOR[letterOf(adv.fix.wind)][mode];
  items.push({ id: "windts", type: "path", path: moving.ts, color: ts, alpha: mode === "dark" ? "12" : "14", borderThickness: "0" });
  items.push({ id: "windtsline", type: "path", path: moving.ts, fillColor: ts, fillAlpha: "85", borderThickness: "1.2", dashed: "1", dashLen: "4", dashGap: "3" });
  items.push({ id: "windhu", type: "path", path: moving.hu, color: hu, alpha: mode === "dark" ? "22" : "24", borderThickness: "0" });
  items.push({ id: "windhuline", type: "path", path: moving.hu, fillColor: hu, fillAlpha: "95", borderThickness: "1.2" });
  const filled = moving.arms.includes("Z");
  items.push(
    filled
      ? { id: "stormarms", type: "path", path: moving.arms, color: sym, alpha: "100", borderThickness: "1" }
      : { id: "stormarms", type: "path", path: moving.arms, fillColor: sym, fillAlpha: "100", borderThickness: narrow ? "2.2" : "2.8" },
  );
  const showSea = view === "US" && !narrow;
  for (const sea of SEA_LABELS) {
    const q = px(sea.lat, sea.lon);
    items.push({ id: `sea${sea.text.replace(/\W/g, "")}`, type: "text", text: showSea ? sea.text : " ", x: q.x.toFixed(1), y: q.y.toFixed(1), fontColor: MUTED[mode], fontSize: "12", italic: "1" });
  }
  return { id: GEO_GROUP, autoScale: "0", showBelow: "0", items };
}

/* Entities ---------------------------------------------------------------------------------------- */

function usEntities(adv: Advisory, mode: ChartMode) {
  return Object.entries(US_STATE_NAMES).map(([id, name]) => {
    const w = (adv.stateWarn[id] ?? 0) as Warn;
    const modelled = isStateCode(id);
    const lines = [`<b>${name}</b>`, w ? `Highest alert: ${WARN_NAME[w].toLowerCase()}` : "No watches or warnings"];
    if (modelled) {
      const st = STATES[id];
      const under = st.counties.reduce((s, c) => s + (adv.warn[id][c.id] ? c.people : 0), 0);
      if (under) lines.push(`${fmtPeople(under)} people under a watch or warning`);
      if (adv.conePeople[id]) lines.push(`${fmtPeople(adv.conePeople[id])} people inside the cone`);
      lines.push("Click for counties");
    }
    const base = { id, toolText: lines.join("{br}"), showLabel: "0" };
    // A state that opens its counties reacts to the pointer in its own colour; the rest stay still.
    if (!w) return modelled ? { ...base, showHoverEffect: "1", ...hoverFill(LAND[mode], mode) } : base;
    const color = WARN_COLOR[w][mode];
    const alpha = mode === "dark" ? "52" : "62";
    return { ...base, color, alpha, showHoverEffect: "1", ...hoverFill(color, mode), fillHoverAlpha: alpha };
  });
}

function countyEntities(code: StateCode, adv: Advisory, mode: ChartMode) {
  const st = STATES[code];
  return st.counties.map((c) => {
    const w = adv.warn[code][c.id] as Warn;
    const cone = adv.inCone[code][c.id];
    const lines = [`<b>${c.name}</b>`, w ? WARN_NAME[w] : "No watch or warning", `${c.people.toLocaleString("en-US")} people`, cone ? "Inside the cone" : "Outside the cone"];
    const base = { id: c.id, toolText: lines.join("{br}") };
    if (!w) return base;
    const color = WARN_COLOR[w][mode];
    const alpha = mode === "dark" ? "80" : "88";
    return { ...base, color, alpha, showHoverEffect: "1", ...hoverFill(color, mode), fillHoverAlpha: alpha };
  });
}

/* The map data source ------------------------------------------------------------------------------- */

export function mapSource(view: View, adv: Advisory, h: number, mode: ChartMode, narrow: boolean, scale: MapScale | null) {
  const { markers, connectors } = trackLayers(view, adv, h, mode, narrow);
  const skin = chartSkin(mode);
  return {
    chart: {
      ...skin,
      bgColor: SEA[mode],
      bgAlpha: "100",
      canvasBgColor: SEA[mode],
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "1",
      showMarkerToolTip: "1",
      markerFontSize: narrow ? "9" : "11",
      markerFontColor: INK[mode],
      markerFont: "Inter, system-ui, sans-serif",
      adjustViewPortForMarkers: "1",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: LAND_EDGE[mode],
      entityBorderThickness: view === "US" ? "0.8" : "0.6",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      showMarkerHoverEffect: "1",
      markerBorderHoverColor: INK[mode],
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      // The view this source was built for, read back when the chart redraws.
      hurricaneKey: `${view}|${adv.n}|${mode}|${narrow}`,
    },
    data: view === "US" ? usEntities(adv, mode) : countyEntities(view, adv, mode),
    markers: { items: markers, connectors },
    ...(scale ? { annotations: { groups: [geoGroup(view, adv, h, mode, narrow, scale)] } } : {}),
  };
}

export function stormTooltip(h: number, adv: Advisory) {
  return stormTip(h, adv);
}

/* Intensity forecast (FusionTime) ---------------------------------------------------------------------- */

export const INTENSITY_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Observed", type: "number" },
  { name: "Forecast", type: "number" },
  { name: "Low", type: "number" },
  { name: "High", type: "number" },
];

/** Hours since the first advisory as a date FusionTime can read. The year never shows. */
function stamp(h: number): string {
  const d = new Date(Date.UTC(2027, 8, 11, 10, 0) + Math.round(h * 60) * 60000);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/**
 * Observed wind every 6 hours up to the advisory, then the forecast with a widening band, on the
 * same 6-hour grid: FusionTime breaks a line wherever a time bin is missing.
 */
export function intensityRows(adv: Advisory): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [];
  for (let n = 1; n < adv.n; n++) {
    const a = advisory(n);
    rows.push([stamp(a.h), mph(a.fix.wind), null, null, null]);
  }
  const now = mph(adv.fix.wind);
  rows.push([stamp(adv.h), now, now, now, now]);
  const pts = adv.forecast;
  const last = pts[pts.length - 1].lead;
  for (let lead = 6; lead <= last; lead += 6) {
    const i = pts.findIndex((p) => p.lead >= lead);
    const b = pts[i];
    const a = pts[Math.max(0, i - 1)];
    const f = b.lead === a.lead ? 1 : (lead - a.lead) / (b.lead - a.lead);
    const v = mph(a.wind + (b.wind - a.wind) * f);
    const band = (6 + 0.16 * lead) * 1.15;
    rows.push([stamp(adv.h + lead), null, v, Math.max(0, Math.round(v - band)), Math.round(v + band)]);
  }
  return rows;
}

export function intensitySource(table: unknown, adv: Advisory, h: number, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: MUTED[mode], "font-size": narrow ? "10px" : "11px" };
  const surface = mode === "dark" ? "#14161d" : "#ffffff";
  const obs = INK[mode];
  const fc = LETTER_COLOR.M[mode];
  const line = (value: number, label: string, color: string) => ({ label, value, style: { marker: { stroke: color, "stroke-dasharray": "3 3", "stroke-width": 1 }, text: { ...text, fill: color } } });
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: [obs, fc, fc].join(","),
      style: { background: { fill: surface }, canvas: { fill: surface, "stroke-width": 0 } },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    crossline: { style: { line: { stroke: fc, opacity: 0.4 } } },
    tooltip: {
      outputTimeFormat: { minute: "%a %-I:%M %p", hour: "%a %-I %p", day: "%a" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: [
          { value: "Observed", type: "line", style: { line: { "stroke-width": 2 } } },
          { value: "Forecast", type: "line", style: { line: { "stroke-width": 2, "stroke-dasharray": "5 4" } } },
          { value: { high: "High", low: "Low" }, type: "area-range", name: "Forecast range", style: { area: { "fill-opacity": mode === "dark" ? 0.22 : 0.16 }, plot: { "fill-opacity": mode === "dark" ? 0.22 : 0.16 } } },
        ],
        title: narrow ? "" : "Wind, mph",
        min: 0,
        max: 200,
        referenceLine: [line(74, "Hurricane", LETTER_COLOR.H[mode]), line(111, "Major", LETTER_COLOR.M[mode])],
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Time",
      outputTimeFormat: { hour: "%-I %p", day: "%a" },
      timemarker: [{ start: stamp(h), label: "Now", timeFormat: "%Y-%m-%d %H:%M", style: { marker: { fill: obs, stroke: obs, opacity: 0.15 } } }],
      style: { "tick-text": text, "label-major": text, "label-context": { ...text, opacity: 0 } },
    },
  };
}

/* People under each warning type, advisory by advisory (stacked column) ---------------------------- */

export function peopleSource(n: number, mode: ChartMode, narrow: boolean) {
  const skin = chartSkin(mode);
  const first = Math.max(1, n - (narrow ? 9 : 13));
  const ns = Array.from({ length: n - first + 1 }, (_, i) => first + i);
  return {
    chart: {
      ...skin,
      animation: "0",
      showLegend: "0",
      showSum: "0",
      showValues: "0",
      numberScaleValue: "1000,1000",
      numberScaleUnit: "k,M",
      formatNumberScale: "1",
      decimals: "1",
      yAxisMaxValue: "6000000",
      plotSpacePercent: narrow ? "30" : "38",
      labelDisplay: "auto",
      labelFontSize: narrow ? "10" : "11",
      chartTopMargin: "10",
      plotToolText: "<b>$seriesName</b>{br}Advisory $label{br}$dataValue people",
    },
    categories: [{ category: ns.map((k) => ({ label: String(k), toolText: `Advisory ${k}, ${clockText(advisoryHour(k), true)}` })) }],
    dataset: WARN_ORDER.map((w) => ({
      seriesName: WARN_NAME[w],
      color: WARN_COLOR[w as Exclude<Warn, 0>][mode],
      data: ns.map((k) => ({ value: String(advisory(k).people[w as 1 | 2 | 3 | 4]) })),
    })),
  };
}

