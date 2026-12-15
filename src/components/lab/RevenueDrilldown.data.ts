import { rng } from "@/lib/data";
import { DATA_PALETTE, type ChartMode } from "@/lib/skins";

export interface RevNode {
  id: string;
  name: string;
  value: number;
  prior: number;
  color: string;
  children: RevNode[];
}

export interface Region {
  id: string;
  name: string;
  short: string;
  color: string;
}

export interface Country {
  id: string;
  name: string;
  region: number;
  tier: number;
}

export const COMPANY = "Lumen Co.";
export const PRODUCTS = ["Cloud", "Devices", "Services", "Support"];
export const CHANNELS = ["Direct", "Partners", "Online", "Retail"];
export const TIERS = ["Core", "Growth", "Emerging"];
export const CHANNEL_COLORS = ["#6d4bff", "#5b8def", "#28d9c5", "#f5a623"];
export const TIER_COLORS = ["#6d4bff", "#28d9c5", "#ff7a59"];
export const PRODUCT_COLORS = ["#6d4bff", "#5b8def", "#28d9c5", "#f5a623"];

export const REGIONS: Region[] = [
  { id: "na", name: "North America", short: "N. America", color: DATA_PALETTE[0] },
  { id: "eu", name: "Europe", short: "Europe", color: DATA_PALETTE[1] },
  { id: "ap", name: "Asia Pacific", short: "Asia Pacific", color: DATA_PALETTE[2] },
  { id: "la", name: "Latin America", short: "LatAm", color: DATA_PALETTE[3] },
  { id: "me", name: "Middle East & Africa", short: "MEA", color: DATA_PALETTE[4] },
];

const COUNTRY_SEED: [string, string, number, number, number, number][] = [
  ["us", "United States", 0, 0, 1520, 0.07],
  ["ca", "Canada", 0, 0, 262, 0.05],
  ["mx", "Mexico", 0, 1, 138, 0.11],
  ["de", "Germany", 1, 0, 384, 0.04],
  ["gb", "United Kingdom", 1, 0, 341, 0.03],
  ["fr", "France", 1, 0, 258, 0.02],
  ["nl", "Netherlands", 1, 0, 152, 0.06],
  ["es", "Spain", 1, 1, 127, 0.08],
  ["jp", "Japan", 2, 0, 331, 0.03],
  ["au", "Australia", 2, 0, 219, 0.06],
  ["in", "India", 2, 2, 183, 0.24],
  ["kr", "South Korea", 2, 1, 148, 0.12],
  ["sg", "Singapore", 2, 1, 139, 0.14],
  ["br", "Brazil", 3, 1, 188, 0.12],
  ["ar", "Argentina", 3, 2, 61, -0.06],
  ["cl", "Chile", 3, 2, 54, 0.09],
  ["co", "Colombia", 3, 2, 47, 0.15],
  ["ae", "UAE", 4, 1, 96, 0.19],
  ["sa", "Saudi Arabia", 4, 1, 79, 0.22],
  ["za", "South Africa", 4, 2, 56, 0.04],
  ["ng", "Nigeria", 4, 2, 24, 0.17],
];

export const COUNTRIES: Country[] = COUNTRY_SEED.map(([id, name, region, tier]) => ({ id, name, region, tier }));

export const MONTH_COUNT = 36;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthLabel(m: number): string {
  return `${MONTH_NAMES[m % 12]} ${24 + Math.floor(m / 12)}`;
}

export interface Period {
  id: string;
  label: string;
  start: number;
  end: number;
}

export const PERIODS: Period[] = [
  { id: "fy26", label: "FY 2026", start: 24, end: 36 },
  { id: "h2-26", label: "H2 2026", start: 30, end: 36 },
  { id: "q4-26", label: "Q4 2026", start: 33, end: 36 },
  { id: "q3-26", label: "Q3 2026", start: 30, end: 33 },
  { id: "h1-26", label: "H1 2026", start: 24, end: 30 },
  { id: "fy25", label: "FY 2025", start: 12, end: 24 },
];

export function priorOf(p: Period): Period {
  const len = p.end - p.start;
  return { id: `${p.id}-prior`, label: "prior period", start: p.start - len, end: p.start };
}

