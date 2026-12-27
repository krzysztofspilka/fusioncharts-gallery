/**
 * Chart configs for the space station example: the world map with its markers and its one
 * annotation group, the altitude history (FusionTime), the speed gauge and the pass Gantt.
 * Pure builders, no React.
 */

import type { MapScale } from "@/components/dashboards/kit";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  capPolygons,
  CITIES,
  darkPolygons,
  dotsPath,
  EMPTY,
  GROUND_STATIONS,
  linePath,
  polyPath,
  project,
  splitTrack,
  sunAt,
  toPx,
  TWILIGHT,
  type City,
  type LatLon,
  type Point,
} from "./SpaceStation.geo";
import { CRAFTS, footprintRadius, type CraftId, type Fix, type PartKind, type Pass, type Reboost, type SkyState } from "./SpaceStation.orbit";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

/* ---------------------------------------------------------------- palette */

export const CRAFT_COLOR: Record<CraftId, Record<ChartMode, string>> = {
  station: { dark: "#5fdcc0", light: "#f50057" },
  telescope: { dark: "#ff6b9d", light: "#0097a7" },
  eo: { dark: "#5b8def", light: "#2979ff" },
};

export const INK = {
  dark: { land: "#262b3a", border: "#11131a", under: "#4b3f99", ocean: "#0f1118", text: "#eef0f6", dim: "#9aa1b2", glyph: "#ffffff" },
  light: { land: "#cdc4fa", border: "#ffffff", under: "#9d86ff", ocean: "#f1f3ff", text: "#14161d", dim: "#5a6175", glyph: "#14161d" },
};

export const NIGHT = { dark: { color: "#02030a", alpha: [32, 30] }, light: { color: "#311b92", alpha: [11, 11] } };

export const CITY_COLOR = {
  dark: { idle: "#7d8497", up: "#b9a8ff", visible: "#ffd166", ring: "#ffffff" },
  light: { idle: "#7e74b8", up: "#651fff", visible: "#ffab00", ring: "#14161d" },
};

export const GROUND_COLOR = { dark: { idle: "#8f96a8", contact: "#eef0f6" }, light: { idle: "#6a5fa8", contact: "#14161d" } };

export const SUN = "#ffc83d";
const BURN = { dark: "#f5a623", light: "#c77700" };

/* ---------------------------------------------------------------- what the map shows */

interface CityLook {
  id: string;
  state: SkyState;
}

export interface MapView {
  mode: ChartMode;
  narrow: boolean;
  t: number;
  craft: CraftId;
  /** All three crafts now, selected first is not assumed. */
  fixes: Record<CraftId, Fix>;
  /** Last orbit, oldest first, and the next orbit. */
  past: LatLon[];
  next: LatLon[];
  /** The next orbit as planned before the reader's reboost, while it differs. */
  ghost: LatLon[] | null;
  /** Entity id of the country under the selected craft. */
  under: string | null;
  cities: CityLook[];
  city: string;
  contacts: string[];
  /** A burn under way: the station draws its plume. */
  burning: boolean;
}

/** Country colours: the country under the selected craft is the only one with data. */
/** Only the country under the craft holds a value, so only it reacts to the pointer, in its own colour. */
function entityData(v: MapView) {
  return v.under ? [{ id: v.under, value: "1", ...hoverFill(INK[v.mode].under, v.mode) }] : [];
}

export interface MarkerItem {
  id: string;
  shapeid: string;
  x: string;
  y: string;
  radius: string;
  sides?: string;
  fillcolor: string;
  fillalpha: string;
  bordercolor: string;
  borderthickness: string;
  borderalpha: string;
  tooltext: string;
}

export function cityMarker(c: City, state: SkyState, selected: boolean, mode: ChartMode, narrow: boolean): MarkerItem {
  const p = project(c.lat, c.lon);
  const k = CITY_COLOR[mode];
  const fill = state === "visible" ? k.visible : state === "up" ? k.up : k.idle;
  return {
    id: c.id,
    shapeid: "circle",
    x: p.x.toFixed(1),
    y: p.y.toFixed(1),
    radius: narrow ? "4" : "5",
    fillcolor: fill,
    fillalpha: state === "below" ? "70" : "100",
    bordercolor: selected ? k.ring : INK[mode].ocean,
    borderthickness: selected ? "2" : "1",
    borderalpha: "100",
    tooltext: " ",
  };
}

