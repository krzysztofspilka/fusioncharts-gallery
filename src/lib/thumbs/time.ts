import type { ChartMeta } from "@/lib/catalog";
import type { ChartConfig } from "@/lib/builders";
import { baseline, categoryLabelsX, fmt, labelWidth, linear, ticks, title, TICK, valueAxisY, type Box, type Unit } from "@/lib/thumbs/frame";
import { labels, list, num, paint, str, type Raw } from "@/lib/thumbs/read";
import { AXIS, BRAND, CORAL, GREEN, GRID, MUTED, SERIES, fill, g, hline, n, poly, rect, stroke, text, vline, W, type Pt } from "@/lib/thumbs/svg";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const plotBox = (yUnit: Unit, t: ReturnType<typeof ticks>, y1 = 77): Box => ({ x0: 9.5 + labelWidth(t, yUnit), x1: W - 7, y0: 16, y1 });

export function candlestick(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit: Unit = { pre: str(c.numberPrefix) };
  const bars = list(list(ds.dataset)[0]?.data).map((d) => ({ o: num(d.open), h: num(d.high), l: num(d.low), c: num(d.close) }));
  const t = ticks(Math.min(...bars.map((b) => b.l)), Math.max(...bars.map((b) => b.h)));
  const box = plotBox(unit, t);
  const y = linear(t, box.y1, box.y0);
  const band = (box.x1 - box.x0) / bars.length;
  const at = (i: number) => box.x0 + band * (i + 0.5);
  const paths = { up: { body: "", wick: "" }, down: { body: "", wick: "" } };
  bars.forEach((b, i) => {
    const p = b.c >= b.o ? paths.up : paths.down;
    const x = at(i);
    const w = band * 0.5;
    p.wick += vline(x, y(b.h), y(b.l));
    p.body += rect(x - w / 2, y(Math.max(b.o, b.c)), w, Math.max(0.6, Math.abs(y(b.o) - y(b.c))));
  });
  return (
    title(meta.title) +
    valueAxisY(box, t, y, unit) +
    baseline(box) +
    categoryLabelsX(box, labels(ds), at) +
    stroke(paths.up.wick, GREEN, 0.45) +
    stroke(paths.down.wick, CORAL, 0.45) +
    fill(paths.up.body, GREEN) +
    fill(paths.down.body, CORAL)
  );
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
    title(meta.title) +
    valueAxisY(box, t, y, unit) +
    baseline(box) +
    categoryLabelsX(box, dayLabels, x) +
    stroke(thin, CORAL, 0.55, { "stroke-linecap": "square" }) +
    stroke(thick, GREEN, 1.2, { "stroke-linecap": "square" })
  );
}

export function waterfall(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const unit: Unit = { pre: str(c.numberPrefix) };
  const data = list(ds.data);
  let run = 0;
  const steps = data.map((d) => {
    if (str(d.isSum) === "1") return { label: str(d.label), from: 0, to: run, color: paint(d.color, BRAND), sum: true };
    const v = num(d.value);
    const s = { label: str(d.label), from: run, to: run + v, color: v >= 0 ? GREEN : CORAL, sum: false };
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
    values += text(at(i), top - 1.4, fmt(s.sum ? s.to : s.to - s.from, unit), { anchor: "middle" });
  });
  let out = title(meta.title) + valueAxisY(box, t, y, unit) + baseline(box) + categoryLabelsX(box, steps.map((s) => s.label), at);
  for (const [color, d] of byColor) out += fill(d, color);
  return out + stroke(connectors, AXIS, 0.4, { "stroke-dasharray": "1 0.8" }) + g({ "font-size": 3 }, values);
}

const day = (mdy: string): number => {
  const [m, d, yr] = mdy.split("/").map(Number);
  return Date.UTC(yr, m - 1, d) / 86_400_000;
};

