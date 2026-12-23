import type { ChartMeta } from "@/lib/catalog";
import { fmt, live, TICK, unitOf, type Unit } from "@/lib/thumbs/frame";
import { attr, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AMBER,
  AXIS,
  BLUE,
  BRAND,
  CORAL,
  DIM,
  GREEN,
  GRID,
  INK,
  MUTED,
  SURFACE,
  dots,
  fill,
  g,
  hline,
  inkOn,
  n,
  points,
  polar,
  poly,
  rect,
  sector,
  shade,
  stroke,
  text,
  textWidth,
  vline,
  type Pt,
} from "@/lib/thumbs/svg";

/**
 * Colours a builder wrote for the light theme, drawn so they suit both themes: its ink and surface colours as the theme
 * colours, and its pale greys (the stretch of a scale no one has reached) as the theme's border grey.
 */
const THEMED: Record<string, string> = { "#1f2333": INK, "#3a3f55": MUTED, "#666b80": DIM, "#ffffff": SURFACE };
function hue(c: unknown, fallback: string): string {
  const hex = paint(c, fallback);
  if (THEMED[hex.toLowerCase()]) return THEMED[hex.toLowerCase()];
  if (!hex.startsWith("#")) return hex;
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.min(...rgb) >= 0xc0 && Math.max(...rgb) - Math.min(...rgb) <= 0x18 ? AXIS : hex;
}

interface Band {
  min: number;
  max: number;
  color: string;
  label: string;
}

interface Gauge {
  chart: Raw;
  lo: number;
  hi: number;
  value: number;
  bands: Band[];
  unit: Unit;
  /** How many major ticks the chart asks for (`majorTMNumber`), if it says. */
  marks?: number;
  live: boolean;
}

function gauge(ds: Raw, isLive: boolean): Gauge {
  const c = (ds.chart ?? {}) as Raw;
  const dial = list(attr(attr(ds, "dials") as Raw, "dial"))[0] ?? list(attr(attr(ds, "pointers") as Raw, "pointer"))[0];
  return {
    chart: c,
    lo: opt(c.lowerLimit) ?? 0,
    hi: opt(c.upperLimit) ?? 100,
    value: num(dial?.value ?? ds.value),
    bands: list(attr(attr(ds, "colorRange") as Raw, "color")).map((b) => ({
      min: num(attr(b, "minValue")),
      max: num(attr(b, "maxValue")),
      color: hue(b.code, BRAND),
      label: str(b.label),
    })),
    unit: unitOf(c),
    marks: opt(c.majorTMNumber),
    live: isLive,
  };
}

const head = (gg: Gauge) => (gg.live ? live() : "");

/** The fewest ticks, from five up, whose steps fall on 1, 2, 2.5 or 5 times a power of ten, as the gauge builders choose them. */
function roundCount(lo: number, hi: number): number {
  const round = (step: number) => {
    const scale = 10 ** Math.floor(Math.log10(step));
    return [1, 2, 2.5, 5, 10].some((m) => Math.abs(step / scale - m) < 1e-9);
  };
  for (let k = 4; k <= 14; k++) if (round((hi - lo) / k)) return k + 1;
  return 6;
}

/** A gauge's major tick values: as many as the chart asks for (`majorTMNumber`), or round steps across its limits. */
export function gaugeTicks(lo: number, hi: number, count?: number): number[] {
  const k = count && count > 1 ? count : roundCount(lo, hi);
  return Array.from({ length: k }, (_, i) => Number((lo + ((hi - lo) * i) / (k - 1)).toFixed(9)));
}

/** Every `k`-th tick gets a label, with `k` as small as keeps labels `room` apart. */
const labelled = (values: number[], gap: number, room: number) => {
  const k = Math.max(1, Math.ceil(room / Math.max(gap, 0.01)));
  return values.filter((_, i) => i % k === 0);
};

const tickValues = (gg: Gauge) => gaugeTicks(gg.lo, gg.hi, gg.marks);

/** Degrees as FusionCharts gives a dial's start and end (counter-clockwise from three o'clock), as SVG radians. */
const radians = (deg: number) => (-deg * Math.PI) / 180;

