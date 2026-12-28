import type { ChartMeta } from "@/lib/catalog";
import { ticks, zoomTools, type Box } from "@/lib/thumbs/frame";
import { labels, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import { alpha, attr, chartOf, colour, fcValue, flag, legendRows, oneLine, onTheme, type Key } from "@/lib/thumbs/radial";
import {
  ACCENT,
  AXIS,
  DIM,
  GRID,
  INK,
  MUTED,
  SERIES,
  SURFACE,
  clip,
  dots,
  el,
  fill,
  g,
  hline,
  mix,
  n,
  points,
  poly,
  rect,
  stroke,
  text,
  textWidth,
  vline,
  W,
  type Pt,
} from "@/lib/thumbs/svg";

const LABEL = 3.4;

/** The first defined attribute along a chain such as point, series, chart: FusionCharts settings cascade that way. */
const pick = (name: string, ...from: (Raw | undefined)[]): unknown => {
  for (const o of from) {
    const v = attr(o, name);
    if (v !== undefined && v !== "") return v;
  }
  return undefined;
};

/** Text FusionCharts shows for a point; zero-width spaces and blanks count as none. */
const shownText = (v: unknown): string => oneLine(v).replace(/\u200b/g, "").trim();

/* Axes */

interface Axis {
  lo: number;
  hi: number;
  values: number[];
  decimals: number;
}

/** The fewest decimals that print every tick exactly. */
function decimalsFor(values: number[]): number {
  for (let d = 0; d <= 4; d++) if (values.every((v) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-6)) return d;
  return 4;
}

/**
 * A value axis as the chart sets it: its own limits split by its div lines when it turns adjustment off, round steps
 * inside its limits when it gives them, or round limits around the data.
 */
function axisOf(c: Raw, vertical: boolean, data: number[]): Axis {
  const min = opt(attr(c, vertical ? "yAxisMinValue" : "xAxisMinValue"));
  const max = opt(attr(c, vertical ? "yAxisMaxValue" : "xAxisMaxValue"));
  const divs = opt(attr(c, vertical ? "numDivLines" : "numVDivLines"));
  const adjust = flag(c, vertical ? "adjustDiv" : "adjustVDiv");
  const finite = data.filter(Number.isFinite);
  const lo0 = min ?? Math.min(0, ...finite);
  const hi0 = max ?? Math.max(lo0 + 1, ...finite);
  const eps = (hi0 - lo0) * 1e-6;
  let lo = lo0;
  let hi = hi0;
  let values: number[];
  if (!adjust && divs !== undefined && min !== undefined && max !== undefined && max > min) {
    values = Array.from({ length: divs + 2 }, (_, i) => min + ((max - min) * i) / (divs + 1));
  } else if (min !== undefined && max !== undefined && max > min) {
    // Round steps that land on both limits when some do, else the finest of at most seven ticks inside them.
    const options = [5, 4, 6, 3, 7, 8].map((k) => ticks(min, max, k).values.filter((v) => v >= min - eps && v <= max + eps));
    const exact = options.find((v) => Math.abs(v[0] - min) <= eps && Math.abs(v[v.length - 1] - max) <= eps);
    values = exact ?? options.filter((v) => v.length <= 7).sort((a, b) => b.length - a.length)[0] ?? options[0];
  } else {
    const t = ticks(lo0, hi0);
    lo = min ?? t.lo;
    hi = max ?? t.hi;
    values = t.values.filter((v) => v >= lo - eps && v <= hi + eps);
  }
  const forced = opt(attr(c, vertical ? "yAxisValueDecimals" : "xAxisValueDecimals"));
  return { lo, hi, values, decimals: Math.min(forced ?? 9, decimalsFor(values)) };
}

const scale = (lo: number, hi: number, a: number, b: number) => (v: number) => a + ((v - lo) / (hi - lo || 1)) * (b - a);

interface Plot {
  box: Box;
  sx: (v: number) => number;
  sy: (v: number) => number;
  /** Tile units per pixel of the live chart, for anchor sizes and line widths. */
  px: number;
  back: string;
  front: string;
}

interface Trend {
  value: number;
  /** Where a trend zone ends; a zone is a band from `value` to here, not a line. */
  to?: number;
  color: string;
  /** The zone's own alpha, as an opacity. */
  tint: number;
  width: number;
  dashed: boolean;
  label: string;
}

const trendsOf = (ds: Raw, key: "trendlines" | "vtrendlines"): Trend[] =>
  list(list(ds[key])[0]?.line).map((l) => ({
    value: num(pick("startValue", l)),
    to: str(attr(l, "isTrendZone")) === "1" ? opt(pick("endValue", l)) : undefined,
    color: onTheme(colour(l, "color", "#666B80")),
    tint: alpha(l, "alpha", 0.3),
    width: opt(attr(l, "thickness")) ?? 1,
    dashed: str(attr(l, "dashed")) === "1",
    label: shownText(pick("displayValue", l)),
  }));

/**
 * The plot area of a two-axis chart, with the chart's gridlines, axis labels, trend lines and quadrants. A chart that
 * hides both value axes is a drawing on a scatter: it keeps the shape it has on the page (equal units both ways).
 */
function plotArea(c: Raw, ds: Raw, xs: number[], ys: number[], bottom: number, top = 6): Plot {
  const showX = flag(c, "showXAxisValues");
  const showY = flag(c, "showYAxisValues");
  if (!showX && !showY) {
    const x0 = opt(attr(c, "xAxisMinValue")) ?? Math.min(...xs);
    const x1 = opt(attr(c, "xAxisMaxValue")) ?? Math.max(...xs);
    const y0 = opt(attr(c, "yAxisMinValue")) ?? Math.min(...ys);
    const y1 = opt(attr(c, "yAxisMaxValue")) ?? Math.max(...ys);
    const aw = W - 8;
    const ah = bottom - 1 - top;
    const s = Math.min(aw / (x1 - x0 || 1), ah / (y1 - y0 || 1));
    const bw = (x1 - x0) * s;
    const bh = (y1 - y0) * s;
    const box: Box = { x0: (W - bw) / 2, x1: (W + bw) / 2, y0: top + (ah - bh) / 2, y1: top + (ah + bh) / 2 };
    return { box, sx: scale(x0, x1, box.x0, box.x1), sy: scale(y0, y1, box.y1, box.y0), px: bh / 300, back: "", front: "" };
  }
  const ya = axisOf(c, true, ys);
  const xa = axisOf(c, false, xs);
  const yUnit = { pre: str(pick("yNumberPrefix", c) ?? attr(c, "numberPrefix")), suf: str(pick("yNumberSuffix", c) ?? attr(c, "numberSuffix")), decimals: ya.decimals };
  const xUnit = { pre: str(attr(c, "xNumberPrefix")), suf: str(attr(c, "xNumberSuffix")), decimals: xa.decimals };
  const yText = ya.values.map((v) => fcValue(v, c, yUnit));
  const trends = trendsOf(ds, "trendlines");
  const trendText = trends.filter((t) => t.label).map((t) => clip(t.label, 22));
  const left = Math.max(showY ? Math.max(...yText.map((t) => textWidth(t, LABEL))) : 0, ...trendText.map((t) => textWidth(t, 3)));
  // Scatter charts with categories label the x axis with them alone, at their own x values.
  const cats = list(list(ds.categories)[0]?.category)
    .filter((k) => attr(k, "x") !== undefined)
    .map((k) => ({ x: num(attr(k, "x")), label: oneLine(k.label), line: flag(k, "showVerticalLine", false) }));
  const catLabels = cats.filter((k) => k.label);
  const xRow = showX && (cats.length ? catLabels.length > 0 : true);
  const box: Box = { x0: left > 0 ? 6 + left : 6, x1: W - 6, y0: top, y1: bottom - (xRow ? 6.5 : 2.5) };
  const sx = scale(xa.lo, xa.hi, box.x0, box.x1);
  const sy = scale(ya.lo, ya.hi, box.y1, box.y0);
  const px = (box.y1 - box.y0) / 280;

  // Labels at least 5 units apart; gridlines at most a dozen.
  const yStep = Math.max(opt(attr(c, "yAxisValuesStep")) ?? 1, Math.ceil(5 / ((box.y1 - box.y0) / Math.max(1, ya.values.length - 1))));
  const gridStep = Math.max(1, Math.ceil(ya.values.length / 12));
  let grid = "";
  if ((opt(attr(c, "numDivLines")) ?? 1) > 0 && alpha(c, "divLineAlpha") > 0) ya.values.forEach((v, i) => i % gridStep === 0 && (grid += hline(box.x0, box.x1, sy(v))));
  const vLines = cats.length ? cats.filter((k) => k.line).map((k) => k.x) : flag(c, "showVDivLines") && alpha(c, "vDivLineAlpha") > 0 ? xa.values : [];
  for (const v of vLines) grid += vline(sx(v), box.y0, box.y1);
  let back = stroke(grid, GRID, 0.35);
  if (flag(c, "showXAxisLine")) back += stroke(hline(box.x0, box.x1, box.y1), AXIS, 0.45);
  let labelsOut = "";
  if (showY) ya.values.forEach((v, i) => i % yStep === 0 && (labelsOut += text(box.x0 - 2, sy(v) + 1.2, yText[i], { anchor: "end" })));
  if (xRow) {
    const items = cats.length ? catLabels.map((k) => ({ x: k.x, label: k.label })) : xa.values.map((v) => ({ x: v, label: fcValue(v, c, xUnit) }));
    let last = -Infinity;
    for (const it of items) {
      const w = textWidth(it.label, LABEL);
      // Labels at the ends of the axis stay on the card.
      const x = Math.max(1 + w / 2, Math.min(W - 1 - w / 2, sx(it.x)));
      if (x - w / 2 < last + 1.5) continue;
      labelsOut += text(x, box.y1 + 4.8, it.label, { anchor: "middle" });
      last = x + w / 2;
    }
  }
  // Horizontal trend lines, named at the left as the chart does; vertical ones named at the top.
  let front = "";
  for (const t of trends) {
    // A trend zone tints its band behind the points, a little stronger than the chart's so it shows at tile size.
    if (t.to !== undefined) back += fill(rect(box.x0, sy(Math.max(t.value, t.to)), box.x1 - box.x0, Math.abs(sy(t.value) - sy(t.to))), t.color, Math.min(1, t.tint * 2));
    else if (t.width > 0) front += stroke(hline(box.x0, box.x1, sy(t.value)), t.color, Math.max(0.3, t.width * px), t.dashed ? { "stroke-dasharray": "1.2 0.9" } : {});
    if (t.label) labelsOut += text(box.x0 - 2, sy(t.value) + 1.1, clip(t.label, 22), { anchor: "end", size: 3 });
  }
  for (const t of trendsOf(ds, "vtrendlines")) {
    front += stroke(vline(sx(t.value), box.y0, box.y1), t.color, Math.max(0.3, t.width * px), t.dashed ? { "stroke-dasharray": "1.2 0.9" } : {});
    if (t.label) labelsOut += text(sx(t.value) + 1, box.y0 + 2.6, t.label, { size: 2.6 });
  }
  if (flag(c, "drawQuadrant", false)) {
    const qx = sx(opt(attr(c, "quadrantXVal")) ?? (xa.lo + xa.hi) / 2);
    const qy = sy(opt(attr(c, "quadrantYVal")) ?? (ya.lo + ya.hi) / 2);
    front += stroke(`${vline(qx, box.y0, box.y1)}${hline(box.x0, box.x1, qy)}`, onTheme(colour(c, "quadrantLineColor", "#666B80")), 0.4, { opacity: alpha(c, "quadrantLineAlpha") });
    const q = (name: string) => shownText(attr(c, name));
    labelsOut += g(
      { "font-size": 2.8 },
      text(box.x0 + 1.5, box.y0 + 3, q("quadrantLabelTL")) +
        text(box.x1 - 1.5, box.y0 + 3, q("quadrantLabelTR"), { anchor: "end" }) +
        text(box.x0 + 1.5, box.y1 - 1.5, q("quadrantLabelBL")) +
        text(box.x1 - 1.5, box.y1 - 1.5, q("quadrantLabelBR"), { anchor: "end" }),
    );
  }
  return { box, sx, sy, px, back, front: front + g({ "font-size": LABEL }, labelsOut) };
}

/* Points */

interface Anchor {
  r: number;
  fill: string;
  fillAlpha: number;
  border: string;
  borderWidth: number;
  sides: number;
}

/** A regular polygon anchor, its first corner at `start` degrees (90 is the top). */
const polygon = ([x, y]: Pt, r: number, sides: number, start: number): string =>
  poly(
    Array.from({ length: sides }, (_, i) => {
      const a = ((start + (360 * i) / sides) * Math.PI) / 180;
      return [x + r * Math.cos(a), y - r * Math.sin(a)] as Pt;
    }),
    true,
  );

/** Anchors grouped by look, so a series of a thousand dots is a couple of paths. */
function drawAnchors(groups: Map<string, { a: Anchor; pts: Pt[] }>): string {
  let out = "";
  for (const { a, pts } of groups.values()) {
    if (a.sides >= 3) {
      const d = pts.map((p) => polygon(p, a.r, a.sides, 90)).join("");
      out += fill(d, a.fillAlpha > 0 ? a.fill : "none", a.fillAlpha, a.borderWidth > 0 ? { stroke: a.border, "stroke-width": a.borderWidth } : {});
      continue;
    }
    // Solid dots are zero-length round strokes, a few bytes each: a contrasting border is a slightly larger dot
    // underneath. Only hollow anchors need real circles.
    if (a.fillAlpha <= 0) {
      if (a.borderWidth > 0) out += stroke(dots(pts, a.r), a.border, a.borderWidth);
      continue;
    }
    const ring = a.borderWidth > 0 && a.border !== a.fill;
    if (ring) out += points(pts, a.r + a.borderWidth / 2, a.border);
    out += points(pts, ring ? Math.max(0.3, a.r - a.borderWidth / 2) : a.r, a.fill, a.fillAlpha);
  }
  return out;
}

interface Labelled {
  x: number;
  y: number;
  label: string;
  color: string;
  /** A rounded box behind the label, as the chart's `valueBgColor` draws one. */
  bg?: { color: string; opacity: number };
}

/** Point labels, above the point or centred on it; a crowded row of them (an arc diagram's names) gets smaller type. */
function pointLabels(items: Labelled[], size: number, middle: boolean): string {
  if (!items.length) return "";
  let fit = size;
  const rows = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]];
    if (Math.abs(a.y - b.y) > 1 || b.x <= a.x) continue;
    fit = Math.min(fit, (b.x - a.x - 0.6) / (((a.label.length + b.label.length) / 2) * 0.56));
  }
  fit = Math.max(2, fit);
  const pill = (it: Labelled, y: number) => {
    if (!it.bg) return "";
    const w = textWidth(it.label, fit) + fit * 0.8;
    const h = fit * 1.45;
    return el("rect", { x: it.x - w / 2, y: y - fit * 0.35 - h / 2, width: w, height: h, rx: fit * 0.35, fill: it.bg.color, opacity: it.bg.opacity < 1 ? it.bg.opacity : undefined });
  };
  return g(
    { "font-size": n(fit), "text-anchor": "middle" },
    items
      .map((it) => {
        const y = middle ? it.y + fit * 0.35 : it.y - 1.6;
        return pill(it, y) + text(it.x, y, it.label, { color: it.color });
      })
      .join(""),
  );
}

