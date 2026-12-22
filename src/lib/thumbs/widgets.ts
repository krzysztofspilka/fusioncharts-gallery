import type { ChartMeta } from "@/lib/catalog";
import { fmt, live, title, TICK, type Unit } from "@/lib/thumbs/frame";
import { list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AMBER,
  AXIS,
  BLUE,
  BRAND,
  CORAL,
  GREEN,
  GRID,
  INK,
  SURFACE,
  dots,
  fill,
  g,
  hline,
  n,
  points,
  polar,
  poly,
  rect,
  sector,
  shade,
  stroke,
  text,
  vline,
  type Pt,
} from "@/lib/thumbs/svg";

interface Band {
  min: number;
  max: number;
  color: string;
  label: string;
}

interface Gauge {
  lo: number;
  hi: number;
  value: number;
  bands: Band[];
  unit: Unit;
  live: boolean;
}

function gauge(ds: Raw, live: boolean): Gauge {
  const c = (ds.chart ?? {}) as Raw;
  const dial = list((ds.dials as Raw | undefined)?.dial)[0] ?? list((ds.pointers as Raw | undefined)?.pointer)[0];
  return {
    lo: opt(c.lowerLimit) ?? 0,
    hi: opt(c.upperLimit) ?? 100,
    value: num(dial?.value ?? ds.value),
    bands: list((ds.colorRange as Raw | undefined)?.color).map((b) => ({
      min: num(b.minValue),
      max: num(b.maxValue),
      color: paint(b.code, BRAND),
      label: str(b.label),
    })),
    unit: { pre: str(c.numberPrefix), suf: str(c.numberSuffix) },
    live,
  };
}

const head = (meta: ChartMeta, gg: Gauge) => title(meta.title) + (gg.live ? live() : "");

const tickValues = (gg: Gauge, count: number) => Array.from({ length: count }, (_, i) => gg.lo + ((gg.hi - gg.lo) * i) / (count - 1));

export function angular(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const cx = 80;
  const cy = 67;
  const R = 40;
  const r = 29;
  const angle = (v: number) => Math.PI + ((v - gg.lo) / (gg.hi - gg.lo)) * Math.PI;
  let out = head(meta, gg);
  for (const b of gg.bands) out += fill(sector(cx, cy, r, R, angle(b.min), angle(b.max)), b.color, 0.9);
  let minor = "";
  for (let v = gg.lo; v <= gg.hi; v += (gg.hi - gg.lo) / 25) {
    const a = angle(v);
    const major = Math.round(((v - gg.lo) / (gg.hi - gg.lo)) * 25) % 5 === 0;
    const [x0, y0] = polar(cx, cy, r - 0.8, a);
    const [x1, y1] = polar(cx, cy, r - (major ? 3.4 : 1.9), a);
    minor += `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`;
  }
  out += stroke(minor, AXIS, 0.4);
  out += g(
    { "font-size": TICK },
    tickValues(gg, 6)
      .map((v) => {
        const [x, y] = polar(cx, cy, R + 4.6, angle(v));
        return text(x, y + 1.3, fmt(v), { anchor: Math.abs(x - cx) < 6 ? "middle" : x < cx ? "end" : "start" });
      })
      .join(""),
  );
  const a = angle(gg.value);
  const tip = polar(cx, cy, R - 2.5, a);
  const b1 = polar(cx, cy, 1.6, a + Math.PI / 2);
  const b2 = polar(cx, cy, 1.6, a - Math.PI / 2);
  out += fill(poly([tip, b1, b2], true), INK);
  out += fill(dots([[cx, cy]], 2.6), INK) + fill(dots([[cx, cy]], 1), SURFACE);
  return out + text(cx, cy + 11.5, fmt(gg.value, gg.unit), { anchor: "middle", size: 5.4, weight: 600, color: INK });
}

