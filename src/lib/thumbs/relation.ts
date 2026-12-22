import type { ChartMeta } from "@/lib/catalog";
import { title, TICK } from "@/lib/thumbs/frame";
import { list, num, paint, str, type Raw } from "@/lib/thumbs/read";
import { ACCENT, AMBER, AXIS, BLUE, CORAL, GRID, SERIES, fill, g, inkOn, mix, n, points, rect, shade, stroke, text, textWidth, W } from "@/lib/thumbs/svg";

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

export function heatmap(meta: ChartMeta, ds: Raw): string {
  const rows = list((ds.rows as Raw | undefined)?.row).map((r) => str(r.label));
  const cols = list((ds.columns as Raw | undefined)?.column).map((c) => str(c.label));
  const cells = list(list(ds.dataset)[0]?.data);
  const x0 = 22;
  const x1 = W - 7;
  const y0 = 15;
  const y1 = 68;
  const cw = (x1 - x0) / cols.length;
  const ch = (y1 - y0) / rows.length;
  let out = title(meta.title);
  let values = "";
  for (const cell of cells) {
    const r = rows.indexOf(str(cell.rowid));
    const c = cols.indexOf(str(cell.columnid));
    const v = num(cell.value);
    const color = ramp(v / 100);
    out += fill(rect(x0 + c * cw + 0.35, y0 + r * ch + 0.35, cw - 0.7, ch - 0.7), color);
    values += text(x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch + 1.1, String(v), { anchor: "middle", color: inkOn(color) });
  }
  out += g({ "font-size": 3.1, "font-weight": 600 }, values);
  out += g(
    { "font-size": TICK },
    rows.map((l, i) => text(x0 - 2, y0 + (i + 0.5) * ch + 1.3, l, { anchor: "end" })).join("") +
      cols.map((l, i) => text(x0 + (i + 0.5) * cw, y1 + 5, l, { anchor: "middle" })).join(""),
  );
  // Stepped colour key under the grid.
  const kx = 62;
  let key = "";
  for (let i = 0; i < 8; i++) key += fill(rect(kx + i * 4.5, 80, 4.5, 2.4), ramp(i / 7));
  return out + key + g({ "font-size": 3.2 }, `${text(kx - 1.8, 82.3, "Low", { anchor: "end" })}${text(kx + 37.8, 82.3, "High")}`);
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
  const branches = list(list(ds.data)[0]?.data).map((b, i) => ({
    label: str(b.label),
    color: paint(str(b.fillcolor) ? `#${str(b.fillcolor)}` : "", SERIES[i % SERIES.length]),
    leaves: list(b.data).map((l) => ({ label: str(l.label), value: num(l.value) })),
  }));
  const sums = branches.map((b) => b.leaves.reduce((a, l) => a + l.value, 0));
  const outer = squarify(sums, { x: 7, y: 15, w: W - 14, h: 68 });
  let out = title(meta.title);
  let labelsOut = "";
  branches.forEach((b, bi) => {
    const r = outer[bi];
    out += fill(rect(r.x + 0.3, r.y + 0.3, r.w - 0.6, r.h - 0.6), GRID);
    labelsOut += text(r.x + 1.8, r.y + 4, b.label, { size: 3.2, weight: 600 });
    const peak = Math.max(...b.leaves.map((l) => l.value));
    const inner = squarify(b.leaves.map((l) => l.value), { x: r.x + 0.9, y: r.y + 5.4, w: r.w - 1.8, h: r.h - 6.3 });
    b.leaves.forEach((leaf, li) => {
      const c = inner[li];
      const color = shade(b.color, 0.38 * (1 - leaf.value / peak));
      out += fill(rect(c.x + 0.3, c.y + 0.3, c.w - 0.6, c.h - 0.6), color);
      if (c.w > textWidth(leaf.label, 3.2) + 3 && c.h > 6) labelsOut += text(c.x + 1.8, c.y + 4.4, leaf.label, { size: 3.2, color: inkOn(color) });
    });
  });
  return out + labelsOut;
}