export const markerKey = (m: Pick<MarkerItem, "fillcolor" | "fillalpha" | "bordercolor" | "borderthickness">) => `${m.fillcolor}|${m.fillalpha}|${m.bordercolor}|${m.borderthickness}`;

export function groundMarker(id: string, contact: boolean, mode: ChartMode, narrow: boolean): MarkerItem {
  const g = GROUND_STATIONS.find((s) => s.id === id)!;
  const p = project(g.lat, g.lon);
  const k = GROUND_COLOR[mode];
  return {
    id: g.id,
    shapeid: "triangle",
    x: p.x.toFixed(1),
    y: p.y.toFixed(1),
    radius: narrow ? "5" : "7",
    sides: "3",
    fillcolor: contact ? k.contact : k.idle,
    fillalpha: contact ? "100" : "80",
    bordercolor: INK[mode].ocean,
    borderthickness: "1",
    borderalpha: "100",
    tooltext: " ",
  };
}

/* ---------------------------------------------------------------- the annotation group */

export const GEO_GROUP = "sst-geo";

/** Every annotation item, built from the view in chart pixels. The ids never change, so updates go through `annotations.update`. */
export interface Layer {
  night0: string;
  night1: string;
  footFill: string;
  footLine: string;
  track0: string;
  track1: string;
  track2: string;
  trackNext: string;
  trackGhost: string;
  links: string;
  halosUp: string;
  halosVisible: string;
  selRing: string;
  sun: string;
  other: Record<CraftId, string>;
  satHalo: string;
  satBody: string;
  satPlume: string;
  /** Label placement next to the craft. */
  label: { x: number; y: number; align: "left" | "right"; name: string; stats: string };
  cityLabel: { x: number; y: number; text: string };
}

/** The night side, two bands: after sunset, and dark enough to see a satellite. */
function nightLayer(t: number, sc: MapScale): [string, string] {
  const sun = sunAt(t);
  const [a, b] = TWILIGHT.map((h) => polyPath(darkPolygons(sun, h), sc));
  return [a, b];
}

function sunLayer(t: number, sc: MapScale, narrow: boolean): string {
  const s = sunAt(t);
  const p = toPx(project(s.lat, s.lon), sc);
  return dotsPath([p], narrow ? 4 : 6);
}

const R = (v: number) => Math.round(v * 10) / 10;

/** A small craft drawn in pixels: the station with its truss and solar wings, a telescope tube, or a satellite with one wing. */
function glyph(craft: CraftId, p: Point, size: number): string {
  const k = size / 24;
  const rect = (x0: number, y0: number, x1: number, y1: number) =>
    `M${R(p.x + x0 * k)},${R(p.y + y0 * k)}L${R(p.x + x1 * k)},${R(p.y + y0 * k)}L${R(p.x + x1 * k)},${R(p.y + y1 * k)}L${R(p.x + x0 * k)},${R(p.y + y1 * k)}Z `;
  if (craft === "station")
    return [
      rect(-12, -0.9, 12, 0.9),
      rect(-11.5, -7, -8, -2),
      rect(-11.5, 2, -8, 7),
      rect(-7, -7, -3.5, -2),
      rect(-7, 2, -3.5, 7),
      rect(3.5, -7, 7, -2),
      rect(3.5, 2, 7, 7),
      rect(8, -7, 11.5, -2),
      rect(8, 2, 11.5, 7),
      rect(-1.6, -4.5, 1.6, 4.5),
    ].join("");
  if (craft === "telescope") return [rect(-2.6, -8, 2.6, 7), rect(-3.2, 7, 3.2, 9), rect(-10, -2.5, -4, 2.5), rect(4, -2.5, 10, 2.5)].join("");
  return [rect(-3.5, -3.5, 3.5, 3.5), rect(4.5, -2.5, 15, 2.5), rect(-1, 3.5, 1, 6.5)].join("");
}

/** The engine plume behind the station during a burn, pointing against the direction of travel. */
function plume(p: Point, toward: Point, size: number): string {
  const dx = toward.x - p.x;
  const dy = toward.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const back = { x: p.x - ux * size * 1.6, y: p.y - uy * size * 1.6 };
  const w = size * 0.28;
  const base = { x: p.x - ux * size * 0.5, y: p.y - uy * size * 0.5 };
  return `M${R(base.x - uy * w)},${R(base.y + ux * w)}L${R(back.x)},${R(back.y)}L${R(base.x + uy * w)},${R(base.y - ux * w)}Z `;
}

