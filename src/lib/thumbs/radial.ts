import type { ChartMeta } from "@/lib/catalog";
import { TICK } from "@/lib/thumbs/frame";
import { labels, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AXIS,
  GRID,
  INK,
  MUTED,
  SERIES,
  SURFACE,
  clip,
  el,
  fill,
  g,
  inkOn,
  isTextColour,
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
  W,
  type Pt,
} from "@/lib/thumbs/svg";

const TAU = Math.PI * 2;
const TOP = -Math.PI / 2;
const rad = (deg: number) => (deg * Math.PI) / 180;

/* Reading FusionCharts attributes. Shared with the other thumbnail drawers in this folder. */

/** A FusionCharts attribute. Attribute names are case-insensitive, so `anchorBgColor` also finds `anchorbgcolor`. */
export function attr(o: Raw | undefined, name: string): unknown {
  if (!o) return undefined;
  if (o[name] !== undefined) return o[name];
  const lower = name.toLowerCase();
  for (const k of Object.keys(o)) if (k.toLowerCase() === lower) return o[k];
  return undefined;
}

/** The chart's own attributes. */
export const chartOf = (ds: Raw): Raw => (ds.chart ?? {}) as Raw;

/** A 0/1 attribute: on unless set to "0", or `fallback` when it is not set. */
export function flag(o: Raw | undefined, name: string, fallback = true): boolean {
  const v = attr(o, name);
  return v === undefined || v === "" ? fallback : str(v) !== "0";
}

/** An alpha attribute (0 to 100) as an opacity, or `fallback` when it is not set. */
export function alpha(o: Raw | undefined, name: string, fallback = 1): number {
  const v = opt(attr(o, name));
  return v === undefined || Number.isNaN(v) ? fallback : Math.max(0, Math.min(1, v / 100));
}

/** A colour attribute, with or without its "#". */
export const colour = (o: Raw | undefined, name: string, fallback: string): string => paint(attr(o, name), fallback);

const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

/**
 * A value as FusionCharts prints it: thousands separators (or K and M when the chart scales numbers), at most the
 * chart's decimals, and its prefix and suffix.
 */
export function fcValue(v: number, c: Raw, o: { pre?: string; suf?: string; decimals?: number } = {}): string {
  const decimals = o.decimals ?? opt(attr(c, "decimals")) ?? 2;
  const a = Math.abs(v);
  let body: string;
  if (flag(c, "formatNumberScale") && a >= 1e3) {
    const [d, s] = a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : [1e3, "K"];
    body = `${round(a / d, Math.min(decimals, 2))}${s}`;
  } else {
    const forced = o.decimals === undefined && flag(c, "forceDecimals", false) ? decimals : 0;
    body = round(a, decimals).toLocaleString("en-US", { minimumFractionDigits: forced, maximumFractionDigits: decimals });
  }
  return `${v < 0 ? "-" : ""}${o.pre ?? str(attr(c, "numberPrefix"))}${body}${o.suf ?? str(attr(c, "numberSuffix"))}`;
}

/** FusionCharts text with its line breaks ({br}) as spaces. */
export const oneLine = (s: unknown): string =>
  str(s)
    .replace(/\{br\}|<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const channels = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/**
 * A light-theme colour as the card shows it in either theme. Pale greys stand for a raised surface; pale tints become
 * their hue at low opacity, so they stay tints on a dark card instead of turning into bright patches.
 */
export function onCard(color: string): { color: string; opacity?: number } {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return { color };
  const ch = channels(color);
  const lo = Math.min(...ch);
  if (lo < 200) return { color };
  if (Math.max(...ch) - lo < 16) return { color: "var(--surface-2)" };
  const a = (255 - lo) / 255;
  const base = ch.map((v) => Math.round(Math.max(0, Math.min(255, 255 - (255 - v) / a))));
  return { color: `#${base.map((v) => v.toString(16).padStart(2, "0")).join("")}`, opacity: Math.round(a * 100) / 100 };
}

/**
 * A line or text colour set for the light theme, as the card shows it: near-white follows the surface, pale greys the
 * grid and near-black greys the theme's text (`dark`). Other colours pass through.
 */
export function onTheme(color: string, dark = MUTED): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const ch = channels(color);
  const light = (0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]) / 255;
  const grey = Math.max(...ch) - Math.min(...ch) < 40;
  if (light > 0.97) return SURFACE;
  if (grey && light > 0.72) return GRID;
  if (grey && light < 0.3 && isTextColour(color)) return dark;
  return color;
}

