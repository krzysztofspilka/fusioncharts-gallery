import { rng } from "@/lib/data";

export type Product = "oil" | "gas" | "water" | "boe";
export type CauseId = "trip" | "compression" | "weather" | "backlog" | "sand" | "planned";
export type OpexId = "crew" | "maintenance" | "logistics" | "aviation" | "wells" | "chemicals" | "inspection";
export type PeriodId = "7d" | "30d" | "90d" | "mtd" | "ytd" | "12m" | "custom";

export interface Volumes {
  oil: number;
  gas: number;
  water: number;
  boe: number;
}

export interface DayRecord extends Volumes {
  t: number;
  target: Volumes;
  potential: number;
  uptime: number;
  defer: Record<CauseId, number>;
  flare: number;
  opex: Record<OpexId, number>;
  budget: Record<OpexId, number>;
  wells: Volumes[];
  events: string[];
  partial: number;
}

export interface WellSpec {
  id: string;
  pot: number;
  wc: number;
  gor: number;
  choke: number;
  sithp: number;
  fthp: number;
  ftht: number;
}

export const PRODUCTS: { id: Product; label: string; unit: string; digits: number }[] = [
  { id: "oil", label: "Oil", unit: "bbl/d", digits: 0 },
  { id: "gas", label: "Gas", unit: "MMscf/d", digits: 1 },
  { id: "water", label: "Water", unit: "bbl/d", digits: 0 },
  { id: "boe", label: "BOE", unit: "boe/d", digits: 0 },
];

export const CAUSES: { id: CauseId; label: string }[] = [
  { id: "trip", label: "Well trips" },
  { id: "compression", label: "Compression" },
  { id: "weather", label: "Weather" },
  { id: "backlog", label: "Intervention backlog" },
  { id: "sand", label: "Sand management" },
  { id: "planned", label: "Planned work" },
];

export const OPEX: { id: OpexId; label: string; budget: number }[] = [
  { id: "crew", label: "Crew and catering", budget: 262 },
  { id: "maintenance", label: "Maintenance", budget: 168 },
  { id: "logistics", label: "Vessels and logistics", budget: 118 },
  { id: "wells", label: "Well services", budget: 82 },
  { id: "aviation", label: "Helicopters", budget: 56 },
  { id: "inspection", label: "Inspection", budget: 50 },
  { id: "chemicals", label: "Chemicals", budget: 44 },
];

export const WELLS: WellSpec[] = [
  { id: "K-01", pot: 6500, wc: 0.28, gor: 1180, choke: 58, sithp: 168, fthp: 64, ftht: 78 },
  { id: "K-02", pot: 5400, wc: 0.41, gor: 1650, choke: 52, sithp: 155, fthp: 58, ftht: 74 },
  { id: "K-03", pot: 8400, wc: 0.19, gor: 1120, choke: 66, sithp: 182, fthp: 71, ftht: 84 },
  { id: "K-04", pot: 4600, wc: 0.55, gor: 1060, choke: 49, sithp: 149, fthp: 52, ftht: 70 },
  { id: "K-05", pot: 6900, wc: 0.24, gor: 1890, choke: 61, sithp: 171, fthp: 67, ftht: 80 },
  { id: "K-06", pot: 4300, wc: 0.33, gor: 1240, choke: 54, sithp: 160, fthp: 60, ftht: 76 },
  { id: "K-07", pot: 7200, wc: 0.37, gor: 1310, choke: 57, sithp: 165, fthp: 62, ftht: 77 },
  { id: "K-08", pot: 2400, wc: 0.62, gor: 980, choke: 45, sithp: 138, fthp: 48, ftht: 66 },
];

export const TRIP_WELL = 2;
export const SAND_WELL = 5;
export const SAND_CHOKE = 38;
export const BACKLOG_WELL = 7;
export const BACKLOG_DAYS = 26;
export const HIGH_GOR = [1, 4];
export const GAS_BOE = 172.4;
export const HISTORY_DAYS = 400;
export const UNITS = 9;
export const UPTIME_TARGET = 97;
export const EFFICIENCY_TARGET = 90;
export const FLARE_ALLOWANCE = 2;

const SEED = 20261;

export const toBoe = (oil: number, gas: number) => oil + gas * GAS_BOE;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function wellAt(spec: WellSpec, daysAgo: number) {
  return {
    pot: spec.pot * (1 + 0.00022 * daysAgo),
    wc: clamp(spec.wc - 0.00012 * daysAgo, 0.03, 0.95),
    gor: spec.gor * (1 - 0.00008 * daysAgo),
  };
}

