/**
 * The static world of Brightmere Retail Group, a fictional retailer with six brands selling
 * through fourteen country storefronts. Everything here is fixed for a seed: brands, storefronts,
 * warehouses, payment providers, marketing channels, the 200 tracked SKUs and the demand curve.
 *
 * Clock: seconds since Thursday 26 November 2026, 00:00 New York time (the war room clock).
 * Black Friday starts at local midnight in each storefront, so it rolls west across the day.
 */
import { rng } from "@/lib/data";

export const GROUP = "Brightmere Retail Group";
export const CLOCK_CITY = "New York";
export const DAY = 86_400;
/** Euros per US dollar, fixed for the simulation. */
export const FX_EUR = 0.93;
export const SLA = 95;
export const FLOOR = 90;
export const P95_LIMIT = 3;
export const CATALOG = 40_000;

// ---------------------------------------------------------------- brands

export interface Brand {
  id: string;
  name: string;
  category: string;
  prefix: string;
  /** Average order value, USD. */
  aov: number;
  /** Conversion rate, share of sessions. */
  cr: number;
  share: number;
  /** SKUs in the full catalogue. */
  catalog: number;
  products: string[];
  variants: string[];
}

export const BRANDS: Brand[] = [
  {
    id: "lunaria",
    name: "Lunaria",
    category: "Beauty",
    prefix: "LUN",
    aov: 52,
    cr: 0.044,
    share: 0.19,
    catalog: 8200,
    products: ["Glow Serum", "Night Cream", "Lip Tint", "Brow Gel", "Hydra Mist", "Clay Mask", "Sun Fluid", "Eye Palette", "Body Oil", "Hair Mask", "Cleansing Balm", "Velvet Blush"],
    variants: ["Mini", "Classic", "Duo"],
  },
  {
    id: "tundrel",
    name: "Tundrel",
    category: "Outdoor",
    prefix: "TUN",
    aov: 138,
    cr: 0.025,
    share: 0.18,
    catalog: 6900,
    products: ["Storm Shell Jacket", "Ridge Down Vest", "Trail Fleece", "Summit Parka", "Merino Base Layer", "Alpine Beanie", "Trek Pants", "Hiking Boot", "Day Pack 24L", "Thermal Gloves", "Rain Poncho", "Camp Bottle"],
    variants: ["Navy", "Moss", "Black"],
  },
  {
    id: "pip",
    name: "Pip & Pebble",
    category: "Kids",
    prefix: "PIP",
    aov: 58,
    cr: 0.038,
    share: 0.12,
    catalog: 6100,
    products: ["Plush Fox", "Wooden Train Set", "Rainbow Stacker", "Puddle Boots", "Story Projector", "Craft Kit", "Balance Bike", "Sleep Sack", "Block Set 120", "Bath Boats", "Ride-on Car", "Doll House"],
    variants: ["Small", "Large", "Gift set"],
  },
  {
    id: "casa",
    name: "Casa Wren",
    category: "Home",
    prefix: "CAS",
    aov: 96,
    cr: 0.022,
    share: 0.14,
    catalog: 9300,
    products: ["Linen Duvet Set", "Stoneware Mugs", "Wool Throw", "Pendant Lamp", "Cast Iron Pan", "Towel Bundle", "Scented Candle", "Rattan Basket", "Ceramic Vase", "Knife Block", "Glass Carafe", "Cushion Cover"],
    variants: ["Sand", "Sage", "Charcoal"],
  },
  {
    id: "stridely",
    name: "Stridely",
    category: "Sneakers",
    prefix: "STR",
    aov: 118,
    cr: 0.03,
    share: 0.23,
    catalog: 4700,
    products: ["Aero Runner", "Court Classic", "Trail Grip", "Cloud Slip-on", "Retro 88", "Daily Trainer", "Studio Low", "Marathon Pro", "Canvas Hi", "Knit Racer", "Skate Mid", "Recovery Slide"],
    variants: ["White", "Black", "Grey"],
  },
  {
    id: "voltaro",
    name: "Voltaro",
    category: "Tech accessories",
    prefix: "VOL",
    aov: 64,
    cr: 0.033,
    share: 0.14,
    catalog: 4800,
    products: ["Charger 65W", "Power Bank 20K", "Earbuds Pro", "USB-C Hub", "Phone Case", "Wireless Pad", "Smart Plug", "Cable 3-pack", "Laptop Sleeve", "Desk Lamp", "Speaker Go", "Car Mount"],
    variants: ["Black", "White", "Bundle"],
  },
];