export interface Key {
  name: string;
  color: string;
  shape?: "box" | "dot" | "line" | "ring" | "diamond" | "triangle";
}

/**
 * A legend under the plot, wrapped onto a second row (and clipped) when the names do not fit one row, as the chart
 * wraps its own. Returns the markup and the top of the legend, so the plot can end above it.
 */
export function legendRows(items: Key[], size = 3.4, bottom = 87): { svg: string; top: number } {
  if (!items.length) return { svg: "", top: bottom + 2 };
  const room = W - 8;
  const widthOf = (name: string) => 4.6 + textWidth(name, size) + 4;
  const rows: Key[][] = [[]];
  let used = 0;
  for (const it of items) {
    const name = clip(it.name, Math.max(4, Math.floor((room - 8) / (size * 0.56))));
    const w = widthOf(name);
    if (used + w > room && rows[rows.length - 1].length) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push({ ...it, name });
    used += w;
  }
  const shown = rows.slice(0, 2);
  const line = size + 1.6;
  let out = "";
  shown.forEach((row, r) => {
    const y = bottom - (shown.length - 1 - r) * line;
    const total = row.reduce((a, it) => a + widthOf(it.name), 0) - 4;
    let x = (W - total) / 2;
    for (const it of row) {
      const cy = y - size * 0.35;
      if (it.shape === "line") out += stroke(`M${n(x)} ${n(cy)}h3.4`, it.color, 0.9);
      else if (it.shape === "dot") out += points([[x + 1.6, cy]], 1.4, it.color);
      else if (it.shape === "ring") out += stroke(`M${n(x + 0.3)} ${n(cy)}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0`, it.color, 0.5);
      else if (it.shape === "diamond") out += fill(`M${n(x + 1.6)} ${n(cy - 1.6)}l1.6 1.6l-1.6 1.6l-1.6 -1.6z`, it.color);
      else if (it.shape === "triangle") out += fill(`M${n(x + 1.6)} ${n(cy - 1.5)}l1.6 2.8h-3.2z`, it.color);
      else out += el("path", { d: rect(x, cy - 1.5, 3.2, 3), fill: it.color });
      out += text(x + 4.6, y, it.name);
      x += widthOf(it.name);
    }
  });
  return { svg: g({ "font-size": size }, out), top: bottom - shown.length * line - 1 };
}

/** Pushes label positions apart so no two are closer than `gap`, keeping them between `lo` and `hi`. */
function spreadOut(ys: number[], gap: number, lo: number, hi: number): number[] {
  const order = ys.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(ys.length);
  let last = -Infinity;
  for (const [y, i] of order) {
    out[i] = Math.max(y, last + gap, lo);
    last = out[i];
  }
  const over = last - hi;
  if (over > 0) {
    // Shift back up from the bottom, keeping the gaps.
    let next = Infinity;
    for (const [, i] of [...order].reverse()) {
      out[i] = Math.min(out[i] - over, next - gap);
      next = out[i];
    }
  }
  return out;
}

/* Pie, doughnut, funnel and pyramid */

/** The label FusionCharts prints next to a slice: its display value, or "Label, value". */
function sliceText(d: Raw, value: number, total: number, c: Raw): string {
  const shown = attr(d, "displayValue");
  if (shown !== undefined) return oneLine(shown);
  const name = flag(c, "showLabels") ? oneLine(d.label) : "";
  const percent = str(attr(c, "showPercentValues")) === "1";
  const decimals = opt(attr(c, "decimals")) ?? 2;
  const val = !flag(c, "showValues") ? "" : percent ? `${round((value / total) * 100, decimals)}%` : fcValue(value, c);
  return [name, val].filter(Boolean).join(", ");
}

