/**
 * Pure builders for the power map and its linked charts: colour scales, the dominant-source
 * icons and flow arrows (SVG data URIs used as FusionMaps image markers), and every dataSource.
 */

import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTRIES, COUNTRY_BY_ID, COUNTRY_INDEX, LINES, MARKER_XY, OUTSIDE, PASSENGERS } from "./EuropePower.geo";
import { clockLabel, fmtGw, fmtMw, SOURCE_LABEL, SOURCES, type CountryFrame, type Frame, type Source } from "./EuropePower.sim";

export type Layer = "carbon" | "renewables" | "price";

export const LAYER_LABEL: Record<Layer, string> = { carbon: "Carbon", renewables: "Renewables", price: "Price" };

/* Colour scales. */

type Stop = [value: number, color: string];

/** Carbon intensity, gCO₂/kWh: green for clean power, through yellow and amber, to brown for coal. */
const CARBON: Stop[] = [
  [0, "#1f9e6e"],
  [100, "#62b34f"],
  [200, "#bfbf3b"],
  [300, "#dba232"],
  [450, "#c06a2c"],
  [650, "#8c4a2a"],
  [900, "#5c3424"],
];

/** Renewable share, %: the same colours the other way round, so green always means clean. */
const RENEWABLES: Stop[] = [
  [0, "#5c3424"],
  [15, "#8c4a2a"],
  [30, "#c06a2c"],
  [45, "#dba232"],
  [60, "#bfbf3b"],
  [80, "#62b34f"],
  [100, "#1f9e6e"],
];

/** Day-ahead price, €/MWh: cool blues when power is cheap, magenta and pink when it is dear. */
const PRICE: Stop[] = [
  [0, "#58b7e8"],
  [40, "#4f8ff0"],
  [70, "#6b74f2"],
  [90, "#9a62e6"],
  [110, "#c757c9"],
  [140, "#ec5590"],
  [200, "#ff5060"],
];

export const SCALES: Record<Layer, { stops: Stop[]; unit: string; label: string; min: number; max: number }> = {
  carbon: { stops: CARBON, unit: "gCO₂/kWh", label: "Carbon intensity", min: 0, max: 900 },
  renewables: { stops: RENEWABLES, unit: "%", label: "Renewable share", min: 0, max: 100 },
  price: { stops: PRICE, unit: "€/MWh", label: "Day-ahead price", min: 0, max: 200 },
};

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
}

function colorAt(stops: Stop[], v: number): string {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [v0, c0] = stops[i - 1];
      const [v1, c1] = stops[i];
      const t = (v - v0) / (v1 - v0);
      const a = hexToRgb(c0);
      const b = hexToRgb(c1);
      return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
    }
  }
  return stops[stops.length - 1][1];
}

function layerValue(c: { ci: number; ren: number; price: number }, layer: Layer): number {
  return layer === "carbon" ? c.ci : layer === "renewables" ? c.ren : c.price;
}

/** The value FusionMaps colours by, kept inside the colour range: values outside it would get no colour at all. */
function rangeValue(v: number, layer: Layer): string {
  const s = SCALES[layer];
  return Math.max(s.min, Math.min(s.max, v)).toFixed(1);
}

function fmtLayer(v: number, layer: Layer): string {
  return layer === "carbon" ? `${Math.round(v)} g` : layer === "renewables" ? `${Math.round(v)}%` : `${Math.round(v)} €`;
}

/** A word for how clean a country's power is, shown with an icon and never by colour alone. */
export function carbonClass(ci: number): { word: string; level: "normal" | "watch" | "critical" } {
  if (ci < 150) return { word: "Low carbon", level: "normal" };
  if (ci < 400) return { word: "Moderate", level: "watch" };
  return { word: "Carbon heavy", level: "critical" };
}

/* Theme colours used inside charts. */

export interface Palette {
  ink: string;
  muted: string;
  surface: string;
  line: string;
  grey: string;
  exportC: string;
  importC: string;
  neutral: string;
  faded: string;
  front: string;
  sun: string;
  /** Flows that have just changed direction. */
  turned: string;
  source: Record<Source, string>;
}

