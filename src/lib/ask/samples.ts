import type { Series, Table, Unit } from "@/lib/ask/types";

/** Sample data for a request that brings none of its own. The same words always give the same numbers. */

export type Step = "hour" | "day" | "week" | "month" | "quarter" | "year";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const GROUPS: Record<string, readonly string[]> = {
  region: ["North America", "Europe", "Asia Pacific", "Latin America", "Middle East", "Africa"],
  continent: ["North America", "Europe", "Asia", "South America", "Africa", "Australia"],
  country: ["United States", "Germany", "Japan", "United Kingdom", "France", "Canada", "Brazil", "Australia"],
  state: ["California", "Texas", "New York", "Florida", "Illinois", "Washington"],
  city: ["New York", "London", "Tokyo", "Paris", "Berlin", "Sydney"],
  market: ["United States", "Europe", "Japan", "Brazil", "India"],
  department: ["Sales", "Marketing", "Engineering", "Support", "Finance"],
  team: ["Sales", "Marketing", "Engineering", "Support", "Finance"],
  channel: ["Search", "Email", "Social", "Referral", "Direct"],
  source: ["Search", "Email", "Social", "Referral", "Direct"],
  device: ["Desktop", "Mobile", "Tablet"],
  category: ["Home", "Electronics", "Clothing", "Toys", "Books"],
  plan: ["Free", "Starter", "Team", "Business", "Enterprise"],
  segment: ["Small business", "Mid-market", "Enterprise", "Public sector"],
  industry: ["Retail", "Finance", "Health care", "Manufacturing", "Education"],
  priority: ["Low", "Medium", "High", "Urgent"],
  status: ["Open", "In progress", "In review", "Done"],
  stage: ["Visitors", "Sign-ups", "Trials", "Customers"],
  "age group": ["18–24", "25–34", "35–44", "45–54", "55 and over"],
  skill: ["Design", "Research", "Writing", "Code", "Planning"],
};
/** Words for the groups above, where taking off an "s" is not enough. */
const SAME: Record<string, string> = { countries: "country", cities: "city", categories: "category", industries: "industry", priorities: "priority", statuses: "status", "age groups": "age group", age: "age group", continents: "continent", "traffic source": "source", "sales channel": "channel", "marketing channel": "channel", "product category": "category", "product line": "category", territory: "region" };

export const single = (word: string): string => SAME[word] ?? (word.endsWith("ies") ? `${word.slice(0, -3)}y` : word.replace(/s$/, ""));

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

export function groupLabels(group: string): string[] {
  const one = single(group);
  const known = GROUPS[one] ?? GROUPS[one.split(" ").at(-1)!];
  return known ? [...known] : ["A", "B", "C", "D", "E"].map((letter) => `${capital(one)} ${letter}`);
}

export function stepLabels(step: Step, count: number | null, year: number): string[] {
  const list = (n: number, name: (i: number) => string) => Array.from({ length: Math.min(60, Math.max(2, n)) }, (_, i) => name(i));
  switch (step) {
    case "hour":
      return list(count ?? 24, (i) => `${String(i % 24).padStart(2, "0")}:00`);
    case "day":
      return count && count !== 7 ? list(count, (i) => `Day ${i + 1}`) : [...DAYS];
    case "week":
      return list(count ?? 12, (i) => `Week ${i + 1}`);
    case "month":
      return !count || count === 12 ? [...MONTHS] : list(count, (i) => MONTHS[(((12 - count) % 12) + 12 + i) % 12]);
    case "quarter":
      return list(count ?? 4, (i) => (count && count > 4 ? `Q${(i % 4) + 1} ${year - Math.ceil(count / 4) + 1 + Math.floor(i / 4)}` : `Q${(i % 4) + 1}`));
    case "year":
      return list(count ?? 6, (i) => String(year - (count ?? 6) + 1 + i));
  }
}

/** Numbers from 0 to 1 that depend only on `seed`. */
function dice(seed: string): () => number {
  let state = 2166136261;
  for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) ^ Math.imul(state ^ (state >>> 13), 3266489909);
    return ((state ^= state >>> 16) >>> 0) / 4294967296;
  };
}

interface Measure {
  test: RegExp;
  low: number;
  high: number;
  unit: Unit;
  decimals?: number;
}

