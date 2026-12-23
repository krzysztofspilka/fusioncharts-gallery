/**
 * Chart configs for the wildfire example. Pure builders: each reads one moment of the model and
 * returns FusionCharts JSON, so the component can push a new frame through `setJSONData`.
 */
import type { MapScale } from "@/components/dashboards/kit";
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTIES_BY_STATE, countyName, isDetail, STATES, stateProj, stateWindPoints, toMap, US_PROJ, US_WIND_POINTS, type LatLon, type Proj } from "./WildfireSmoke.geo";
import { completedArcs, divisionsAt, evacAt, FACILITIES, perimeterAt, retardantAt, ZONES, zoneRing } from "./WildfireSmoke.incident";
import {
  AQI_CATS,
  airAt,
  aqiOf,
  catOf,
  clock,
  detectionsBetween,
  FIRES,
  fmtPeople,
  headAt,
  hourOf,
  PASS_MIN,
  PER_HOUR,
  smokeShapes,
  statesAt,
  timeOf,
  windAt,
  type Model,
} from "./WildfireSmoke.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#262a35", light: "#e3e6ed" };
const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
/** The six US AQI categories, close to the official colours, tuned to sit on each theme. */
export const AQI_COLOR: Record<ChartMode, string[]> = {
  dark: ["#3cb371", "#e8d33f", "#f5902e", "#ec4b4f", "#a259d0", "#b0254f"],
  light: ["#45b862", "#f0d22e", "#f5841f", "#de3138", "#8f3f97", "#7e0023"],
};

/** Detection age: this pass, the last hour, 1 to 6 hours, 6 to 24 hours. */
export type Age = "new" | "h1" | "h6" | "h24";
export const AGE_COLOR: Record<Age, Pair> = {
  new: { dark: "#fff6cc", light: "#ffe066" },
  h1: { dark: "#ffd23f", light: "#ffb000" },
  h6: { dark: "#ff7a2f", light: "#f06414" },
  h24: { dark: "#b3402a", light: "#9a2f1c" },
};
export const AGE_LABEL: Record<Exclude<Age, "new">, string> = { h1: "Last hour", h6: "1 to 6 h ago", h24: "6 to 24 h ago" };

export const SMOKE: Pair = { dark: "#cbbfae", light: "#5e5248" };
export const WIND: Pair = { dark: "#c2c8d6", light: "#3d4455" };

/** People in Unhealthy air or worse: stops of the US map's gradient. */
export const RAMP: { value: number; label: string; dark: string; light: string }[] = [
  { value: 0, label: "0", dark: LAND.dark, light: LAND.light },
  { value: 10000, label: "10K", dark: "#3b3566", light: "#dcd4fb" },
  { value: 100000, label: "100K", dark: "#55449f", light: "#b8a9fb" },
  { value: 500000, label: "500K", dark: "#7458e8", light: "#8d71f4" },
  { value: 2000000, label: "2M+", dark: "#c4b5ff", light: "#3b2399" },
];
const RAMP_TOP = RAMP[RAMP.length - 1].value;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, rows: [string, string][], foot?: string, swatch?: string): string {
  const dot = swatch ? `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:${swatch}"></span>` : "";
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:210px;line-height:1.55"><div style="font-weight:600;font-size:13px;margin-bottom:4px">${dot}${esc(title)}</div>${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

const px = (p: Proj, scale: MapScale, lat: number, lon: number) => {
  const q = toMap(p, lat, lon);
  return { x: scale.tx + scale.s * q.x, y: scale.ty + scale.s * q.y };
};

/* Marker shapes ----------------------------------------------------------------------------------- */

const FLAME = "M8 0.8C9.6 3.9 13.2 5.7 13.2 9.9 13.2 13 10.9 15.3 8 15.3S2.8 13 2.8 9.9C2.8 7.7 4 6.3 5.1 5.1 5.3 6.8 6 7.8 6.9 8.3 6.6 5.6 7.1 3.1 8 0.8Z";
const CORE = "M8 8.4C9 9.7 10.4 10.4 10.4 12 10.4 13.4 9.3 14.3 8 14.3S5.6 13.4 5.6 12C5.6 10.6 6.9 9.8 8 8.4Z";

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function flameSvg(age: Age, px: number, mode: ChartMode): string {
  const fill = AGE_COLOR[age][mode];
  const edge = mode === "dark" ? "#0c0b14" : "#2a1408";
  const core = age === "new" || age === "h1" ? `<path d="${CORE}" fill="#ffffff" fill-opacity="${age === "new" ? 0.95 : 0.55}"/>` : "";
  const glow = age === "new" ? `<circle cx="8" cy="9" r="7.4" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.1"/>` : "";
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-0.5 -0.5 17 17">${glow}<path d="${FLAME}" fill="${fill}" stroke="${edge}" stroke-width="1.3" stroke-linejoin="round"/>${core}</svg>`);
}

/** Flame sizes by fire radiative power: under 30 MW, under 100 MW, then hotter. */
export const FRP_STEPS = [30, 100];
const sizeOf = (frp: number) => (frp < FRP_STEPS[0] ? 0 : frp < FRP_STEPS[1] ? 1 : 2);

function arrowSvg(dir: number, band: number, mode: ChartMode): string {
  const len = [9, 12.5, 16][band];
  const w = [1.3, 1.6, 2][band];
  const c = WIND[mode];
  const halo = mode === "dark" ? "#0c0b14" : "#ffffff";
  const y0 = 12 + len / 2;
  const y1 = 12 - len / 2;
  const body = `<path d="M12 ${y0}L12 ${y1 + 2}" stroke-linecap="round"/><path d="M8.6 ${y1 + 4.2}L12 ${y1}L15.4 ${y1 + 4.2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><g transform="rotate(${dir} 12 12)" fill="none" opacity="0.8"><g stroke="${halo}" stroke-opacity="0.6" stroke-width="${w + 2}">${body}</g><g stroke="${c}" stroke-width="${w}">${body}</g></g></svg>`,
  );
}