const PLAN_FACTOR = 0.955;

export function targetAt(daysAgo: number): Volumes {
  let oil = 0;
  let gas = 0;
  let water = 0;
  WELLS.forEach((spec, i) => {
    const w = wellAt(spec, daysAgo);
    const rate = (i === SAND_WELL ? (w.pot * SAND_CHOKE) / spec.choke : w.pot) * PLAN_FACTOR;
    oil += rate;
    gas += (rate * w.gor) / 1e6;
    water += (rate * w.wc) / (1 - w.wc);
  });
  return { oil, gas, water, boe: toBoe(oil, gas) };
}

export function zero<K extends string>(ids: { id: K }[]): Record<K, number> {
  return Object.fromEntries(ids.map((x) => [x.id, 0])) as Record<K, number>;
}

export const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const addDays = (t: number, n: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};

const TURNAROUND = new Set([118, 119, 120, 121]);

export function buildHistory(today: number): DayRecord[] {
  const days: DayRecord[] = [];
  for (let k = HISTORY_DAYS; k >= 1; k -= 1) {
    const r = rng(SEED + k * 7919);
    const t = addDays(today, -k);
    const month = new Date(t).getMonth();
    const stormy = month >= 9 || month <= 2;
    const defer = zero(CAUSES);
    const events: string[] = [];
    const specs = WELLS.map((w) => {
      const base = wellAt(w, k);
      return { ...base, pot: base.pot * (1 + (r() - 0.5) * 0.03) };
    });
    const rate = specs.map((s) => s.pot);
    const cut = (w: number, factor: number, cause: CauseId) => {
      const lost = rate[w] * (1 - factor);
      defer[cause] += lost * (1 + (specs[w].gor / 1e6) * GAS_BOE);
      rate[w] -= lost;
    };
    let down = 0;
    let flare = 0.7 + r() * 0.35;
    const opex = Object.fromEntries(OPEX.map((o) => [o.id, o.budget * (0.93 + r() * 0.12)])) as Record<OpexId, number>;
    const budget = Object.fromEntries(OPEX.map((o) => [o.id, o.budget])) as Record<OpexId, number>;

    if (k <= BACKLOG_DAYS) cut(BACKLOG_WELL, 0, "backlog");
    cut(SAND_WELL, SAND_CHOKE / WELLS[SAND_WELL].choke, "sand");

    if (TURNAROUND.has(k)) {
      WELLS.forEach((_, w) => cut(w, 0.45, "planned"));
      down += UNITS * 24 * 0.4;
      flare += 3.8;
      opex.maintenance += 380;
      opex.inspection += 150;
      opex.logistics += 60;
      budget.maintenance += 380;
      budget.inspection += 150;
      budget.logistics += 60;
      if (k === 121) events.push("Planned turnaround");
    } else if (k === 233) {
      WELLS.forEach((_, w) => cut(w, 0.72, "planned"));
      down += 18;
      budget.maintenance += 120;
      opex.maintenance += 120;
      events.push("Riser inspection");
    }

    if (r() < 0.16) {
      const w = Math.floor(r() * 7);
      const hours = 0.5 + r() * 5.5;
      cut(w, 1 - hours / 24, "trip");
      down += hours;
      opex.wells += 18;
    }

    if (r() < 0.045) {
      const hours = 1 + r() * 9;
      HIGH_GOR.forEach((w) => cut(w, 1 - (0.62 * hours) / 24, "compression"));
      down += hours;
      flare += (14 * hours) / 24;
      opex.maintenance += 35 + 5 * hours;
      if (hours > 5) events.push("Compressor outage");
    }

    if (r() < (stormy ? 0.11 : 0.025)) {
      const hours = 3 + r() * 15;
      WELLS.forEach((_, w) => cut(w, 1 - (0.25 * hours) / 24, "weather"));
      opex.logistics += 30 + 2.5 * hours;
      if (hours > 12) events.push("Storm");
    }

    const wells = specs.map((s, w) => {
      const oil = rate[w];
      const gas = (oil * s.gor) / 1e6;
      const water = (oil * s.wc) / (1 - s.wc);
      return { oil, gas, water, boe: toBoe(oil, gas) };
    });
    const sum = wells.reduce((a, w) => ({ oil: a.oil + w.oil, gas: a.gas + w.gas, water: a.water + w.water, boe: a.boe + w.boe }), { oil: 0, gas: 0, water: 0, boe: 0 });
    const potential = specs.reduce((a, s) => a + toBoe(s.pot, (s.pot * s.gor) / 1e6), 0);
    days.push({
      t,
      ...sum,
      target: targetAt(k),
      potential,
      uptime: 100 * (1 - down / (UNITS * 24)),
      defer,
      flare,
      opex,
      budget,
      wells,
      events,
      partial: 1,
    });
  }
  return days;
}

