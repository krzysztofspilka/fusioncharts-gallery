import type { ChartMeta } from "@/lib/catalog";
import { fmt, legend, title, TICK } from "@/lib/thumbs/frame";
import { labels, list, num, paint, str, type Raw } from "@/lib/thumbs/read";
import {
  AXIS,
  GRID,
  SERIES,
  SURFACE,
  el,
  fill,
  g,
  n,
  points,
  polar,
  poly,
  sector,
  shade,
  stroke,
  text,
  type Pt,
} from "@/lib/thumbs/svg";

const TAU = Math.PI * 2;
const TOP = -Math.PI / 2;

interface Slice {
  label: string;
  value: number;
  color: string;
  a0: number;
  a1: number;
}

function slices(items: { label: string; value: number; color?: string }[], start = TOP): Slice[] {
  const total = items.reduce((a, s) => a + s.value, 0) || 1;
  let a = start;
  return items.map((s, i) => {
    const a0 = a;
    a += (s.value / total) * TAU;
    return { label: s.label, value: s.value, color: s.color ?? SERIES[i % SERIES.length], a0, a1: a };
  });
}

/** Outside labels with elbow leader lines, spread so they never overlap. */
function outsideLabels(cx: number, cy: number, r: number, list: { mid: number; label: string }[], ry = 1, size = 3.4): string {
  const placed = list.map((s) => {
    const right = Math.cos(s.mid) >= 0;
    const p0: Pt = [cx + r * Math.cos(s.mid), cy + r * ry * Math.sin(s.mid)];
    const p1: Pt = [cx + (r + 3.5) * Math.cos(s.mid), cy + (r + 3.5) * ry * Math.sin(s.mid)];
    return { ...s, right, p0, p1, y: p1[1] };
  });
  for (const side of [true, false]) {
    const group = placed.filter((p) => p.right === side).sort((a, b) => a.y - b.y);
    for (let i = 1; i < group.length; i++) group[i].y = Math.max(group[i].y, group[i - 1].y + size + 1.2);
    const overflow = group.length ? group[group.length - 1].y - 84 : 0;
    if (overflow > 0) group.forEach((p) => (p.y -= overflow));
  }
  let lines = "";
  let texts = "";
  for (const p of placed) {
    const dir = p.right ? 1 : -1;
    const x2 = cx + dir * (r + 8);
    lines += `M${n(p.p0[0])} ${n(p.p0[1])}L${n(p.p1[0])} ${n(p.y)}H${n(x2)}`;
    texts += text(x2 + dir * 1.2, p.y + size * 0.35, p.label, { anchor: p.right ? "start" : "end" });
  }
  return stroke(lines, AXIS, 0.4) + g({ "font-size": size }, texts);
}

const share = (v: number, total: number) => `${Math.round((v / total) * 100)}%`;