export const NB = BRANDS.length;

// ---------------------------------------------------------------- storefronts and warehouses

export interface Warehouse {
  id: string;
  name: string;
  /** Orders a minute it can pick. Packing and shipping run a little faster. */
  cap: number;
}

export const WAREHOUSES: Warehouse[] = [
  { id: "rtm", name: "Rotterdam", cap: 230 },
  { id: "lej", name: "Leipzig", cap: 200 },
  { id: "nth", name: "Northampton", cap: 170 },
  { id: "cmh", name: "Columbus", cap: 540 },
  { id: "dxb", name: "Dubai", cap: 40 },
  { id: "sin", name: "Singapore", cap: 120 },
];

export const NW = WAREHOUSES.length;

export interface Storefront {
  id: string;
  name: string;
  /** Hours ahead of New York. */
  offset: number;
  /** Sales a minute at the daily peak on an ordinary day, USD. */
  base: number;
  lat: number;
  lon: number;
  wh: number;
  /** Order value against the brand average. */
  aovF: number;
  /** Demand on Thursday before Black Friday starts locally, against an ordinary day. */
  pre: number;
  region: "na" | "latam" | "europe" | "mena" | "apac";
  /** Correction to the map position where the fitted projection drifts, in map units. */
  nudge?: [number, number];
}

export const STOREFRONTS: Storefront[] = [
  { id: "US", name: "United States", offset: 0, base: 20000, lat: 39.5, lon: -96, wh: 3, aovF: 1.08, pre: 1.7, region: "na" },
  { id: "CA", name: "Canada", offset: 0, base: 2400, lat: 45, lon: -77, wh: 3, aovF: 1, pre: 1.45, region: "na" },
  { id: "BR", name: "Brazil", offset: 2, base: 1800, lat: -22, lon: -47, wh: 3, aovF: 0.84, pre: 1.1, region: "latam" },
  { id: "GB", name: "United Kingdom", offset: 5, base: 5200, lat: 52.5, lon: -1.5, wh: 2, aovF: 1.02, pre: 1.15, region: "europe" },
  { id: "FR", name: "France", offset: 6, base: 3000, lat: 47, lon: 2.5, wh: 0, aovF: 0.98, pre: 1.05, region: "europe" },
  { id: "DE", name: "Germany", offset: 6, base: 4300, lat: 51, lon: 10.5, wh: 1, aovF: 1.02, pre: 1.05, region: "europe" },
  { id: "NL", name: "Netherlands", offset: 6, base: 1500, lat: 52.3, lon: 5.5, wh: 0, aovF: 1, pre: 1.05, region: "europe" },
  { id: "ES", name: "Spain", offset: 6, base: 1500, lat: 40.2, lon: -3.8, wh: 0, aovF: 0.9, pre: 1, region: "europe" },
  { id: "IT", name: "Italy", offset: 6, base: 1500, lat: 42.5, lon: 12.8, wh: 0, aovF: 0.95, pre: 1, region: "europe" },
  { id: "PL", name: "Poland", offset: 6, base: 900, lat: 52, lon: 19.5, wh: 1, aovF: 0.8, pre: 1, region: "europe" },
  { id: "SE", name: "Sweden", offset: 6, base: 900, lat: 60, lon: 15.5, wh: 1, aovF: 1.05, pre: 1, region: "europe" },
  { id: "AE", name: "United Arab Emirates", offset: 9, base: 900, lat: 24.5, lon: 54.5, wh: 4, aovF: 1.15, pre: 1.05, region: "mena" },
  { id: "JP", name: "Japan", offset: 14, base: 2300, lat: 36, lon: 139, wh: 5, aovF: 1.1, pre: 1, region: "apac", nudge: [-14, -2] },
  { id: "AU", name: "Australia", offset: 16, base: 2300, lat: -33, lon: 147, wh: 5, aovF: 1.05, pre: 1.05, region: "apac" },
];

