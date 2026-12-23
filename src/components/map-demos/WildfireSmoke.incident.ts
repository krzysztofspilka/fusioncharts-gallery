/**
 * Incident operations for the Elk Hollow Fire: the perimeter and its growth, completed line and
 * containment, divisions, evacuation zones, resources ordered and assigned, and aircraft on the fire.
 * Pure functions of the model and a pass, so the scrubber can jump anywhere. All simulated.
 */

import { distKm, move, RAD, type LatLon } from "./WildfireSmoke.geo";
import { activity, FIRES, HERO, PASSES, PER_HOUR, WARM_H, type Model } from "./WildfireSmoke.sim";

const WARM = WARM_H * PER_HOUR;
const FIRE = FIRES[HERO];

const bearing = (a: LatLon, b: LatLon) => {
  const dy = b[0] - a[0];
  const dx = (b[1] - a[1]) * Math.cos(((a[0] + b[0]) / 2) * RAD);
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
};

/** Stable noise for perimeter wiggle: one value per path sample, smoothed. */
function wiggle(k: number): number {
  const v = (i: number) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  const i = Math.floor(k / 4);
  const t = (k % 4) / 4;
  return v(i) * (1 - t) + v(i + 1) * t;
}

/* Perimeter ------------------------------------------------------------------------------------------ */

export interface Perimeter {
  /** Closed ring, clockwise from the heel (the fire's point of origin side). */
  ring: LatLon[];
  /** Km along the ring from the heel, one per ring point. */
  cum: number[];
  km: number;
  centroid: LatLon;
  head: LatLon;
  heading: number;
}

const travelCache = new WeakMap<Model, number[]>();

/** Km the head has travelled by each pass, from the start of history. */
function travelled(m: Model): number[] {
  const hit = travelCache.get(m);
  if (hit) return hit;
  const head = m.tracks[HERO].head;
  const out = [0];
  for (let i = 1; i < head.length; i++) out.push(out[i - 1] + distKm(head[i - 1], head[i]));
  travelCache.set(m, out);
  return out;
}

const perimeterCache = new Map<number, Perimeter>();

export function perimeterAt(m: Model, pass: number): Perimeter {
  const p = Math.max(-WARM, Math.min(PASSES, pass));
  const hit = perimeterCache.get(p);
  if (hit) return hit;
  const tr = m.tracks[HERO];
  const idx = p + WARM;
  const width = FIRE.wid0 + 0.38 * travelled(m)[idx];
  // The path from the heel to the head now, resampled every kilometre or so, so small daily wobbles of the head do not crinkle the flanks.
  const heel = move(FIRE.at, tr.heading[0] + 180, FIRE.len0 * 0.4);
  const raw: LatLon[] = [heel];
  for (let k = 0; k < idx; k += 2) raw.push(tr.head[k]);
  raw.push(tr.head[idx]);
  const rawCum = [0];
  for (let i = 1; i < raw.length; i++) rawCum.push(rawCum[i - 1] + distKm(raw[i - 1], raw[i]));
  const length = rawCum[rawCum.length - 1] || 1;
  const n = Math.max(6, Math.min(70, Math.round(length / 0.9)));
  const pts: { at: LatLon; k: number }[] = [];
  let j = 1;
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * length;
    while (j < raw.length - 1 && rawCum[j] < d) j++;
    const span = rawCum[j] - rawCum[j - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - rawCum[j - 1]) / span));
    // The wiggle is keyed to distance from the heel, so it stays put as the fire grows.
    pts.push({ at: [raw[j - 1][0] + (raw[j][0] - raw[j - 1][0]) * t, raw[j - 1][1] + (raw[j][1] - raw[j - 1][1]) * t], k: Math.round(d / 0.9) });
  }
  const seg = pts.map((_, i) => (i / n) * length);
  const total = length;
  const radius = pts.map((q, i) => {
    const s = seg[i] / total;
    const taper = 0.32 + 0.68 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), 0.55);
    return (width / 2) * Math.max(0.3, taper) * (1 + 0.12 * wiggle(q.k + 8));
  });
  const dir = pts.map((_, i) => bearing(pts[Math.max(0, i - 3)].at, pts[Math.min(pts.length - 1, i + 3)].at));
  const last = pts.length - 1;
  const ring: LatLon[] = [];
  // Heel cap, from straight back round to the left flank.
  for (let a = 0; a <= 4; a++) ring.push(move(pts[0].at, dir[0] + 180 + a * 22.5, radius[0]));
  for (let i = 1; i < last; i++) ring.push(move(pts[i].at, dir[i] - 90, radius[i]));
  // Head cap, from the left flank round the front to the right flank.
  for (let a = 0; a <= 8; a++) ring.push(move(pts[last].at, dir[last] - 90 + a * 22.5, radius[last]));
  for (let i = last - 1; i >= 1; i--) ring.push(move(pts[i].at, dir[i] + 90, radius[i]));
  for (let a = 0; a <= 4; a++) ring.push(move(pts[0].at, dir[0] + 90 + a * 22.5, radius[0]));
  // One smoothing pass, then close.
  const smooth: LatLon[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    smooth.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
  }
  smooth.push(smooth[0]);
  const cum = [0];
  for (let i = 1; i < smooth.length; i++) cum.push(cum[i - 1] + distKm(smooth[i - 1], smooth[i]));
  let cy = 0;
  let cx = 0;
  for (const q of smooth) {
    cy += q[0];
    cx += q[1];
  }
  const out: Perimeter = { ring: smooth, cum, km: cum[cum.length - 1], centroid: [cy / smooth.length, cx / smooth.length], head: pts[last].at, heading: dir[last] };
  if (perimeterCache.size > 400) perimeterCache.clear();
  perimeterCache.set(p, out);
  return out;
}

