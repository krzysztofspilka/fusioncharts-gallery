import { opt, str, type Raw } from "@/lib/thumbs/read";
import { AXIS, DIM, GREEN, GRID, clip, dots, el, g, hline, n, points, rect, stroke, text, textWidth, W, type Pt } from "@/lib/thumbs/svg";

/** The plot rectangle of a chart, in viewBox units. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const TICK = 3.6;
const LEGEND_Y = 86;

/** Small "Live" tag in the top-right corner for streaming charts. */
export const live = (): string =>
  g({}, `${points([[W - 22.5, 7.8]], 1.3, GREEN)}${text(W - 7, 9.2, "Live", { anchor: "end", size: 3.8 })}`);

export interface LegendItem {
  name: string;
  color: string;
  shape?: "box" | "line" | "dot";
}

const ROOM = W - 4;

/** Width of a legend row at a text size: a key and a gap per item, plus the names. */
const rowWidth = (names: string[], size: number): number => names.length * 9 - 4 + names.reduce((a, name) => a + textWidth(name, size), 0);

/** Rows a wrapping legend needs: two when one row would have to shrink its text below 3.2 units. */
export const legendRows = (items: LegendItem[]): number => (items.length > 2 && rowWidth(items.map((it) => it.name), 3.2) > ROOM ? 2 : 1);

/** One centred row of legend items, its text shrunk and then its longest names shortened until it fits. */
function legendRow(items: LegendItem[], y: number, size: number): string {
  const names = items.map((it) => it.name);
  const keys = rowWidth(names.map(() => ""), size);
  const chars = names.reduce((a, name) => a + name.length, 0);
  size = Math.max(2.8, Math.min(size, (ROOM - keys) / (chars * 0.56)));
  for (let guard = 0; rowWidth(names, size) > ROOM && guard < 400; guard++) {
    const longest = names.reduce((k, name, i) => (name.length > names[k].length ? i : k), 0);
    if (names[longest].length <= 4) break;
    names[longest] = clip(items[longest].name, names[longest].length - 1);
  }
  const widths = names.map((name) => 5 + textWidth(name, size) + 4);
  let x = (W - widths.reduce((a, b) => a + b, 0) + 4) / 2;
  let out = "";
  items.forEach((it, i) => {
    const cy = y - size * 0.35;
    if (it.shape === "line") out += stroke(hline(x, x + 3.6, cy), it.color, 0.9);
    else if (it.shape === "dot") out += points([[x + 1.8, cy]], 1.5, it.color);
    else out += el("path", { d: rect(x, cy - 1.6, 3.4, 3.2), fill: it.color });
    out += text(x + 5, y, names[i], { size });
    x += widths[i];
  });
  return out;
}

/**
 * A centred legend; nothing for a single series. Long rows shrink their text, then shorten names, to fit. With `wrap`,
 * a legend that would get too small takes two rows instead, the first 4.4 units above `y` (see `legendRows`).
 */
export function legend(items: LegendItem[], y = LEGEND_Y, size = 3.6, wrap = false): string {
  if (items.length < 2) return "";
  if (!wrap || legendRows(items) === 1) return g({}, legendRow(items, y, size));
  const total = rowWidth(items.map((it) => it.name), size);
  let split = 1;
  while (split < items.length - 1 && rowWidth(items.slice(0, split + 1).map((it) => it.name), size) < total / 2) split++;
  return g({}, legendRow(items.slice(0, split), y - 4.4, Math.min(size, 3.3)) + legendRow(items.slice(split), y, Math.min(size, 3.3)));
}

/* Scales and ticks */

export interface Ticks {
  lo: number;
  hi: number;
  values: number[];
}

function niceStep(span: number, count: number): number {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}

function tickRange(min: number, max: number, count: number): Ticks {
  const step = niceStep(max - min, count);
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const values: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) values.push(Math.round(v * 1e6) / 1e6);
  return { lo, hi, values };
}

/** Round ticks covering [min, max]: `count` intervals, or 4 or 5, whichever leaves less empty headroom. */
export function ticks(min: number, max: number, count?: number): Ticks {
  if (max === min) max = min + 1;
  if (count) return tickRange(min, max, count);
  const waste = (t: Ticks) => (t.hi - max + (min - t.lo)) / (t.hi - t.lo);
  const four = tickRange(min, max, 4);
  const five = tickRange(min, max, 5);
  return waste(five) < waste(four) - 0.04 ? five : four;
}

/** Powers of ten covering [min, max]. */
export function logTicks(min: number, max: number): Ticks {
  const lo = Math.floor(Math.log10(Math.max(min, 1e-9)));
  const hi = Math.ceil(Math.log10(max));
  const values: number[] = [];
  for (let e = lo; e <= hi; e++) values.push(10 ** e);
  return { lo: 10 ** lo, hi: 10 ** hi, values };
}

