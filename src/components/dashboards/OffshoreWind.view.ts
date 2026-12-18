import type { Alert, Status, TimeRange } from "@/components/dashboards/kit";
import type { GanttRow, MetPoint, OutPoint } from "@/components/dashboards/OffshoreWind.charts";
import {
  bucketize,
  clock,
  compassWord,
  COUNT,
  CTV_HS,
  D07,
  DAY,
  describe,
  EXPORT_LIMIT,
  FARM,
  forecastAt,
  forecastMw,
  HOUR,
  jobPhase,
  jobsAround,
  MIN,
  knownOrders,
  recalledAt,
  weatherAt,
  type Active,
  type Farm,
  type Sample,
  type Sim,
  type Storm,
} from "@/components/dashboards/OffshoreWind.sim";

/** How far back each time range looks. Live and replay show the last three hours. */
export const SPAN: Record<TimeRange, number> = { live: 3 * HOUR, "1h": HOUR, "24h": DAY, replay: 3 * HOUR };
export const SPAN_WORD: Record<TimeRange, string> = { live: "3 h", "1h": "1 h", "24h": "24 h", replay: "3 h" };

const RANK: Record<Status, number> = { critical: 3, watch: 2, offline: 1, normal: 0 };

export function worstOf(list: Status[]): Status {
  return list.reduce<Status>((w, s) => (RANK[s] > RANK[w] ? s : w), "normal");
}

/** Storms the operator knew about at `t`. A replay must not see a storm that had not started yet. */
export const stormsAt = (storms: Storm[], t: number) => storms.filter((s) => s.t0 <= t);

/** Every `n`th sample, always keeping the last one. */
export function thin<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list;
  const step = list.length / n;
  const out: T[] = [];
  for (let i = 0; i < n - 1; i++) out.push(list[Math.floor(i * step)]);
  out.push(list[list.length - 1]);
  return out;
}

export function samplesIn(sim: Sim, from: number, to: number): Sample[] {
  const m = sim.mins;
  let lo = 0;
  let hi = m.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (m[mid].t <= from) lo = mid + 1;
    else hi = mid;
  }
  const out: Sample[] = [];
  for (let i = lo; i < m.length && m[i].t <= to; i++) out.push(m[i]);
  return out;
}

/** The export limit at `t` as it was known at `known`, so the day view never shows an order before it was sent. */
const limitAt = (t: number, storms: Storm[], known: number) => {
  const o = knownOrders(known, storms).find((x) => x.from <= t && x.to > t) ?? null;
  return { limit: Math.min(EXPORT_LIMIT, o?.mw ?? Infinity), order: o !== null };
};

/** Output, what the farm could make, the forecast and the export limit. The day view also shows the forecast six hours ahead. */
export function outputPoints(sim: Sim, tv: number, range: TimeRange, storms: Storm[], narrow: boolean): { points: OutPoint[]; labelEvery: number } {
  if (range === "24h") {
    const size = 10 * MIN;
    const from = Math.floor((tv - DAY) / size) * size;
    const past = bucketize(samplesIn(sim, from, tv), from, tv, size).map<OutPoint>((b) => ({
      t: b.t,
      exp: b.n ? b.exp : null,
      could: b.n ? b.could : null,
      fc: b.n ? b.fc : forecastMw(b.t, storms),
      limit: b.n ? b.limit : limitAt(b.t, storms, tv).limit,
      order: b.order,
    }));
    const future: OutPoint[] = [];
    for (let x = Math.ceil(tv / size) * size + size; x <= tv + 6 * HOUR; x += size) future.push({ t: x, exp: null, could: null, fc: forecastMw(x, storms), ...limitAt(x, storms, tv) });
    return { points: [...past, ...future], labelEvery: narrow ? 24 : 12 };
  }
  const list = samplesIn(sim, tv - SPAN[range], tv);
  return {
    points: list.map((x) => ({ t: x.t, exp: x.exp, could: x.exp + x.curt * 0.97, fc: x.fc, limit: x.limit, order: x.limit < EXPORT_LIMIT })),
    labelEvery: range === "1h" ? (narrow ? 20 : 10) : narrow ? 60 : 30,
  };
}

/** Wind, gusts and waves behind, and their forecast ahead. */
export function metPoints(sim: Sim, tv: number, range: TimeRange, storms: Storm[], narrow: boolean): { points: MetPoint[]; labelEvery: number } {
  const size = range === "24h" ? 20 * MIN : 15 * MIN;
  const back = range === "24h" ? DAY : 12 * HOUR;
  const from = Math.floor((tv - back) / size) * size;
  const past = bucketize(samplesIn(sim, from, tv), from, tv, size).map<MetPoint>((b) => ({ t: b.t, wind: b.n ? b.wind : null, gust: b.n ? b.gust : null, hs: b.n ? b.hs : null, fcWind: null, fcHs: null }));
  const last = past[past.length - 1];
  if (last) {
    const f = forecastAt(last.t, storms);
    last.fcWind = f.wind;
    last.fcHs = f.hs;
  }
  const future: MetPoint[] = [];
  for (let x = Math.ceil(tv / size) * size + size; x <= tv + 12 * HOUR; x += size) {
    const f = forecastAt(x, storms);
    future.push({ t: x, wind: null, gust: null, hs: null, fcWind: f.wind, fcHs: f.hs });
  }
  const perLabel = (range === "24h" ? 6 : 3) * HOUR;
  return { points: [...past, ...future], labelEvery: Math.round((perLabel / size) * (narrow ? 2 : 1)) };
}