/** A position the chart gives relative to the gauge centre, such as `$gaugeCenterX+12.5`, scaled to the tile. */
const offset = (v: unknown, k: number): number | null => {
  const m = /^\$gaugeCenter[XY]\s*([+-]\s*[\d.]+)?$/.exec(str(v).trim());
  return m ? num((m[1] ?? "0").replace(/\s/g, "")) * k : null;
};

/** A needle from the pivot: wide at its base, narrow (or pointed) at its tip, with an optional tail. */
function needle(cx: number, cy: number, a: number, length: number, base: number, tip: number, rear: number): string {
  const along = (r: number, side: number): Pt => [cx + r * Math.cos(a) - side * Math.sin(a), cy + r * Math.sin(a) + side * Math.cos(a)];
  const pts: Pt[] = [along(length, tip), along(-rear, base), along(-rear, -base), along(length, -tip)];
  return poly(tip ? pts : [pts[0], pts[1], pts[2]], true);
}

export function angular(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const c = gg.chart;
  const from = opt(c.gaugeStartAngle) ?? 180;
  const to = opt(c.gaugeEndAngle) ?? 0;
  // A dial that goes all the way round (a clock, a compass) is a circle; the rest are half circles.
  const round = Math.abs(to - from) >= 359.9;
  const [cx, cy, R] = round ? [80, 45.5, 36] : [80, 62, 40];
  const k = R / (opt(c.gaugeOuterRadius) ?? 150);
  const innerSpec = str(c.gaugeInnerRadius);
  const r = innerSpec.endsWith("%") ? (R * num(innerSpec.slice(0, -1))) / 100 : innerSpec ? num(innerSpec) * k : R * 0.7;
  const angle = (v: number) => radians(from + ((v - gg.lo) / (gg.hi - gg.lo)) * (to - from));
  let out = head(gg);
  // Even-odd, so a band all the way round (a clock's rim) stays a ring rather than a disc.
  for (const b of gg.bands) out += fill(sector(cx, cy, r, R, angle(b.min), angle(b.max)), b.color, 0.95, { "fill-rule": "evenodd" });
  const values = tickValues(gg);
  if (str(c.showTickMarks) !== "0" && gg.marks !== 0) {
    const minor = opt(c.minorTMNumber) ?? 4;
    let marks = "";
    values.forEach((v, i) => {
      const steps = i < values.length - 1 ? minor + 1 : 1;
      for (let s = 0; s < steps; s++) {
        const a = angle(v + ((values[1] - values[0]) * s) / (minor + 1));
        const [x0, y0] = polar(cx, cy, r - 0.8, a);
        const [x1, y1] = polar(cx, cy, r - (s ? 1.9 : 3.4), a);
        marks += `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`;
      }
    });
    const alpha = (opt(c.majorTMAlpha) ?? 100) / 100;
    out += stroke(marks, hue(c.majorTMColor, AXIS), 0.4, { opacity: alpha < 1 ? alpha : undefined });
  }
  if (str(c.showTickValues) !== "0" && gg.marks !== 0) {
    const inside = str(c.placeValuesInside) === "1";
    // A blank lower limit label hides the first value (a clock shows 12 where 0 would be).
    const hideFirst = c.lowerLimitDisplay !== undefined && !str(c.lowerLimitDisplay).trim();
    const step = Math.max(1, opt(c.tickValueStep) ?? 1);
    out += g(
      { "font-size": TICK },
      values
        .map((v, i) => {
          if ((i === 0 && hideFirst) || i % step) return "";
          const [x, y] = polar(cx, cy, inside ? r - 6.2 : R + 4.6, angle(v));
          const anchor = inside || Math.abs(x - cx) < 6 ? "middle" : x < cx ? "end" : "start";
          return text(x, y + 1.3, fmt(v, gg.unit), { anchor });
        })
        .join(""),
    );
  }
  // Drawn extras round the centre, such as a compass's points and their tick marks.
  const notes = attr(ds, "annotations") as Raw | undefined;
  for (const item of list(notes?.groups).flatMap((gr) => list(gr.items))) {
    const [ix, iy] = [offset(item.x, k), offset(item.y, k)];
    if (ix === null || iy === null) continue;
    const color = hue(item.color, MUTED);
    if (str(item.type) === "line") {
      const [tx, ty] = [offset(attr(item, "toX"), k), offset(attr(item, "toY"), k)];
      if (tx !== null && ty !== null) out += stroke(`M${n(cx + ix)} ${n(cy + iy)}L${n(cx + tx)} ${n(cy + ty)}`, color, Math.max(0.3, num(item.thickness ?? 1) * k));
    } else if (str(item.type) === "text") {
      const size = Math.round(Math.max(2.4, num(attr(item, "fontSize") ?? 10) * k) * 10) / 10;
      out += text(cx + ix, cy + iy + size * 0.35, str(item.text), { anchor: "middle", size, weight: str(item.bold) === "1" ? 700 : undefined, color });
    }
  }
  const dials = list(attr(attr(ds, "dials") as Raw, "dial"));
  for (const d of dials) {
    const spec = str(attr(d, "radius"));
    const length = spec.endsWith("%") ? (R * num(spec.slice(0, -1))) / 100 : spec ? num(spec) * k : round ? r - 1 : R - 2.5;
    const base = Math.min(3, Math.max(0.5, num(attr(d, "baseWidth") ?? 8) * 0.17));
    const tip = num(attr(d, "topWidth") ?? 0) * 0.085;
    out += fill(needle(cx, cy, angle(num(d.value)), length, base, tip, num(attr(d, "rearExtension") ?? 0) * k), hue(attr(d, "bgColor"), INK));
  }
  out += fill(dots([[cx, cy]], Math.min(3, Math.max(1.8, num(c.pivotRadius ?? 8) * k * 1.1))), hue(c.pivotFillColor, INK));
  if (str(c.showValue) === "0") return out;
  // The value under the pivot; dials that name themselves print a line each.
  const named = dials.map((d) => str(attr(d, "displayValue"))).filter(Boolean);
  if (named.length > 1) return out + g({ "font-size": 3.1, "text-anchor": "middle", fill: INK }, named.map((s, i) => text(cx, cy + 8.6 + i * 4.2, s)).join(""));
  return out + text(cx, cy + 11, fmt(gg.value, gg.unit), { anchor: "middle", size: 5.4, weight: 600, color: INK });
}