export interface Unit {
  pre?: string;
  suf?: string;
  /** False when the chart turns number scaling off (`formatNumberScale` 0): 12,500 rather than 12.5K. */
  scale?: boolean;
  /** Scaling steps, smallest first, from the chart's `numberScaleValue` and `numberScaleUnit`; K and M by default. */
  steps?: [number, string][];
  /** Most decimals shown, and whether to always show that many (`decimals`, `forceDecimals`). */
  decimals?: number;
  force?: boolean;
}

const STEPS: [number, string][] = [
  [1000, "K"],
  [1000, "M"],
];

/** How a chart writes its numbers, read from its `chart` attributes; the secondary axis reads the `s` variants. */
export function unitOf(chart: Raw, secondary = false): Unit {
  const at = (name: string): unknown => chart[secondary ? `s${name[0].toUpperCase()}${name.slice(1)}` : name];
  const by = str(at("numberScaleValue")).split(",").map(Number);
  const names = str(at("numberScaleUnit")).split(",").map((u) => u.trim());
  const steps = by.length === names.length && by.every((v) => v > 0) ? by.map((v, i): [number, string] => [v, names[i]]) : undefined;
  return {
    pre: str(at("numberPrefix")),
    suf: str(at("numberSuffix")),
    scale: str(at("formatNumberScale")) !== "0",
    steps,
    decimals: opt(at("decimals")),
    force: str(secondary ? chart.forceSDecimals : chart.forceDecimals) === "1",
  };
}

/** Compact tick label: 1.2M, 250K, 99.5, 12,500, with the chart's prefix, suffix, scaling and decimals. */
export function fmt(v: number, unit: Unit = {}): string {
  let a = Math.abs(v);
  let tag = "";
  if (unit.scale !== false) {
    for (const [by, name] of unit.steps ?? STEPS) {
      if (a < by) break;
      a /= by;
      tag = name;
    }
  }
  const digits = unit.decimals ?? (tag || a >= 10 ? 1 : 2);
  const s = a === 0 ? "0" : group(a, digits, unit.force);
  return `${v < 0 && s !== "0" ? "-" : ""}${unit.pre ?? ""}${s}${tag}${unit.suf ?? ""}`;
}

/** A number rounded to at most `digits` decimals, with thousands separators. */
function group(v: number, digits: number, force = false): string {
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  const [whole, part = ""] = String(r).split(".");
  const decimals = force ? part.padEnd(digits, "0") : part;
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals ? `${grouped}.${decimals}` : grouped;
}

/** Maps a value to a position between a and b (a for lo). */
export function linear(t: Ticks, a: number, b: number, log = false): (v: number) => number {
  if (log) {
    const l0 = Math.log10(t.lo);
    const l1 = Math.log10(t.hi);
    return (v) => a + ((Math.log10(Math.max(v, t.lo)) - l0) / (l1 - l0)) * (b - a);
  }
  return (v) => a + ((v - t.lo) / (t.hi - t.lo)) * (b - a);
}

/** Width the value labels of an axis need. */
export const labelWidth = (t: Ticks, unit: Unit = {}): number => Math.max(...t.values.map((v) => textWidth(fmt(v, unit), TICK)));

export interface AxisOpts {
  /** Value labels on (default) or off, as `showYAxisValues` 0 turns them off. */
  labels?: boolean;
  /** Labels on the first and last tick too (default), or not, as `showLimits` 0 hides them. */
  limits?: boolean;
}

/** Ticks that get a label: every one, or every few when they would overlap; the limits only if asked. */
function labelled(t: Ticks, pos: (v: number) => number, room: number, o: AxisOpts): number[] {
  if (o.labels === false) return [];
  const gap = t.values.length > 1 ? Math.abs(pos(t.values[1]) - pos(t.values[0])) : Infinity;
  const every = Math.max(1, Math.ceil(room / gap));
  const last = t.values.length - 1;
  return t.values.filter((_, i) => i % every === 0 && (o.limits !== false || (i > 0 && i < last)));
}

/** Horizontal gridlines with value labels on the left (or right) of the plot. */
export function valueAxisY(
  box: Box,
  t: Ticks,
  y: (v: number) => number,
  unit: Unit = {},
  side: "left" | "right" = "left",
  grid = true,
  o: AxisOpts = {},
): string {
  const lines = grid ? t.values.map((v) => hline(box.x0, box.x1, y(v))).join("") : "";
  const labels = labelled(t, y, TICK + 0.4, o)
    .map((v) => (side === "left" ? text(box.x0 - 2.2, y(v) + 1.25, fmt(v, unit)) : text(box.x1 + 2.2, y(v) + 1.25, fmt(v, unit))))
    .join("");
  return `${stroke(lines, GRID, 0.35)}${g({ "font-size": TICK, "text-anchor": side === "left" ? "end" : undefined }, labels)}`;
}