/** Least-squares fit through the points, a line (degree 1) or a parabola (degree 2), as FusionCharts draws it. */
function fit(pts: Pt[], degree: 1 | 2): (x: number) => number {
  const size = degree + 1;
  // Normal equations: sum(x^(i+j)) * c_j = sum(y * x^i).
  const m = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => pts.reduce((a, [x]) => a + x ** (i + j), 0)));
  const v = Array.from({ length: size }, (_, i) => pts.reduce((a, [x, y]) => a + y * x ** i, 0));
  for (let col = 0; col < size; col++) {
    for (let row = col + 1; row < size; row++) {
      const f = m[row][col] / m[col][col];
      for (let k = col; k < size; k++) m[row][k] -= f * m[col][k];
      v[row] -= f * v[col];
    }
  }
  const coef = new Array<number>(size).fill(0);
  for (let row = size - 1; row >= 0; row--) {
    let acc = v[row];
    for (let k = row + 1; k < size; k++) acc -= m[row][k] * coef[k];
    coef[row] = acc / m[row][row];
  }
  return (x) => coef.reduce((a, ci, i) => a + ci * x ** i, 0);
}

/** One side of an error bar: the side's own value, or the shared one. */
const errorOf = (d: Raw, axis: "horizontal" | "vertical", side: "Positive" | "Negative"): number =>
  num(pick(`${axis}${side}ErrorValue`, d) ?? pick(`${axis}ErrorValue`, d) ?? (axis === "vertical" ? pick(`${side.toLowerCase()}ErrorValue`, d) ?? pick("errorValue", d) : undefined));