/** Outside labels with elbow leader lines, spread so they never overlap and clipped to the card. */
function outsideLabels(cx: number, cy: number, r: number, items: { mid: number; label: string }[], ry = 1, size = 3.3): string {
  const placed = items
    .filter((s) => s.label)
    .map((s) => {
      const right = Math.cos(s.mid) >= 0;
      const p0: Pt = [cx + r * Math.cos(s.mid), cy + r * ry * Math.sin(s.mid)];
      const p1: Pt = [cx + (r + 3) * Math.cos(s.mid), cy + (r + 3) * ry * Math.sin(s.mid)];
      return { ...s, right, p0, p1, y: p1[1] };
    });
  for (const side of [true, false]) {
    const group = placed.filter((p) => p.right === side);
    const ys = spreadOut(
      group.map((p) => p.y),
      size + 1,
      4,
      87,
    );
    group.forEach((p, i) => (p.y = ys[i]));
  }
  let lines = "";
  let texts = "";
  for (const p of placed) {
    const dir = p.right ? 1 : -1;
    const x2 = cx + dir * (r + 6);
    const room = p.right ? W - (x2 + 1.2) - 1 : x2 - 1.2 - 1;
    lines += `M${n(p.p0[0])} ${n(p.p0[1])}L${n(p.p1[0])} ${n(p.y)}H${n(x2)}`;
    texts += text(x2 + dir * 1.2, p.y + size * 0.35, clip(p.label, Math.floor(room / (size * 0.56))), { anchor: p.right ? "start" : "end" });
  }
  return stroke(lines, AXIS, 0.35) + g({ "font-size": size }, texts);
}

/** Text lines centred on a point, the first larger and bold, as a doughnut's centre label; or stacked just above it. */
function centreLabel(cx: number, cy: number, lines: string[], room: number, above: boolean, sizes = [4.4, 2.9]): string {
  if (!lines.length) return "";
  // Each line shrinks to fit the hole (to a floor), and is clipped only below that.
  const size = (i: number) => Math.max(i === 0 ? 3 : 2.3, Math.min(i === 0 ? sizes[0] : sizes[1], room / (Math.max(1, lines[i].length) * 0.56)));
  const height = lines.reduce((a, _, i) => a + size(i) * 1.15, 0);
  let y = above ? cy - height - 1 : cy - height / 2;
  let out = "";
  lines.forEach((l, i) => {
    y += size(i) * 1.15;
    const fit = Math.floor(room / (size(i) * 0.56));
    out += text(cx, y - size(i) * 0.22, clip(l, fit), { anchor: "middle", size: size(i), weight: i === 0 ? 600 : undefined, color: i === 0 ? INK : MUTED });
  });
  return out;
}

/** The angular range of a slice as SVG angles (clockwise), a0 < a1. */
interface Arc {
  a0: number;
  a1: number;
}

/** Bounding box of slices of the unit circle, with the hole (or the centre) included. */
function unitBox(arcs: Arc[], inner: number, ry: number) {
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const add = (x: number, y: number) => {
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y * ry);
    box.y1 = Math.max(box.y1, y * ry);
  };
  for (const a of arcs) {
    for (let k = 0; k <= 24; k++) {
      const t = a.a0 + ((a.a1 - a.a0) * k) / 24;
      add(Math.cos(t), Math.sin(t));
      if (inner > 0) add(inner * Math.cos(t), inner * Math.sin(t));
    }
    if (inner <= 0) add(0, 0);
  }
  return box;
}

/** The pixel offset in an annotation position such as "$canvasCenterY - 38". */
const offsetOf = (pos: unknown): number => Number(str(pos).replace(/\s+/g, "").match(/[+-]\d+(\.\d+)?$/)?.[0] ?? 0);

/** Centre-label lines: the chart's defaultCenterLabel, or annotation text pinned to the centre of the canvas. */
function centreLines(c: Raw, ds: Raw): string[] {
  const own = str(attr(c, "defaultCenterLabel"));
  if (own) return own.split(/\{br\}/i).map((s) => s.trim()).filter(Boolean);
  return list((ds.annotations as Raw | undefined)?.groups)
    .flatMap((grp) => list(grp.items))
    .filter((it) => str(it.type) === "text" && /canvasCenterX/i.test(str(it.x)))
    .sort((a, b) => offsetOf(a.y) - offsetOf(b.y))
    .map((it) => oneLine(it.text))
    .filter(Boolean);
}