const windBand = (mph: number) => (mph < 8 ? 0 : mph < 16 ? 1 : 2);

/* Detections ------------------------------------------------------------------------------------------ */

export type AgeFilter = Record<Exclude<Age, "new">, boolean>;

function ageOf(minutes: number): Age {
  if (minutes < PASS_MIN) return "new";
  if (minutes < 60) return "h1";
  if (minutes < 360) return "h6";
  return "h24";
}

interface Cell {
  f: number;
  age: Age;
  ix: number;
  iy: number;
  lat: number;
  lon: number;
  p: number;
  frp: number;
  n: number;
}

/** Detections of the last 24 hours, merged into cells about two pixels across so the map shows the front, not a pile. */
function cells(m: Model, pass: number, box: [number, number, number, number] | null, cellDeg: number, ages: AgeFilter): Cell[] {
  const map = new Map<string, Cell>();
  for (const d of detectionsBetween(m, pass - 24 * PER_HOUR + 1, pass)) {
    const age = ageOf((pass - d.p) * PASS_MIN);
    if (age !== "new" && !ages[age]) continue;
    if (age === "new" && !ages.h1) continue;
    if (box && (d.lat < box[0] || d.lat > box[2] || d.lon < box[1] || d.lon > box[3])) continue;
    const ix = Math.round(d.lon / (cellDeg / Math.cos(d.lat * (Math.PI / 180))));
    const iy = Math.round(d.lat / cellDeg);
    // One marker per cell and age, so older detections stay visible under newer ones and the age toggles have something to hide.
    const k = `${d.f}:${ix}:${iy}:${age}`;
    const c = map.get(k);
    if (!c) map.set(k, { f: d.f, age, ix, iy, lat: d.lat, lon: d.lon, p: d.p, frp: d.frp, n: 1 });
    else {
      c.n++;
      if (d.p >= c.p) {
        c.p = d.p;
        c.lat = d.lat;
        c.lon = d.lon;
      }
      c.frp = Math.max(c.frp, d.frp);
    }
  }
  // Oldest first, so the newest flames are drawn on top.
  return [...map.values()].sort((a, b) => a.p - b.p);
}

function ago(minutes: number): string {
  if (minutes < PASS_MIN) return "This pass";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return mm ? `${h} h ${mm} min` : `${h} h`;
}

/* Map frames -------------------------------------------------------------------------------------------- */

export interface MapFrame {
  m: Model;
  /** "US" or a state code. */
  view: string;
  pass: number;
  mode: ChartMode;
  narrow: boolean;
  ages: AgeFilter;
  scale: MapScale | null;
  fire: number;
  /** Selected county key, for example "CA067". */
  county: string | null;
  /** Counties of a state the example does not model, read from the map itself. */
  quiet: { id: string; label: string }[] | null;
}

function mapChart(mode: ChartMode, narrow: boolean) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    // No label text at all: a second instance of the same map definition otherwise places its labels at NaN.
    includeNameInLabels: "0",
    useSNameInLabels: "0",
    includeValueInLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    toolTipBgAlpha: "96",
    showMarkerLabels: "0",
    showMarkerToolTip: "1",
    nullEntityColor: LAND[mode],
    nullEntityAlpha: "100",
    entityBorderColor: SURFACE[mode],
    entityBorderThickness: "0.6",
    entityBorderAlpha: "100",
    ...mapHover(mode),
    // Counties are small on a phone: a thinner outline keeps their colour readable.
    entityBorderHoverThickness: narrow ? "1.2" : "2",
    showMarkerHoverEffect: "0",
    adjustViewPortForMarkers: "0",
    chartTopMargin: "0",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
  };
}

function rampColorRange(mode: ChartMode) {
  return {
    gradient: "1",
    minvalue: "0",
    code: RAMP[0][mode],
    color: RAMP.slice(1).map((r) => ({ maxvalue: String(r.value), code: r[mode] })),
  };
}

function aqiColorRange(mode: ChartMode) {
  return {
    gradient: "0",
    color: AQI_CATS.map((c, i) => ({ minvalue: String(i === 0 ? 0 : c.lo - 0.5), maxvalue: String(c.hi + 0.5), code: AQI_COLOR[mode][i], displayValue: c.name })),
  };
}

function shapesFor(mode: ChartMode, narrow: boolean, state: boolean) {
  const sizes = state ? (narrow ? [8, 10, 12] : [9, 12, 15]) : narrow ? [7, 8, 10] : [9, 11, 14];
  const out: object[] = [];
  for (const age of ["new", "h1", "h6", "h24"] as Age[]) {
    sizes.forEach((s, i) => out.push({ id: `fl${age}${i}`, type: "image", url: flameSvg(age, s, mode), labelPadding: "0" }));
  }
  out.push({ id: "pin", type: "circle", radius: narrow ? "4" : "5.5", fillColor: INK[mode], fillAlpha: "100", borderColor: SURFACE[mode], borderThickness: "2", borderAlpha: "100" });
  return out;
}

function windShapes(points: { from: number; mph: number }[], mode: ChartMode) {
  const seen = new Set<string>();
  const out: object[] = [];
  for (const w of points) {
    const id = windShapeId(w.from, w.mph);
    if (seen.has(id)) continue;
    seen.add(id);
    const dir = (Math.round(((w.from + 180) % 360) / 22.5) * 22.5) % 360;
    out.push({ id, type: "image", url: arrowSvg(dir, windBand(w.mph), mode), labelPadding: "0" });
  }
  return out;
}

function windShapeId(from: number, mph: number): string {
  const dir = (Math.round(((from + 180) % 360) / 22.5) * 22.5) % 360;
  return `wd${Math.round(dir * 10)}b${windBand(mph)}`;
}

interface Layer {
  markers: object[];
  shapes: object[];
}