export function scatter(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const raw = list(ds.dataset);
  const all = raw.flatMap((s) => list(s.data));
  const xs = all.map((d) => num(d.x));
  const ys = all.map((d) => num(d.y));
  const keyItems: Key[] = raw.flatMap((s, i): Key[] => {
    if (!flag(s, "includeInLegend") || !str(s.seriesname)) return [];
    const anchors = flag(s, "drawAnchors", flag(c, "drawAnchors")) && alpha(s, "anchorAlpha", alpha(c, "anchorAlpha")) > 0;
    if (!anchors && !flag(s, "drawLine", flag(c, "drawLine", false))) return [];
    return [{ name: str(s.seriesname), color: paint(pick("anchorBgColor", s) ?? pick("color", s), SERIES[i % SERIES.length]), shape: anchors ? "dot" : "line" }];
  });
  const key = flag(c, "showLegend") && keyItems.length > 1 ? legendRows(keyItems) : { svg: "", top: 88 };
  const zoom = meta.type === "zoomscatter";
  const p = plotArea(c, ds, xs, ys, key.top, zoom ? 11 : 6);
  const { sx, sy, px } = p;
  let out = p.back;
  const texts: Labelled[] = [];
  const middle = str(attr(c, "valuePosition")).toLowerCase() === "middle";

  raw.forEach((s, i) => {
    const data = list(s.data);
    const color = paint(pick("color", s), SERIES[i % SERIES.length]);
    // A line through the points, for series that ask for one.
    if (flag(s, "drawLine", flag(c, "drawLine", false))) {
      const width = Math.max(0.25, num(pick("lineThickness", s, c) ?? 2) * px);
      out += stroke(poly(data.map((d) => [sx(num(d.x)), sy(num(d.y))] as Pt)), onTheme(paint(pick("lineColor", s), color), DIM), width, {
        opacity: alpha(s, "lineAlpha"),
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        "stroke-dasharray": str(pick("dashed", s)) === "1" ? "1.2 0.9" : undefined,
      });
    }
    // Error bars under the points.
    if (meta.type === "errorscatter") {
      const useH = flag(c, "useHorizontalErrorBar", false) || flag(s, "useHorizontalErrorBar", false);
      const useV = flag(c, "useVerticalErrorBar") && flag(s, "useVerticalErrorBar");
      let h = "";
      let v = "";
      for (const d of data) {
        const [x, y] = [num(d.x), num(d.y)];
        const hp = errorOf(d, "horizontal", "Positive");
        const hn = errorOf(d, "horizontal", "Negative");
        const vp = errorOf(d, "vertical", "Positive");
        const vn = errorOf(d, "vertical", "Negative");
        if (useH && (hp || hn)) h += `M${n(sx(x - hn))} ${n(sy(y))}H${n(sx(x + hp))}M${n(sx(x - hn))} ${n(sy(y) - 1)}v2M${n(sx(x + hp))} ${n(sy(y) - 1)}v2`;
        if (useV && (vp || vn)) v += `M${n(sx(x))} ${n(sy(y + vp))}V${n(sy(y - vn))}M${n(sx(x) - 1)} ${n(sy(y + vp))}h2M${n(sx(x) - 1)} ${n(sy(y - vn))}h2`;
      }
      const shared = pick("errorBarColor", s, c);
      const width = (name: string) => Math.max(0.35, num(pick(name, s, c) ?? pick("errorBarThickness", s, c) ?? 1) * px);
      out += stroke(h, onTheme(paint(pick("horizontalErrorBarColor", s, c) ?? shared, color), DIM), width("horizontalErrorBarThickness"));
      out += stroke(v, onTheme(paint(pick("verticalErrorBarColor", s, c) ?? shared, color), DIM), width("verticalErrorBarThickness"));
    }
    const groups = new Map<string, { a: Anchor; pts: Pt[] }>();
    const showValues = flag(s, "showValues", flag(c, "showValues", false));
    for (const d of data) {
      const at: Pt = [sx(num(d.x)), sy(num(d.y))];
      const label = flag(d, "showValue", showValues) ? shownText(attr(d, "displayValue")) : "";
      if (label) texts.push({ x: at[0], y: at[1], label, color: onTheme(paint(pick("valueFontColor", d, s, c), "#3A3F55"), MUTED) });
      if (!flag(d, "drawAnchors", flag(s, "drawAnchors", flag(c, "drawAnchors")))) continue;
      const all = alpha(d, "anchorAlpha", alpha(s, "anchorAlpha", alpha(c, "anchorAlpha")));
      if (all <= 0) continue;
      const bg = paint(pick("anchorBgColor", d) ?? pick("color", d) ?? pick("anchorBgColor", s, c), color);
      const a: Anchor = {
        r: Math.max(0.45, num(pick("anchorRadius", d, s, c) ?? 4) * px),
        fill: onTheme(bg),
        fillAlpha: alpha(d, "anchorBgAlpha", alpha(s, "anchorBgAlpha", alpha(c, "anchorBgAlpha"))) * all,
        border: onTheme(paint(pick("anchorBorderColor", d, s, c), bg)),
        borderWidth: num(pick("anchorBorderThickness", d, s, c) ?? 1) * px,
        sides: num(pick("anchorSides", d, s, c) ?? 0),
      };
      const k = JSON.stringify(a);
      if (!groups.has(k)) groups.set(k, { a, pts: [] });
      groups.get(k)?.pts.push(at);
    }
    out += drawAnchors(groups);
    // A fitted trend, when the series asks FusionCharts for one.
    const degree = flag(s, "showPolynomialRegressionLine", false) ? 2 : flag(s, "showRegressionLine", false) ? 1 : 0;
    const pts = data.map((d) => [num(d.x), num(d.y)] as Pt);
    if (degree && pts.length > degree + 1) {
      const f = fit(pts, degree as 1 | 2);
      const lo = Math.min(...pts.map((q) => q[0]));
      const hi = Math.max(...pts.map((q) => q[0]));
      const line: Pt[] = Array.from({ length: 25 }, (_, k) => lo + ((hi - lo) * k) / 24).map((x) => [sx(x), sy(f(x))]);
      out += stroke(poly(line), paint(pick("regressionLineColor", s), ACCENT), Math.max(0.4, num(pick("regressionLineThickness", s) ?? 1) * px));
    }
  });
  out += p.front + pointLabels(texts, 2.7, middle);
  if (zoom) out += zoomTools();
  return out + key.svg;
}