/** The part of the ring between two distances from the heel, as a polyline. */
function arc(per: Perimeter, from: number, to: number): LatLon[] {
  const out: LatLon[] = [];
  const at = (d: number): LatLon => {
    let i = 1;
    while (i < per.cum.length - 1 && per.cum[i] < d) i++;
    const a = per.ring[i - 1];
    const b = per.ring[i];
    const span = per.cum[i] - per.cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - per.cum[i - 1]) / span));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  out.push(at(from));
  for (let i = 0; i < per.cum.length; i++) if (per.cum[i] > from && per.cum[i] < to) out.push(per.ring[i]);
  out.push(at(to));
  return out;
}

/* Resources --------------------------------------------------------------------------------------- */

export const KINDS = [
  { key: "crews", name: "Hand crews", unit: "crew", people: 20 },
  { key: "engines", name: "Engines", unit: "engine", people: 3 },
  { key: "dozers", name: "Dozers", unit: "dozer", people: 2 },
  { key: "tenders", name: "Water tenders", unit: "tender", people: 1 },
  { key: "helicopters", name: "Helicopters", unit: "helicopter", people: 4 },
  { key: "tankers", name: "Air tankers", unit: "air tanker", people: 2 },
] as const;

export type Kind = (typeof KINDS)[number]["key"];

/** Resource orders: when the incident commander places them, hours since the scrubber's start, and what for. */
const ORDERS: { t: number; add: Record<Kind, number> }[] = [
  { t: -48, add: { crews: 18, engines: 40, dozers: 9, tenders: 8, helicopters: 5, tankers: 3 } },
  { t: 15.5, add: { crews: 14, engines: 45, dozers: 6, tenders: 6, helicopters: 4, tankers: 3 } },
  { t: 26.5, add: { crews: 8, engines: 15, dozers: 3, tenders: 2, helicopters: 1, tankers: 2 } },
];

/** Hours for an order to arrive: the first units within a few hours, the last the next day. */
const arrived = (dt: number) => (dt <= 2.5 ? 0 : dt >= 17 ? 1 : (dt - 2.5) / 14.5);

export function resourcesAt(pass: number): { kind: Kind; requested: number; assigned: number }[] {
  const t = pass / PER_HOUR;
  return KINDS.map((k) => {
    let requested = 0;
    let assigned = 0;
    for (const o of ORDERS) {
      if (o.t > t) continue;
      requested += o.add[k.key];
      assigned += o.t < -24 ? o.add[k.key] : Math.floor(o.add[k.key] * arrived(t - o.t) + 0.0001);
    }
    return { kind: k.key, requested, assigned };
  });
}

