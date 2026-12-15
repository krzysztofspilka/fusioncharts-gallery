import { rng } from "@/lib/data";

export const TICK_MS = 250;
export const DT = 0.5;
export const WINDOW = 120;
export const LABEL_EVERY = 20;
export const CADENCE = 45;
export const RELEASE_LEAD = 105;
const HORIZON = 230;
const START = 13 * 60 + 20;
const WARMUP_TICKS = 200;
const TREND_PAST = 9;
const TREND_AHEAD = 2;

export const D2S_TARGET = 2;
export const SURGE_TRAILERS = 8;
export const TEMPS = 8;

export type Tone = "ok" | "warn" | "bad";

export interface Area {
  id: string;
  name: string;
  rate: number;
  side: "in" | "out";
}

export const AREAS: Area[] = [
  { id: "recv", name: "Receiving", rate: 180, side: "in" },
  { id: "put", name: "Putaway", rate: 300, side: "in" },
  { id: "A", name: "Zone A", rate: 190, side: "out" },
  { id: "B", name: "Zone B", rate: 95, side: "out" },
  { id: "C", name: "Zone C", rate: 85, side: "out" },
  { id: "D", name: "Zone D", rate: 380, side: "out" },
  { id: "pack", name: "Packing", rate: 140, side: "out" },
  { id: "load", name: "Loading", rate: 460, side: "out" },
];

export const RECV = 0;
export const PUT = 1;
export const PACK = 6;
export const LOAD = 7;
const START_HEADS = [25, 13, 8, 9, 7, 3, 28, 9];
const START_POOL = 4;

export interface Zone {
  id: string;
  name: string;
  kind: string;
  slots: number;
  slotName: string;
  mix: number;
  mode: number;
  area: number;
}

export const ZONES: Zone[] = [
  { id: "A", name: "Zone A", kind: "Fast movers, AMR", slots: 10, slotName: "Aisle", mix: 0.36, mode: 0, area: 2 },
  { id: "B", name: "Zone B", kind: "Shelving, cart", slots: 10, slotName: "Aisle", mix: 0.26, mode: 1, area: 3 },
  { id: "C", name: "Zone C", kind: "Mezzanine, cart", slots: 8, slotName: "Aisle", mix: 0.14, mode: 1, area: 4 },
  { id: "D", name: "Zone D", kind: "AutoStore, ports", slots: 6, slotName: "Port", mix: 0.24, mode: 2, area: 5 },
];

export const SLOTS = 10;
export const MODES = ["AMR picking", "Cart picking", "Port picking"];
const PUT_MIX = [0.34, 0.27, 0.15, 0.24];
export const HEAT_MAX = 200;
const SLOT_SKEW = ZONES.map((z, zi) => {
  const r = rng(91 + zi * 17);
  const raw = Array.from({ length: z.slots }, (_, i) => (1.5 - (i / z.slots) * 0.8) * (0.75 + r() * 0.5));
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  return raw.map((w) => Math.pow(w / mean, 0.35));
});

export const SLOT_WEIGHTS = ZONES.map((z, zi) => {
  const r = rng(91 + zi * 17);
  const raw = Array.from({ length: z.slots }, (_, i) => (1.5 - (i / z.slots) * 0.8) * (0.75 + r() * 0.5));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => w / sum);
});

export interface Carrier {
  id: string;
  name: string;
}

export const CARRIERS: Carrier[] = [
  { id: "KE", name: "Kite Express" },
  { id: "NL", name: "Northline" },
  { id: "VF", name: "Vega Freight" },
  { id: "HL", name: "Harbor LTL" },
];

export const IN_DOORS = 10;
export const OUT_DOORS = 8;
export const AMR_FLEET = 18;
const STORAGE_CAPACITY = 260_000;
const DOOR_RATE = 650;
const DOCK_MIN = 6;
const UNDOCK_MIN = 4;
const CROSS_DOCK = 0.08;
const XD_RATE = 420;
const TRAILER_UNITS = 1150;

export const NODES = [
  "Inbound doors",
  "Receiving",
  "Putaway",
  "Cross-dock",
  ...ZONES.map((z) => z.name),
  ...MODES,
  "Packing",
  ...CARRIERS.map((c) => c.name),
] as const;

