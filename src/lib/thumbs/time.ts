import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ChartMeta } from "@/lib/catalog";
import type { ChartConfig } from "@/lib/builders";
import {
  baseline,
  categoryLabelsX,
  fmt,
  labelWidth,
  legend,
  linear,
  live,
  scrollbarX,
  scrollbarY,
  ticks,
  TICK,
  unitOf,
  valueAxisY,
  type Box,
  type LegendItem,
  type Ticks,
  type Unit,
} from "@/lib/thumbs/frame";
import { labels, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import { AXIS, BRAND, CORAL, DIM, GREEN, GRID, INK, MUTED, SERIES, SURFACE, clip, el, fill, g, hline, n, poly, rect, stroke, text, textWidth, vline, W, type Pt } from "@/lib/thumbs/svg";
import { XRS_FILE, XRS_START, XRS_STEP } from "@/lib/xrs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 86_400_000;

const plotBox = (yUnit: Unit, t: Ticks, y1 = 77): Box => ({ x0: 9.5 + labelWidth(t, yUnit), x1: W - 7, y0: 9, y1 });

/**
 * The light theme's ink and surface colours, as a builder writes them into a chart, drawn as the theme colours
 * instead: one tile serves both themes, and dark text on a dark tile would vanish.
 */
const THEMED: Record<string, string> = { "#1f2333": INK, "#3a3f55": MUTED, "#666b80": DIM, "#ffffff": SURFACE };
const hue = (c: unknown, fallback: string): string => {
  const hex = paint(c, fallback);
  return THEMED[hex.toLowerCase()] ?? hex;
};

/**
 * Round ticks for an axis whose chart may fix either end: a fixed end stays exactly where the chart puts it (with a
 * label there when `limits` is set, as FusionCharts labels its axis limits), a free end rounds out.
 */
function axisTicks(lo: number, hi: number, min?: number, max?: number, count?: number, limits = false): Ticks {
  const a = min ?? lo;
  const b = max ?? hi;
  const t = ticks(a, b > a ? b : a + 1, count);
  const from = min ?? t.lo;
  const to = max ?? t.hi;
  const values = t.values.filter((v) => v >= from - 1e-9 && v <= to + 1e-9);
  if (limits && min !== undefined && Math.abs(values[0] - min) > 1e-9) values.unshift(min);
  if (limits && max !== undefined && Math.abs(values[values.length - 1] - max) > 1e-9) values.push(max);
  return { lo: from, hi: to, values };
}

/* FusionCharts candlestick charts (not FusionTime): price on the right, as the chart draws it. */

interface Candle {
  x: number;
  o: number;
  h: number;
  l: number;
  c: number;
  color?: string;
}

function candlesOf(ds: Raw): Candle[] {
  return list(list(ds.dataset)[0]?.data).map((d, i) => ({
    x: opt(d.x) ?? i + 1,
    o: num(d.open),
    h: num(d.high),
    l: num(d.low),
    c: num(d.close),
    color: d.color === undefined ? undefined : paint(d.color, GREEN),
  }));
}

/** The price axis: the chart's own limits and number of divisions when it sets them, round ticks otherwise. */
function priceTicks(c: Raw, lo: number, hi: number): Ticks {
  const min = opt(c.PYAxisMinValue ?? c.pYAxisMinValue);
  const max = opt(c.PYAxisMaxValue ?? c.pYAxisMaxValue);
  if (min === undefined || max === undefined) return ticks(lo, hi);
  const steps = (opt(c.numPDivLines) ?? 3) + 1;
  return { lo: min, hi: max, values: Array.from({ length: steps + 1 }, (_, i) => min + ((max - min) * i) / steps) };
}

/** One candlestick chart in `box`: zones, trend lines, candles in their own colours, pattern names and labels. */
function candlePlot(ds: Raw, box: Box, withLabels: boolean): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit = unitOf(c);
  const bars = candlesOf(ds);
  if (!bars.length) return "";
  const trends = list(ds.trendset).map((set) => ({
    color: hue(set.color, DIM),
    width: 0.3 + num(set.thickness ?? 1) * 0.2,
    opacity: (opt(set.alpha) ?? 100) / 100,
    pts: list(set.set).map((p): [number, number] => [num(p.x), num(p.value)]),
  }));
  const values = [...bars.flatMap((b) => [b.l, b.h]), ...trends.flatMap((t) => t.pts.map((p) => p[1]))];
  const t = priceTicks(c, Math.min(...values), Math.max(...values));
  const y = linear(t, box.y1, box.y0);
  const lo = Math.min(...bars.map((b) => b.x)) - 0.5;
  const hi = Math.max(...bars.map((b) => b.x)) + 0.5;
  const x = (v: number) => box.x0 + ((v - lo) / (hi - lo)) * (box.x1 - box.x0);
  const band = (box.x1 - box.x0) / (hi - lo);
  const showAxis = str(c.showYAxisValues) !== "0";
  let out = "";
  if (str(c.numPDivLines) !== "0" || showAxis) out += valueAxisY(box, t, y, unit, "right", str(c.numPDivLines) !== "0", { labels: showAxis });
  for (const zone of list(list(ds.vtrendlines)[0]?.line)) {
    if (str(zone.istrendzone ?? zone.isTrendZone) !== "1") continue;
    const a = x(num(zone.startvalue ?? zone.startValue));
    const b = x(num(zone.endvalue ?? zone.endValue));
    out += fill(rect(a, box.y0, b - a, box.y1 - box.y0), hue(zone.color, GRID), Math.max(0.1, (opt(zone.alpha) ?? 30) / 100));
  }
  if (withLabels) out += baseline(box);
  for (const tr of trends) out += stroke(poly(tr.pts.map(([px, py]): Pt => [x(px), y(py)])), tr.color, tr.width, { opacity: tr.opacity < 1 ? tr.opacity : undefined, "stroke-linejoin": "round" });
  const bull = paint(c.bullFillColor, GREEN);
  const bear = paint(c.bearFillColor, CORAL);
  const byColour = new Map<string, { body: string; wick: string }>();
  const w = Math.max(0.4, band * 0.55);
  for (const b of bars) {
    const color = b.color ?? (b.c >= b.o ? bull : bear);
    const p = byColour.get(color) ?? { body: "", wick: "" };
    p.wick += vline(x(b.x), y(b.h), y(b.l));
    p.body += rect(x(b.x) - w / 2, y(Math.max(b.o, b.c)), w, Math.max(0.5, Math.abs(y(b.o) - y(b.c))));
    byColour.set(color, p);
  }
  for (const [color, p] of byColour) out += stroke(p.wick, color, band < 2.5 ? 0.3 : 0.4) + fill(p.body, color);
  // Pattern names the chart writes over its candles, at the top or the bottom of the plot.
  for (const item of list(list((ds.annotations as Raw | undefined)?.groups).flatMap((gr) => list(gr.items)))) {
    const at = /^\$dataset\.0\.set\.(\d+)\.x$/.exec(str(item.x));
    if (str(item.type) !== "text" || !at || !bars[Number(at[1])]) continue;
    const label = str(item.text);
    const half = textWidth(label, 2.8) / 2;
    const cx = Math.min(Math.max(x(bars[Number(at[1])].x), box.x0 + half), box.x1 - half);
    const cy = str(item.y).includes("canvasEndY") ? box.y1 - 1.6 : box.y0 + 3;
    out += text(cx, cy, label, { anchor: "middle", size: 2.8, weight: 600, color: hue(item.color, MUTED) });
  }
  if (withLabels && str(c.showLabels) !== "0") {
    const cats = list(list(ds.categories)[0]?.category).filter((cat) => str(cat.label).trim());
    let right = -Infinity;
    let row = "";
    cats.forEach((cat, i) => {
      const label = str(cat.label);
      const cx = x(opt(cat.x) ?? i + 1);
      const half = textWidth(label, TICK) / 2;
      if (cx - half < right + 1.5 || cx + half > W - 1) return;
      row += text(cx, box.y1 + 5, label);
      right = cx + half;
    });
    out += g({ "font-size": TICK, "text-anchor": "middle" }, row);
  }
  return out;
}