export function linearGauge(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const x0 = 18;
  const x1 = 142;
  const y0 = 42;
  const y1 = 50;
  const x = (v: number) => x0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (x1 - x0);
  let out = head(meta, gg);
  for (const b of gg.bands) out += fill(rect(x(b.min), y0, x(b.max) - x(b.min), y1 - y0), b.color, 0.9);
  const values = tickValues(gg, 5);
  let ticksPath = "";
  for (let i = 0; i <= 20; i++) ticksPath += vline(x0 + ((x1 - x0) * i) / 20, y1 + 1, y1 + (i % 5 === 0 ? 3.2 : 2));
  out += stroke(ticksPath, AXIS, 0.4);
  out += g({ "font-size": TICK, "text-anchor": "middle" }, values.map((v) => text(x(v), y1 + 7.6, fmt(v, gg.unit))).join(""));
  const px = x(gg.value);
  out += fill(`M${n(px)} ${n(y0 - 0.6)}l-2.4 -3.8h4.8z`, INK);
  return out + text(px, y0 - 6.4, fmt(gg.value, gg.unit), { anchor: "middle", size: 5, weight: 600, color: INK });
}

export function thermometer(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const fillColor = paint(((ds.chart ?? {}) as Raw).thmFillColor, BRAND);
  const cx = 80;
  const top = 17;
  const bottom = 64;
  const y = (v: number) => bottom - ((v - gg.lo) / (gg.hi - gg.lo)) * (bottom - top - 3);
  const tube = `M${cx - 4} ${bottom}V${top + 4}a4 4 0 0 1 8 0V${bottom}`;
  let out = head(meta, gg);
  out += fill(`${tube}z`, GRID);
  out += fill(rect(cx - 2.6, y(gg.value), 5.2, bottom + 4 - y(gg.value)), fillColor);
  out += fill(dots([[cx, 70]], 6.4), fillColor);
  out += stroke(`${tube}`, AXIS, 0.5) + stroke(`M${cx - 4} ${bottom}a7.6 7.6 0 1 0 8 0`, AXIS, 0.5);
  const values = tickValues(gg, 5);
  out += stroke(values.map((v) => hline(cx + 5.5, cx + 8, y(v))).join(""), AXIS, 0.4);
  out += g({ "font-size": TICK }, values.map((v) => text(cx + 10, y(v) + 1.3, fmt(v, gg.unit))).join(""));
  return out + text(cx - 9, y(gg.value) + 1.8, fmt(gg.value, gg.unit), { anchor: "end", size: 5, weight: 600, color: INK });
}

