import type { ChartMeta } from "@/lib/catalog";
import {
  baseline,
  categoryLabelsX,
  categoryLabelsY,
  fmt,
  labelWidth,
  legend,
  linear,
  live,
  logTicks,
  scrollbarX,
  scrollbarY,
  ticks,
  title,
  TICK,
  valueAxisX,
  valueAxisY,
  zoomTools,
  type Box,
  type LegendItem,
  type Ticks,
  type Unit,
} from "@/lib/thumbs/frame";
import { labels, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AXIS,
  BRAND,
  CORAL,
  GRID,
  SERIES,
  clip,
  fill,
  markers,
  points,
  g,
  inkOn,
  n,
  poly,
  rect,
  shade,
  smooth,
  stroke,
  text,
  textWidth,
  vline,
  W,
  type Pt,
} from "@/lib/thumbs/svg";

type Kind = "column" | "line" | "area";

interface Series {
  name: string;
  values: (number | null)[];
  kind: Kind;
  color: string;
  secondary: boolean;
  /** Column series in the same group sit in one slot (stacked, or side by side for nested stacks). */
  group: number;
  smooth: boolean;
  step: boolean;
  drag: boolean;
  pointColors?: string[];
}

interface Zone {
  from: number;
  to: number;
  color: string;
  label: string;
}

interface Plan {
  title: string;
  cats: string[];
  series: Series[];
  legend: LegendItem[];
  horizontal: boolean;
  stacked: boolean;
  overlapped: boolean;
  d3: boolean;
  log: boolean;
  inverse: boolean;
  visible: number;
  live: boolean;
  zoom: boolean;
  unit: Unit;
  sUnit: Unit;
  pMin?: number;
  pMax?: number;
  sMin?: number;
  sMax?: number;
  zones: Zone[];
  values: "" | "inside" | "outside" | "sum";
  rotate: boolean;
  absolute: boolean;
}

const AREA = new Set([
  "area2d",
  "splinearea",
  "msarea",
  "mssplinearea",
  "stackedarea2d",
  "inversemsarea",
  "dragarea",
  "scrollarea2d",
  "realtimearea",
  "realtimestackedarea",
  "stackedarea2dlinedy",
]);

const LINE = new Set([
  "line",
  "spline",
  "msline",
  "msspline",
  "msstepline",
  "logmsline",
  "inversemsline",
  "dragline",
  "scrollline2d",
  "realtimeline",
  "realtimelinedy",
  "zoomline",
  "zoomlinedy",
  "mssplinedy",
]);

const HORIZONTAL = /bar(2d|3d)$/;

const kindOf = (renderAs: unknown, fallback: Kind): Kind => {
  const r = str(renderAs).toLowerCase();
  if (r === "line" || r === "spline") return "line";
  if (r === "area") return "area";
  if (r === "column") return "column";
  return fallback;
};