/** Splits the last orbit into three pieces that fade with age. */
function fadeThirds(points: LatLon[]): [LatLon[], LatLon[], LatLon[]] {
  const n = points.length;
  const a = Math.floor(n / 3);
  const b = Math.floor((2 * n) / 3);
  return [points.slice(0, a + 1), points.slice(a, b + 1), points.slice(b)];
}

export function layer(v: MapView, sc: MapScale): Layer {
  const fix = v.fixes[v.craft];
  const here = toPx(project(fix.lat, fix.lon), sc);
  const narrow = v.narrow;
  const [n0, n1] = nightLayer(v.t, sc);
  const radius = footprintRadius(fix.meanAlt);
  const foot = polyPath(capPolygons(fix.lat, fix.lon, radius), sc);
  const [p0, p1, p2] = fadeThirds(v.past).map((pts) => linePath(splitTrack(pts), sc));
  const cityPx = new Map(CITIES.map((c) => [c.id, toPx(project(c.lat, c.lon), sc)]));
  const up = v.cities.filter((c) => c.state === "up").map((c) => cityPx.get(c.id)!);
  const vis = v.cities.filter((c) => c.state === "visible").map((c) => cityPx.get(c.id)!);
  const links = v.contacts.map((id) => {
    const g = GROUND_STATIONS.find((s) => s.id === id)!;
    const gp = toPx(project(g.lat, g.lon), sc);
    // A link across the map's edge would streak over the whole map: skip it.
    return Math.abs(gp.x - here.x) < 0.5 * sc.s * 2126 ? `M${R(gp.x)},${R(gp.y)}L${R(here.x)},${R(here.y)}` : "";
  });
  const sel = CITIES.find((c) => c.id === v.city);
  const selPx = sel ? cityPx.get(sel.id)! : null;
  const size = narrow ? 16 : 26;
  const other = {} as Record<CraftId, string>;
  for (const c of CRAFTS) other[c.id] = c.id === v.craft ? EMPTY : dotsPath([toPx(project(v.fixes[c.id].lat, v.fixes[c.id].lon), sc)], narrow ? 3 : 4.5);
  const ahead = v.next.length > 1 ? toPx(project(v.next[1].lat, v.next[1].lon), sc) : here;
  const width = sc.s * 2126;
  const right = here.x - sc.tx > width * 0.8;
  const craft = CRAFTS.find((c) => c.id === v.craft)!;
  return {
    night0: n0,
    night1: n1,
    footFill: foot,
    footLine: foot,
    track0: p0,
    track1: p1,
    track2: p2,
    trackNext: linePath(splitTrack(v.next), sc),
    trackGhost: v.ghost ? linePath(splitTrack(v.ghost), sc) : EMPTY,
    links: links.join("") || EMPTY,
    halosUp: dotsPath(up, narrow ? 6 : 9),
    halosVisible: dotsPath(vis, narrow ? 8 : 13),
    selRing: selPx ? dotsPath([selPx], narrow ? 7 : 10) : EMPTY,
    sun: sunLayer(v.t, sc, narrow),
    other,
    satHalo: dotsPath([here], size * 0.72),
    satBody: glyph(v.craft, here, size),
    satPlume: v.burning && v.craft === "station" && Math.hypot(ahead.x - here.x, ahead.y - here.y) < width / 3 ? plume(here, ahead, size) : EMPTY,
    label: {
      x: right ? here.x - size * 0.75 : here.x + size * 0.75,
      y: here.y,
      align: right ? "right" : "left",
      name: craft.name,
      stats: `${Math.round(fix.speed).toLocaleString("en-US")} km/h, ${fix.alt.toFixed(0)} km`,
    },
    cityLabel: selPx && sel ? { x: selPx.x, y: selPx.y + (narrow ? 9 : 13), text: sel.name } : { x: 0, y: 0, text: " " },
  };
}

