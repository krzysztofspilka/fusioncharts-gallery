import type { ChartMeta } from "@/lib/catalog";
import {
  baseline,
  categoryLabelsX,
  categoryLabelsY,
  fmt,
  labelWidth,
  legend,
  legendRows,
  linear,
  live,
  logTicks,
  scrollbarX,
  scrollbarY,
  ticks,
  TICK,
  unitOf,
  valueAxisX,
  valueAxisY,
  zoomTools,
  type Box,
  type LegendItem,
  type Ticks,
  type Unit,
} from "@/lib/thumbs/frame";
import { attr, inLegend, isHidden, isVLine, labels, labelText, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AXIS,
  BRAND,
  DIM,
  GRID,
  INK,
  SERIES,
  SURFACE,
  clip,
  fill,
  points,
  g,
  hline,
  inkOn,
  isTextColour,
  luminance,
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

/** FusionCharts pixels to thumbnail units: a demo chart is about 800 px wide, a tile 160 units. */
const K = 0.2;

type Kind = "column" | "line" | "area";

interface Anchor {
  r: number;
  color: string;
}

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
  /** A helper series (see `isHidden`): it stacks, but nothing of it is drawn. */
  hidden: boolean;
  /** Fill opacity, 0 to 1. */
  alpha: number;
  /** Line width in tile units; 0 when the chart draws no line (`lineThickness` 0, anchors only). */
  line: number;
  dashed: boolean;
  pointColors?: (string | undefined)[];
  pointAlpha?: (number | undefined)[];
  border?: { color: string; width: number };
  pattern?: string;
  anchors: (Anchor | null)[];
  /** Per point: the value label to show (its `displayValue`, or "" for the formatted value), or null for none. */
  shown: (string | null)[];
}

interface Zone {
  from: number;
  to: number;
  color: string;
  label: string;
}

interface Trend {
  from: number;
  to: number;
  color: string;
  label: string;
  dashed: boolean;
  right: boolean;
  secondary: boolean;
  width: number;
}

/** A vertical line between categories: `at` is a fractional category index. */
interface VLine {
  at: number;
  color: string;
  label: string;
  dashed: boolean;
}

