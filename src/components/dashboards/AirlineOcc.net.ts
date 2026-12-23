/**
 * The static network of Velora Air, a fictional hub-and-spoke airline: airports,
 * fleets, 900 aircraft, a daily schedule of about 4,000 flights, crew duties and
 * passenger connections. Generated once from a seed, the same every day.
 * Airport codes are real; the airline, its flight numbers and ship numbers are not.
 * Each hub's size follows its real share of departures on 22 June 2025.
 */
import { rng } from "@/lib/data";
import { departureShare } from "@/components/dashboards/AirlineOcc.real";

const CODE = "VE";
export const DAY = 1440;
/** The operating day starts at 04:00 OCC time. */
export const OPS_START = 240;
const TURN_HUB = 50;
const TURN_OUT = 40;
const TURN_WIDE = 95;
/** Minimum connecting time at a hub. */
export const MCT = 35;

export interface Airport {
  code: string;
  city: string;
  lat: number;
  lon: number;
  /** Position on the FusionMaps world map, in its 715 × 405 units. */
  x: number;
  y: number;
  /** Hub index, or -1 for an outstation. */
  hub: number;
  region: "us" | "latam" | "europe";
}

/**
 * Latitude and longitude to the FusionMaps world map. The map is hand drawn, so this is a
 * fit against coastline landmarks: good to a pixel or two across North America and Europe.
 */
function project(lat: number, lon: number): [number, number] {
  const k = Math.min(1.2, Math.max(0, (lat - 20) / 25));
  const dx = 3 + Math.max(0, -lon - 75) * 0.17 * k;
  const hi = Math.max(0, lat - 55);
  return [339 + 2.1817 * lon + dx, 261.4 - 2.499 * lat - 4.5 - 0.035 * hi * hi];
}

type Row = [code: string, city: string, lat: number, lon: number];

const HUB_ROWS: Row[] = [
  ["ATL", "Atlanta", 33.64, -84.43],
  ["ORD", "Chicago", 41.98, -87.9],
  ["DFW", "Dallas", 32.9, -97.04],
  ["DEN", "Denver", 39.86, -104.67],
  ["JFK", "New York", 40.64, -73.78],
  ["LAX", "Los Angeles", 33.94, -118.41],
  ["SEA", "Seattle", 47.45, -122.31],
  ["MIA", "Miami", 25.8, -80.29],
];

/** Share of the schedule each hub carries, from the real day, and whether it is a long-haul gateway. */
const HUB_WEIGHT = HUB_ROWS.map(([code]) => departureShare(code));
const GATEWAY = [true, false, false, false, true, true, true, true];