/** What changes between redraws, by annotation id: sent through `annotations.update` when it differs from what was sent last. */
export function dynamicAttrs(L: Layer, narrow: boolean): Record<string, Record<string, string>> {
  const path = (p: string) => ({ path: p });
  const out: Record<string, Record<string, string>> = {
    night0: path(L.night0),
    night1: path(L.night1),
    "foot-fill": path(L.footFill),
    "foot-line": path(L.footLine),
    "track-0": path(L.track0),
    "track-1": path(L.track1),
    "track-2": path(L.track2),
    "track-ghost": path(L.trackGhost),
    "track-next": path(L.trackNext),
    links: path(L.links),
    "halos-up": path(L.halosUp),
    "halos-visible": path(L.halosVisible),
    "sel-ring": path(L.selRing),
    sun: path(L.sun),
    "sat-plume": path(L.satPlume),
    "sat-halo": path(L.satHalo),
    "sat-body": path(L.satBody),
    "sat-name": { text: narrow ? " " : L.label.name, x: String(R(L.label.x)), y: String(R(L.label.y - 1)), align: L.label.align },
    "sat-stats": { text: narrow ? " " : L.label.stats, x: String(R(L.label.x)), y: String(R(L.label.y + 1)), align: L.label.align },
    "city-label": { text: L.cityLabel.text, x: String(R(L.cityLabel.x)), y: String(R(L.cityLabel.y)) },
  };
  for (const c of CRAFTS) out[`other-${c.id}`] = path(L.other[c.id]);
  return out;
}

/** The annotation group: one group at the chart's origin, every item in chart pixels. */
function geoGroup(v: MapView, sc: MapScale) {
  const L = layer(v, sc);
  const m = v.mode;
  const ink = INK[m];
  const color = CRAFT_COLOR[v.craft][m];
  const night = NIGHT[m];
  const city = CITY_COLOR[m];
  const thin = v.narrow ? "1.2" : "1.6";
  // FusionCharts path annotations stroke with fillColor and fillAlpha, and fill only when `color` is set.
  const line = (id: string, path: string, c: string, alpha: string, thickness: string, extra: Record<string, string> = {}) => ({
    id,
    type: "path",
    path,
    fillColor: c,
    fillAlpha: alpha,
    borderThickness: thickness,
    ...extra,
  });
  const fill = (id: string, path: string, c: string, alpha: string) => ({ id, type: "path", path, color: c, alpha, borderThickness: "0" });
  const items: object[] = [
    fill("night0", L.night0, night.color, String(night.alpha[0])),
    fill("night1", L.night1, night.color, String(night.alpha[1])),
    fill("foot-fill", L.footFill, color, m === "dark" ? "11" : "13"),
    line("foot-line", L.footLine, color, m === "dark" ? "55" : "70", "1"),
    line("track-0", L.track0, color, "28", thin),
    line("track-1", L.track1, color, "55", thin),
    line("track-2", L.track2, color, "95", v.narrow ? "1.6" : "2.2"),
    line("track-ghost", L.trackGhost, BURN[m], "80", "1.2", { dashed: "1", dashLen: "2", dashGap: "4" }),
    line("track-next", L.trackNext, color, "85", thin, { dashed: "1", dashLen: "6", dashGap: "5" }),
    line("links", L.links, color, "90", "1.2", { dashed: "1", dashLen: "3", dashGap: "3" }),
    fill("halos-up", L.halosUp, city.up, m === "dark" ? "22" : "18"),
    fill("halos-visible", L.halosVisible, city.visible, m === "dark" ? "45" : "40"),
    line("sel-ring", L.selRing, city.ring, "90", "1.4"),
    fill("sun", L.sun, SUN, "100"),
    ...CRAFTS.map((c) => fill(`other-${c.id}`, L.other[c.id], CRAFT_COLOR[c.id][m], "100")),
    fill("sat-plume", L.satPlume, BURN[m], "95"),
    fill("sat-halo", L.satHalo, color, m === "dark" ? "30" : "24"),
    fill("sat-body", L.satBody, ink.glyph, "100"),
    labelText("sat-name", L.label.name, L.label.x, L.label.y, L.label.align, "top", v, true),
    labelText("sat-stats", L.label.stats, L.label.x, L.label.y, L.label.align, "bottom", v, false),
    {
      id: "city-label",
      type: "text",
      text: L.cityLabel.text,
      x: R(L.cityLabel.x),
      y: R(L.cityLabel.y),
      align: "center",
      vAlign: "bottom",
      fontSize: v.narrow ? "9" : "11",
      bold: "1",
      color: ink.text,
      font: FONT,
    },
  ];
  return { id: GEO_GROUP, autoScale: "0", showBelow: "0", font: FONT, items };
}

