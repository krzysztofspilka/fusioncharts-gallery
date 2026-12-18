/**
 * The live model behind E-commerce Live Ops. Pure: no React, no timers.
 *
 * Each step advances the clock by one second (live) or 80 seconds (scenario), in sub-steps that
 * never cross a minute, so every completed minute becomes one immutable history row. Rows feed
 * the 1 h, 24 h and Replay views. Running totals for "today" reset at midnight New York time.
 */
import type { Status } from "@/components/dashboards/kit";
import {
  aovOf,
  BACKUP,
  BASE_EFF,
  bfMinutes,
  bfStart,
  BRANDS,
  brandOfCell,
  CHANNELS,
  cellOf,
  createWorld,
  crOf,
  DAY,
  diurnal,
  expected,
  FLOOR,
  hash,
  HERO_SKU_NAME,
  localHour,
  mixOf,
  NB,
  NC,
  NCH,
  NK,
  NOISE_KEYS,
  noiseRow,
  NP,
  NS,
  NW,
  P95_LIMIT,
  planFactors,
  PRIMARY,
  PROVIDERS,
  rush,
  SLA,
  storeOfCell,
  STOREFRONTS,
  TAIL_OOS,
  targets,
  uplift,
  WAREHOUSES,
  wobble,
  type World,
} from "@/components/dashboards/EcommerceOps.model";

export const LIVE_MS = 1000;
export const SCENARIO_MS = 500;
export const SCENARIO_TICKS = 180;
const SCENARIO_SPEED = 80;
export const SCENARIO_START = 17 * 3600 + 45 * 60;
const LIVE_START = 19 * 3600 + 40 * 60;
const INCIDENT_FROM = 19 * 3600 + 15 * 60;
const INCIDENT_TO = 20 * 3600 + 35 * 60;
const SELL_OUT_AT = 20 * 3600 + 20 * 60;
/** The scenario's doorbuster is a Europe-only deal that sells above its share once Black Friday opens. */
const DOORBUSTER = 1.6;
/** Days of cover the doorbuster starts the scenario with. */
const HERO_COVER = 1.25;
const ROW_CAP = 1500;
const FINE_CAP = 120;
const LOG_CAP = 40;
const SITE_CAP = 26_000;
const SESSION_MIN = 7.5;
const UNITS_PER_ORDER = 1.6;

// ---------------------------------------------------------------- state

export interface MinuteRow {
  /** Start of the minute, clock seconds. */
  t: number;
  sales: Float32Array;
  orders: Float32Array;
  sessions: Float32Array;
  /** Same minute last year, sales. */
  ly: Float32Array;
  /** Revenue per tracked SKU. */
  sku: Float32Array;
  /** Average success rate per provider, %. */
  success: Float32Array;
  /** Share of primary card traffic moved to the backup, 0 to 1. */
  routed: number;
  /** Declines per provider in the minute. */
  dec: Float32Array;
  p95: number;
  err: number;
  /** SKUs out of stock per brand. */
  oos: Float32Array;
  /** Orders shipped per cell in the minute. */
  ship: Float32Array;
}

/** A sample every 5 clock seconds live, or one per step in the scenario, for the real-time charts. */
interface Fine {
  t: number;
  p95: number;
  err: number;
  /** Declines a minute per provider. */
  dec: number[];
}

interface LogEntry {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail: string;
  ref?: { kind: "sku" | "provider" | "store"; index: number };
}

interface Acc {
  sales: Float64Array;
  orders: Float64Array;
  sessions: Float64Array;
  ly: Float64Array;
  sku: Float64Array;
  success: Float64Array;
  dec: Float64Array;
  ship: Float64Array;
  routed: number;
  p95: number;
  err: number;
  secs: number;
}

export interface Shop {
  world: World;
  seed: number;
  t: number;
  tick: number;
  day: number;
  rows: MinuteRow[];
  fine: Fine[];
  acc: Acc;
  /** Current rates a minute per cell. */
  now: { sales: Float64Array; orders: Float64Array; sessions: Float64Array; dec: Float64Array };
  gmv: Float64Array;
  orders: Float64Array;
  sessions: Float64Array;
  /** Plan to date per cell: sessions, orders, sales. */
  plan: Float64Array;
  /** Marketing to date, per cell and channel. */
  spend: Float64Array;
  attr: Float64Array;
  /** SKU revenue today by the warehouse that serves it, NK × NW. */
  skuRev: Float64Array;
  skuUnits: Float64Array;
  stock: Float64Array;
  /** Orders per cell by stage: waiting to pick, picked, packed, shipped today. */
  pipe: Float64Array;
  /** Orders per brand in the last 24 h. */
  roll: Float64Array;
  success: Float64Array;
  routed: number;
  route: boolean;
  lowSince: number | null;
  goodSince: number | null;
  site: { cap: number; scaled: number; overSince: number | null; underSince: number | null; p95: number; err: number };
  crossedAt: number | null;
  cond: Record<string, string>;
  log: LogEntry[];
  sc: { k: number } | null;
  incident: boolean;
  doorbuster: number;
  /** How far the doorbuster sells above its share once Black Friday opens in Europe. */
  lift: number;
  hero: number;
  /** Top 30 SKUs by revenue today, refreshed every five minutes. */
  top: number[];
}