function fireLayer(f: MapFrame, proj: Proj, box: [number, number, number, number] | null, cellDeg: number, state: boolean): Layer {
  const { m, pass, mode, narrow } = f;
  const markers: object[] = [];
  for (const c of cells(m, pass, box, cellDeg, f.ages)) {
    const q = toMap(proj, c.lat, c.lon);
    const minutes = (pass - c.p) * PASS_MIN;
    const age = ageOf(minutes);
    const fire = FIRES[c.f];
    markers.push({
      id: `d${c.f}x${c.ix}y${c.iy}${c.age}`,
      shapeid: `fl${age}${sizeOf(c.frp)}`,
      x: q.x.toFixed(2),
      y: q.y.toFixed(2),
      tooltext: card(
        fire.name,
        [
          ["Last detected", `${timeOf(c.p)} PDT`],
          ["How long ago", ago(minutes)],
          ["Fire power", `${Math.round(c.frp)} MW`],
          ["Detections here", String(c.n)],
        ],
        "Click for this fire's detection history",
        AGE_COLOR[age][mode],
      ),
    });
  }
  return { markers, shapes: shapesFor(mode, narrow, state) };
}

function windLayer(points: { id: string; at: LatLon }[], t: number, proj: Proj, mode: ChartMode): Layer {
  const winds = points.map((p) => ({ p, w: windAt(p.at[0], p.at[1], t) }));
  const markers = winds.map(({ p, w }) => {
    const q = toMap(proj, p.at[0], p.at[1]);
    return {
      id: `w${p.id}`,
      shapeid: windShapeId(w.from, w.mph),
      x: q.x.toFixed(2),
      y: q.y.toFixed(2),
      // Arrows let the pointer through to the state or county below, so they carry no tooltip of their own.
      showTooltip: "0",
    };
  });
  return { markers, shapes: windShapes(winds.map((x) => x.w), mode) };
}

/** Smoke outlines and labels, in chart pixels. Drawn above the regions so the smoke reads as a layer over them. */
interface Label {
  text: string;
  lat: number;
  lon: number;
  strong: boolean;
  dx: number;
  dy: number;
}

/** True when a smoke outline reaches a state's counties: some point of it lies near a county centre. */
function reaches(code: string, rings: LatLon[][]): boolean {
  if (!isDetail(code)) return false;
  const list = COUNTIES_BY_STATE[code];
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i += 3) {
      const [lat, lon] = ring[i];
      for (const c of list) {
        const dy = (lat - c.centroid[0]) * 111.2;
        const dx = (lon - c.centroid[1]) * 111.2 * Math.cos(lat * (Math.PI / 180));
        if (dx * dx + dy * dy < 45 * 45) return true;
      }
    }
  }
  return false;
}

/** An SVG path in chart pixels for a list of points. */
function pathOf(proj: Proj, scale: MapScale, pts: LatLon[], close: boolean): string {
  if (pts.length < 2) return "M0,0";
  let d = "";
  pts.forEach(([lat, lon], i) => {
    const q = px(proj, scale, lat, lon);
    d += `${i ? "L" : "M"}${q.x.toFixed(1)},${q.y.toFixed(1)} `;
  });
  return close ? `${d}Z` : d.trim();
}

const LABEL_SLOTS = 8;

/** Smoke outlines, incident layers and labels, in chart pixels. Every item keeps a fixed id: FusionCharts leaves stale items behind otherwise. */
function overlay(f: MapFrame, proj: Proj, labels: Label[], state: string | null, extra: object[] = []) {
  const { m, pass, mode, scale, narrow } = f;
  if (!scale) return { autoScale: "0", showBelow: "0", groups: [{ id: "wfsmoke", showBelow: "0", items: [] }] };
  const h = hourOf(pass);
  const items: object[] = [];
  const shapes = smokeShapes(m, h);
  FIRES.forEach((_, fi) => {
    for (const level of [0, 1] as const) {
      const sh = shapes.find((x) => x.f === fi && x.level === level);
      // On a state map, only smoke that reaches the state's own counties.
      const show = !!sh && f.view !== "incident" && (!state || reaches(state, sh.rings));
      items.push({
        id: `smoke${fi}l${level}`,
        type: "path",
        path: show ? sh!.rings.map((ring) => pathOf(proj, scale, ring, true)).join(" ") : "M0,0",
        fillColor: SMOKE[mode],
        fillAlpha: level ? (mode === "dark" ? "36" : "30") : mode === "dark" ? "20" : "16",
        color: SMOKE[mode],
        alpha: show ? (level ? "85" : "65") : "0",
        borderThickness: level ? "1.3" : "1",
        dashed: level ? "0" : "1",
        dashLen: "4",
        dashGap: "3",
      });
    }
  });
  items.push(...extra);
  for (let i = 0; i < LABEL_SLOTS; i++) {
    const l = labels[i];
    const q = l ? px(proj, scale, l.lat, l.lon) : { x: -100, y: -100 };
    items.push({
      id: `label${i}`,
      type: "text",
      text: l ? l.text : " ",
      x: (q.x + (l?.dx ?? 0)).toFixed(1),
      y: (q.y - (l?.dy ?? 0)).toFixed(1),
      align: "left",
      vAlign: "middle",
      fontSize: narrow ? "10" : "12",
      bold: l?.strong ? "1" : "0",
      color: INK[mode],
      bgColor: SURFACE[mode],
      bgAlpha: l ? "88" : "0",
      borderColor: l?.strong ? INK[mode] : MUTED[mode],
      borderAlpha: l ? (l.strong ? "70" : "40") : "0",
      borderThickness: "1",
      padding: "3",
      radius: "4",
    });
  }
  return { autoScale: "0", showBelow: "0", groups: [{ id: "wfsmoke", showBelow: "0", items }] };
}

function fireLabels(f: MapFrame, box: [number, number, number, number] | null): Label[] {
  if (f.narrow && !box) return [];
  const out: Label[] = [];
  FIRES.forEach((fire, i) => {
    if (fire.prescribed && !box) return;
    const head = headAt(f.m, i, f.pass);
    if (box && (head[0] < box[0] || head[0] > box[2] || head[1] < box[1] || head[1] > box[3])) return;
    out.push({ text: box ? fire.name : fire.short, lat: head[0], lon: head[1], strong: i === f.fire, dx: box ? 12 : 16, dy: box ? 14 : 16 });
  });
  return out;
}