function plan(meta: ChartMeta, ds: Raw): Plan {
  const t = meta.type;
  const c = (ds.chart ?? {}) as Raw;
  const fallback: Kind = AREA.has(t) ? "area" : LINE.has(t) ? "line" : "column";
  const stacked = t.includes("stacked");
  const spline = t.includes("spline");
  const drag = t.startsWith("drag");
  const series: Series[] = [];
  const legendItems: LegendItem[] = [];
  let palette = 0;
  let groups = 0;
  let nestedStacks = false;
  const next = () => SERIES[palette++ % SERIES.length];
  const make = (set: Raw, kind: Kind, extra: Partial<Series>): Series => ({
    name: str(set.seriesname),
    values: list(set.data).map((d) => (d.value === undefined || d.value === "" ? null : num(d.value))),
    kind,
    color: BRAND,
    secondary: false,
    group: 0,
    smooth: spline,
    step: t === "msstepline",
    drag: drag && str(set.allowDrag) === "1",
    ...extra,
  });

  let cats: string[];
  if (Array.isArray(ds.data)) {
    const data = list(ds.data).filter((d) => d.value !== undefined);
    cats = data.map((d) => str(d.label));
    const own = data.some((d) => d.color);
    series.push({ ...make({ data }, fallback, {}), pointColors: own ? data.map((d) => paint(d.color, BRAND)) : undefined });
  } else {
    cats = labels(ds);
    for (const set of list(ds.dataset)) {
      const nested = list(set.dataset);
      if (nested.length) {
        const base = next();
        nested.forEach((child, k) => series.push(make(child, "column", { group: groups, color: k ? shade(base, 0.45) : base })));
        legendItems.push({ name: str(nested[0].seriesname).replace(/\s*\(.*\)$/, ""), color: base });
        groups += 1;
        nestedStacks = true;
        continue;
      }
      const kind = kindOf(set.renderAs, fallback);
      const color = set.color ? paint(set.color, next()) : next();
      const group = kind === "column" ? (stacked ? 0 : groups++) : 0;
      const s = make(set, kind, { group, color, secondary: str(set.parentYAxis).toUpperCase() === "S" });
      series.push(s);
      legendItems.push({ name: s.name, color, shape: kind === "line" ? "line" : "box" });
    }
    for (const set of list(ds.lineset)) {
      const color = next();
      series.push(make(set, "line", { secondary: true, color }));
      legendItems.push({ name: str(set.seriesname), color, shape: "line" });
    }
  }

  const pareto = t.startsWith("pareto");
  if (pareto) {
    const order = series[0].values.map((v, i) => [v ?? 0, i] as const).sort((a, b) => b[0] - a[0]);
    cats = order.map(([, i]) => cats[i]);
    series[0].values = order.map(([v]) => v);
    const total = order.reduce((a, [v]) => a + v, 0);
    let run = 0;
    series.push({ ...make({}, "line", { secondary: true, color: CORAL, smooth: false }), values: order.map(([v]) => ((run += v) / total) * 100) });
  }

  const zones = list(list(ds.trendlines)[0]?.line)
    .filter((l) => str(l.isTrendZone) === "1")
    .map((l) => ({ from: num(l.startValue), to: num(l.endValue), color: paint(l.color, BRAND), label: str(l.displayValue) }));

  const showValues = str(c.showValues) === "1";
  return {
    title: meta.title,
    cats: t.startsWith("realtime") ? cats.map(() => "") : cats,
    series,
    legend: legendItems,
    horizontal: HORIZONTAL.test(t),
    stacked,
    overlapped: t.startsWith("overlapped"),
    d3: t.includes("3d"),
    log: t.startsWith("log"),
    inverse: t.startsWith("inverse"),
    visible: opt(c.numVisiblePlot) ?? cats.length,
    live: t.startsWith("realtime"),
    zoom: t.startsWith("zoomline"),
    unit: { pre: str(c.numberPrefix), suf: str(c.numberSuffix) },
    sUnit: pareto ? { suf: "%" } : { pre: str(c.sNumberPrefix), suf: str(c.sNumberSuffix) },
    pMin: opt(c.yAxisMinValue),
    pMax: opt(c.yAxisMaxValue),
    sMin: pareto ? 0 : opt(c.sYAxisMinValue),
    sMax: pareto ? 100 : opt(c.sYAxisMaxValue),
    zones,
    // Totals on nested stacks would crowd a thumbnail, so only plain stacks show them.
    values: showValues ? (str(c.placeValuesInside) === "1" ? "inside" : "outside") : str(c.showSum) === "1" && !nestedStacks ? "sum" : "",
    rotate: str(c.labelDisplay) === "rotate" && !t.startsWith("realtime"),
    absolute: series.some((s) => s.values.some((v) => (v ?? 0) < 0)) && series.some((s) => s.values.some((v) => (v ?? 0) > 0)) && series.length > 1,
  };
}

/** Value range a set of series needs, stacking columns and areas where the chart stacks. */
function extent(list: Series[], p: Plan, count: number): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  const pos = new Map<string, number>();
  const neg = new Map<string, number>();
  for (const s of list) {
    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v === null || v === undefined) continue;
      if (p.stacked && s.kind !== "line") {
        const key = `${s.kind}${s.group}:${i}`;
        const m = v >= 0 ? pos : neg;
        const total = (m.get(key) ?? 0) + v;
        m.set(key, total);
        lo = Math.min(lo, total);
        hi = Math.max(hi, total);
      } else {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  }
  return [lo, hi];
}