export function candlestick(meta: ChartMeta, ds: Raw, config: ChartConfig): string {
  // A grid of small candlestick charts: the tile shows the whole grid, each chart with its own scale.
  const grid = config.grid;
  if (grid?.charts.length) {
    const cols = Math.max(1, Math.min(grid.columns, grid.charts.length));
    const rows = Math.ceil(grid.charts.length / cols);
    const gap = 4;
    const cw = (W - 12 - gap * (cols - 1)) / cols;
    const ch = (84 - 6 - gap * (rows - 1)) / rows;
    return grid.charts
      .map((chart, i) => {
        const c = (chart.dataSource.chart ?? {}) as Raw;
        const right = str(c.showYAxisValues) === "0" ? 0 : 9;
        const x0 = 6 + (i % cols) * (cw + gap);
        const y0 = 6 + Math.floor(i / cols) * (ch + gap);
        return candlePlot(chart.dataSource as Raw, { x0, x1: x0 + cw - right, y0, y1: y0 + ch }, false);
      })
      .join("");
  }
  const c = (ds.chart ?? {}) as Raw;
  const bars = candlesOf(ds);
  const probe = priceTicks(c, Math.min(...bars.map((b) => b.l)), Math.max(...bars.map((b) => b.h)));
  return candlePlot(ds, { x0: 8, x1: W - 6.5 - labelWidth(probe, unitOf(c)), y0: 9, y1: 77 }, true);
}

/* Renko and line-break charts: floating boxes, stacked on a hidden base series. */

export interface Block {
  lo: number;
  hi: number;
  color: string;
}

/** The boxes of a renko or line-break chart: each one floats from its hidden base to the base plus its own size. */
export function floatingBlocks(ds: Raw): Block[] {
  const [base, block] = list(ds.dataset);
  const bases = list(base?.data);
  return list(block?.data).map((d, i) => {
    const lo = num(bases[i]?.value);
    return { lo, hi: lo + num(d.value), color: paint(d.color, BRAND) };
  });
}

export function blocks(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit = unitOf(c);
  const items = floatingBlocks(ds);
  if (!items.length) return "";
  const t = axisTicks(Math.min(...items.map((b) => b.lo)), Math.max(...items.map((b) => b.hi)), opt(c.yAxisMinValue), opt(c.yAxisMaxValue), undefined, true);
  const box = plotBox(unit, t);
  const y = linear(t, box.y1, box.y0);
  const band = (box.x1 - box.x0) / items.length;
  const gap = Math.min(0.35, band * 0.1);
  const byColour = new Map<string, string>();
  items.forEach((b, i) => byColour.set(b.color, (byColour.get(b.color) ?? "") + rect(box.x0 + band * i + gap / 2, y(b.hi), band - gap, y(b.lo) - y(b.hi))));
  let out = valueAxisY(box, t, y, unit) + baseline(box);
  for (const [color, d] of byColour) out += fill(d, color);
  return out + categoryLabelsX(box, labels(ds), (i) => box.x0 + band * (i + 0.5), { step: opt(c.labelStep) });
}

/* Point and figure: columns of X boxes while the price rises and O boxes while it falls, on a one-box grid. */