export function gantt(meta: ChartMeta, ds: Raw): string {
  const rowsDef = list(ds.categories);
  const quarters = list(rowsDef[0]?.category);
  const months = list(rowsDef[1]?.category);
  const processes = list((ds.processes as Raw | undefined)?.process);
  const tasks = list((ds.tasks as Raw | undefined)?.task);
  const start = day(str(months[0]?.start));
  const end = day(str(months[months.length - 1]?.end)) + 1;
  const x0 = 36;
  const x1 = W - 6;
  const x = (d: number) => x0 + ((d - start) / (end - start)) * (x1 - x0);
  const top = 26;
  const rowH = (82 - top) / processes.length;
  let out = title(meta.title);
  // Header rows: quarters, then months.
  out += fill(rect(6, 13, W - 12, top - 13), GRID, 0.7);
  let grid = `M6 ${top}H${W - 6}`;
  let head = "";
  for (const q of quarters) {
    const a = x(day(str(q.start)));
    const b = x(day(str(q.end)) + 1);
    head += text((a + b) / 2, 17.6, str(q.label), { anchor: "middle", weight: 600, color: MUTED });
  }
  for (const m of months) {
    const a = x(day(str(m.start)));
    const b = x(day(str(m.end)) + 1);
    grid += `M${n(a)} 19.5V82`;
    head += text((a + b) / 2, 24, str(m.label), { anchor: "middle" });
  }
  out += g({ "font-size": 3.2 }, head) + text(8, 22, "Workstream", { size: 3.2, weight: 600, color: MUTED });
  processes.forEach((_, i) => {
    if (i % 2 === 1) out += fill(rect(6, top + rowH * i, W - 12, rowH), GRID, 0.35);
  });
  out += stroke(`${grid}M${x0} 13V82`, GRID, 0.4);
  let bars = "";
  tasks.forEach((tk, i) => {
    const row = processes.findIndex((p) => str(p.id) === str(tk.processId));
    const a = x(day(str(tk.start)));
    const b = x(day(str(tk.end)));
    bars += fill(rect(a, top + rowH * row + rowH * 0.3, b - a, rowH * 0.4), paint(tk.color, SERIES[i % SERIES.length]));
  });
  return out + bars + g({ "font-size": TICK }, processes.map((p, i) => text(8, top + rowH * (i + 0.5) + 1.3, str(p.label))).join(""));
}

/** FusionTime look: the zoomed line, a navigator with the visible window, and range buttons. */
export function timeseries(meta: ChartMeta, config: ChartConfig): string {
  const rows = config.timeseries?.rows ?? [];
  const from = Math.floor(rows.length * 0.45);
  const shown = rows.slice(from);
  const values = shown.map(([, v]) => v);
  const t = ticks(Math.min(...values) * 0.96, Math.max(...values));
  const box: Box = { x0: 9.5 + labelWidth(t), x1: W - 7, y0: 18, y1: 62 };
  const y = linear(t, box.y1, box.y0);
  const x = (i: number, count: number, a = box.x0, b = box.x1) => a + ((b - a) * i) / (count - 1);
  const step = Math.ceil(shown.length / 60);
  const pts: Pt[] = shown.filter((_, i) => i % step === 0).map(([, v], i, arr) => [x(i, arr.length), y(v)]);
  let out = title(meta.title) + valueAxisY(box, t, y) + baseline(box);
  out += fill(`${poly(pts)}L${n(box.x1)} ${n(box.y1)}L${n(box.x0)} ${n(box.y1)}z`, BRAND, 0.12) + stroke(poly(pts), BRAND, 0.75, { "stroke-linejoin": "round" });
  // Month labels at the first sample of each month.
  let lastMonth = -1;
  let monthText = "";
  shown.forEach(([date], i) => {
    const m = Number(date.slice(5, 7)) - 1;
    if (m !== lastMonth && i > 0 && m % 2 === 0) monthText += text(x(i, shown.length), box.y1 + 4.6, `${MONTHS[m]} ${date.slice(2, 4)}`, { anchor: "middle" });
    lastMonth = m;
  });
  out += g({ "font-size": TICK }, monthText);
  // Navigator: the whole series, with the visible window highlighted.
  const ny0 = 72;
  const ny1 = 82;
  const all = rows.map(([, v]) => v);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const nav: Pt[] = rows.filter((_, i) => i % 3 === 0).map(([, v], i, arr) => [x(i, arr.length), ny1 - ((v - lo) / (hi - lo)) * (ny1 - ny0 - 1)]);
  const wx = box.x0 + ((box.x1 - box.x0) * from) / rows.length;
  out += fill(rect(box.x0, ny0, box.x1 - box.x0, ny1 - ny0), GRID, 0.5);
  out += stroke(poly(nav), AXIS, 0.5);
  out += fill(rect(wx, ny0, box.x1 - wx, ny1 - ny0), BRAND, 0.12) + stroke(`${vline(wx, ny0, ny1)}${vline(box.x1, ny0, ny1)}`, BRAND, 0.7);
  // Range buttons, top right.
  const buttons = ["1M", "6M", "1Y", "All"];
  let bx = W - 7 - buttons.length * 8;
  let btn = "";
  for (const b of buttons) {
    if (b === "All") btn += fill(rect(bx, 5.4, 7.2, 4.6), GRID);
    btn += text(bx + 3.6, 8.9, b, { anchor: "middle" });
    bx += 8;
  }
  return out + g({ "font-size": 3 }, btn);
}