/** Spans when the sea allows crew transfers: measured behind `tv`, forecast ahead of it. */
export function accessWindows(tv: number, storms: Storm[], from: number, to: number): [number, number][] {
  const out: [number, number][] = [];
  let open: number | null = null;
  const step = 15 * MIN;
  for (let x = Math.floor(from / step) * step; x <= to; x += step) {
    const hs = x <= tv ? weatherAt(x, storms).hs : forecastAt(x, storms).hs;
    const ok = hs <= CTV_HS;
    if (ok && open === null) open = x;
    if (!ok && open !== null) {
      out.push([open, x]);
      open = null;
    }
  }
  if (open !== null) out.push([open, to]);
  return out;
}

/** When the current crew transfer window closes, or the next one opens. */
export function accessNote(tv: number, hs: number, storms: Storm[]): { open: boolean; text: string } {
  const open = hs <= CTV_HS;
  for (let x = tv + 15 * MIN; x <= tv + 30 * HOUR; x += 15 * MIN) {
    const ok = forecastAt(x, storms).hs <= CTV_HS;
    if (ok !== open) return { open, text: open ? `Open until ${clock(x)}` : `Closed until ${clock(x)}` };
  }
  return { open, text: open ? "Open all day" : "Closed for the next day" };
}

export function ganttWindow(tv: number): { from: number; to: number } {
  const from = Math.floor((tv - 6 * HOUR) / HOUR) * HOUR;
  return { from, to: from + 24 * HOUR };
}

export function ganttRows(tv: number, storms: Storm[], from: number, to: number): GanttRow[] {
  return jobsAround(tv, storms)
    .filter((j) => (j.found === undefined || j.found <= tv) && (j.found ?? j.start) < to && j.end > from)
    .sort((a, b) => (a.found ?? a.start) - (b.found ?? b.start) || a.vessel - b.vessel)
    .map((job) => {
      const phase = jobPhase(job, tv, storms);
      return { job, phase, recalled: phase === "recalled" ? recalledAt(job, storms) : null };
    });
}

/* Alerts and the headline ------------------------------------------------------------------- */

const isTurbineWind = (a: Active) => a.kind === "wind" && a.turbine >= 0;

function sortedAlarms(f: Farm): Active[] {
  return f.alarms.filter((a) => !isTurbineWind(a)).sort((a, b) => RANK[b.status] - RANK[a.status] || (a.turbine < 0 ? -1 : 0) - (b.turbine < 0 ? -1 : 0) || b.since - a.since);
}

export interface RailItem extends Alert {
  turbine: number;
}

export function railOf(f: Farm, sim: Sim, storms: Storm[], max: number): RailItem[] {
  const active = sortedAlarms(f).map<RailItem>((a) => {
    const d = describe(a, f, storms);
    return { id: `a-${a.key}`, status: a.status, time: clock(a.since), title: d.title, detail: d.detail, turbine: a.kind === "access" ? D07 : a.turbine };
  });
  const cleared: (RailItem & { at: number })[] = [];
  for (let k = sim.log.length - 1; k >= 0 && cleared.length < 4; k--) {
    const e = sim.log[k];
    if (e.cleared === null || e.cleared > f.t || e.cleared < f.t - 3 * HOUR) continue;
    if (e.kind === "wind" && e.turbine >= 0) continue;
    const mins = Math.max(1, Math.round((e.cleared - e.t) / MIN));
    cleared.push({ id: `c-${e.id}`, status: "normal", time: clock(e.cleared), title: `${e.title}, cleared`, detail: `Lasted ${mins >= 90 ? `${(mins / 60).toFixed(1)} h` : `${mins} min`}`, turbine: e.turbine, at: e.cleared });
  }
  cleared.sort((a, b) => b.at - a.at);
  return [...active, ...cleared].slice(0, max);
}

/** The turbine the detail card shows when nobody has picked one: the worst alarm, else the first below its curve. */
export function focusTurbine(f: Farm): number {
  const hit = sortedAlarms(f).find((a) => a.turbine >= 0);
  return hit ? hit.turbine : D07;
}

export function headlineOf(f: Farm, storms: Storm[]): { status: Status; title: string; detail: string } {
  const farmAlarms = sortedAlarms(f).filter((a) => a.turbine < 0 || a.status === "critical");
  const running = f.turbines.filter((x) => x.p > 0.05).length;
  const detail = `${running} of ${COUNT} turbines generating ${Math.round(f.exp).toLocaleString("en-US")} MW in a ${f.wx.wind.toFixed(0)} m/s ${compassWord(f.wx.dir)}`;
  if (!farmAlarms.length) return { status: "normal", title: `${FARM} generating normally`, detail };
  const top = farmAlarms[0];
  return { status: worstOf(farmAlarms.map((a) => a.status)), title: describe(top, f, storms).title, detail };
}

export function stageOf(m: number | null): string | null {
  if (m === null) return null;
  if (m < 95) return "Storm front arriving";
  if (m < 140) return "High-wind cut-out";
  if (m < 225) return "Turbines stopped in the storm";
  if (m < 258) return "Wind easing, turbines restarting";
  if (m < 300) return "Grid operator limits export";
  if (m < 405) return "D07 waiting for calmer seas";
  if (m < 445) return "Crew on the way to D07";
  if (m < 518) return "Technicians repairing D07";
  return "Back to normal running";
}