/** Secondary ticks lined up with the primary gridlines. */
function aligned(min: number, max: number, intervals: number, fixedMin?: number, fixedMax?: number): Ticks {
  const lo0 = fixedMin ?? Math.min(0, min);
  const hi0 = fixedMax ?? max;
  const raw = (hi0 - lo0) / intervals || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const nice = [1, 2, 2.5, 5, 10, 20];
  let step = mag;
  if (fixedMin !== undefined && fixedMax !== undefined && nice.some((f) => Math.abs(f * mag - raw) < 1e-9)) step = raw;
  else
    for (const f of nice) {
      step = f * mag;
      if (Math.floor(lo0 / step) * step + step * intervals >= hi0 - 1e-9) break;
    }
  const lo = Math.floor(lo0 / step + 1e-9) * step;
  return { lo, hi: lo + step * intervals, values: Array.from({ length: intervals + 1 }, (_, i) => Math.round((lo + step * i) * 1e6) / 1e6) };
}

function primaryTicks(p: Plan, min: number, max: number): Ticks {
  if (p.log) return logTicks(min, max);
  if (p.pMin !== undefined && p.pMax !== undefined) return ticks(p.pMin, p.pMax, 5);
  return ticks(Math.min(p.pMin ?? 0, min), Math.max(p.pMax ?? max, max));
}

/** 3D faces for a column or bar: the right side and the top, shaded from the front colour. */
function faces(x: number, y: number, w: number, h: number, depth: number): [string, string] {
  const e = depth * 0.7;
  const side = `M${n(x + w)} ${n(y)}l${n(depth)} ${n(-e)}v${n(h)}l${n(-depth)} ${n(e)}z`;
  const top = `M${n(x)} ${n(y)}l${n(depth)} ${n(-e)}h${n(w)}l${n(-depth)} ${n(e)}z`;
  return [side, top];
}

const stepPath = (pts: Pt[]): string => (pts.length ? `M${n(pts[0][0])} ${n(pts[0][1])}${pts.slice(1).map(([x, y]) => `H${n(x)}V${n(y)}`).join("")}` : "");

export function cartesian(meta: ChartMeta, ds: Raw): string {
  return draw(plan(meta, ds));
}