/** A macro for an edge or the middle of a bubble's box, such as `$dataset.0.set.3.startx`. */
const BUBBLE_EDGE = /^\$dataset\.(\d+)\.set\.(\d+)\.(startx|starty|endx|endy|middlex|middley|centerx|centery|x|y)$/i;

/**
 * An annotation's fill as FusionCharts paints it: one colour, or a gradient through `fillColor` with stops placed by
 * `fillRatio` (each a step on from the last), opacities from `fillAlpha`, at `fillAngle` (0 runs left to right, 270
 * top to bottom), or out from the middle when `fillPattern` is radial.
 */
function annotationFill(item: Raw, id: string): { fill: string; opacity?: number; def: string } {
  const colors = str(attr(item, "fillColor") ?? attr(item, "color"))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const alphas = str(attr(item, "fillAlpha") ?? attr(item, "alpha")).split(",");
  if (colors.length < 2) {
    const a = opt(alphas[0]);
    return { fill: paint(colors[0], ACCENT), opacity: a === undefined || a >= 100 ? undefined : a / 100, def: "" };
  }
  const ratios = str(attr(item, "fillRatio"))
    .split(",")
    .filter((s) => s.trim() !== "")
    .map(Number);
  let offset = 0;
  let opacity = 1;
  const all = colors.map((col, i) => {
    offset = ratios.length ? offset + (ratios[i] ?? 0) : (i / (colors.length - 1)) * 100;
    const a = opt(alphas[i]);
    if (a !== undefined && !Number.isNaN(a)) opacity = a / 100;
    return { offset, look: `${paint(col, "#000000")}|${opacity}` };
  });
  if (all.every((s) => s.look === all[0].look)) {
    const [color, alphaOf] = all[0].look.split("|");
    return { fill: color, opacity: Number(alphaOf) < 1 ? Number(alphaOf) : undefined, def: "" };
  }
  // The colours at the ends carry on to the edges, so an end stop that repeats its neighbour adds nothing.
  const stops = all
    .filter((s, i) => !((i === 0 && all[1].look === s.look) || (i === all.length - 1 && all[i - 1].look === s.look)))
    .map((s) => {
      const [color, alphaOf] = s.look.split("|");
      return el("stop", { offset: `${n(s.offset)}%`, "stop-color": color, "stop-opacity": Number(alphaOf) < 1 ? Number(alphaOf) : undefined });
    })
    .join("");
  const pattern = str(attr(item, "fillPattern")).toLowerCase();
  if (pattern === "radial" || pattern === "1") return { fill: `url(#${id})`, def: el("radialGradient", { id }, stops) };
  // Raphael's direction for a gradient angle, scaled so the longer side of the vector spans the box; SVG's defaults left out.
  const turn = (-num(attr(item, "fillAngle")) * Math.PI) / 180;
  const v = [Math.cos(turn), Math.sin(turn)];
  const k = 1 / (Math.max(Math.abs(v[0]), Math.abs(v[1])) || 1);
  const [vx, vy] = v.map((u) => Math.round(u * k * 100) / 100 || 0);
  const ends = { x1: vx < 0 ? -vx : 0, y1: vy < 0 ? -vy : 0, x2: Math.max(0, vx), y2: Math.max(0, vy) };
  const given = { x1: ends.x1 || undefined, y1: ends.y1 || undefined, x2: ends.x2 === 1 ? undefined : ends.x2, y2: ends.y2 || undefined };
  return { fill: `url(#${id})`, def: el("linearGradient", { id, ...given }, stops) };
}

