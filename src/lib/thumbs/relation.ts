import type { ChartMeta } from "@/lib/catalog";
import { TICK } from "@/lib/thumbs/frame";
import { list, num, paint, str, type Raw } from "@/lib/thumbs/read";
import { alpha, attr, chartOf, fcValue, flag, legendRows, onCard, oneLine, onTheme } from "@/lib/thumbs/radial";
import { ACCENT, AMBER, AXIS, BLUE, CORAL, INK, SERIES, SURFACE, clip, fill, g, inkOn, mix, n, points, poly, rect, stroke, text, textWidth, W, type Pt } from "@/lib/thumbs/svg";

/** Low to high: the heat map's colour range, on the site palette. */
const RAMP: [number, string][] = [
  [0, mix(BLUE, "#ffffff", 0.35)],
  [0.35, BLUE],
  [0.65, ACCENT],
  [0.85, AMBER],
  [1, CORAL],
];

function ramp(t: number): string {
  for (let i = 1; i < RAMP.length; i++) {
    const [b, cb] = RAMP[i];
    const [a, ca] = RAMP[i - 1];
    if (t <= b) return mix(ca, cb, (t - a) / (b - a));
  }
  return RAMP[RAMP.length - 1][1];
}

/** A cell colour: a hex fill, translucent when it stands for a pale tint of the theme surface. */
interface Paint {
  color: string;
  opacity?: number;
}

const channels = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

const isPale = (code: string): boolean => channels(code).reduce((a, v) => a + v, 0) / 3 >= 205;

/** How well a tint of `base` at `opacity` over white reproduces `code`: the opacity and the largest channel error. */
function fitTint(code: string, base: string): { opacity: number; error: number } {
  const s = channels(code);
  const b = channels(base);
  const shares = s.map((v, i) => (255 - b[i] > 40 ? (255 - v) / (255 - b[i]) : null)).filter((v): v is number => v !== null);
  const opacity = Math.min(1, Math.max(0, shares.length ? shares.reduce((a, v) => a + v, 0) / shares.length : 0));
  const error = Math.max(...s.map((v, i) => Math.abs(255 - (255 - b[i]) * opacity - v)));
  return { opacity, error };
}

/**
 * A near-white stop is a light-mode tint of the surface. It is redrawn as the strong stop it is a tint of, at the
 * matching opacity, so pale cells sit on the card in either theme instead of showing white in the dark tile.
 * A neutral white or grey in the middle of a diverging scale becomes the surface itself; at an end of the scale only
 * a true grey does, as a faintly tinted end is the palest step of its neighbour.
 */
function tintOf(code: string, strongStops: string[], middle: boolean): Paint {
  const [r, gg, b] = channels(code);
  if (Math.max(r, gg, b) - Math.min(r, gg, b) < (middle ? 16 : 10)) return { color: strongStops[0] ?? code, opacity: 0 };
  const best = strongStops.map((base) => ({ base, ...fitTint(code, base) })).sort((x, y) => x.error - y.error)[0];
  if (!best) return { color: code };
  return { color: best.base, opacity: Math.round(Math.max(0.06, best.opacity) * 100) / 100 };
}