export type Flows = Record<string, number>;

export interface Trailer {
  id: number;
  units: number;
  left: number;
  phase: "yard" | "dock" | "unload" | "undock";
  until: number;
  docked: number;
  surge?: boolean;
}

export interface Wave {
  k: number;
  cutoff: number;
  carrier: number;
  units: number;
  open: number[];
  picked: number;
  packed: number;
  loaded: number;
  rolledIn: number;
  released: boolean;
}

export interface Projection {
  k: number;
  eta: number;
  slack: number;
  tone: Tone;
  done: boolean;
  limit: string;
  limitArea: number;
}

export interface Sample {
  label: string;
  show: boolean;
  recv: number;
  pick: number;
  ship: number;
}

export interface HourBucket {
  hour: number;
  recv: number;
  ship: number;
  d2sSum: number;
  d2sN: number;
}

export interface Departure {
  id: number;
  time: string;
  wave: string;
  carrier: string;
  units: number;
  late: number;
}

export interface WhState {
  seed: number;
  tick: number;
  t: number;
  heads: number[];
  pool: number;
  yard: Trailer[];
  doors: (Trailer | null)[];
  nextTrailer: number;
  staging: number;
  crossdock: number;
  stock: number[];
  waves: Wave[];
  onTime: number;
  late: number;
  flows: Flows;
  recvRate: number;
  pickRate: number;
  shipRate: number;
  putRate: number;
  d2s: number;
  cycle: number;
  doorIn: number;
  doorOut: number;
  heat: number[][];
  amrCharging: number;
  amrFault: number;
  samples: Sample[];
  hours: HourBucket[];
  departures: Departure[];
  nextDeparture: number;
  surgeAt: number | null;
  nextArrival: number;
  openPicks: number[];
  load: number[];
  temps: boolean;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function clock(t: number): string {
  const m = ((Math.floor(t) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function hourLabel(hour: number): string {
  return `${String(((hour % 24) + 24) % 24).padStart(2, "0")}:00`;
}

export function waveName(k: number): string {
  return `W${String((k % 32) + 1).padStart(2, "0")}`;
}

export function planOut(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h < 6 || h >= 22) return 2400;
  if (h < 7) return 2900;
  if (h < 8) return 3400;
  if (h < 12) return 3800;
  if (h < 13) return 3300;
  if (h < 18) return 3900;
  return 3400;
}

export const planIn = (hour: number) => planOut(hour) * 1.03;

function noise(seed: number, tick: number, salt: number): () => number {
  return rng((seed * 2654435761 + tick * 40503 + salt * 977) >>> 0);
}

function carrierOf(k: number): number {
  return ((k % CARRIERS.length) + CARRIERS.length) % CARRIERS.length;
}

function makeWave(k: number, t: number, r: () => number): Wave {
  const cutoff = k * CADENCE;
  const units = Math.round(planOut(Math.floor(cutoff / 60)) * (CADENCE / 60) * (0.9 + r() * 0.2));
  return {
    k,
    cutoff,
    carrier: carrierOf(k),
    units,
    open: ZONES.map((z) => units * z.mix),
    picked: 0,
    packed: 0,
    loaded: 0,
    rolledIn: 0,
    released: cutoff - t <= RELEASE_LEAD,
  };
}

function makeTrailer(id: number, r: () => number, units = TRAILER_UNITS * (0.8 + r() * 0.4)): Trailer {
  const u = Math.round(units);
  return { id, units: u, left: u, phase: "yard", until: 0, docked: 0 };
}

export function zoneRate(s: WhState, z: number): number {
  const zone = ZONES[z];
  const heads = s.heads[zone.area];
  const rate = AREAS[zone.area].rate;
  if (zone.id === "D") return Math.min(heads, zone.slots) * rate;
  const density = heads / zone.slots;
  const crowd = 1 / (1 + 0.45 * Math.max(0, density - 1));
  const amr = zone.id === "A" ? clamp(0.55 + 0.03 * amrActive(s), 0.6, 1.05) : 1;
  return heads * rate * crowd * amr;
}

export const amrActive = (s: WhState) => AMR_FLEET - s.amrCharging - s.amrFault;

export function areaRate(s: WhState, a: number): number {
  const zone = ZONES.findIndex((z) => z.area === a);
  if (zone >= 0) return zoneRate(s, zone);
  return s.heads[a] * AREAS[a].rate;
}

function addFlow(f: Flows, from: string, to: string, v: number) {
  if (v <= 0) return;
  const key = `${from}>${to}`;
  f[key] = (f[key] ?? 0) + v;
}

function ensureWaves(s: WhState, r: () => number) {
  const first = Math.floor(s.t / CADENCE) + 1;
  const last = Math.floor((s.t + HORIZON) / CADENCE);
  for (let k = first; k <= last; k++) {
    if (!s.waves.some((w) => w.k === k)) s.waves.push(makeWave(k, s.t, r));
  }
  s.waves.sort((a, b) => a.cutoff - b.cutoff);
  s.waves.forEach((w) => {
    if (!w.released && w.cutoff - s.t <= RELEASE_LEAD) w.released = true;
  });
}

export function project(s: WhState): Projection[] {
  const zr = ZONES.map((_, z) => zoneRate(s, z) / 60);
  const packRate = (s.heads[PACK] * AREAS[PACK].rate) / 60;
  const loadRate = (s.heads[LOAD] * AREAS[LOAD].rate) / 60;
  const cumZ = ZONES.map(() => 0);
  let cumPack = 0;
  let cumLoad = 0;
  return s.waves.map((w) => {
    let tPick = 0;
    let limit = "";
    let limitArea = -1;
    ZONES.forEach((z, i) => {
      cumZ[i] += w.open[i];
      const tz = cumZ[i] > 0.5 ? (zr[i] > 0 ? cumZ[i] / zr[i] : Infinity) : 0;
      if (tz > tPick) {
        tPick = tz;
        limit = z.name;
        limitArea = z.area;
      }
    });
    const openAll = w.open.reduce((a, b) => a + b, 0);
    cumPack += openAll + w.picked;
    cumLoad += openAll + w.picked + w.packed;
    const packOnly = packRate > 0 ? cumPack / packRate : Infinity;
    let tPack = Math.max(tPick + (openAll > 0.5 ? 2 : 0), packOnly);
    if (packOnly > tPick + 2 && cumPack > 0.5) {
      limit = "Packing";
      limitArea = PACK;
    }
    if (cumPack < 0.5) tPack = 0;
    const loadOnly = loadRate > 0 ? cumLoad / loadRate : Infinity;
    const tLoad = Math.max(tPack + (cumPack > 0.5 ? 1 : 0), loadOnly);
    if (loadOnly > tPack + 1 && cumLoad > 0.5) {
      limit = "Loading";
      limitArea = LOAD;
    }
    const done = openAll + w.picked + w.packed < 0.5;
    const eta = done ? s.t : s.t + tLoad + 1;
    const slack = w.cutoff - eta;
    const tone: Tone = done || slack >= 15 ? "ok" : slack < 0 ? "bad" : "warn";
    return { k: w.k, eta, slack, tone, done, limit: limit || "Loading", limitArea: limitArea < 0 ? LOAD : limitArea };
  });
}

export function needs(s: WhState): number[] {
  const out = AREAS.map(() => 0);
  const hour = Math.floor(s.t / 60);
  ZONES.forEach((z, i) => {
    let cum = 0;
    let req = planOut(hour) * z.mix * 0.9;
    s.waves.forEach((w) => {
      cum += w.open[i];
      req = Math.max(req, (cum / Math.max(20, w.cutoff - s.t - 22)) * 60);
    });
    const per = s.heads[z.area] > 0 ? zoneRate(s, i) / s.heads[z.area] : AREAS[z.area].rate;
    out[z.area] = req / Math.max(per, AREAS[z.area].rate * 0.6);
  });
  let cumPack = 0;
  let cumLoad = 0;
  let packReq = planOut(hour) * 0.9;
  let loadReq = planOut(hour) * 0.9;
  s.waves.forEach((w) => {
    const openAll = w.open.reduce((a, b) => a + b, 0);
    cumPack += openAll + w.picked;
    cumLoad += openAll + w.picked + w.packed;
    packReq = Math.max(packReq, (cumPack / Math.max(20, w.cutoff - s.t - 10)) * 60);
    loadReq = Math.max(loadReq, (cumLoad / Math.max(20, w.cutoff - s.t - 3)) * 60);
  });
  out[PACK] = packReq / AREAS[PACK].rate;
  out[LOAD] = loadReq / AREAS[LOAD].rate;
  const dockUnits = s.yard.reduce((a, tr) => a + tr.left, 0) + s.doors.reduce((a, d) => a + (d ? d.left : 0), 0);
  const recvReq = Math.max(planIn(hour), planIn(hour) + Math.max(0, dockUnits - 4500) / 1.5);
  out[RECV] = Math.min(recvReq, IN_DOORS * DOOR_RATE) / AREAS[RECV].rate;
  const putReq = Math.max(planIn(hour) * (1 - CROSS_DOCK), recvReq * (1 - CROSS_DOCK) * 0.85 + Math.max(0, s.staging - 600) / 1.2);
  out[PUT] = putReq / AREAS[PUT].rate;
  return out;
}

function apportion(weights: number[], total: number): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (w / sum) * total);
  const base = raw.map(Math.floor);
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    base[i] += 1;
    left -= 1;
  }
  return base;
}