/**
 * Shapes an annotation pins to bubbles with `$dataset.<i>.set.<j>` macros, such as the flags on packed bubbles. A
 * rectangle spans its bubble's box or part of it, with its rounded corners (pixels, at `px` units each) and its fill. A
 * path, such as a star, is drawn around its bubble's middle and scales from its group's `origW` and `origH` to `side`, the
 * plot's shorter side. Groups draw below the bubbles unless `showBelow` is 0. `on` lists the bubbles that rectangles
 * cover, as "<i>.<j>".
 */
function pinnedShapes(ds: Raw, spot: (i: number, j: number) => { at: Pt; r: number } | undefined, px: number, side: number) {
  const out = { below: "", above: "", on: new Set<string>(), texts: [] as Labelled[] };
  let count = 0;
  for (const group of list(attr((ds.annotations ?? {}) as Raw, "groups"))) {
    const below = str(attr(group, "showBelow")) !== "0";
    const scale = side / Math.min(num(attr(group, "origW")) || 706, num(attr(group, "origH")) || 430);
    for (const item of list(group.items)) {
      const [atX, atY] = ["x", "y"].map((name) => BUBBLE_EDGE.exec(str(attr(item, name)).replace(/\s+/g, "")));
      const pin = str(item.type).toLowerCase() === "text" && atX && atY ? spot(Number(atX[1]), Number(atX[2])) : undefined;
      if (pin) out.texts.push({ x: pin.at[0], y: pin.at[1], label: str(item.text), color: MUTED });
      const middle = str(item.type).toLowerCase() === "path" && atX && atY ? spot(Number(atX[1]), Number(atX[2])) : undefined;
      if (middle) {
        const d = str(item.path).replace(/-?\d+(\.\d+)?/g, (v) => n(Number(v) * scale));
        const shape = el("path", { d, transform: `translate(${n(middle.at[0])} ${n(middle.at[1])})`, fill: str(item.color) });
        if (below) out.below += shape;
        else out.above += shape;
      }
      if (!["rectangle", "rect"].includes(str(item.type).toLowerCase())) continue;
      const pins = ["x", "y", "toX", "toY"].map((name) => BUBBLE_EDGE.exec(str(attr(item, name)).replace(/\s+/g, "")));
      const ends = pins.map((m) => {
        const s = m ? spot(Number(m[1]), Number(m[2])) : undefined;
        if (!m || !s) return undefined;
        const edge = m[3].toLowerCase();
        const mid = edge.endsWith("x") ? s.at[0] : s.at[1];
        return edge.startsWith("start") ? mid - s.r : edge.startsWith("end") ? mid + s.r : mid;
      });
      const [x0, y0, x1, y1] = ends;
      if (x0 === undefined || y0 === undefined || x1 === undefined || y1 === undefined) continue;
      const [w, h] = [Math.abs(x1 - x0), Math.abs(y1 - y0)];
      const round = num(attr(item, "radius")) * px;
      const paintIt = annotationFill(item, `pin${count++}`);
      const shape = el("rect", {
        x: Math.min(x0, x1),
        y: Math.min(y0, y1),
        width: w,
        height: h,
        rx: round > 0 ? Math.min(round, w / 2) : undefined,
        ry: round > 0 ? Math.min(round, h / 2) : undefined,
        fill: paintIt.fill,
        opacity: paintIt.opacity,
      });
      if (below) out.below += paintIt.def + shape;
      else out.above += paintIt.def + shape;
      pins.forEach((m) => m && out.on.add(`${m[1]}.${m[2]}`));
    }
  }
  return out;
}