export function personnelAt(pass: number): number {
  const rs = resourcesAt(pass);
  // Overhead: incident management team, camp and support.
  return Math.round(rs.reduce((s, r) => s + r.assigned * (KINDS.find((k) => k.key === r.kind)?.people ?? 1), 0) * 1.18);
}

/** Air operations fly from sunrise to half an hour before sunset. */
function airOps(t: number): boolean {
  const hod = (((t + 6) % 24) + 24) % 24;
  return hod >= 7.5 && hod < 19.75;
}

/* Completed line and containment ------------------------------------------------------------------- */

const lineCache = new WeakMap<Model, Float64Array>();

/** Km of completed control line at each pass: crews, engines and dozers build it, slower at night and when the fire is running. */
function lineKm(m: Model): Float64Array {
  const hit = lineCache.get(m);
  if (hit) return hit;
  const out = new Float64Array(WARM + PASSES + 1);
  // History: the line held about a sixth of the perimeter. From the scrubber's start it is built hour by hour.
  for (let p = -WARM; p <= 0; p += 1) out[p + WARM] = perimeterAt(m, p).km * 0.17;
  for (let p = 1; p <= PASSES; p++) {
    const t = p / PER_HOUR;
    const r = resourcesAt(p);
    const get = (k: Kind) => r.find((x) => x.kind === k)!.assigned;
    const hod = (((t + 6) % 24) + 24) % 24;
    const night = hod < 6 || hod > 20 ? 0.55 : 1;
    const a = activity(HERO, t);
    const rate = 0.0085 * (get("crews") + 0.35 * get("engines") + 1.4 * get("dozers")) * night * Math.max(0.25, 1 - 0.18 * a);
    out[p + WARM] = out[p + WARM - 1] + rate / PER_HOUR;
  }
  lineCache.set(m, out);
  return out;
}

export function containmentAt(m: Model, pass: number): { line: number; perimeter: number; pct: number } {
  const p = Math.max(-WARM, Math.min(PASSES, pass));
  const per = perimeterAt(m, p);
  const line = Math.min(per.km * 0.92, lineKm(m)[p + WARM]);
  return { line, perimeter: per.km, pct: Math.round((line / per.km) * 100) };
}

/** True where the ring has completed line: arcs running both ways from the heel. */
export function completedArcs(m: Model, pass: number): { done: LatLon[][]; open: LatLon[] } {
  const per = perimeterAt(m, pass);
  const { line } = containmentAt(m, pass);
  const half = line / 2;
  return { done: [arc(per, 0, half), arc(per, per.km - half, per.km)], open: arc(per, half, per.km - half) };
}

/* Divisions ---------------------------------------------------------------------------------------- */

const DIVISIONS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

export interface Division {
  id: (typeof DIVISIONS)[number];
  from: number;
  to: number;
  /** Where its label sits, just outside the line. */
  label: LatLon;
  /** Share of the division with completed line, 0 to 1. */
  done: number;
  /** True for the divisions at the head of the fire. */
  head: boolean;
  /** Units working the division. */
  crews: number;
  engines: number;
  dozers: number;
}

export function divisionsAt(m: Model, pass: number): Division[] {
  const per = perimeterAt(m, pass);
  const { line } = containmentAt(m, pass);
  const half = line / 2;
  const n = DIVISIONS.length;
  const span = per.km / n;
  const base = DIVISIONS.map((id, i) => {
    const from = i * span;
    const to = (i + 1) * span;
    const doneKm = Math.max(0, Math.min(to, half) - from) + Math.max(0, to - Math.max(from, per.km - half));
    const mid = arc(per, (from + to) / 2, (from + to) / 2 + 0.01)[0];
    const away = bearing(per.centroid, mid);
    return { id, from, to, label: move(mid, away, 2.6), done: Math.min(1, doneKm / span), head: i === n / 2 - 1 || i === n / 2, crews: 0, engines: 0, dozers: 0 };
  });
  // Units go where the line is still open; engines lean to the head, where the towns are.
  const r = resourcesAt(pass);
  const share = (k: Kind, weight: (d: (typeof base)[number]) => number) => {
    const total = r.find((x) => x.kind === k)!.assigned;
    const w = base.map(weight);
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    const raw = w.map((x) => (x / sum) * total);
    const out = raw.map(Math.floor);
    let left = total - out.reduce((a, b) => a + b, 0);
    raw
      .map((x, i) => ({ i, f: x - Math.floor(x) }))
      .sort((a, b) => b.f - a.f)
      .forEach(({ i }) => {
        if (left-- > 0) out[i]++;
      });
    return out;
  };
  const crews = share("crews", (d) => 0.4 + (1 - d.done) * (d.head ? 0.6 : 1.4));
  const engines = share("engines", (d) => 0.5 + (1 - d.done) + (d.head ? 1.6 : 0));
  const dozers = share("dozers", (d) => (d.head ? 0.2 : 0.3 + (1 - d.done) * 1.2));
  return base.map((d, i) => ({ ...d, crews: crews[i], engines: engines[i], dozers: dozers[i] }));
}