export function rebalance(prev: WhState): WhState {
  const s = structuredClone(prev);
  const need = needs(s);
  const total = s.heads.reduce((a, b) => a + b, 0) + s.pool;
  const desired = need.map((n) => Math.max(1, Math.ceil(n * 1.02)));
  const outIdx = AREAS.map((a, i) => (a.side === "out" ? i : -1)).filter((i) => i >= 0);
  const heads = AREAS.map(() => 0);
  const reserveIn = 8;
  const outWant = outIdx.reduce((a, i) => a + desired[i], 0);
  const outBudget = Math.min(outWant, total - reserveIn);
  const outAlloc = outWant <= outBudget ? outIdx.map((i) => desired[i]) : apportion(outIdx.map((i) => desired[i]), outBudget);
  outIdx.forEach((i, j) => (heads[i] = outAlloc[j]));
  const rest = total - outAlloc.reduce((a, b) => a + b, 0);
  const putRate = AREAS[PUT].rate;
  const recvYield = AREAS[RECV].rate * (1 - CROSS_DOCK);
  const drain = s.staging / 2;
  const split = Math.floor((putRate * rest - drain) / (putRate + recvYield));
  heads[RECV] = clamp(Math.min(split, desired[RECV]), 2, rest - 2);
  const putWant = Math.ceil((heads[RECV] * recvYield + drain) / putRate) + 1;
  heads[PUT] = clamp(putWant, 2, rest - heads[RECV]);
  const used = heads.reduce((a, b) => a + b, 0);
  s.heads = heads;
  s.pool = total - used;
  return s;
}