export function pie(meta: ChartMeta, ds: Raw): string {
  const t = meta.type;
  const data = list(ds.data).map((d) => ({ label: str(d.label), value: num(d.value), sliced: str(d.isSliced) === "1" }));
  const total = data.reduce((a, d) => a + d.value, 0);
  const donut = t.startsWith("doughnut");
  const is3d = t.endsWith("3d");
  const styled = meta.variant === "styled";
  const cx = 80;
  const cy = is3d ? 47 : 50;
  const r = is3d ? 27 : 24;
  const ry = is3d ? 0.58 : 1;
  const inner = donut ? r * 0.55 : 0;
  const parts = slices(data, styled ? (235 / 180) * Math.PI - Math.PI : TOP);
  let out = title(meta.title);

  if (is3d) {
    const depth = 5.5;
    let walls = "";
    for (const s of parts) {
      // The visible wall is the part of the rim facing the viewer (angles in 0..PI, mod 2PI).
      for (const k of [0, 1]) {
        const lo = Math.max(s.a0, k * TAU);
        const hi = Math.min(s.a1, k * TAU + Math.PI);
        if (hi <= lo) continue;
        const a = polar(cx, cy, r, lo);
        const b = polar(cx, cy, r, hi);
        const ya = cy + (a[1] - cy) * ry;
        const yb = cy + (b[1] - cy) * ry;
        walls += fill(
          `M${n(a[0])} ${n(ya)}A${n(r)} ${n(r * ry)} 0 0 1 ${n(b[0])} ${n(yb)}v${depth}A${n(r)} ${n(r * ry)} 0 0 0 ${n(a[0])} ${n(ya + depth)}z`,
          shade(s.color, -0.3),
        );
      }
    }
    out += walls;
  }

  for (const s of parts) {
    const sliced = styled && data[parts.indexOf(s)]?.sliced;
    const mid = (s.a0 + s.a1) / 2;
    const dx = sliced ? Math.cos(mid) * 3.2 : 0;
    const dy = sliced ? Math.sin(mid) * 3.2 : 0;
    out += fill(sector(cx + dx, cy + dy, inner, r, s.a0, s.a1, ry), s.color, undefined, styled || donut ? { stroke: SURFACE, "stroke-width": 0.7 } : {});
  }
  if (is3d && donut) {
    // The inner wall shows through the back half of the hole.
    const hole = `M${n(cx - inner)} ${n(cy)}A${n(inner)} ${n(inner * ry)} 0 0 1 ${n(cx + inner)} ${n(cy)}v4A${n(inner)} ${n(inner * ry)} 0 0 0 ${n(cx - inner)} ${n(cy + 4)}z`;
    out += fill(hole, AXIS);
  }
  if (donut && !is3d) out += text(cx, cy + 1.6, fmt(total, { pre: "$" }), { anchor: "middle", size: 4.6, weight: 600, color: "var(--text-muted)" });
  out += outsideLabels(
    cx,
    cy,
    r,
    parts.map((s) => ({ mid: (s.a0 + s.a1) / 2, label: `${s.label} ${share(s.value, total)}` })),
    ry,
  );
  return out;
}

export function funnel(meta: ChartMeta, ds: Raw): string {
  const data = list(ds.data).map((d) => ({ label: str(d.label), value: num(d.value) }));
  const max = Math.max(...data.map((d) => d.value));
  const total = data.reduce((a, d) => a + d.value, 0);
  const cx = 62;
  const top = 15;
  const bottom = 82;
  const wide = 74;
  let shapes = "";
  let lines = "";
  let texts = "";
  if (meta.type === "pyramid") {
    // Apex at the top, each layer as tall as its share of the total.
    let y = top;
    data.forEach((d, i) => {
      const h = ((bottom - top) * d.value) / total;
      const w0 = (wide * (y - top)) / (bottom - top);
      const w1 = (wide * (y + h - top)) / (bottom - top);
      shapes += fill(poly([[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h - 0.6], [cx - w1 / 2, y + h - 0.6]], true), SERIES[i % SERIES.length]);
      const ly = y + h / 2;
      lines += `M${n(cx + (w0 + w1) / 4 + 1)} ${n(ly)}H${n(cx + wide / 2 + 6)}`;
      texts += text(cx + wide / 2 + 7.5, ly + 1.2, `${d.label} ${share(d.value, total)}`);
      y += h;
    });
  } else {
    // Streamlined funnel: each stage narrows from its own value to the next.
    const h = (bottom - top) / data.length;
    data.forEach((d, i) => {
      const w0 = (wide * d.value) / max;
      const w1 = i < data.length - 1 ? (wide * data[i + 1].value) / max : w0 * 0.55;
      const y = top + h * i;
      shapes += fill(poly([[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h - 0.8], [cx - w1 / 2, y + h - 0.8]], true), SERIES[i % SERIES.length]);
      const ly = y + h / 2;
      lines += `M${n(cx + (w0 + w1) / 4 + 1)} ${n(ly)}H${n(cx + wide / 2 + 6)}`;
      texts += text(cx + wide / 2 + 7.5, ly + 1.2, `${d.label} ${fmt(d.value, { pre: "$" })}`);
    });
  }
  return title(meta.title) + shapes + stroke(lines, AXIS, 0.4) + g({ "font-size": 3.4 }, texts);
}

interface Node {
  label: string;
  value: number;
  color: string;
  children: Node[];
}