function labelText(id: string, text: string, x: number, y: number, align: string, vAlign: string, v: MapView, bold: boolean) {
  const ink = INK[v.mode];
  return {
    id,
    type: "text",
    text: v.narrow ? " " : text,
    x: R(x),
    y: R(y + (vAlign === "top" ? -1 : 1)),
    align,
    vAlign,
    fontSize: bold ? "12" : "11",
    bold: bold ? "1" : "0",
    color: bold ? ink.text : ink.dim,
    font: FONT,
  };
}

/** The map's dataSource. Without a scale it is the first, bare draw that only finds the map's size. */
export function mapSource(v: MapView, sc: MapScale | null) {
  const ink = INK[v.mode];
  const base = {
    chart: {
      animation: "0",
      baseFont: FONT,
      baseFontSize: "11",
      bgAlpha: "0",
      canvasBgAlpha: "0",
      showBorder: "0",
      showCanvasBorder: "0",
      showShadow: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showLabels: "0",
      showMarkerLabels: "0",
      showLegend: "0",
      showToolTip: "0",
      entityBorderColor: ink.border,
      entityBorderThickness: "0.5",
      entityBorderAlpha: "90",
      nullEntityColor: ink.land,
      nullEntityAlpha: "100",
      ...mapHover(v.mode),
      showMarkerToolTip: "0",
      markerHoverEffect: "0",
    },
    colorRange: { gradient: "0", color: [{ minValue: "0.5", maxValue: "1.5", code: ink.under, displayValue: "Under the craft" }] },
    data: entityData(v),
  };
  if (!sc) return base;
  const states = new Map(v.cities.map((c) => [c.id, c.state]));
  return {
    ...base,
    markers: {
      items: [
        ...CITIES.map((c) => cityMarker(c, states.get(c.id) ?? "below", c.id === v.city, v.mode, v.narrow)),
        ...GROUND_STATIONS.map((g) => groundMarker(g.id, v.contacts.includes(g.id), v.mode, v.narrow)),
      ],
    },
    annotations: { autoScale: "0", showBelow: "0", groups: [geoGroup(v, sc)] },
  };
}

/* ---------------------------------------------------------------- speed gauge */

const GAUGE_MIN = 26_800;
const GAUGE_MAX = 27_800;

export function gaugeSource(speed: number, craft: CraftId, mode: ChartMode) {
  const dark = mode === "dark";
  const tint = (id: CraftId) => CRAFT_COLOR[id][mode];
  const quiet = dark ? "#2a2f45" : "#e4e1f7";
  // Bands where each craft's orbit sits: about 700 km, 510 km and 420 km up.
  const bands: [number, number, CraftId | null][] = [
    [26_800, 26_920, null],
    [26_920, 27_120, "eo"],
    [27_120, 27_300, null],
    [27_300, 27_480, "telescope"],
    [27_480, 27_520, null],
    [27_520, 27_680, "station"],
    [27_680, 27_800, null],
  ];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.4",
      lowerLimit: String(GAUGE_MIN),
      upperLimit: String(GAUGE_MAX),
      showValue: "0",
      showTickValues: "1",
      tickValueDistance: "6",
      majorTMNumber: "6",
      minorTMNumber: "3",
      majorTMHeight: "6",
      minorTMHeight: "3",
      majorTMColor: dark ? "#6a7186" : "#8990a2",
      minorTMColor: dark ? "#6a7186" : "#8990a2",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      formatNumberScale: "1",
      decimals: "1",
      forceTickValueDecimals: "1",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "74%",
      gaugeOuterRadius: "92%",
      pivotRadius: "6",
      pivotFillColor: dark ? "#e8ebf2" : "#14161d",
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "8",
      // Keeps the lowest tick labels clear of the trial watermark.
      chartBottomMargin: "34",
    },
    colorRange: {
      color: bands.map(([lo, hi, id]) => ({ minValue: String(lo), maxValue: String(hi), code: id ? tint(id) : quiet, alpha: id ? (id === craft ? "100" : "40") : "100" })),
    },
    dials: { dial: [{ value: String(Math.round(speed)), bgColor: dark ? "#eef0f6" : "#14161d", borderAlpha: "0", baseWidth: "7", topWidth: "1", radius: "86%", rearExtension: "0" }] },
  };
}

/* ---------------------------------------------------------------- altitude history (FusionTime) */