export const NS = STOREFRONTS.length;
export const NC = NB * NS;
export const cellOf = (b: number, s: number) => b * NS + s;
export const brandOfCell = (c: number) => Math.floor(c / NS);
export const storeOfCell = (c: number) => c % NS;

/** When Black Friday starts in a storefront: local midnight, in clock seconds. */
export const bfStart = (s: number) => (24 - STOREFRONTS[s].offset) * 3600;

/** The FusionMaps world map is 715 by 405 units. A fit against coastline landmarks, good to a few units. */
export function project(lat: number, lon: number): [number, number] {
  const k = Math.min(1.2, Math.max(0, (lat - 20) / 25));
  const dx = 3 + Math.max(0, -lon - 75) * 0.17 * k;
  const hi = Math.max(0, lat - 55);
  return [339 + 2.1817 * lon + dx, 261.4 - 2.499 * lat - 4.5 - 0.035 * hi * hi];
}

// ---------------------------------------------------------------- payments and marketing

export interface Provider {
  id: string;
  name: string;
  /** Normal success rate, %. */
  success: number;
}

export const PROVIDERS: Provider[] = [
  { id: "paxora", name: "Paxora Cards", success: 97.6 },
  { id: "quill", name: "Quill Wallet", success: 98.4 },
  { id: "tessel", name: "Tessel Cards", success: 97.2 },
  { id: "kivo", name: "Kivo Pay Later", success: 96.7 },
  { id: "bright", name: "Brightbank Transfer", success: 98.8 },
];

export const NP = PROVIDERS.length;
export const PRIMARY = 0;
export const BACKUP = 2;
/** Normal blended success, as a share. Payment losses are measured against it. */
export const BASE_EFF = 0.976;

/** Payment mix per storefront, in PROVIDERS order. */
const MIX_RAW: Record<string, number[]> = {
  US: [0.46, 0.24, 0.1, 0.2, 0],
  CA: [0.5, 0.24, 0.1, 0.16, 0],
  BR: [0.56, 0.3, 0.14, 0, 0],
  GB: [0.46, 0.26, 0.1, 0.14, 0.04],
  FR: [0.5, 0.24, 0.1, 0.06, 0.1],
  DE: [0.34, 0.24, 0.1, 0.14, 0.18],
  NL: [0.28, 0.22, 0.1, 0.1, 0.3],
  ES: [0.52, 0.26, 0.1, 0.06, 0.06],
  IT: [0.52, 0.26, 0.1, 0.06, 0.06],
  PL: [0.32, 0.2, 0.1, 0.08, 0.3],
  SE: [0.34, 0.2, 0.1, 0.2, 0.16],
  AE: [0.56, 0.3, 0.14, 0, 0],
  JP: [0.46, 0.34, 0.14, 0, 0.06],
  AU: [0.44, 0.26, 0.1, 0.2, 0],
};

const MIX: number[][] = STOREFRONTS.map((s) => {
  const row = MIX_RAW[s.id];
  const sum = row.reduce((a, v) => a + v, 0);
  return row.map((v) => v / sum);
});

/** Mix after `routed` (0 to 1) of the primary card provider's traffic has moved to the backup. */
export function mixOf(s: number, routed: number): number[] {
  const m = MIX[s].slice();
  const moved = m[PRIMARY] * 0.85 * routed;
  m[PRIMARY] -= moved;
  m[BACKUP] += moved;
  return m;
}

export interface Channel {
  id: string;
  name: string;
  short: string;
  /** Share of revenue it is credited with. */
  attr: number;
  /** Return on ad spend on an ordinary evening. */
  roas: number;
  /** How a launch rush changes its return. */
  rush: number;
}