export function bubble(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const raw = list(ds.dataset);
  const all = raw.flatMap((s) => list(s.data));
  const keyItems: Key[] = raw
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => flag(s, "includeInLegend") && str(s.seriesname) && alpha(s, "alpha") > 0)
    .map(({ s, i }) => ({ name: str(s.seriesname), color: paint(pick("color", s), SERIES[i % SERIES.length]), shape: "dot" }));
  const key = flag(c, "showLegend") && keyItems.length > 1 ? legendRows(keyItems) : { svg: "", top: 88 };
  const p = plotArea(
    c,
    ds,
    all.map((d) => num(d.x)),
    all.map((d) => num(d.y)),
    key.top,
  );
  const { box, sx, sy, px } = p;
  // FusionCharts sizes the largest bubble to an eighth of the plot's shorter side, times the chart's bubble scale.
  const zmax = Math.max(...all.map((d) => Math.abs(num(d.z))), 1e-9);
  const rmax = (num(attr(c, "bubbleScale")) || 1) * (Math.min(box.x1 - box.x0, box.y1 - box.y0) / 8);
  const border = flag(c, "showPlotBorder", true);
  const borderColor = onTheme(colour(c, "plotBorderColor", ""));
  const borderWidth = Math.max(0.3, num(attr(c, "plotBorderThickness") ?? 1) * px);
  const spots = raw.map((s) => list(s.data).map((d) => ({ at: [sx(num(d.x)), sy(num(d.y))] as Pt, r: Math.sqrt(Math.abs(num(d.z)) / zmax) * rmax })));
  const pinned = pinnedShapes(ds, (i, j) => spots[i]?.[j], px, Math.min(box.x1 - box.x0, box.y1 - box.y0));
  const valueBg = attr(c, "valueBgColor") ? { color: onTheme(colour(c, "valueBgColor", "")), opacity: alpha(c, "valueBgAlpha") } : undefined;
  let out = p.back + pinned.below;
  const texts: Labelled[] = [];
  // Values the chart sets larger, such as a Venn diagram's counts, are larger here too.
  const size = Math.max(2.6, num(attr(c, "valueFontSize")) * px);
  raw.forEach((s, i) => {
    const color = paint(pick("color", s), SERIES[i % SERIES.length]);
    let rings = "";
    const opacity = alpha(s, "alpha", alpha(c, "plotFillAlpha", 0.75));
    const showValues = flag(s, "showValues", flag(c, "showValues", false));
    list(s.data).forEach((d, j) => {
      const { at, r } = spots[i][j];
      const tint = paint(d.color, color);
      // A bubble painted by annotations (a flag) is see-through: it keeps only its ring.
      const covered = pinned.on.has(`${i}.${j}`);
      if (opacity > 0) out += fill(dots([at], r), tint, opacity, border ? { stroke: borderColor || tint, "stroke-width": borderColor ? borderWidth : 0.3 } : {});
      else if (covered && border) rings += dots([at], r);
      const label = showValues ? shownText(attr(d, "displayValue")) : "";
      // Names sit inside their bubble when they fit; a hidden series of labels (a Venn diagram's counts) always shows.
      const painted = opacity > 0 || covered;
      if (label && (!painted || textWidth(label, size) < r * 1.9)) texts.push({ x: at[0], y: at[1], label, color: painted ? INK : MUTED, bg: valueBg });
    });
    out += stroke(rings, onTheme(colour(s, "plotBorderColor", "")) || borderColor || MUTED, borderWidth, { opacity: alpha(s, "plotBorderAlpha", alpha(c, "plotBorderAlpha", 0.95)) });
  });
  return out + pinned.above + p.front + pointLabels(texts, size, true) + pointLabels(pinned.texts, 2.6, true) + key.svg;
}