export function palette(mode: ChartMode): Palette {
  const dark = mode === "dark";
  return {
    ink: dark ? "#e8ebf2" : "#14161d",
    muted: dark ? "#9098aa" : "#5a6175",
    surface: dark ? "#14161d" : "#ffffff",
    line: dark ? "#262a36" : "#e6e9f0",
    grey: dark ? "#2a2e3a" : "#dde1e9",
    exportC: dark ? "#5fdcc0" : "#0b8a74",
    importC: dark ? "#f5a623" : "#b86e00",
    neutral: dark ? "#e8ebf2" : "#20232c",
    faded: dark ? "#4a5060" : "#c2c8d4",
    front: dark ? "#7fb0ff" : "#2f5fd0",
    turned: dark ? "#ff6b9d" : "#c2185b",
    sun: dark ? "#f5c542" : "#b07800",
    source: dark
      ? { nuclear: "#b9a8ff", hydro: "#5b8def", wind: "#5fdcc0", solar: "#f5c542", other: "#3dd68c", gas: "#ff8f5c", coal: "#b59682" }
      : { nuclear: "#6d4bff", hydro: "#2f6fe0", wind: "#0f9e86", solar: "#d99a00", other: "#1a8a55", gas: "#e0602e", coal: "#7a5a48" },
  };
}

/* Icons and arrows, drawn as SVG data URIs for FusionMaps image markers. */

const GLYPH: Record<Source, (c: string) => string> = {
  wind: (c) =>
    `<g fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"><path d="M12 12.2V19.5"/><path d="M12 10.6V4.2"/><path d="M12 10.6l5.4 3.1"/><path d="M12 10.6l-5.4 3.1"/></g><circle cx="12" cy="10.6" r="1.5" fill="${c}"/>`,
  solar: (c) =>
    `<circle cx="12" cy="12" r="3.4" fill="${c}"/><g stroke="${c}" stroke-width="1.7" stroke-linecap="round"><path d="M12 4.6v1.8M12 17.6v1.8M4.6 12h1.8M17.6 12h1.8M6.8 6.8l1.3 1.3M15.9 15.9l1.3 1.3M6.8 17.2l1.3-1.3M15.9 8.1l1.3-1.3"/></g>`,
  nuclear: (c) =>
    `<g fill="none" stroke="${c}" stroke-width="1.4"><ellipse cx="12" cy="12" rx="7.4" ry="2.8"/><ellipse cx="12" cy="12" rx="7.4" ry="2.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="7.4" ry="2.8" transform="rotate(120 12 12)"/></g><circle cx="12" cy="12" r="1.7" fill="${c}"/>`,
  hydro: (c) => `<path d="M12 4.4c0 0-5.2 6-5.2 9.4a5.2 5.2 0 0 0 10.4 0C17.2 10.4 12 4.4 12 4.4Z" fill="${c}"/>`,
  gas: (c) =>
    `<path d="M12.4 4.2c.5 2.8-3.9 4.6-3.9 9 0 2.6 1.6 4.6 3.6 4.6s3.6-1.8 3.6-4.3c0-1.6-.8-2.7-1.6-3.5-.2 1.3-.8 2-1.7 2.3.5-2.7-.3-5.9 0-8.1Z" fill="${c}"/>`,
  coal: (c) => `<path d="M5 18.6V11.2l3.6 2.3v-2.3l3.6 2.3V8.4h2.6V5.6h2.2v13Z" fill="${c}"/><circle cx="16" cy="3.6" r="1.1" fill="${c}" opacity=".7"/>`,
  other: (c) => `<path d="M6.4 17.6c-.4-6.3 3.6-10.6 11.4-11.4-.5 7.6-4.3 11.6-10.6 11.6Z" fill="${c}"/>`,
};

const dataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** A round badge with the source's glyph, `px` wide on screen once FusionMaps scales it by `s`. */
function iconUri(source: Source, px: number, s: number, p: Palette, ring: string | null): string {
  const size = (px / s).toFixed(2);
  const stroke = ring ?? p.source[source];
  return dataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.9" fill="${p.surface}" stroke="${stroke}" stroke-width="${ring ? 2.2 : 1.4}"/>${GLYPH[source](p.source[source])}</svg>`,
  );
}