const US: Row[] = [
  ["BOS", "Boston", 42.36, -71.01],
  ["PHL", "Philadelphia", 39.87, -75.24],
  ["DCA", "Washington", 38.85, -77.04],
  ["BWI", "Baltimore", 39.18, -76.67],
  ["PIT", "Pittsburgh", 40.49, -80.23],
  ["CLE", "Cleveland", 41.41, -81.85],
  ["DTW", "Detroit", 42.21, -83.35],
  ["CMH", "Columbus", 39.99, -82.89],
  ["IND", "Indianapolis", 39.72, -86.29],
  ["CVG", "Cincinnati", 39.05, -84.67],
  ["BNA", "Nashville", 36.12, -86.68],
  ["MEM", "Memphis", 35.04, -89.98],
  ["CLT", "Charlotte", 35.21, -80.94],
  ["RDU", "Raleigh", 35.88, -78.79],
  ["CHS", "Charleston", 32.9, -80.04],
  ["SAV", "Savannah", 32.13, -81.2],
  ["JAX", "Jacksonville", 30.49, -81.69],
  ["MCO", "Orlando", 28.43, -81.31],
  ["TPA", "Tampa", 27.98, -82.53],
  ["RSW", "Fort Myers", 26.54, -81.76],
  ["MSY", "New Orleans", 29.99, -90.26],
  ["HOU", "Houston", 29.65, -95.28],
  ["AUS", "Austin", 30.19, -97.67],
  ["SAT", "San Antonio", 29.53, -98.47],
  ["OKC", "Oklahoma City", 35.39, -97.6],
  ["MCI", "Kansas City", 39.3, -94.71],
  ["STL", "St. Louis", 38.75, -90.37],
  ["MSP", "Minneapolis", 44.88, -93.22],
  ["MKE", "Milwaukee", 42.95, -87.9],
  ["OMA", "Omaha", 41.3, -95.89],
  ["DSM", "Des Moines", 41.53, -93.66],
  ["SLC", "Salt Lake City", 40.79, -111.98],
  ["PHX", "Phoenix", 33.43, -112.01],
  ["TUS", "Tucson", 32.12, -110.94],
  ["ABQ", "Albuquerque", 35.04, -106.61],
  ["LAS", "Las Vegas", 36.08, -115.15],
  ["SAN", "San Diego", 32.73, -117.19],
  ["SFO", "San Francisco", 37.62, -122.38],
  ["SJC", "San Jose", 37.36, -121.93],
  ["SMF", "Sacramento", 38.7, -121.59],
  ["PDX", "Portland", 45.59, -122.6],
  ["BOI", "Boise", 43.56, -116.22],
  ["BZN", "Bozeman", 45.78, -111.15],
  ["GRR", "Grand Rapids", 42.88, -85.52],
  ["BUF", "Buffalo", 42.94, -78.73],
  ["ALB", "Albany", 42.75, -73.8],
  ["ORF", "Norfolk", 36.89, -76.2],
];

const LATAM: Row[] = [
  ["CUN", "Cancún", 21.04, -86.87],
  ["MEX", "Mexico City", 19.44, -99.07],
  ["SJU", "San Juan", 18.44, -66.0],
  ["PUJ", "Punta Cana", 18.57, -68.36],
  ["MBJ", "Montego Bay", 18.5, -77.91],
  ["SJO", "San José", 9.99, -84.2],
  ["PTY", "Panama City", 9.07, -79.38],
  ["BOG", "Bogotá", 4.7, -74.15],
  ["GUA", "Guatemala City", 14.58, -90.53],
  ["NAS", "Nassau", 25.04, -77.47],
];

const EUROPE: Row[] = [
  ["LHR", "London", 51.47, -0.45],
  ["CDG", "Paris", 49.01, 2.55],
  ["AMS", "Amsterdam", 52.31, 4.76],
  ["FRA", "Frankfurt", 50.03, 8.57],
  ["MAD", "Madrid", 40.47, -3.56],
  ["FCO", "Rome", 41.8, 12.25],
  ["DUB", "Dublin", 53.42, -6.27],
  ["LIS", "Lisbon", 38.77, -9.13],
];

function airport(row: Row, hub: number, region: Airport["region"]): Airport {
  const [code, city, lat, lon] = row;
  const [x, y] = project(lat, lon);
  return { code, city, lat, lon, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, hub, region };
}

export const AIRPORTS: Airport[] = [
  ...HUB_ROWS.map((r, i) => airport(r, i, "us")),
  ...US.map((r) => airport(r, -1, "us")),
  ...LATAM.map((r) => airport(r, -1, "latam")),
  ...EUROPE.map((r) => airport(r, -1, "europe")),
];

export const HUBS = AIRPORTS.slice(0, HUB_ROWS.length);
export const HUB_COUNT = HUBS.length;
export const HUB_CODES = HUBS.map((h) => h.code);

export interface Fleet {
  name: string;
  seats: number;
  count: number;
  wide: boolean;
  /** First ship number. */
  first: number;
}

export const FLEETS: Fleet[] = [
  { name: "A220", seats: 109, count: 150, wide: false, first: 3001 },
  { name: "A320", seats: 132, count: 170, wide: false, first: 3201 },
  { name: "A321neo", seats: 160, count: 180, wide: false, first: 3401 },
  { name: "737-900", seats: 150, count: 210, wide: false, first: 3601 },
  { name: "A330", seats: 250, count: 110, wide: true, first: 4001 },
  { name: "A350", seats: 275, count: 80, wide: true, first: 4201 },
];