/* Evacuation zones --------------------------------------------------------------------------------- */

export interface Zone {
  id: string;
  name: string;
  at: LatLon;
  /** Km. */
  r: number;
  people: number;
  structures: number;
}

/** Real towns, at their USGS GNIS positions (as in `WildfireSmoke.basemap.ts`). Their zones and people are simulated. */
export const ZONES: Zone[] = [
  { id: "stonyford", name: "Stonyford", at: [39.375, -122.544], r: 4.2, people: 420, structures: 230 },
  { id: "lodoga", name: "Lodoga", at: [39.302, -122.489], r: 3.8, people: 310, structures: 170 },
  { id: "elkcreek", name: "Elk Creek", at: [39.605, -122.539], r: 3.8, people: 380, structures: 200 },
  { id: "sites", name: "Sites", at: [39.309, -122.339], r: 3.4, people: 140, structures: 80 },
  { id: "leesville", name: "Leesville", at: [39.189, -122.424], r: 3.4, people: 95, structures: 50 },
  { id: "maxwell", name: "Maxwell", at: [39.276, -122.191], r: 4, people: 1100, structures: 470 },
];

/** Zone outline: a rounded, slightly irregular shape around the town. */
export function zoneRing(z: Zone): LatLon[] {
  const out: LatLon[] = [];
  for (let a = 0; a < 360; a += 15) out.push(move(z.at, a, z.r * (1 + 0.12 * Math.sin((a * RAD) * 3 + z.r * 7) + 0.06 * Math.cos((a * RAD) * 5))));
  out.push(out[0]);
  return out;
}

export type Evac = 0 | 1 | 2;
const evacCache = new WeakMap<Model, Uint8Array[]>();

/** Status of every zone at each hour: warnings, then orders, as the fire closes in. Statuses never drop inside the window. */
function evacByHour(m: Model): Uint8Array[] {
  const hit = evacCache.get(m);
  if (hit) return hit;
  const out: Uint8Array[] = [];
  let prev = new Uint8Array(ZONES.length);
  for (let h = -WARM_H; h <= PASSES / PER_HOUR; h++) {
    const per = perimeterAt(m, h * PER_HOUR);
    const run = activity(HERO, h) > 1.8;
    const next = new Uint8Array(ZONES.length);
    ZONES.forEach((z, i) => {
      let d = Infinity;
      for (let k = 0; k < per.ring.length; k += 2) d = Math.min(d, distKm(z.at, per.ring[k]));
      d -= z.r;
      const off = Math.abs(((bearing(per.head, z.at) - per.heading + 540) % 360) - 180);
      const ahead = off < 40;
      let s: Evac = 0;
      if (d < 4 || (ahead && d < (run ? 12 : 8))) s = 2;
      else if (d < 11 || (ahead && d < (run ? 24 : 16))) s = 1;
      next[i] = Math.max(prev[i], s);
    });
    out.push(next);
    prev = next;
  }
  evacCache.set(m, out);
  return out;
}

export function evacAt(m: Model, pass: number): Evac[] {
  const rows = evacByHour(m);
  const h = Math.floor(pass / PER_HOUR) + WARM_H;
  return [...rows[Math.max(0, Math.min(rows.length - 1, h))]] as Evac[];
}