/* Box and whisker, error bars and error lines */

/** Min, quartiles (medians of the lower and upper halves) and max of raw values, as the box plot draws them. */
export function fiveNumbers(values: number[]): { min: number; q1: number; median: number; q3: number; max: number; mean: number } {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  const median = (a: number[]) => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2);
  const half = Math.floor(v.length / 2);
  const lower = half ? v.slice(0, half) : v;
  const upper = half ? v.slice(v.length - half) : v;
  return { min: v[0], q1: median(lower), median: median(v), q3: median(upper), max: v[v.length - 1], mean: v.reduce((a, b) => a + b, 0) / (v.length || 1) };
}

/** One box: from the point's own figures, or worked out from its raw values. */
function boxOf(d: Raw): ReturnType<typeof fiveNumbers> & { outliers: number[]; ownMean?: number } {
  const outliers = str(d.outliers)
    .split(",")
    .filter((s) => s.trim())
    .map(Number);
  if (d.value !== undefined && str(d.value) !== "") return { ...fiveNumbers(str(d.value).split(",").map(Number)), outliers };
  const f = (k: string) => num(d[k]);
  return { min: f("min"), q1: f("q1"), median: f("median"), q3: f("q3"), max: f("max"), mean: f("mean"), ownMean: opt(d.mean), outliers };
}

/** Category labels under the plot, up to two lines each, fitted to their slot. */
function slotLabels(box: Box, cats: string[], at: (i: number) => number): string {
  const slot = (box.x1 - box.x0) / Math.max(1, cats.length);
  let out = "";
  cats.forEach((label, i) => {
    const lines = label
      .split(/\{br\}/i)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2);
    lines.forEach((l, k) => {
      const size = k ? 2.6 : 3.1;
      out += text(at(i), box.y1 + 4.2 + k * 3.2, clip(l, Math.floor((slot - 1) / (size * 0.56))), { anchor: "middle", size, color: k ? DIM : undefined });
    });
  });
  return out;
}