/** National view: one flame per fire at its head, sized by detections in the last hour. */
const BIG_STEPS = [6, 20, 45, 75];
const BIG_PX = [15, 19, 24, 30, 37];
const bigOf = (n: number) => BIG_STEPS.filter((x) => n > x).length;

function bigShapes(mode: ChartMode, narrow: boolean) {
  const out: object[] = [];
  for (const age of ["h1", "h6", "h24"] as Age[]) {
    BIG_PX.forEach((s, i) => out.push({ id: `big${age}${i}`, type: "image", url: flameSvg(age, Math.round(s * (narrow ? 0.7 : 1)), mode), labelPadding: "0" }));
  }
  return out;
}

function bigFlames(f: MapFrame): object[] {
  const { m, pass } = f;
  const recent = detectionsBetween(m, pass - PER_HOUR + 1, pass);
  const out: object[] = [];
  FIRES.forEach((fire, i) => {
    const mine = recent.filter((d) => d.f === i);
    const day = detectionsBetween(m, pass - 24 * PER_HOUR + 1, pass).filter((d) => d.f === i);
    if (!day.length) return;
    const newest = day[day.length - 1];
    const age = ageOf((pass - newest.p) * PASS_MIN);
    const head = headAt(m, i, pass);
    const q = toMap(US_PROJ, head[0], head[1]);
    out.push({
      id: `d${i}xfire`,
      shapeid: `big${age === "new" ? "h1" : age}${bigOf(mine.length)}`,
      x: q.x.toFixed(2),
      y: q.y.toFixed(2),
      tooltext: card(
        fire.name,
        [
          ["Detections, last hour", String(mine.length)],
          ["Detections, 24 h", String(day.length)],
          ["Hottest, last hour", mine.length ? `${Math.round(Math.max(...mine.map((d) => d.frp)))} MW` : "None"],
        ],
        "Click for this fire's detection history",
        AGE_COLOR[age][f.mode],
      ),
    });
  });
  return out;
}

/** The national view: states shaded by people in Unhealthy air or worse, with every fire's detections. */
export function usSource(f: MapFrame) {
  const { m, pass, mode, narrow } = f;
  const h = hourOf(pass);
  const st = statesAt(m, h);
  const ramp = rampColorRange(mode);
  const data = Object.values(STATES).map((s) => {
    const a = st[s.code];
    const bad = a.people[3] + a.people[4] + a.people[5];
    const value = String(Math.min(RAMP_TOP, Math.round(bad)));
    const rows: [string, string][] = [
      ["Unhealthy or worse", `${fmtPeople(bad)} people`],
      ["Sensitive groups", `${fmtPeople(a.people[2])} people`],
    ];
    if (a.worst) rows.push(["Worst air", `AQI ${a.worst.aqi}, ${countyName(a.worst.county.name)}`]);
    const fires = FIRES.filter((x) => x.state === s.code);
    if (fires.length) rows.push(["Fires", fires.map((x) => x.short).join(", ")]);
    return { id: s.code, value, toolText: card(s.name, rows, "Click to open its counties"), ...hoverFill(rangeColor(value, ramp), mode) };
  });
  const fire = fireLayer(f, US_PROJ, null, narrow ? 0.09 : 0.06, false);
  const wind = windLayer(US_WIND_POINTS, pass / PER_HOUR, US_PROJ, mode);
  const ann = overlay(f, US_PROJ, fireLabels(f, null), null);
  return {
    chart: mapChart(mode, narrow),
    colorrange: ramp,
    data,
    markers: { shapes: [...fire.shapes, ...bigShapes(mode, narrow), ...wind.shapes], items: [...wind.markers, ...fire.markers, ...bigFlames(f)] },
    ...(ann ? { annotations: ann } : {}),
  };
}

/** Background PM2.5 for counties the example does not model: steady and clean, with a little Moderate. */
export function quietPm(code: string, id: string, h: number): number {
  let x = 2166136261;
  for (const ch of `${code}${id}`) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  const r = (x >>> 0) / 4294967296;
  return Math.max(1.5, 2.5 + 5 * r + (r > 0.9 ? 4.5 : 0) + 0.7 * Math.sin(h * 0.45 + r * 9));
}