export function linearGauge(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const c = gg.chart;
  const x0 = 16;
  const x1 = 144;
  const y0 = 30;
  const y1 = 50;
  const x = (v: number) => x0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (x1 - x0);
  let out = head(gg);
  for (const b of gg.bands) {
    out += fill(rect(x(b.min), y0, x(b.max) - x(b.min), y1 - y0), b.color, 0.95);
    // Band names inside the track, where the chart prints them and they fit.
    if (str(c.showGaugeLabels) !== "0" && b.label && textWidth(b.label, 3) < x(b.max) - x(b.min) - 2) {
      out += text((x(b.min) + x(b.max)) / 2, (y0 + y1) / 2 + 1.1, b.label, { anchor: "middle", size: 3, color: b.color.startsWith("#") ? inkOn(b.color) : INK });
    }
  }
  const values = tickValues(gg);
  const minor = opt(c.minorTMNumber) ?? 0;
  let marks = "";
  values.forEach((v, i) => {
    marks += vline(x(v), y1 + 1, y1 + 3.2);
    if (i < values.length - 1) for (let s = 1; s <= minor; s++) marks += vline(x(v + ((values[1] - values[0]) * s) / (minor + 1)), y1 + 1, y1 + 2);
  });
  out += stroke(marks, AXIS, 0.4);
  const widest = Math.max(...values.map((v) => textWidth(fmt(v, gg.unit), TICK)));
  const shown = labelled(values, x(values[1]) - x(values[0]), widest + 2);
  out += g({ "font-size": TICK, "text-anchor": "middle" }, shown.map((v) => text(x(v), y1 + 7.6, fmt(v, gg.unit))).join(""));
  const px = x(gg.value);
  out += fill(`M${n(px)} ${n(y0 - 0.6)}l-2.4 -3.8h4.8z`, INK);
  return out + text(px, y0 - 6.4, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
}

export function thermometer(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const fillColor = paint(gg.chart.thmFillColor, BRAND);
  const cx = 80;
  const top = 8;
  const bottom = 62;
  const y = (v: number) => bottom - ((v - gg.lo) / (gg.hi - gg.lo)) * (bottom - top - 3);
  const tube = `M${cx - 4} ${bottom}V${top + 4}a4 4 0 0 1 8 0V${bottom}`;
  let out = head(gg);
  out += fill(`${tube}z`, GRID);
  out += fill(rect(cx - 2.6, y(gg.value), 5.2, bottom + 4 - y(gg.value)), fillColor);
  out += fill(dots([[cx, 68]], 6.4), fillColor);
  out += stroke(`${tube}`, AXIS, 0.5) + stroke(`M${cx - 4} ${bottom}a7.6 7.6 0 1 0 8 0`, AXIS, 0.5);
  const values = tickValues(gg);
  out += stroke(values.map((v) => hline(cx + 5.5, cx + 8, y(v))).join(""), AXIS, 0.4);
  const shown = labelled(values, y(values[0]) - y(values[1]), TICK + 0.9);
  out += g({ "font-size": TICK }, shown.map((v) => text(cx + 10, y(v) + 1.3, fmt(v, gg.unit))).join(""));
  // The value prints under the bulb, as the chart prints it.
  return out + text(cx, 83, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
}

/**
 * A bullet graph's pale band colours as the band colour at 40%: the builder pales them against the light surface, and
 * drawn this way they pale against either theme. A colour that is not such a mix stays as it is.
 */
function pale(c: string): { color: string; opacity: number } {
  if (!c.startsWith("#")) return { color: c, opacity: 1 };
  const rgb = [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) - 255 * 0.6) / 0.4);
  if (rgb.some((v) => v < -8 || v > 263)) return { color: c, opacity: 1 };
  return { color: `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`, opacity: 0.4 };
}