/** Vertical gridlines with value labels under the plot. */
export function valueAxisX(box: Box, t: Ticks, x: (v: number) => number, unit: Unit = {}, absolute = false, o: AxisOpts & { grid?: boolean } = {}): string {
  const lines = o.grid === false ? "" : t.values.map((v) => `M${n(x(v))} ${n(box.y0)}V${n(box.y1)}`).join("");
  const widest = Math.max(...t.values.map((v) => textWidth(fmt(absolute ? Math.abs(v) : v, unit), TICK)));
  // Kept inside the tile: the last label centres on the plot's edge and could run off it.
  const labels = labelled(t, x, widest + 2, o)
    .map((v) => {
      const s = fmt(absolute ? Math.abs(v) : v, unit);
      const w = textWidth(s, TICK);
      return text(Math.min(Math.max(x(v), w / 2 + 0.5), W - 0.5 - w / 2), box.y1 + 5, s);
    })
    .join("");
  return `${stroke(lines, GRID, 0.35)}${g({ "font-size": TICK, "text-anchor": "middle" }, labels)}`;
}

/**
 * Category labels under (or, with `y`, over) the plot, thinned out so they never collide: every `step`-th label, or
 * when most labels are blank (labels only at round values), each one that has room. `step` is the chart's `labelStep`.
 */
export function categoryLabelsX(box: Box, labels: string[], x: (i: number) => number, opts: { rotate?: boolean; y?: number; step?: number } = {}): string {
  if (!labels.length) return "";
  const y = opts.y ?? box.y1 + 5;
  const slot = labels.length > 1 ? Math.abs(x(1) - x(0)) : box.x1 - box.x0;
  if (opts.rotate) {
    // Slanted labels stack about 0.64 of a slot apart; keep every one at least a line of text from the next.
    const step = Math.max(opts.step ?? 1, Math.ceil(6.5 / slot));
    return g({ "font-size": 3.2, "text-anchor": "end" }, labels.map((l, i) => (i % step === 0 && l ? text(x(i) + 1, y - 1.6, l, { rotate: -40 }) : "")).join(""));
  }
  const place = (l: string, i: number): [number, number] => {
    const w = textWidth(l, TICK);
    return [Math.min(Math.max(x(i), w / 2 + 1), W - 1 - w / 2), w];
  };
  let out = "";
  if (labels.filter((l) => !l).length > labels.length / 2) {
    let right = -Infinity;
    labels.forEach((l, i) => {
      const [cx, w] = l ? place(l, i) : [0, 0];
      if (!l || cx - w / 2 < right + 2) return;
      out += text(cx, y, l);
      right = cx + w / 2;
    });
  } else {
    const widest = Math.max(...labels.map((l) => textWidth(l, TICK)));
    const step = Math.max(opts.step ?? 1, Math.ceil((widest + 2.5) / slot));
    labels.forEach((l, i) => {
      if (i % step === 0 && l) out += text(place(l, i)[0], y, l);
    });
  }
  return g({ "font-size": TICK, "text-anchor": "middle" }, out);
}

/** Category labels left of a horizontal plot. */
export function categoryLabelsY(box: Box, labels: string[], y: (i: number) => number): string {
  const slot = (box.y1 - box.y0) / labels.length;
  const step = Math.max(1, Math.ceil(4.4 / slot));
  let out = "";
  labels.forEach((l, i) => {
    if (i % step === 0) out += text(box.x0 - 2.2, y(i) + 1.25, l);
  });
  return g({ "font-size": TICK, "text-anchor": "end" }, out);
}

export const baseline = (box: Box, y = box.y1): string => stroke(hline(box.x0, box.x1, y), AXIS, 0.45);

/** A horizontal scrollbar under the plot: the track and the visible window. */
export function scrollbarX(box: Box, y: number, share: number): string {
  const w = box.x1 - box.x0;
  return `${el("path", { d: rect(box.x0, y, w, 1.8), fill: GRID })}${el("path", { d: rect(box.x0, y, w * share, 1.8), fill: AXIS })}`;
}

/** A vertical scrollbar right of the plot. */
export function scrollbarY(box: Box, x: number, share: number): string {
  const h = box.y1 - box.y0;
  return `${el("path", { d: rect(x, box.y0, 1.8, h), fill: GRID })}${el("path", { d: rect(x, box.y0, 1.8, h * share), fill: AXIS })}`;
}

/** Zoom and reset buttons, drawn as tiny glyphs in the top-right corner. */
export function zoomTools(): string {
  const icon = (x: number, minus: boolean): string => {
    const c: Pt = [x + 1.6, 7.4];
    const glyph = `${dots([c], 1.6)}M${n(c[0] + 1.1)} ${n(c[1] + 1.1)}l1.4 1.4M${n(c[0] - 0.8)} ${n(c[1])}h1.6${minus ? "" : `M${n(c[0])} ${n(c[1] - 0.8)}v1.6`}`;
    return stroke(glyph, DIM, 0.45);
  };
  const reset = `M${W - 10.6} 6.3a1.7 1.7 0 1 0 0.9 -0.6M${W - 10.6} 5.1v1.4h1.4`;
  return `${icon(W - 23, false)}${icon(W - 17.2, true)}${stroke(reset, DIM, 0.45)}`;
}