/** A state's counties, coloured by AQI category. */
export function stateSource(f: MapFrame) {
  const { m, pass, mode, narrow, view } = f;
  const h = hourOf(pass);
  const proj = stateProj(view);
  const base = { chart: mapChart(mode, narrow), colorrange: aqiColorRange(mode) };
  if (!proj || !isDetail(view)) {
    const list = f.quiet ?? [];
    return {
      ...base,
      data: list.map((c) => {
        const pm = quietPm(view, c.id, h);
        const aqi = aqiOf(pm);
        const k = catOf(aqi);
        return {
          id: c.id,
          value: String(aqi),
          showLabel: "0",
          toolText: card(countyName(c.label), [["AQI", `${aqi}, ${AQI_CATS[k].name}`], ["PM2.5", `${pm.toFixed(1)} µg/m³`]], "Click for its hourly PM2.5", AQI_COLOR[mode][k]),
          ...hoverFill(AQI_COLOR[mode][k], mode),
        };
      }),
    };
  }
  const air = airAt(m, h);
  const counties = COUNTIES_BY_STATE[view];
  const data = counties.map((c) => {
    const k = air.cat[c.i];
    return {
      id: c.id,
      value: String(air.aqi[c.i]),
      showLabel: "0",
      ...hoverFill(AQI_COLOR[mode][k], mode),
      toolText: card(
        countyName(c.name),
        [
          ["AQI", `${air.aqi[c.i]}, ${AQI_CATS[k].name}`],
          ["PM2.5", `${air.pm[c.i].toFixed(1)} µg/m³`],
          ["People", fmtPeople(c.people)],
        ],
        "Click for its hourly PM2.5",
        AQI_COLOR[mode][k],
      ),
    };
  });
  const s = STATES[view];
  const pad = 0.6;
  const box: [number, number, number, number] = [s.geo[2] - pad, s.geo[3] - pad, s.geo[4] + pad, s.geo[5] + pad];
  // About two pixels a cell at the map's own scale.
  const cellDeg = Math.max(0.012, 1.8 / ((f.scale?.s ?? 1) * proj.kx));
  const fire = fireLayer(f, proj, box, cellDeg, true);
  const wind = windLayer(stateWindPoints(view), pass / PER_HOUR, proj, mode);
  const sel = f.county ? counties.find((c) => `${view}${c.id}` === f.county) : undefined;
  const pins: object[] = [];
  if (sel) {
    const at = sel.samples[0].at;
    const q = toMap(proj, at[0], at[1]);
    pins.push({ id: "selected", shapeid: "pin", x: q.x.toFixed(2), y: q.y.toFixed(2), tooltext: card(countyName(sel.name), [["AQI", `${air.aqi[sel.i]}, ${AQI_CATS[air.cat[sel.i]].name}`]], undefined, AQI_COLOR[mode][air.cat[sel.i]]) });
  }
  const labels = fireLabels(f, box);
  if (sel) labels.push({ text: countyName(sel.name), lat: sel.samples[0].at[0], lon: sel.samples[0].at[1], strong: false, dx: 9, dy: -2 });
  // The hero fire's perimeter and evacuation zones, small, on its own state.
  const extra = f.scale && view === FIRES[0].state ? incidentItems(f, proj, f.scale, false) : [];
  const ann = overlay(f, proj, labels, view, extra);
  return {
    ...base,
    data,
    markers: { shapes: [...fire.shapes, ...wind.shapes], items: [...wind.markers, ...fire.markers, ...pins] },
    ...(ann ? { annotations: ann } : {}),
  };
}

/** The first draw of a state map, before its counties are known: full chart settings, so labels do not land at NaN. */
export function blankStateSource(mode: ChartMode, narrow: boolean) {
  return { chart: { ...mapChart(mode, narrow), showToolTip: "0" }, colorrange: aqiColorRange(mode), data: [] };
}

/* Linked charts ------------------------------------------------------------------------------------------ */

const COLUMN: Pair = { dark: "#ff8a3d", light: "#e8590c" };
const ROW_LABELS = ["Now", "6 h ago", "12 h ago", "24 h ago"];

export function populationSource(rows: number[][], mode: ChartMode) {
  const skin = chartSkin(mode);
  return {
    chart: {
      ...skin,
      stack100Percent: "1",
      showLegend: "0",
      showSum: "0",
      decimals: "0",
      showPercentInToolTip: "0",
      plotSpacePercent: "34",
      showValues: "0",
      chartBottomMargin: "24",
      numberSuffix: "%",
      yAxisMaxValue: "100",
      // The value axis would sit on the trial logo; the bars are shares of 100% and the tooltips carry the numbers.
      showYAxisValues: "0",
      plotToolText: "<b>$label</b>{br}$seriesName{br}$displayValue",
      chartTopMargin: "4",
      animation: "0",
    },
    categories: [{ category: ROW_LABELS.map((label) => ({ label })) }],
    dataset: AQI_CATS.map((c, k) => ({
      seriesName: c.name,
      color: AQI_COLOR[mode][k],
      data: rows.map((r) => {
        const total = r.reduce((a, b) => a + b, 0) || 1;
        return { value: (r[k] / total) * 100, displayValue: `${fmtPeople(r[k])} people, ${Math.round((r[k] / total) * 100)}%` };
      }),
    })),
  };
}

/** PM2.5 over the last 24 hours, with the AQI bands behind it. */
export function pmSource(rows: { h: number; pm: number }[], mode: ChartMode, narrow: boolean) {
  const skin = chartSkin(mode);
  const max = Math.max(...rows.map((r) => r.pm));
  const top = max < 30 ? 40 : max < 50 ? 60 : max < 110 ? 140 : max < 200 ? 240 : 340;
  const bands = AQI_CATS.filter((c) => c.pmLo < top);
  const zones = bands.map((c, k) => ({
    startValue: String(k === 0 ? 0 : c.pmLo),
    endValue: String(Math.min(top, c.pmHi + 0.1)),
    isTrendZone: "1",
    color: AQI_COLOR[mode][k],
    alpha: mode === "dark" ? "16" : "20",
    displayValue: " ",
    showOnTop: "0",
  }));
  // Band names in a neutral ink: a zone writes its name in its own colour, unreadable for yellow on white.
  const names = narrow
    ? []
    : bands.map((c, k) => {
        const lo = k === 0 ? 0 : c.pmLo;
        const hi = Math.min(top, c.pmHi);
        return { startValue: String((lo + hi) / 2), color: MUTED[mode], alpha: "0", thickness: "0", displayValue: c.short, valueOnRight: "1" };
      })
      // Bands thinner than a line of text would overlap their neighbours.
      .filter((_, k) => (Math.min(top, bands[k].pmHi) - (k === 0 ? 0 : bands[k].pmLo)) / top > 0.07);
  const every = narrow ? 6 : 3;
  return {
    chart: {
      ...skin,
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: "3",
      adjustDiv: "1",
      numberSuffix: "",
      decimals: "1",
      lineThickness: "2.4",
      drawAnchors: "0",
      labelDisplay: "none",
      trendValueFontSize: "10",
      trendValueFontColor: MUTED[mode],
      trendValueAlpha: "100",
      chartBottomMargin: "24",
      chartRightMargin: narrow ? "6" : "4",
      plotToolText: "<b>$label</b>{br}PM2.5 $dataValue µg/m³{br}AQI $displayValue",
      animation: "0",
    },
    // The first labels would sit on the trial logo in the bottom-left corner.
    categories: [{ category: rows.map((r, i) => ({ label: clock(r.h), showLabel: i >= 6 && i % every === (rows.length - 1) % every ? "1" : "0" })) }],
    dataset: [
      {
        seriesName: "PM2.5",
        color: INK[mode],
        data: rows.map((r) => ({ value: r.pm.toFixed(1), displayValue: String(aqiText(r.pm)) })),
      },
    ],
    trendlines: [{ line: [...zones, ...names] }],
  };
}