export const ALT_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Altitude", type: "number" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** One altitude sample every two hours, on the UTC clock, then the live value. */
export const ALT_STEP = 2 * 3_600_000;
export const ALT_DAYS = 30;

/** A UTC time as FusionTime text. FusionTime reads it as local time, so the axis shows UTC clock times. */
export function stamp(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function altitudeSource(table: unknown, craft: CraftId, t: number, marks: Reboost[], mode: ChartMode, narrow: boolean) {
  const dark = mode === "dark";
  const c = {
    surface: dark ? "#14161d" : "#ffffff",
    grid: dark ? "#262a35" : "#e7eaf1",
    text: dark ? "#9098aa" : "#5a6175",
    line: CRAFT_COLOR[craft][mode],
    burn: BURN[mode],
    tipBg: dark ? "#1b1e27" : "#14161d",
  };
  const text = { "font-family": FONT, fill: c.text };
  const markerStyle = (color: string) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color },
    "marker-box:hover": { fill: color, stroke: color },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.6 },
    "marker-line:hover": { stroke: color, opacity: 0.9 },
    text: { "font-family": FONT, fill: dark ? "#14161d" : "#ffffff", "font-weight": 700 },
    "text:hover": { "font-family": FONT, fill: dark ? "#14161d" : "#ffffff", "font-weight": 700 },
  });
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: c.line,
      style: { background: { fill: c.surface }, canvas: { fill: c.surface, stroke: c.grid, "stroke-width": 0 } },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    navigator: { enabled: "0" },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    crossline: { style: { line: { stroke: c.text, opacity: 0.4 } } },
    tooltip: {
      outputTimeFormat: { minute: "%d %b %H:%M UTC", hour: "%d %b %H:%M UTC", day: "%d %b" },
      style: {
        container: { "background-color": c.tipBg, border: `1px solid ${dark ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: dark ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        // FusionTime bins long series; "Last" keeps a fresh reboost's full step instead of averaging it away.
        plot: [{ value: "Altitude", type: "line", aggregation: "Last", style: { line: { "stroke-width": 2 } } }],
        title: narrow ? "" : "Mean altitude, km",
        format: { suffix: " km", round: 1 },
        style: { title: text, "tick-text": text, "grid-line": { stroke: c.grid } },
      },
    ],
    xAxis: {
      plot: "Time",
      outputTimeFormat: { hour: "%H:%M", day: "%d %b", month: "%b" },
      timemarker: [{ start: stamp(t), label: "Now", timeFormat: "%Y-%m-%d %H:%M", style: { marker: { fill: c.text, stroke: c.text, opacity: 0.2 }, text } }],
      style: { "tick-text": text },
    },
    dataMarker: marks.map((r) => ({
      value: "Altitude",
      // On the first sample after the burn, which is the live point when the burn is recent.
      time: stamp(Math.min(t, r.at - (r.at % ALT_STEP) + ALT_STEP)),
      timeFormat: "%Y-%m-%d %H:%M",
      identifier: "R",
      tooltext: `${r.scenario ? "Simulated reboost" : "Reboost"} +${r.gain.toFixed(1)} km`,
      style: markerStyle(r.scenario ? c.burn : c.line),
    })),
  };
}

/* ---------------------------------------------------------------- pass Gantt */

const MIN = 60_000;
/** The Gantt's own clock: every pass is drawn centred on its highest point, on a made-up day. */
const ANCHOR = Date.UTC(2026, 11, 17, 12, 0, 0);
const SPAN = 5 * MIN;

function ganttDate(offset: number): string {
  const d = new Date(ANCHOR + offset);
  return `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

export const PART_WORD: Record<PartKind, string> = { visible: "Visible", day: "Daylight", shadow: "In Earth's shadow" };

export const PART_COLOR: Record<PartKind, Record<ChartMode, string>> = {
  visible: { dark: "#ffd166", light: "#e0a100" },
  day: { dark: "#6f7896", light: "#b7bdcc" },
  shadow: { dark: "#3a3f55", light: "#6b7285" },
};

function fmtDuration(ms: number): string {
  const s = Math.round(Math.abs(ms) / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
}

export function fmtShift(ms: number): string {
  if (Math.abs(ms) < 500) return "None";
  return `${ms > 0 ? "+" : "−"}${fmtDuration(ms)}`;
}

/** Local day and time of a moment, for example "Thu 18:42". */
export function localWhen(t: number, zone: string, seconds = false): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}), hour12: false, timeZone: zone })
    .format(new Date(t))
    .replace(",", "");
}