export function pointFigure(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit = unitOf(c);
  const sets = list(ds.dataset);
  const all = sets.flatMap((s) => list(s.data));
  const lo = opt(c.yAxisMinValue) ?? Math.min(...all.map((d) => num(d.y))) - 1;
  const hi = opt(c.yAxisMaxValue) ?? Math.max(...all.map((d) => num(d.y))) + 1;
  const divs = opt(c.numDivLines) ?? 4;
  const step = (hi - lo) / (divs + 1);
  const every = opt(c.yAxisValuesStep) ?? 1;
  const gridValues = Array.from({ length: divs + 2 }, (_, i) => lo + step * i);
  const t: Ticks = { lo, hi, values: gridValues.filter((_, i) => i % every === 0 || i === divs + 1) };
  const box = plotBox(unit, t, 76);
  const y = linear(t, box.y1, box.y0);
  const xlo = opt(c.xAxisMinValue) ?? 0.5;
  const xhi = opt(c.xAxisMaxValue) ?? Math.max(...all.map((d) => num(d.x))) + 0.5;
  const x = (v: number) => box.x0 + ((v - xlo) / (xhi - xlo)) * (box.x1 - box.x0);
  const cell = Math.abs(y(lo + step) - y(lo));
  let out = stroke(gridValues.map((v) => hline(box.x0, box.x1, y(v))).join(""), GRID, 0.2) + valueAxisY(box, t, y, unit, "left", false) + baseline(box);
  const keys: LegendItem[] = [];
  for (const set of sets) {
    const color = paint(set.color, BRAND);
    const sides = num(set.anchorsides ?? set.anchorSides);
    const radius = num(set.anchorradius ?? set.anchorRadius);
    let d = "";
    for (const p of list(set.data)) {
      const [px, py] = [x(num(p.x)), y(num(p.y))];
      const r = cell * 0.42;
      if (str(p.displayvalue ?? p.displayValue) === "X") d += `M${n(px - r)} ${n(py - r)}l${n(2 * r)} ${n(2 * r)}M${n(px + r)} ${n(py - r)}l${n(-2 * r)} ${n(2 * r)}`;
      else if (sides >= 3 && radius > 5) {
        // A breakout box: a square drawn round the box that broke out.
        const s = cell * 0.95;
        d += rect(px - s, py - s, 2 * s, 2 * s);
      } else d += `M${n(px - r)} ${n(py)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
    }
    out += stroke(d, color, Math.max(0.3, cell * 0.16));
    keys.push({ name: str(set.seriesname ?? set.seriesName), color, shape: "dot" });
  }
  return out + legend(keys);
}

/** Kagi lines: a new column at every 2% reversal; thick (rally) above the last shoulder, thin (decline) below the last waist. */
export function kagi(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit: Unit = { pre: str(c.numberPrefix) };
  const pct = num(c.reversalPercentage ?? 2) / 100;
  const data = list(ds.data).map((d) => ({ label: str(d.label), value: num(d.value) }));
  const segments: { from: number; to: number; day: string }[] = [];
  let start = data[0].value;
  let ext = start;
  let dir = 0;
  let day = data[0].label;
  for (const { value: v, label } of data.slice(1)) {
    if (dir === 0) {
      if (Math.abs(v - start) / start >= pct) {
        dir = Math.sign(v - start);
        ext = v;
      }
    } else if ((dir > 0 && v > ext) || (dir < 0 && v < ext)) ext = v;
    else if ((dir > 0 && (ext - v) / ext >= pct) || (dir < 0 && (v - ext) / ext >= pct)) {
      segments.push({ from: start, to: ext, day });
      start = ext;
      ext = v;
      dir = -dir;
      day = label;
    }
  }
  segments.push({ from: start, to: ext, day });

  const values = segments.flatMap((s) => [s.from, s.to]);
  const t = ticks(Math.min(...values), Math.max(...values));
  const box = plotBox(unit, t);
  const y = linear(t, box.y1, box.y0);
  const step = (box.x1 - box.x0 - 4) / Math.max(1, segments.length - 1);
  const x = (i: number) => box.x0 + 2 + step * i;
  const rally = paint(c.rallyColor, GREEN);
  const decline = paint(c.declineColor, CORAL);
  let thick = "";
  let thin = "";
  let yang = segments[0].to > segments[0].from;
  let shoulder = Math.max(segments[0].from, segments[0].to);
  let waist = Math.min(segments[0].from, segments[0].to);
  segments.forEach((s, i) => {
    const up = s.to > s.from;
    const add = (a: number, b: number) => {
      if (yang) thick += vline(x(i), y(a), y(b));
      else thin += vline(x(i), y(a), y(b));
    };
    if (up && !yang && s.to > shoulder) {
      add(s.from, shoulder);
      yang = true;
      add(shoulder, s.to);
    } else if (!up && yang && s.to < waist) {
      add(s.from, waist);
      yang = false;
      add(waist, s.to);
    } else add(s.from, s.to);
    if (up) shoulder = s.to;
    else waist = s.to;
    if (i < segments.length - 1) {
      if (yang) thick += hline(x(i), x(i + 1), y(s.to));
      else thin += hline(x(i), x(i + 1), y(s.to));
    }
  });
  const dayLabels = segments.map((s) => s.day.replace("Day ", "D"));
  return (
    valueAxisY(box, t, y, unit) +
    baseline(box) +
    categoryLabelsX(box, dayLabels, x) +
    stroke(thin, decline, 0.55, { "stroke-linecap": "square" }) +
    stroke(thick, rally, 1.2, { "stroke-linecap": "square" })
  );
}

export function waterfall(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit = unitOf(c);
  const data = list(ds.data);
  let run = 0;
  // Each step keeps the colour the chart gives it: the first total, the gains, the losses and the closing total.
  const steps = data.map((d) => {
    if (str(d.isSum) === "1") return { label: str(d.label), from: 0, to: run, color: paint(d.color, BRAND), sum: true };
    const v = num(d.value);
    const s = { label: str(d.label), from: run, to: run + v, color: paint(d.color, v >= 0 ? GREEN : CORAL), sum: false };
    run += v;
    return s;
  });
  // A little headroom for the value labels above the bars.
  const t = ticks(0, Math.max(...steps.map((s) => Math.max(s.from, s.to))) * 1.1);
  const box = plotBox(unit, t);
  const y = linear(t, box.y1, box.y0);
  const band = (box.x1 - box.x0) / steps.length;
  const at = (i: number) => box.x0 + band * (i + 0.5);
  const w = band * 0.56;
  const byColor = new Map<string, string>();
  let connectors = "";
  let values = "";
  steps.forEach((s, i) => {
    const top = y(Math.max(s.from, s.to));
    const bottom = y(Math.min(s.from, s.to));
    byColor.set(s.color, (byColor.get(s.color) ?? "") + rect(at(i) - w / 2, top, w, bottom - top));
    if (i < steps.length - 1) connectors += hline(at(i) + w / 2, at(i + 1) - w / 2, y(s.to));
    values += text(at(i), top - 1.4, fmt(s.sum ? s.to : s.to - s.from, { ...unit, suf: "" }), { anchor: "middle" });
  });
  let out = valueAxisY(box, t, y, unit) + baseline(box) + categoryLabelsX(box, steps.map((s) => s.label), at);
  for (const [color, d] of byColor) out += fill(d, color);
  return out + stroke(connectors, AXIS, 0.4, { "stroke-dasharray": "1 0.8" }) + g({ "font-size": 3 }, values);
}

/* Gantt charts */

/** Day number of a Gantt date, written yyyy-mm-dd or mm/dd/yyyy. An end date is exclusive: the bar stops as it begins. */
const day = (date: string): number => {
  if (date.includes("-")) return Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY;
  const [m, d, yr] = date.split("/").map(Number);
  return Date.UTC(yr, m - 1, d) / DAY;
};

const pct = (v: unknown, fallback: number): number => (v === undefined || v === "" ? fallback : num(String(v).replace("%", "")) / 100);

/** A five-pointed star or a diamond, the shapes a Gantt chart's milestones take. */
function milestone(cx: number, cy: number, r: number, star: boolean): string {
  const pts: Pt[] = [];
  const k = star ? 10 : 4;
  for (let i = 0; i < k; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / k;
    const rr = star && i % 2 ? r * 0.45 : r;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  return poly(pts, true);
}

/** A Gantt label without the spaces that keep it off its column's edges. Those that indent it under its phase stay. */
const ganttLabel = (v: unknown) => str(v).replace(/^\u00a0{2}|\u00a0+$/g, "");

export function gantt(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const rowsDef = list(ds.categories);
  const outer = list(rowsDef[0]?.category);
  const inner = list(rowsDef[rowsDef.length - 1]?.category);
  const allProcesses = list((ds.processes as Raw | undefined)?.process);
  const tasks = list((ds.tasks as Raw | undefined)?.task);
  const start = day(str(inner[0]?.start));
  const last = day(str(inner[inner.length - 1]?.end));
  // A chart that scrolls shows the rows and days in its window; the thumbnail draws the same window.
  const rowsInView = str(c.useVerticalScrolling) === "1" ? Math.min(allProcesses.length, 12) : allProcesses.length;
  const paneDays = str(c.ganttPaneDurationUnit) === "d" ? num(c.ganttPaneDuration) : 0;
  const end = paneDays ? Math.min(last, start + paneDays) : last;
  const processes = allProcesses.slice(0, rowsInView);
  const scrolls = rowsInView < allProcesses.length;
  const twoRows = rowsDef.length > 1;
  const top = twoRows ? 25 : 19;
  const bottom = 82;
  const rowH = (bottom - top) / processes.length;
  const size = Math.min(TICK, Math.max(2.4, rowH * 0.85));
  // The label column: as wide as the names need, up to the share the chart leaves beside its Gantt pane.
  const share = 1 - (opt(c.ganttWidthPercent) ?? 70) / 100;
  const header = ganttLabel((ds.processes as Raw | undefined)?.headerText);
  const widest = Math.max(...processes.map((p) => textWidth(ganttLabel(p.label), size)), textWidth(header, 3.2));
  const x0 = 6 + Math.min(Math.max(widest + 4, 14), Math.max(18, (W - 12) * share));
  const x1 = W - (scrolls ? 9 : 6);
  const x = (d: number) => x0 + ((Math.min(Math.max(d, start), end) - start) / (end - start)) * (x1 - x0);
  let out = fill(rect(6, 12.5, W - 12, top - 12.5), GRID, 0.7);
  processes.forEach((_, i) => {
    if (i % 2 === 1) out += fill(rect(6, top + rowH * i, W - 12, rowH), GRID, 0.35);
  });
  // Header rows: the outer periods (years, months), then the inner ones (quarters, weeks, days), each label kept clear of the last.
  const headerRow = (cats: Raw[], ty: number, fontSize: number, bold: boolean): string => {
    // Every k-th label, evenly, when the periods are too narrow for each of theirs.
    const named = cats.filter((cat) => str(cat.label).trim());
    const narrowest = Math.min(...named.map((cat) => x(day(str(cat.end))) - x(day(str(cat.start)))).filter((w) => w > 0.5));
    const k = bold ? 1 : Math.max(1, Math.ceil((Math.max(...named.map((cat) => textWidth(str(cat.label).trim(), fontSize))) + 1.2) / narrowest));
    let right = -Infinity;
    let row = "";
    for (const [i, cat] of cats.entries()) {
      const label = str(cat.label).trim();
      const a = x(day(str(cat.start)));
      const b = x(day(str(cat.end)));
      const half = textWidth(label, fontSize) / 2;
      const cx = Math.min(Math.max((a + b) / 2, x0 + half), x1 - half);
      if (!label || i % k || b - a < 0.5 || cx - half < right + 1.2) continue;
      row += text(cx, ty, label, { anchor: "middle", weight: bold ? 600 : undefined, color: bold ? MUTED : undefined });
      right = cx + half;
    }
    return g({ "font-size": fontSize }, row);
  };
  out += headerRow(twoRows ? outer : inner, 17.2, 3.2, true);
  if (twoRows) out += headerRow(inner, 23.4, 2.9, false);
  // Column lines between the inner periods, fewer when they crowd.
  const cells = inner.filter((cat) => day(str(cat.start)) < end);
  const every = Math.max(1, Math.ceil(3 / Math.max(0.1, (x1 - x0) / Math.max(1, cells.length))));
  let grid = `M6 ${top}H${W - 6}M${x0} 12.5V${bottom}`;
  cells.forEach((cat, i) => {
    if (i > 0 && i % every === 0) grid += `M${n(x(day(str(cat.start))))} ${twoRows ? 19 : 12.5}V${bottom}`;
  });
  out += stroke(grid, GRID, 0.35);
  out += text(8, top - 2, header, { size: 3.2, weight: 600, color: MUTED });
  // Days off, as shaded zones, and dated lines such as today, each in the chart's colour.
  let marks = "";
  for (const line of list(list(ds.trendlines)[0]?.line)) {
    const d0 = day(str(line.start));
    if (d0 < start || d0 > end) continue;
    const a = x(d0);
    if (str(line.isTrendZone) === "1") out += fill(rect(a, top, x(day(str(line.end))) - a, bottom - top), hue(line.color, GRID), Math.max(0.5, (opt(line.alpha) ?? 100) / 100));
    else marks += stroke(vline(a, top, bottom), hue(line.color, CORAL), 0.55);
  }
  const rowOf = new Map<string, number>();
  const spans = new Map<string, [number, number]>();
  let bars = "";
  tasks.forEach((tk, i) => {
    const row = processes.findIndex((p) => str(p.id) === str(tk.processId ?? tk.processid));
    const d0 = day(str(tk.start));
    if (row < 0 || d0 >= end) return;
    const a = x(d0);
    const b = Math.max(a + 0.6, x(day(str(tk.end))));
    // A task's own height and offset (in percent of its row) place baseline and slack bars.
    const h = pct(tk.height, 0.4);
    const pad = pct(tk.topPadding, 0.3);
    const y0 = top + rowH * row + rowH * pad;
    const color = paint(tk.color, SERIES[i % SERIES.length]);
    const opacity = (opt(tk.alpha) ?? 100) / 100;
    // Progress: the done part in the task's colour, the rest in a pale grey.
    const done = opt(tk.percentComplete ?? tk.percentcomplete);
    const split = done === undefined ? b : a + ((b - a) * Math.min(100, Math.max(0, done))) / 100;
    if (split > a) bars += fill(rect(a, y0, split - a, rowH * h), color, opacity);
    if (split < b) bars += fill(rect(split, y0, b - split, rowH * h), hue(tk.slackFillColor, AXIS), opacity);
    rowOf.set(str(tk.id), row);
    spans.set(str(tk.id), [a, b]);
  });
  // Dependencies: from the end of one task down to the start of the next.
  let links = "";
  for (const link of list(list(ds.connectors)[0]?.connector)) {
    const from = str(link.fromtaskid ?? link.fromTaskId);
    const to = str(link.totaskid ?? link.toTaskId);
    const [ra, rb] = [rowOf.get(from), rowOf.get(to)];
    const [sa, sb] = [spans.get(from), spans.get(to)];
    if (ra === undefined || rb === undefined || !sa || !sb) continue;
    const ya = top + rowH * (ra + 0.5);
    const yb = top + rowH * (rb + 0.5);
    const turn = Math.max(sa[1], sb[0] - 1.2) + 0.6;
    links += stroke(`M${n(sa[1])} ${n(ya)}H${n(turn)}V${n(yb)}H${n(sb[0])}`, hue(link.color, DIM), 0.2 + num(link.thickness ?? 1) * 0.12, { "stroke-dasharray": "0.8 0.5" });
  }
  let stones = "";
  for (const m of list((ds.milestones as Raw | undefined)?.milestone)) {
    const row = rowOf.get(str(m.taskid ?? m.taskId));
    const d0 = day(str(m.date));
    if (row === undefined || d0 < start || d0 > end) continue;
    stones += fill(milestone(x(d0), top + rowH * (row + 0.5), Math.min(2.4, rowH * 0.5), str(m.shape) === "star"), paint(m.color, BRAND));
  }
  const box: Box = { x0, x1, y0: top, y1: bottom };
  const bars2 = (scrolls ? scrollbarY(box, x1 + 1.2, rowsInView / allProcesses.length) : "") + (end < last ? scrollbarX(box, 83, (end - start) / (last - start)) : "");
  const names = processes.map((p, i) => text(8, top + rowH * (i + 0.5) + size * 0.36, clip(ganttLabel(p.label), Math.max(3, Math.floor((x0 - 9) / (size * 0.56))))));
  return out + links + bars + marks + stones + bars2 + g({ "font-size": n(size) }, names.join(""));
}

/* FusionTime: panels of plots on one time axis, with events, a navigator and range buttons. */

type Row = (string | number | null)[];
type Kind = "line" | "smooth-line" | "step-line" | "area" | "smooth-area" | "column" | "candlestick" | "ohlc" | "area-range" | "column-range";

interface Paint {
  fill: string;
  stroke: string;
}

interface Plot {
  kind: Kind;
  /** Row columns the plot reads: open, high, low, close; or low, high; or one value. */
  cols: number[];
  name: string;
  color: string;
  bull: Paint;
  bear: Paint;
  width: number;
  dash?: string;
  opacity: number;
  connect: boolean;
  sum: boolean;
}

interface Panel {
  plots: Plot[];
  title: string;
  unit: Unit;
  min?: number;
  max?: number;
  log: boolean;
  lines: number[];
  zones: { lo: number; hi: number; color: string; opacity: number }[];
  weight: number;
}

const isCandle = (k: Kind) => k === "candlestick" || k === "ohlc";
const discrete = (k: Kind) => isCandle(k) || k === "column" || k === "column-range";

/** A FusionTime pixel style as a tile stroke: a 2 px line draws about 0.7 units wide, dashes scale the same way. */
const lineWidth = (px: unknown) => 0.3 + num(px ?? 2) * 0.2;
const dashOf = (v: unknown) => (str(v) ? str(v).split(/[ ,]+/).map((d) => n(num(d) * 0.3)).join(" ") : undefined);

function panelsOf(config: ChartConfig): Panel[] {
  const ds = config.dataSource as Raw;
  const c = (ds.chart ?? {}) as Raw;
  const names = (config.timeseries?.schema ?? []).map((s) => s.name);
  const col = (name: unknown) => names.indexOf(str(name));
  // Under the nova theme FusionTime hands out plot colours in order, from `paletteColors` when the chart sets them, skipping candles.
  const own = str(c.paletteColors).split(",").filter(Boolean);
  const palette = own.length ? own.map((h, i) => hue(h, SERIES[i % SERIES.length])) : SERIES;
  let next = 0;
  const weights = str(c.canvasHeightProportion).split(":").map(Number);
  return list(ds.yaxis ?? ds.yAxis).map((axis, a): Panel => {
    const raw = (Array.isArray(axis.plot) ? axis.plot : [axis.plot]).filter(Boolean) as Raw[];
    const plots = raw.map((p): Plot => {
      const kind = (str(p.type) || "line") as Kind;
      const v = p.value as Raw | string;
      const cols = typeof v === "string" ? [col(v)] : isCandle(kind) ? [v.open, v.high, v.low, v.close].map(col) : [v.low, v.high].map(col);
      const style = (p.style ?? {}) as Raw;
      const line = { ...((style.plot ?? {}) as Raw), ...((style.line ?? {}) as Raw) };
      const area = (style.area ?? {}) as Raw;
      const candle = (part: unknown, fallback: string): Paint => {
        const s = (part ?? {}) as Raw;
        return { fill: hue(s.fill, fallback), stroke: hue(s.stroke, fallback) };
      };
      return {
        kind,
        cols,
        name: str(p.name) || (typeof v === "string" ? v : ""),
        color: isCandle(kind) ? DIM : palette[next++ % palette.length],
        bull: candle(style.bull, GREEN),
        bear: candle(style.bear, CORAL),
        width: lineWidth(line["stroke-width"]),
        dash: dashOf(line["stroke-dasharray"]),
        opacity: opt(area["fill-opacity"]) ?? (kind === "area-range" ? 0.7 : 0.6),
        connect: [p.connectnulldata, p.connectNullData, axis.connectNullData, axis.connectnulldata].some((x) => x === true || str(x) === "1" || str(x) === "true"),
        sum: str(p.aggregation).toLowerCase() === "sum",
      };
    });
    const format = (axis.format ?? {}) as Raw;
    return {
      plots: plots.filter((p) => p.cols.every((k) => k >= 0)),
      title: str(axis.title),
      unit: { pre: str(format.prefix), suf: str(format.suffix) },
      min: opt(axis.min),
      max: opt(axis.max),
      log: str(axis.type) === "log",
      lines: list(axis.referenceline ?? axis.referenceLine).map((l) => num(l.value)),
      zones: list(axis.referencezone ?? axis.referenceZone).map((z) => {
        const marker = (((z.style ?? {}) as Raw).marker ?? {}) as Raw;
        return { lo: num(z.valuemin ?? z.valueMin), hi: num(z.valuemax ?? z.valueMax), color: hue(marker.fill, DIM), opacity: opt(marker["fill-opacity"]) ?? 0.12 };
      }),
      weight: weights[a] > 0 ? weights[a] : 1,
    };
  });
}

/** A FusionTime date: a timestamp, or text such as 2026-04-06 or 2026-02-02 09:30, read as UTC. */
const when = (v: unknown): number => {
  if (typeof v === "number") return v;
  const s = str(v);
  return Date.parse(s.length <= 10 ? `${s}T00:00:00Z` : `${s.replace(" ", "T")}:00Z`);
};

/**
 * Rows grouped into the chart's binning (weekly, say): first open, highest high, lowest low and last close for candles,
 * the sum where a plot sums, the average otherwise.
 */
function binned(rows: Row[], panels: Panel[], key: (t: number) => number): Row[] {
  const role = new Map<number, "first" | "max" | "min" | "last" | "sum">();
  for (const p of panels.flatMap((pn) => pn.plots)) {
    if (isCandle(p.kind)) (["first", "max", "min", "last"] as const).forEach((r, i) => role.set(p.cols[i], r));
    else if (p.cols.length === 2) role.set(p.cols[0], "min").set(p.cols[1], "max");
    else if (p.sum) role.set(p.cols[0], "sum");
  }
  const groups = new Map<number, Row[]>();
  for (const r of rows) {
    const k = key(when(r[0]));
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups].map(([k, part]) =>
    part[0].map((_, ci) => {
      if (ci === 0) return k;
      const vals = part.map((r) => r[ci]).filter((v): v is number | string => v !== null && v !== undefined).map(Number);
      if (!vals.length) return null;
      const r = role.get(ci);
      if (r === "first") return vals[0];
      if (r === "last") return vals[vals.length - 1];
      if (r === "max") return Math.max(...vals);
      if (r === "min") return Math.min(...vals);
      const total = vals.reduce((a, v) => a + v, 0);
      return r === "sum" ? total : total / vals.length;
    }),
  );
}

/**
 * The Sun's X-ray flux for every minute of 2024, read from the file the chart loads after its preview, in about 140
 * periods: each period's average, lowest and highest minute, as FusionTime groups them to fit the screen.
 */
function xrsPeriods(count: number): Row[] | null {
  let raw: Uint8Array;
  try {
    const file = readFileSync(`${process.cwd()}/public${XRS_FILE}`);
    raw = new Uint8Array(file[0] === 0x1f && file[1] === 0x8b ? gunzipSync(file) : file);
  } catch {
    return null;
  }
  const steps = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1);
  const size = Math.ceil(steps.length / count);
  const out: Row[] = [];
  let level = 0;
  for (let i = 0; i < steps.length; i += size) {
    let lo = Infinity;
    let hi = -Infinity;
    let total = 0;
    let seen = 0;
    for (let j = i; j < Math.min(steps.length, i + size); j++) {
      if (steps[j] === -32768) continue;
      level += steps[j];
      const flux = 10 ** (level / 1000 + 6);
      lo = Math.min(lo, flux);
      hi = Math.max(hi, flux);
      total += flux;
      seen++;
    }
    out.push(seen ? [XRS_START + i * XRS_STEP, total / seen, lo, hi] : [XRS_START + i * XRS_STEP, null, null, null]);
  }
  return out;
}

/** Ticks of a log axis over the data: powers of ten, with 2 and 5 between them when the range is narrow. */
function logScale(lo: number, hi: number): Ticks {
  const e0 = Math.floor(Math.log10(lo));
  const e1 = Math.ceil(Math.log10(hi));
  const steps = e1 - e0 <= 2 ? [1, 2, 5] : [1];
  const values: number[] = [];
  for (let e = e0; e <= e1; e++) for (const m of steps) if (m * 10 ** e >= lo * 0.999 && m * 10 ** e <= hi * 1.001) values.push(Number((m * 10 ** e).toPrecision(6)));
  return { lo, hi, values };
}

const cell = (r: Row, k: number): number | null => (r[k] === null || r[k] === undefined || r[k] === "" ? null : Number(r[k]));

/** Pieces of a series between gaps, unless the plot joins across them. */
function runs(pts: (Pt | null)[], connect: boolean): Pt[][] {
  const out: Pt[][] = [[]];
  for (const p of pts) {
    if (p) out[out.length - 1].push(p);
    else if (!connect && out[out.length - 1].length) out.push([]);
  }
  return out.filter((r) => r.length);
}

function drawPlot(p: Plot, rows: Row[], x: (i: number) => number, y: (v: number) => number, band: number, base: number): string {
  if (isCandle(p.kind)) {
    const parts = new Map<string, { body: string; line: string; look: Paint }>();
    const w = Math.max(0.35, band * (band < 2 ? 0.7 : 0.6));
    rows.forEach((r, i) => {
      const [o, h, l, c] = p.cols.map((k) => cell(r, k));
      if (o === null || h === null || l === null || c === null) return;
      const look = c >= o ? p.bull : p.bear;
      const key = `${look.fill}|${look.stroke}`;
      const part = parts.get(key) ?? { body: "", line: "", look };
      const cx = x(i);
      part.line += vline(cx, y(h), y(l));
      if (p.kind === "ohlc") part.line += hline(cx - w / 2, cx, y(o)) + hline(cx, cx + w / 2, y(c));
      else part.body += rect(cx - w / 2, y(Math.max(o, c)), w, Math.max(0.4, Math.abs(y(o) - y(c))));
      parts.set(key, part);
    });
    let out = "";
    for (const { body, line, look } of parts.values()) {
      out += stroke(line, look.stroke, p.kind === "ohlc" ? 0.4 : 0.3);
      // A hollow body (a fill other than its outline) gets the outline drawn round it.
      out += look.fill === look.stroke ? fill(body, look.fill) : fill(body, look.fill, undefined, { stroke: look.stroke, "stroke-width": 0.3 });
    }
    return out;
  }
  if (p.kind === "column" || p.kind === "column-range") {
    let d = "";
    rows.forEach((r, i) => {
      const [a, b] = p.kind === "column" ? [0, cell(r, p.cols[0])] : p.cols.map((k) => cell(r, k));
      if (a === null || b === null) return;
      const top = p.kind === "column" ? Math.min(base, y(b)) : y(Math.max(a, b));
      const bottom = p.kind === "column" ? Math.max(base, y(b)) : y(Math.min(a, b));
      d += rect(x(i) - band * 0.3, top, band * 0.6, Math.max(0.3, bottom - top));
    });
    return fill(d, p.color, 0.9);
  }
  if (p.kind === "area-range") {
    let out = "";
    const edge = (k: number) => runs(rows.map((r, i): Pt | null => (cell(r, p.cols[0]) === null || cell(r, p.cols[1]) === null ? null : [x(i), y(cell(r, p.cols[k]) as number)])), false);
    const lows = edge(0);
    edge(1).forEach((upper, k) => {
      const lower = lows[k] ?? [];
      out += fill(`${poly(upper)}L${poly([...lower].reverse()).slice(1)}z`, p.color, p.opacity);
      out += stroke(poly(upper) + poly(lower), p.color, 0.35);
    });
    return out;
  }
  const pts = rows.map((r, i): Pt | null => {
    const v = cell(r, p.cols[0]);
    return v === null ? null : [x(i), y(v)];
  });
  const path = (run: Pt[]) => (p.kind === "step-line" ? run.map(([px, py], i) => (i ? `H${n(px)}V${n(py)}` : `M${n(px)} ${n(py)}`)).join("") : poly(run));
  let out = "";
  if (p.kind === "area" || p.kind === "smooth-area") {
    for (const run of runs(pts, p.connect)) out += fill(`${path(run)}L${n(run[run.length - 1][0])} ${n(base)}L${n(run[0][0])} ${n(base)}z`, p.color, p.opacity);
  }
  // A line that joins across missing values draws the joins dashed, as FusionTime does.
  const pieces = runs(pts, false);
  const joins = p.connect ? pieces.slice(1).map((run, k) => poly([pieces[k][pieces[k].length - 1], run[0]])).join("") : "";
  out += stroke(pieces.map(path).join(""), p.color, p.width, { "stroke-dasharray": p.dash, "stroke-linejoin": "round" });
  return out + stroke(joins, p.color, p.width, { "stroke-dasharray": "1.2 0.9" });
}

/** Labels along the time axis: years, months (January as its year), days or clock times, whichever fits the span. */
function timeLabels(times: number[], at: (t: number) => number, x0: number, x1: number, y: number): string {
  const t0 = times[0];
  const t1 = times[times.length - 1];
  const span = Math.max(1, t1 - t0);
  const room = x1 - x0;
  const pick = (unitMs: number, options: number[], width: number) => options.find((k) => room / (span / (unitMs * k)) >= width + 3) ?? options[options.length - 1];
  const marks: [number, string][] = [];
  const first = new Date(t0);
  if (span > 3 * 365 * DAY) {
    const k = pick(365.25 * DAY, [1, 2, 5, 10, 20], 14);
    for (let yr = first.getUTCFullYear(); Date.UTC(yr, 0, 1) <= t1; yr++) if (yr % k === 0) marks.push([Date.UTC(yr, 0, 1), String(yr)]);
  } else if (span > 50 * DAY) {
    const k = pick(30.44 * DAY, [1, 2, 3, 6], 17);
    for (let m = first.getUTCFullYear() * 12 + first.getUTCMonth(); Date.UTC(Math.floor(m / 12), m % 12, 1) <= t1; m++) {
      if ((m % 12) % k === 0) marks.push([Date.UTC(Math.floor(m / 12), m % 12, 1), m % 12 ? MONTHS[m % 12] : String(Math.floor(m / 12))]);
    }
  } else if (span > 2 * DAY) {
    const k = pick(DAY, [1, 2, 7, 14], 10);
    for (let d = Math.floor(t0 / DAY); d * DAY <= t1; d++) {
      const date = new Date(d * DAY);
      if (k === 1 || date.getUTCDate() % k === 0) marks.push([d * DAY, `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`]);
    }
  } else {
    const k = pick(60_000, [5, 10, 15, 30, 60, 120, 240], 9);
    for (let m = Math.ceil(t0 / 60_000); m * 60_000 <= t1; m++) {
      const date = new Date(m * 60_000);
      if ((date.getUTCHours() * 60 + date.getUTCMinutes()) % k === 0) marks.push([m * 60_000, `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`]);
    }
  }
  let right = -Infinity;
  let out = "";
  for (const [t, label] of marks) {
    if (t < t0) continue;
    const cx = at(t);
    const half = textWidth(label, TICK) / 2;
    if (cx < x0 - 0.5 || cx > x1 + 0.5 || cx - half < right + 2.5 || cx + half > W - 1) continue;
    out += text(cx, y, label);
    right = cx + half;
  }
  return g({ "font-size": TICK, "text-anchor": "middle" }, out);
}

/** The range buttons over a FusionTime chart: the largest standard period shorter than the data, sometimes the next, and All. */
function rangeButtons(span: number, x0: number): string {
  const options: [string, number][] = [
    ["10Y", 3652 * DAY],
    ["5Y", 1826 * DAY],
    ["1Y", 365 * DAY],
    ["6M", 182 * DAY],
    ["3M", 91 * DAY],
    ["1M", 30 * DAY],
    ["1W", 7 * DAY],
    ["1D", DAY],
    ["12h", DAY / 2],
    ["1h", 3_600_000],
    ["30m", 1_800_000],
    ["15m", 900_000],
  ];
  const k = options.findIndex(([, ms]) => ms < span);
  const shown = k < 0 ? [] : span / options[k][1] >= 4 && options[k + 1] ? [options[k], options[k + 1]] : [options[k]];
  let bx = x0;
  let out = "";
  for (const [label] of [...shown, ["All", 0] as [string, number]]) {
    const w = textWidth(label, 3) + 2.4;
    if (label === "All") out += fill(rect(bx, 5.2, w, 4.4), GRID);
    out += text(bx + w / 2, 8.5, label, { anchor: "middle" });
    bx += w + 1.2;
  }
  return g({ "font-size": 3 }, out);
}

/** FusionTime look: the plot panels with every plot, events, the time axis, a navigator over the whole series, range buttons and the legend. */
export function timeseries(meta: ChartMeta, config: ChartConfig): string {
  const ds = config.dataSource as Raw;
  const xaxis = (ds.xaxis ?? ds.xAxis ?? {}) as Raw;
  const names = (config.timeseries?.schema ?? []).map((s) => s.name);
  let panels = panelsOf(config);
  let rows: Row[] = config.timeseries?.rows ?? [];
  // A chart that loads its whole series after a short preview: the tile reads that file, as the chart does.
  if (JSON.stringify(config.code ?? {}).includes(XRS_FILE)) {
    const periods = xrsPeriods(140);
    if (periods) {
      rows = periods;
      panels = panels.map((pn) => ({ ...pn, plots: pn.plots.map((p) => ({ ...p, cols: p.kind === "area-range" ? [2, 3] : [1] })) }));
    }
  }
  if (!panels.length || !rows.length) return "";
  // The chart's own grouping: weekly candles, say, from daily rows.
  const binning = (xaxis.binning ?? {}) as Raw;
  if (list(binning.week).length && !list(binning.day).length) {
    rows = binned(rows, panels, (t) => {
      const d = Math.floor(t / DAY);
      return (d - ((d + 3) % 7)) * DAY;
    });
  }
  const times = rows.map((r) => when(r[0]));
  const count = rows.length;
  const keys: LegendItem[] = panels.flatMap((pn) => pn.plots.filter((p) => !isCandle(p.kind) && p.name).map((p) => ({ name: p.name, color: p.color })));
  const showKeys = keys.length >= 2 && keys.length <= 5;
  const top = 13;
  const bottom = showKeys ? 58 : 62;
  const gap = 3.5;
  const weights = panels.reduce((a, pn) => a + pn.weight, 0);
  const free = bottom - top - gap * (panels.length - 1);

  // Each panel's value scale, from every plot in it; columns and areas stand on zero.
  const scales = panels.map((pn) => {
    const h = (free * pn.weight) / weights;
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of pn.plots) {
      const cols = isCandle(p.kind) ? [p.cols[1], p.cols[2]] : p.cols;
      for (const r of rows) {
        for (const k of cols) {
          const v = cell(r, k);
          if (v !== null && (!pn.log || v > 0)) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
        }
      }
      if (!pn.log && (p.kind === "column" || p.kind === "area" || p.kind === "smooth-area")) [lo, hi] = [Math.min(lo, 0), Math.max(hi, 0)];
    }
    const t = pn.log ? logScale(lo, hi) : axisTicks(lo, hi, pn.min, pn.max, h >= 25 ? undefined : 2);
    return { t, h };
  });
  const x0 = 9.5 + Math.max(...scales.map((s, i) => labelWidth(s.t, panels[i].unit))) + 1;
  const x1 = W - 7;
  // Clipped axes (weekends or nights cut out) space the rows evenly; otherwise rows sit at their dates.
  const byIndex = list(xaxis.clip).length > 0;
  const pos = byIndex ? rows.map((_, i) => i) : times;
  const padded = panels.some((pn) => pn.plots.some((p) => discrete(p.kind)));
  const pad = padded ? (pos[count - 1] - pos[0]) / Math.max(1, count - 1) / 2 : 0;
  const d0 = pos[0] - pad;
  const d1 = pos[count - 1] + pad > d0 ? pos[count - 1] + pad : d0 + 1;
  const x = (i: number) => x0 + ((pos[i] - d0) / (d1 - d0)) * (x1 - x0);
  const band = (x1 - x0) / count;
  const rowAt = (t: number) => {
    const i = times.findIndex((v) => v >= t);
    return i < 0 ? count - 1 : i;
  };
  // A date on the axis: at its row on a clipped axis, at its own position otherwise.
  const at = (t: number) => (byIndex ? x(rowAt(t)) : x0 + ((t - d0) / (d1 - d0)) * (x1 - x0));

  let out = "";
  let y0 = top;
  const ys: ((v: number) => number)[] = [];
  panels.forEach((pn, i) => {
    const { t, h } = scales[i];
    const box: Box = { x0, x1, y0, y1: y0 + h };
    const y = linear(t, box.y1, box.y0, pn.log);
    ys.push(y);
    for (const z of pn.zones) out += fill(rect(x0, y(Math.min(z.hi, t.hi)), x1 - x0, y(Math.max(z.lo, t.lo)) - y(Math.min(z.hi, t.hi))), z.color, z.opacity);
    // Stacked panels drop the labels at a shared edge, where they would run into the next panel's.
    const room = (v: number) => (i === 0 || y(v) - box.y0 > 2.6) && (i === panels.length - 1 || box.y1 - y(v) > 2.6);
    out += valueAxisY(box, t, y, pn.unit, "left", true, { labels: false });
    out += valueAxisY(box, { ...t, values: t.values.filter(room) }, y, pn.unit, "left", false) + baseline(box);
    const base = pn.log ? box.y1 : y(Math.min(Math.max(0, t.lo), t.hi));
    for (const p of pn.plots) out += drawPlot(p, rows, x, y, band, base);
    // Reference lines: thin grey rules with a dot at the right end, where the chart hangs their labels.
    for (const v of pn.lines) if (v >= t.lo && v <= t.hi) out += stroke(hline(x0, x1, y(v)), AXIS, 0.4) + fill(`M${n(x1 + 0.8)} ${n(y(v))}a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0`, DIM);
    if (panels.length > 1 && pn.title) out += text(x0 + 1, box.y0 + 2.6, pn.title, { size: 2.9, color: MUTED });
    y0 += h + gap;
  });
  // Periods marked on the time axis and shaded across the plots, with their labels.
  for (const m of list(xaxis.timemarker ?? xaxis.timeMarker)) {
    if (str(m.type) !== "full" || !str(m.end)) continue;
    const a = at(when(m.start));
    const b = at(when(m.end));
    const marker = (((m.style ?? {}) as Raw).marker ?? {}) as Raw;
    out += fill(rect(a, top, Math.max(0.8, b - a), bottom - top), hue(marker.fill, DIM), Math.min(0.22, opt(marker["fill-opacity"]) ?? 0.22));
    if (str(m.label)) out += text(Math.min(a + 0.8, x1 - textWidth(str(m.label), 2.8)), top + 2.8, str(m.label), { size: 2.8, color: MUTED });
  }
  // Pins and flags on the plot that draws the column they name, in its colour (a candle's own colour on a price chart).
  for (const pin of list(ds.datamarker ?? ds.dataMarker)) {
    const k = names.indexOf(str(pin.value));
    const pi = panels.findIndex((pn) => pn.plots.some((p) => p.cols.includes(k)));
    if (k < 0 || pi < 0) continue;
    const plot = panels[pi].plots.find((p) => p.cols.includes(k)) as Plot;
    const i = rowAt(when(pin.time));
    const v = cell(rows[i], k);
    if (v === null) continue;
    const up = (cell(rows[i], plot.cols[3]) ?? 0) >= (cell(rows[i], plot.cols[0]) ?? 0);
    const color = isCandle(plot.kind) ? (up ? plot.bull.stroke : plot.bear.stroke) : plot.color;
    const px = x(i);
    const py = Math.max(9.5, ys[pi](v));
    const label = str(pin.identifier);
    const pinned = str(pin.type) === "pin";
    const w = Math.max(3.8, textWidth(label, 2.5) + 1.4);
    if (pinned) out += stroke(vline(px, py - 1, py - 3.4), color, 0.35) + fill(`M${n(px - 1.9)} ${n(py - 5.3)}a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0`, color, 0.65);
    else out += fill(`M${n(px - w / 2)} ${n(py - 8)}h${n(w)}v3.2l${n(-w / 2)} 1.6l${n(-w / 2)} -1.6z`, color, 0.65);
    out += text(px, py - (pinned ? 4.4 : 5.4), label, { anchor: "middle", size: 2.5, weight: 700, color: INK });
  }
  out += timeLabels(times, at, x0, x1, bottom + 4.6);
  // Navigator: the first panel's plots over the whole series, all of it in the window, as the chart opens.
  const ny0 = showKeys ? 65.5 : 70.5;
  const ny1 = ny0 + 9.5;
  const series = panels[0].plots
    .filter((p) => p.kind !== "column" && p.kind !== "column-range")
    .map((p) => ({ color: isCandle(p.kind) ? DIM : p.color, k: isCandle(p.kind) ? p.cols[3] : p.cols[p.cols.length - 1] }));
  let nlo = Infinity;
  let nhi = -Infinity;
  for (const s of series) {
    for (const r of rows) {
      const v = cell(r, s.k);
      if (v !== null && (!panels[0].log || v > 0)) [nlo, nhi] = [Math.min(nlo, v), Math.max(nhi, v)];
    }
  }
  const scale = (v: number) => (panels[0].log ? Math.log10(v) : v);
  const ny = (v: number) => ny1 - 1 - ((scale(v) - scale(nlo)) / (scale(nhi) - scale(nlo) || 1)) * (ny1 - ny0 - 2);
  const every = Math.max(1, Math.ceil(count / 150));
  out += fill(rect(x0, ny0, x1 - x0, ny1 - ny0), BRAND, 0.1);
  for (const s of series) {
    const pts = rows.flatMap((r, i): Pt[] => {
      const v = cell(r, s.k);
      return (i % every && i !== count - 1) || v === null ? [] : [[x(i), ny(v)]];
    });
    out += stroke(poly(pts), s.color, 0.4, { opacity: 0.6 });
  }
  out += stroke(`${vline(x0, ny0, ny1)}${vline(x1, ny0, ny1)}`, BRAND, 0.7) + el("path", { d: rect(x0, ny1, x1 - x0, 1), fill: AXIS });
  out += rangeButtons(times[count - 1] - times[0], x0);
  if (config.feed) out += live();
  return out + (showKeys ? legend(keys, 86, 3.2) : "");
}