export interface OutDoor {
  door: string;
  carrier: number;
  state: "loading" | "crossdock" | "idle";
  wave: string;
  pct: number;
}

export function outboundDoors(s: WhState): OutDoor[] {
  return CARRIERS.flatMap((_, c) => {
    const wave = s.waves.find((w) => w.released && w.carrier === c);
    return [0, 1].map((slot) => {
      const door = `D${11 + c * 2 + slot}`;
      if (wave && (slot === 0 || wave.units > 2600 || c < 2)) {
        return { door, carrier: c, state: "loading" as const, wave: waveName(wave.k), pct: wave.units > 0 ? (wave.loaded / wave.units) * 100 : 0 };
      }
      if (c >= 2 && slot === 1 && s.crossdock > 1) return { door, carrier: c, state: "crossdock" as const, wave: "", pct: 0 };
      return { door, carrier: c, state: "idle" as const, wave: "", pct: 0 };
    });
  });
}

export function callTemps(prev: WhState): WhState {
  if (prev.temps) return prev;
  return { ...prev, pool: prev.pool + TEMPS, temps: true };
}

export function sendTemps(prev: WhState): WhState {
  if (!prev.temps) return prev;
  const heads = prev.heads.slice();
  const fromPool = Math.min(prev.pool, TEMPS);
  const need = needs(prev);
  for (let left = TEMPS - fromPool; left > 0; left--) {
    let pick = -1;
    const floor = heads.some((h) => h > 1) ? 1 : 0;
    heads.forEach((h, i) => {
      if (h > floor && (pick < 0 || h - need[i] > heads[pick] - need[pick])) pick = i;
    });
    if (pick < 0) break;
    heads[pick] -= 1;
  }
  return { ...prev, heads, pool: prev.pool - fromPool, temps: false };
}