function draw(p: Plan): string {
  const count = Math.min(p.visible, p.cats.length || p.series[0]?.values.length || 0);
  const total = p.cats.length || count;
  const scroll = count < total;
  const prim = p.series.filter((s) => !s.secondary);
  const sec = p.series.filter((s) => s.secondary);

  const [pmin, pmax] = extent(prim, p, count);
  const pt = primaryTicks(p, pmin, pmax);
  const [smin, smax] = sec.length ? extent(sec, p, count) : [0, 1];
  const st = aligned(smin, smax, pt.values.length - 1, p.sMin, p.sMax);

  const hasLegend = p.legend.length > 1;
  const y1 = 78 - (hasLegend ? 7 : 0) - (scroll && !p.horizontal ? 4 : 0) - (p.rotate ? 12 : 0);
  const leftw = p.horizontal ? Math.max(...p.cats.slice(0, count).map((c) => textWidth(c, TICK))) : labelWidth(pt, p.unit);
  const zoneW = p.zones.length ? Math.max(...p.zones.map((z) => textWidth(z.label, 3))) + 9 : 0;
  const rightw = sec.length ? labelWidth(st, p.sUnit) + 9.5 : p.horizontal && scroll ? 11 : Math.max(7, zoneW);
  const box: Box = { x0: Math.max(16, 9.5 + leftw), x1: W - rightw, y0: 16, y1 };

  const along = p.horizontal ? [box.y0, box.y1] : [box.x0, box.x1];
  const band = (along[1] - along[0]) / count;
  const at = (i: number) => along[0] + band * (i + 0.5);
  const scale = p.horizontal ? linear(pt, box.x0, box.x1, p.log) : p.inverse ? linear(pt, box.y0, box.y1, p.log) : linear(pt, box.y1, box.y0, p.log);
  const sScale = linear(st, box.y1, box.y0);
  const zero = p.log ? pt.lo : Math.min(Math.max(0, pt.lo), pt.hi);

  let back = "";
  let marks = "";
  let front = "";

  // Axes and grid
  if (p.horizontal) {
    back += valueAxisX(box, pt, scale, p.unit, p.absolute);
    back += categoryLabelsY(box, p.cats.slice(0, count), at);
  } else {
    back += valueAxisY(box, pt, scale, p.unit);
    if (sec.length) back += valueAxisY(box, st, sScale, p.sUnit, "right", false);
    if (p.live) {
      const last = count - 1;
      back += g({ "font-size": TICK, "text-anchor": "middle" }, [1, 6, 11].filter((i) => i <= last).map((i) => text(at(i), box.y1 + 5, i === last ? "now" : `-${(last - i) * 2}s`)).join(""));
    } else {
      back += categoryLabelsX(box, p.cats.slice(0, count).map((c) => (p.rotate ? clip(c, 11) : c)), at, { rotate: p.rotate });
    }
  }

  // Trend zones, labelled outside the plot on the right like the chart's own displayValue.
  let labelY = -Infinity;
  for (const z of [...p.zones].sort((a, b) => b.to - a.to)) {
    const a = scale(z.to);
    const b = scale(z.from);
    back += fill(rect(box.x0, a, box.x1 - box.x0, b - a), z.color, 0.2);
    labelY = Math.max((a + b) / 2 + 1.1, labelY + 3.8);
    back += text(box.x1 + 2, labelY, z.label, { size: 3 });
  }

  // Areas, back to front so the first series sits underneath
  const areaBase = new Map<number, number>();
  for (const s of p.series.filter((x) => x.kind === "area")) {
    const sc = s.secondary ? sScale : scale;
    const upper: Pt[] = [];
    const lower: Pt[] = [];
    for (let i = 0; i < count; i++) {
      const v = s.values[i] ?? 0;
      const from = p.stacked ? (areaBase.get(i) ?? 0) : zero;
      const to = p.stacked ? from + v : v;
      if (p.stacked) areaBase.set(i, to);
      upper.push([at(i), sc(to)]);
      lower.push([at(i), sc(from)]);
    }
    const curve = (pts: Pt[]) => (s.smooth ? smooth(pts) : poly(pts));
    const d = `${curve(upper)}${curve(lower.reverse()).replace(/^M/, "L")}z`;
    marks += fill(d, s.color, p.stacked ? 0.78 : 0.3);
    marks += stroke(curve(upper), s.color, p.stacked ? 0.5 : 0.75, { "stroke-linejoin": "round", "stroke-dasharray": s.drag ? "1.6 1" : undefined });
    if (s.drag) front += markers(upper, 1.3, s.color);
    if (p.live) front += points([upper[upper.length - 1]], 1.2, s.color);
  }

  // Columns and bars
  const columns = p.series.filter((s) => s.kind === "column");
  const slots = p.overlapped ? 1 : Math.max(1, ...columns.map((s) => s.group + 1));
  const groupW = band * (slots > 1 ? 0.74 : p.overlapped ? 0.62 : count > 8 ? 0.6 : 0.5);
  const colW = groupW / slots;
  const gap = slots > 1 ? Math.min(0.7, colW * 0.14) : 0;
  /** Outer edge of each stack (per category and slot), for the total above it. */
  const stackEdge = new Map<string, { i: number; slot: number; edge: number }>();
  const pos = new Map<string, number>();
  const neg = new Map<string, number>();
  columns.forEach((s, k) => {
    const sc = s.secondary ? sScale : scale;
    const byColor = new Map<string, string>();
    let side = "";
    let top = "";
    let handles = "";
    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v === null || v === undefined) continue;
      const key = `${s.group}:${i}`;
      const m = v >= 0 ? pos : neg;
      const from = p.stacked ? (m.get(key) ?? 0) : 0;
      const to = from + v;
      if (p.stacked) m.set(key, to);
      const a = sc(p.log && from === 0 ? pt.lo : from);
      const b = sc(to);
      let offset = -groupW / 2 + s.group * colW + gap / 2;
      let width = colW - gap;
      if (p.overlapped) {
        offset = k === 0 ? -groupW / 2 : -groupW * 0.29;
        width = k === 0 ? groupW : groupW * 0.58;
      }
      const lo = Math.min(a, b);
      const len = Math.abs(a - b);
      const [x, y, w, h] = p.horizontal ? [lo, at(i) + offset, len, width] : [at(i) + offset, lo, width, len];
      const color = s.pointColors?.[i] ?? s.color;
      byColor.set(color, (byColor.get(color) ?? "") + rect(x, y, w, h));
      if (p.d3) {
        const [sd, tp] = faces(x, y, w, h, Math.min(2.2, width * 0.42));
        side += sd;
        top += tp;
      }
      if (s.drag) handles += rect(x + w * 0.2, y - 0.5, w * 0.6, 1);
      if (p.stacked) {
        const prev = stackEdge.get(key)?.edge;
        const edge = p.horizontal ? Math.max(prev ?? -Infinity, x + w) : Math.min(prev ?? Infinity, y);
        stackEdge.set(key, { i, slot: s.group, edge });
      }
      if (p.values === "inside" && !p.horizontal && h > 6) front += text(x + w / 2, y + 4.4, fmt(v, p.unit), { anchor: "middle", size: 3.1, weight: 600, color: inkOn(color) });
      if (p.values === "outside") front += text(x + w / 2, v >= 0 ? y - 1.4 : y + h + 3.8, fmt(v, p.unit), { anchor: "middle", size: 3.1 });
    }
    for (const [color, d] of byColor) marks += fill(d, color, s.drag ? 0.45 : p.overlapped && k === 0 ? 0.35 : undefined);
    if (p.d3) marks += fill(side, shade(s.color, -0.32)) + fill(top, shade(s.color, 0.3));
    if (handles) marks += fill(handles, s.color);
  });
  if (p.values === "sum" && p.stacked) {
    for (const { i, slot, edge } of stackEdge.values()) {
      const sum = columns.filter((s) => s.group === slot).reduce((a, s) => a + (s.values[i] ?? 0), 0);
      const mid = at(i) - groupW / 2 + slot * colW + colW / 2;
      front += p.horizontal
        ? text(edge + 1.5, mid + 1.1, fmt(sum, p.unit), { size: 2.9 })
        : text(mid, edge - (p.d3 ? 2.6 : 1.3), fmt(sum, p.unit), { anchor: "middle", size: 2.9 });
    }
  }

  // Lines
  for (const s of p.series.filter((x) => x.kind === "line")) {
    const sc = s.secondary ? sScale : scale;
    const pts: Pt[] = [];
    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v !== null && v !== undefined) pts.push([at(i), sc(v)]);
    }
    const d = s.step ? stepPath(pts) : s.smooth ? smooth(pts) : poly(pts);
    front += stroke(d, s.color, 0.9, { "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": s.drag ? "1.8 1.1" : undefined });
    if (p.live) front += points([pts[pts.length - 1]], 1.3, s.color);
    else if (pts.length <= 12) front += markers(pts, s.drag ? 1.35 : 1, s.color);
  }

  const drag = p.series.find((s) => s.drag);
  if (drag) {
    const i = Math.min(3, count - 1);
    const v = drag.values[i] ?? 0;
    const x = at(i);
    const y = scale(v) - 4.2;
    front += fill(`M${n(x)} ${n(y - 2.6)}l1.3 1.6h-2.6zM${n(x)} ${n(y + 2.6)}l1.3 -1.6h-2.6z`, drag.color) + stroke(vline(x, y - 1.2, y + 1.2), drag.color, 0.45);
  }

  // Axis line on zero, then chrome
  let chrome = p.horizontal ? stroke(vline(scale(zero), box.y0, box.y1), AXIS, 0.45) : baseline(box, p.inverse ? box.y0 : scale(zero));
  if (scroll) chrome += p.horizontal ? scrollbarY(box, box.x1 + 3, count / total) : scrollbarX(box, box.y1 + 8.4, count / total);
  if (p.zoom) {
    const a = at(Math.round(count * 0.55));
    const b = at(Math.round(count * 0.8));
    chrome += fill(rect(a, box.y0, b - a, box.y1 - box.y0), BRAND, 0.08) + stroke(`${vline(a, box.y0, box.y1)}${vline(b, box.y0, box.y1)}`, BRAND, 0.4, { "stroke-dasharray": "1 0.8" });
    chrome += zoomTools();
  }
  if (p.live) chrome += live();

  return `${title(p.title)}${back}${marks}${chrome}${front}${legend(p.legend)}`;
}