/** Multi-level pie and sunburst share the hierarchy; they differ in how the rings and labels are drawn. */
function hierarchy(meta: ChartMeta, ds: Raw): Node {
  if (meta.type === "multilevelpie") {
    const walk = (c: Raw, color: string): Node => ({
      label: str(c.label),
      value: num(c.value),
      color: paint(c.color, color),
      children: list(c.category).map((k, i) => walk(k, paint(k.color, SERIES[i % SERIES.length]))),
    });
    return walk(list(ds.category)[0] ?? {}, AXIS);
  }
  const rows = list(ds.data);
  const build = (id: string, color: string): Node => {
    const row = rows.find((r) => str(r.id) === id) ?? {};
    const children = rows.filter((r) => str(r.parent) === id).map((r, i) => build(str(r.id), paint(r.color, color === AXIS ? SERIES[i % SERIES.length] : color)));
    return { label: str(row.name), value: children.length ? children.reduce((a, c) => a + c.value, 0) : num(row.value), color, children };
  };
  return build("root", AXIS);
}

export function rings(meta: ChartMeta, ds: Raw): string {
  const root = hierarchy(meta, ds);
  const sun = meta.type === "sunburst";
  const cx = sun ? 64 : 80;
  const cy = 50;
  const r0 = sun ? 9 : 11;
  const r1 = sun ? 21 : 22;
  const r2 = sun ? 33 : 32;
  const start = sun ? TOP : 0;
  let out = title(meta.title);
  out += sun ? "" : fill(sector(cx, cy, 0, r0, 0, TAU), AXIS);
  const branches = slices(root.children.map((b) => ({ label: b.label, value: b.value, color: b.color })), start);
  const border = { stroke: SURFACE, "stroke-width": 0.7 };
  branches.forEach((b, bi) => {
    out += fill(sector(cx, cy, r0 + 0.4, r1, b.a0, b.a1), b.color, undefined, border);
    const node = root.children[bi];
    let a = b.a0;
    node.children.forEach((leaf, li) => {
      const a1 = a + ((b.a1 - b.a0) * leaf.value) / (node.value || 1);
      out += fill(sector(cx, cy, r1 + 0.4, r2, a, a1), sun ? shade(b.color, 0.18 + li * 0.2) : b.color, sun ? undefined : 0.7, border);
      a = a1;
    });
  });
  if (sun) {
    out += text(cx, cy + 1.4, root.label, { anchor: "middle", size: 3.6, weight: 600, color: "var(--text-muted)" });
    const items = branches.map((b) => ({ name: b.label, color: b.color }));
    let y = 42;
    let legendOut = "";
    for (const it of items) {
      legendOut += el("path", { d: `M110 ${n(y - 2.8)}h3.4v3.2h-3.4z`, fill: it.color }) + text(115.5, y, it.name, { size: 3.6 });
      y += 6;
    }
    return out + legendOut;
  }
  return out + outsideLabels(cx, cy, r2, branches.map((b) => ({ mid: (b.a0 + b.a1) / 2, label: b.label })));
}

export function radar(meta: ChartMeta, ds: Raw): string {
  const cats = labels(ds);
  const sets = list(ds.dataset).map((s, i) => ({ name: str(s.seriesname), values: list(s.data).map((d) => num(d.value)), color: SERIES[i] }));
  const max = Math.max(...sets.flatMap((s) => s.values));
  const cx = 80;
  const cy = 47;
  const R = 26;
  const angle = (i: number) => TOP + (TAU * i) / cats.length;
  let web = "";
  for (const k of [0.25, 0.5, 0.75, 1]) web += poly(cats.map((_, i) => polar(cx, cy, R * k, angle(i))), true);
  const spokes = cats.map((_, i) => poly([[cx, cy], polar(cx, cy, R, angle(i))])).join("");
  let out = title(meta.title) + stroke(web + spokes, GRID, 0.4);
  for (const s of sets) {
    const pts = s.values.map((v, i) => polar(cx, cy, (R * v) / (max * 1.05), angle(i)));
    out += fill(poly(pts, true), s.color, 0.14) + stroke(poly(pts, true), s.color, 0.75, { "stroke-linejoin": "round" });
    out += points(pts, 0.8, s.color);
  }
  out += g(
    { "font-size": TICK },
    cats
      .map((c, i) => {
        const [x, y] = polar(cx, cy, R + 4.5, angle(i));
        const anchor = Math.abs(x - cx) < 1 ? "middle" : x > cx ? "start" : "end";
        return text(x, y + 1.3, c, { anchor });
      })
      .join(""),
  );
  return out + legend(sets.map((s) => ({ name: s.name, color: s.color })));
}