export function moveHead(prev: WhState, area: number, delta: 1 | -1): WhState {
  if (delta > 0 && prev.pool <= 0) return prev;
  if (delta < 0 && prev.heads[area] <= 0) return prev;
  const heads = prev.heads.slice();
  heads[area] += delta;
  return { ...prev, heads, pool: prev.pool - delta };
}

export function triggerSurge(prev: WhState): WhState {
  const s = structuredClone(prev);
  const r = noise(s.seed, s.tick, 7);
  for (let i = 0; i < SURGE_TRAILERS; i++) {
    s.yard.push({ ...makeTrailer(s.nextTrailer++, r, TRAILER_UNITS * (1.05 + r() * 0.3)), surge: true });
  }
  s.surgeAt = s.t;
  return s;
}

export function endSurge(prev: WhState): WhState {
  if (prev.surgeAt === null) return prev;
  const doors = prev.doors.map((d) => (d && d.surge && d.phase !== "undock" ? { ...d, left: 0, phase: "undock" as const, until: prev.t + UNDOCK_MIN } : d));
  return { ...prev, yard: prev.yard.filter((tr) => !tr.surge), doors, surgeAt: null };
}

function sampleLabel(s: WhState): Sample {
  return {
    label: clock(s.t),
    show: s.tick % LABEL_EVERY === 0,
    recv: Math.round(s.recvRate),
    pick: Math.round(s.pickRate),
    ship: Math.round(s.shipRate),
  };
}

function bucket(s: WhState): HourBucket {
  const hour = Math.floor(s.t / 60);
  let b = s.hours[s.hours.length - 1];
  if (!b || b.hour !== hour) {
    b = { hour, recv: 0, ship: 0, d2sSum: 0, d2sN: 0 };
    s.hours.push(b);
    while (s.hours.length > TREND_PAST + 1) s.hours.shift();
  }
  return b;
}