/** Multi-axis line: one line per axis, each axis with its own tick column. */
export function multiAxis(meta: ChartMeta, ds: Raw): string {
  const cats = labels(ds);
  const axes = list(ds.axis).map((a, i) => {
    const set = list(a.dataset)[0] ?? {};
    const values = list(set.data).map((d) => num(d.value));
    return {
      name: str(set.seriesname),
      values,
      color: SERIES[i],
      left: str(a.axisOnLeft) !== "0",
      unit: { pre: str(a.numberPrefix), suf: str(a.numberSuffix) },
    };
  });
  const prepared = axes.map((a) => ({ ...a, t: ticks(Math.min(0, ...a.values), Math.max(...a.values)) }));
  const width = (a: (typeof prepared)[number]) => labelWidth(a.t, a.unit) + 6;
  const leftCols = prepared.filter((a) => a.left);
  const rightCols = prepared.filter((a) => !a.left);
  const box: Box = {
    x0: 6 + leftCols.reduce((s, a) => s + width(a), 0),
    x1: W - 6 - rightCols.reduce((s, a) => s + width(a), 0),
    y0: 16,
    y1: 71,
  };
  const band = (box.x1 - box.x0) / cats.length;
  const at = (i: number) => box.x0 + band * (i + 0.5);
  let out = title(meta.title);
  let edge = box.x0;
  let redge = box.x1;
  prepared.forEach((a, k) => {
    const sc = linear(a.t, box.y1, box.y0);
    const ref = a.t.values.length - 1;
    if (k === 0) out += stroke(a.t.values.map((v) => `M${n(box.x0)} ${n(sc(v))}H${n(box.x1)}`).join(""), GRID, 0.35);
    const x = a.left ? edge : redge;
    out += stroke(vline(x, box.y0, box.y1), a.color, 0.5);
    out += g(
      { "font-size": TICK },
      a.t.values
        .filter((_, i) => i % (ref > 4 ? 2 : 1) === 0)
        .map((v) => text(a.left ? x - 1.8 : x + 1.8, sc(v) + 1.2, fmt(v, a.unit), { anchor: a.left ? "end" : "start" }))
        .join(""),
    );
    if (a.left) edge -= width(a);
    else redge += width(a);
    const pts = a.values.map((v, i) => [at(i), sc(v)] as Pt);
    out += stroke(poly(pts), a.color, 0.9, { "stroke-linejoin": "round" });
    out += markers(pts, 1, a.color);
  });
  out += baseline(box);
  out += categoryLabelsX(box, cats, at);
  return out + legend(axes.map((a) => ({ name: a.name, color: a.color, shape: "line" as const })));
}