export function pie(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const donut = meta.type.startsWith("doughnut");
  const is3d = meta.type.endsWith("3d");
  const rows = list(ds.data);
  const values = rows.map((d) => Math.max(0, num(d.value)));
  const total = values.reduce((a, b) => a + b, 0) || 1;
  // FusionCharts starts at startingAngle (degrees anticlockwise from three o'clock) and lays slices anticlockwise.
  const start = -rad(num(attr(c, "startingAngle")));
  let cum = 0;
  const parts = rows.map((d, i) => {
    const a1 = start - (cum / total) * TAU;
    cum += values[i];
    return {
      a0: start - (cum / total) * TAU,
      a1,
      color: paint(d.color, SERIES[i % SERIES.length]),
      hidden: str(d.alpha) === "0",
      sliced: str(attr(d, "isSliced")) === "1",
      pattern: flag(c, "usePattern", false) && Boolean(str(attr(d, "patternType"))),
      text: sliceText(d, values[i], total, c),
    };
  });
  const shown = parts.filter((p) => !p.hidden && p.a1 > p.a0);
  const hole = str(attr(c, "doughnutRadius"));
  const inner = donut ? (hole.endsWith("%") ? num(hole.slice(0, -1)) / 100 : 0.55) : 0;
  const ry = is3d ? Math.max(0.3, Math.min(1, (opt(attr(c, "pieYScale")) ?? 40) / 100)) : 1;
  const depthShare = is3d ? Math.min(0.3, (opt(attr(c, "pieSliceDepth")) ?? 15) / 150) : 0;

  // The visible part of the circle is sized to the card: a half doughnut gets the room of a whole one.
  const box = unitBox(shown, inner, ry);
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0 + depthShare;
  const r = Math.min(is3d ? 31 : 36, 25 * Math.sqrt(4 / (bw * bh)), 78 / bh, 76 / bw);
  const cx = W / 2 - (r * (box.x0 + box.x1)) / 2;
  const cy = 45.5 - (r * (box.y0 + box.y1 + depthShare)) / 2;
  const depth = depthShare * r;
  const r0 = inner * r;
  let out = "";

  if (is3d) {
    // The rim facing the viewer (SVG angles 0 to PI) and, through the hole, the far side of the inner wall.
    const wall = (rr: number, lo: number, hi: number) => {
      const [ax, ay] = [cx + rr * Math.cos(lo), cy + rr * ry * Math.sin(lo)];
      const [bx, by] = [cx + rr * Math.cos(hi), cy + rr * ry * Math.sin(hi)];
      return `M${n(ax)} ${n(ay)}A${n(rr)} ${n(rr * ry)} 0 0 1 ${n(bx)} ${n(by)}v${n(depth)}A${n(rr)} ${n(rr * ry)} 0 0 0 ${n(ax)} ${n(ay + depth)}z`;
    };
    for (const s of shown) {
      for (let k = -2; k <= 2; k++) {
        const lo = Math.max(s.a0, k * TAU);
        const hi = Math.min(s.a1, k * TAU + Math.PI);
        if (hi > lo) out += fill(wall(r, lo, hi), shade(s.color, -0.28));
        const ilo = Math.max(s.a0, k * TAU + Math.PI);
        const ihi = Math.min(s.a1, k * TAU + TAU);
        if (r0 > 0 && ihi > ilo) out += fill(wall(r0, ilo, ihi), shade(s.color, -0.42));
      }
    }
  }

  const slicing = (opt(attr(c, "slicingDistance")) ?? 15) * 0.2;
  let defs = "";
  shown.forEach((s, i) => {
    const mid = (s.a0 + s.a1) / 2;
    const dx = s.sliced ? Math.cos(mid) * slicing : 0;
    const dy = s.sliced ? Math.sin(mid) * slicing * ry : 0;
    const d = sector(cx + dx, cy + dy, r0, r, s.a0, s.a1, ry);
    const border = is3d ? {} : { stroke: SURFACE, "stroke-width": 0.5 };
    if (s.pattern) {
      // A hatched slice: its colour's tint crossed by diagonal lines, as the chart's line pattern.
      const id = `hatch-${meta.slug}-${i}`;
      defs += el(
        "pattern",
        { id, patternUnits: "userSpaceOnUse", width: 1.5, height: 1.5, patternTransform: "rotate(45)" },
        el("path", { d: "M0 0V1.5", stroke: s.color, "stroke-width": 0.55 }),
      );
      out += fill(d, s.color, 0.2) + fill(d, `url(#${id})`, undefined, border);
    } else out += fill(d, s.color, undefined, border);
  });
  if (defs) out = el("defs", {}, defs) + out;

  if (donut) {
    const above = box.y1 < 0.1;
    out += centreLabel(cx, cy, centreLines(c, ds), r0 * (above ? 1.7 : 1.75), above);
  }
  return (
    out +
    outsideLabels(
      cx,
      cy,
      r,
      shown.map((s) => ({ mid: (s.a0 + s.a1) / 2, label: s.text })),
      ry,
    )
  );
}