function aqiText(pm: number): string {
  const c = Math.max(0, Math.floor(pm * 10) / 10);
  for (let k = 0; k < AQI_CATS.length; k++) {
    const b = AQI_CATS[k];
    if (c <= b.pmHi) return `${Math.round(((b.hi - b.lo) / (b.pmHi - b.pmLo)) * (c - b.pmLo) + b.lo)}, ${b.name}`;
  }
  return "500, Hazardous";
}

/* The incident map: the California county map drawn large and cropped to the fire ---------------------- */

export const INCIDENT_CENTER: LatLon = [39.38, -122.52];
/** Km across the incident window. */
export const INCIDENT_KM = 96;
const INCIDENT_BOX: [number, number, number, number] = [39.02, -123.25, 39.72, -121.75];

const EDGE_RED: Pair = { dark: "#ff4d3d", light: "#d92d20" };
const BURN: Pair = { dark: "#5c2a22", light: "#f2c6b4" };
const ORDER: Pair = { dark: "#ff5d6c", light: "#e5384c" };
const WARNING: Pair = { dark: "#f5a623", light: "#c77a00" };
const RETARDANT: Pair = { dark: "#ff6b9d", light: "#c2255c" };
const UNIT: Pair = { dark: "#5b8def", light: "#3b63c9" };
const FACILITY: Pair = { dark: "#8a6cff", light: "#5b3fd6" };

/**
 * Image markers are scaled by the map's scale factor. On the incident map that factor is 5 to 16, so each
 * image keeps its on-screen size (a tiny intrinsic size is rasterised blurry) and its shape is scaled back down.
 */
const counter = (s: number) => {
  const pct = String(Math.round((100 / Math.max(0.2, s)) * 100) / 100);
  return { xScale: pct, yScale: pct };
};

const GLYPH: Record<string, string> = {
  crew: `<circle cx="8.5" cy="6.6" r="2.1"/><circle cx="15.5" cy="6.6" r="2.1"/><path d="M5 17c0-3.6 1.6-6 3.5-6s3.5 2.4 3.5 6zM12 17c0-3.6 1.6-6 3.5-6s3.5 2.4 3.5 6z"/>`,
  engine: `<path d="M3 8h10v8H3zM13 10.5h4.6l2.4 3V16H13z"/><circle cx="7" cy="17" r="1.9"/><circle cx="16.5" cy="17" r="1.9"/>`,
  dozer: `<path d="M6 7h7l1.5 4H18v4.5H5V11z"/><path d="M2 9.5h2V17H2z"/><rect x="5" y="15.5" width="13" height="3" rx="1.5"/>`,
  icp: `<path d="M5 3.5v17" stroke-width="2" stroke="white"/><path d="M6 4.5h12.5l-3 4 3 4H6z"/>`,
  staging: `<text x="12" y="16.5" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">S</text>`,
  helibase: `<text x="12" y="16.5" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">H</text>`,
};