type TailRole = "line" | "spare" | "check";

interface Tail {
  ship: number;
  fleet: number;
  base: number;
  role: TailRole;
}

function km(a: Airport, b: Airport): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Gate-to-gate minutes, rounded to 5. */
function blockMinutes(a: number, b: number): number {
  return Math.round((25 + km(AIRPORTS[a], AIRPORTS[b]) / 13.2) / 5) * 5;
}

/** A 32-bit integer hash, for deterministic per-flight randomness that does not depend on step size. */
function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return h >>> 0;
}

/** A number in [0, 1) from a hash. */
export const h01 = (a: number, b = 0, c = 0) => hash(a, b, c) / 4294967296;

/* ---------- Schedule generation ---------- */

/**
 * Arrivals the airline may land at a hub in an hour of good weather. Slots are shared out by
 * schedule, so the allowance follows the airline's own schedule with some headroom.
 */
export function baseRate(s: Schedule, h: number, hour: number): number {
  const sched = s.arrHour[h][Math.max(0, Math.min(29, hour))];
  return Math.round(1.1 * Math.max(sched, 0.6 * s.aar[h]));
}

export interface Schedule {
  tails: Tail[];
  /** Leg arrays, one entry per daily flight. Times are minutes from midnight of the operating day's date. */
  org: Uint8Array;
  dst: Uint8Array;
  dep: Int16Array;
  arr: Int16Array;
  block: Int16Array;
  /** Planned tail index. */
  tail: Uint16Array;
  fno: Uint16Array;
  pax: Uint16Array;
  /** The hub a flight belongs to: its origin if that is a hub, otherwise its destination. */
  hub: Int8Array;
  duty: Int32Array;
  /** Planned legs of each tail, in order. */
  chains: Int32Array[];
  /** Legs ordered by scheduled departure. */
  byDep: Int32Array;
  /** Crew duties. */
  duties: Duty[];
  /** Connections, grouped by inbound leg: links of leg i are linkStart[i] to linkStart[i + 1]. */
  linkStart: Int32Array;
  linkIn: Int32Array;
  linkOut: Int32Array;
  linkPax: Uint16Array;
  /** Inbound legs of each hub, ordered by scheduled arrival. */
  inbound: Int32Array[];
  /** Next leg on the same route later the same day, or -1. */
  nextSame: Int32Array;
  /** Legs scheduled to leave in each 10-minute slot of the day, for the operated against scheduled count. */
  depSlots: Uint16Array;
  /** The same per hub, for flights leaving that hub. */
  depSlotsHub: Uint16Array[];
  /** Scheduled arrivals per hub per hour of the day, with hour 24 to 29 for after midnight. */
  arrHour: Uint16Array[];
  /** The busiest scheduled hour at each hub. */
  aar: number[];
  /** Reserve crews each base can call per day. */
  reserves: number[];
}

interface Duty {
  base: number;
  first: number;
  last: number;
  legs: number[];
  /** Report time, minutes from midnight. */
  report: number;
  /** Longest allowed duty, minutes. */
  limit: number;
  id: number;
}

/** Longest allowed duty for a report time, loosely after US flight-time rules. */
export function dutyLimit(report: number, wide: boolean): number {
  if (wide) return 16 * 60;
  const h = Math.floor(((report % DAY) + DAY) % DAY / 60);
  if (h >= 7 && h < 13) return 13 * 60;
  if (h >= 5 && h < 17) return 12 * 60;
  return 11 * 60;
}

function weighted<T>(items: T[], weight: (t: T) => number, r: number): T {
  let total = 0;
  for (const it of items) total += weight(it);
  let x = r * total;
  for (const it of items) {
    x -= weight(it);
    if (x <= 0) return it;
  }
  return items[items.length - 1];
}