/** Labels right of a funnel or pyramid, each joined to its point on the shape. */
function sideLabels(anchors: { x: number; y: number; label: string }[], x: number, size = 3.3): string {
  const ys = spreadOut(
    anchors.map((a) => a.y),
    size + 1,
    4,
    86,
  );
  let lines = "";
  let texts = "";
  const fit = Math.floor((W - x - 2.5) / (size * 0.56));
  anchors.forEach((a, i) => {
    lines += `M${n(a.x + 1)} ${n(a.y)}L${n(x - 2.5)} ${n(ys[i])}H${n(x)}`;
    texts += text(x + 1.2, ys[i] + size * 0.35, clip(a.label, fit));
  });
  return stroke(lines, AXIS, 0.35) + g({ "font-size": size }, texts);
}

export function funnel(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const rows = list(ds.data);
  const total = rows.reduce((a, d) => a + num(d.value), 0) || 1;
  const data = rows.map((d, i) => ({ value: num(d.value), color: paint(d.color, SERIES[i % SERIES.length]), label: sliceText(d, num(d.value), total, c) }));
  const cx = 50;
  const top = 8;
  const bottom = 83;
  const wide = 74;
  const edge = { stroke: SURFACE, "stroke-width": 0.3 };
  let shapes = "";
  const anchors: { x: number; y: number; label: string }[] = [];
  if (meta.type === "pyramid") {
    // Apex at the top, each layer as tall as its share of the total.
    let y = top;
    data.forEach((d) => {
      const h = ((bottom - top) * d.value) / total;
      const w0 = (wide * (y - top)) / (bottom - top);
      const w1 = (wide * (y + h - top)) / (bottom - top);
      shapes += fill(poly([[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h], [cx - w1 / 2, y + h]], true), d.color, undefined, edge);
      anchors.push({ x: cx + (w0 + w1) / 4, y: y + h / 2, label: d.label });
      y += h;
    });
  } else {
    // A streamlined funnel, as FusionCharts draws one: the first value is the rim and every later value the width where
    // its stage ends (by the square root of the value), each stage as tall as the drop into it.
    const first = Math.max(...data.map((d) => d.value), 1e-9);
    const width = (v: number) => wide * Math.sqrt(Math.max(0, v) / first);
    const drops = data.slice(1).map((d, i) => data[i].value - d.value);
    const even = drops.some((d) => d <= 0);
    const span = drops.reduce((a, b) => a + b, 0);
    let y = top;
    if (data[0]) anchors.push({ x: cx + width(data[0].value) / 2, y: top, label: data[0].label });
    data.slice(1).forEach((d, i) => {
      const h = (bottom - top) * (even ? 1 / drops.length : drops[i] / span);
      const w0 = width(data[i].value);
      const w1 = width(d.value);
      shapes += fill(poly([[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h], [cx - w1 / 2, y + h]], true), d.color, undefined, edge);
      y += h;
      anchors.push({ x: cx + w1 / 2, y, label: d.label });
    });
    if (data.length === 1) shapes += fill(rect(cx - wide / 2, top, wide, bottom - top), data[0].color);
  }
  return shapes + sideLabels(anchors, cx + wide / 2 + 6);
}

/* Multi-level pie and sunburst */

interface Node {
  label: string;
  value: number;
  color: string;
  opacity?: number;
  children: Node[];
}

