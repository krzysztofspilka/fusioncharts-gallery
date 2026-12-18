/**
 * Engineering productivity, quality and AI usage: a seeded model of a 600-engineer organisation.
 *
 * Time runs in whole hours. Each team gets one record per day, drawn when the day starts, and every
 * hourly figure is that day's record spread across the hours of the day. Nothing here touches React.
 * All names are fictional.
 */
import { rng } from "@/lib/data";

export const COMPANY = "Fernhollow";
const SEED = 26;
export const TICK_MS = 1000;
export const SCENARIO_S = 90;
export const SCENARIO_DAYS = 45;
const SCENARIO_HOURS = SCENARIO_DAYS * 24;
/** Scenario day of the review-policy change. */
export const POLICY_DAY = 28;
/** The team that pilots the coding agent in the scenario. */
export const PAYMENTS = 0;
const HISTORY_DAYS = 196;
const MAX_DAYS = 224;
/** Days before the first simulated "today" that the assistant reached every team. */
const ROLLOUT_AGO = 100;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export const LANGS = ["TypeScript", "Go", "Python", "Kotlin", "Swift", "Java", "SQL"];
const ACCEPT = [34, 31, 33, 27, 24, 29, 22];

export const COMPONENTS = [
  "Payment API",
  "Ledger",
  "Checkout flow",
  "Search",
  "Mobile apps",
  "Sign-in",
  "Notifications",
  "Data pipelines",
  "Reporting",
  "Public API",
  "Web app",
  "Admin console",
];

export const DX_AXES = ["Flow", "Cognitive load", "Feedback loops", "Tooling", "Satisfaction"];

/** Count fields of a day record, in the order of `DayRec.c`. */
export const F = {
  deploys: 0,
  failed: 1,
  rework: 2,
  prs: 3,
  prsAi: 4,
  prsAgent: 5,
  noRevHuman: 6,
  noRevAgent: 7,
  linesH: 8,
  linesA: 9,
  linesG: 10,
  defects: 11,
  builds: 12,
  buildsFailed: 13,
  commits: 14,
} as const;
export const FIELDS = 15;

/* Organisation ------------------------------------------------------------------------------ */

interface TeamDef {
  name: string;
  slug: string;
  comps: [number, number][];
}