export function chord(meta: ChartMeta, ds: Raw): string {
  const nodes = list(ds.nodes).map((d, i) => ({ label: str(d.label), color: paint(d.color, SERIES[i % SERIES.length]) }));
  const links = list(ds.links).map((l) => ({ from: str(l.from), to: str(l.to), value: num(l.value) }));
  const index = new Map(nodes.map((d, i) => [d.label, i]));
  const flow = nodes.map((d) => links.filter((l) => l.from === d.label || l.to === d.label).reduce((a, l) => a + l.value, 0));
  const total = flow.reduce((a, b) => a + b, 0);
  const pad = 0.12;
  const cx = 80;
  const cy = 49;
  const R = 26;
  const span = TAU - pad * nodes.length;
  const arcs: { a0: number; a1: number; cursor: number }[] = [];
  let a = TOP;
  for (const f of flow) {
    const a1 = a + (span * f) / total;
    arcs.push({ a0: a, a1, cursor: a });
    a = a1 + pad;
  }
  let out = title(meta.title);
  let ribbons = "";
  for (const l of links) {
    const s = arcs[index.get(l.from) ?? 0];
    const t = arcs[index.get(l.to) ?? 0];
    const w = (span * l.value) / total;
    const s0 = s.cursor;
    const s1 = (s.cursor += w);
    const t0 = t.cursor;
    const t1 = (t.cursor += w);
    const p = (ang: number) => polar(cx, cy, R - 1.2, ang);
    const [ax, ay] = p(s0);
    const [bx, by] = p(s1);
    const [cx2, cy2] = p(t0);
    const [dx, dy] = p(t1);
    const rr = n(R - 1.2);
    const d = `M${n(ax)} ${n(ay)}A${rr} ${rr} 0 0 1 ${n(bx)} ${n(by)}Q${cx} ${cy} ${n(cx2)} ${n(cy2)}A${rr} ${rr} 0 0 1 ${n(dx)} ${n(dy)}Q${cx} ${cy} ${n(ax)} ${n(ay)}z`;
    ribbons += fill(d, nodes[index.get(l.from) ?? 0].color, 0.42);
  }
  out += ribbons;
  arcs.forEach((arc, i) => (out += fill(sector(cx, cy, R, R + 3, arc.a0, arc.a1), nodes[i].color)));
  out += g(
    { "font-size": 3.4 },
    arcs
      .map((arc, i) => {
        const mid = (arc.a0 + arc.a1) / 2;
        const [x, y] = polar(cx, cy, R + 6, mid);
        return text(x, y + 1.2, nodes[i].label, { anchor: Math.abs(x - cx) < 4 ? "middle" : x > cx ? "start" : "end" });
      })
      .join(""),
  );
  return out;
}

export function radialBar(meta: ChartMeta, ds: Raw): string {
  const data = list(ds.data).map((d) => ({ label: str(d.label), value: num(d.value) }));
  const cx = 92;
  const cy = 50;
  const sweep = Math.PI * 1.5;
  let tracks = "";
  let bars = "";
  let texts = "";
  data.forEach((d, i) => {
    const r = 33 - i * 6;
    tracks += sector(cx, cy, r - 4.2, r, TOP, TOP + sweep);
    bars += fill(sector(cx, cy, r - 4.2, r, TOP, TOP + (sweep * d.value) / 100), SERIES[i % SERIES.length]);
    texts += text(cx - 1.6, cy - r + 3.4, `${d.label} ${d.value}%`, { anchor: "end" });
  });
  return title(meta.title) + fill(tracks, GRID) + bars + g({ "font-size": 3.3 }, texts);
}