/** Multi-level pie and sunburst share the hierarchy; they differ only in where it comes from. */
function hierarchy(meta: ChartMeta, ds: Raw): Node {
  if (meta.type === "multilevelpie") {
    const walk = (k: Raw, color: string): Node => {
      const children = list(k.category).map((x, i) => walk(x, paint(x.color, SERIES[i % SERIES.length])));
      return {
        label: str(k.label),
        value: num(k.value) || children.reduce((a, ch) => a + ch.value, 0),
        color,
        opacity: k.alpha === undefined ? undefined : alpha(k, "alpha"),
        children,
      };
    };
    const root = list(ds.category)[0] ?? {};
    return walk(root, paint(root.color, AXIS));
  }
  const rows = list(ds.data);
  // Branches without a colour take the next palette colours; leaves without one take their branch's.
  const build = (id: string, color: string, top: boolean): Node => {
    const row = rows.find((r) => str(r.id) === id) ?? {};
    const children = rows.filter((r) => str(r.parent) === id).map((r, i) => build(str(r.id), paint(r.color, top ? SERIES[(i + 1) % SERIES.length] : color), false));
    return { label: str(row.name), value: children.length ? children.reduce((a, ch) => a + ch.value, 0) : num(row.value), color, children };
  };
  const root = rows.find((r) => !str(r.parent)) ?? {};
  // The root takes the first palette colour when the data gives it none, as FusionCharts does.
  return build(str(root.id ?? "root"), paint(root.color, SERIES[0]), true);
}

const depthOf = (node: Node): number => 1 + Math.max(0, ...node.children.map(depthOf));

/** A label inside a ring segment, when it fits there. */
function ringLabel(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, label: string, size: number, color: string): string {
  const mid = (a0 + a1) / 2;
  const rm = (r0 + r1) / 2;
  const w = textWidth(label, size);
  const across = Math.abs(Math.cos(mid)) * w + Math.abs(Math.sin(mid)) * size;
  const along = Math.abs(Math.sin(mid)) * w + Math.abs(Math.cos(mid)) * size;
  if (!label || across > r1 - r0 - 0.6 || along > (a1 - a0) * rm - 0.8) return "";
  const [x, y] = polar(cx, cy, rm, mid);
  return text(x, y + size * 0.35, label, { anchor: "middle", size, color });
}

export function rings(meta: ChartMeta, ds: Raw): string {
  const root = hierarchy(meta, ds);
  const cx = W / 2;
  const cy = 45;
  const step = 39 / depthOf(root);
  const border = { stroke: SURFACE, "stroke-width": 0.5 };
  let out = "";
  let names = "";
  const centre = onCard(root.color);
  out += fill(sector(cx, cy, 0, step, 0, TAU), centre.color, centre.opacity);
  // Each ring is laid anticlockwise from three o'clock, as FusionCharts draws both charts.
  const ring = (node: Node, from: number, to: number, level: number) => {
    let a = to;
    for (const child of node.children) {
      const a0 = a - ((to - from) * child.value) / (node.value || 1);
      const paintOf = onCard(child.color);
      const opacity = child.opacity ?? paintOf.opacity;
      const [r0, r1] = [step * level, step * (level + 1)];
      out += fill(sector(cx, cy, r0 + 0.25, r1, a0, a), paintOf.color, opacity, border);
      names += ringLabel(cx, cy, r0, r1, a0, a, oneLine(child.label), 2.6, (opacity ?? 1) < 0.7 ? INK : inkOn(child.color));
      ring(child, a0, a, level + 1);
      a = a0;
    }
  };
  root.value = root.children.reduce((a, b) => a + b.value, 0) || root.value;
  ring(root, -TAU, 0, 1);
  const lines = root.label.split(/\{br\}/i).map((s) => s.trim()).filter(Boolean);
  const pale = centre.opacity !== undefined || centre.color.startsWith("var");
  if (pale) names += centreLabel(cx, cy, lines, step * 1.8, false, [3, 2.6]);
  else names += text(cx, cy + 1.1, clip(oneLine(root.label), Math.floor((step * 1.8) / (3 * 0.56))), { anchor: "middle", size: 3, weight: 600, color: inkOn(root.color) });
  return out + names;
}

/* Radar */