export const CHANNELS: Channel[] = [
  { id: "search", name: "Paid search", short: "Search", attr: 0.28, roas: 6.2, rush: -0.12 },
  { id: "social", name: "Paid social", short: "Social", attr: 0.17, roas: 3.8, rush: -0.22 },
  { id: "affiliate", name: "Affiliates", short: "Partner", attr: 0.11, roas: 8.4, rush: 0.05 },
  { id: "email", name: "Email", short: "Email", attr: 0.17, roas: 30, rush: 0.7 },
  { id: "display", name: "Display", short: "Display", attr: 0.06, roas: 2.5, rush: -0.15 },
  { id: "creator", name: "Creators", short: "Creator", attr: 0.07, roas: 3.2, rush: 0.15 },
];

export const NCH = CHANNELS.length;

// ---------------------------------------------------------------- demand

/** Share of the daily peak by local hour, for an ordinary day. */
const DIURNAL = [0.5, 0.34, 0.22, 0.15, 0.12, 0.13, 0.2, 0.32, 0.46, 0.58, 0.66, 0.7, 0.74, 0.72, 0.7, 0.7, 0.72, 0.76, 0.82, 0.9, 0.97, 1, 0.92, 0.72, 0.5];

export function localHour(s: number, t: number): number {
  const h = (t / 3600 + STOREFRONTS[s].offset) % 24;
  return h < 0 ? h + 24 : h;
}

export function diurnal(h: number): number {
  const i = Math.floor(h);
  const f = h - i;
  return DIURNAL[i] + (DIURNAL[i + 1] - DIURNAL[i]) * f;
}

const RUSH_PEAK = 5.5;
const RUSH_DECAY = 45;
const BF_LEVEL = 2.3;

/** Minutes since Black Friday started in the storefront; negative before. */
export const bfMinutes = (s: number, t: number) => (t - bfStart(s)) / 60;

/** Demand against an ordinary day: Thursday deals, the wait for midnight, then the launch rush. */
export function uplift(s: number, t: number): number {
  const m = bfMinutes(s, t);
  if (m < -1440) return 1;
  if (m < 0) {
    const wait = m > -60 ? 1 - 0.35 * (1 + m / 60) : 1;
    return STOREFRONTS[s].pre * wait;
  }
  if (m < 1440) return BF_LEVEL + RUSH_PEAK * Math.exp(-m / RUSH_DECAY);
  return 1.8;
}

/** How hot the launch is, 0 to 1. Lifts conversion and pulls order value down with deeper discounts. */
export function rush(s: number, t: number): number {
  const m = bfMinutes(s, t);
  if (m < 0 || m >= 1440) return 0;
  return Math.min(1, 0.25 + Math.exp(-m / RUSH_DECAY));
}

// ---------------------------------------------------------------- noise

/** A stable hash of three integers to [0, 1). */
export function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const tri = (a: number, b: number, c: number) => hash(a, b, c) + hash(a + 7, b, c + 13) - 1;

/** Smooth multiplicative noise around 1: a fresh value each minute, eased in between. */
export function wobble(seed: number, key: number, t: number, amp: number): number {
  const m = Math.floor(t / 60);
  const f = t / 60 - m;
  const a = tri(seed, key, m);
  const b = tri(seed, key, m + 1);
  return 1 + amp * (a + (b - a) * f);
}

/** Noise keys per cell: traffic, conversion, order value and last year. */
export const NOISE_KEYS = 4;
const noiseCache = new Map<string, Float64Array>();

/** The raw noise of one minute for every cell and key, cached because sub-steps share it. */
export function noiseRow(seed: number, m: number, cells: number): Float64Array {
  const key = `${seed}|${m}`;
  let row = noiseCache.get(key);
  if (!row) {
    row = new Float64Array(cells * NOISE_KEYS);
    for (let c = 0; c < cells; c++) for (let k = 0; k < NOISE_KEYS; k++) row[c * NOISE_KEYS + k] = tri(seed, c + k * 500, m);
    noiseCache.set(key, row);
    if (noiseCache.size > 8) noiseCache.delete(noiseCache.keys().next().value as string);
  }
  return row;
}

