import { AXIS, DIM, GREEN, GRID, MUTED, dots, el, g, hline, n, points, rect, stroke, text, textWidth, W, type Pt } from "@/lib/thumbs/svg";

/** The plot rectangle of a chart, in viewBox units. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const TICK = 3.6;
const LEGEND_Y = 86;

export const title = (s: string): string => text(7, 9.2, s, { size: 5, weight: 600, color: MUTED });

/** Small "Live" tag in the top-right corner for streaming charts. */
export const live = (): string =>
  g({}, `${points([[W - 22.5, 7.8]], 1.3, GREEN)}${text(W - 7, 9.2, "Live", { anchor: "end", size: 3.8 })}`);

export interface LegendItem {
  name: string;
  color: string;
  shape?: "box" | "line" | "dot";
}

/** A centred legend row; returns nothing for a single series. */
export function legend(items: LegendItem[], y = LEGEND_Y, size = 3.6): string {
  if (items.length < 2) return "";
  const widths = items.map((it) => 5 + textWidth(it.name, size) + 4);
  let x = (W - widths.reduce((a, b) => a + b, 0) + 4) / 2;
  let out = "";
  items.forEach((it, i) => {
    const cy = y - size * 0.35;
    if (it.shape === "line") out += stroke(hline(x, x + 3.6, cy), it.color, 0.9);
    else if (it.shape === "dot") out += points([[x + 1.8, cy]], 1.5, it.color);
    else out += el("path", { d: rect(x, cy - 1.6, 3.4, 3.2), fill: it.color });
    out += text(x + 5, y, it.name, { size });
    x += widths[i];
  });
  return g({}, out);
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
}

/** Compact tick label: 1.2M, 250K, 99.5, with the chart's prefix and suffix. */
export function fmt(v: number, unit: Unit = {}): string {
  const a = Math.abs(v);
  const s =
    a >= 1e6 ? `${trim(a / 1e6)}M` : a >= 1e3 ? `${trim(a / 1e3)}K` : a === 0 ? "0" : a < 10 ? trim(a, 2) : trim(a);
  return `${v < 0 ? "-" : ""}${unit.pre ?? ""}${s}${unit.suf ?? ""}`;
}

const trim = (v: number, digits = 1): string => String(Math.round(v * 10 ** digits) / 10 ** digits);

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

/** Horizontal gridlines with value labels on the left (or right) of the plot. */
export function valueAxisY(box: Box, t: Ticks, y: (v: number) => number, unit: Unit = {}, side: "left" | "right" = "left", grid = true): string {
  const lines = grid ? t.values.map((v) => hline(box.x0, box.x1, y(v))).join("") : "";
  const labels = t.values
    .map((v) => (side === "left" ? text(box.x0 - 2.2, y(v) + 1.25, fmt(v, unit)) : text(box.x1 + 2.2, y(v) + 1.25, fmt(v, unit))))
    .join("");
  return `${stroke(lines, GRID, 0.35)}${g({ "font-size": TICK, "text-anchor": side === "left" ? "end" : undefined }, labels)}`;
}

/** Vertical gridlines with value labels under the plot. */
export function valueAxisX(box: Box, t: Ticks, x: (v: number) => number, unit: Unit = {}, absolute = false): string {
  const lines = t.values.map((v) => `M${n(x(v))} ${n(box.y0)}V${n(box.y1)}`).join("");
  const labels = t.values.map((v) => text(x(v), box.y1 + 5, fmt(absolute ? Math.abs(v) : v, unit))).join("");
  return `${stroke(lines, GRID, 0.35)}${g({ "font-size": TICK, "text-anchor": "middle" }, labels)}`;
}

/** Category labels under the plot, thinned out so they never collide. */
export function categoryLabelsX(box: Box, labels: string[], x: (i: number) => number, opts: { rotate?: boolean; y?: number } = {}): string {
  if (!labels.length) return "";
  const y = opts.y ?? box.y1 + 5;
  if (opts.rotate) {
    return g({ "font-size": 3.2, "text-anchor": "end" }, labels.map((l, i) => text(x(i) + 1, y - 1.6, l, { rotate: -40 })).join(""));
  }
  const slot = (box.x1 - box.x0) / labels.length;
  const widest = Math.max(...labels.map((l) => textWidth(l, TICK)));
  const step = Math.max(1, Math.ceil((widest + 2.5) / slot));
  let out = "";
  labels.forEach((l, i) => {
    if (i % step === 0) out += text(x(i), y, l);
  });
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