export function radar(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const cats = labels(ds).map(oneLine);
  const count = Math.max(cats.length, ...list(ds.dataset).map((s) => list(s.data).length));
  const sets = list(ds.dataset).map((s, i) => ({
    name: str(s.seriesname),
    values: list(s.data).map((d) => num(d.value)),
    color: colour(s, "color", SERIES[i % SERIES.length]),
    legend: flag(s, "includeInLegend"),
  }));
  const keyed = sets.filter((s) => s.legend);
  const key = flag(c, "showLegend") && keyed.length > 1 ? legendRows(keyed.map((s) => ({ name: s.name, color: s.color }))) : { svg: "", top: 88 };
  const lo = opt(attr(c, "yAxisMinValue")) ?? 0;
  const max = Math.max(...sets.flatMap((s) => s.values));
  const hi = opt(attr(c, "yAxisMaxValue")) ?? max * 1.05;
  const cx = W / 2;
  const R = Math.min(30, (key.top - 4) / 2 - 4.5);
  const cy = (4 + key.top) / 2;
  // Spokes go anticlockwise from the top, as FusionCharts draws them.
  const angle = (i: number) => TOP - (TAU * i) / count;
  const scale = (v: number) => R * Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)));
  const divs = (opt(attr(c, "numDivLines")) ?? 4) + 1;
  let web = "";
  for (let k = 1; k <= divs; k++) {
    if (k === divs && !flag(c, "radarBorderAlpha")) continue;
    web += poly(
      Array.from({ length: count }, (_, i) => polar(cx, cy, (R * k) / divs, angle(i))),
      true,
    );
  }
  const spokes = flag(c, "radarSpikeAlpha") ? Array.from({ length: count }, (_, i) => poly([[cx, cy], polar(cx, cy, R, angle(i))])).join("") : "";
  let out = stroke(web + spokes, GRID, 0.35);
  const fillAlpha = alpha(c, "radarFillAlpha", alpha(c, "plotFillAlpha", 0.3));
  const border = flag(c, "showPlotBorder");
  const anchors = flag(c, "drawAnchors") && alpha(c, "anchorAlpha") > 0;
  for (const s of sets) {
    // Runs of points at one spot collapse to one, which keeps a rose of many spokes small.
    const pts: Pt[] = [];
    s.values.forEach((v, i) => {
      const p = polar(cx, cy, scale(v), angle(i));
      const last = pts[pts.length - 1];
      if (!last || Math.abs(last[0] - p[0]) > 0.05 || Math.abs(last[1] - p[1]) > 0.05) pts.push(p);
    });
    out += fill(poly(pts, true), s.color, Math.max(fillAlpha, border ? 0.12 : 0));
    if (border) out += stroke(poly(pts, true), s.color, 0.7, { "stroke-linejoin": "round" });
    if (anchors) out += points(pts, 0.75, s.color);
  }
  out += g(
    { "font-size": TICK },
    cats
      .map((label, i) => {
        if (!label) return "";
        const [x, y] = polar(cx, cy, R + 3.4, angle(i));
        const anchor = Math.abs(x - cx) < 1.5 ? "middle" : x > cx ? "start" : "end";
        return text(x, y + 1.3, label, { anchor });
      })
      .join(""),
  );
  return out + key.svg;
}

/* Chord */