export interface Bucket {
  label: string;
  t: number;
  days: number;
  live: boolean;
  values: Volumes;
  target: Volumes;
  defer: Record<CauseId, number>;
}

export type Grain = "day" | "week" | "month";

export function grainOf(span: number): Grain {
  if (span <= 31) return "day";
  if (span <= 120) return "week";
  return "month";
}

const SHORT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });

export const dayLabel = (t: number) => SHORT.format(new Date(t));

function bucketKey(t: number, grain: Grain): number {
  const d = new Date(t);
  if (grain === "day") return t;
  if (grain === "month") return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const shift = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - shift).getTime();
}

export function bucketize(records: DayRecord[], grain: Grain): Bucket[] {
  const map = new Map<number, Bucket>();
  for (const r of records) {
    const key = bucketKey(r.t, grain);
    let b = map.get(key);
    if (!b) {
      b = {
        t: key,
        label: grain === "month" ? MONTH.format(new Date(key)) : dayLabel(key),
        days: 0,
        live: false,
        values: { oil: 0, gas: 0, water: 0, boe: 0 },
        target: { oil: 0, gas: 0, water: 0, boe: 0 },
        defer: zero(CAUSES),
      };
      map.set(key, b);
    }
    const w = r.partial;
    b.days += w;
    b.live = b.live || r.partial < 1;
    for (const p of PRODUCTS) {
      b.values[p.id] += r[p.id] * w;
      b.target[p.id] += r.target[p.id] * w;
    }
    for (const c of CAUSES) b.defer[c.id] += r.defer[c.id];
  }
  return [...map.values()].map((b) => ({
    ...b,
    values: { oil: b.values.oil / b.days, gas: b.values.gas / b.days, water: b.values.water / b.days, boe: b.values.boe / b.days },
    target: { oil: b.target.oil / b.days, gas: b.target.gas / b.days, water: b.target.water / b.days, boe: b.target.boe / b.days },
  }));
}

export interface PeriodSummary {
  days: number;
  volume: Volumes;
  target: Volumes;
  potential: number;
  uptime: number;
  defer: Record<CauseId, number>;
  flare: number;
  opex: Record<OpexId, number>;
  budget: Record<OpexId, number>;
}

export function summarize(records: DayRecord[]): PeriodSummary {
  const s: PeriodSummary = {
    days: 0,
    volume: { oil: 0, gas: 0, water: 0, boe: 0 },
    target: { oil: 0, gas: 0, water: 0, boe: 0 },
    potential: 0,
    uptime: 0,
    defer: zero(CAUSES),
    flare: 0,
    opex: zero(OPEX),
    budget: zero(OPEX),
  };
  for (const r of records) {
    const w = r.partial;
    s.days += w;
    for (const p of PRODUCTS) {
      s.volume[p.id] += r[p.id] * w;
      s.target[p.id] += r.target[p.id] * w;
    }
    s.potential += r.potential * w;
    s.uptime += r.uptime * w;
    s.flare += r.flare * w;
    for (const c of CAUSES) s.defer[c.id] += r.defer[c.id];
    for (const o of OPEX) {
      s.opex[o.id] += r.opex[o.id];
      s.budget[o.id] += r.budget[o.id] * w;
    }
  }
  s.uptime = s.days ? s.uptime / s.days : 0;
  return s;
}

export interface Range {
  from: number;
  to: number;
}

export const PERIODS: { id: Exclude<PeriodId, "custom">; label: string }[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "mtd", label: "Month to date" },
  { id: "ytd", label: "Year to date" },
  { id: "12m", label: "Last 12 months" },
];

export function rangeOf(period: Exclude<PeriodId, "custom">, today: number): Range {
  const d = new Date(today);
  switch (period) {
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
      return { from: addDays(today, -29), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "mtd":
      return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to: today };
    case "ytd":
      return { from: new Date(d.getFullYear(), 0, 1).getTime(), to: today };
    case "12m":
      return { from: addDays(today, -364), to: today };
  }
}

export const spanDays = (r: Range) => Math.round((r.to - r.from) / 86_400_000) + 1;

export const isoDay = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const fromIso = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
};