function badge(glyph: string, color: string, mode: ChartMode, size: number, round = false): string {
  const edge = mode === "dark" ? "#0c0b14" : "#ffffff";
  const bg = round ? `<circle cx="12" cy="12" r="10.5" fill="${color}" stroke="${edge}" stroke-width="1.5"/>` : `<rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="${color}" stroke="${edge}" stroke-width="1.5"/>`;
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${bg}<g fill="white">${GLYPH[glyph]}</g></svg>`);
}

/**
 * Path annotations share one colour and alpha between fill and stroke (`borderColor` is ignored), and fill
 * only when `color` is set. So a line is a stroke-only item, and an outlined area is two items.
 */
function lineItem(id: string, path: string, color: string, alpha: string, width: number, dashed = false) {
  return { id, type: "path", path, fillColor: color, fillAlpha: alpha, borderThickness: String(width), dashed: dashed ? "1" : "0", dashLen: "5", dashGap: "4" };
}

function fillItem(id: string, path: string, color: string, alpha: string) {
  return { id, type: "path", path, color, alpha, borderThickness: "0" };
}

/** Fire layers drawn as annotations: burned area, the perimeter 12 h ago, line, evacuation zones, retardant and place names. */
function incidentItems(f: MapFrame, proj: Proj, scale: MapScale, detail: boolean): object[] {
  const { m, pass, mode, narrow } = f;
  const per = perimeterAt(m, pass);
  const prev = perimeterAt(m, pass - 12 * PER_HOUR);
  const arcs = completedArcs(m, pass);
  const evac = evacAt(m, pass);
  const thick = detail ? (narrow ? 2.4 : 3.4) : 1.6;
  const items: object[] = [];
  // Evacuation zones, under the fire.
  ZONES.forEach((z, i) => {
    const st = evac[i];
    const c = st === 2 ? ORDER[mode] : st === 1 ? WARNING[mode] : MUTED[mode];
    const show = detail || st > 0;
    const ring = show ? pathOf(proj, scale, zoneRing(z), true) : "M0,0";
    items.push(fillItem(`zone${i}`, st ? ring : "M0,0", c, mode === "dark" ? "18" : "14"), lineItem(`zline${i}`, ring, c, show ? (st ? "95" : "45") : "0", st ? 1.8 : 1, st !== 2));
  });
  items.push(
    fillItem("burn", pathOf(proj, scale, per.ring, true), BURN[mode], mode === "dark" ? "60" : "55"),
    lineItem("prev", detail ? pathOf(proj, scale, prev.ring, true) : "M0,0", MUTED[mode], detail ? "90" : "0", 1.3, true),
  );
  // Retardant lines, fading with age.
  const drops = detail ? retardantAt(m, pass) : [];
  for (let i = 0; i < 14; i++) {
    const d = drops[i];
    items.push(lineItem(`drop${i}`, d ? pathOf(proj, scale, d.line, false) : "M0,0", RETARDANT[mode], d ? String(Math.max(20, Math.round(95 - d.age * 6))) : "0", narrow ? 3 : 5));
  }
  items.push(
    lineItem("open", pathOf(proj, scale, arcs.open, false), EDGE_RED[mode], "100", thick),
    lineItem("done0", pathOf(proj, scale, arcs.done[0], false), INK[mode], "100", thick),
    lineItem("done1", pathOf(proj, scale, arcs.done[1], false), INK[mode], "100", thick),
  );
  // Zone names.
  ZONES.forEach((z, i) => {
    const st = evac[i];
    const q = px(proj, scale, z.at[0] - (z.r * 0.7) / 111, z.at[1]);
    items.push({
      id: `zlabel${i}`,
      type: "text",
      text: detail && !(narrow && !st) ? `${z.name}${st === 2 ? ", order" : st === 1 ? ", warning" : ""}` : " ",
      x: q.x.toFixed(1),
      y: (q.y + 8).toFixed(1),
      fontSize: narrow ? "9" : "11",
      bold: st ? "1" : "0",
      color: st === 2 ? ORDER[mode] : st === 1 ? WARNING[mode] : MUTED[mode],
      bgColor: SURFACE[mode],
      bgAlpha: detail ? "80" : "0",
      padding: "2",
      radius: "3",
    });
  });
  // Dip sites are named on the base map, under their reservoirs.
  FACILITIES.forEach((fc, i) => {
    const q = px(proj, scale, fc.at[0], fc.at[1]);
    items.push({ id: `fac${i}`, type: "text", text: detail && !narrow ? fc.short : " ", x: q.x.toFixed(1), y: (q.y + 19).toFixed(1), fontSize: "11", bold: "1", color: INK[mode], bgColor: SURFACE[mode], bgAlpha: detail ? "80" : "0", padding: "2", radius: "3" });
  });
  return items;
}

/** A division tag: its letter on the line's status colour, then the units working it. */
function divisionTag(letter: string, units: number, color: string, mode: ChartMode, narrow: boolean): { url: string; w: number } {
  const w = narrow ? 22 : 46;
  const h = narrow ? 16 : 19;
  const edge = mode === "dark" ? "#0c0b14" : "#ffffff";
  const bg = mode === "dark" ? "#1b1e27" : "#ffffff";
  const ink = mode === "dark" ? "#e8ebf2" : "#14161d";
  const svg = narrow
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="4" fill="${color}" stroke="${edge}" stroke-width="1.5"/><text x="${w / 2}" y="${h - 4.5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700" fill="white">${letter}</text></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="5" fill="${bg}" stroke="${color}" stroke-width="1.5"/><rect x="0.75" y="0.75" width="18" height="${h - 1.5}" rx="5" fill="${color}"/><rect x="12" y="0.75" width="6.75" height="${h - 1.5}" fill="${color}"/><text x="9.75" y="${h - 5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" fill="white">${letter}</text><text x="${18 + (w - 18) / 2}" y="${h - 5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="${ink}">${units}</text></svg>`;
  return { url: uri(svg), w };
}

/** The incident view: a scale where the perimeter, divisions and units can be read. */
export function incidentSource(f: MapFrame, guess: number) {
  const { m, pass, mode, narrow } = f;
  const scale = f.scale ?? { s: guess, tx: 0, ty: 0 };
  const proj = stateProj("CA")!;
  const h = hourOf(pass);
  const air = airAt(m, h);
  const data = COUNTIES_BY_STATE.CA.map((c) => {
    const k = air.cat[c.i];
    // The base map shows through: counties are clear, and take the pointer for their hourly PM2.5 with a faint tint.
    return {
      id: c.id,
      color: LAND[mode],
      alpha: "0",
      showHoverEffect: "1",
      fillHoverColor: INK[mode],
      showLabel: "0",
      toolText: card(countyName(c.name), [["Air quality", `AQI ${air.aqi[c.i]}, ${AQI_CATS[k].name}`]], "Click for its hourly PM2.5", AQI_COLOR[mode][k]),
    };
  });
  const s = scale.s;
  // Heat detections, merged into cells about a kilometre across.
  const fire = fireLayer(f, proj, INCIDENT_BOX, 0.009, true);
  const sizes = narrow ? [7, 9, 11] : [9, 12, 15];
  const shapes: object[] = [];
  for (const age of ["new", "h1", "h6", "h24"] as Age[]) {
    sizes.forEach((px, i) => shapes.push({ id: `fl${age}${i}`, type: "image", url: flameSvg(age, px, mode), labelPadding: "0", ...counter(s) }));
  }
  const facPx = narrow ? 16 : 22;
  shapes.push(
    { id: "icp", type: "image", url: badge("icp", FACILITY[mode], mode, facPx), ...counter(s) },
    { id: "staging", type: "image", url: badge("staging", FACILITY[mode], mode, facPx, true), ...counter(s) },
    { id: "helibase", type: "image", url: badge("helibase", FACILITY[mode], mode, facPx, true), ...counter(s) },
  );
  // One tag per division, just outside the line: its letter, coloured by line status, and the units on it.
  const tags: object[] = [];
  divisionsAt(m, pass).forEach((d) => {
    const color = d.done >= 0.95 ? STATUS.ok[mode] : d.done > 0.05 ? STATUS.warn[mode] : EDGE_RED[mode];
    const tag = divisionTag(d.id, d.crews + d.engines + d.dozers, color, mode, narrow);
    shapes.push({ id: `tag${d.id}`, type: "image", url: tag.url, ...counter(s) });
    const q = toMap(proj, d.label[0], d.label[1]);
    tags.push({
      id: `div${d.id}`,
      shapeid: `tag${d.id}`,
      x: q.x.toFixed(3),
      y: q.y.toFixed(3),
      tooltext: card(
        `Division ${d.id}`,
        [
          ["Hand crews", String(d.crews)],
          ["Engines", String(d.engines)],
          ["Dozers", String(d.dozers)],
          ["Line completed", `${Math.round(d.done * 100)}%`],
        ],
        d.head ? "At the head of the fire" : d.done >= 0.95 ? "Line holding" : undefined,
        color,
      ),
    });
  });
  const facilities = FACILITIES.map((fc) => {
    const q = toMap(proj, fc.at[0], fc.at[1]);
    return { id: fc.id, shapeid: fc.id, x: q.x.toFixed(3), y: q.y.toFixed(3), tooltext: card(fc.name, [["Location", fc.note]]) };
  });
  const windPts = [
    [39.6, -122.95],
    [39.6, -122.1],
    [39.18, -122.95],
    [39.2, -122.62],
    [39.5, -122.3],
  ].map(([lat, lon], i) => ({ id: `i${i}`, at: [lat, lon] as LatLon }));
  const wind = windLayer(windPts, pass / PER_HOUR, proj, mode);
  const windScaled = (wind.shapes as { id: string; url: string }[]).map((sh) => ({ ...sh, ...counter(s) }));
  const extra = f.scale ? incidentItems(f, proj, f.scale, true) : [];
  return {
    chart: {
      ...mapChart(mode, narrow),
      // Clear background, land and borders: the base map under the chart draws them, with real county lines.
      // The map's own county outlines are generalised and stray up to 2 km from the real lines, so hover only tints.
      bgAlpha: "0",
      canvasBgAlpha: "0",
      entityBorderAlpha: "0",
      entityBorderHoverAlpha: "0",
      entityFillHoverAlpha: "7",
    },
    data,
    markers: { shapes: [...shapes, ...windScaled], items: [...wind.markers, ...fire.markers, ...tags, ...facilities] },
    annotations: overlay(f, proj, [], null, extra),
  };
}