const GROUP_DEFS: { name: string; langs: number[]; teams: TeamDef[] }[] = [
  {
    name: "Commerce",
    langs: [3, 4, 0, 0, 0, 2, 1],
    teams: [
      { name: "Payments", slug: "pay", comps: [[0, 0.5], [1, 0.3], [2, 0.1], [9, 0.1]] },
      { name: "Checkout", slug: "checkout", comps: [[2, 0.6], [10, 0.3], [0, 0.1]] },
      { name: "Catalog", slug: "catalog", comps: [[3, 0.3], [10, 0.4], [11, 0.3]] },
      { name: "Pricing", slug: "pricing", comps: [[2, 0.3], [10, 0.3], [9, 0.4]] },
      { name: "Orders", slug: "orders", comps: [[2, 0.4], [1, 0.2], [6, 0.2], [11, 0.2]] },
      { name: "Promotions", slug: "promo", comps: [[10, 0.5], [2, 0.3], [6, 0.2]] },
      { name: "Invoicing", slug: "invoice", comps: [[1, 0.5], [8, 0.3], [6, 0.2]] },
      { name: "Subscriptions", slug: "subs", comps: [[0, 0.3], [1, 0.3], [10, 0.4]] },
    ],
  },
  {
    name: "Platform",
    langs: [1, 5, 2, 0, 0, 1, 0],
    teams: [
      { name: "Build tools", slug: "build", comps: [[11, 0.6], [7, 0.4]] },
      { name: "Runtime", slug: "runtime", comps: [[9, 0.5], [10, 0.3], [7, 0.2]] },
      { name: "Identity", slug: "identity", comps: [[5, 0.8], [9, 0.2]] },
      { name: "API gateway", slug: "gateway", comps: [[9, 0.8], [5, 0.2]] },
      { name: "Observability", slug: "obs", comps: [[11, 0.6], [7, 0.4]] },
      { name: "Storage", slug: "storage", comps: [[7, 0.5], [9, 0.5]] },
      { name: "Networking", slug: "net", comps: [[9, 0.6], [10, 0.4]] },
      { name: "Dev portal", slug: "portal", comps: [[11, 0.7], [9, 0.3]] },
    ],
  },
  {
    name: "Data",
    langs: [0, 1, 5, 0, 0, 2, 3],
    teams: [
      { name: "Ingestion", slug: "ingest", comps: [[7, 0.8], [8, 0.2]] },
      { name: "Warehouse", slug: "warehouse", comps: [[7, 0.5], [8, 0.5]] },
      { name: "Analytics", slug: "analytics", comps: [[8, 0.7], [11, 0.3]] },
      { name: "ML platform", slug: "ml", comps: [[7, 0.5], [3, 0.5]] },
      { name: "Experiments", slug: "exp", comps: [[10, 0.5], [8, 0.5]] },
      { name: "Data quality", slug: "dq", comps: [[7, 0.6], [8, 0.4]] },
      { name: "Streaming", slug: "stream", comps: [[7, 0.7], [6, 0.3]] },
      { name: "Reporting", slug: "reports", comps: [[8, 0.8], [11, 0.2]] },
    ],
  },
  {
    name: "Apps",
    langs: [3, 0, 0, 3, 3, 0, 0],
    teams: [
      { name: "iOS", slug: "ios", comps: [[4, 1]] },
      { name: "Android", slug: "android", comps: [[4, 1]] },
      { name: "Web shell", slug: "webshell", comps: [[10, 1]] },
      { name: "Design system", slug: "ds", comps: [[10, 0.6], [4, 0.4]] },
      { name: "Offline sync", slug: "sync", comps: [[4, 0.7], [9, 0.3]] },
      { name: "Notifications", slug: "notify", comps: [[6, 0.8], [4, 0.2]] },
      { name: "Localisation", slug: "l10n", comps: [[10, 0.5], [4, 0.5]] },
      { name: "Accessibility", slug: "a11y", comps: [[10, 0.5], [4, 0.5]] },
    ],
  },
  {
    name: "Growth",
    langs: [5, 0, 3, 0, 0, 0, 1],
    teams: [
      { name: "Onboarding", slug: "onboard", comps: [[5, 0.4], [10, 0.6]] },
      { name: "Lifecycle", slug: "lifecycle", comps: [[6, 0.7], [10, 0.3]] },
      { name: "Referrals", slug: "referral", comps: [[10, 0.6], [2, 0.4]] },
      { name: "Search", slug: "search", comps: [[3, 1]] },
      { name: "Recommendations", slug: "recs", comps: [[3, 0.6], [10, 0.4]] },
      { name: "Marketing site", slug: "site", comps: [[10, 1]] },
      { name: "Content", slug: "content", comps: [[10, 0.6], [11, 0.4]] },
      { name: "Ads", slug: "ads", comps: [[10, 0.5], [8, 0.5]] },
    ],
  },
  {
    name: "Trust",
    langs: [1, 3, 3, 0, 0, 2, 1],
    teams: [
      { name: "Security", slug: "sec", comps: [[5, 0.6], [9, 0.4]] },
      { name: "Fraud signals", slug: "fraud", comps: [[0, 0.5], [7, 0.5]] },
      { name: "Compliance", slug: "compliance", comps: [[8, 0.5], [11, 0.5]] },
      { name: "Privacy", slug: "privacy", comps: [[5, 0.5], [7, 0.5]] },
      { name: "Support tools", slug: "support", comps: [[11, 1]] },
      { name: "Billing ops", slug: "billing", comps: [[1, 0.6], [11, 0.4]] },
      { name: "Risk models", slug: "risk", comps: [[7, 0.6], [0, 0.4]] },
      { name: "Audit", slug: "audit", comps: [[8, 0.6], [11, 0.4]] },
    ],
  },
];

const SUFFIXES = ["api", "web", "worker", "jobs", "sdk", "schema", "infra", "cli", "client", "admin", "events", "config"];
const PAY_REPOS = ["pay-ledger", "pay-gateway", "pay-webhooks", "pay-settlement", "pay-risk-api", "pay-sdk", "pay-console"];

interface Repo {
  name: string;
  /** Share of the team's activity. */
  share: number;
  leadMult: number;
  cfrMult: number;
  aiMult: number;
}

interface Base {
  deploys: number;
  prs: number;
  coding: number;
  waiting: number;
  review: number;
  release: number;
  cfr: number;
  recover: number;
  rework: number;
  assist: number;
  agent: number;
  linesA: number;
  linesG: number;
  noRevH: number;
  noRevG: number;
  revSpread: number;
  defectRate: number;
  buildsPerPr: number;
  ciSuccess: number;
  ciP50: number;
  ciP95: number;
  afterHours: number;
  active: number;
  accept: number;
  dx: number[];
}

interface Team {
  index: number;
  name: string;
  slug: string;
  group: number;
  size: number;
  repos: Repo[];
  langs: number[];
  comps: [number, number][];
  base: Base;
}