/** An arrowhead pointing `deg` degrees clockwise from east. */
function arrowUri(deg: number, px: number, s: number, fill: string, edge: string): string {
  const size = (px / s).toFixed(2);
  return dataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-6 -6 12 12"><path transform="rotate(${deg})" d="M5.2 0L-3.6-4.4L-1.7 0L-3.6 4.4Z" fill="${fill}" stroke="${edge}" stroke-width="0.9" stroke-linejoin="round"/></svg>`,
  );
}

const ARROWS = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];

/** The arrow character closest to a screen direction (y down). */
function arrowChar(deg: number): string {
  return ARROWS[(((Math.round(deg / 45) % 8) + 8) % 8)];
}

/* Flows. */

interface Flow {
  line: number;
  from: string;
  to: string;
  gw: number;
}

function flowsOf(frame: Frame, min = 0.15): Flow[] {
  const out: Flow[] = [];
  frame.flows.forEach((f, l) => {
    if (Math.abs(f) < min) return;
    const line = LINES[l];
    out.push({ line: l, from: f > 0 ? line.a : line.b, to: f > 0 ? line.b : line.a, gw: Math.abs(f) });
  });
  return out;
}

export const countryOf = (code: string) => COUNTRIES[COUNTRY_INDEX.get(code)!];
const frameOf = (frame: Frame, code: string) => frame.countries[COUNTRY_INDEX.get(code)!];

/* The map. */

export interface MapInput {
  frame: Frame;
  layer: Layer;
  mode: ChartMode;
  selected: string | null;
  /** Hours ahead when showing the forecast, otherwise null. */
  lead: number | null;
  /** Map pixels per base unit, so icons and arrows keep their on-screen size. */
  s: number;
  narrow: boolean;
  /** Where the forecast note goes, in chart pixels. */
  corner: { x: number; y: number };
  /** Lines whose flow changed direction in the last three hours. */
  reversed: Set<number>;
}