// ---------------------------------------------------------------- cells

export interface World {
  seed: number;
  /** Brand share of each storefront's sales, per cell. */
  share: Float64Array;
  /** How each cell runs against plan: traffic, conversion and order value. */
  perfT: Float64Array;
  perfC: Float64Array;
  perfA: Float64Array;
  /** Brand return-on-spend multiplier per channel, NB × NCH. */
  roasF: Float64Array;
  /** Plan multipliers: traffic, conversion and order value. Their product is the revenue plan factor for Thursday. */
  planT: number;
  planC: number;
  planA: number;
  skus: Sku[];
}

interface Sku {
  i: number;
  brand: number;
  code: string;
  name: string;
  short: string;
  price: number;
  /** Share of its brand's sales. */
  share: number;
  /** Units a day the plan expects. */
  forecast: number;
  /** Where its stock sits, as a share per warehouse. */
  whShare: number[];
  /** Days of cover it starts with, at the plan's daily rate. */
  cover: number;
  /** Units sold earlier in Black Friday week, before the simulated history starts. */
  prior: number;
}

export const NK = 200;
const TRACKED = 0.42;
const SKU_COUNTS = [34, 34, 33, 33, 33, 33];

/** The SKU the scenario sells out: a Black Friday doorbuster. */
export const HERO_SKU_NAME = "Storm Shell Jacket";

export function expected(w: World, c: number, t: number): number {
  const s = storeOfCell(c);
  return STOREFRONTS[s].base * w.share[c] * diurnal(localHour(s, t)) * uplift(s, t);
}

export const crOf = (c: number, r: number) => BRANDS[brandOfCell(c)].cr * (1 + 0.3 * r);
export const aovOf = (c: number, r: number) => BRANDS[brandOfCell(c)].aov * STOREFRONTS[storeOfCell(c)].aovF * (1 - 0.07 * r);

/** Expected sales of a whole clock day, per cell, at 5-minute steps. */
function daySales(w: World, day: number): Float64Array {
  const out = new Float64Array(NC);
  for (let k = 0; k < 288; k++) {
    const t = day * DAY + k * 300 + 150;
    for (let c = 0; c < NC; c++) out[c] += expected(w, c, t) * 5;
  }
  return out;
}

function salesUntil(w: World, from: number, to: number): number {
  let sum = 0;
  for (let t = from + 150; t < to; t += 300) for (let c = 0; c < NC; c++) sum += expected(w, c, t) * 5;
  return sum;
}

/** The plan crosses Thursday's target at 21:05 on an average evening, so a good night beats it. */
const CROSS_AT = 21 * 3600 + 5 * 60;

const dayCache = new Map<string, Float64Array>();

/** Today's target per cell, USD. */
export function targets(w: World, day: number): Float64Array {
  const key = `${w.seed}|${day}`;
  const hit = dayCache.get(key);
  if (hit) return hit;
  const sales = daySales(w, day);
  const f = day === 0 ? w.planT * w.planC * w.planA : 0.97;
  const out = sales.map((v) => v * f);
  dayCache.set(key, out);
  return out;
}

export function planFactors(w: World, day: number): [number, number, number] {
  return day === 0 ? [w.planT, w.planC, w.planA] : [0.95, 1, 0.97 / 0.95];
}