// ---------------------------------------------------------------- helpers

const worlds = new Map<number, World>();
function worldOf(seed: number): World {
  let w = worlds.get(seed);
  if (!w) {
    w = createWorld(seed);
    worlds.set(seed, w);
  }
  return w;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Clock time as HH:MM. */
export function hhmm(t: number): string {
  const s = ((t % DAY) + DAY) % DAY;
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}`;
}

export function hhmmss(t: number): string {
  const s = ((t % DAY) + DAY) % DAY;
  return `${hhmm(t)}:${pad(Math.floor(s % 60))}`;
}

const DAY_NAMES = ["Wed 25 Nov", "Thu 26 Nov", "Fri 27 Nov", "Sat 28 Nov", "Sun 29 Nov", "Mon 30 Nov"];
export const dayName = (t: number) => DAY_NAMES[Math.min(DAY_NAMES.length - 1, Math.max(0, Math.floor(t / DAY) + 1))];

/** A FusionTime timestamp in clock time. */
export function stamp(t: number): string {
  const d = Math.floor(t / DAY);
  return `2026-11-${pad(26 + d)} ${hhmm(t)}`;
}

const CELLS_BY_WH: number[][] = WAREHOUSES.map((_, w) => {
  const out: number[] = [];
  for (let c = 0; c < NC; c++) if (STOREFRONTS[storeOfCell(c)].wh === w) out.push(c);
  return out;
});

const emptyAcc = (): Acc => ({
  sales: new Float64Array(NC),
  orders: new Float64Array(NC),
  sessions: new Float64Array(NC),
  ly: new Float64Array(NC),
  sku: new Float64Array(NK),
  success: new Float64Array(NP),
  dec: new Float64Array(NP),
  ship: new Float64Array(NC),
  routed: 0,
  p95: 0,
  err: 0,
  secs: 0,
});

function cloneAcc(a: Acc): Acc {
  return { ...a, sales: a.sales.slice(), orders: a.orders.slice(), sessions: a.sessions.slice(), ly: a.ly.slice(), sku: a.sku.slice(), success: a.success.slice(), dec: a.dec.slice(), ship: a.ship.slice() };
}

function clone(s: Shop): Shop {
  return {
    ...s,
    acc: cloneAcc(s.acc),
    now: { sales: s.now.sales.slice(), orders: s.now.orders.slice(), sessions: s.now.sessions.slice(), dec: s.now.dec.slice() },
    gmv: s.gmv.slice(),
    orders: s.orders.slice(),
    sessions: s.sessions.slice(),
    plan: s.plan.slice(),
    spend: s.spend.slice(),
    attr: s.attr.slice(),
    skuRev: s.skuRev.slice(),
    skuUnits: s.skuUnits.slice(),
    stock: s.stock.slice(),
    pipe: s.pipe.slice(),
    roll: s.roll.slice(),
    success: s.success.slice(),
    site: { ...s.site },
    cond: { ...s.cond },
  };
}

function addLog(s: Shop, entry: Omit<LogEntry, "id" | "t">) {
  s.log = [{ ...entry, id: `${s.t}-${s.log.length}-${entry.title}`, t: s.t }, ...s.log].slice(0, LOG_CAP);
}

// ---------------------------------------------------------------- the model

const isEurope = (st: number) => STOREFRONTS[st].region === "europe";
const WH_OF = STOREFRONTS.map((st) => st.wh);

function boost(s: Shop, k: number, st: number, t: number): number {
  if (k !== s.doorbuster) return 1;
  if (!isEurope(st)) return 0;
  return bfMinutes(st, t) >= 0 ? s.lift : 1;
}

function targetSuccess(s: Shop, p: number, t: number): number {
  const noise = 0.32 * (hash(s.seed, 4000 + p, Math.floor(t / 20)) + hash(s.seed, 4100 + p, Math.floor(t / 20)) - 1);
  if (p === PRIMARY && s.incident) return 82 + 3 * noise;
  // The backup runs a little hot while it carries extra traffic.
  if (p === BACKUP) return PROVIDERS[p].success - 1.1 * s.routed + noise;
  return PROVIDERS[p].success + noise;
}

function integrate(s: Shop, h: number) {
  const w = s.world;
  const tm = s.t + h / 2;
  const frac = h / 60;

  // Payments: success drifts toward its target; the router moves card traffic when the primary fails.
  const ease = 1 - Math.exp(-h / 90);
  for (let p = 0; p < NP; p++) s.success[p] += (targetSuccess(s, p, tm) - s.success[p]) * ease;
  const primary = s.success[PRIMARY];
  if (primary < FLOOR) {
    s.lowSince ??= s.t;
    s.goodSince = null;
    if (!s.route && s.t - s.lowSince >= 240) s.route = true;
  } else {
    s.lowSince = null;
    if (s.route && primary > 96) {
      s.goodSince ??= s.t;
      if (s.t - s.goodSince >= 600) s.route = false;
    } else s.goodSince = null;
  }
  s.routed += ((s.route ? 1 : 0) - s.routed) * (1 - Math.exp(-h / 100));

  const eff = new Float64Array(NS);
  const mixes: number[][] = [];
  for (let st = 0; st < NS; st++) {
    const mix = mixOf(st, s.routed);
    mixes.push(mix);
    let e = 0;
    for (let p = 0; p < NP; p++) e += (mix[p] * s.success[p]) / 100;
    eff[st] = e;
  }

  const day = Math.floor(s.t / DAY);
  const [pT, pC, pA] = planFactors(w, day);
  const global = wobble(s.seed, 999, tm, 0.03);
  let sessionsTotal = 0;
  const attempts = new Float64Array(NS);

  // Per storefront: demand before the brand split, launch heat and the payment drag.
  const demand = new Float64Array(NS);
  const heat = new Float64Array(NS);
  const drag = new Float64Array(NS);
  for (let st = 0; st < NS; st++) {
    demand[st] = STOREFRONTS[st].base * diurnal(localHour(st, tm)) * uplift(st, tm);
    heat[st] = rush(st, tm);
    drag[st] = 1 - (0.5 * Math.max(0, BASE_EFF - eff[st])) / BASE_EFF;
  }
  const m = Math.floor(tm / 60);
  const f = tm / 60 - m;
  const n0 = noiseRow(s.seed, m, NC);
  const n1 = noiseRow(s.seed, m + 1, NC);
  const noise = (c: number, k: number, amp: number) => {
    const i = c * NOISE_KEYS + k;
    return 1 + amp * (n0[i] + (n1[i] - n0[i]) * f);
  };

  for (let c = 0; c < NC; c++) {
    const st = c % NS;
    const b = (c / NS) | 0;
    const E = demand[st] * w.share[c];
    const r = heat[st];
    const cr = crOf(c, r);
    const aov = aovOf(c, r);
    const sess = (E / (cr * aov)) * w.perfT[c] * noise(c, 0, 0.07) * global;
    const ord = sess * cr * w.perfC[c] * drag[st] * noise(c, 1, 0.04);
    const sal = ord * aov * w.perfA[c] * noise(c, 2, 0.03);
    s.now.sales[c] = sal;
    s.now.orders[c] = ord;
    s.now.sessions[c] = sess;
    sessionsTotal += sess;
    attempts[st] += ord / eff[st];

    s.acc.sales[c] += sal * frac;
    s.acc.orders[c] += ord * frac;
    s.acc.sessions[c] += sess * frac;
    s.acc.ly[c] += E * 0.76 * noise(c, 3, 0.04) * frac;
    s.gmv[c] += sal * frac;
    s.orders[c] += ord * frac;
    s.sessions[c] += sess * frac;
    const ps = (E / (cr * aov)) * pT;
    s.plan[c * 3] += ps * frac;
    s.plan[c * 3 + 1] += ps * cr * pC * frac;
    s.plan[c * 3 + 2] += ps * cr * pC * aov * pA * frac;
    for (let ch = 0; ch < NCH; ch++) {
      const def = CHANNELS[ch];
      const roas = def.roas * (1 + def.rush * r) * w.roasF[b * NCH + ch];
      const credited = sal * def.attr * frac;
      s.attr[c * NCH + ch] += credited;
      s.spend[c * NCH + ch] += credited / roas;
    }
    s.pipe[c * 4] += ord * frac;
  }

  // Declines per provider.
  for (let p = 0; p < NP; p++) s.now.dec[p] = 0;
  for (let st = 0; st < NS; st++) for (let p = 0; p < NP; p++) s.now.dec[p] += attempts[st] * mixes[st][p] * (1 - s.success[p] / 100);
  for (let p = 0; p < NP; p++) {
    s.acc.dec[p] += s.now.dec[p] * frac;
    s.acc.success[p] += s.success[p] * h;
  }
  s.acc.routed += s.routed * h;

  // Site: autoscale after six minutes over capacity, scale back after half an hour of quiet.
  const site = s.site;
  const load = sessionsTotal / site.cap;
  if (load > 1) {
    site.overSince ??= s.t;
    if (s.t - site.overSince >= 360 && site.scaled < 3) {
      site.cap *= 1.3;
      site.scaled += 1;
      site.overSince = null;
    }
  } else site.overSince = null;
  if (load < 0.55 && site.scaled > 0) {
    site.underSince ??= s.t;
    if (s.t - site.underSince >= 1800) {
      site.cap /= 1.3;
      site.scaled -= 1;
      site.underSince = null;
    }
  } else site.underSince = null;
  const siteEase = 1 - Math.exp(-h / 40);
  const p95Target = (1.45 + 1.5 * load ** 2.2) * wobble(s.seed, 3000, tm, 0.05);
  const errTarget = (0.08 + 1.6 * Math.max(0, load - 0.85) ** 1.5) * wobble(s.seed, 3001, tm, 0.15);
  site.p95 += (p95Target - site.p95) * siteEase;
  site.err += (errTarget - site.err) * siteEase;
  s.acc.p95 += site.p95 * h;
  s.acc.err += site.err * h;

  // SKUs: a share of their brand's sales, while stock lasts. A warehouse that runs dry ships from the fullest one.
  // Brand sales by warehouse, and the doorbuster's own demand: Europe only, lifted once Black Friday opens.
  const bw = new Float64Array(NB * NW);
  const bwLift = new Float64Array(NB * NW);
  for (let c = 0; c < NC; c++) {
    const st = c % NS;
    const i = ((c / NS) | 0) * NW + WH_OF[st];
    const v = s.now.sales[c];
    bw[i] += v;
    if (isEurope(st)) bwLift[i] += bfMinutes(st, tm) >= 0 ? v * s.lift : v;
  }
  const stock = s.stock;
  for (const k of w.skus) {
    let unitsSold = 0;
    const row = k.i * NW;
    const per = (frac * k.share) / k.price;
    const src = k.i === s.doorbuster ? bwLift : bw;
    for (let x = 0; x < NW; x++) {
      const want = src[k.brand * NW + x] * per;
      if (want <= 0) continue;
      let need = want;
      const take = need < stock[row + x] ? need : stock[row + x];
      stock[row + x] -= take;
      need -= take;
      while (need > 1e-9) {
        let best = -1;
        for (let y = 0; y < NW; y++) if (stock[row + y] > 1e-9 && (best < 0 || stock[row + y] > stock[row + best])) best = y;
        if (best < 0) break;
        const more = Math.min(need, stock[row + best]);
        stock[row + best] -= more;
        need -= more;
      }
      const sold = want - need;
      const rev = sold * k.price;
      unitsSold += sold;
      s.skuRev[row + x] += rev;
      s.acc.sku[k.i] += rev;
    }
    s.skuUnits[k.i] += unitsSold;
  }

  // Fulfilment: ship, then pack, then pick, so an order never jumps two stages in one step.
  // Carriers collect in waves: for the first 10 minutes of every half hour.
  const wave = ((s.t % 1800) + 1800) % 1800 < 600;
  WAREHOUSES.forEach((wh, x) => {
    const cells = CELLS_BY_WH[x];
    const move = (from: number, cap: number) => {
      let total = 0;
      for (const c of cells) total += s.pipe[c * 4 + from];
      if (total <= 0 || cap <= 0) return;
      const moved = Math.min(total, cap * frac);
      const k = moved / total;
      for (const c of cells) {
        const m = s.pipe[c * 4 + from] * k;
        s.pipe[c * 4 + from] -= m;
        s.pipe[c * 4 + from + 1] += m;
        if (from === 2) s.acc.ship[c] += m;
      }
    };
    move(2, wave ? wh.cap * 3.6 : 0);
    move(1, wh.cap * 1.04);
    move(0, wh.cap);
  });
}

function addPlanOrders(s: Shop, t: number, sign: number) {
  for (let c = 0; c < NC; c++) {
    const r = rush(storeOfCell(c), t + 30);
    s.roll[brandOfCell(c)] += (sign * expected(s.world, c, t + 30)) / aovOf(c, r);
  }
}

function finalize(s: Shop, quiet: boolean) {
  const a = s.acc;
  const secs = a.secs || 60;
  const row: MinuteRow = {
    t: s.t - 60,
    sales: Float32Array.from(a.sales),
    orders: Float32Array.from(a.orders),
    sessions: Float32Array.from(a.sessions),
    ly: Float32Array.from(a.ly),
    sku: Float32Array.from(a.sku),
    success: Float32Array.from(a.success, (v) => v / secs),
    routed: a.routed / secs,
    dec: Float32Array.from(a.dec),
    p95: a.p95 / secs,
    err: a.err / secs,
    oos: new Float32Array(NB),
    ship: Float32Array.from(a.ship),
  };
  // Orders in the last 24 hours per brand: add this minute and drop the one a day ago,
  // taken from history, or from the plan for minutes before history starts.
  const n = s.rows.length;
  if (n === 0) for (let m = 1; m <= 1440; m++) addPlanOrders(s, row.t - m * 60, 1);
  for (let c = 0; c < NC; c++) s.roll[brandOfCell(c)] += a.orders[c];
  const old = n >= 1440 ? s.rows[n - 1440] : undefined;
  if (old && old.t === row.t - DAY) for (let c = 0; c < NC; c++) s.roll[brandOfCell(c)] -= old.orders[c];
  else addPlanOrders(s, row.t - DAY, -1);
  const soldOut = new Array<number>(NB).fill(0);
  for (const k of s.world.skus) if (stockOf(s, k.i) <= 0) soldOut[k.brand] += 1;
  for (let b = 0; b < NB; b++) row.oos[b] = Math.round(TAIL_OOS[b] + (Math.max(0, s.roll[b]) * UNITS_PER_ORDER) / 900 + soldOut[b]);
  s.rows.push(row);
  if (s.rows.length > ROW_CAP) s.rows.splice(0, s.rows.length - ROW_CAP);
  s.acc = emptyAcc();
  if (!quiet) s.top = topToday(s, 30);
}

function newDay(s: Shop, day: number) {
  s.day = day;
  s.gmv.fill(0);
  s.orders.fill(0);
  s.sessions.fill(0);
  s.plan.fill(0);
  s.spend.fill(0);
  s.attr.fill(0);
  s.skuRev.fill(0);
  s.skuUnits.fill(0);
  for (let c = 0; c < NC; c++) s.pipe[c * 4 + 3] = 0;
  s.crossedAt = null;
}

/** Advances the clock by `dt` whole seconds. Mutates `s`, which must be a private copy. */
function advance(s: Shop, dt: number, quiet = false) {
  let left = dt;
  const from = s.t;
  while (left > 0) {
    const h = Math.min(left, 60 - (((s.t % 60) + 60) % 60));
    integrate(s, h);
    s.t += h;
    s.acc.secs += h;
    left -= h;
    if (s.t % 60 === 0) finalize(s, quiet);
    const day = Math.floor(s.t / DAY);
    if (day !== s.day) newDay(s, day);
    if (!quiet) launches(s, s.t - h, s.t);
  }
  if (Math.floor(s.t / 5) > Math.floor(from / 5)) {
    s.fine.push({ t: s.t, p95: s.site.p95, err: s.site.err, dec: Array.from(s.now.dec) });
    if (s.fine.length > FINE_CAP) s.fine.splice(0, s.fine.length - FINE_CAP);
  }
  checkAlerts(s, quiet);
}

// ---------------------------------------------------------------- alerts

const REGION_WORD: Record<string, string> = { europe: "Central Europe", apac: "", mena: "", na: "", latam: "" };

function launches(s: Shop, from: number, to: number) {
  const opened = STOREFRONTS.map((_, i) => i).filter((i) => {
    const at = bfStart(i);
    return from < at && to >= at;
  });
  if (!opened.length) return;
  const groups = new Map<string, number[]>();
  for (const i of opened) {
    const key = opened.length > 1 && isEurope(i) && STOREFRONTS[i].offset === 6 ? "cet" : STOREFRONTS[i].id;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  for (const [key, list] of groups) {
    if (key === "cet")
      addLog(s, { status: "normal", title: `Midnight in ${REGION_WORD.europe}`, detail: `Black Friday is live in ${list.length} more storefronts` });
    else addLog(s, { status: "normal", title: `Midnight in ${nameWithThe(list[0])}`, detail: "Black Friday is live there", ref: { kind: "store", index: list[0] } });
  }
}

function nameWithThe(st: number): string {
  const n = STOREFRONTS[st].name;
  return n.startsWith("United") || n === "Netherlands" ? `the ${n}` : n;
}

export function stockOf(s: Shop, k: number): number {
  let sum = 0;
  for (let x = 0; x < NW; x++) sum += s.stock[k * NW + x];
  return sum;
}

/** Units sold in the hour before `end`. */
function unitsLastHour(s: Shop, k: number, end = s.t): number {
  const rows = rowsBefore(s, end, 60);
  let rev = 0;
  for (const r of rows) rev += r.sku[k];
  return rev / s.world.skus[k].price;
}

/** Days of cover at the last hour's sell rate. Zero when sold out; capped when nothing sold. */
export function coverOf(s: Shop, k: number, end = s.t): number {
  const stock = stockOf(s, k);
  if (stock <= 0.5) return 0;
  const perDay = unitsLastHour(s, k, end) * 24;
  return perDay > 0 ? Math.min(99, stock / perDay) : 99;
}

/** SKU revenue in the `minutes` before `end`. */
export function skuRevenue(s: Shop, end: number, minutes: number): Float64Array {
  const rev = new Float64Array(NK);
  for (const r of rowsBefore(s, end, minutes)) for (let k = 0; k < NK; k++) rev[k] += r.sku[k];
  return rev;
}

/** Top SKUs by revenue in the last hour, across the group. */
function topToday(s: Shop, n: number): number[] {
  const rev = skuRevenue(s, s.t, 60);
  return Array.from({ length: NK }, (_, k) => k)
    .sort((a, b) => rev[b] - rev[a])
    .slice(0, n);
}

function checkAlerts(s: Shop, quiet: boolean) {
  if (quiet) {
    crossing(s, true);
    return;
  }
  const set = (key: string, level: string, entry: () => Omit<LogEntry, "id" | "t"> | null) => {
    if (s.cond[key] === level) return;
    const was = s.cond[key];
    s.cond[key] = level;
    if (quiet || (was === undefined && (level === "normal" || level === "ok" || level === "off"))) return;
    const e = entry();
    if (e) addLog(s, e);
  };

  PROVIDERS.forEach((p, i) => {
    const v = s.success[i];
    const prev = s.cond[`pay:${i}`] ?? "normal";
    const level = v < FLOOR ? "critical" : v < SLA ? "watch" : prev !== "normal" && v < SLA + 0.4 ? prev : "normal";
    set(`pay:${i}`, level, () =>
      level === "normal"
        ? { status: "normal", title: `${p.name} back above ${SLA}%`, detail: `Success rate ${v.toFixed(1)}%`, ref: { kind: "provider", index: i } }
        : {
            status: level as Status,
            title: `${p.name} success at ${v.toFixed(0)}%`,
            detail: level === "critical" ? `Below the ${FLOOR}% floor` : `Below the ${SLA}% SLA`,
            ref: { kind: "provider", index: i },
          },
    );
  });

  set("route", s.route ? "on" : "off", () =>
    s.route
      ? { status: "watch", title: `Card traffic moved to ${PROVIDERS[BACKUP].name}`, detail: `The router is taking load off ${PROVIDERS[PRIMARY].name}`, ref: { kind: "provider", index: BACKUP } }
      : { status: "normal", title: `Card traffic back on ${PROVIDERS[PRIMARY].name}`, detail: "Routing is back to normal", ref: { kind: "provider", index: PRIMARY } },
  );

  const p95 = s.site.p95;
  const prevSite = s.cond.p95 ?? "normal";
  const siteLevel = p95 > P95_LIMIT ? "watch" : prevSite === "watch" && p95 > P95_LIMIT - 0.15 ? "watch" : "normal";
  set("p95", siteLevel, () =>
    siteLevel === "watch"
      ? { status: "watch", title: `Page load p95 at ${p95.toFixed(1)} s`, detail: `Above the ${P95_LIMIT} s limit` }
      : { status: "normal", title: `Page load back under ${P95_LIMIT} s`, detail: s.site.scaled ? "More web servers are running" : "Traffic eased" },
  );

  for (const k of s.top) {
    const sku = s.world.skus[k];
    const out = stockOf(s, k) <= 0.5;
    const level = out ? "out" : coverOf(s, k) < 1 ? "low" : "ok";
    set(`sku:${k}`, level, () =>
      level === "out"
        ? { status: "critical", title: `${sku.name} sold out`, detail: `A top 30 SKU for ${BRANDS[sku.brand].name}`, ref: { kind: "sku", index: k } }
        : level === "low"
          ? { status: "watch", title: `${sku.name} under 1 day of cover`, detail: `${Math.round(stockOf(s, k)).toLocaleString("en-US")} units left`, ref: { kind: "sku", index: k } }
          : null,
    );
  }

  crossing(s, false);
}

function crossing(s: Shop, quiet: boolean) {
  if (s.crossedAt === null) {
    const goal = targets(s.world, s.day).reduce((a, v) => a + v, 0);
    let sum = 0;
    for (let c = 0; c < NC; c++) sum += s.gmv[c];
    if (sum >= goal) {
      s.crossedAt = s.t;
      if (!quiet) addLog(s, { status: "normal", title: "Daily target crossed", detail: `GMV passed $${(goal / 1e6).toFixed(1)}M at ${hhmm(s.t)}` });
    }
  }
}

// ---------------------------------------------------------------- create, step, scenario

function blank(world: World, seed: number, t: number): Shop {
  const stock = new Float64Array(NK * NW);
  for (const k of world.skus) for (let x = 0; x < NW; x++) stock[k.i * NW + x] = k.forecast * k.cover * k.whShare[x];
  return {
    world,
    seed,
    t,
    tick: 0,
    day: Math.floor(t / DAY),
    rows: [],
    fine: [],
    acc: emptyAcc(),
    now: { sales: new Float64Array(NC), orders: new Float64Array(NC), sessions: new Float64Array(NC), dec: new Float64Array(NP) },
    gmv: new Float64Array(NC),
    orders: new Float64Array(NC),
    sessions: new Float64Array(NC),
    plan: new Float64Array(NC * 3),
    spend: new Float64Array(NC * NCH),
    attr: new Float64Array(NC * NCH),
    skuRev: new Float64Array(NK * NW),
    skuUnits: new Float64Array(NK),
    stock,
    pipe: new Float64Array(NC * 4),
    roll: new Float64Array(NB),
    success: Float64Array.from(PROVIDERS, (p) => p.success),
    routed: 0,
    route: false,
    lowSince: null,
    goodSince: null,
    site: { cap: SITE_CAP, scaled: 0, overSince: null, underSince: null, p95: 1.8, err: 0.1 },
    crossedAt: null,
    cond: {},
    log: [],
    sc: null,
    incident: false,
    doorbuster: -1,
    lift: DOORBUSTER,
    hero: world.skus.findIndex((k) => k.name.startsWith(HERO_SKU_NAME)),
    top: [],
  };
}

/** Expected units of a SKU sold between two clock times, at plan pace and with its doorbuster lift. */
function unitsBetween(s: Shop, k: number, from: number, to: number): number {
  const sku = s.world.skus[k];
  let units = 0;
  for (let t = from + 30; t < to; t += 60) {
    for (let st = 0; st < NS; st++) {
      const c = cellOf(sku.brand, st);
      const perf = s.world.perfT[c] * s.world.perfC[c] * s.world.perfA[c];
      units += (expected(s.world, c, t) * perf * sku.share * boost(s, k, st, t)) / sku.price;
    }
  }
  return units;
}

const made = new Map<string, Shop>();

/**
 * A shop at clock time `t`, with the day before it already run. Memoised: a shop is never
 * mutated once made (steps copy it), so a second call, for example from Strict Mode, reuses it.
 */
export function createShop(seed: number, t = LIVE_START, scenario = false): Shop {
  const key = `${seed}|${t}|${scenario}`;
  const hit = made.get(key);
  if (hit) return hit;
  const s = buildShop(seed, t, scenario);
  made.set(key, s);
  if (made.size > 4) made.delete(made.keys().next().value as string);
  return s;
}

function buildShop(seed: number, t: number, scenario: boolean): Shop {
  const world = worldOf(seed);
  // Start a little over a day back so backlogs settle, and log only the last 12 hours.
  const warm = Math.floor((t - DAY - 3600) / 60) * 60;
  const s = blank(world, seed, warm);
  if (scenario) s.doorbuster = s.hero;
  while (s.t < t) advance(s, 60, s.t < t - 12 * 3600);
  if (scenario) {
    // The doorbuster starts with 1.25 days of cover at its current rate, and its launch lift
    // is set so that stock runs out at 20:20. It sits in the European warehouses only.
    const open = bfStart(STOREFRONTS.findIndex((st) => st.offset === 6));
    s.lift = 1;
    const before = unitsBetween(s, s.hero, s.t, open);
    const after = unitsBetween(s, s.hero, open, SELL_OUT_AT);
    const need = HERO_COVER * 24 * unitsLastHour(s, s.hero);
    s.lift = Math.min(12, Math.max(1, (need - before) / after));
    const eu = WAREHOUSES.map((_, x) => (STOREFRONTS.some((st, i) => st.wh === x && isEurope(i)) ? world.skus[s.hero].whShare[x] : 0));
    const total = eu.reduce((a, v) => a + v, 0);
    for (let x = 0; x < NW; x++) s.stock[s.hero * NW + x] = (need * eu[x]) / total;
    s.top = topToday(s, 30);
  }
  // Fine samples for the last 10 minutes, read from history, so the real-time charts start full.
  s.fine = [];
  for (let i = FINE_CAP - 1; i >= 0; i--) {
    const t = s.t - i * 5;
    const r = s.rows[rowIndexAt(s, t - 60)] ?? s.rows[s.rows.length - 1];
    s.fine.push({ t, p95: r.p95, err: r.err, dec: Array.from(r.dec) });
  }
  return s;
}

export function stepShop(s: Shop): Shop {
  const next = clone(s);
  next.rows = s.rows.slice();
  next.fine = s.fine.slice();
  if (next.sc) next.incident = next.t >= INCIDENT_FROM && next.t < INCIDENT_TO;
  advance(next, next.sc ? SCENARIO_SPEED : 1);
  next.tick = s.tick + 1;
  if (next.sc) {
    const k = next.sc.k + 1;
    if (k >= SCENARIO_TICKS) return settle(next);
    next.sc = { k };
  }
  return next;
}

/** Starts the scripted Black Friday evening: a fresh shop at 17:45 New York time, run at 160 times real time. */
export function startScenario(s: Shop): Shop {
  // The made shop is shared, so start from a copy.
  return { ...clone(createShop(s.seed, SCENARIO_START, true)), sc: { k: 0 } };
}

/** Back to normal running: real time, and the payment incident over. */
export function settle(s: Shop): Shop {
  const next = clone(s);
  next.rows = s.rows.slice();
  next.sc = null;
  next.incident = false;
  next.success = Float64Array.from(PROVIDERS, (p) => p.success);
  next.route = false;
  next.routed = 0;
  next.lowSince = null;
  next.goodSince = null;
  return next;
}

// ---------------------------------------------------------------- selectors

export type Range = "live" | "1h" | "24h" | "replay";

export function cellsFor(brand: number | null, store: number | null): number[] {
  const out: number[] = [];
  for (let c = 0; c < NC; c++) if ((brand === null || brandOfCell(c) === brand) && (store === null || storeOfCell(c) === store)) out.push(c);
  return out;
}

export const sumOf = (arr: ArrayLike<number>, cells: number[]) => {
  let v = 0;
  for (const c of cells) v += arr[c];
  return v;
};

/** Index of the last row that starts at or before `t`. */
function rowIndexAt(s: Shop, t: number): number {
  const rows = s.rows;
  let lo = 0;
  let hi = rows.length - 1;
  if (hi < 0 || rows[0].t > t) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (rows[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Rows in the `minutes` before `end`, oldest first. */
export function rowsBefore(s: Shop, end: number, minutes: number): MinuteRow[] {
  const hi = rowIndexAt(s, end - 60);
  if (hi < 0) return [];
  return s.rows.slice(Math.max(0, hi - minutes + 1), hi + 1);
}

/** Sales today up to `end`, per cell, from history. Used by Replay. */
export function gmvAt(s: Shop, end: number): Float64Array {
  const out = new Float64Array(NC);
  const day0 = Math.floor((end - 1) / DAY) * DAY;
  for (const r of s.rows) {
    if (r.t < day0 || r.t >= end) continue;
    for (let c = 0; c < NC; c++) out[c] += r.sales[c];
  }
  return out;
}

export function successFor(success: ArrayLike<number>, routed: number, cells: number[]): { rate: number; mix: number[] } {
  // Weight storefronts by their share of the selection's orders, here approximated by base demand.
  const stores = new Set(cells.map(storeOfCell));
  const mix = new Array<number>(NP).fill(0);
  let total = 0;
  for (const st of stores) {
    const m = mixOf(st, routed);
    const wgt = STOREFRONTS[st].base;
    total += wgt;
    for (let p = 0; p < NP; p++) mix[p] += m[p] * wgt;
  }
  let rate = 0;
  for (let p = 0; p < NP; p++) {
    mix[p] /= total || 1;
    rate += mix[p] * success[p];
  }
  return { rate, mix };
}

export function liveCount(t: number): number {
  return STOREFRONTS.filter((_, i) => t >= bfStart(i)).length;
}

export { SESSION_MIN,  };