export function chord(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const given = list(ds.nodes).map((d, i) => ({ label: str(d.label), color: paint(d.color, SERIES[i % SERIES.length]) }));
  const links = list(ds.links).map((l) => ({ from: str(l.from), to: str(l.to), value: num(l.value) }));
  // Nodes go round clockwise from the top, in the order the links first name them.
  const order: string[] = [];
  for (const l of links) for (const id of [l.from, l.to]) if (!order.includes(id)) order.push(id);
  for (const d of given) if (!order.includes(d.label)) order.push(d.label);
  const nodes = order.map((label, i) => given.find((d) => d.label === label) ?? { label, color: SERIES[i % SERIES.length] });
  const index = new Map(nodes.map((d, i) => [d.label, i]));
  const flow = (from: string, to: string) => links.filter((l) => l.from === from && l.to === to).reduce((a, l) => a + l.value, 0);
  // A node's arc is what flows into it. One ribbon joins each pair of nodes, as wide at each end as the flow into it.
  const inflow = nodes.map((d) => links.filter((l) => l.to === d.label).reduce((a, l) => a + l.value, 0));
  const total = inflow.reduce((a, b) => a + b, 0) || 1;
  const pad = rad(2);
  const cx = W / 2;
  const cy = 45;
  const R = 30;
  const thick = Math.max(2, Math.min(4.5, (opt(attr(c, "nodeThickness")) ?? 16) * 0.2));
  const span = TAU - pad * nodes.length;
  const arcs: { a0: number; a1: number; cursor: number }[] = [];
  let a = TOP;
  for (const f of inflow) {
    const a1 = a + (span * f) / total;
    arcs.push({ a0: a, a1, cursor: a });
    a = a1 + pad;
  }
  // A ribbon takes the colour of the node its first link flows into.
  const pairs: { a: string; b: string; color: string }[] = [];
  for (const l of links) {
    if (pairs.some((p) => (p.a === l.from && p.b === l.to) || (p.a === l.to && p.b === l.from))) continue;
    pairs.push({ a: l.from, b: l.to, color: nodes[index.get(l.to) ?? 0].color });
  }
  // Within a node, ribbon ends sit in the order of the nodes they lead to.
  const ends = new Map<string, [number, number]>();
  nodes.forEach((node, i) => {
    const partners = pairs
      .filter((p) => p.a === node.label || p.b === node.label)
      .map((p) => (p.a === node.label ? p.b : p.a))
      .sort((x, y) => (index.get(x) ?? 0) - (index.get(y) ?? 0));
    for (const other of partners) {
      const w = (span * flow(other, node.label)) / total;
      ends.set(`${node.label}>${other}`, [arcs[i].cursor, (arcs[i].cursor += w)]);
    }
  });
  const ri = R - 0.3;
  const at = (ang: number) => polar(cx, cy, ri, ang);
  let ribbons = "";
  for (const pr of pairs) {
    const [s0, s1] = ends.get(`${pr.a}>${pr.b}`) ?? [0, 0];
    const [t0, t1] = ends.get(`${pr.b}>${pr.a}`) ?? [0, 0];
    const [ax, ay] = at(s0);
    const [bx, by] = at(s1);
    const [ex, ey] = at(t0);
    const [fx, fy] = at(t1);
    const rr = n(ri);
    const d = `M${n(ax)} ${n(ay)}A${rr} ${rr} 0 0 1 ${n(bx)} ${n(by)}Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}A${rr} ${rr} 0 0 1 ${n(fx)} ${n(fy)}Q${n(cx)} ${n(cy)} ${n(ax)} ${n(ay)}z`;
    ribbons += fill(d, pr.color, alpha(c, "linkAlpha", 0.4));
  }
  let out = ribbons;
  arcs.forEach((arc, i) => (out += fill(sector(cx, cy, R, R + thick, arc.a0, arc.a1), nodes[i].color)));
  out += g(
    { "font-size": 3.3 },
    arcs
      .map((arc, i) => {
        const [x, y] = polar(cx, cy, R + thick + 2.6, (arc.a0 + arc.a1) / 2);
        return text(x, y + 1.2, nodes[i].label, { anchor: Math.abs(x - cx) < 4 ? "middle" : x > cx ? "start" : "end" });
      })
      .join(""),
  );
  return out;
}

/* Radial bar */

export function radialBar(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const data = list(ds.data).map((d, i) => ({ label: oneLine(d.label), value: num(d.value), color: paint(d.color, SERIES[i % SERIES.length]) }));
  const limit = opt(attr(c, "upperLimit")) ?? Math.max(...data.map((d) => d.value));
  const key = flag(c, "showLegend") ? legendRows(data.map((d) => ({ name: d.label, color: d.color, shape: "dot" }))) : { svg: "", top: 88 };
  const cx = W / 2;
  const outer = Math.min(34, (key.top - 6) / 2);
  const cy = 5 + outer;
  const share = (v: string, fallback: number) => (v.endsWith("%") ? num(v.slice(0, -1)) / 100 : fallback);
  const r0 = (outer * share(str(attr(c, "innerRadius")), 0.3)) / share(str(attr(c, "outerRadius")), 0.92);
  const band = (outer - r0) / Math.max(1, data.length);
  const gap = Math.min(band * 0.3, 1);
  // A full bar is three quarters of a turn clockwise from the top; the first bar is the innermost.
  const sweep = Math.PI * 1.5;
  let tracks = "";
  let bars = "";
  data.forEach((d, i) => {
    const a = r0 + band * i;
    const b = a + band - gap;
    tracks += sector(cx, cy, a, b, TOP, TOP + sweep);
    bars += fill(sector(cx, cy, a, b, TOP, TOP + (sweep * Math.max(0, Math.min(d.value, limit))) / (limit || 1)), d.color);
  });
  let ticks = "";
  for (let k = 0; k <= 4; k++) {
    const [x, y] = polar(cx, cy, outer + 2.4, TOP + (sweep * k) / 4);
    ticks += text(x, y + 1, fcValue((limit * k) / 4, c), { anchor: Math.abs(x - cx) < 1 ? "middle" : x > cx ? "start" : "end" });
  }
  return fill(tracks, GRID) + bars + g({ "font-size": 2.8 }, ticks) + key.svg;
}