/* Incident panels ------------------------------------------------------------------------------------ */

const STATUS: Record<"ok" | "warn" | "bad", Pair> = {
  ok: { dark: "#3dd68c", light: "#1fae6a" },
  warn: { dark: "#f5a623", light: "#e08e0b" },
  bad: { dark: "#ff5d6c", light: "#e5384c" },
};

/** Containment, as an angular gauge: low containment is the dangerous end. */
export function containmentSource(pct: number, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.4",
      lowerLimit: "0",
      upperLimit: "100",
      numberSuffix: "%",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "76%",
      majorTMNumber: "6",
      minorTMNumber: "3",
      majorTMHeight: "7",
      minorTMHeight: "4",
      majorTMColor: MUTED[mode],
      minorTMColor: MUTED[mode],
      majorTMAlpha: "70",
      minorTMAlpha: "45",
      tickValueDistance: "6",
      pivotRadius: "6",
      pivotFillColor: INK[mode],
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      showValue: "0",
      chartTopMargin: "4",
      // Room under the dial for the trial logo.
      chartBottomMargin: "26",
      plotToolText: "Containment <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "25", code: STATUS.bad[mode], alpha: "85" },
        { minValue: "25", maxValue: "60", code: STATUS.warn[mode], alpha: "85" },
        { minValue: "60", maxValue: "100", code: STATUS.ok[mode], alpha: "85" },
      ],
    },
    dials: { dial: [{ value: String(pct), bgColor: INK[mode], borderAlpha: "0", baseWidth: "7", topWidth: "1", rearExtension: "0" }] },
  };
}

const REQUESTED: Pair = { dark: "#4a4f60", light: "#cfd4de" };

/** Resources requested against assigned: overlapped bars, assigned drawn over requested. */
export function resourcesSource(rows: { name: string; requested: number; assigned: number }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      plotSpacePercent: narrow ? "40" : "46",
      showValues: "1",
      valueFontColor: INK[mode],
      valueFontSize: "11",
      placeValuesInside: "0",
      numDivLines: "3",
      chartBottomMargin: "24",
      chartRightMargin: "24",
      plotToolText: "<b>$label</b>{br}$seriesName: $dataValue",
      animation: "0",
    },
    categories: [{ category: rows.map((r) => ({ label: r.name })) }],
    dataset: [
      { seriesName: "Requested", color: REQUESTED[mode], showValues: "0", data: rows.map((r) => ({ value: String(r.requested), toolText: `<b>${r.name}</b>{br}Requested: ${r.requested}{br}Assigned: ${r.assigned}{br}Still to arrive: ${r.requested - r.assigned}` })) },
      { seriesName: "Assigned", color: UNIT[mode], data: rows.map((r) => ({ value: String(r.assigned), displayValue: `${r.assigned} of ${r.requested}`, toolText: `<b>${r.name}</b>{br}Assigned: ${r.assigned} of ${r.requested}` })) },
    ],
  };
}

/** Fire growth: acres burned as a line over detections per hour. */
export function growthSource(rows: { h: number; count: number; acres: number }[], mode: ChartMode, narrow: boolean) {
  const every = narrow ? 6 : 4;
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      sNumberSuffix: "",
      sFormatNumberScale: "1",
      formatNumberScale: "0",
      plotSpacePercent: "28",
      drawAnchors: "0",
      lineThickness: "2.4",
      showDivLineSecondaryValue: "0",
      labelDisplay: "none",
      chartTopMargin: "10",
      chartBottomMargin: "20",
      animation: "0",
    },
    // The first labels would sit on the trial logo in the bottom-left corner.
    categories: [{ category: rows.map((r, i) => ({ label: clock(r.h), showLabel: i >= 4 && i % every === (rows.length - 1) % every ? "1" : "0" })) }],
    dataset: [
      { seriesName: "Detections per hour", color: COLUMN[mode], data: rows.map((r) => ({ value: String(r.count), toolText: `<b>${clock(r.h)}</b>{br}${r.count} detections` })) },
      { seriesName: "Fire size, acres", parentYAxis: "S", renderAs: "line", color: INK[mode], data: rows.map((r) => ({ value: String(Math.round(r.acres)), toolText: `<b>${clock(r.h)}</b>{br}${fmt(r.acres)} acres` })) },
    ],
  };
}