interface Plan {
  cats: string[];
  series: Series[];
  legend: LegendItem[];
  showLegend: boolean;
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
  axisUnit: Unit;
  sAxisUnit: Unit;
  pMin?: number;
  pMax?: number;
  sMin?: number;
  sMax?: number;
  /** Intervals between gridlines when the chart fixes them (`numDivLines` with `adjustDiv` 0). */
  divs?: number;
  adaptive: boolean;
  zones: Zone[];
  trends: Trend[];
  vlines: VLine[];
  notes: Raw[];
  inside: boolean;
  valueColor?: string;
  sums: boolean;
  tight: boolean;
  space?: number;
  maxCol?: number;
  rotate: boolean;
  labelStep?: number;
  absolute: boolean;
  yLabels: boolean;
  grid: boolean;
  limits: boolean;
  connect: boolean;
  /** Canvas padding left and right, in tile units, for charts whose first and last points sit on the plot edges. */
  pad: [number, number];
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

/** Types the nova theme fills at 70% (its `overlapFillAlpha`) unless the chart sets `plotFillAlpha`. */
const OVERLAP = new Set([
  "msarea",
  "mssplinearea",
  "scrollarea2d",
  "realtimearea",
  "inversemsarea",
  "mscombi2d",
  "mscombidy2d",
  "mscombi3d",
  "mscombidy3d",
  "scrollcombi2d",
  "scrollcombidy2d",
]);

const HORIZONTAL = /bar(2d|3d)$/;

const kindOf = (renderAs: unknown, fallback: Kind): Kind => {
  const r = str(renderAs).toLowerCase();
  if (r === "line" || r === "spline") return "line";
  if (r === "area") return "area";
  if (r === "column") return "column";
  return fallback;
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** A colour for marks on the page: the chart's white becomes the surface and its near-black the ink, so both themes read. */
function onPage(c: unknown, fallback: string): string {
  const hex = paint(c, "");
  if (!hex) return fallback;
  if (/^#f{6}$/i.test(hex)) return SURFACE;
  return luminance(hex) < 0.06 && isTextColour(hex) ? INK : hex;
}

function plan(meta: ChartMeta, ds: Raw): Plan {
  const t = meta.type;
  const c = (ds.chart ?? {}) as Raw;
  const fallback: Kind = AREA.has(t) ? "area" : LINE.has(t) ? "line" : "column";
  const stacked = t.includes("stacked");
  const spline = t.includes("spline");
  const drag = t.startsWith("drag");
  const unit = unitOf(c);
  const sUnit = unitOf(c, true);
  const userPalette = str(c.paletteColors)
    .split(",")
    .map((x) => paint(x.trim(), ""))
    .filter(Boolean);
  const palette = userPalette.length ? userPalette : SERIES;
  const series: Series[] = [];
  const legendItems: LegendItem[] = [];
  let used = 0;
  let groups = 0;
  const next = () => palette[used++ % palette.length];
  const chartAlpha = opt(c.plotFillAlpha) ?? (OVERLAP.has(t) ? 70 : 100);
  // The nova theme hides anchors until hover, unless the chart asks for them (`drawAnchors` 1) or sets their alpha.
  const anchorAlpha = drag || str(c.drawAnchors) === "1" ? 100 : 0;

  const make = (set: Raw, kind: Kind, extra: Partial<Series> & { color: string }): Series => {
    const data = list(set.data);
    const color = extra.color;
    const pick = (d: Raw, name: string): unknown => attr(d, name) ?? attr(set, name) ?? attr(c, name);
    const anchorOf = (d: Raw): Anchor | null => {
      if (kind === "column" || d.value === undefined || d.value === "" || str(pick(d, "drawAnchors")) === "0") return null;
      if (num(pick(d, "anchorAlpha") ?? anchorAlpha) <= 0) return null;
      return { r: clamp(num(pick(d, "anchorRadius") ?? 3) * 0.22, 0.7, 1.9), color: paint(pick(d, "anchorBgColor"), color) };
    };
    const showSet = str(attr(set, "showValues") ?? c.showValues) === "1";
    const pattern = str(c.usePattern) === "1" && kind === "column" ? str(attr(set, "patternType")) || undefined : undefined;
    const borderOn =
      (str(attr(set, "showPlotBorder") ?? c.showPlotBorder) === "1" || Boolean(pattern)) && num(attr(set, "plotBorderAlpha") ?? c.plotBorderAlpha ?? 100) > 0;
    const borderWidth = clamp(num(attr(set, "plotBorderThickness") ?? c.plotBorderThickness ?? 1) * 0.25, 0.25, 0.6);
    return {
      name: str(set.seriesname),
      values: data.map((d) => (d.value === undefined || d.value === "" ? null : num(d.value))),
      kind,
      secondary: false,
      group: 0,
      smooth: spline || str(set.renderAs).toLowerCase() === "spline",
      step: t === "msstepline",
      drag: drag && str(set.allowDrag) === "1",
      hidden: isHidden(set),
      // Fill opacity; a line keeps full strength unless the series itself sets `alpha`.
      alpha: (pattern ? num(attr(set, "patternBgAlpha") ?? 30) : (opt(attr(set, "alpha")) ?? (kind === "line" ? 100 : chartAlpha))) / 100,
      line: num(attr(set, "lineThickness") ?? c.lineThickness ?? 2.5) * 0.36,
      dashed: str(attr(set, "dashed")) === "1",
      pointColors: kind === "column" && data.some((d) => d.color) ? data.map((d) => (d.color ? paint(d.color, color) : undefined)) : undefined,
      pointAlpha: data.some((d) => d.alpha !== undefined) ? data.map((d) => (d.alpha === undefined ? undefined : num(d.alpha) / 100)) : undefined,
      border: borderOn ? { color: onPage(attr(set, "plotBorderColor") ?? c.plotBorderColor, SURFACE), width: borderWidth } : undefined,
      pattern,
      anchors: data.map(anchorOf),
      shown: data.map((d) => (str(d.showValue) === "0" || !(showSet || str(d.showValue) === "1") ? null : str(d.displayValue))),
      ...extra,
    };
  };

  let cats: string[];
  const vlines: VLine[] = [];
  /** Entries other than vertical lines; each line is kept at its place between the entries around it. */
  const withoutLines = (entries: Raw[]): Raw[] => {
    const kept: Raw[] = [];
    for (const d of entries) {
      if (isVLine(d)) vlines.push({ at: kept.length - 1 + num(d.linePosition ?? 0.5), color: onPage(d.color, DIM), label: str(d.label), dashed: str(d.dashed) === "1" });
      else kept.push(d);
    }
    return kept;
  };
  if (Array.isArray(ds.data)) {
    // A single series, with any vertical lines listed among its points.
    const data = withoutLines(list(ds.data));
    cats = data.map((d) => labelText(d.label));
    // Columns coloured point by point, as the live chart draws them: their own colours, or the chart's palette (the
    // nova theme gives a single series one colour unless the chart sets a palette).
    const own = data.some((d) => d.color);
    const pointColors =
      fallback !== "column" ? undefined : own ? data.map((d) => paint(d.color, palette[0])) : userPalette.length > 1 ? data.map((_, i) => userPalette[i % userPalette.length]) : undefined;
    series.push({ ...make({ data }, fallback, { color: paint(c.lineColor, palette[0]) }), pointColors });
  } else {
    // Categories, with any vertical lines listed among them.
    // A category the chart hides with showLabel 0 stays unnamed on the tile too.
    cats = withoutLines(list(list(ds.categories)[0]?.category)).map((d) => (str(attr(d, "showLabel")) === "0" ? "" : labelText(d.label)));
    for (const set of list(ds.dataset)) {
      const nested = list(set.dataset);
      if (nested.length) {
        for (const child of nested) {
          const color = paint(child.color, next());
          series.push(make(child, "column", { group: groups, color }));
          if (inLegend(child)) legendItems.push({ name: str(child.seriesname), color });
        }
        groups += 1;
        continue;
      }
      const kind = kindOf(set.renderAs, fallback);
      const color = paint(set.color, next());
      const group = kind === "column" ? (stacked ? 0 : groups++) : 0;
      const s = make(set, kind, { group, color, secondary: str(set.parentYAxis).toUpperCase() === "S" });
      series.push(s);
      // An anchors-only line (`lineThickness` 0) is keyed by a dot, as the chart's legend shows it.
      const shape = kind !== "line" ? "box" : s.line > 0 ? "line" : "dot";
      if (inLegend(set)) legendItems.push({ name: s.name, color, shape });
    }
    for (const set of list(ds.lineset)) {
      const color = paint(set.color, next());
      series.push(make(set, "line", { secondary: true, color }));
      if (inLegend(set)) legendItems.push({ name: str(set.seriesname), color, shape: "line" });
    }
  }
  // Line keys only where lines share a chart with columns; a line chart's own legend shows boxes.
  if (!series.some((s) => s.kind === "column")) for (const item of legendItems) if (item.shape === "line") item.shape = undefined;

  const pareto = t.startsWith("pareto");
  if (pareto) {
    const first = series[0];
    const order = first.values.map((v, i) => [v ?? 0, i] as const).sort((a, b) => b[0] - a[0]);
    cats = order.map(([, i]) => cats[i]);
    first.values = order.map(([v]) => v);
    first.pointColors = first.pointColors && order.map(([, i]) => first.pointColors?.[i]);
    const sum = order.reduce((a, [v]) => a + v, 0);
    let run = 0;
    // The cumulative line, in the chart's `lineColor` or the palette's second colour, without anchors.
    const line = make({}, "line", { secondary: true, color: paint(c.lineColor, palette[1] ?? BRAND), smooth: false });
    series.push({ ...line, values: order.map(([v]) => ((run += v) / sum) * 100) });
  }

  const lines = list(ds.trendlines).flatMap((x) => list(x.line));
  const zones = lines
    .filter((l) => str(l.isTrendZone) === "1")
    .map((l) => ({ from: num(l.startValue), to: num(l.endValue), color: paint(l.color, BRAND), label: str(l.displayValue) }));
  const trends = lines
    .filter((l) => str(l.isTrendZone) !== "1")
    .map((l) => ({
      from: num(l.startValue),
      to: opt(l.endValue) ?? num(l.startValue),
      color: onPage(l.color, DIM),
      label: str(l.displayValue),
      dashed: str(l.dashed) === "1",
      right: str(l.valueOnRight) === "1",
      secondary: str(l.parentYAxis).toUpperCase() === "S",
      width: clamp(num(l.thickness ?? 1.5) * 0.3, 0.3, 0.6),
    }));

  // 100% stacks: each category's stack becomes shares, as the chart draws it.
  const share = str(c.stack100Percent) === "1";
  if (share) {
    cats.forEach((_, i) => {
      const sum = series.reduce((a, s) => a + (s.values[i] ?? 0), 0) || 1;
      for (const s of series) if (s.values[i] !== null) s.values[i] = ((s.values[i] ?? 0) / sum) * 100;
    });
  }

  const horizontal = HORIZONTAL.test(t);
  const slots = Math.max(0, ...series.filter((s) => s.kind === "column").map((s) => s.group + 1));
  // Scroll charts count `numVisiblePlot` in columns, so side-by-side series show fewer categories at once.
  const plots = opt(c.numVisiblePlot);
  const visible = plots === undefined ? cats.length : horizontal ? plots : Math.max(1, Math.floor(plots / Math.max(1, slots)));
  const divLines = opt(c.numDivLines);
  const padding = opt(c.canvasPadding) ?? 0;
  return {
    cats: t.startsWith("realtime") ? cats.map(() => "") : cats,
    series,
    legend: legendItems,
    showLegend: str(c.showLegend) !== "0",
    horizontal,
    stacked,
    overlapped: t.startsWith("overlapped"),
    d3: t.includes("3d"),
    log: t.startsWith("log"),
    inverse: t.startsWith("inverse"),
    visible,
    live: t.startsWith("realtime"),
    zoom: t.startsWith("zoomline"),
    unit: share ? { suf: "%", decimals: unit.decimals } : unit,
    sUnit: pareto ? { suf: "%" } : sUnit,
    axisUnit: share ? { suf: "%", decimals: 0 } : { ...unit, decimals: opt(c.yAxisValueDecimals) ?? unit.decimals, force: false },
    sAxisUnit: pareto ? { suf: "%" } : { ...sUnit, decimals: opt(c.sYAxisValueDecimals) ?? sUnit.decimals, force: false },
    pMin: share ? 0 : opt(c.pYAxisMinValue ?? c.yAxisMinValue),
    pMax: share ? 100 : opt(c.pYAxisMaxValue ?? c.yAxisMaxValue),
    sMin: pareto ? 0 : opt(c.sYAxisMinValue),
    sMax: pareto ? 100 : opt(c.sYAxisMaxValue),
    divs: divLines !== undefined && divLines > 0 && str(c.adjustDiv) === "0" ? divLines + 1 : undefined,
    adaptive: str(c.setAdaptiveYMin) === "1",
    zones,
    trends,
    vlines,
    notes: list((ds.annotations as Raw | undefined)?.groups)
      .flatMap((x) => list(x.items))
      .filter((it) => str(it.type) === "text"),
    inside: str(c.placeValuesInside) === "1" || stacked,
    valueColor: paint(c.valueFontColor, "") || undefined,
    sums: str(c.showSum) === "1" && stacked,
    tight: str(c.plotSpacePercent) === "0",
    space: opt(c.plotSpacePercent),
    maxCol: opt(c.maxColWidth) === undefined ? undefined : Math.max(0.6, num(c.maxColWidth) * K),
    rotate: str(c.labelDisplay) === "rotate" && !t.startsWith("realtime"),
    labelStep: opt(c.labelStep),
    absolute: series.some((s) => s.values.some((v) => (v ?? 0) < 0)) && series.some((s) => s.values.some((v) => (v ?? 0) > 0)) && series.length > 1,
    yLabels: str(c.showYAxisValues) !== "0",
    grid: str(c.divLineAlpha) !== "0" && divLines !== 0,
    limits: str(c.showLimits) !== "0",
    connect: str(c.connectNullData) === "1",
    pad: [(opt(c.canvasLeftPadding) ?? padding) * K, (opt(c.canvasRightPadding) ?? padding) * K],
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
  return lo === Infinity ? [0, 1] : [lo, hi];
}

/** True for a step like 0.25, 3, 20 or 600: 1, 2, 2.5, 3, 4, 5 or 6 times a power of ten. */
function roundStep(step: number): boolean {
  if (!(step > 0)) return false;
  const m = step / 10 ** Math.floor(Math.log10(step) + 1e-9);
  return [1, 2, 2.5, 3, 4, 5, 6, 10].some((f) => Math.abs(m - f) < 1e-6);
}

const even = (lo: number, hi: number, k: number): Ticks => ({
  lo,
  hi,
  values: Array.from({ length: k + 1 }, (_, i) => Math.round((lo + ((hi - lo) * i) / k) * 1e6) / 1e6),
});

/** Ticks on a range the chart fixes: its own interval count, or the first of 4, 5, 6, 3, 8 or 2 that gives round steps. */
function fixed(lo: number, hi: number, intervals?: number): Ticks {
  if (intervals) return even(lo, hi, intervals);
  return even(lo, hi, [4, 5, 6, 3, 8, 2].find((k) => roundStep((hi - lo) / k)) ?? 4);
}

/** Secondary ticks lined up with the primary gridlines. */
function aligned(min: number, max: number, intervals: number, fixedMin?: number, fixedMax?: number): Ticks {
  const lo0 = fixedMin ?? Math.min(0, min);
  const hi0 = fixedMax ?? max;
  const raw = (hi0 - lo0) / intervals || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  let step = mag;
  for (const f of [1, 2, 2.5, 5, 10, 20]) {
    step = f * mag;
    if (Math.floor(lo0 / step) * step + step * intervals >= hi0 - 1e-9) break;
  }
  const lo = Math.floor(lo0 / step + 1e-9) * step;
  return { lo, hi: lo + step * intervals, values: Array.from({ length: intervals + 1 }, (_, i) => Math.round((lo + step * i) * 1e6) / 1e6) };
}

function primaryTicks(p: Plan, min: number, max: number): Ticks {
  if (p.log) return logTicks(min, max);
  // Data within a range the chart fixes (allowing for rounding in summed shares) keeps that range exactly.
  const slack = 1e-9 * Math.max(1, Math.abs(max - min));
  if (p.pMin !== undefined && p.pMax !== undefined && min >= p.pMin - slack && max <= p.pMax + slack) return fixed(p.pMin, p.pMax, p.divs);
  const lo = Math.min(p.pMin ?? (p.adaptive ? min : Math.min(0, min)), min);
  const hi = Math.max(p.pMax ?? max, max);
  if (p.divs) return ticks(lo, hi, p.divs);
  // Left to itself the chart also divides into six (0 to 1,200 by 200 for a peak of 1,033): take whichever of 4, 5 or
  // 6 intervals wastes the least room above and below the data.
  const waste = (t: Ticks) => (t.hi - hi + (lo - t.lo)) / (t.hi - t.lo);
  const auto = ticks(lo, hi);
  const six = ticks(lo, hi, 6);
  return waste(six) < waste(auto) - 1e-9 ? six : auto;
}

/**
 * The secondary axis. On a range the chart fixes, it is divided like the primary axis when that gives round steps (the
 * chart lines them up), else on its own round steps; otherwise it is lined up with the primary gridlines.
 */
function secondaryTicks(p: Plan, sec: Series[], count: number, pt: Ticks): Ticks {
  const k = pt.values.length - 1;
  if (p.sMin !== undefined && p.sMax !== undefined) return roundStep((p.sMax - p.sMin) / k) ? even(p.sMin, p.sMax, k) : fixed(p.sMin, p.sMax);
  const [smin, smax] = extent(sec, p, count);
  return aligned(smin, smax, k, p.sMin, p.sMax);
}

/** 3D faces for a column or bar: the right side and the top, shaded from the front colour. */
function faces(x: number, y: number, w: number, h: number, depth: number): [string, string] {
  const e = depth * 0.7;
  const side = `M${n(x + w)} ${n(y)}l${n(depth)} ${n(-e)}v${n(h)}l${n(-depth)} ${n(e)}z`;
  const top = `M${n(x)} ${n(y)}l${n(depth)} ${n(-e)}h${n(w)}l${n(-depth)} ${n(e)}z`;
  return [side, top];
}

/** Pattern marks inside a column: a grid of dots for "circle", diagonal hatching otherwise. */
function patternMarks(kind: string, x: number, y: number, w: number, h: number): string {
  let d = "";
  if (kind === "circle") {
    for (let yy = y + 0.9; yy < y + h - 0.4; yy += 1.5) for (let xx = x + 0.9; xx < x + w - 0.4; xx += 1.5) d += `M${n(xx)} ${n(yy)}h0`;
    return d;
  }
  for (let k = -h; k < w; k += 1.4) {
    const t0 = Math.max(0, -k);
    const t1 = Math.min(h, w - k);
    if (t1 > t0) d += `M${n(x + k + t0)} ${n(y + h - t0)}L${n(x + k + t1)} ${n(y + h - t1)}`;
  }
  return d;
}

const stepPath = (pts: Pt[]): string => (pts.length ? `M${n(pts[0][0])} ${n(pts[0][1])}${pts.slice(1).map(([x, y]) => `H${n(x)}V${n(y)}`).join("")}` : "");

/** Runs of consecutive points, split where a value is missing; the chart leaves a gap there unless it connects nulls. */
function runs(values: (number | null)[], count: number, connect: boolean): number[][] {
  const out: number[][] = [];
  let run: number[] = [];
  for (let i = 0; i < count; i++) {
    if (values[i] === null || values[i] === undefined) {
      if (!connect && run.length) {
        out.push(run);
        run = [];
      }
      continue;
    }
    run.push(i);
  }
  if (run.length) out.push(run);
  return out;
}

/** An anchor drawn as the chart draws it: a solid dot in the series colour, ringed in the background colour. */
const anchorDot = (pt: Pt, a: Anchor): string => points([pt], a.r + 0.35, SURFACE) + points([pt], a.r, a.color);

export function cartesian(meta: ChartMeta, ds: Raw): string {
  return draw(plan(meta, ds));
}

function draw(p: Plan): string {
  const total = p.cats.length || p.series[0]?.values.length || 0;
  const count = Math.min(p.visible, total);
  const scroll = count < total;
  const prim = p.series.filter((s) => !s.secondary);
  const sec = p.series.filter((s) => s.secondary);
  const columns = p.series.filter((s) => s.kind === "column");

  const [pmin, pmax] = extent(prim, p, count);
  const pt = primaryTicks(p, pmin, pmax);
  const st = sec.length ? secondaryTicks(p, sec, count, pt) : pt;

  const hasLegend = p.showLegend && p.legend.length > 1;
  const top = p.inverse && !p.horizontal;
  // Room for the Live tag or zoom buttons in the corner over a right-hand axis.
  const y0 = top ? 15 : (p.live || p.zoom) && sec.length ? 14 : 9;
  const legendH = hasLegend ? 7 + (legendRows(p.legend) - 1) * 4.4 : 0;
  const y1 = (top ? 83 : 78) - legendH - (scroll && !p.horizontal ? 4 : 0) - (p.rotate ? 12 : 0);
  const sideLabel = (s: string) => (s ? textWidth(s, 3) + 4 : 0);
  const rightLabels = Math.max(0, ...p.zones.map((z) => sideLabel(z.label)), ...p.trends.filter((tr) => tr.right && !sec.length).map((tr) => sideLabel(tr.label)));
  const valueRoom =
    p.horizontal && !p.inside ? Math.max(0, ...p.series.flatMap((s) => s.shown.map((l, i) => (l === null || s.hidden ? 0 : textWidth(l || fmt(s.values[i] ?? 0, p.unit), 3) + 2)))) : 0;
  const rightw = sec.length && p.yLabels ? labelWidth(st, p.sAxisUnit) + 9.5 : p.horizontal && scroll ? 11 : Math.max(7, rightLabels, valueRoom);
  let x0 = 6;
  if (p.horizontal) x0 = Math.max(16, 9.5 + Math.max(...p.cats.slice(0, count).map((c) => textWidth(c, TICK))));
  else if (p.yLabels) x0 = Math.max(16, 9.5 + labelWidth(pt, p.axisUnit));
  const box: Box = { x0, x1: W - rightw, y0, y1 };

  // Line and area charts put their first and last points on the plot's edges; columns sit in the middle of a band.
  const edges = !p.horizontal && !columns.length && count > 1;
  const along = p.horizontal ? [box.y0, box.y1] : [box.x0 + (edges ? p.pad[0] : 0), box.x1 - (edges ? p.pad[1] : 0)];
  const band = (along[1] - along[0]) / (edges ? count - 1 : count);
  const at = (i: number) => along[0] + band * (edges ? i : i + 0.5);
  const scale = p.horizontal ? linear(pt, box.x0, box.x1, p.log) : p.inverse ? linear(pt, box.y0, box.y1, p.log) : linear(pt, box.y1, box.y0, p.log);
  const sScale = linear(st, box.y1, box.y0);
  const zero = p.log ? pt.lo : Math.min(Math.max(0, pt.lo), pt.hi);
  const label = (s: Series, i: number): string | null => {
    const shown = s.shown[i];
    return shown === null || shown === undefined || s.hidden ? null : shown || fmt(s.values[i] ?? 0, s.secondary ? p.sUnit : p.unit);
  };

  let back = "";
  let marks = "";
  let front = "";

  // Axes and grid
  if (p.horizontal) {
    back += valueAxisX(box, pt, scale, p.axisUnit, p.absolute, { labels: p.yLabels, grid: p.grid });
    back += categoryLabelsY(box, p.cats.slice(0, count), at);
  } else {
    back += valueAxisY(box, pt, scale, p.axisUnit, "left", p.grid, { labels: p.yLabels, limits: p.limits });
    if (sec.length) back += valueAxisY(box, st, sScale, p.sAxisUnit, "right", false, { labels: p.yLabels });
    if (p.live) {
      const last = count - 1;
      back += g({ "font-size": TICK, "text-anchor": "middle" }, [1, 6, 11].filter((i) => i <= last).map((i) => text(at(i), box.y1 + 5, i === last ? "now" : `-${(last - i) * 2}s`)).join(""));
    } else {
      const shown = p.cats.slice(0, count).map((c) => (p.rotate ? clip(c, 11) : c));
      // Inverse charts carry their category axis along the top.
      back += categoryLabelsX(box, shown, at, { rotate: p.rotate, step: p.labelStep, y: top ? box.y0 - 2.6 : undefined });
    }
  }

  // Trend zones, labelled outside the plot on the right like the chart's own displayValue.
  let labelY = -Infinity;
  for (const z of [...p.zones].sort((a, b) => b.to - a.to)) {
    const a = scale(z.to);
    const b = scale(z.from);
    back += fill(rect(box.x0, a, box.x1 - box.x0, b - a), z.color, 0.2);
    labelY = Math.max((a + b) / 2 + 1.1, labelY + 3.8);
    back += text(box.x1 + 2, labelY, z.label, { size: 3, color: z.color });
  }

  // Columns and bars. Overlapped series share one slot, each drawn over the last at its own opacity.
  const slots = p.overlapped ? 1 : Math.max(1, ...columns.map((s) => s.group + 1));
  // As the chart sizes them: a group fills the band less its `plotSpacePercent` (20 by default), and no column is
  // wider than `maxColWidth` (50 px by default) unless columns touch.
  const groupW = p.tight ? band - 0.5 : band * (1 - (p.space ?? 20) / 100);
  const slotW = groupW / slots;
  // Overlapped series share the cap, `maxColWidth` for each of them, and a set `plotSpacePercent` lifts it.
  const capW = (p.maxCol ?? 50 * K) * (p.overlapped ? columns.length : 1);
  const colW = p.tight || (p.overlapped && p.space !== undefined) ? slotW : Math.min(slotW, capW);
  const gap = p.d3 && slots > 1 && colW === slotW ? Math.min(0.7, colW * 0.14) : 0;
  /** Outer edge of each stack (per category and slot), for the total above it. */
  const stackEdge = new Map<string, { i: number; slot: number; edge: number }>();
  const pos = new Map<string, number>();
  const neg = new Map<string, number>();
  const size = 3;
  for (const s of columns) {
    const sc = s.secondary ? sScale : scale;
    const byFill = new Map<string, string>();
    let side = "";
    let lid = "";
    let outline = "";
    let pattern = "";
    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v === null || v === undefined) continue;
      const key = `${s.group}:${i}`;
      const m = v >= 0 ? pos : neg;
      const from = p.stacked ? (m.get(key) ?? 0) : 0;
      const to = from + v;
      if (p.stacked) m.set(key, to);
      const alpha = s.pointAlpha?.[i] ?? s.alpha;
      if (s.hidden || alpha <= 0) continue;
      const a = sc(p.log && from === 0 ? pt.lo : from);
      const b = sc(to);
      // FusionCharts draws each later overlapped series narrower, by one share of the width for each series before it.
      const own = p.overlapped ? colW * (1 - columns.indexOf(s) / columns.length) : colW;
      const offset = p.overlapped ? -own / 2 : -groupW / 2 + s.group * slotW + (slotW - colW) / 2 + gap / 2;
      const width = own - gap;
      const lo = Math.min(a, b);
      const len = Math.abs(a - b);
      const [x, y, w, h] = p.horizontal ? [lo, at(i) + offset, len, width] : [at(i) + offset, lo, width, len];
      const color = s.pointColors?.[i] ?? s.color;
      const fillKey = `${color}|${alpha}`;
      byFill.set(fillKey, (byFill.get(fillKey) ?? "") + rect(x, y, w, h));
      if (s.border) outline += rect(x, y, w, h);
      if (s.pattern) pattern += patternMarks(s.pattern, x, y, w, h);
      if (p.d3) {
        const [sd, tp] = faces(x, y, w, h, Math.min(2.2, width * 0.42));
        side += sd;
        lid += tp;
      }
      if (p.sums) {
        const prev = stackEdge.get(key)?.edge;
        const edge = p.horizontal ? Math.max(prev ?? -Infinity, x + w) : Math.min(prev ?? Infinity, y);
        stackEdge.set(key, { i, slot: s.group, edge });
      }
      const value = label(s, i);
      if (value === null) continue;
      const tw = textWidth(value, size);
      // Text on a bar takes the chart's value colour as is, as it sits on the bar, not on the page; the theme's text
      // colour (which a dark build hands over as its light twin) gives way to whichever of dark or white reads on the bar.
      const ink = p.valueColor && p.valueColor.toLowerCase() !== "#1f2333" ? p.valueColor : inkOn(color);
      if (p.inside && p.horizontal) {
        if (tw < w - 1) front += text(x + w / 2, y + h / 2 + 1.1, value, { anchor: "middle", size, weight: 600, color: ink });
      } else if (p.inside) {
        if (h > 5 && tw < w + 3) front += text(x + w / 2, y + 4.2, value, { anchor: "middle", size, weight: 600, color: ink });
      } else if (p.horizontal) {
        front += v >= 0 ? text(x + w + 1.2, y + h / 2 + 1.1, value, { size }) : text(x - 1.2, y + h / 2 + 1.1, value, { anchor: "end", size });
      } else {
        front += text(x + w / 2, v >= 0 ? y - 1.4 - (p.d3 ? 1.5 : 0) : y + h + 3.8, value, { anchor: "middle", size });
      }
    }
    for (const [fillKey, d] of byFill) {
      const [color, alpha] = fillKey.split("|");
      marks += fill(d, color, Number(alpha));
    }
    if (pattern) marks += s.pattern === "circle" ? stroke(pattern, s.color, 0.7, { "stroke-linecap": "round" }) : stroke(pattern, s.color, 0.3);
    if (outline && s.border) marks += stroke(outline, s.border.color, s.border.width);
    if (p.d3) marks += fill(side, shade(s.color, -0.32), s.alpha) + fill(lid, shade(s.color, 0.3), s.alpha);
  }
  if (p.sums) {
    for (const { i, slot, edge } of stackEdge.values()) {
      const sum = columns.filter((s) => s.group === slot && !s.hidden).reduce((a, s) => a + (s.values[i] ?? 0), 0);
      const mid = at(i) - groupW / 2 + slot * slotW + slotW / 2;
      front += p.horizontal
        ? text(edge + 1.5 + (p.d3 ? 1.5 : 0), mid + 1.1, fmt(sum, p.unit), { size: 2.9 })
        : text(mid, edge - (p.d3 ? 2.6 : 1.3), fmt(sum, p.unit), { anchor: "middle", size: 2.9 });
    }
  }

  // Areas, over a combination chart's columns, in order so the first series sits underneath. A missing value ends
  // the area (stacks count it as zero).
  const areaBase = new Map<number, number>();
  for (const s of p.series.filter((x) => x.kind === "area")) {
    const sc = s.secondary ? sScale : scale;
    const curve = (pts: Pt[]) => (s.smooth ? smooth(pts) : poly(pts));
    const tops = new Map<number, Pt>();
    const parts = p.stacked ? [Array.from({ length: count }, (_, i) => i)] : runs(s.values, count, false);
    for (const run of parts) {
      const upper: Pt[] = [];
      const lower: Pt[] = [];
      for (const i of run) {
        const v = s.values[i] ?? 0;
        const from = p.stacked ? (areaBase.get(i) ?? 0) : zero;
        const to = p.stacked ? from + v : v;
        if (p.stacked) areaBase.set(i, to);
        upper.push([at(i), sc(to)]);
        lower.push([at(i), sc(from)]);
        tops.set(i, upper[upper.length - 1]);
      }
      if (s.hidden) continue;
      marks += fill(`${curve(upper)}${curve(lower.reverse()).replace(/^M/, "L")}z`, s.color, s.alpha);
      if (s.border) marks += stroke(curve(upper), s.border.color, s.border.width, { "stroke-linejoin": "round" });
    }
    if (s.hidden) continue;
    s.anchors.forEach((a, i) => {
      const pt0 = tops.get(i);
      if (a && pt0 && s.values[i] !== null) front += anchorDot(pt0, a);
    });
    front += pointLabels(s, count, (i) => (s.values[i] === null ? undefined : tops.get(i)), label, box);
    const last = [...tops.values()].pop();
    if (p.live && last) front += points([last], 1.2, s.color);
  }

  // Lines
  for (const s of p.series.filter((x) => x.kind === "line")) {
    if (s.hidden) continue;
    const sc = s.secondary ? sScale : scale;
    const point = (i: number): Pt | undefined => {
      const v = s.values[i];
      return v === null || v === undefined ? undefined : [at(i), sc(v)];
    };
    if (s.line > 0) {
      const d = runs(s.values, count, p.connect)
        .map((run) => {
          const pts = run.map((i) => [at(i), sc(s.values[i] ?? 0)] as Pt);
          return s.step ? stepPath(pts) : s.smooth ? smooth(pts) : poly(pts);
        })
        .join("");
      front += stroke(d, s.color, Math.max(0.4, s.line), {
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        "stroke-dasharray": s.dashed ? "1.8 1.1" : undefined,
        opacity: s.alpha < 1 ? s.alpha : undefined,
      });
    }
    for (let i = 0; i < count; i++) {
      const a = s.anchors[i];
      const pt0 = point(i);
      if (a && pt0) front += anchorDot(pt0, a);
    }
    front += pointLabels(s, count, point, label, box);
    if (p.live) {
      const last = [...Array(count).keys()].reverse().map(point).find(Boolean);
      if (last) front += points([last], 1.3, s.color);
    }
  }

  const drag = p.series.find((s) => s.drag);
  const handle = drag ? [3, ...Array(count).keys()].find((i) => i < count && drag.values[i] !== null && drag.values[i] !== undefined) : undefined;
  if (drag && handle !== undefined) {
    const i = handle;
    const v = drag.values[i] ?? 0;
    const x = at(i);
    const y = scale(v) - 4.2;
    front += fill(`M${n(x)} ${n(y - 2.6)}l1.3 1.6h-2.6zM${n(x)} ${n(y + 2.6)}l1.3 -1.6h-2.6z`, drag.color) + stroke(vline(x, y - 1.2, y + 1.2), drag.color, 0.45);
  }

  // Trend lines, over the data like the chart's, labelled on the side the chart puts them.
  for (const tr of p.trends) {
    const dash = tr.dashed ? "1.6 1.1" : undefined;
    if (p.horizontal) {
      front += stroke(`M${n(scale(tr.from))} ${n(box.y0)}L${n(scale(tr.to))} ${n(box.y1)}`, tr.color, tr.width, { "stroke-dasharray": dash });
      continue;
    }
    const sc = tr.secondary ? sScale : scale;
    const a = sc(tr.from);
    const b = sc(tr.to);
    front += stroke(`M${n(box.x0)} ${n(a)}L${n(box.x1)} ${n(b)}`, tr.color, tr.width, { "stroke-dasharray": dash });
    if (!tr.label) continue;
    // On the right, outside the plot like the chart's; inside its edge when a right-hand axis holds that side.
    if (tr.right && !sec.length) front += text(box.x1 + 2, b + 1.1, tr.label, { size: 3, color: tr.color });
    else if (tr.right) front += text(box.x1 - 1, b - 1.1, tr.label, { anchor: "end", size: 3, color: tr.color });
    else front += text(box.x0 + 1, a - 1.1, tr.label, { size: 3, color: tr.color });
  }

  // Vertical lines among the categories, labelled at the top.
  for (const v of p.vlines) {
    const i = Math.floor(v.at);
    const x = i < 0 ? at(0) : i >= count - 1 ? at(count - 1) : at(i) + (at(i + 1) - at(i)) * (v.at - i);
    front += stroke(vline(x, box.y0, box.y1), v.color, 0.35, { "stroke-dasharray": v.dashed ? "1.2 1" : undefined });
    if (v.label) front += text(x + 1, box.y0 + 3, v.label, { size: 2.8 });
  }

  // Axis line on zero, then chrome
  let chrome = p.horizontal ? stroke(vline(scale(zero), box.y0, box.y1), AXIS, 0.45) : baseline(box, p.inverse ? box.y0 : scale(zero));
  if (scroll) chrome += p.horizontal ? scrollbarY(box, box.x1 + 3, count / total) : scrollbarX(box, box.y1 + (top ? 3 : 8.4), count / total);
  if (p.zoom) {
    const a = at(Math.round(count * 0.55));
    const b = at(Math.round(count * 0.8));
    chrome += fill(rect(a, box.y0, b - a, box.y1 - box.y0), BRAND, 0.08) + stroke(`${vline(a, box.y0, box.y1)}${vline(b, box.y0, box.y1)}`, BRAND, 0.4, { "stroke-dasharray": "1 0.8" });
    chrome += zoomTools();
  }
  if (p.live) chrome += live();

  return `${back}${marks}${chrome}${front}${notes(p, box, at, scale)}${hasLegend ? legend(p.legend, undefined, undefined, true) : ""}`;
}

/** Value labels over a line's or area's points, such as a chart's call-outs on its first and last value. */
function pointLabels(s: Series, count: number, point: (i: number) => Pt | undefined, label: (s: Series, i: number) => string | null, box: Box): string {
  let out = "";
  for (let i = 0; i < count; i++) {
    const t = label(s, i);
    const pt0 = point(i);
    if (t === null || !pt0) continue;
    const anchor = pt0[0] - box.x0 < 6 ? "start" : box.x1 - pt0[0] < 6 ? "end" : "middle";
    out += text(pt0[0], pt0[1] - 2.2, t, { anchor, size: 2.9, weight: 600 });
  }
  return out;
}

/**
 * Text annotations, placed as the chart places them: against the canvas (`$canvasEndX-90`) or a data point
 * (`$dataset.0.set.1.x + 10`), with offsets and font sizes scaled from the chart's pixels.
 */
function notes(p: Plan, box: Box, at: (i: number) => number, scale: (v: number) => number): string {
  const base: Record<string, number> = { canvasstartx: box.x0, canvasendx: box.x1, canvasstarty: box.y0, canvasendy: box.y1 };
  const resolve = (expr: unknown, axis: "x" | "y"): number | undefined => {
    const m = /^\s*\$([a-z0-9.]+)\s*(?:([+-])\s*([\d.]+))?\s*$/i.exec(str(expr));
    if (!m) return undefined;
    const offset = m[2] ? (m[2] === "-" ? -1 : 1) * Number(m[3]) * K : 0;
    const ref = /^dataset\.(\d+)\.set\.(\d+)\.([xy])$/i.exec(m[1]);
    if (ref) {
      const v = p.series[Number(ref[1])]?.values[Number(ref[2])];
      if (v === null || v === undefined || ref[3] !== axis) return undefined;
      return (axis === "x" ? at(Number(ref[2])) : scale(v)) + offset;
    }
    const b = base[m[1].toLowerCase()];
    return b === undefined ? undefined : b + offset;
  };
  let out = "";
  for (const note of p.notes) {
    const x = resolve(note.x, "x");
    const y = resolve(note.y, "y");
    if (x === undefined || y === undefined) continue;
    const size = clamp(num(attr(note, "fontSize") ?? 12) * 0.25, 3, 13);
    const align = str(note.align).toLowerCase();
    out += text(x, y + size * 0.35, str(note.text), {
      anchor: align === "right" ? "end" : align === "left" ? "start" : "middle",
      size,
      weight: str(note.bold) === "1" ? 700 : undefined,
      color: onPage(note.color, INK),
    });
  }
  return out;
}

/** Multi-axis line: one line per axis, each axis a tick column in its line's colour, the first on a side outermost. */
export function multiAxis(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const cats = labels(ds);
  const base = unitOf(c);
  const axes = list(ds.axis).map((a, i) => {
    const set = list(a.dataset)[0] ?? {};
    const values = list(set.data).map((d) => num(d.value));
    return {
      name: str(set.seriesname),
      values,
      color: paint(a.color ?? set.color, SERIES[i % SERIES.length]),
      left: str(a.axisOnLeft) !== "0",
      unit: { ...base, pre: str(a.numberPrefix ?? c.numberPrefix), suf: str(a.numberSuffix ?? c.numberSuffix) },
    };
  });
  const prepared = axes.map((a) => ({ ...a, t: ticks(Math.min(0, ...a.values), Math.max(...a.values)) }));
  const width = (a: (typeof prepared)[number]) => labelWidth(a.t, a.unit) + 6;
  const leftCols = prepared.filter((a) => a.left);
  const rightCols = prepared.filter((a) => !a.left);
  const box: Box = {
    x0: 6 + leftCols.reduce((s, a) => s + width(a), 0),
    x1: W - 6 - rightCols.reduce((s, a) => s + width(a), 0),
    y0: 9,
    y1: 71,
  };
  // Points run edge to edge, as in a line chart.
  const step = (box.x1 - box.x0) / Math.max(1, cats.length - 1);
  const at = (i: number) => box.x0 + step * i;
  let out = "";
  prepared.forEach((a, k) => {
    const sc = linear(a.t, box.y1, box.y0);
    const ref = a.t.values.length - 1;
    if (k === 0) out += stroke(a.t.values.map((v) => hline(box.x0, box.x1, sc(v))).join(""), GRID, 0.35);
    const side = a.left ? leftCols : rightCols;
    const outer = side.slice(side.indexOf(a) + 1).reduce((s, b) => s + width(b), 0);
    const x = a.left ? box.x0 - outer : box.x1 + outer;
    out += stroke(vline(x, box.y0, box.y1), a.color, 0.5);
    out += g(
      { "font-size": TICK },
      a.t.values
        .filter((_, i) => i % (ref > 4 ? 2 : 1) === 0)
        .map((v) => text(a.left ? x - 1.8 : x + 1.8, sc(v) + 1.2, fmt(v, a.unit), { anchor: a.left ? "end" : "start" }))
        .join(""),
    );
    out += stroke(poly(a.values.map((v, i) => [at(i), sc(v)] as Pt)), a.color, 0.9, { "stroke-linejoin": "round" });
  });
  out += baseline(box);
  out += categoryLabelsX(box, cats, at);
  return out + legend(axes.map((a) => ({ name: a.name, color: a.color })));
}

/**
 * Marimekko without percent stacking: columns as tall as their values on a value axis, as wide as their `widthPercent`,
 * each in the colour its point sets, with the values inside the columns wide enough to hold them.
 */
function variableWidth(ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit = unitOf(c);
  const cats = list(list(ds.categories)[0]?.category);
  const sets = list(ds.dataset).map((s) => list(s.data));
  const totals = cats.map((_, i) => sets.reduce((a, s) => a + num(s[i]?.value), 0));
  const t = ticks(0, Math.max(...totals, 1));
  const box: Box = { x0: 9.5 + labelWidth(t, unit), x1: W - 7, y0: 9, y1: 71 };
  const y = linear(t, box.y1, box.y0);
  const shares = cats.map((cat) => num(cat.widthPercent) || 1);
  const sum = shares.reduce((a, b) => a + b, 0);
  const width = box.x1 - box.x0;
  const showValues = str(c.showValues) === "1";
  let x = box.x0;
  let bars = "";
  let labelsOut = "";
  let values = "";
  cats.forEach((cat, i) => {
    const w = (width * shares[i]) / sum;
    let acc = 0;
    sets.forEach((pts, k) => {
      const v = num(pts[i]?.value);
      const color = paint(pts[i]?.color, SERIES[(sets.length === 1 ? i : k) % SERIES.length]);
      bars += fill(rect(x + 0.35, y(acc + v), w - 0.7, y(acc) - y(acc + v)), color);
      const value = fmt(v, unit);
      if (showValues && str(pts[i]?.showValue) !== "0" && textWidth(value, 3) < w - 2) {
        values += text(x + w / 2, (y(acc) + y(acc + v)) / 2 + 1.1, value, { anchor: "middle", size: 3, weight: 600, color: inkOn(color) });
      }
      acc += v;
    });
    labelsOut += text(x + w / 2, box.y1 + 5, labelText(cat.label), { anchor: "middle" });
    x += w;
  });
  return valueAxisY(box, t, y, unit) + bars + baseline(box) + g({ "font-size": TICK }, labelsOut) + values;
}

/** Marimekko: each column is as wide as its category total and split into shares that add up to 100%. */
export function marimekko(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  if (str(c.usePercentDistribution) === "0") return variableWidth(ds);
  const cats = labels(ds);
  const sets = list(ds.dataset).map((s, i) => ({ name: str(s.seriesname), color: paint(s.color, SERIES[i % SERIES.length]), values: list(s.data).map((d) => num(d.value)) }));
  const totals = cats.map((_, i) => sets.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const sum = totals.reduce((a, b) => a + b, 0);
  const pt: Ticks = { lo: 0, hi: 100, values: [0, 25, 50, 75, 100] };
  const box: Box = { x0: 9.5 + labelWidth(pt, { suf: "%" }), x1: W - 7, y0: 9, y1: 71 };
  const y = linear(pt, box.y1, box.y0);
  const width = box.x1 - box.x0;
  const paths = sets.map(() => "");
  let x = box.x0;
  let labelsOut = "";
  cats.forEach((cat, i) => {
    const w = (width * totals[i]) / sum;
    let acc = 0;
    sets.forEach((s, k) => {
      const part = (100 * (s.values[i] ?? 0)) / totals[i];
      paths[k] += rect(x + 0.35, y(acc + part), w - 0.7, y(acc) - y(acc + part));
      acc += part;
    });
    labelsOut += text(x + w / 2, box.y1 + 5, cat, { anchor: "middle" });
    x += w;
  });
  return (
    valueAxisY(box, pt, y, { suf: "%" }) +
    paths.map((d, k) => fill(d, sets[k].color)).join("") +
    baseline(box) +
    g({ "font-size": TICK }, labelsOut) +
    legend(sets.map((s) => ({ name: s.name, color: s.color })))
  );
}