export function spread(meta: ChartMeta, ds: Raw): string {
  const c = chartOf(ds);
  const cats = labels(ds);
  const raw = list(ds.dataset);
  const isBox = meta.type === "boxandwhisker2d";
  const lines = cats.some((l) => /\{br\}/i.test(l)) ? 2 : 1;
  const boxes = isBox ? raw.map((s) => list(s.data).map(boxOf)) : [];
  const errors = raw.map((s) =>
    list(s.data).map((d) => {
      const v = num(d.value);
      const up = num(pick("positiveErrorValue", d) ?? pick("errorValue", d));
      const down = num(pick("negativeErrorValue", d) ?? pick("errorValue", d));
      return { v, up, down, has: d.value !== undefined && str(d.value) !== "" };
    }),
  );
  const values = isBox ? boxes.flat().flatMap((b) => [b.min, b.max, ...b.outliers]) : errors.flat().filter((e) => e.has).flatMap((e) => [e.v - e.down, e.v + e.up]);
  const keyItems: Key[] = [];
  if (isBox && flag(c, "showMean", false)) keyItems.push({ name: "Mean", color: INK, shape: "diamond" });
  if (isBox && boxes.flat().some((b) => b.outliers.length)) keyItems.push({ name: "Outliers", color: paint(attr(c, "outlierIconColor"), "#EF4444"), shape: "triangle" });
  raw.forEach((s, i) => {
    if (flag(s, "includeInLegend") && str(s.seriesname) && raw.length > 1) keyItems.push({ name: str(s.seriesname), color: paint(pick("color", s), SERIES[i % SERIES.length]) });
  });
  const key = flag(c, "showLegend") && keyItems.length ? legendRows(keyItems) : { svg: "", top: 88 };
  const ya = axisOf(c, true, values);
  const unit = { decimals: ya.decimals };
  const yText = ya.values.map((v) => fcValue(v, c, unit));
  const left = Math.max(...yText.map((t) => textWidth(t, LABEL)));
  const box: Box = { x0: 6 + left, x1: W - 6, y0: 6, y1: key.top - (lines === 2 ? 9 : 6) };
  const sy = scale(ya.lo, ya.hi, box.y1, box.y0);
  const px = (box.y1 - box.y0) / 280;
  const slot = (box.x1 - box.x0) / Math.max(1, cats.length);
  const at = (i: number) => box.x0 + slot * (i + 0.5);
  const yStep = Math.max(1, Math.ceil(5 / ((box.y1 - box.y0) / Math.max(1, ya.values.length - 1))));
  let out = stroke(ya.values.map((v) => hline(box.x0, box.x1, sy(v))).join(""), GRID, 0.35) + stroke(hline(box.x0, box.x1, box.y1), AXIS, 0.45);
  out += g({ "font-size": LABEL, "text-anchor": "end" }, ya.values.map((v, i) => (i % yStep === 0 ? text(box.x0 - 2, sy(v) + 1.2, yText[i]) : "")).join(""));
  out += slotLabels(box, cats, at);
  const errorColor = onTheme(colour(c, "errorBarColor", "#666B80"));
  const errorWidth = Math.max(0.4, num(attr(c, "errorBarThickness") ?? 1) * px);
  const cap = Math.max(1.2, (num(attr(c, "errorBarWidth")) || 8) * px * 0.5);

  if (isBox) {
    let whiskers = "";
    let marks = "";
    const share = raw.length > 1 ? 0.8 / raw.length : cats.length <= 2 ? 0.8 : 0.55;
    raw.forEach((s, si) => {
      const base = paint(pick("color", s), SERIES[si % SERIES.length]);
      list(s.data).forEach((d, i) => {
        const b = boxes[si][i];
        if (!Number.isFinite(b.median)) return;
        const w = slot * share;
        const x = at(i) + (si - (raw.length - 1) / 2) * w;
        const upper = paint(pick("upperBoxColor", d, s, c), base);
        const lower = paint(pick("lowerBoxColor", d, s, c), mix(upper, "#ffffff", 0.5));
        whiskers += `${vline(x, sy(b.max), sy(b.q3))}${vline(x, sy(b.q1), sy(b.min))}${hline(x - w / 4, x + w / 4, sy(b.max))}${hline(x - w / 4, x + w / 4, sy(b.min))}`;
        out += fill(rect(x - w / 2, sy(b.q3), w, sy(b.median) - sy(b.q3)), upper) + fill(rect(x - w / 2, sy(b.median), w, sy(b.q1) - sy(b.median)), lower);
        if (flag(c, "showMean", false)) {
          const [mx, my] = [x, sy(b.ownMean ?? b.mean)];
          marks += fill(`M${n(mx)} ${n(my - 1.4)}l1.4 1.4l-1.4 1.4l-1.4 -1.4z`, onTheme(colour(c, "meanIconColor", "#1F2333"), INK));
        }
        for (const o of b.outliers) marks += fill(`M${n(x)} ${n(sy(o) - 1.3)}l1.3 2.3h-2.6z`, paint(attr(c, "outlierIconColor"), "#EF4444"));
      });
    });
    return out + stroke(whiskers, MUTED, 0.45) + marks + key.svg;
  }

  let bars = "";
  let whiskers = "";
  const fillAlpha = alpha(c, "plotFillAlpha");
  const base = Math.max(ya.lo, Math.min(0, ya.hi));
  raw.forEach((s, si) => {
    const color = paint(pick("color", s), SERIES[si % SERIES.length]);
    const pts: Pt[] = [];
    errors[si].forEach((e, i) => {
      if (!e.has) return;
      const d = list(s.data)[i];
      const x = at(i) + (meta.type === "errorbar2d" ? (si - (raw.length - 1) / 2) * ((slot * 0.6) / raw.length) : 0);
      if (meta.type === "errorbar2d") {
        const w = (slot * 0.6) / raw.length;
        bars += fill(rect(x - w / 2, Math.min(sy(e.v), sy(base)), w, Math.abs(sy(base) - sy(e.v))), paint(d.color, color), fillAlpha);
      }
      pts.push([x, sy(e.v)]);
      if (e.up || e.down) whiskers += `${vline(x, sy(e.v + e.up), sy(e.v - e.down))}${hline(x - cap, x + cap, sy(e.v + e.up))}${hline(x - cap, x + cap, sy(e.v - e.down))}`;
    });
    if (meta.type === "errorline") {
      const lineColor = paint(pick("color", s), color);
      bars += stroke(poly(pts), lineColor, Math.max(0.5, num(attr(c, "lineThickness") ?? 2) * px), { "stroke-linejoin": "round" });
      if (flag(c, "drawAnchors")) {
        const r = Math.max(0.8, num(pick("anchorRadius", s, c) ?? 4) * px);
        bars += points(pts, r + 0.35, SURFACE) + points(pts, r, paint(pick("anchorBgColor", s), lineColor));
      }
    }
  });
  const errors2 = stroke(whiskers, meta.type === "errorline" ? onTheme(colour(c, "errorBarColor", "#666B80")) : errorColor, errorWidth);
  // Bars sit under their error bars; a line's error bars sit under its anchors.
  return out + (meta.type === "errorline" ? errors2 + bars : bars + errors2) + key.svg;
}