export function sankey(meta: ChartMeta, ds: Raw): string {
  const nodes = list(ds.nodes).map((d, i) => ({ label: str(d.label), color: paint(d.color, SERIES[i % SERIES.length]) }));
  const links = list(ds.links).map((l) => ({ from: str(l.from), to: str(l.to), value: num(l.value) }));
  const index = new Map(nodes.map((d, i) => [d.label, i]));
  const depth = nodes.map(() => 0);
  for (let pass = 0; pass < nodes.length; pass++) for (const l of links) depth[index.get(l.to) ?? 0] = Math.max(depth[index.get(l.to) ?? 0], depth[index.get(l.from) ?? 0] + 1);
  const size = nodes.map((d) => Math.max(links.filter((l) => l.from === d.label).reduce((a, l) => a + l.value, 0), links.filter((l) => l.to === d.label).reduce((a, l) => a + l.value, 0)));
  const cols = Math.max(...depth) + 1;
  const top = 17;
  const span = 62;
  const gap = 4;
  const colTotals = Array.from({ length: cols }, (_, c) => size.filter((_, i) => depth[i] === c).reduce((a, b) => a + b, 0));
  const k = Math.min(...colTotals.map((t, c) => (span - gap * (nodes.filter((_, i) => depth[i] === c).length - 1)) / t));
  const nodeW = 2.6;
  const x = (c: number) => 10 + ((W - 40) * c) / (cols - 1);
  const y = nodes.map(() => 0);
  // Each column is centred vertically, so the bands curve towards the smaller stages.
  for (let c = 0; c < cols; c++) {
    const members = nodes.map((_, i) => i).filter((i) => depth[i] === c);
    const height = members.reduce((a, i) => a + size[i] * k, 0) + gap * (members.length - 1);
    let cy = top + (span - height) / 2;
    for (const i of members) {
      y[i] = cy;
      cy += size[i] * k + gap;
    }
  }
  const outY = [...y];
  const inY = [...y];
  let out = title(meta.title);
  for (const l of links) {
    const s = index.get(l.from) ?? 0;
    const t = index.get(l.to) ?? 0;
    const h = l.value * k;
    const sx = x(depth[s]) + nodeW;
    const tx = x(depth[t]);
    const mx = (sx + tx) / 2;
    const a = outY[s];
    const b = inY[t];
    outY[s] += h;
    inY[t] += h;
    out += fill(`M${n(sx)} ${n(a)}C${n(mx)} ${n(a)} ${n(mx)} ${n(b)} ${n(tx)} ${n(b)}v${n(h)}C${n(mx)} ${n(b + h)} ${n(mx)} ${n(a + h)} ${n(sx)} ${n(a + h)}z`, nodes[s].color, 0.3);
  }
  let labelsOut = "";
  nodes.forEach((d, i) => {
    const h = size[i] * k;
    out += fill(rect(x(depth[i]), y[i], nodeW, h), d.color);
    const last = depth[i] === cols - 1;
    labelsOut += text(last ? x(depth[i]) + nodeW + 1.6 : x(depth[i]) + nodeW + 1.4, y[i] + Math.min(h / 2, 5) + 1.2, d.label, {});
  });
  return out + g({ "font-size": 3.3 }, labelsOut);
}

export function network(meta: ChartMeta, ds: Raw): string {
  const nodes = list(list(ds.dataset)[0]?.data).map((d, i) => ({
    id: str(d.id),
    label: str(d.label),
    x: 12 + (num(d.x) / 100) * (W - 24),
    y: 80 - (num(d.y) / 100) * 62,
    r: num(d.radius) * 0.14,
    color: paint(d.color, SERIES[i % SERIES.length]),
  }));
  const byId = new Map(nodes.map((d) => [d.id, d]));
  const links = list(list(ds.connectors)[0]?.connector).map((c) => [byId.get(str(c.from)), byId.get(str(c.to))] as const);
  let lines = "";
  let heads = "";
  for (const [a, b] of links) {
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const sx = a.x + ux * a.r;
    const sy = a.y + uy * a.r;
    const ex = b.x - ux * (b.r + 0.4);
    const ey = b.y - uy * (b.r + 0.4);
    lines += `M${n(sx)} ${n(sy)}L${n(ex)} ${n(ey)}`;
    heads += `M${n(ex)} ${n(ey)}L${n(ex - ux * 2.4 - uy * 1.1)} ${n(ey - uy * 2.4 + ux * 1.1)}L${n(ex - ux * 2.4 + uy * 1.1)} ${n(ey - uy * 2.4 - ux * 1.1)}z`;
  }
  let out = title(meta.title) + stroke(lines, AXIS, 0.5) + fill(heads, AXIS);
  for (const d of nodes) out += points([[d.x, d.y]], d.r, d.color, 0.92);
  return out + g({ "font-size": 3 }, nodes.map((d) => text(d.x, d.y + d.r + 3.4, d.label, { anchor: "middle" })).join(""));
}