export function bullet(meta: ChartMeta, ds: Raw): string {
  const gg = gauge(ds, false);
  const target = num(ds.target);
  const vertical = meta.type === "vbullet";
  const values = tickValues(gg, 6);
  // Qualitative ranges in greys, darkest for the lowest range, so the measure and the target stand out.
  const shades = [0.75, 0.5, 0.28];
  let out = title(meta.title);
  if (vertical) {
    const x0 = 74;
    const x1 = 88;
    const y0 = 16;
    const y1 = 78;
    const y = (v: number) => y1 - ((v - gg.lo) / (gg.hi - gg.lo)) * (y1 - y0);
    gg.bands.forEach((b, i) => (out += fill(rect(x0, y(b.max), x1 - x0, y(b.min) - y(b.max)), AXIS, shades[i] ?? 0.3)));
    out += fill(rect(x0 + 4.5, y(gg.value), x1 - x0 - 9, y1 - y(gg.value)), BRAND);
    out += stroke(hline(x0 + 1.5, x1 - 1.5, y(target)), CORAL, 1.1);
    out += stroke(values.map((v) => hline(x0 - 2.6, x0 - 1, y(v))).join(""), AXIS, 0.4);
    out += g({ "font-size": TICK, "text-anchor": "end" }, values.map((v) => text(x0 - 3.6, y(v) + 1.3, fmt(v, gg.unit))).join(""));
    return out + text(x1 + 3.5, y(gg.value) + 1.8, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
  }
  const x0 = 16;
  const x1 = 134;
  const y0 = 38;
  const y1 = 54;
  const x = (v: number) => x0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (x1 - x0);
  gg.bands.forEach((b, i) => (out += fill(rect(x(b.min), y0, x(b.max) - x(b.min), y1 - y0), AXIS, shades[i] ?? 0.3)));
  out += fill(rect(x0, y0 + 5, x(gg.value) - x0, y1 - y0 - 10), BRAND);
  out += stroke(vline(x(target), y0 + 1.5, y1 - 1.5), CORAL, 1.1);
  out += stroke(values.map((v) => vline(x(v), y1 + 1, y1 + 2.6)).join(""), AXIS, 0.4);
  out += g({ "font-size": TICK, "text-anchor": "middle" }, values.map((v) => text(x(v), y1 + 7, fmt(v, gg.unit))).join(""));
  return out + text(x1 + 3.5, (y0 + y1) / 2 + 1.8, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
}

export function led(meta: ChartMeta, ds: Raw): string {
  const gg = gauge(ds, false);
  const vertical = meta.type === "vled";
  const count = vertical ? 18 : 26;
  const values = tickValues(gg, 6);
  const colorAt = (v: number) => gg.bands.find((b) => v >= b.min && v <= b.max)?.color ?? BRAND;
  const lit = new Map<string, string>();
  let off = "";
  let out = title(meta.title);
  const [a0, a1] = vertical ? [78, 16] : [18, 132];
  const pos = (v: number) => a0 + ((v - gg.lo) / (gg.hi - gg.lo)) * (a1 - a0);
  const seg = (a1 - a0) / count;
  for (let i = 0; i < count; i++) {
    const mid = gg.lo + ((i + 0.5) / count) * (gg.hi - gg.lo);
    const s = a0 + seg * i;
    const d = vertical ? rect(72, Math.min(s, s + seg) + 0.5, 16, Math.abs(seg) - 1) : rect(s + 0.5, 40, seg - 1, 12);
    if (mid <= gg.value) {
      const c = colorAt(mid);
      lit.set(c, (lit.get(c) ?? "") + d);
    } else off += d;
  }
  out += fill(off, GRID);
  for (const [c, d] of lit) out += fill(d, c);
  if (vertical) {
    out += g({ "font-size": TICK, "text-anchor": "end" }, values.map((v) => text(68, pos(v) + 1.3, fmt(v, gg.unit))).join(""));
    return out + text(92, pos(gg.value) + 1.8, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
  }
  out += g({ "font-size": TICK, "text-anchor": "middle" }, values.map((v) => text(pos(v), 58.5, fmt(v, gg.unit))).join(""));
  return out + text(136, 47.8, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
}

export function bulb(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const band = gg.bands.find((b) => gg.value >= b.min && gg.value <= b.max) ?? gg.bands[0];
  const color = band?.color ?? AMBER;
  let out = head(meta, gg);
  out += fill(dots([[80, 44]], 21), color, 0.14) + fill(dots([[80, 44]], 15.5), color);
  out += text(80, 73.5, fmt(gg.value, gg.unit), { anchor: "middle", size: 5.4, weight: 600, color: INK });
  return out + text(80, 80.5, band?.label ?? "", { anchor: "middle", size: 3.6 });
}

export function cylinder(meta: ChartMeta, ds: Raw, isLive: boolean): string {
  const gg = gauge(ds, isLive);
  const color = paint(((ds.chart ?? {}) as Raw).cylFillColor, BLUE);
  const x0 = 68;
  const x1 = 92;
  const rx = (x1 - x0) / 2;
  const ry = 3.4;
  const top = 20;
  const bottom = 70;
  const y = (v: number) => bottom - ((v - gg.lo) / (gg.hi - gg.lo)) * (bottom - top);
  const level = y(gg.value);
  const ellipse = (cy: number) => `M${x0} ${n(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
  let out = head(meta, gg);
  out += fill(`M${x0} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${top}z`, GRID);
  out += fill(`M${x0} ${n(level)}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${n(level)}z`, color);
  out += fill(ellipse(level), shade(color, 0.3));
  out += stroke(`${ellipse(top)}M${x0} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${top}`, AXIS, 0.5);
  const values = tickValues(gg, 6);
  out += stroke(values.map((v) => hline(x0 - 3.5, x0 - 1.5, y(v) + 1.5)).join(""), AXIS, 0.4);
  out += g({ "font-size": TICK, "text-anchor": "end" }, values.map((v) => text(x0 - 4.6, y(v) + 2.8, fmt(v, gg.unit))).join(""));
  return out + text(x1 + 4, level + 2.6, fmt(gg.value, gg.unit), { size: 5, weight: 600, color: INK });
}

/** Sparkline, spark column and win/loss: a compact series with the summary figures beside it. */
export function spark(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const raw = list(list(ds.dataset)[0]?.data).map((d) => str(d.value));
  const unit: Unit = { pre: str(c.numberPrefix), suf: str(c.numberSuffix) };
  const x0 = 26;
  const x1 = 118;
  const y0 = 34;
  const y1 = 64;
  const step = (x1 - x0) / raw.length;
  let out = title(meta.title);
  const periods = Math.ceil(raw.length / 4);
  for (let p = 0; p < periods; p += 2) out += fill(rect(x0 + step * 4 * p, y0 - 4, Math.min(step * 4, x1 - x0 - step * 4 * p), y1 - y0 + 8), GRID, 0.45);

  if (meta.type === "sparkwinloss") {
    const mid = (y0 + y1) / 2;
    const tally = { W: 0, L: 0, D: 0 };
    let win = "";
    let loss = "";
    let draw = "";
    raw.forEach((o, i) => {
      const x = x0 + step * i + step * 0.2;
      const w = step * 0.6;
      if (o === "W") win += rect(x, mid - 10, w, 9.4);
      else if (o === "L") loss += rect(x, mid + 0.6, w, 9.4);
      else draw += rect(x, mid - 2, w, 4);
      if (o === "W" || o === "L" || o === "D") tally[o] += 1;
    });
    out += fill(win, GREEN) + fill(loss, CORAL) + fill(draw, AMBER) + stroke(hline(x0, x1, mid), AXIS, 0.35);
    return out + text(x1 + 6, mid + 0.6, `${tally.W}-${tally.L}-${tally.D}`, { size: 5, weight: 600, color: INK }) + text(x1 + 6, mid + 6.5, "W-L-D", { size: 3.2 });
  }

  const values = raw.map(Number);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const y = (v: number) => y1 - ((v - lo) / (hi - lo || 1)) * (y1 - y0);
  const hiI = values.indexOf(hi);
  const loI = values.indexOf(lo);
  const right = `${text(x1 + 6, 45, fmt(values[values.length - 1], unit), { size: 5, weight: 600, color: INK })}${g(
    { "font-size": 3.2 },
    `${text(x1 + 6, 51.5, `High ${fmt(hi, unit)}`)}${text(x1 + 6, 56.5, `Low ${fmt(lo, unit)}`)}`,
  )}`;
  if (meta.type === "sparkcolumn") {
    let bars = "";
    values.forEach((v, i) => {
      if (i !== hiI && i !== loI) bars += rect(x0 + step * i + step * 0.18, y(v), step * 0.64, y1 - y(v) + 1);
    });
    const one = (i: number) => rect(x0 + step * i + step * 0.18, y(values[i]), step * 0.64, y1 - y(values[i]) + 1);
    return out + fill(bars, BRAND, 0.85) + fill(one(hiI), GREEN) + fill(one(loI), CORAL) + right;
  }
  const pts: Pt[] = values.map((v, i) => [x0 + step * (i + 0.5), y(v)]);
  out += stroke(poly(pts), BRAND, 0.8, { "stroke-linejoin": "round" });
  out += points([pts[hiI]], 1.3, GREEN) + points([pts[loI]], 1.3, CORAL) + points([pts[0], pts[pts.length - 1]], 1.1, BRAND);
  out += text(x0 - 3, pts[0][1] + 1.3, fmt(values[0], unit), { anchor: "end", size: 3.4 });
  return out + right;
}
