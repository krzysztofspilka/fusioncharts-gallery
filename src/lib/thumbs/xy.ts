import type { ChartMeta } from "@/lib/catalog";
import {
  baseline,
  categoryLabelsX,
  fmt,
  labelWidth,
  legend,
  linear,
  ticks,
  title,
  TICK,
  valueAxisY,
  zoomTools,
  type Box,
  type Unit,
} from "@/lib/thumbs/frame";
import { labels, list, num, opt, paint, str, type Raw } from "@/lib/thumbs/read";
import { ACCENT, BRAND, DIM, SERIES, dots, fill, g, hline, inkOn, markers, n, points, poly, rect, stroke, text, vline, W, type Pt } from "@/lib/thumbs/svg";

const unitOf = (c: Raw): Unit => ({ pre: str(c.numberPrefix), suf: str(c.numberSuffix) });

/** Two numeric axes: horizontal gridlines with y labels, x labels under the plot. */
function xyFrame(c: Raw, xs: number[], ys: number[], withLegend: boolean, xMax?: number, yMax?: number) {
  const xt = ticks(opt(c.xAxisMinValue) ?? Math.min(0, ...xs), xMax ?? Math.max(...xs), 5);
  const yt = ticks(opt(c.yAxisMinValue) ?? Math.min(0, ...ys), yMax ?? Math.max(...ys));
  const yUnit = unitOf(c);
  const box: Box = { x0: 9.5 + labelWidth(yt, yUnit), x1: W - 7, y0: 16, y1: withLegend ? 71 : 77 };
  const sx = linear(xt, box.x0, box.x1);
  const sy = linear(yt, box.y1, box.y0);
  const chrome =
    valueAxisY(box, yt, sy, yUnit) +
    baseline(box) +
    g({ "font-size": TICK, "text-anchor": "middle" }, xt.values.map((v) => text(sx(v), box.y1 + 5, fmt(v))).join(""));
  return { box, sx, sy, chrome };
}

export function scatter(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const sets = list(ds.dataset).map((s, i) => ({
    name: str(s.seriesname),
    color: paint(s.anchorBgColor ?? s.color, SERIES[i % SERIES.length]),
    pts: list(s.data).map((d) => [num(d.x), num(d.y)] as Pt),
    err: list(s.data).map((d) => [num(d.horizontalErrorValue), num(d.verticalErrorValue)] as Pt),
  }));
  const all = sets.flatMap((s) => s.pts);
  const { box, sx, sy, chrome } = xyFrame(c, all.map((p) => p[0]), all.map((p) => p[1]), sets.length > 1);
  let out = title(meta.title) + chrome;
  const select = meta.type === "selectscatter";
  const sel = { x0: box.x0 + (box.x1 - box.x0) * 0.4, x1: box.x0 + (box.x1 - box.x0) * 0.78, y0: box.y0 + 4, y1: box.y0 + (box.y1 - box.y0) * 0.62 };
  const inside = ([x, y]: Pt) => x >= sel.x0 && x <= sel.x1 && y >= sel.y0 && y <= sel.y1;
  if (select) out += fill(rect(sel.x0, sel.y0, sel.x1 - sel.x0, sel.y1 - sel.y0), BRAND, 0.07) + stroke(rect(sel.x0, sel.y0, sel.x1 - sel.x0, sel.y1 - sel.y0), BRAND, 0.45, { "stroke-dasharray": "1.2 0.9" });
  if (meta.type === "errorscatter") {
    let bars = "";
    sets.forEach((s) =>
      s.pts.forEach(([x, y], i) => {
        const [h, v] = s.err[i];
        bars += `M${n(sx(x - h))} ${n(sy(y))}H${n(sx(x + h))}M${n(sx(x))} ${n(sy(y - v))}V${n(sy(y + v))}`;
        bars += `M${n(sx(x - h))} ${n(sy(y) - 1)}v2M${n(sx(x + h))} ${n(sy(y) - 1)}v2M${n(sx(x) - 1)} ${n(sy(y - v))}h2M${n(sx(x) - 1)} ${n(sy(y + v))}h2`;
      }),
    );
    out += stroke(bars, DIM, 0.4);
  }
  for (const s of sets) {
    const pts = s.pts.map(([x, y]) => [sx(x), sy(y)] as Pt);
    if (select) {
      out += points(pts.filter(inside), 2, s.color) + points(pts.filter((p) => !inside(p)), 2, s.color, 0.3);
    } else out += points(pts, meta.type === "errorscatter" ? 1.5 : 2, s.color, 0.88);
  }
  if (meta.type === "zoomscatter") out += zoomTools();
  return out + legend(sets.map((s) => ({ name: s.name, color: s.color, shape: "dot" as const })));
}