export function step(prev: WhState): WhState {
  const s = structuredClone(prev);
  s.tick += 1;
  s.t += DT;
  const r = noise(s.seed, s.tick, 1);
  const hour = Math.floor(s.t / 60);
  const f: Flows = {};

  if (s.t >= s.nextArrival) {
    if (r() > 0.04) s.yard.push(makeTrailer(s.nextTrailer++, r));
    s.nextArrival += (60 / (planIn(hour) / TRAILER_UNITS)) * (0.7 + r() * 0.6);
  }

  s.doors = s.doors.map((d) => {
    if (!d) return null;
    if (d.phase === "dock" && s.t >= d.until) return { ...d, phase: "unload" };
    if (d.phase === "undock" && s.t >= d.until) return null;
    return d;
  });
  for (let i = 0; i < s.doors.length && s.yard.length; i++) {
    if (!s.doors[i]) {
      const tr = s.yard.shift() as Trailer;
      s.doors[i] = { ...tr, phase: "dock", until: s.t + DOCK_MIN, docked: s.t };
    }
  }

  const unloading = s.doors.filter((d): d is Trailer => !!d && d.phase === "unload");
  const recvCap = (s.heads[RECV] * AREAS[RECV].rate * DT) / 60;
  let capLeft = recvCap;
  let received = 0;
  const sorted = unloading.slice().sort((a, b) => a.left - b.left);
  sorted.forEach((d, i) => {
    const share = Math.min((DOOR_RATE * DT) / 60, capLeft / (sorted.length - i));
    const u = Math.min(d.left, share);
    d.left -= u;
    capLeft -= u;
    received += u;
    if (d.left <= 0.5) {
      d.left = 0;
      d.phase = "undock";
      d.until = s.t + UNDOCK_MIN;
    }
  });
  const xd = received * CROSS_DOCK;
  s.crossdock += xd;
  s.staging += received - xd;
  addFlow(f, "Inbound doors", "Receiving", received);
  addFlow(f, "Receiving", "Putaway", received - xd);
  addFlow(f, "Receiving", "Cross-dock", xd);

  const fill = s.stock.reduce((a, b) => a + b, 0) / STORAGE_CAPACITY;
  const spaceEff = fill > 0.92 ? clamp(1 - (fill - 0.92) * 6, 0.5, 1) : 1;
  const put = Math.min(s.staging, ((s.heads[PUT] * AREAS[PUT].rate * DT) / 60) * spaceEff);
  s.staging -= put;
  ZONES.forEach((z, i) => {
    s.stock[i] += put * PUT_MIX[i];
    addFlow(f, "Putaway", z.name, put * PUT_MIX[i]);
  });

  ensureWaves(s, noise(s.seed, s.tick, 3));

  let picked = 0;
  ZONES.forEach((z, i) => {
    let cap = (zoneRate(s, i) * DT) / 60;
    let done = 0;
    for (const w of s.waves) {
      if (!w.released || cap <= 0) continue;
      const take = Math.min(w.open[i], cap);
      w.open[i] -= take;
      w.picked += take;
      cap -= take;
      done += take;
    }
    s.stock[i] = Math.max(0, s.stock[i] - done);
    picked += done;
    addFlow(f, z.name, MODES[z.mode], done);
    addFlow(f, MODES[z.mode], "Packing", done);
  });

  let packCap = (s.heads[PACK] * AREAS[PACK].rate * DT) / 60;
  for (const w of s.waves) {
    const take = Math.min(w.picked, packCap);
    w.picked -= take;
    w.packed += take;
    packCap -= take;
  }

  let loadCap = (s.heads[LOAD] * AREAS[LOAD].rate * DT) / 60;
  let shipped = 0;
  for (const w of s.waves) {
    const take = Math.min(w.packed, loadCap);
    w.packed -= take;
    w.loaded += take;
    loadCap -= take;
    shipped += take;
    addFlow(f, "Packing", CARRIERS[w.carrier].name, take);
  }
  const xdShip = Math.min(s.crossdock, (XD_RATE * DT) / 60);
  s.crossdock -= xdShip;
  shipped += xdShip;
  addFlow(f, "Cross-dock", CARRIERS[2].name, xdShip * 0.55);
  addFlow(f, "Cross-dock", CARRIERS[3].name, xdShip * 0.45);

  const gone = s.waves.filter((w) => w.cutoff <= s.t);
  gone.forEach((w) => {
    const openAll = w.open.reduce((a, b) => a + b, 0);
    const remaining = openAll + w.picked + w.packed;
    const lateNow = remaining > 0.5 ? Math.round(remaining) : 0;
    s.onTime += Math.max(0, w.loaded - Math.min(w.loaded, w.rolledIn));
    s.late += lateNow;
    s.departures.unshift({
      id: s.nextDeparture++,
      time: clock(w.cutoff),
      wave: waveName(w.k),
      carrier: CARRIERS[w.carrier].name,
      units: Math.round(w.loaded),
      late: lateNow,
    });
    if (lateNow > 0) {
      let next = s.waves.find((x) => x.k === w.k + CARRIERS.length);
      if (!next) {
        next = makeWave(w.k + CARRIERS.length, s.t, noise(s.seed, s.tick, 5));
        s.waves.push(next);
      }
      next.open = next.open.map((v, i) => v + w.open[i]);
      next.picked += w.picked;
      next.packed += w.packed;
      next.units += lateNow;
      next.rolledIn += lateNow;
      next.released = true;
    }
  });
  s.departures = s.departures.slice(0, 4);
  s.waves = s.waves.filter((w) => w.cutoff > s.t).sort((a, b) => a.cutoff - b.cutoff);

  const per = 60 / DT;
  const a = 0.1;
  const jitter = () => 1 + (r() - 0.5) * 0.05;
  s.recvRate += a * (received * per * jitter() - s.recvRate);
  s.pickRate += a * (picked * per * jitter() - s.pickRate);
  s.shipRate += a * (shipped * per * jitter() - s.shipRate);
  s.putRate += 0.05 * (put * per - s.putRate);
  const fa = DT / 30;
  const keys = new Set([...Object.keys(s.flows), ...Object.keys(f)]);
  keys.forEach((k) => {
    s.flows[k] = (s.flows[k] ?? 0) + fa * ((f[k] ?? 0) * per - (s.flows[k] ?? 0));
  });

  const dockUnits = s.yard.reduce((acc, tr) => acc + tr.left, 0) + s.doors.reduce((acc, d) => acc + (d ? d.left : 0), 0);
  const recvHour = Math.max(200, Math.min(s.heads[RECV] * AREAS[RECV].rate, IN_DOORS * DOOR_RATE));
  const putHour = Math.max(200, s.heads[PUT] * AREAS[PUT].rate * spaceEff);
  const d2sNow = dockUnits / recvHour + s.staging / putHour + 0.3;
  s.d2s += 0.04 * (d2sNow - s.d2s);
  const wip = s.waves.reduce((acc, w) => acc + (w.released ? w.open.reduce((x, y) => x + y, 0) + w.picked + w.packed : 0), 0);
  const cycleNow = (wip / Math.max(600, s.shipRate)) * 60 + 12;
  s.cycle += 0.04 * (cycleNow - s.cycle);
  const busyIn = s.doors.filter(Boolean).length / IN_DOORS;
  const outBusy = outboundDoors(s).filter((d) => d.state !== "idle").length / OUT_DOORS;
  s.doorIn += 0.08 * (busyIn * 100 - s.doorIn);
  s.doorOut += 0.08 * (outBusy * 100 - s.doorOut);

  const phase = (s.t / 37) % 1;
  s.amrCharging = phase < 0.3 ? 2 : phase < 0.65 ? 3 : 4;
  if (s.amrFault === 0 && r() < 0.004) s.amrFault = 1;
  else if (s.amrFault === 1 && r() < 0.02) s.amrFault = 0;

  if (s.tick % 2 === 0) {
    const need = needs(s);
    s.load = ZONES.map((z) => (s.heads[z.area] > 0 ? need[z.area] / s.heads[z.area] : 3) * 100);
    s.heat = ZONES.map((z, zi) =>
      Array.from({ length: SLOTS }, (_, ai) => {
        if (ai >= z.slots) return -1;
        const target = Math.min(HEAT_MAX, s.load[zi] * SLOT_SKEW[zi][ai] * (0.95 + r() * 0.1));
        const prevVal = s.heat[zi]?.[ai] ?? target;
        return prevVal < 0 ? target : prevVal + 0.3 * (target - prevVal);
      }),
    );
    s.openPicks = ZONES.map((_, zi) => s.waves.reduce((acc, w) => acc + (w.released ? w.open[zi] : 0), 0));
  }

  s.samples.push(sampleLabel(s));
  if (s.samples.length > WINDOW) s.samples.shift();

  const b = bucket(s);
  b.recv += received;
  b.ship += shipped;
  b.d2sSum += s.d2s;
  b.d2sN += 1;

  if (s.surgeAt !== null && s.t - s.surgeAt > 60 && s.yard.length === 0) s.surgeAt = null;
  return s;
}