export interface Filters {
  period: string;
  region: number | null;
  country: number | null;
  product: number | null;
  channel: number | null;
  tier: number | null;
}

export type Dim = "region" | "country" | "product" | "channel" | "tier";

export const NO_FILTERS: Filters = { period: "fy26", region: null, country: null, product: null, channel: null, tier: null };

const C = COUNTRIES.length;
const P = PRODUCTS.length;
const H = CHANNELS.length;
const N = MONTH_COUNT * C * P * H;

const SEASON = [0.9, 0.88, 1.0, 0.95, 0.97, 1.04, 0.93, 0.9, 1.02, 1.05, 1.1, 1.26];
const PLAN_SEASON = SEASON.map((s) => 1 + (s - 1) * 0.72);
const PRODUCT_GROWTH = [0.16, -0.04, 0.06, 0.03];
const CHANNEL_GROWTH = [0.0, 0.02, 0.09, -0.05];
const CHANNEL_MIX = [
  [0.42, 0.18, 0.34, 0.06],
  [0.22, 0.34, 0.16, 0.28],
  [0.62, 0.24, 0.1, 0.04],
  [0.5, 0.2, 0.26, 0.04],
];
const COGS_RATE = [0.24, 0.56, 0.5, 0.31];
const CHANNEL_COGS = [0, 0.03, -0.01, 0.06];
const SM_RATE = [0.17, 0.09, 0.11, 0.12];
const RD_RATE = [0.14, 0.07, 0.02, 0.04];
const GA_RATE = 0.055;
const AOV = [41000, 17500, 2300, 640];
const BUDGET_BIAS = [0.0, -0.025, 0.035];

interface Cube {
  rev: Float64Array;
  bud: Float64Array;
  fc: Float64Array;
  cogs: Float64Array;
  sm: Float64Array;
  rd: Float64Array;
  ga: Float64Array;
  orders: Float64Array;
}

function gauss(rand: () => number): number {
  return Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
}

function idx(m: number, c: number, p: number, h: number): number {
  return ((m * C + c) * P + p) * H + h;
}

function buildCube(): Cube {
  const rand = rng(2026);
  const fcError = Array.from({ length: MONTH_COUNT }, () => gauss(rand) * 0.04);
  const cube: Cube = {
    rev: new Float64Array(N),
    bud: new Float64Array(N),
    fc: new Float64Array(N),
    cogs: new Float64Array(N),
    sm: new Float64Array(N),
    rd: new Float64Array(N),
    ga: new Float64Array(N),
    orders: new Float64Array(N),
  };
  COUNTRY_SEED.forEach(([, , , , total, countryGrowth], c) => {
    const weights = [0.38, 0.27, 0.22, 0.13].map((w) => w * (0.72 + rand() * 0.56));
    const norm = weights.reduce((a, b) => a + b, 0);
    for (let p = 0; p < P; p += 1) {
      const productTotal = (total * weights[p]) / norm;
      const g = countryGrowth + PRODUCT_GROWTH[p] + (rand() - 0.5) * 0.08;
      const plannedBias = (rand() - 0.5) * 0.05;
      const mixJitter = CHANNEL_MIX[p].map((s) => s * (0.8 + rand() * 0.4));
      const mixNorm = mixJitter.reduce((a, b) => a + b, 0);
      const cogsDrift = (rand() - 0.5) * 0.04;
      for (let h = 0; h < H; h += 1) {
        const share = mixJitter[h] / mixNorm;
        const gh = g + CHANNEL_GROWTH[h];
        for (let m = 0; m < MONTH_COUNT; m += 1) {
          const year = Math.floor(m / 12);
          const trend = (1 + gh) ** ((m - 30) / 12);
          const expected = (productTotal * share * trend) / 12;
          const actual = expected * SEASON[m % 12] * (1 + gauss(rand) * 0.06);
          const i = idx(m, c, p, h);
          const plan = (productTotal * share * (1 + gh) ** ((year * 12 + 6 - 30) / 12)) / 12;
          cube.rev[i] = Math.max(0, actual);
          cube.bud[i] = plan * PLAN_SEASON[m % 12] * (1 + BUDGET_BIAS[year] + plannedBias);
          cube.fc[i] = Math.max(0, expected * SEASON[m % 12] * (1 + fcError[m] + gauss(rand) * 0.02));
          const cogsRate = COGS_RATE[p] + CHANNEL_COGS[h] + cogsDrift + (m - 18) * 0.0004 * (p === 1 ? 1 : -1);
          cube.cogs[i] = cube.rev[i] * cogsRate;
          cube.sm[i] = cube.rev[i] * SM_RATE[h] * (1 + gauss(rand) * 0.05);
          cube.rd[i] = cube.rev[i] * RD_RATE[p] * (1 + gauss(rand) * 0.04);
          cube.ga[i] = cube.rev[i] * GA_RATE;
          cube.orders[i] = (cube.rev[i] * 1e6) / (AOV[h] * (0.9 + rand() * 0.2));
        }
      }
    }
  });
  return cube;
}