export function evacTotals(m: Model, pass: number): { order: number; warning: number; structures: number } {
  const s = evacAt(m, pass);
  let order = 0;
  let warning = 0;
  let structures = 0;
  ZONES.forEach((z, i) => {
    if (s[i] === 2) order += z.people;
    if (s[i] === 1) warning += z.people;
    if (s[i]) structures += z.structures;
  });
  return { order, warning, structures };
}

/* Facilities --------------------------------------------------------------------------------------- */

export const FACILITIES = [
  { id: "icp", name: "Incident command post", short: "ICP", at: [39.524, -122.194] as LatLon, note: "Willows" },
  { id: "staging", name: "Staging area", short: "Staging", at: [39.155, -122.149] as LatLon, note: "Williams" },
  { id: "helibase", name: "Helibase", short: "Helibase", at: [39.47, -122.33] as LatLon, note: "Glenn County" },
];

/** Where helicopters fill their buckets: open water on each reservoir, checked against its TIGER outline. */
export const DIP_SITES: { name: string; at: LatLon }[] = [
  { name: "East Park Reservoir", at: [39.359, -122.507] },
  { name: "Stony Gorge Reservoir", at: [39.583, -122.528] },
  { name: "Indian Valley Reservoir", at: [39.092, -122.536] },
];

/** Air tankers come in from their base to the south-east. */
const TANKER_BEARING = 128;

/* Aircraft ----------------------------------------------------------------------------------------- */

export interface Aircraft {
  id: string;
  kind: "helicopter" | "tanker";
  at: LatLon;
  heading: number;
  /** What it is doing, for the tooltip. */
  doing: string;
}

const lerp = (a: LatLon, b: LatLon, t: number): LatLon => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Aircraft on the fire at a moment. `t` is hours since the scrubber's start, fractional. */
export function aircraftAt(m: Model, t: number): Aircraft[] {
  if (!airOps(t)) return [];
  const pass = Math.round(t * PER_HOUR);
  const per = perimeterAt(m, pass);
  const divs = divisionsAt(m, pass);
  const r = resourcesAt(pass);
  const helis = r.find((x) => x.kind === "helicopters")!.assigned;
  const tankers = r.find((x) => x.kind === "tankers")!.assigned;
  const open = divs.filter((d) => d.done < 0.95);
  const out: Aircraft[] = [];
  const minutes = t * 60;
  for (let i = 0; i < helis; i++) {
    const d = open.length ? open[i % open.length] : divs[i % divs.length];
    const drop = arc(per, (d.from + d.to) / 2 + (i % 3) * 0.6, (d.from + d.to) / 2 + 0.7)[0];
    const dip = DIP_SITES.reduce((best, s) => (distKm(s.at, drop) < distKm(best.at, drop) ? s : best), DIP_SITES[0]).at;
    const phase = (((minutes / 18 + i * 0.37) % 1) + 1) % 1;
    let at: LatLon;
    let heading: number;
    let doing: string;
    if (phase < 0.4) {
      at = lerp(dip, drop, phase / 0.4);
      heading = bearing(dip, drop);
      doing = `Bucket drops, Division ${d.id}`;
    } else if (phase < 0.48) {
      at = drop;
      heading = bearing(dip, drop);
      doing = `Dropping water on Division ${d.id}`;
    } else if (phase < 0.88) {
      at = lerp(drop, dip, (phase - 0.48) / 0.4);
      heading = bearing(drop, dip);
      doing = "Returning to the dip site";
    } else {
      at = dip;
      heading = bearing(drop, dip);
      doing = "Filling the bucket";
    }
    out.push({ id: `h${i}`, kind: "helicopter", at, heading, doing });
  }
  const target = move(per.head, per.heading, 1.2);
  const entry = move(target, TANKER_BEARING, 55);
  for (let i = 0; i < tankers; i++) {
    const phase = (((minutes / 85 + i * 0.29) % 1) + 1) % 1;
    if (phase > 0.42) continue;
    const runIn = move(target, per.heading + 90, 2.5);
    const runOut = move(target, per.heading - 90, 2.5);
    let at: LatLon;
    let heading: number;
    let doing: string;
    if (phase < 0.18) {
      at = lerp(entry, runIn, phase / 0.18);
      heading = bearing(entry, runIn);
      doing = "Inbound with retardant";
    } else if (phase < 0.24) {
      at = lerp(runIn, runOut, (phase - 0.18) / 0.06);
      heading = bearing(runIn, runOut);
      doing = "Retardant drop ahead of the head";
    } else {
      at = lerp(runOut, entry, (phase - 0.24) / 0.18);
      heading = bearing(runOut, entry);
      doing = "Returning to reload";
    }
    out.push({ id: `t${i}`, kind: "tanker", at, heading, doing });
  }
  return out;
}