interface Group {
  index: number;
  name: string;
  teams: number[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

function buildOrg(): { groups: Group[]; teams: Team[] } {
  const teams: Team[] = [];
  const groups: Group[] = [];
  const r = rng(4049);
  const g = () => gauss(r);
  GROUP_DEFS.forEach((gd, gi) => {
    const ids: number[] = [];
    gd.teams.forEach((td) => {
      const i = teams.length;
      ids.push(i);
      const nRepos = i % 3 === 2 ? 6 : 7;
      const rot = (i * 5) % SUFFIXES.length;
      const names = i === PAYMENTS ? PAY_REPOS : Array.from({ length: nRepos }, (_, k) => `${td.slug}-${SUFFIXES[(rot + k) % SUFFIXES.length]}`);
      const raw = names.map((_, k) => (k === 0 ? 2.2 : 0.6 + r()));
      const sum = raw.reduce((a, b) => a + b, 0);
      const repos: Repo[] = names.map((name, k) => ({
        name,
        share: raw[k] / sum,
        leadMult: Math.exp(0.25 * g()),
        cfrMult: Math.exp(0.3 * g()),
        aiMult: Math.exp(0.15 * g()),
      }));
      const langs = gd.langs.map((w) => (w > 0 ? w * (0.6 + 0.8 * r()) : 0));
      const base: Base = {
        deploys: 2.7 * Math.exp(0.4 * g()),
        prs: 0.85 * Math.exp(0.12 * g()),
        coding: 9 * Math.exp(0.28 * g()),
        waiting: 5 * Math.exp(0.32 * g()),
        review: 4 * Math.exp(0.28 * g()),
        release: 3 * Math.exp(0.5 * g()),
        cfr: clamp(0.042 * Math.exp(0.25 * g()), 0.02, 0.08),
        recover: 1.8 * Math.exp(0.45 * g()),
        rework: clamp(0.04 * Math.exp(0.28 * g()), 0.015, 0.075),
        assist: clamp(0.42 + 0.09 * g(), 0.2, 0.68),
        agent: clamp(0.04 * Math.exp(0.45 * g()), 0.01, 0.1),
        linesA: clamp(0.21 + 0.04 * g(), 0.12, 0.32),
        linesG: clamp(0.05 * Math.exp(0.45 * g()), 0.01, 0.12),
        noRevH: clamp(0.02 * Math.exp(0.35 * g()), 0.005, 0.04),
        noRevG: clamp(0.012 * Math.exp(0.35 * g()), 0.004, 0.025),
        revSpread: clamp(0.7 + 0.1 * g(), 0.45, 0.95),
        defectRate: 0.035 * Math.exp(0.28 * g()),
        buildsPerPr: 5 * Math.exp(0.18 * g()),
        ciSuccess: clamp(0.94 + 0.014 * g(), 0.9, 0.975),
        ciP50: 9 * Math.exp(0.28 * g()),
        ciP95: 0,
        afterHours: clamp(0.085 + 0.018 * g(), 0.04, 0.13),
        active: clamp(0.82 + 0.05 * g(), 0.65, 0.96),
        accept: Math.exp(0.05 * g()),
        dx: [68, 58, 64, 66, 71].map((v) => v + 5 * g()),
      };
      base.ciP95 = base.ciP50 * clamp(2.2 + 0.3 * g(), 1.7, 2.9);
      teams.push({ index: i, name: td.name, slug: td.slug, group: gi, size: 8 + Math.round(10 * r()), repos, langs, comps: td.comps, base });
    });
    groups.push({ index: gi, name: gd.name, teams: ids });
  });

  // A believable spread: app teams ship through store review, one data team is slow, a few run hot.
  const byName = (name: string) => teams.find((t) => t.name === name)!;
  Object.assign(byName("Payments").base, {
    deploys: 3.4,
    cfr: 0.058,
    rework: 0.04,
    assist: 0.32,
    agent: 0.03,
    linesA: 0.17,
    linesG: 0.03,
    noRevH: 0.02,
    noRevG: 0.01,
    afterHours: 0.085,
    active: 0.66,
    waiting: 4.2,
    coding: 10,
    review: 3.6,
    release: 2.2,
    recover: 1.6,
  });
  for (const name of ["iOS", "Android"]) Object.assign(byName(name).base, { deploys: 0.42, release: 46 });
  Object.assign(byName("Warehouse").base, { coding: 28, waiting: 16, deploys: 0.9 });
  Object.assign(byName("Compliance").base, { deploys: 0.55, waiting: 11 });
  Object.assign(byName("Search").base, { cfr: 0.085, rework: 0.06 });
  Object.assign(byName("Billing ops").base, { cfr: 0.075, rework: 0.068, recover: 7 });
  Object.assign(byName("API gateway").base, { deploys: 6.5, recover: 0.6, cfr: 0.04 });
  Object.assign(byName("Marketing site").base, { deploys: 7.5, recover: 0.4 });

  // 600 engineers in all. Payments keeps 14.
  teams[PAYMENTS].size = 14;
  let diff = 600 - teams.reduce((a, t) => a + t.size, 0);
  for (let k = 1; diff !== 0; k = (k % (teams.length - 1)) + 1) {
    const t = teams[k];
    if (diff > 0 && t.size < 19) {
      t.size++;
      diff--;
    } else if (diff < 0 && t.size > 7) {
      t.size--;
      diff++;
    }
  }
  return { groups, teams };
}

const ORG = buildOrg();
export const GROUPS = ORG.groups;
export const TEAMS = ORG.teams;
export const ENGINEERS = TEAMS.reduce((a, t) => a + t.size, 0);
export const REPOS = TEAMS.reduce((a, t) => a + t.repos.length, 0);

/* Model ------------------------------------------------------------------------------------- */

export interface DayRec {
  team: number;
  day: number;
  /** Counts, in `F` order. */
  c: number[];
  lead: number;
  /** Coding, waiting for review, in review, merge to deploy. Hours. */
  stages: number[];
  recover: number;
  revMed: number;
  revSpread: number;
  p50: number;
  p95: number;
  afterHours: number;
  seats: number;
  active: number;
  accept: number;
  walk: number[];
  /** Rounding left over from scripted counts, carried to the next day so weekly rates stay true. */
  carry: number[];
  /** Pulse survey scores, on survey days only. */
  dx?: number[];
}

type MarkerKind = "release" | "policy" | "rollout";

export interface Marker {
  day: number;
  kind: MarkerKind;
  label: string;
  team: number | null;
}

interface Vuln {
  id: string;
  team: number;
  repo: number;
  title: string;
  opened: number;
  fixed: number;
}

type AlertKind = "cfr" | "rework" | "review";

export interface AlertEntry {
  id: string;
  kind: AlertKind;
  team: number;
  status: "watch" | "critical";
  start: number;
  end: number | null;
  title: string;
  detail: string;
}

interface Story {
  startT: number;
  startDay: number;
  active: boolean;
}

export interface Sim {
  id: number;
  seed: number;
  epochMs: number;
  /** Current time in hours since day 0 began. */
  t: number;
  day0: number;
  days: DayRec[][];
  events: Marker[];
  vulns: Vuln[];
  alerts: AlertEntry[];
  pulseAnchor: number;
  rollout: number;
  story: Story | null;
  rev: number;
}

let nextId = 1;

export function hash01(a: number, b = 0, c = 0, d = 0): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1) ^ Math.imul(d + 0x7f4a7c15, 0x9e3779b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const dayRng = (seed: number, team: number, day: number) => rng(Math.floor(hash01(seed, team, day, 17) * 4294967296));

function poisson(r: () => number, mean: number): number {
  if (mean <= 0) return 0;
  if (mean > 40) return Math.max(0, Math.round(mean + Math.sqrt(mean) * gauss(r)));
  const L = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > L);
  return k - 1;
}

function binom(r: () => number, n: number, p: number): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n > 80) return clamp(Math.round(n * p + Math.sqrt(n * p * (1 - p)) * gauss(r)), 0, n);
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
}

