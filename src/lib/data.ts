import { MAP_ENTITIES } from "@/lib/map-entities";

export function rng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

interface Jitter {
  int: (n: number) => number;
  dec: (n: number, digits?: number) => number;
  shift: (range: number) => number;
  random: () => number;
}

function jitter(seed: number): Jitter {
  if (!seed) {
    return { int: (n) => n, dec: (n) => n, shift: () => 0, random: () => 0.5 };
  }
  const rand = rng(seed);
  const factor = () => 0.6 + rand() * 0.8;
  return {
    int: (n) => (n < 0 ? Math.min(-1, Math.round(n * factor())) : Math.max(1, Math.round(n * factor()))),
    dec: (n, digits = 1) => Math.round(n * factor() * 10 ** digits) / 10 ** digits,
    shift: (range) => Math.round((rand() - 0.5) * 2 * range),
    random: rand,
  };
}

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const DAY_MS = 86_400_000;
const isoDay = (start: number, day: number) => new Date(start + day * DAY_MS).toISOString().slice(0, 10);

/** Trading days (weekdays) from Monday 5 January 2026 for about nine months: invented prices and volume, for Stock Chart with Volume. */
const STOCK_DAYS = (() => {
  const rand = rng(113);
  const out: { date: string; open: number; high: number; low: number; close: number; volume: number }[] = [];
  let close = 42.6;
  for (let day = 0; out.length < 180; day += 1) {
    if (day % 7 >= 5) continue;
    const open = Math.round((close + (rand() - 0.5) * 0.8) * 100) / 100;
    close = Math.round((open + (rand() - 0.47) * 2.2 + Math.sin(out.length / 18) * 0.25) * 100) / 100;
    const high = Math.round((Math.max(open, close) + rand() * 1.1) * 100) / 100;
    const low = Math.round((Math.min(open, close) - rand() * 1.1) * 100) / 100;
    const volume = Math.round(1_200_000 + rand() * 900_000 + Math.abs(close - open) * 650_000);
    out.push({ date: isoDay(Date.UTC(2026, 0, 5), day), open, high, low, close, volume });
  }
  return out;
})();

/**
 * One-minute candles for an invented stock from 09:30 on 19 January 2027, the opening hour of a session. A winter date
 * on purpose: during daylight saving time FusionTime 4.3.0 places fed rows an hour away from the first ones.
 */
const INTRADAY = (() => {
  const rand = rng(173);
  let close = 80.4;
  return Array.from({ length: 60 }, (_, i) => {
    const open = close;
    close = Math.round((open + (rand() - 0.48) * 0.9) * 100) / 100;
    const high = Math.round((Math.max(open, close) + rand() * 0.35) * 100) / 100;
    const low = Math.round((Math.min(open, close) - rand() * 0.35) * 100) / 100;
    const time = new Date(Date.UTC(2027, 0, 19, 9, 30 + i)).toISOString().slice(0, 16).replace("T", " ");
    return { time, open, high, low, close };
  });
})();

const GANTT_ORIGIN = Date.UTC(2026, 0, 1);

export function ganttDate(day: number): string {
  const d = new Date(GANTT_ORIGIN + day * DAY_MS);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getUTCFullYear()}`;
}

function build(seed: number) {
  const j = jitter(seed);
  const series = <T extends { data: number[] }>(list: T[]) => list.map((s) => ({ ...s, data: s.data.map(j.int) }));

  return {
    /** The Shuffle seed, for builders that vary data of their own. */
    seed,

    multi: {
      categories: QUARTERS,
      series: series([
        { name: "Americas", data: [620_000, 712_000, 804_000, 905_000] },
        { name: "EMEA", data: [430_000, 498_000, 540_000, 612_000] },
        { name: "APAC", data: [248_000, 286_000, 352_000, 430_000] },
      ]),
      target: [1_250_000, 1_420_000, 1_610_000, 1_830_000].map(j.int),
      margin: [18.4, 20.1, 21.7, 23.2].map((v) => j.dec(v)),
    },

    stock: STOCK_DAYS.map((s) => {
      const k = 1 + j.shift(8) / 100;
      return { ...s, open: Math.round(s.open * k * 100) / 100, high: Math.round(s.high * k * 100) / 100, low: Math.round(s.low * k * 100) / 100, close: Math.round(s.close * k * 100) / 100, volume: j.int(s.volume) };
    }),

    /** Opening hour of one-minute candles; the live demo adds one more every second. */
    intraday: INTRADAY.map((c) => {
      const k = 1 + j.shift(6) / 100;
      return { ...c, open: Math.round(c.open * k * 100) / 100, high: Math.round(c.high * k * 100) / 100, low: Math.round(c.low * k * 100) / 100, close: Math.round(c.close * k * 100) / 100 };
    }),

    /** Flights a week on four long-haul routes. */
    routeFlights: [84, 21, 28, 14].map(j.int),

    /** Monthly active users (thousands) in four cities. */
    cityUsers: [90, 120, 150, 60].map(j.int),

    /** Revenue ($K) by world region and quarter. */
    regionQuarters: [
      { id: "NA", name: "North America", quarters: [412, 438, 455, 497] },
      { id: "EU", name: "Europe", quarters: [356, 341, 372, 404] },
      { id: "AS", name: "Asia", quarters: [298, 326, 351, 389] },
      { id: "SA", name: "South America", quarters: [96, 104, 99, 118] },
      { id: "AF", name: "Africa", quarters: [41, 46, 52, 57] },
      { id: "AU", name: "Australia and Oceania", quarters: [64, 61, 70, 76] },
    ].map((r) => ({ ...r, quarters: r.quarters.map(j.int) })),
  };
}

export type Datasets = ReturnType<typeof build>;

const cache = new Map<number, Datasets>();

export function datasets(seed = 0): Datasets {
  let d = cache.get(seed);
  if (!d) {
    d = build(seed);
    cache.set(seed, d);
  }
  return d;
}

export function mapEntities(alias: string): [string, string][] {
  return MAP_ENTITIES[alias] ?? [];
}