export const GANTT_ROW = 30;

export function passSource(list: Pass[], shifts: (number | null)[] | null, city: City, mode: ChartMode, narrow: boolean) {
  const skin = chartSkin(mode);
  const dark = mode === "dark";
  const ink = dark ? "#e8ebf2" : "#14161d";
  const dim = dark ? "#9098aa" : "#5a6175";
  const head = dark ? "#1b1e27" : "#f3f4f8";
  const surface = dark ? "#14161d" : "#ffffff";
  const rule = dark ? "#262a35" : "#e7eaf1";
  const cats = [-5, -3, -1, 1, 3].map((m) => ({
    start: ganttDate(m * MIN),
    end: ganttDate((m + 2) * MIN),
    label: m === -1 ? (narrow ? "0" : "Highest") : `${m + 1 > 0 ? "+" : "−"}${Math.abs(m + 1)}${narrow ? "" : " min"}`,
  }));
  const tasks = list.flatMap((p, i) =>
    p.parts.map((part, j) => ({
      processId: `p${i}`,
      id: `t${i}-${j}`,
      start: ganttDate(Math.max(-SPAN, part.from - p.peak)),
      end: ganttDate(Math.min(SPAN, part.to - p.peak)),
      color: PART_COLOR[part.kind][mode],
      alpha: "100",
      height: "52%",
      topPadding: "24%",
      showBorder: "0",
      label: "",
      toolText: `<b>${localWhen(p.rise, city.zone)} ${city.name} time</b>{br}${PART_WORD[part.kind]} for ${fmtDuration(part.to - part.from)}{br}Highest ${Math.round(p.maxEl)}° above the horizon`,
    })),
  );
  const columns = [
    {
      headerText: "Highest",
      align: "right",
      text: list.map((p) => ({ label: `${Math.round(p.maxEl)}°`, bgColor: surface, fontColor: ink })),
    },
    ...(narrow
      ? []
      : [
          {
            headerText: "Seen for",
            align: "left",
            text: list.map((p) => ({
              label: p.visibleMs > 0 ? fmtDuration(p.visibleMs) : p.parts.some((q) => q.kind === "shadow") ? "In shadow" : "Daylight",
              bgColor: surface,
              fontColor: p.visibleMs > 0 ? ink : dim,
            })),
          },
        ]),
    ...(shifts
      ? [
          {
            headerText: "Change",
            align: "right",
            text: shifts.map((s) => ({ label: s === null ? "New" : fmtShift(s), bgColor: surface, fontColor: s !== null && Math.abs(s) >= 500 ? BURN[mode] : dim })),
          },
        ]
      : []),
  ];
  return {
    chart: {
      ...skin,
      animation: "0",
      showLegend: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn:ss",
      ganttWidthPercent: narrow ? "52" : shifts ? "50" : "58",
      canvasBorderAlpha: "0",
      showTaskLabels: "0",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      showSlackAsFill: "0",
      taskBarRoundRadius: "3",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: dim,
      fontColor: ink,
      categoryBgColor: head,
      ganttLineColor: rule,
      ganttLineAlpha: "100",
      gridBorderColor: rule,
      gridBorderAlpha: "100",
      gridResizeBarColor: rule,
      gridResizeBarThickness: "1",
      gridResizeBarAlpha: "100",
      showHoverEffect: "1",
      chartTopMargin: "0",
      // Room under the last row for the trial watermark.
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showToolTip: "1",
    },
    categories: [{ bgColor: head, fontColor: dim, fontSize: "10", align: "center", category: cats.map((c) => ({ ...c, bgColor: head, fontColor: dim })) }],
    processes: {
      headerText: `${city.name} time`,
      headerBgColor: head,
      headerFontColor: ink,
      headerFontSize: "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: surface,
      fontColor: ink,
      fontSize: narrow ? "10" : "11",
      align: "left",
      isBold: "0",
      process: list.map((p, i) => ({ id: `p${i}`, label: localWhen(p.rise, city.zone) })),
    },
    datatable: {
      headerBgColor: head,
      headerFontColor: ink,
      headerFontSize: "11",
      fontColor: ink,
      fontSize: narrow ? "10" : "11",
      bgColor: surface,
      datacolumn: columns,
    },
    tasks: { task: tasks },
  };
}