export function weekdayOf(sim: Pick<Sim, "epochMs">, day: number): number {
  return new Date(sim.epochMs + day * DAY_MS).getUTCDay();
}

function dateOf(sim: Pick<Sim, "epochMs">, day: number): Date {
  return new Date(sim.epochMs + day * DAY_MS);
}

export function msOf(sim: Pick<Sim, "epochMs">, hour: number): number {
  return sim.epochMs + hour * HOUR_MS;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Thu 17 Dec, 14:00" */
export function clockText(sim: Pick<Sim, "epochMs">, hour: number): string {
  const d = new Date(msOf(sim, hour));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${String(d.getUTCHours()).padStart(2, "0")}:00`;
}

/** "17 Dec" */
export function dayText(sim: Pick<Sim, "epochMs">, day: number): string {
  const d = dateOf(sim, day);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "2026-12-17" */
export function isoDay(sim: Pick<Sim, "epochMs">, day: number): string {
  return dateOf(sim, day).toISOString().slice(0, 10);
}

export function rec(sim: Sim, team: number, day: number): DayRec | undefined {
  return sim.days[team][day - sim.day0];
}

/* Scenario drivers ---------------------------------------------------------------------------- */

interface StoryDrivers {
  up: number;
  fix: number;
  deploys: number;
  prs: number;
  coding: number;
  waiting: number;
  review: number;
  release: number;
  cfrAdd: number;
  reworkAdd: number;
  recover: number;
  noRevG: (normal: number) => number;
  noRevH: (normal: number) => number;
  assist: (normal: number) => number;
  agent: (normal: number) => number;
  linesA: (normal: number) => number;
  linesG: (normal: number) => number;
  active: (normal: number) => number;
  defects: number;
  builds: number;
  ciFailAdd: number;
  ciP95: number;
  afterAdd: number;
  spread: number;
  accept: number;
}

/** Payments, `s` days into the agent pilot. Adoption climbs for four weeks, then the review policy settles it. */
function storyDrivers(s: number): StoryDrivers {
  const up = smooth(s / POLICY_DAY);
  const fix = smooth((s - POLICY_DAY) / 9);
  // The policy blocks unreviewed agent merges at once. Failures and rework take longer to settle.
  const block = smooth((s - POLICY_DAY) / 1.5);
  const leak = smooth((s - 3) / 11);
  return {
    up,
    fix,
    deploys: (1 + up) * (1 - 0.06 * fix),
    prs: 1 + 0.8 * up,
    coding: 1 - 0.42 * up,
    waiting: (1 + 0.75 * up) * (1 - 0.22 * fix),
    review: (1 - 0.2 * up) * (1 + 0.4 * fix),
    release: 1 - 0.3 * up,
    cfrAdd: 0.125 * up * (1 - 0.8 * fix),
    reworkAdd: 0.1 * up * (1 - 0.75 * fix),
    recover: 1 + 0.9 * up * (1 - 0.75 * fix),
    noRevG: (n) => lerp(lerp(n, 0.16, leak), 0.003, block),
    noRevH: (n) => lerp(lerp(n, 0.04, up), 0.01, fix),
    assist: (n) => lerp(n, 0.36, up),
    agent: (n) => lerp(n, 0.4, up),
    linesA: (n) => lerp(n, 0.2, up),
    linesG: (n) => lerp(n, 0.35, up),
    active: (n) => lerp(n, 1, up),
    defects: 1 + 0.9 * up * (1 - 0.7 * fix),
    builds: 1 + up,
    ciFailAdd: 0.07 * up * (1 - 0.7 * fix),
    ciP95: 1 + 0.5 * up * (1 - 0.6 * fix),
    afterAdd: 0.085 * up * (1 - 0.7 * fix),
    spread: 1 + 0.3 * up * (1 - 0.5 * fix),
    accept: 1 + 0.08 * up,
  };
}

/** Days into the pilot for day `d`, or null outside it. Once the scenario ends Payments stays in its settled state. */
function storyDay(sim: Pick<Sim, "story">, d: number): number | null {
  if (!sim.story || d <= sim.story.startDay) return null;
  return Math.min(SCENARIO_DAYS, d - sim.story.startDay);
}

/* Day records --------------------------------------------------------------------------------- */

interface Ctx {
  seed: number;
  epochMs: number;
  rollout: number;
  pulseAnchor: number;
  story: Story | null;
}

const isPulse = (ctx: Pick<Ctx, "pulseAnchor">, d: number) => (((d - ctx.pulseAnchor) % 30) + 30) % 30 === 0;

function makeDay(ctx: Ctx, team: number, d: number, prev: DayRec | undefined): DayRec {
  const T = TEAMS[team];
  const b = T.base;
  const r = dayRng(ctx.seed, team, d);
  const g = () => gauss(r);
  const wd = weekdayOf(ctx, d);
  const wf = wd === 6 ? 0.1 : wd === 0 ? 0.08 : 1;
  const walk = prev ? prev.walk.map((w) => 0.86 * w + 0.08 * g()) : [0.15 * g(), 0.15 * g(), 0.15 * g(), 0.15 * g()];
  const ramp = smooth((d - ctx.rollout) / 21);
  const agentRamp = smooth((d - ctx.rollout - 20) / 40);
  const s = team === PAYMENTS ? storyDay(ctx, d) : null;
  const sd = s === null ? null : storyDrivers(s);

  const deploysMean = b.deploys * wf * Math.exp(0.25 * walk[0]) * (1 + 0.08 * ramp) * (sd?.deploys ?? 1);
  const prsMean = T.size * b.prs * wf * (1 + 0.1 * ramp) * Math.exp(0.15 * walk[0]) * (sd?.prs ?? 1);
  const cfr = clamp(b.cfr * (1 + 0.06 * ramp) * Math.exp(0.22 * walk[2]) + (sd?.cfrAdd ?? 0), 0.005, 0.6);
  const reworkRate = clamp(b.rework * (1 + 0.05 * ramp) * Math.exp(0.22 * walk[2]) + (sd?.reworkAdd ?? 0), 0.003, 0.5);
  const assistN = clamp(b.assist * (0.22 + 0.78 * ramp) * Math.exp(0.1 * walk[3]), 0.02, 0.9);
  const agentN = b.agent * agentRamp * Math.exp(0.1 * walk[3]);
  const assist = sd ? sd.assist(assistN) : assistN;
  const agent = sd ? sd.agent(agentN) : agentN;
  const linesAN = b.linesA * (0.22 + 0.78 * ramp);
  const linesGN = b.linesG * agentRamp;
  const linesA = sd ? sd.linesA(linesAN) : linesAN;
  const linesG = sd ? sd.linesG(linesGN) : linesGN;
  const noRevG = sd ? sd.noRevG(b.noRevG) : b.noRevG;
  const noRevH = sd ? sd.noRevH(b.noRevH) : b.noRevH;

  // The story uses expected counts with the rounding carried day to day, so the scripted trend reads
  // cleanly through the weekly windows.
  const carry = [0, 0, 0, 0, 0];
  const prevCarry = sd ? (prev?.carry ?? carry) : carry;
  const diffuse = (exact: number, k: number, max: number) => {
    const x = exact + prevCarry[k];
    const n = Math.min(max, Math.max(0, Math.round(x)));
    carry[k] = x - n;
    return n;
  };
  const deploys = sd ? diffuse(deploysMean, 4, Infinity) : poisson(r, deploysMean);
  const failed = sd ? diffuse(deploys * cfr, 0, deploys) : binom(r, deploys, cfr);
  const rework = sd ? diffuse(deploys * reworkRate, 1, deploys) : binom(r, deploys, reworkRate);
  const prs = poisson(r, prsMean);
  const prsAgent = sd ? diffuse(prs * agent, 2, prs) : binom(r, prs, agent);
  const prsAssist = binom(r, prs - prsAgent, assist);
  const noRevAgent = sd ? diffuse(prsAgent * noRevG, 3, prsAgent) : binom(r, prsAgent, noRevG);
  const noRevHuman = binom(r, prs - prsAgent, noRevH);
  const lines = Math.round(prs * 130 * Math.exp(0.15 * g()));
  const lG = Math.round(lines * linesG);
  const lA = Math.round(lines * linesA);
  const defects = poisson(r, prs * b.defectRate * (sd?.defects ?? 1) * (1 + 0.04 * ramp));
  const builds = poisson(r, prs * b.buildsPerPr * (sd ? 1 + 0.25 * sd.up : 1) + 4);
  const buildsFailed = binom(r, builds, clamp(1 - b.ciSuccess + (sd?.ciFailAdd ?? 0), 0.005, 0.5));
  const commits = poisson(r, prs * 3.4);

  const jitter = () => Math.exp(0.12 * g());
  const lw = Math.exp(0.15 * walk[1]);
  const stages = [
    b.coding * (1 - 0.12 * ramp) * (sd?.coding ?? 1) * lw * jitter(),
    b.waiting * (1 + 0.08 * ramp) * (sd?.waiting ?? 1) * lw * jitter(),
    b.review * (sd?.review ?? 1) * jitter(),
    b.release * (sd?.release ?? 1) * jitter(),
  ];
  const seats = Math.round(T.size * (0.25 + 0.75 * smooth((d - ctx.rollout) / 5)));
  const activeN = b.active * (0.6 + 0.4 * ramp);
  const active = Math.min(seats, Math.round(seats * (sd ? sd.active(activeN) : activeN)));

  const out: DayRec = {
    team,
    day: d,
    c: [deploys, failed, rework, prs, prsAssist + prsAgent, prsAgent, noRevHuman, noRevAgent, Math.max(0, lines - lG - lA), lA, lG, defects, builds, buildsFailed, commits],
    lead: stages[0] + stages[1] + stages[2] + stages[3],
    stages,
    recover: b.recover * (sd?.recover ?? 1) * Math.exp(0.25 * g()),
    revMed: stages[1],
    revSpread: b.revSpread * (sd?.spread ?? 1),
    p50: b.ciP50 * (sd ? 1 + 0.15 * sd.up : 1) * Math.exp(0.05 * g()),
    p95: b.ciP95 * (sd?.ciP95 ?? 1) * Math.exp(0.08 * g()),
    afterHours: clamp(b.afterHours + (sd?.afterAdd ?? 0) + 0.01 * g(), 0.02, 0.4),
    seats,
    active,
    accept: b.accept * (sd?.accept ?? 1) * (1 + 0.04 * ramp),
    walk,
    carry,
  };
  if (isPulse(ctx, d)) {
    const k = sd ? sd.up * (1 - 0.5 * sd.fix) : 0;
    const gain = sd ? sd.up : 0;
    out.dx = [
      b.dx[0] + 3 * ramp + 7 * gain,
      b.dx[1] - 1 * ramp - 15 * k,
      b.dx[2] + 1 * ramp - 10 * k,
      b.dx[3] + 4 * ramp + 5 * gain,
      b.dx[4] + 2 * ramp - 6 * k,
    ].map((v) => clamp(v + 2.2 * g(), 20, 95));
  }
  return out;
}

/* Alerts ------------------------------------------------------------------------------------- */

function sumDays(days: DayRec[][], day0: number, team: number, from: number, to: number, field: number): number {
  let s = 0;
  for (let d = Math.max(from, day0); d < to; d++) s += days[team][d - day0]?.c[field] ?? 0;
  return s;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

/** Checks every team's rules over the seven full days before day `d`. Returns the alert log with openings and closings applied. */
function evaluate(days: DayRec[][], day0: number, d: number, log: AlertEntry[]): AlertEntry[] {
  if (d - day0 < 7) return log;
  const T = d * 24;
  let out = log;
  const open = new Map<string, AlertEntry>();
  for (const a of log) if (a.end === null) open.set(`${a.kind}:${a.team}`, a);
  const set = (team: number, kind: AlertKind, on: boolean, make: () => Omit<AlertEntry, "id" | "kind" | "team" | "start" | "end">) => {
    const cur = open.get(`${kind}:${team}`);
    if (on && !cur) {
      if (out === log) out = [...log];
      out.push({ id: `${kind}-${team}-${d}`, kind, team, start: T, end: null, ...make() });
    } else if (!on && cur) {
      if (out === log) out = [...log];
      out[out.indexOf(cur)] = { ...cur, end: T };
    }
  };
  for (let team = 0; team < TEAMS.length; team++) {
    const name = TEAMS[team].name;
    const dep = sumDays(days, day0, team, d - 7, d, F.deploys);
    const fail = sumDays(days, day0, team, d - 7, d, F.failed);
    const cfr = dep >= 12 ? fail / dep : 0;
    set(team, "cfr", cfr > 0.15 && fail >= 3, () => ({ status: "watch", title: `${name} change failure rate ${pct(cfr)}`, detail: `${fail} of ${dep} deploys failed in 7 days. Watch above 15%` }));

    if (d - day0 >= 28) {
      // Rising three weeks in a row, by a point or more each week, on enough deploys that it is not one bad day.
      const weeks = [0, 1, 2, 3].map((k) => ({
        n: sumDays(days, day0, team, d - 7 * (k + 1), d - 7 * k, F.deploys),
        rw: sumDays(days, day0, team, d - 7 * (k + 1), d - 7 * k, F.rework),
      }));
      const rates = weeks.map((w) => (w.n > 0 ? w.rw / w.n : 0));
      const volume = weeks.every((w) => w.n >= 10) && weeks.reduce((a, w) => a + w.rw, 0) >= 8;
      const rising = volume && rates[0] > rates[1] + 0.01 && rates[1] > rates[2] + 0.01 && rates[2] > rates[3] + 0.01 && rates[0] > 0.05;
      set(team, "rework", rising, () => ({ status: "watch", title: `${name} rework rising 3 weeks in a row`, detail: `Up from ${pct(rates[3])} to ${pct(rates[0])} of deploys` }));
    }

    const agentPrs = sumDays(days, day0, team, d - 7, d, F.prsAgent);
    const unreviewed = sumDays(days, day0, team, d - 7, d, F.noRevAgent);
    const share = agentPrs >= 15 && unreviewed >= 2 ? unreviewed / agentPrs : 0;
    set(team, "review", share > 0.05, () => ({
      status: "critical",
      title: `${name} agent PRs merged without review`,
      detail: `${unreviewed} of ${agentPrs} agent PRs in 7 days, ${pct(share)}. Limit 5%`,
    }));
  }
  return out;
}

/* Vulnerabilities ------------------------------------------------------------------------------ */

const VULN_TITLES = [
  "SQL injection in a report filter",
  "Token written to debug logs",
  "Outdated TLS library",
  "Path traversal in file upload",
  "Server-side request forgery in a URL fetcher",
  "Missing auth check on an admin route",
  "Prototype pollution in config merge",
  "Weak signature check on callbacks",
];

function vulnsFor(seed: number, d: number): Vuln[] {
  const r = dayRng(seed, 999, d);
  const n = poisson(r, 0.22);
  const out: Vuln[] = [];
  for (let k = 0; k < n; k++) {
    let pick = r() * ENGINEERS;
    let team = 0;
    for (; team < TEAMS.length - 1 && pick >= TEAMS[team].size; team++) pick -= TEAMS[team].size;
    if (team === PAYMENTS) team = 1 + Math.floor(r() * (TEAMS.length - 1));
    const opened = d * 24 + 8 + Math.floor(r() * 10);
    out.push({
      id: `v${d}-${k}`,
      team,
      repo: Math.floor(r() * TEAMS[team].repos.length),
      title: VULN_TITLES[Math.floor(r() * VULN_TITLES.length)],
      opened,
      fixed: opened + Math.max(6, Math.round(24 * 3 * Math.exp(0.55 * gauss(r)))),
    });
  }
  return out;
}

/* Build and step ------------------------------------------------------------------------------- */

function newDay(ctx: Ctx, days: DayRec[][], day0: number, d: number): DayRec[][] {
  return days.map((arr, team) => [...arr, makeDay(ctx, team, d, arr[d - day0 - 1])]);
}

function releaseMarker(d: number): Marker | null {
  return d % 28 === 12 ? { day: d, kind: "release", label: `Release ${30 + Math.floor(d / 28)}`, team: null } : null;
}

export function createSim(opts: { seed?: number; epochMs?: number; endT?: number; story?: boolean; firstRun?: boolean } = {}): Sim {
  const seed = opts.seed ?? SEED;
  const now = new Date();
  const epochMs = opts.epochMs ?? Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - (HISTORY_DAYS - 1) * DAY_MS;
  const t = opts.endT ?? (HISTORY_DAYS - 1) * 24 + 10;
  const today = Math.floor(t / 24);
  const day0 = today - (HISTORY_DAYS - 1);
  const rollout = HISTORY_DAYS - 1 - ROLLOUT_AGO;
  const story: Story | null = opts.story ? { startT: t, startDay: today, active: true } : null;
  // Monthly pulse surveys. In the scenario one lands in week four, when the strain shows.
  const pulseAnchor = story ? today + 24 : today + 9;
  const ctx: Ctx = { seed, epochMs, rollout, pulseAnchor, story };

  let days: DayRec[][] = TEAMS.map(() => []);
  let alerts: AlertEntry[] = [];
  const events: Marker[] = [];
  const vulns: Vuln[] = [];
  for (let d = day0; d <= today; d++) {
    days = d === day0 ? days.map((_, team) => [makeDay(ctx, team, d, undefined)]) : newDay(ctx, days, day0, d);
    alerts = evaluate(days, day0, d, alerts);
    const rel = releaseMarker(d);
    if (rel) events.push(rel);
    vulns.push(...vulnsFor(seed, d));
  }
  if (rollout - 50 >= day0) events.push({ day: rollout - 50, kind: "policy", label: "Branch protection on every repository", team: null });
  if (rollout >= day0) events.push({ day: rollout, kind: "rollout", label: "Coding assistant for every team", team: null });
  if (story) {
    events.push({ day: today, kind: "rollout", label: "Payments starts a coding agent pilot", team: PAYMENTS });
    const opened = (today + 15) * 24 + 14;
    vulns.push({ id: "v-story", team: PAYMENTS, repo: 2, title: "Unsafe deserialisation in the webhook parser, from an unreviewed agent PR", opened, fixed: (today + 30) * 24 + 11 });
  }
  if (opts.firstRun) {
    const team = TEAMS.findIndex((x) => x.name === "Identity");
    vulns.push({ id: "v-first", team, repo: 1, title: "Session token kept after a password reset", opened: t - 6 * 24 - 3, fixed: t + 64 });
  }
  events.sort((a, b) => a.day - b.day);
  return { id: nextId++, seed, epochMs, t, day0, days, events, vulns, alerts, pulseAnchor, rollout, story, rev: 0 };
}

function advance(s: Sim, target: number): Sim {
  if (target <= s.t) return s;
  const ctx: Ctx = s;
  let { days, day0, alerts, events, vulns } = s;
  for (let h = s.t + 1; h <= target; h++) {
    if (h % 24 !== 0) continue;
    const d = h / 24;
    days = newDay(ctx, days, day0, d);
    if (days[0].length > MAX_DAYS) {
      days = days.map((arr) => arr.slice(1));
      day0++;
      events = events.filter((e) => e.day >= day0);
      vulns = vulns.filter((v) => v.fixed >= day0 * 24);
      alerts = alerts.filter((a) => a.end === null || a.end >= day0 * 24);
    }
    alerts = evaluate(days, day0, d, alerts);
    const rel = releaseMarker(d);
    if (rel) events = [...events, rel];
    if (s.story && d === s.story.startDay + POLICY_DAY) {
      events = [...events, { day: d, kind: "policy", label: "Agent PRs need a human approval", team: PAYMENTS }];
    }
    const fresh = vulnsFor(s.seed, d);
    if (fresh.length) vulns = [...vulns, ...fresh];
  }
  return { ...s, t: target, days, day0, alerts, events, vulns, rev: s.rev + 1 };
}

/**
 * One tick. Normally one simulated hour. While the scenario plays, the clock follows the scenario's
 * elapsed seconds so 45 days pass in 90 seconds whatever the frame rate.
 */
export function stepSim(s: Sim, elapsed: number | null): Sim {
  if (s.story?.active) {
    const end = s.story.startT + SCENARIO_HOURS;
    if (elapsed === null) return advance({ ...s, story: { ...s.story, active: false } }, Math.max(s.t + 1, Math.min(end, s.t + 12)));
    const target = Math.min(end, s.story.startT + Math.round((elapsed / SCENARIO_S) * SCENARIO_HOURS));
    return advance(s, target);
  }
  return advance(s, s.t + 1);
}

/** Scenario day at time `t`, or null when no scenario is running. */
export function storyClock(s: Sim, t: number): number | null {
  if (!s.story) return null;
  const x = (t - s.story.startT) / 24;
  return x < 0 ? null : x;
}

export const acceptBase = ACCEPT;