const tipRow = (label: string, value: string) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${label}</span><b>${value}</b></div>`;

function countryTip(name: string, c: CountryFrame, lead: number | null): string {
  const net = c.net >= 0 ? tipRow("Net exports", fmtGw(c.net)) : tipRow("Net imports", fmtGw(-c.net));
  const head = lead ? `<div style="opacity:.72;margin-bottom:2px">Forecast, ${lead} h ahead</div>` : "";
  return `<div style="min-width:200px">${head}<div style="font-weight:600;margin-bottom:4px">${name}</div>${tipRow("Carbon intensity", `${Math.round(c.ci)} g/kWh`)}${tipRow("Renewables", `${Math.round(c.ren)}%`)}${tipRow("Day-ahead price", `${Math.round(c.price)} €/MWh`)}${tipRow("Largest source", `${SOURCE_LABEL[c.top]} ${fmtGw(c.gen[c.top])}`)}${net}<div style="opacity:.6;margin-top:4px">Click for its mix and trade</div></div>`;
}

export function mapSource(input: MapInput): object {
  const { frame, layer, mode, selected, lead, s, narrow, corner, reversed } = input;
  const p = palette(mode);
  const skin = chartSkin(mode);
  const scale = SCALES[layer];
  const forecast = lead !== null;
  const ramp = { gradient: "1", minvalue: String(scale.min), code: scale.stops[0][1], color: scale.stops.slice(1).map(([v, c]) => ({ maxvalue: String(v), code: c })) };
  // Each country lights up in its own colour on hover, so the layer's value stays readable under the pointer.
  const own = (value: string) => hoverFill(rangeColor(value, ramp), mode);

  const data: object[] = [];
  COUNTRIES.forEach((c, i) => {
    const cf = frame.countries[i];
    const isSel = c.code === selected;
    const value = rangeValue(layerValue(cf, layer), layer);
    data.push({
      id: c.id,
      value,
      tooltext: countryTip(c.name, cf, lead),
      ...own(value),
      ...(isSel ? { borderColor: p.ink, borderThickness: "2", borderAlpha: "100" } : {}),
    });
  });
  for (const ps of PASSENGERS) {
    const v = frame.passengers[ps.id];
    const value = rangeValue(layerValue(v, layer), layer);
    data.push({
      id: ps.id,
      value,
      ...own(value),
      tooltext: `<b>${ps.name}</b><br>${scale.label} ${fmtLayer(layerValue(v, layer), layer)}<br><span style="opacity:.72">Mostly supplied by its neighbours</span>`,
    });
  }
  for (const o of OUTSIDE) data.push({ id: o.id, tooltext: `<b>${o.name}</b><br><span style="opacity:.72">Outside this model</span>`, showHoverEffect: "0" });

  // Country markers: an icon for the largest source in each country.
  const shapes = new Map<string, object>();
  const items: object[] = [];
  const iconBase = narrow ? [11, 13, 16] : [15, 18, 22];
  COUNTRIES.forEach((c, i) => {
    const cf = frame.countries[i];
    const px = iconBase[c.size];
    const isSel = c.code === selected;
    const id = `i-${cf.top}-${px}${isSel ? "-sel" : ""}`;
    if (!shapes.has(id)) shapes.set(id, { id, type: "image", url: iconUri(cf.top, px * (isSel ? 1.15 : 1), s, p, isSel ? p.ink : null) });
    items.push({
      id: c.code.toLowerCase(),
      shapeId: id,
      x: MARKER_XY[i].x.toFixed(2),
      y: MARKER_XY[i].y.toFixed(2),
      tooltext: `<div style="min-width:170px"><b>${c.name}</b><br>Largest source <b>${SOURCE_LABEL[cf.top]}</b>, ${fmtGw(cf.gen[cf.top])}<br><span style="opacity:.72">${Math.round((100 * cf.gen[cf.top]) / Math.max(0.01, cf.total))}% of what it generates</span></div>`,
    });
  });

  // Flow connectors, each with an arrowhead marker 70% of the way to the importer.
  const flows = flowsOf(frame);
  // Labels go to flows that just reversed, then to the biggest ones, up to a cap so the busy middle of Europe stays readable.
  const ranked = [...flows]
    .filter((f) => (selected ? (f.from === selected || f.to === selected) && f.gw >= 0.3 : f.gw >= 1.2 || (reversed.has(f.line) && f.gw >= 0.8)))
    .sort((a, b) => Number(reversed.has(b.line)) - Number(reversed.has(a.line)) || b.gw - a.gw);
  const labelled = new Set(ranked.slice(0, narrow ? 3 : 6).map((f) => f.line));
  const connectors: object[] = [];
  for (const f of flows) {
    const a = MARKER_XY[COUNTRY_INDEX.get(f.from)!];
    const b = MARKER_XY[COUNTRY_INDEX.get(f.to)!];
    const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    const turned = reversed.has(f.line);
    const role = !selected ? (turned ? "turned" : "neutral") : f.from === selected ? "export" : f.to === selected ? "import" : turned ? "turned" : "faded";
    const color = role === "export" ? p.exportC : role === "import" ? p.importC : role === "turned" ? p.turned : role === "faded" ? p.faded : p.neutral;
    const alpha = role === "neutral" ? (mode === "dark" ? "62" : "55") : role === "faded" ? "40" : "95";
    const labelEdge = turned ? p.turned : role === "neutral" ? p.line : color;
    const thick = (narrow ? 0.6 : 1) * (1.2 + f.gw * 1.5);
    const fromC = frameOf(frame, f.from);
    const fromName = countryOf(f.from).name;
    const toName = countryOf(f.to).name;
    const tip = `<div style="min-width:190px">${forecast ? `<div style="opacity:.72;margin-bottom:2px">Forecast, ${lead} h ahead</div>` : ""}<div style="font-weight:600;margin-bottom:4px">${fromName} to ${toName}</div>${tipRow("Flow", fmtMw(f.gw))}${tipRow("Line capacity", fmtMw(f.from === LINES[f.line].a ? LINES[f.line].ab : LINES[f.line].ba))}${tipRow(`${fromName} carbon`, `${Math.round(fromC.ci)} g/kWh`)}${tipRow(`${fromName} price`, `${Math.round(fromC.price)} €/MWh`)}</div>`;
    connectors.push({
      from: f.from.toLowerCase(),
      to: f.to.toLowerCase(),
      thickness: thick.toFixed(1),
      color,
      alpha,
      hoverColor: color,
      hoverAlpha: "100",
      hoverThickness: (thick + 2).toFixed(1),
      dashed: forecast ? "1" : "0",
      dashLen: "5",
      dashGap: "4",
      tooltext: tip,
      ...(labelled.has(f.line) ? { label: `${arrowChar(deg)} ${fmtMw(f.gw)}`, labelBorderColor: labelEdge } : {}),
    });
    const bucket = Math.round(deg / 10) * 10;
    const px = Math.round((narrow ? 7 : 9) + Math.min(6, f.gw * 1.6));
    const shapeId = `a-${role}-${bucket}-${px}`;
    if (!shapes.has(shapeId)) shapes.set(shapeId, { id: shapeId, type: "image", url: arrowUri(bucket, px, s, role === "neutral" ? p.ink : color, p.surface) });
    items.push({ id: `f${f.line}`, shapeId, x: (a.x + (b.x - a.x) * 0.7).toFixed(2), y: (a.y + (b.y - a.y) * 0.7).toFixed(2), tooltext: tip });
  }

  const annotations = forecast
    ? {
        groups: [
          {
            id: "forecast",
            // Pixels, drawn above the countries (map annotations default to below them).
            autoScale: "0",
            showBelow: "0",
            items: [
              { id: "fc-box", type: "rectangle", x: String(corner.x), y: String(corner.y + 12), toX: String(corner.x + (narrow ? 120 : 160)), toY: String(corner.y + (narrow ? 38 : 44)), radius: "6", fillColor: p.surface, fillAlpha: "92", borderColor: p.exportC, borderThickness: "1", showBorder: "1" },
              { id: "fc-text", type: "text", text: `Forecast, +${lead} h`, x: String(corner.x + 10), y: String(corner.y + (narrow ? 25 : 28)), align: "left", fontSize: narrow ? "11" : "13", bold: "1", color: p.ink },
            ],
          },
        ],
      }
    : { groups: [] };

  return {
    chart: {
      baseFont: skin.baseFont,
      baseFontSize: "12",
      animation: "0",
      showLabels: "0",
      showBorder: "0",
      bgAlpha: "0",
      canvasBgAlpha: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showLegend: "0",
      showCanvasBorder: "0",
      nullEntityColor: p.grey,
      nullEntityAlpha: "100",
      entityBorderColor: p.surface,
      entityBorderThickness: narrow ? "0.6" : "0.9",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      showMarkerLabels: "0",
      showConnectorLabels: "1",
      connectorFontSize: narrow ? "9" : "11",
      connectorLabelColor: p.ink,
      connectorLabelBgColor: p.surface,
      showMarkerTooltip: "1",
      toolTipBgColor: skin.toolTipBgColor,
      toolTipColor: skin.toolTipColor,
      toolTipBorderColor: skin.toolTipBorderColor,
      toolTipBorderRadius: "8",
      toolTipPadding: "10",
      showToolTipShadow: "0",
    },
    colorRange: {
      gradient: "1",
      minValue: String(scale.min),
      code: scale.stops[0][1],
      color: scale.stops.slice(1).map(([v, c]) => ({ maxValue: String(v), code: c })),
    },
    data,
    markers: { shapes: [...shapes.values()], items, connectors },
    annotations,
  };
}

/** Country code for a map entity id, a marker id or an arrow id. */
export function codeFromEntity(id: string): string | null {
  return COUNTRY_BY_ID.get(id)?.code ?? null;
}

export function codeFromMarker(id: string, frame: Frame): string | null {
  const lower = id.toLowerCase();
  if (lower.startsWith("f")) {
    const l = Number(lower.slice(1));
    const f = frame.flows[l];
    if (!Number.isFinite(f)) return null;
    return f > 0 ? LINES[l].a : LINES[l].b;
  }
  const code = lower.toUpperCase();
  return COUNTRY_INDEX.has(code) ? code : null;
}

/* Linked charts. */

function base(mode: ChartMode, extra: Record<string, string> = {}): Record<string, string> {
  return { ...chartSkin(mode), showLegend: "0", animation: "0", ...extra };
}

/** Europe-wide generation mix as stacked areas over a run of frames. */
export function mixSource(frames: Frame[], mode: ChartMode, forecast: boolean, marker: number | null, narrow: boolean): object {
  const p = palette(mode);
  const step = frames.length > 30 ? (narrow ? 12 : 6) : narrow ? 6 : 3;
  const category: object[] = [];
  frames.forEach((f, i) => {
    if (marker !== null && i === marker) category.push({ vline: "true", lineposition: "0", color: p.ink, alpha: "60", thickness: "1.5", dashed: "1" });
    category.push({ label: clockLabel(f.h), showLabel: i % step === 0 ? "1" : "0" });
  });
  return {
    chart: base(mode, {
      showLegend: "1",
      legendPosition: "bottom",
      numberSuffix: " GW",
      yAxisMaxValue: "450",
      plotFillAlpha: forecast ? "55" : "88",
      showPlotBorder: forecast ? "1" : "0",
      plotBorderDashed: "1",
      plotBorderThickness: "1",
      plotBorderAlpha: "90",
      drawCrossLine: "1",
      plotToolText: "<b>$seriesName</b> $label<br>$dataValue",
      showAnchors: "0",
      labelDisplay: "none",
    }),
    categories: [{ category }],
    dataset: SOURCES.map((s) => ({
      seriesname: SOURCE_LABEL[s],
      color: p.source[s],
      plotBorderColor: p.source[s],
      data: frames.map((f) => ({ value: f.europe.gen[s].toFixed(1) })),
    })),
  };
}

/** Carbon intensity against price for every country, bubble size by demand. */
export function bubbleSource(frame: Frame, mode: ChartMode, selected: string | null, narrow: boolean): object {
  const p = palette(mode);
  const prices = frame.countries.map((c) => c.price);
  const lo = Math.floor((Math.min(...prices) - 5) / 20) * 20;
  const hi = Math.ceil((Math.max(...prices) + 5) / 20) * 20;
  const ticks: object[] = [];
  for (let v = lo; v <= hi; v += 20) ticks.push({ label: String(v), x: String(v) });
  return {
    chart: base(mode, {
      xAxisName: "Day-ahead price, €/MWh",
      yAxisName: "Carbon intensity, g/kWh",
      xAxisMinValue: String(lo),
      xAxisMaxValue: String(hi),
      yAxisMinValue: "0",
      yAxisMaxValue: "1000",
      formatNumberScale: "0",
      numDivLines: "4",
      showValues: "1",
      valueFontColor: p.ink,
      valueFontSize: narrow ? "9" : "10",
      bubbleScale: narrow ? "0.7" : "0.9",
      plotFillAlpha: "80",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      use3DLighting: "0",
      showRegressionLine: "0",
      drawCrossLine: "0",
      plotToolText: "<b>$name</b><br>$xvalue €/MWh, $yvalue g/kWh<br>Demand $zvalue GW",
      chartRightMargin: "12",
      chartLeftMargin: "4",
    }),
    categories: [{ category: ticks }],
    dataset: [
      {
        seriesname: "Countries",
        data: COUNTRIES.map((c, i) => {
          const cf = frame.countries[i];
          const isSel = c.code === selected;
          return {
            x: cf.price.toFixed(1),
            y: cf.ci.toFixed(0),
            z: Math.max(0.3, cf.demand).toFixed(1),
            name: c.name,
            color: colorAt(CARBON, cf.ci),
            borderColor: isSel ? p.ink : p.surface,
            borderThickness: isSel ? "2.5" : "1",
            displayValue: c.size > 0 || isSel ? c.code : " ",
          };
        }),
      },
    ],
  };
}

/** A generation mix this hour, for a country or for Europe. */
export function doughnutSource(gen: Record<Source, number>, mode: ChartMode, narrow: boolean): object {
  const p = palette(mode);
  const total = SOURCES.reduce((sum, s) => sum + gen[s], 0);
  return {
    chart: base(mode, {
      showLegend: "0",
      showLabels: "0",
      showValues: "0",
      doughnutRadius: narrow ? "46" : "58",
      pieRadius: narrow ? "70" : "86",
      enableSmartLabels: "0",
      startingAngle: "90",
      enableSlicing: "0",
      showPercentInTooltip: "0",
      plotToolText: "<b>$label</b><br>$value GW, $percentValue",
      defaultCenterLabel: fmtGw(total),
      centerLabelFontSize: narrow ? "14" : "16",
      centerLabelColor: p.ink,
      centerLabelBold: "1",
      showPlotBorder: "1",
      plotBorderColor: p.surface,
      plotBorderThickness: "2",
      chartTopMargin: "0",
      chartBottomMargin: "0",
    }),
    data: SOURCES.map((s) => ({ label: SOURCE_LABEL[s], value: gen[s].toFixed(2), color: p.source[s] })),
  };
}

/** Exports to and imports from each neighbour in MW, or for Europe the biggest net exporters and importers. */
function tradeRows(frame: Frame, code: string | null): { name: string; mw: number }[] {
  if (!code) {
    const rows = COUNTRIES.map((c, i) => ({ name: c.name, mw: frame.countries[i].net * 1000 }));
    return rows
      .sort((a, b) => Math.abs(b.mw) - Math.abs(a.mw))
      .slice(0, 10)
      .sort((a, b) => b.mw - a.mw);
  }
  const rows: { name: string; mw: number }[] = [];
  LINES.forEach((l, i) => {
    if (l.a !== code && l.b !== code) return;
    const other = l.a === code ? l.b : l.a;
    const out = (l.a === code ? frame.flows[i] : -frame.flows[i]) * 1000;
    rows.push({ name: countryOf(other).name, mw: out });
  });
  return rows.sort((a, b) => b.mw - a.mw);
}

export function tradeSource(frame: Frame, code: string | null, mode: ChartMode, narrow: boolean): object {
  const p = palette(mode);
  const rows = tradeRows(frame, code);
  const max = Math.max(500, ...rows.map((r) => Math.abs(r.mw)));
  const top = Math.ceil(max / 1000) * 1000;
  return {
    chart: base(mode, {
      yAxisMinValue: String(-top),
      yAxisMaxValue: String(top),
      numDivLines: "3",
      showValues: "0",
      plotSpacePercent: "35",
      formatNumberScale: "0",
      numberSuffix: " MW",
      labelFontSize: narrow ? "10" : "11",
      plotToolText: "<b>$label</b><br>$displayValue",
      showZeroPlane: "1",
      zeroPlaneColor: p.muted,
      zeroPlaneAlpha: "60",
      zeroPlaneThickness: "1",
      chartRightMargin: "10",
    }),
    data: rows.map((r) => ({
      label: r.name,
      value: Math.round(r.mw).toString(),
      color: r.mw >= 0 ? p.exportC : p.importC,
      displayValue: r.mw >= 0 ? `Exporting ${Math.round(r.mw).toLocaleString("en-US")} MW` : `Importing ${Math.round(-r.mw).toLocaleString("en-US")} MW`,
    })),
  };
}

/** Carbon intensity and price over a run of frames, for a country or for Europe. */
export function trendSource(frames: Frame[], code: string | null, mode: ChartMode, forecast: boolean, narrow: boolean): object {
  const p = palette(mode);
  const i = code ? COUNTRY_INDEX.get(code)! : -1;
  const pick = (f: Frame) => (i >= 0 ? f.countries[i] : f.europe);
  const step = frames.length > 30 ? (narrow ? 12 : 6) : narrow ? 6 : 4;
  return {
    chart: base(mode, {
      showLegend: "1",
      legendPosition: "bottom",
      pYAxisName: "g/kWh",
      sYAxisName: "€/MWh",
      pYAxisMinValue: "0",
      showAnchors: "0",
      lineThickness: "2",
      lineDashed: forecast ? "1" : "0",
      plotToolText: "<b>$seriesName</b> $label<br>$dataValue",
      drawCrossLine: "1",
      labelFontSize: "10",
      labelDisplay: "none",
      pYAxisMaxValue: String(Math.max(200, Math.ceil(Math.max(...frames.map((f) => pick(f).ci)) / 200) * 200)),
      sYAxisMaxValue: String(Math.max(100, Math.ceil(Math.max(...frames.map((f) => pick(f).price)) / 100) * 100)),
      sYAxisMinValue: String(Math.min(0, Math.floor(Math.min(...frames.map((f) => pick(f).price)) / 100) * 100)),
      numDivLines: "3",
    }),
    categories: [{ category: frames.map((f, k) => ({ label: clockLabel(f.h), showLabel: k % step === 0 ? "1" : "0" })) }],
    dataset: [
      { seriesname: "Carbon intensity", renderAs: "line", color: p.exportC, data: frames.map((f) => ({ value: pick(f).ci.toFixed(0) })) },
      { seriesname: "Price", parentYAxis: "S", renderAs: "line", color: mode === "dark" ? "#b9a8ff" : "#6d4bff", data: frames.map((f) => ({ value: pick(f).price.toFixed(0) })) },
    ],
  };
}