const NO: Unit = { prefix: "", suffix: "" };
const PERCENT: Unit = { prefix: "", suffix: "%" };
const MONEY: Unit = { prefix: "$", suffix: "" };
const MEASURES: readonly Measure[] = [
  { test: /\b(?:churn|conversions?|unemployment|inflation|interest|error|defect|growth)\b/i, low: 2.1, high: 8.8, unit: PERCENT, decimals: 1 },
  { test: /\b(?:margins?|bounce)\b/i, low: 12, high: 28, unit: PERCENT, decimals: 1 },
  { test: /\b(?:uptime|availability|sla)\b/i, low: 98.6, high: 99.99, unit: PERCENT, decimals: 2 },
  { test: /\b(?:share|percent|percentage|rate|completion|satisfaction|utili[sz]ation|progress)\b|%/i, low: 42, high: 88, unit: PERCENT },
  { test: /\b(?:revenue|sales|income|profit|earnings|cost|costs|spend|spending|budget|actual|forecast|expenses?|target|mrr|arr|turnover|price|prices|payroll)\b/i, low: 240_000, high: 920_000, unit: MONEY },
  { test: /\btemperatures?\b/i, low: 6, high: 27, unit: { prefix: "", suffix: "°C" } },
  { test: /\b(?:rating|score|nps)\b/i, low: 52, high: 84, unit: NO },
  { test: /\b(?:time|duration|hours|latency)\b/i, low: 12, high: 48, unit: NO },
  { test: /\b(?:visits?|visitors|views|sessions|users|downloads|impressions|traffic|clicks)\b/i, low: 18_000, high: 64_000, unit: NO },
  { test: /\b(?:employees|headcount|staff|people|hires)\b/i, low: 24, high: 180, unit: NO },
];
const PLAIN: Measure = { test: /./, low: 120, high: 940, unit: NO };

/** Whether a measure's name says what its numbers look like. */
export const isKnown = (name: string): boolean => MEASURES.some(({ test }) => test.test(name));
const measureOf = (name: string) => MEASURES.find(({ test }) => test.test(name)) ?? PLAIN;

const round = (value: number, { decimals }: Measure, whole: boolean) => {
  if (decimals && !whole) return Number(value.toFixed(decimals));
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(value) || 1)) - 2);
  return Math.round(value / step) * step;
};

export interface SampleRequest {
  measures: readonly string[];
  dimension: string;
  labels: string[];
  /** True when the labels are steps in time, which gives the numbers a direction. */
  timed: boolean;
  /** The numbers are parts of a hundred. */
  shares?: boolean;
  /** Each number is smaller than the one before it, as in a funnel. */
  falling?: boolean;
}

export function sampleTable({ measures, dimension, labels, timed, shares = false, falling = false }: SampleRequest): Table {
  let first: number[] | null = null;
  const series = measures.map((name): Series => {
    const measure = measureOf(name);
    const next = dice(`${name}|${dimension}|${labels.length}`);
    const n = labels.length;
    if (shares) {
      const weights = labels.map((_, i) => 1 / (i + 1.4) + next() * 0.18);
      const total = weights.reduce((a, b) => a + b, 0);
      const parts = weights.map((w) => Math.round((w / total) * 100));
      parts[0] += 100 - parts.reduce((a, b) => a + b, 0);
      return { name, unit: PERCENT, values: parts };
    }
    const { low, high } = measure;
    const wave = next() * 6;
    const values = labels.map((_, i) => {
      if (falling) return round(high * 0.52 ** i * (0.92 + next() * 0.16), measure, true);
      const t = n > 1 ? i / (n - 1) : 0;
      const at = timed ? 0.2 + 0.5 * t + 0.16 * Math.sin(wave + t * 7) + 0.14 * next() : 0.95 - 0.7 * t + 0.22 * (next() - 0.5);
      return round(low + (high - low) * Math.min(1, Math.max(0, at)), measure, false);
    });
    // Two measures in one unit, such as budget and actual, stay close to each other.
    if (first && measure === measureOf(measures[0])) return { name, unit: measure.unit, values: first.map((value) => round(value * (0.84 + next() * 0.3), measure, false)) };
    first ??= values;
    return { name, unit: measure.unit, values };
  });
  return { dimension, labels, series };
}