export function bullet(meta: ChartMeta, ds: Raw): string {
  const gg = gauge(ds, false);
  const c = gg.chart;
  const target = opt(ds.target);
  const vertical = meta.type === "vbullet";
  const values = tickValues(gg);
  const bar = paint(c.plotFillColor, BRAND);
  const share = (opt(c.plotFillPercent) ?? 40) / 100;
  const mark = hue(c.targetColor, INK);
  let out = "";
  if (vertical) {
    const x0 = 72;
    const x1 = 88;
    const y0 = 8;
    const y1 = 74;
    const y = (v: number) => y1 - ((v - gg.lo) / (gg.hi - gg.lo)) * (y1 - y0);
    for (const b of gg.bands) {
      const p = pale(b.color);
      out += fill(rect(x0, y(b.max), x1 - x0, y(b.min) - y(b.max)), p.color, p.opacity);
    }
    const w = (x1 - x0) * share;
    out += fill(rect((x0 + x1 - w) / 2, y(gg.value), w, y1 - y(gg.value)), bar);
    if (target !== undefined) out += stroke(hline(x0 + 2, x1 - 2, y(target)), mark, 0.9);
    out += stroke(values.map((v) => hline(x0 - 2.6, x0 - 1, y(v))).join(""), AXIS, 0.4);
    out += g({ "font-size": TICK, "text-anchor": "end" }, labelled(values, y(values[0]) - y(values[1]), TICK + 0.9).map((v) => text(x0 - 3.6, y(v) + 1.3, fmt(v, gg.unit))).join(""));
    return out + text((x0 + x1) / 2, 81.5, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
  }
  const x0 = 14;
  const x1 = 132;
  const y0 = 30;
  const y1 = 54;
  const x = (v: number) => x0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (x1 - x0);
  for (const b of gg.bands) {
    const p = pale(b.color);
    out += fill(rect(x(b.min), y0, x(b.max) - x(b.min), y1 - y0), p.color, p.opacity);
  }
  const h = (y1 - y0) * share;
  out += fill(rect(x0, (y0 + y1 - h) / 2, x(gg.value) - x0, h), bar);
  if (target !== undefined) out += stroke(vline(x(target), y0 + 2, y1 - 2), mark, 0.9);
  out += stroke(values.map((v) => vline(x(v), y1 + 1, y1 + 2.6)).join(""), AXIS, 0.4);
  const widest = Math.max(...values.map((v) => textWidth(fmt(v, gg.unit), TICK)));
  out += g({ "font-size": TICK, "text-anchor": "middle" }, labelled(values, x(values[1]) - x(values[0]), widest + 2).map((v) => text(x(v), y1 + 7, fmt(v, gg.unit))).join(""));
  return out + text(x1 + 3, (y0 + y1) / 2 + 1.8, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
}

export function led(meta: ChartMeta, ds: Raw): string {
  const gg = gauge(ds, false);
  const vertical = meta.type === "vled";
  const count = vertical ? 18 : 26;
  const values = tickValues(gg);
  const colorAt = (v: number) => gg.bands.find((b) => v >= b.min && v <= b.max)?.color ?? BRAND;
  // Lit segments in their band's colour; the rest in the same colour, faint, as the chart draws them (`useSameFillBgColor`).
  const lit = new Map<string, string>();
  const dark = new Map<string, string>();
  const [a0, a1] = vertical ? [76, 10] : [18, 142];
  const pos = (v: number) => a0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (a1 - a0);
  const seg = (a1 - a0) / count;
  for (let i = 0; i < count; i++) {
    const mid = gg.lo + ((i + 0.5) / count) * (gg.hi - gg.lo);
    const s = a0 + seg * i;
    const d = vertical ? rect(72, Math.min(s, s + seg) + 0.5, 16, Math.abs(seg) - 1) : rect(s + 0.5, 34, seg - 1, 12);
    const map = mid <= gg.value ? lit : dark;
    map.set(colorAt(mid), (map.get(colorAt(mid)) ?? "") + d);
  }
  let out = "";
  for (const [c, d] of dark) out += fill(d, c, 0.22);
  for (const [c, d] of lit) out += fill(d, c);
  if (vertical) {
    out += g({ "font-size": TICK }, labelled(values, pos(values[0]) - pos(values[1]), TICK + 0.9).map((v) => text(91, pos(v) + 1.3, fmt(v, gg.unit))).join(""));
    return out + text(80, 84, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
  }
  const widest = Math.max(...values.map((v) => textWidth(fmt(v, gg.unit), TICK)));
  out += g({ "font-size": TICK, "text-anchor": "middle" }, labelled(values, pos(values[1]) - pos(values[0]), widest + 2).map((v) => text(pos(v), 52.5, fmt(v, gg.unit))).join(""));
  return out + text(80, 62, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
}

export function bulb(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const band = gg.bands.find((b) => gg.value >= b.min && gg.value <= b.max) ?? gg.bands[0];
  const color = band?.color ?? AMBER;
  const value = fmt(gg.value, gg.unit);
  const out = head(gg) + fill(dots([[80, 44]], 24), color);
  // The value inside the bulb when the chart puts it there (`placeValuesInside`), under it otherwise.
  if (str(gg.chart.placeValuesInside) === "1") return out + text(80, 46, value, { anchor: "middle", size: 5.4, weight: 600, color: color.startsWith("#") ? inkOn(color) : INK });
  return out + text(80, 80, value, { anchor: "middle", size: 5.4, weight: 600, color: INK });
}

export function cylinder(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const color = paint(gg.chart.cylFillColor, BLUE);
  const x0 = 68;
  const x1 = 92;
  const rx = (x1 - x0) / 2;
  const ry = 3.4;
  const top = 12;
  const bottom = 68;
  const y = (v: number) => bottom - ((v - gg.lo) / (gg.hi - gg.lo)) * (bottom - top);
  const level = y(gg.value);
  const ellipse = (cy: number) => `M${x0} ${n(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
  let out = head(gg);
  out += fill(`M${x0} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${top}z`, GRID);
  out += fill(`M${x0} ${n(level)}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${n(level)}z`, color);
  out += fill(ellipse(level), shade(color, 0.3));
  out += stroke(`${ellipse(top)}M${x0} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${top}`, AXIS, 0.5);
  // Ticks and their values on the right of the tank, the value under it.
  const values = tickValues(gg);
  out += stroke(values.map((v) => hline(x1 + 1.5, x1 + 3.5, y(v))).join(""), AXIS, 0.4);
  out += g({ "font-size": TICK }, labelled(values, y(values[0]) - y(values[1]), TICK + 0.9).map((v) => text(x1 + 4.6, y(v) + 1.3, fmt(v, gg.unit))).join(""));
  return out + text(80, 82.5, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
}

/** Sparkline, spark column and win/loss: a compact series, with the figures the chart prints beside it. */
export function spark(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const data = list(list(ds.dataset)[0]?.data);
  const unit = unitOf(c);
  const y0 = 28;
  const y1 = 62;
  let out = "";

  if (meta.type === "sparkwinloss") {
    // Up for a win, down for a loss, a short mark on the line for a draw or a contest that did not take place. The
    // chart prints no tally (`showValue` 0), so neither does the tile.
    const x0 = 14;
    const x1 = 146;
    const step = (x1 - x0) / data.length;
    const mid = (y0 + y1) / 2;
    const marks = { win: "", loss: "", draw: "", none: "" };
    data.forEach((d, i) => {
      const x = x0 + step * i + step * 0.12;
      const w = step * 0.76;
      const o = str(d.value).toUpperCase();
      if (str(d.scoreless) === "1") marks.none += rect(x, mid - 1.2, w, 2.4);
      else if (o === "W") marks.win += rect(x, y0, w, mid - y0 - 0.6);
      else if (o === "L") marks.loss += rect(x, mid + 0.6, w, y1 - mid - 0.6);
      else marks.draw += rect(x, mid - 1.2, w, 2.4);
    });
    return fill(marks.win, paint(c.winColor, GREEN)) + fill(marks.loss, paint(c.lossColor, CORAL)) + fill(marks.draw, hue(c.drawColor, DIM)) + fill(marks.none, hue(c.scoreLessColor, AXIS));
  }

  const values = data.map((d) => num(d.value));
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const hiI = values.indexOf(hi);
  const loI = values.indexOf(lo);
  const high = paint(c.highColor, GREEN);
  const low = paint(c.lowColor, CORAL);
  if (meta.type === "sparkcolumn") {
    // Columns from an adaptive floor, the highest and the lowest in their own colours; the chart prints no figures.
    const x0 = 16;
    const x1 = 144;
    const step = (x1 - x0) / values.length;
    const floor = str(c.setAdaptiveYMin) === "1" ? lo - (hi - lo) * 0.25 : Math.min(0, lo);
    const y = (v: number) => y1 - ((v - floor) / (hi - floor || 1)) * (y1 - y0);
    const bar = (i: number) => rect(x0 + step * i + step * 0.1, y(values[i]), step * 0.8, y1 - y(values[i]));
    const plain = values.map((_, i) => (i === hiI || i === loI ? "" : bar(i))).join("");
    out += fill(plain, paint(c.plotFillColor, BLUE), (opt(c.plotFillAlpha) ?? 100) / 100) + fill(bar(hiI), high) + fill(bar(loI), paint(c.lowColor, AMBER));
    return out + stroke(hline(x0, x1, y1), AXIS, 0.4);
  }
  // The line between its first and last values, high and low marked; then the last value and [high|low], as the chart prints them.
  const x0 = 24;
  const x1 = 102;
  const step = (x1 - x0) / Math.max(1, values.length - 1);
  const y = (v: number) => y1 - ((v - lo) / (hi - lo || 1)) * (y1 - y0);
  const pts: Pt[] = values.map((v, i) => [x0 + step * i, y(v)]);
  const line = paint(c.lineColor, BRAND);
  out += stroke(poly(pts), line, 0.8, { "stroke-linejoin": "round" });
  out += points([pts[pts.length - 1], pts[0]], 1.1, line) + points([pts[hiI]], 1.3, high) + points([pts[loI]], 1.3, low);
  const mid = (y0 + y1) / 2 + 1.4;
  if (str(c.showOpenValue) !== "0") out += text(x0 - 3, mid, fmt(values[0], unit), { anchor: "end", size: 3.6, weight: 600, color: hue(c.openColor, MUTED) });
  if (str(c.showCloseValue) === "0") return out;
  const close = fmt(values[values.length - 1], unit);
  out += text(x1 + 3, mid, close, { size: 4, weight: 700, color: paint(c.closeColor, BRAND) });
  if (str(c.showHighLowValue) === "0") return out;
  let x = x1 + 4.6 + textWidth(close, 4);
  const piece = (s: string, color: string) => {
    const part = text(x, mid, s, { color });
    x += textWidth(s, 3.2);
    return part;
  };
  return out + g({ "font-size": 3.2, "font-weight": 600 }, piece("[", MUTED) + piece(fmt(hi, unit), high) + piece("|", MUTED) + piece(fmt(lo, unit), low) + piece("]", MUTED));
}