const CUBE = buildCube();

export interface Totals {
  rev: number;
  bud: number;
  fc: number;
  cogs: number;
  sm: number;
  rd: number;
  ga: number;
  orders: number;
  budCogs: number;
  budSm: number;
  budRd: number;
  budGa: number;
}

export function emptyTotals(): Totals {
  return { rev: 0, bud: 0, fc: 0, cogs: 0, sm: 0, rd: 0, ga: 0, orders: 0, budCogs: 0, budSm: 0, budRd: 0, budGa: 0 };
}

function add(t: Totals, i: number, p: number, h: number): void {
  const b = CUBE.bud[i];
  t.rev += CUBE.rev[i];
  t.bud += b;
  t.fc += CUBE.fc[i];
  t.cogs += CUBE.cogs[i];
  t.sm += CUBE.sm[i];
  t.rd += CUBE.rd[i];
  t.ga += CUBE.ga[i];
  t.orders += CUBE.orders[i];
  t.budCogs += b * (COGS_RATE[p] + CHANNEL_COGS[h] - 0.01);
  t.budSm += b * SM_RATE[h] * 0.97;
  t.budRd += b * RD_RATE[p];
  t.budGa += b * GA_RATE * 0.95;
}

export function grossProfit(t: Totals): number {
  return t.rev - t.cogs;
}

export function opex(t: Totals): number {
  return t.sm + t.rd + t.ga;
}

export function ebitda(t: Totals): number {
  return grossProfit(t) - opex(t);
}

export function budgetGross(t: Totals): number {
  return t.bud - t.budCogs;
}

export function budgetOpex(t: Totals): number {
  return t.budSm + t.budRd + t.budGa;
}

export function budgetEbitda(t: Totals): number {
  return budgetGross(t) - budgetOpex(t);
}

export function periodOf(f: Filters): Period {
  return PERIODS.find((p) => p.id === f.period) ?? PERIODS[0];
}

function scan(f: Filters, start: number, end: number, ignore: Dim[], visit: (i: number, m: number, c: number, p: number, h: number) => void): void {
  const useRegion = f.region !== null && !ignore.includes("region");
  const useCountry = f.country !== null && !ignore.includes("country");
  const useProduct = f.product !== null && !ignore.includes("product");
  const useChannel = f.channel !== null && !ignore.includes("channel");
  const useTier = f.tier !== null && !ignore.includes("tier");
  for (let c = 0; c < C; c += 1) {
    const country = COUNTRIES[c];
    if (useRegion && country.region !== f.region) continue;
    if (useCountry && c !== f.country) continue;
    if (useTier && country.tier !== f.tier) continue;
    for (let p = 0; p < P; p += 1) {
      if (useProduct && p !== f.product) continue;
      for (let h = 0; h < H; h += 1) {
        if (useChannel && h !== f.channel) continue;
        for (let m = Math.max(0, start); m < end; m += 1) visit(idx(m, c, p, h), m, c, p, h);
      }
    }
  }
}

export function totals(f: Filters, start: number, end: number, ignore: Dim[] = []): Totals {
  const t = emptyTotals();
  scan(f, start, end, ignore, (i, _m, _c, p, h) => add(t, i, p, h));
  return t;
}