/** The chart's gradient colour range as a function of value, or the site ramp over 0 to 100 without one. */
function heatColor(ds: Raw): { paint: (v: number) => Paint; min: number; max: number; under?: string } {
  const range = (ds.colorRange ?? ds.colorrange) as Raw | undefined;
  const stops = range
    ? [{ at: num(range.minValue ?? range.minvalue), code: str(range.code) }, ...list(range.color).map((c) => ({ at: num(c.maxValue ?? c.maxvalue), code: str(c.code) }))]
    : [];
  if (stops.length < 2 || stops.some((s) => !/^#[0-9a-f]{6}$/i.test(s.code))) return { paint: (v) => ({ color: ramp(v / 100) }), min: 0, max: 100 };
  const strongStops = stops.map((s) => s.code).filter((c) => !isPale(c));
  const paints: Paint[] = stops.map((s, i) => (isPale(s.code) ? tintOf(s.code, strongStops, i > 0 && i < stops.length - 1) : { color: s.code }));
  const paint = (v: number): Paint => {
    for (let i = 1; i < stops.length; i++) {
      if (v > stops[i].at) continue;
      const t = Math.max(0, (v - stops[i - 1].at) / (stops[i].at - stops[i - 1].at || 1));
      const a = paints[i - 1];
      const b = paints[i];
      const oa = a.opacity ?? 1;
      const ob = b.opacity ?? 1;
      const tint = (color: string, opacity: number): Paint => (opacity >= 0.995 ? { color } : { color, opacity: Math.round(opacity * 100) / 100 });
      if (oa === 1 && ob === 1) return { color: a.color === b.color ? a.color : mix(a.color, b.color, t) };
      // A transparent end (the surface) takes the other end's hue.
      if (a.color === b.color || oa === 0 || ob === 0) return tint(oa === 0 ? b.color : a.color, oa + (ob - oa) * t);
      // Two tints of different hues meet at the surface, as a diverging scale passes through its neutral middle.
      return t < 0.5 ? tint(a.color, oa * (1 - 2 * t)) : tint(b.color, ob * (2 * t - 1));
    }
    return paints[paints.length - 1];
  };
  // A grey (not white) middle stands for a visible neutral cell: tints sit on the raised surface, so a cell near the
  // middle still shows as a cell, as it does on the chart.
  const greyMiddle = stops.slice(1, -1).some((st) => {
    const [r, gg, b] = channels(st.code);
    return Math.max(r, gg, b) - Math.min(r, gg, b) < 16 && (r + gg + b) / 3 < 248 && isPale(st.code);
  });
  return { paint, min: stops[0].at, max: stops[stops.length - 1].at, under: greyMiddle ? "var(--surface-2)" : undefined };
}

/** A round label step: the chart's own labelStep when it gives few enough labels, otherwise 1, 2, 5, 10... */
function columnStep(count: number, labelStep: number, most = 9): number {
  if (labelStep > 0) return labelStep * Math.max(1, Math.ceil(count / labelStep / most));
  return [1, 2, 5, 10, 20, 25, 50, 100].find((k) => Math.ceil(count / k) <= most) ?? Math.ceil(count / most);
}

/** Grids above this many cells are drawn as merged runs in a few colour steps. */
const DENSE = 200;
const STEPS = 12;

export function heatmap(meta: ChartMeta, ds: Raw): string {
  const chart = chartOf(ds);
  const rowList = list((ds.rows as Raw | undefined)?.row);
  const colList = list((ds.columns as Raw | undefined)?.column);
  const rows = rowList.map((r) => str(r.id ?? r.label));
  const cols = colList.map((c) => str(c.id ?? c.label));
  const cells = list(list(ds.dataset)[0]?.data);
  const heat = heatColor(ds);
  // Category maps colour each cell by its named level, such as Low, Medium or High.
  const range = (ds.colorRange ?? ds.colorrange) as Raw | undefined;
  const byCategory = str(chart.mapByCategory) === "1" ? new Map(list(range?.color).map((c) => [str(c.label), str(c.code)])) : null;
  const showValues = flag(chart, "showValues", false) && cells.length <= 120;
  const legendOn = flag(chart, "showLegend");
  const keyRows = byCategory && legendOn ? legendRows([...byCategory].map(([label, code], i) => ({ name: label, color: paint(code, SERIES[i % SERIES.length]) }))) : null;
  const rowStep = rows.length > 12 ? Math.ceil(rows.length / 8) : 1;
  // Row labels get at most 40 units; longer ones are clipped so they stay inside the tile.
  const rowNames = rowList.map((r) => oneLine(r.label));
  const colNames = colList.map((c) => oneLine(c.label));
  const widest = Math.max(0, ...rowNames.filter((_, i) => i % rowStep === 0).map((r) => textWidth(r, TICK)));
  const blank = !rowNames.some(Boolean) && !colNames.some(Boolean);
  const bottom = keyRows ? keyRows.top - 1 : legendOn && !byCategory ? 76 : 86;
  let x0 = widest > 0 ? Math.min(40, 6 + widest) : 6;
  const fit = Math.floor((x0 - 4) / (TICK * 0.56));
  let x1 = W - 7;
  let y0 = 8;
  let y1 = bottom - (colNames.some(Boolean) ? 8 : 2);
  // A grid without row or column names (a waffle) keeps square cells, as on the page.
  if (blank) {
    const side = Math.min((x1 - x0) / cols.length, (y1 - y0) / rows.length);
    const [gw, gh] = [side * cols.length, side * rows.length];
    [x0, x1] = [(W - gw) / 2, (W + gw) / 2];
    [y0, y1] = [y0 + (y1 - y0 - gh) / 2, y0 + (y1 - y0 + gh) / 2];
  }
  const cw = (x1 - x0) / cols.length;
  const ch = (y1 - y0) / rows.length;
  const rowOf = new Map(rows.map((r, i) => [r, i]));
  const colOf = new Map(cols.map((c, i) => [c, i]));
  // Cell values in one size that fits the widest of them, or none when they cannot fit.
  const cellText = (cell: Raw) => (attr(cell, "displayValue") !== undefined ? oneLine(attr(cell, "displayValue")) : cell.value === undefined || cell.value === "" ? "" : fcValue(num(cell.value), chart));
  const longest = Math.max(1, ...cells.map((cell) => cellText(cell).length));
  const valueSize = Math.min(3.1, (cw - 1) / (longest * 0.56), ch * 0.6);
  const valuesOn = showValues && valueSize >= 2.3;
  let out = "";
  let values = "";

  if (!byCategory && cells.length > DENSE) {
    // Dense grids: neighbouring cells averaged down to at most 60 x 40 bins, values in a few colour steps, runs of
    // one step merged, one path per step, drawn in bin units so every run is a handful of bytes. Missing cells stay
    // empty, as on the chart.
    const kc = Math.ceil(cols.length / 60);
    const kr = Math.ceil(rows.length / 40);
    const binCols = Math.ceil(cols.length / kc);
    const binRows = Math.ceil(rows.length / kr);
    const sums = Array.from({ length: binRows }, () => new Array<number>(binCols).fill(0));
    const counts = Array.from({ length: binRows }, () => new Array<number>(binCols).fill(0));
    for (const cell of cells) {
      const r = rowOf.get(str(cell.rowid));
      const c = colOf.get(str(cell.columnid));
      if (r === undefined || c === undefined || cell.value === undefined || cell.value === "") continue;
      sums[Math.floor(r / kr)][Math.floor(c / kc)] += num(cell.value);
      counts[Math.floor(r / kr)][Math.floor(c / kc)] += 1;
    }
    const stepOf = (v: number) => Math.min(STEPS - 1, Math.max(0, Math.round(((v - heat.min) / (heat.max - heat.min || 1)) * (STEPS - 1))));
    const runs = new Map<number, string>();
    sums.forEach((row, r) => {
      const steps = row.map((sum, c) => (counts[r][c] ? stepOf(sum / counts[r][c]) : null));
      for (let c = 0; c < steps.length; ) {
        const step = steps[c];
        let end = c + 1;
        while (end < steps.length && steps[end] === step) end += 1;
        if (step !== null) runs.set(step, `${runs.get(step) ?? ""}M${c} ${r}h${end - c}v1h${c - end}z`);
        c = end;
      }
    });
    const paths = [...runs]
      .sort(([a], [b]) => a - b)
      .map(([step, d]) => {
        const p = heat.paint(heat.min + (step / (STEPS - 1)) * (heat.max - heat.min));
        return fill(d, p.color, p.opacity);
      })
      .join("");
    const unit = (v: number) => Math.round(v * 1000) / 1000;
    out += g({ transform: `translate(${n(x0)} ${n(y0)}) scale(${unit((x1 - x0) / binCols)} ${unit((y1 - y0) / binRows)})` }, paths);
  } else {
    for (const cell of cells) {
      const r = rowOf.get(str(cell.rowid)) ?? -1;
      const c = colOf.get(str(cell.columnid)) ?? -1;
      const p = byCategory ? { color: paint(byCategory.get(str(cell.categoryid)), SERIES[0]) } : heat.paint(num(cell.value));
      const gap = Math.min(0.35, cw * 0.12);
      const cellBox = rect(x0 + c * cw + gap, y0 + r * ch + gap, cw - gap * 2, ch - gap * 2);
      if (heat.under && !byCategory && (p.opacity ?? 1) < 1) out += fill(cellBox, heat.under);
      out += fill(cellBox, p.color, p.opacity);
      if (valuesOn) values += text(x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch + valueSize * 0.35, cellText(cell), { anchor: "middle", color: (p.opacity ?? 1) < 0.55 ? INK : inkOn(p.color) });
    }
  }
  // Long axes label every few rows or columns, so the labels never run into each other; column names shrink, then
  // clip, to fit their columns.
  const every = columnStep(cols.length, num(chart.labelStep));
  const room = cw * every - 1;
  const colSize = Math.max(2.6, Math.min(TICK, room / (Math.max(1, ...colNames.map((l) => l.length)) * 0.56)));
  out += g({ "font-size": n(valueSize), "font-weight": 600 }, values);
  out += g(
    { "font-size": TICK },
    rowNames.map((label, i) => (i % rowStep === 0 && label ? text(x0 - 2, y0 + (i + 0.5) * ch + 1.3, clip(label, fit), { anchor: "end" }) : "")).join("") +
      g(
        { "font-size": n(colSize) },
        colNames.map((label, i) => (i % every === 0 && label ? text(x0 + (i + 0.5) * cw, y1 + 5, clip(label, Math.floor(room / (colSize * 0.56))), { anchor: "middle" }) : "")).join(""),
      ),
  );
  if (keyRows) return out + keyRows.svg;
  if (byCategory || !legendOn) return out;
  return out + steppedKey(heat, range);
}

/** A stepped colour key under the plot, named by the chart's own end labels. */
function steppedKey(heat: ReturnType<typeof heatColor>, range: Raw | undefined): string {
  const kx = 62;
  let key = "";
  for (let i = 0; i < 8; i++) {
    const p = heat.paint(heat.min + ((heat.max - heat.min) * i) / 7);
    if (heat.under && (p.opacity ?? 1) < 1) key += fill(rect(kx + i * 4.5, 80, 4.5, 2.4), heat.under);
    key += fill(rect(kx + i * 4.5, 80, 4.5, 2.4), p.color, p.opacity);
  }
  const startLabel = oneLine(attr(range, "startLabel")) || "Low";
  const endLabel = oneLine(attr(range, "endLabel")) || "High";
  return key + g({ "font-size": 3.2 }, `${text(kx - 1.8, 82.3, startLabel, { anchor: "end" })}${text(kx + 37.8, 82.3, endLabel)}`);
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Squarified treemap layout of values (largest first) inside a rectangle. */
function squarify(values: number[], box: Rect): Rect[] {
  const total = values.reduce((a, b) => a + b, 0);
  const scale = (box.w * box.h) / (total || 1);
  const areas = values.map((v) => v * scale);
  const out: Rect[] = new Array(values.length);
  const order = areas.map((a, i) => [a, i] as const).sort((a, b) => b[0] - a[0]);
  let { x, y, w, h } = box;
  let row: (readonly [number, number])[] = [];
  const worst = (r: (readonly [number, number])[], side: number) => {
    const s = r.reduce((a, [v]) => a + v, 0);
    const max = Math.max(...r.map(([v]) => v));
    const min = Math.min(...r.map(([v]) => v));
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
  };
  const lay = (r: (readonly [number, number])[]) => {
    const s = r.reduce((a, [v]) => a + v, 0);
    if (w >= h) {
      const cw = s / h;
      let cy = y;
      for (const [v, i] of r) {
        out[i] = { x, y: cy, w: cw, h: v / cw };
        cy += v / cw;
      }
      x += cw;
      w -= cw;
    } else {
      const rh = s / w;
      let cx = x;
      for (const [v, i] of r) {
        out[i] = { x: cx, y, w: v / rh, h: rh };
        cx += v / rh;
      }
      y += rh;
      h -= rh;
    }
  };
  for (const item of order) {
    const side = Math.min(w, h);
    if (row.length && worst([...row, item], side) > worst(row, side)) {
      lay(row);
      row = [];
    }
    row.push(item);
  }
  if (row.length) lay(row);
  return out;
}

export function treemap(meta: ChartMeta, ds: Raw): string {
  const chart = chartOf(ds);
  const root = list(ds.data)[0] ?? {};
  const range = (ds.colorRange ?? ds.colorrange) as Raw | undefined;
  // A colour range paints each leaf by its own value (svalue), as a market map's daily change.
  const heat = range ? heatColor(ds) : null;
  const legendOn = Boolean(heat) && flag(chart, "showLegend");
  const showParent = flag(chart, "showParent");
  const bottom = legendOn ? 76 : 85;
  let top = 6;
  let out = "";
  let labelsOut = "";
  const label = (x: number, y: number, s: string, w: number, size: number, color: string, weight?: number) => {
    const fit = Math.floor((w - 2.4) / (size * 0.56));
    if (fit >= 3) labelsOut += text(x, y, clip(s, fit), { size, color, weight });
  };
  if (showParent && oneLine(root.label)) {
    const band = onCard(paint(root.fillcolor, "#e9ecf3"));
    out += fill(rect(7, top, W - 14, 4.4), band.color, band.opacity);
    label(W / 2 - textWidth(oneLine(root.label), 3) / 2, top + 3.2, oneLine(root.label), W - 14, 3, INK, 600);
    top += 4.8;
  }
  const branches = list(root.data).map((b, i) => {
    const leaves = list(b.data);
    return {
      label: oneLine(b.label),
      color: paint(b.fillcolor, SERIES[i % SERIES.length]),
      leaves: leaves.length ? leaves : [b],
    };
  });
  const sums = branches.map((b) => b.leaves.reduce((a, l) => a + num(l.value), 0));
  const outer = squarify(sums, { x: 7, y: top, w: W - 14, h: bottom - top });
  branches.forEach((b, bi) => {
    const r = outer[bi];
    if (!r) return;
    const head = showParent && r.h > 10 && r.w > 10 ? 4.2 : 0;
    const band = onCard(b.color);
    if (head) {
      out += fill(rect(r.x + 0.3, r.y + 0.3, r.w - 0.6, head), band.color, band.opacity);
      label(r.x + 1.5, r.y + 3.4, b.label, r.w, 2.9, band.opacity !== undefined || band.color.startsWith("var") ? INK : inkOn(b.color), 600);
    }
    const inner = squarify(
      b.leaves.map((l) => num(l.value)),
      { x: r.x + 0.3, y: r.y + 0.3 + head, w: r.w - 0.6, h: r.h - 0.6 - head },
    );
    b.leaves.forEach((leaf, li) => {
      const c = inner[li];
      if (!c) return;
      const sv = attr(leaf, "svalue");
      const p = heat && sv !== undefined ? heat.paint(num(sv)) : { color: paint(leaf.fillcolor, b.color), opacity: undefined };
      const leafBox = rect(c.x + 0.3, c.y + 0.3, c.w - 0.6, c.h - 0.6);
      if (heat?.under && (p.opacity ?? 1) < 1) out += fill(leafBox, heat.under);
      out += fill(leafBox, p.color, p.opacity);
      if (c.h > 5.5) label(c.x + 1.6, c.y + 4.2, oneLine(leaf.label), c.w, 2.9, (p.opacity ?? 1) < 0.55 ? INK : inkOn(p.color));
    });
  });
  return out + labelsOut + (legendOn && heat ? steppedKey(heat, range) : "");
}

export function sankey(meta: ChartMeta, ds: Raw): string {
  const vertical = str(chartOf(ds).orientation) === "vertical";
  const nodes = list(ds.nodes).map((d, i) => ({ label: str(d.label), color: paint(d.color, SERIES[i % SERIES.length]) }));
  const links = list(ds.links).map((l) => ({ from: str(l.from), to: str(l.to), value: num(l.value) }));
  const index = new Map(nodes.map((d, i) => [d.label, i]));
  const depth = nodes.map(() => 0);
  for (let pass = 0; pass < nodes.length; pass++) for (const l of links) depth[index.get(l.to) ?? 0] = Math.max(depth[index.get(l.to) ?? 0], depth[index.get(l.from) ?? 0] + 1);
  const size = nodes.map((d) => Math.max(links.filter((l) => l.from === d.label).reduce((a, l) => a + l.value, 0), links.filter((l) => l.to === d.label).reduce((a, l) => a + l.value, 0)));
  const cols = Math.max(...depth) + 1;
  // Layout in flow units: "along" follows the flow, "across" stacks the nodes of one stage.
  const top = vertical ? 30 : 10;
  const span = vertical ? 100 : 62;
  const gap = 4;
  const colTotals = Array.from({ length: cols }, (_, c) => size.filter((_, i) => depth[i] === c).reduce((a, b) => a + b, 0));
  const k = Math.min(...colTotals.map((t, c) => (span - gap * (nodes.filter((_, i) => depth[i] === c).length - 1)) / t));
  const nodeW = vertical ? 4.4 : 2.6;
  const along = (c: number) => (vertical ? 8 + (68 * c) / (cols - 1) : 10 + ((W - 40) * c) / (cols - 1));
  /** A point in flow units, as SVG coordinates. */
  const at = (a: number, b: number) => (vertical ? `${n(b)} ${n(a)}` : `${n(a)} ${n(b)}`);
  const box = (a: number, b: number, w: number, h: number) => (vertical ? rect(b, a, h, w) : rect(a, b, w, h));
  const across = nodes.map(() => 0);
  // Each stage is centred, so the bands curve towards the smaller stages.
  for (let c = 0; c < cols; c++) {
    const members = nodes.map((_, i) => i).filter((i) => depth[i] === c);
    const height = members.reduce((a, i) => a + size[i] * k, 0) + gap * (members.length - 1);
    let cy = top + (span - height) / 2;
    for (const i of members) {
      across[i] = cy;
      cy += size[i] * k + gap;
    }
  }
  const outY = [...across];
  const inY = [...across];
  let out = "";
  for (const l of links) {
    const s = index.get(l.from) ?? 0;
    const t = index.get(l.to) ?? 0;
    const h = l.value * k;
    const sx = along(depth[s]) + nodeW;
    const tx = along(depth[t]);
    const mx = (sx + tx) / 2;
    const a = outY[s];
    const b = inY[t];
    outY[s] += h;
    inY[t] += h;
    out += fill(`M${at(sx, a)}C${at(mx, a)} ${at(mx, b)} ${at(tx, b)}L${at(tx, b + h)}C${at(mx, b + h)} ${at(mx, a + h)} ${at(sx, a + h)}z`, nodes[s].color, 0.3);
  }
  let labelsOut = "";
  nodes.forEach((d, i) => {
    const h = size[i] * k;
    out += fill(box(along(depth[i]), across[i], nodeW, h), d.color);
    if (vertical) {
      // Names sit inside the wide node bars, as the chart puts them, cut to the bar.
      const fit = Math.floor((h - 1) / (2.6 * 0.56));
      if (fit >= 3) labelsOut += text(across[i] + h / 2, along(depth[i]) + nodeW / 2 + 0.9, clip(d.label, fit), { anchor: "middle", size: 2.6, color: inkOn(d.color) });
      return;
    }
    const x = along(depth[i]) + nodeW + (depth[i] === cols - 1 ? 1.6 : 1.4);
    labelsOut += text(x, across[i] + Math.min(h / 2, 5) + 1.2, clip(d.label, Math.floor((W - x - 1) / (3.3 * 0.56))), {});
  });
  return out + g({ "font-size": 3.3 }, labelsOut);
}

/** The drawable parts of an image node's inline SVG (a pictogram figure), or none when it is not one. */
function inlineImage(url: string): { view: [number, number, number, number]; body: string } | null {
  if (!url.startsWith("data:image/svg+xml")) return null;
  const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
  const view = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? "").split(/[\s,]+/).map(Number);
  if (view.length !== 4 || view.some((v) => !Number.isFinite(v))) return null;
  // Shapes only, with their geometry and fill: nothing else of the image is carried over.
  const allowed = new Set(["d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "points"]);
  const body = [...svg.matchAll(/<(path|circle|ellipse|rect|polygon)\b([^>]*)\/?>/g)]
    .map(([, tag, attrs]) => {
      let out = `<${tag}`;
      for (const [, k, v] of attrs.matchAll(/([a-z-]+)="([^"]*)"/g)) {
        if (allowed.has(k) && /^[-0-9.,\sa-zA-Z]*$/.test(v)) out += ` ${k}="${v}"`;
        else if (k === "fill") out += ` fill="${imageFill(v)}"`;
      }
      return `${out}/>`;
    })
    .join("");
  return body ? { view: view as [number, number, number, number], body } : null;
}

/** An image's fill as the card shows it: its pale greys (the "not counted" figures) follow the theme. */
function imageFill(v: string): string {
  const hex = paint(v, "");
  if (!hex) return "var(--border-strong)";
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(...ch) - Math.min(...ch) < 24 && Math.min(...ch) > 180 ? "var(--border-strong)" : hex;
}

export function network(meta: ChartMeta, ds: Raw): string {
  const chart = chartOf(ds);
  const sets = list(ds.dataset);
  const keyItems = sets
    .map((set, i) => ({ name: str(set.seriesname), color: imageFill(paint(set.color, SERIES[i % SERIES.length])) }))
    .filter((it) => it.name);
  const key = flag(chart, "showLegend") && keyItems.length > 1 ? legendRows(keyItems) : { svg: "", top: 88 };
  // Node positions are shares (0 to 100) of the plot, sizes pixels of a plot about 400 pixels tall. A drawing that
  // keeps its own proportions on the page (meta.ratio) keeps them here, its plot a little wider than the chart's box.
  const height = key.top - 1 - 4;
  const width = Math.min(W - 16, meta.ratio ? height * meta.ratio * 1.2 : W - 16);
  const box = { x0: (W - width) / 2, x1: (W + width) / 2, y0: 4, y1: key.top - 1 };
  const px = height / 400;
  const nodes = sets.flatMap((set, si) =>
    list(set.data).map((d) => {
      const shape = str(d.shape) || "circle";
      return {
        id: str(d.id),
        label: oneLine(d.label),
        x: box.x0 + (num(d.x) / 100) * (box.x1 - box.x0),
        y: box.y1 - (num(d.y) / 100) * (box.y1 - box.y0),
        r: (num(d.radius) || 10) * px,
        w: num(d.width) * px,
        h: num(d.height) * px,
        sides: Math.max(3, num(attr(d, "numSides")) || 4),
        shape,
        // A near-black hub (the Sun of a radial tree) is the theme's text colour, so it shows on a dark card too.
        color: onTheme(paint(d.color, paint(set.color, SERIES[si % SERIES.length])), INK),
        opacity: alpha(d, "alpha", alpha(set, "alpha")),
        image: flag(d, "imageNode", false) ? inlineImage(str(attr(d, "imageURL"))) : null,
        iw: (num(attr(d, "imageWidth")) || num(d.width)) * px,
        ih: (num(attr(d, "imageHeight")) || num(d.height)) * px,
      };
    }),
  );
  const byId = new Map(nodes.map((d) => [d.id, d]));
  // Connectors: straight lines between node centres, under the nodes, as the chart draws them.
  let lines = "";
  let heads = "";
  for (const group of list(ds.connectors)) {
    const color = onTheme(paint(group.color, "#9aa3b5"), AXIS);
    const width = Math.max(0.25, (num(attr(group, "stdThickness")) || 1) * px);
    let d = "";
    for (const cn of list(group.connector)) {
      const a = byId.get(str(cn.from));
      const b = byId.get(str(cn.to));
      if (!a || !b) continue;
      d += `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`;
      if (str(attr(cn, "arrowAtEnd")) !== "0") {
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len];
        const [ex, ey] = [b.x - ux * (b.r + 0.4), b.y - uy * (b.r + 0.4)];
        heads += `M${n(ex)} ${n(ey)}L${n(ex - ux * 2.4 - uy * 1.1)} ${n(ey - uy * 2.4 + ux * 1.1)}L${n(ex - ux * 2.4 + uy * 1.1)} ${n(ey - uy * 2.4 - ux * 1.1)}z`;
      }
    }
    lines += stroke(d, color, width, { opacity: alpha(group, "alpha") });
  }
  let out = lines + fill(heads, AXIS);
  let defs = "";
  const images = new Map<string, string>();
  let names = "";
  const nameIn = (d: (typeof nodes)[number], width: number) => {
    const fit = Math.floor((width - 0.8) / (2.5 * 0.56));
    if (d.label && fit >= 3) names += text(d.x, d.y + 0.9, clip(d.label, fit), { anchor: "middle", color: d.opacity < 0.5 ? INK : inkOn(d.color) });
  };
  // Dots of one colour and size share a path; shapes and images are drawn one by one.
  const dotGroups = new Map<string, Pt[]>();
  for (const d of nodes) {
    if (d.image) {
      const keyOf = JSON.stringify(d.image);
      if (!images.has(keyOf)) {
        const id = `node-image-${meta.slug}-${images.size}`;
        images.set(keyOf, id);
        const [vx, vy, vw, vh] = d.image.view;
        defs += `<g id="${id}" transform="scale(${n(d.iw / vw)} ${n(d.ih / vh)}) translate(${n(-vx)} ${n(-vy)})">${d.image.body}</g>`;
      }
      out += `<use href="#${images.get(keyOf)}" x="${n(d.x - d.iw / 2)}" y="${n(d.y - d.ih / 2)}"/>`;
      continue;
    }
    if (d.opacity <= 0) continue;
    if (d.shape === "rectangle") {
      out += fill(rect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h), d.color, d.opacity);
      nameIn(d, d.w);
    } else if (d.shape === "polygon") {
      const pts: Pt[] = Array.from({ length: d.sides }, (_, i) => {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / d.sides;
        return [d.x + d.r * Math.cos(a), d.y - d.r * Math.sin(a)];
      });
      out += fill(poly(pts, true), d.color, d.opacity, { stroke: SURFACE, "stroke-width": 0.3 });
      nameIn(d, d.r * 1.7);
    } else {
      const k = `${d.color}|${n(d.r)}|${d.opacity}`;
      if (!dotGroups.has(k)) dotGroups.set(k, []);
      dotGroups.get(k)?.push([d.x, d.y]);
      nameIn(d, d.r * 2);
    }
  }
  for (const [k, pts] of dotGroups) {
    const [color, r, opacity] = k.split("|");
    out += points(pts, Number(r), color, Number(opacity));
  }
  // Free labels the chart places itself: the large ones, which name the hubs (small ones crowd a tile).
  let free = "";
  for (const l of list((ds.labels as Raw | undefined)?.label)) {
    const size = num(attr(l, "fontSize")) || 10;
    if (size < 12) continue;
    free += text(box.x0 + (num(l.x) / 100) * (box.x1 - box.x0), box.y1 - (num(l.y) / 100) * (box.y1 - box.y0) + 1, oneLine(l.text), { anchor: "middle", size: size >= 14 ? 3.4 : 2.8, weight: size >= 14 ? 600 : undefined, color: size >= 14 ? INK : undefined });
  }
  return (defs ? `<defs>${defs}</defs>` : "") + out + g({ "font-size": 2.5, "font-weight": 600 }, names) + free + key.svg;
}