function initialWaves(t: number, r: () => number): Wave[] {
  const waves: Wave[] = [];
  const first = Math.floor(t / CADENCE) + 1;
  const last = Math.floor((t + HORIZON) / CADENCE);
  for (let k = first; k <= last; k++) {
    const w = makeWave(k, t, r);
    if (w.released) {
      const f = clamp(1 - (w.cutoff - t) / RELEASE_LEAD, 0, 1);
      const pickedF = clamp(f * 1.5, 0, 1);
      const packedF = clamp(f * 1.5 - 0.15, 0, 1);
      const loadedF = clamp(f * 1.5 - 0.3, 0, 1);
      w.open = w.open.map((v) => v * (1 - pickedF));
      w.loaded = w.units * loadedF;
      w.packed = w.units * (packedF - loadedF);
      w.picked = w.units * (pickedF - packedF);
    }
    waves.push(w);
  }
  return waves;
}

export function createState(seed: number): WhState {
  const r = rng(seed);
  const t0 = START - WARMUP_TICKS * DT;
  const startHour = Math.floor(t0 / 60);
  const hours: HourBucket[] = [];
  for (let h = startHour - TREND_PAST; h < startHour; h++) {
    const scale = 0.93 + r() * 0.1;
    hours.push({
      hour: h,
      recv: planIn(h) * (0.9 + r() * 0.16),
      ship: planOut(h) * scale,
      d2sSum: (1.25 + r() * 0.55) * 10,
      d2sN: 10,
    });
  }
  const partial = (t0 - startHour * 60) / 60;
  hours.push({ hour: startHour, recv: planIn(startHour) * partial, ship: planOut(startHour) * partial * 0.97, d2sSum: 15, d2sN: 10 });
  let id = 1;
  const doors: (Trailer | null)[] = Array.from({ length: IN_DOORS }, (_, i) => {
    if (i >= 7) return null;
    const tr = makeTrailer(id++, r);
    tr.left = Math.round(tr.units * (0.15 + r() * 0.8));
    return { ...tr, phase: "unload", docked: t0 - 30 };
  });
  const totalStock = STORAGE_CAPACITY * 0.842;
  let s: WhState = {
    seed,
    tick: 0,
    t: t0,
    heads: START_HEADS.slice(),
    pool: START_POOL,
    yard: [makeTrailer(id++, r)],
    doors,
    nextTrailer: id,
    staging: 700,
    crossdock: 120,
    stock: PUT_MIX.map((m) => totalStock * m),
    waves: initialWaves(t0, r),
    onTime: 23_480,
    late: 41,
    flows: {},
    recvRate: planIn(startHour),
    pickRate: planOut(startHour),
    shipRate: planOut(startHour),
    putRate: planIn(startHour) * (1 - CROSS_DOCK),
    d2s: 1.5,
    cycle: 75,
    doorIn: 68,
    doorOut: 75,
    heat: ZONES.map(() => Array.from({ length: SLOTS }, () => -1)),
    amrCharging: 3,
    amrFault: 0,
    samples: [],
    hours,
    departures: [],
    nextDeparture: 1,
    surgeAt: null,
    nextArrival: t0 + 8,
    openPicks: ZONES.map(() => 0),
    load: ZONES.map(() => 100),
    temps: false,
  };
  const seedFlows = (from: string, to: string, v: number) => (s.flows[`${from}>${to}`] = v);
  const inRate = planIn(startHour);
  const outRate = planOut(startHour);
  seedFlows("Inbound doors", "Receiving", inRate);
  seedFlows("Receiving", "Putaway", inRate * (1 - CROSS_DOCK));
  seedFlows("Receiving", "Cross-dock", inRate * CROSS_DOCK);
  ZONES.forEach((z, i) => {
    seedFlows("Putaway", z.name, inRate * (1 - CROSS_DOCK) * PUT_MIX[i]);
    seedFlows(z.name, MODES[z.mode], outRate * z.mix);
  });
  MODES.forEach((m, mi) => seedFlows(m, "Packing", ZONES.reduce((a, z) => a + (z.mode === mi ? outRate * z.mix : 0), 0)));
  CARRIERS.forEach((c) => seedFlows("Packing", c.name, outRate / CARRIERS.length));
  seedFlows("Cross-dock", CARRIERS[2].name, inRate * CROSS_DOCK * 0.55);
  seedFlows("Cross-dock", CARRIERS[3].name, inRate * CROSS_DOCK * 0.45);
  for (let i = 0; i < WARMUP_TICKS; i++) s = step(s);
  s.departures = [];
  return s;
}

export interface Kpis {
  ship: number;
  plan: number;
  onTimePct: number;
  d2s: number;
  uph: number;
  cycle: number;
  space: number;
  yard: number;
  pickHeads: number;
}

export function kpis(s: WhState): Kpis {
  const pickHeads = ZONES.reduce((a, z) => a + s.heads[z.area], 0);
  const total = s.onTime + s.late;
  return {
    ship: s.shipRate,
    plan: planOut(Math.floor(s.t / 60)),
    onTimePct: total > 0 ? (s.onTime / total) * 100 : 100,
    d2s: s.d2s,
    uph: pickHeads > 0 ? s.pickRate / pickHeads : 0,
    cycle: s.cycle,
    space: (s.stock.reduce((a, b) => a + b, 0) / STORAGE_CAPACITY) * 100,
    yard: s.yard.length,
    pickHeads,
  };
}

export function trendHours(s: WhState): number[] {
  const now = Math.floor(s.t / 60);
  return Array.from({ length: TREND_PAST + 1 + TREND_AHEAD }, (_, i) => now - TREND_PAST + i);
}