export function groupTotals(f: Filters, start: number, end: number, ignore: Dim[], size: number, key: (m: number, c: number, p: number, h: number) => number): Totals[] {
  const out = Array.from({ length: size }, emptyTotals);
  scan(f, start, end, ignore, (i, m, c, p, h) => add(out[key(m, c, p, h)], i, p, h));
  return out;
}

export function monthly(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, [], end - start, (m) => m - start);
}

export function byRegion(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, ["region", "country"], REGIONS.length, (_m, c) => COUNTRIES[c].region);
}

export function byProduct(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, ["product"], P, (_m, _c, p) => p);
}

export function byChannel(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, ["channel"], H, (_m, _c, _p, h) => h);
}

export function byTier(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, ["tier"], TIERS.length, (_m, c) => COUNTRIES[c].tier);
}

export function byCountryProduct(f: Filters, start: number, end: number): Totals[] {
  return groupTotals(f, start, end, [], C * P, (_m, c, p) => c * P + p);
}

export function tree(f: Filters): RevNode {
  const period = periodOf(f);
  const prior = priorOf(period);
  const ignore: Dim[] = ["region", "country", "product"];
  const now = groupTotals(f, period.start, period.end, ignore, C * P, (_m, c, p) => c * P + p);
  const before = groupTotals(f, prior.start, prior.end, ignore, C * P, (_m, c, p) => c * P + p);
  const sum = (nodes: RevNode[], key: "value" | "prior") => nodes.reduce((a, n) => a + n[key], 0);
  const regions = REGIONS.map((r, ri) => {
    const countries = COUNTRIES.map((c, ci) => ({ c, ci }))
      .filter(({ c }) => c.region === ri)
      .map(({ c, ci }) => {
        const products = PRODUCTS.map((name, p) => ({
          id: `${r.id}-${c.id}-${p}`,
          name,
          value: now[ci * P + p].rev,
          prior: before[ci * P + p].rev,
          color: r.color,
          children: [],
        }));
        return { id: `${r.id}-${c.id}`, name: c.name, value: sum(products, "value"), prior: sum(products, "prior"), color: r.color, children: products };
      });
    return { id: r.id, name: r.name, value: sum(countries, "value"), prior: sum(countries, "prior"), color: r.color, children: countries };
  });
  return { id: "all", name: "All regions", value: sum(regions, "value"), prior: sum(regions, "prior"), color: DATA_PALETTE[0], children: regions };
}

export function findPath(path: string[], root: RevNode): RevNode[] {
  const trail: RevNode[] = [root];
  let node = root;
  for (const id of path) {
    const next = node.children.find((c) => c.id === id);
    if (!next) break;
    trail.push(next);
    node = next;
  }
  return trail;
}

export function mix(hex: string, target: string, t: number): string {
  const a = hex.replace("#", "");
  const b = target.replace("#", "");
  const out = [0, 2, 4].map((i) => {
    const x = parseInt(a.slice(i, i + 2), 16);
    const y = parseInt(b.slice(i, i + 2), 16);
    return Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${out.join("")}`;
}

export function productTint(color: string, index: number, mode: ChartMode): string {
  return mix(color, mode === "light" ? "#ffffff" : "#0b0c10", [0, 0.2, 0.36, 0.5][index] ?? 0);
}

export function change(now: number, before: number): number {
  return before ? (now / before - 1) * 100 : 0;
}

export function money(m: number): string {
  const a = Math.abs(m);
  const sign = m < 0 ? "−" : "";
  if (a >= 1000) return `${sign}$${(a / 1000).toFixed(2)}B`;
  if (a >= 100) return `${sign}$${Math.round(a)}M`;
  if (a >= 10) return `${sign}$${a.toFixed(1)}M`;
  return `${sign}$${a.toFixed(2)}M`;
}

export function signedMoney(m: number): string {
  return `${m >= 0 ? "+" : "−"}${money(Math.abs(m))}`;
}

export function pct(n: number, digits = 1): string {
  return `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(digits)}%`;
}

export function count(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}