/** Retardant lines laid in the last 12 hours: one per tanker drop, across the head ahead of the fire. */
export function retardantAt(m: Model, pass: number): { line: LatLon[]; age: number }[] {
  const t = pass / PER_HOUR;
  const out: { line: LatLon[]; age: number }[] = [];
  for (let h = Math.floor(t - 12); h <= t; h += 0.5) {
    if (h < -WARM_H || !airOps(h)) continue;
    const r = resourcesAt(Math.round(h * PER_HOUR));
    const tankers = r.find((x) => x.kind === "tankers")!.assigned;
    if (!tankers) continue;
    // One line every half hour of air operations, laid at the head as it stood then.
    const per = perimeterAt(m, Math.round(h * PER_HOUR));
    const mid = move(per.head, per.heading, 1.1 + 0.25 * Math.sin(h * 3.1));
    const across = per.heading + 90 + 12 * Math.sin(h * 1.7);
    out.push({ line: [move(mid, across, 0.9 + 0.1 * tankers), move(mid, across + 180, 0.9 + 0.1 * tankers)], age: t - h });
  }
  return out.slice(-14);
}

/* Incident log ------------------------------------------------------------------------------------- */

export interface LogEntry {
  pass: number;
  level: 0 | 1 | 2;
  title: string;
  detail: string;
  zone?: string;
}

const logCache = new WeakMap<Model, LogEntry[]>();

export function incidentLog(m: Model): LogEntry[] {
  const hit = logCache.get(m);
  if (hit) return hit;
  const out: LogEntry[] = [];
  const rows = evacByHour(m);
  for (let i = 1; i < rows.length; i++) {
    const h = i - WARM_H;
    ZONES.forEach((z, k) => {
      if (rows[i][k] === rows[i - 1][k]) return;
      const s = rows[i][k] as Evac;
      out.push({
        pass: h * PER_HOUR,
        level: s === 2 ? 2 : 1,
        title: s === 2 ? `Evacuation order for ${z.name}` : `Evacuation warning for ${z.name}`,
        detail: `${z.people.toLocaleString("en-US")} residents. ${z.structures} structures in the zone`,
        zone: z.id,
      });
    });
  }
  for (const o of ORDERS) {
    if (o.t < -WARM_H) continue;
    const units = Object.values(o.add).reduce((a, b) => a + b, 0);
    out.push({ pass: Math.round(o.t * PER_HOUR), level: 1, title: `Incident commander orders ${units} more units`, detail: `${o.add.engines} engines and ${o.add.crews} hand crews lead the order` });
  }
  // Air operations start and stop each day.
  for (let h = -WARM_H; h <= PASSES / PER_HOUR; h += 0.25) {
    if (airOps(h) !== airOps(h - 0.25)) {
      out.push({ pass: Math.round(h * PER_HOUR), level: 0, title: airOps(h) ? "Air operations begin" : "Air operations end for the night", detail: airOps(h) ? "Helicopters and air tankers cleared to fly" : "Ground crews hold the line until first light" });
    }
  }
  // Containment milestones and losses.
  let last = containmentAt(m, -WARM).pct;
  for (let p = -WARM + PER_HOUR; p <= PASSES; p += PER_HOUR) {
    const c = containmentAt(m, p).pct;
    if (Math.floor(c / 5) !== Math.floor(last / 5)) {
      out.push({ pass: p, level: c < last ? 2 : 0, title: c < last ? `Containment falls to ${c}%` : `Containment reaches ${c}%`, detail: c < last ? "The fire is growing faster than crews can build line" : `${Math.round(containmentAt(m, p).line)} km of completed line` });
    }
    last = c;
  }
  out.sort((a, b) => a.pass - b.pass);
  logCache.set(m, out);
  return out;
}