function generate(seed: number): Schedule {
  const rand = rng(seed);
  const tails: Tail[] = [];

  // Aircraft per hub and fleet. Wide bodies live at the gateways.
  FLEETS.forEach((f, fi) => {
    const hubs = HUBS.map((_, h) => h).filter((h) => !f.wide || GATEWAY[h]);
    const wsum = hubs.reduce((a, h) => a + HUB_WEIGHT[h], 0);
    let made = 0;
    hubs.forEach((h, k) => {
      const n = k === hubs.length - 1 ? f.count - made : Math.round((f.count * HUB_WEIGHT[h]) / wsum);
      for (let i = 0; i < n; i++) {
        const role: TailRole = !f.wide && i === 0 ? "spare" : i === 1 ? "check" : "line";
        tails.push({ ship: f.first + made + i, fleet: fi, base: h, role });
      }
      made += n;
    });
  });

  const spokesUs = AIRPORTS.map((a, i) => ({ a, i })).filter((x) => x.a.hub < 0 && x.a.region === "us");
  const spokesLat = AIRPORTS.map((a, i) => ({ a, i })).filter((x) => x.a.region === "latam");
  const spokesEu = AIRPORTS.map((a, i) => ({ a, i })).filter((x) => x.a.region === "europe");
  const hubIdx = HUBS.map((_, i) => i);

  type Leg = { o: number; d: number; dep: number; arr: number; tail: number };
  const legs: Leg[] = [];
  const chains: number[][] = tails.map(() => []);
  const dutyOf: number[] = [];
  const duties: Duty[] = [];

  const pickNarrow = (base: number): number => {
    const r = rand();
    if (r < 0.2) {
      const others = hubIdx.filter((h) => h !== base);
      return weighted(others, (h) => HUB_WEIGHT[h], rand());
    }
    if (r < 0.28 && (base === 0 || base === 7 || base === 2 || base === 4)) return weighted(spokesLat, (s) => 1 / (1 + km(HUBS[base], s.a) / 900), rand()).i;
    return weighted(spokesUs, (s) => {
      const d = km(HUBS[base], s.a);
      return d < 250 ? 0 : 1 / (1 + (d / 800) ** 2);
    }, rand()).i;
  };

  tails.forEach((t, ti) => {
    if (t.role !== "line") return;
    const fleet = FLEETS[t.fleet];
    const base = t.base;
    const chain = chains[ti];
    let clock = Math.round((330 + rand() * 120) / 5) * 5;
    const latest = DAY + 75;
    const pairs: [number, number][] = [];
    if (fleet.wide) {
      clock = Math.round((330 + rand() * 240) / 5) * 5;
      const europe = (base === 0 || base === 4 || base === 7) && rand() < 0.62;
      if (europe) {
        // Overnight to Europe: the day starts with the return flight and ends with the next departure east.
        const options = spokesEu.filter((x) => blockMinutes(base, x.i) <= 560);
        const d = weighted(options, () => 1, rand()).i;
        const east = blockMinutes(base, d);
        const west = blockMinutes(d, base) + 5;
        const back = Math.round((330 + rand() * 150) / 5) * 5;
        const out = Math.min(Math.max(back + west + TURN_WIDE + 60, Math.round((1050 + rand() * 120) / 5) * 5), 1650 - east);
        const report1 = back - 60;
        const d1: Duty = { base, first: legs.length, last: legs.length, legs: [legs.length], report: report1, limit: dutyLimit(report1, true), id: 0 };
        duties.push(d1);
        dutyOf.push(duties.length - 1);
        legs.push({ o: d, d: base, dep: back, arr: back + west, tail: ti });
        chain.push(legs.length - 1);
        const d2: Duty = { base, first: legs.length, last: legs.length, legs: [legs.length], report: out - 60, limit: dutyLimit(out - 60, true), id: 0 };
        duties.push(d2);
        dutyOf.push(duties.length - 1);
        legs.push({ o: base, d, dep: out, arr: out + east, tail: ti });
        chain.push(legs.length - 1);
        return;
      } else {
        const far = hubIdx.filter((h) => h !== base && km(HUBS[base], HUBS[h]) > 1800);
        pairs.push([base, weighted(far, (h) => HUB_WEIGHT[h], rand())]);
        if (rand() < 0.8) pairs.push([base, base === 5 || base === 6 ? weighted(spokesLat.slice(0, 2), () => 1, rand()).i : pickNarrow(base)]);
      }
    } else {
      const r = rand();
      const n = r < 0.06 ? 2 : r < 0.4 ? 3 : 4;
      for (let p = 0; p < n; p++) pairs.push([base, pickNarrow(base)]);
    }
    const turnOut = fleet.wide ? TURN_WIDE : TURN_OUT;
    const turnHub = fleet.wide ? TURN_WIDE : TURN_HUB;
    let duty: Duty | null = null;
    const addLeg = (leg: Leg) => {
      if (!duty) return;
      duty.legs.push(legs.length);
      dutyOf.push(duties.length - 1);
      legs.push(leg);
      chain.push(legs.length - 1);
    };
    const newDuty = (at: number) => {
      duty = { base, first: legs.length, last: legs.length, legs: [], report: at - 60, limit: dutyLimit(at - 60, fleet.wide), id: 0 };
      duties.push(duty);
    };
    let pairNo = 0;
    for (const [o, d] of pairs) {
      const b1 = blockMinutes(o, d);
      const b2 = blockMinutes(d, o) + 5;
      const end = clock + b1 + turnOut + b2;
      if (pairNo > 0 && end > latest) break;
      const current = duty as Duty | null;
      if (!current || fleet.wide || end + 15 - current.report > current.limit - 100) newDuty(clock);
      addLeg({ o, d, dep: clock, arr: clock + b1, tail: ti });
      clock += b1 + turnOut;
      const open = duty as Duty | null;
      if (fleet.wide || (open && end + 15 - open.report > open.limit - 60)) newDuty(clock);
      addLeg({ o: d, d: o, dep: clock, arr: clock + b2, tail: ti });
      clock += b2 + turnHub;
      pairNo += 1;
    }
  });

  const n = legs.length;
  const s: Schedule = {
    tails,
    org: new Uint8Array(n),
    dst: new Uint8Array(n),
    dep: new Int16Array(n),
    arr: new Int16Array(n),
    block: new Int16Array(n),
    tail: new Uint16Array(n),
    fno: new Uint16Array(n),
    pax: new Uint16Array(n),
    hub: new Int8Array(n),
    duty: new Int32Array(n),
    chains: chains.map((c) => Int32Array.from(c)),
    byDep: new Int32Array(n),
    duties,
    linkStart: new Int32Array(n + 1),
    linkIn: new Int32Array(0),
    linkOut: new Int32Array(0),
    linkPax: new Uint16Array(0),
    inbound: HUBS.map(() => new Int32Array(0)),
    nextSame: new Int32Array(n).fill(-1),
    depSlots: new Uint16Array(DAY / 10 + 30),
    depSlotsHub: HUBS.map(() => new Uint16Array(DAY / 10 + 30)),
    arrHour: HUBS.map(() => new Uint16Array(30)),
    aar: [],
    reserves: [],
  };

  // Flight numbers: a shuffled run of four-digit numbers so neighbours do not look sequential.
  const numbers = Array.from({ length: n }, (_, i) => 100 + i * 2 + (i % 3));
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  legs.forEach((l, i) => {
    s.org[i] = l.o;
    s.dst[i] = l.d;
    s.dep[i] = l.dep;
    s.arr[i] = l.arr;
    s.block[i] = l.arr - l.dep;
    s.tail[i] = l.tail;
    s.fno[i] = numbers[i];
    const fleet = FLEETS[tails[l.tail].fleet];
    s.pax[i] = Math.round(fleet.seats * (0.7 + rand() * 0.18));
    s.hub[i] = AIRPORTS[l.o].hub >= 0 ? AIRPORTS[l.o].hub : AIRPORTS[l.d].hub;
    s.duty[i] = dutyOf[i];
    const slot = Math.min(s.depSlots.length - 1, Math.floor(l.dep / 10));
    s.depSlots[slot] += 1;
    if (AIRPORTS[l.o].hub >= 0) s.depSlotsHub[AIRPORTS[l.o].hub][slot] += 1;
    const dh = AIRPORTS[l.d].hub;
    if (dh >= 0) s.arrHour[dh][Math.min(29, Math.floor(l.arr / 60))] += 1;
  });

  duties.forEach((d, i) => {
    d.id = 7001 + i;
    d.first = d.legs[0];
    d.last = d.legs[d.legs.length - 1];
  });

  s.byDep = Int32Array.from(legs.map((_, i) => i).sort((a, b) => s.dep[a] - s.dep[b] || a - b));

  s.aar = HUBS.map((_, h) => Math.max(...Array.from(s.arrHour[h])));
  s.reserves = HUBS.map((_, h) => Math.round(6 + HUB_WEIGHT[h] * 50));

  // Inbound legs per hub by arrival, and the next flight on the same route.
  s.inbound = HUBS.map((_, h) =>
    Int32Array.from(
      legs
        .map((_, i) => i)
        .filter((i) => AIRPORTS[s.dst[i]].hub === h)
        .sort((a, b) => s.arr[a] - s.arr[b]),
    ),
  );
  const routes = new Map<number, number[]>();
  for (const i of s.byDep) {
    const key = s.org[i] * 256 + s.dst[i];
    const list = routes.get(key);
    if (list) list.push(i);
    else routes.set(key, [i]);
  }
  for (const list of routes.values()) for (let k = 0; k + 1 < list.length; k++) s.nextSame[list[k]] = list[k + 1];

  // Connections: each flight into a hub feeds six to ten flights leaving 40 to 200 minutes later.
  const outByHub = HUBS.map((_, h) => Array.from(s.byDep).filter((i) => AIRPORTS[s.org[i]].hub === h));
  const lin: number[] = [];
  const lout: number[] = [];
  const lpax: number[] = [];
  for (let i = 0; i < n; i++) {
    s.linkStart[i] = lin.length;
    const h = AIRPORTS[s.dst[i]].hub;
    if (h < 0) continue;
    const outs = outByHub[h];
    const lo = lowerBound(outs, (j) => s.dep[j] >= s.arr[i] + 40);
    const hi = lowerBound(outs, (j) => s.dep[j] > s.arr[i] + 200);
    const pool = outs.slice(lo, hi).filter((j) => s.dst[j] !== s.org[i]);
    const k = Math.min(pool.length, 6 + Math.floor(rand() * 5));
    for (let c = 0; c < k; c++) {
      const pick = Math.floor(rand() * pool.length);
      const j = pool.splice(pick, 1)[0];
      lin.push(i);
      lout.push(j);
      lpax.push(Math.max(1, Math.round(s.pax[i] * (0.025 + rand() * 0.045))));
    }
  }
  s.linkStart[n] = lin.length;
  s.linkIn = Int32Array.from(lin);
  s.linkOut = Int32Array.from(lout);
  s.linkPax = Uint16Array.from(lpax);
  return s;
}

function lowerBound(list: number[], ok: (v: number) => boolean): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ok(list[mid])) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export const NET: Schedule = generate(20261217);
export const LEGS = NET.org.length;
export const TAIL_COUNT = NET.tails.length;

/** Tail indices per hub and fleet, in ship-number order. */
export const TAILS_AT: number[][][] = HUBS.map((_, h) => FLEETS.map((_, f) => NET.tails.map((t, i) => ({ t, i })).filter((x) => x.t.base === h && x.t.fleet === f).map((x) => x.i)));

export const flightName = (leg: number) => `${CODE} ${NET.fno[leg]}`;