export function bubble(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const sets = list(ds.dataset).map((s, i) => {
    const d = list(s.data)[0] ?? {};
    return { name: str(s.seriesname), color: paint(s.color, SERIES[i % SERIES.length]), x: num(d.x), y: num(d.y), z: num(d.z) };
  });
  const { sx, sy, chrome } = xyFrame(c, sets.map((s) => s.x), sets.map((s) => s.y), true, opt(c.xAxisMaxValue), opt(c.yAxisMaxValue));
  const zmax = Math.max(...sets.map((s) => s.z));
  let out = title(meta.title) + chrome;
  for (const s of [...sets].sort((a, b) => b.z - a.z)) {
    out += fill(dots([[sx(s.x), sy(s.y)]], Math.sqrt(s.z / zmax) * 8.5), s.color, 0.72, { stroke: s.color, "stroke-width": 0.4 });
  }
  return out + legend(sets.map((s) => ({ name: s.name, color: s.color, shape: "dot" as const })), 86, 3.3);
}

/** Category charts with a spread per point: box and whisker, error bars and error lines. */
export function spread(meta: ChartMeta, ds: Raw): string {
  const c = (ds.chart ?? {}) as Raw;
  const cats = labels(ds);
  const unit = unitOf(c);
  const sets = list(ds.dataset).map((s, i) => ({
    name: str(s.seriesname),
    color: SERIES[i % SERIES.length],
    data: list(s.data).map((d) => ({ values: str(d.value).split(",").map(Number), err: num(d.errorValue) })),
  }));
  const box = meta.type === "boxandwhisker2d";
  const all = sets.flatMap((s) => s.data.flatMap((d) => (box ? d.values : [d.values[0] - d.err, d.values[0] + d.err])));
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const yt = box || meta.type === "errorline" ? ticks(lo - (hi - lo) * 0.1, hi) : ticks(0, hi);
  const withLegend = sets.length > 1;
  const frame: Box = { x0: 9.5 + labelWidth(yt, unit), x1: W - 7, y0: 16, y1: withLegend ? 71 : 77 };
  const sy = linear(yt, frame.y1, frame.y0);
  const band = (frame.x1 - frame.x0) / cats.length;
  const at = (i: number) => frame.x0 + band * (i + 0.5);
  let out = title(meta.title) + valueAxisY(frame, yt, sy, unit) + baseline(frame) + categoryLabelsX(frame, cats, at);
  let whiskers = "";

  if (box) {
    let upper = "";
    let lower = "";
    sets[0]?.data.forEach((d, i) => {
      const [min, q1, med, q3, max] = d.values;
      const x = at(i);
      const w = band * 0.36;
      whiskers += `${vline(x, sy(max), sy(q3))}${vline(x, sy(q1), sy(min))}${hline(x - w / 3, x + w / 3, sy(max))}${hline(x - w / 3, x + w / 3, sy(min))}`;
      upper += rect(x - w / 2, sy(q3), w, sy(med) - sy(q3));
      lower += rect(x - w / 2, sy(med), w, sy(q1) - sy(med));
    });
    return out + stroke(whiskers, DIM, 0.45) + fill(upper, BRAND, 0.9) + fill(lower, ACCENT, 0.9);
  }

  if (meta.type === "errorbar2d") {
    let bars = "";
    let values = "";
    sets[0]?.data.forEach((d, i) => {
      const v = d.values[0];
      const x = at(i);
      const w = band * 0.42;
      bars += rect(x - w / 2, sy(v), w, frame.y1 - sy(v));
      whiskers += `${vline(x, sy(v + d.err), sy(v - d.err))}${hline(x - 1.6, x + 1.6, sy(v + d.err))}${hline(x - 1.6, x + 1.6, sy(v - d.err))}`;
      values += text(x, sy(v - d.err) + 4.6, fmt(v, unit), { anchor: "middle", size: 3, weight: 600, color: inkOn(BRAND) });
    });
    return out + fill(bars, BRAND) + values + stroke(whiskers, "var(--text-muted)", 0.5);
  }

  for (const s of sets) {
    const pts = s.data.map((d, i) => [at(i), sy(d.values[0])] as Pt);
    s.data.forEach((d, i) => {
      const x = at(i);
      const v = d.values[0];
      whiskers += `${vline(x, sy(v + d.err), sy(v - d.err))}${hline(x - 1.2, x + 1.2, sy(v + d.err))}${hline(x - 1.2, x + 1.2, sy(v - d.err))}`;
    });
    out += stroke(poly(pts), s.color, 0.9, { "stroke-linejoin": "round" });
    out += markers(pts, 1, s.color);
  }
  return out + stroke(whiskers, DIM, 0.4) + legend(sets.map((s) => ({ name: s.name, color: s.color, shape: "line" as const })));
}