export function createWorld(seed: number): World {
  const rand = rng(seed * 31 + 7);
  const u = (a: number, b: number) => a + (b - a) * rand();
  const share = new Float64Array(NC);
  for (let s = 0; s < NS; s++) {
    let sum = 0;
    for (let b = 0; b < NB; b++) {
      const v = BRANDS[b].share * u(0.6, 1.4);
      share[cellOf(b, s)] = v;
      sum += v;
    }
    for (let b = 0; b < NB; b++) share[cellOf(b, s)] /= sum;
  }
  const perfT = new Float64Array(NC).map(() => u(0.9, 1.14));
  const perfC = new Float64Array(NC).map(() => u(0.94, 1.08));
  const perfA = new Float64Array(NC).map(() => u(0.95, 1.05));
  const roasF = new Float64Array(NB * NCH).map(() => u(0.8, 1.2));
  const partial: World = { seed, share, perfT, perfC, perfA, roasF, planT: 1, planC: 1, planA: 1, skus: [] };

  // Normalise performance so the group as a whole runs at plan pace, then set the plan.
  const day = daySales(partial, 0);
  let total = 0;
  let weighted = 0;
  for (let c = 0; c < NC; c++) {
    total += day[c];
    weighted += day[c] * perfT[c] * perfC[c] * perfA[c];
  }
  const norm = total / weighted;
  for (let c = 0; c < NC; c++) perfT[c] *= norm;
  const factor = salesUntil(partial, 0, CROSS_AT) / total;
  partial.planT = 0.86;
  partial.planC = 0.95;
  partial.planA = factor / (0.86 * 0.95);

  // Brand sales by warehouse, for where stock sits.
  const brandWh = BRANDS.map(() => new Array<number>(NW).fill(0));
  const brandDay = new Array<number>(NB).fill(0);
  for (let c = 0; c < NC; c++) {
    brandWh[brandOfCell(c)][STOREFRONTS[storeOfCell(c)].wh] += day[c];
    brandDay[brandOfCell(c)] += day[c];
  }

  const skus: Sku[] = [];
  BRANDS.forEach((brand, b) => {
    const n = SKU_COUNTS[b];
    const weights = Array.from({ length: n }, (_, k) => 1 / (k + 1) ** 0.85 / u(0.9, 1.1));
    const sum = weights.reduce((a, v) => a + v, 0);
    const order = Array.from({ length: brand.products.length * brand.variants.length }, (_, k) => k);
    // Shuffle product and variant pairs, but keep the doorbuster first in its brand.
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    const heroAt = brand.products.indexOf(HERO_SKU_NAME);
    if (heroAt >= 0) {
      const id = heroAt * brand.variants.length;
      const at = order.indexOf(id);
      [order[0], order[at]] = [order[at], order[0]];
    }
    const whTotal = brandWh[b].reduce((a, v) => a + v, 0);
    for (let k = 0; k < n; k++) {
      const p = Math.floor(order[k] / brand.variants.length);
      const v = order[k] % brand.variants.length;
      const price = Math.round(brand.aov * u(0.4, 1.15)) - 0.01;
      const skuShare = (TRACKED * weights[k]) / sum;
      const forecast = (brandDay[b] * skuShare) / price;
      skus.push({
        i: skus.length,
        brand: b,
        code: `${brand.prefix}-${1000 + order[k] * 7 + b}`,
        name: `${brand.products[p]}, ${brand.variants[v]}`,
        short: `${brand.products[p]} ${brand.variants[v]}`,
        price,
        share: skuShare,
        forecast,
        whShare: brandWh[b].map((x) => x / whTotal),
        cover: 0,
        prior: 0,
      });
    }
  });
  // Starting stock: top sellers carry more, so none of them starts the day short. Thin stock
  // usually means the line sold well earlier in the week, so cover and prior sales move together.
  const byWeight = skus.map((k) => k.i).sort((a, b) => skus[b].share * brandDay[skus[b].brand] - skus[a].share * brandDay[skus[a].brand]);
  byWeight.forEach((id, rank) => {
    const x = rand();
    const k = skus[id];
    k.cover = rank < 40 ? 7 + 16 * x : rank % 37 === 5 ? 1.4 + 0.6 * x : 3 + 44 * x * x;
    const r = rand();
    k.prior = k.forecast * (0.4 + 5 * r * r + (k.cover < 8 ? 2 : 0));
  });
  partial.skus = skus;
  return partial;
}

/** Long-tail SKUs out of stock in a brand before any sales today. */
export const TAIL_OOS = [180, 210, 160, 260, 150, 120];