/** Marimekko: each column is as wide as its category total and split into shares that add up to 100%. */
export function marimekko(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const cats = labels(ds);
  const sets = list(ds.dataset).map((s, i) => ({ name: str(s.seriesname), color: SERIES[i % SERIES.length], values: list(s.data).map((d) => num(d.value)) }));
  const totals = cats.map((_, i) => sets.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const sum = totals.reduce((a, b) => a + b, 0);
  const pt: Ticks = { lo: 0, hi: 100, values: [0, 25, 50, 75, 100] };
  const box: Box = { x0: 9.5 + labelWidth(pt, { suf: "%" }), x1: W - 7, y0: 16, y1: 71 };
  const y = linear(pt, box.y1, box.y0);
  const width = box.x1 - box.x0;
  const paths = sets.map(() => "");
  let x = box.x0;
  let labelsOut = "";
  let sums = "";
  cats.forEach((cat, i) => {
    const w = (width * totals[i]) / sum;
    let acc = 0;
    sets.forEach((s, k) => {
      const share = (100 * (s.values[i] ?? 0)) / totals[i];
      paths[k] += rect(x + 0.35, y(acc + share), w - 0.7, y(acc) - y(acc + share));
      acc += share;
    });
    labelsOut += text(x + w / 2, box.y1 + 5, cat, { anchor: "middle" });
    sums += text(x + w / 2, box.y0 - 1.6, fmt(totals[i], { pre: str(c.numberPrefix) }), { anchor: "middle", size: 2.9 });
    x += w;
  });
  return (
    title(meta.title) +
    valueAxisY(box, pt, y, { suf: "%" }) +
    paths.map((d, k) => fill(d, sets[k].color)).join("") +
    baseline(box) +
    g({ "font-size": TICK }, labelsOut) +
    sums +
    legend(sets.map((s) => ({ name: s.name, color: s.color })))
  );
}
