/**
 * Everything the panels show, computed from the model at a moment in time for a scope
 * (the organisation, a group, a team or one repository). Pure functions, no React.
 */
import {
  acceptBase,
  COMPANY,
  COMPONENTS,
  ENGINEERS,
  F,
  FIELDS,
  GROUPS,
  hash01,
  LANGS,
  rec,
  TEAMS,
  weekdayOf,
  type AlertEntry,
  type DayRec,
  type Sim,
} from "@/components/dashboards/EngineeringProductivity.sim";

export type Scope = { kind: "org" } | { kind: "group"; group: number } | { kind: "team"; team: number } | { kind: "repo"; team: number; repo: number };
export type Range = "live" | "1h" | "24h" | "replay";

export const ORG: Scope = { kind: "org" };

export interface Part {
  team: number;
  w: number;
  lead: number;
  cfr: number;
  ai: number;
}

const whole = (team: number): Part => ({ team, w: 1, lead: 1, cfr: 1, ai: 1 });

function partsOf(scope: Scope): Part[] {
  switch (scope.kind) {
    case "org":
      return TEAMS.map((t) => whole(t.index));
    case "group":
      return GROUPS[scope.group].teams.map(whole);
    case "team":
      return [whole(scope.team)];
    case "repo": {
      const r = TEAMS[scope.team].repos[scope.repo];
      return [{ team: scope.team, w: r.share, lead: r.leadMult, cfr: r.cfrMult, ai: r.aiMult }];
    }
  }
}

export function scopeKey(scope: Scope): string {
  switch (scope.kind) {
    case "org":
      return "org";
    case "group":
      return `g${scope.group}`;
    case "team":
      return `t${scope.team}`;
    case "repo":
      return `r${scope.team}.${scope.repo}`;
  }
}

export function scopeName(scope: Scope): string {
  switch (scope.kind) {
    case "org":
      return COMPANY;
    case "group":
      return GROUPS[scope.group].name;
    case "team":
      return TEAMS[scope.team].name;
    case "repo":
      return TEAMS[scope.team].repos[scope.repo].name;
  }
}

export function engineersOf(scope: Scope): number {
  if (scope.kind === "org") return ENGINEERS;
  if (scope.kind === "group") return GROUPS[scope.group].teams.reduce((a, t) => a + TEAMS[t].size, 0);
  return TEAMS[scope.team].size;
}

const teamsOf = (scope: Scope) => partsOf(scope).map((p) => p.team);

/* Hours of the day ---------------------------------------------------------------------------- */

const WORK = [0.6, 0.9, 1, 1, 0.7, 0.9, 1, 1, 0.95, 0.8, 0.5];
const OFF = [0.08, 0.04, 0.03, 0.02, 0.02, 0.04, 0.1, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.4, 0.35, 0.25, 0.15];
const WEEKEND = [0.05, 0.03, 0.02, 0.02, 0.02, 0.03, 0.05, 0.1, 0.3, 0.6, 0.8, 0.9, 0.9, 0.9, 0.9, 0.8, 0.8, 0.7, 0.6, 0.6, 0.5, 0.4, 0.2, 0.1];
const WORK_SUM = WORK.reduce((a, b) => a + b, 0);
const OFF_SUM = OFF.reduce((a, b) => a + b, 0);

const afterHours = (weekday: number, hour: number) => weekday === 0 || weekday === 6 || hour < 8 || hour > 18;

interface HourCache {
  w: Float64Array;
  cum: Float64Array;
}
const hourCache = new WeakMap<DayRec, HourCache>();

/** How the day's activity spreads over its 24 hours, and the counts that fall in each hour. Cached per record. */
function hoursOf(sim: Sim, r: DayRec): HourCache {
  const hit = hourCache.get(r);
  if (hit) return hit;
  const wd = weekdayOf(sim, r.day);
  const w = new Float64Array(24);
  let sum = 0;
  for (let h = 0; h < 24; h++) {
    const base = wd === 0 || wd === 6 ? WEEKEND[h] : h >= 8 && h <= 18 ? (WORK[h - 8] / WORK_SUM) * (1 - r.afterHours) : (OFF[h] / OFF_SUM) * r.afterHours;
    w[h] = base * (0.7 + 0.6 * hash01(sim.seed, r.team, r.day, h));
    sum += w[h];
  }
  for (let h = 0; h < 24; h++) w[h] /= sum;
  const cum = new Float64Array(FIELDS * 25);
  // Systematic sampling from a random start: each count lands in an hour with the hour's share of
  // probability, so a team's one failed deploy of the day is not always placed at noon.
  for (let f = 0; f < FIELDS; f++) {
    const u = hash01(sim.seed, r.team * 31 + f, r.day, 99);
    let acc = 0;
    for (let h = 0; h < 24; h++) {
      acc += w[h];
      cum[f * 25 + h + 1] = h === 23 ? r.c[f] : Math.min(r.c[f], Math.floor(r.c[f] * acc + u));
    }
  }
  const out = { w, cum };
  hourCache.set(r, out);
  return out;
}

/* Windows ---------------------------------------------------------------------------------------- */

export interface Agg {
  c: number[];
  leadW: number;
  stagesW: number[];
  recoverW: number;
  revW: number;
  p50W: number;
  p95W: number;
  seats: number;
  active: number;
  hours: number;
}

const emptyAgg = (): Agg => ({ c: new Array(FIELDS).fill(0), leadW: 0, stagesW: [0, 0, 0, 0], recoverW: 0, revW: 0, p50W: 0, p95W: 0, seats: 0, active: 0, hours: 0 });

function scaled(v: number[], p: Part): number[] {
  const o = v.map((x) => x * p.w);
  if (p.cfr !== 1) {
    o[F.failed] = Math.min(o[F.deploys], o[F.failed] * p.cfr);
    o[F.rework] = Math.min(o[F.deploys], o[F.rework] * p.cfr);
    o[F.defects] *= p.cfr;
  }
  if (p.ai !== 1) {
    o[F.prsAi] = Math.min(o[F.prs], o[F.prsAi] * p.ai);
    o[F.prsAgent] = Math.min(o[F.prsAi], o[F.prsAgent] * p.ai);
    const ai = o[F.linesA] + o[F.linesG];
    const total = ai + o[F.linesH];
    const next = Math.min(total, ai * p.ai);
    if (ai > 0) {
      o[F.linesA] *= next / ai;
      o[F.linesG] *= next / ai;
      o[F.linesH] = total - next;
    }
  }
  return o;
}

function addTo(agg: Agg, r: DayRec, p: Part, raw: number[]) {
  const v = scaled(raw, p);
  for (let i = 0; i < FIELDS; i++) agg.c[i] += v[i];
  agg.leadW += r.lead * p.lead * v[F.deploys];
  for (let k = 0; k < 4; k++) agg.stagesW[k] += r.stages[k] * p.lead * v[F.deploys];
  agg.recoverW += r.recover * Math.sqrt(p.lead) * v[F.failed];
  agg.revW += r.revMed * p.lead * v[F.prs];
  agg.p50W += r.p50 * v[F.builds];
  agg.p95W += r.p95 * v[F.builds];
}

const partial = (sim: Sim, r: DayRec, a: number, b: number) => {
  const { cum } = hoursOf(sim, r);
  const v = new Array<number>(FIELDS);
  for (let f = 0; f < FIELDS; f++) v[f] = cum[f * 25 + b] - cum[f * 25 + a];
  return v;
};

/** Sums every count over the hours [from, to) for the scope. */
function windowAgg(sim: Sim, parts: Part[], from: number, to: number): Agg {
  const agg = emptyAgg();
  const lo = Math.max(from, sim.day0 * 24);
  agg.hours = Math.max(0, to - lo);
  if (to <= lo) return agg;
  const d0 = Math.floor(lo / 24);
  const d1 = Math.floor((to - 1) / 24);
  for (const p of parts) {
    for (let d = d0; d <= d1; d++) {
      const r = rec(sim, p.team, d);
      if (!r) continue;
      const a = Math.max(lo, d * 24) - d * 24;
      const b = Math.min(to, d * 24 + 24) - d * 24;
      addTo(agg, r, p, a === 0 && b === 24 ? r.c : partial(sim, r, a, b));
    }
    // People, not code: seats and active users come from the team's latest day.
    const last = rec(sim, p.team, d1);
    if (last) {
      agg.seats += last.seats;
      const span = to - lo;
      const wd = weekdayOf(sim, d1);
      const share =
        span >= 168 ? 1 : span >= 24 ? (wd === 0 || wd === 6 ? 0.2 : 0.8) : Math.min(0.9, 6 * hoursOf(sim, last).w[(to - 1) % 24]);
      agg.active += last.active * share;
    }
  }
  return agg;
}

export interface Metrics {
  hours: number;
  deploys: number;
  perDay: number;
  lead: number | null;
  stages: number[] | null;
  cfr: number | null;
  recover: number | null;
  rework: number | null;
  prs: number;
  aiShare: number | null;
  agentPrs: number;
  noRevHuman: number | null;
  noRevAgent: number | null;
  lines: number[];
  defects: number;
  builds: number;
  success: number | null;
  p50: number | null;
  p95: number | null;
  review: number | null;
  seats: number;
  active: number;
}

function metricsOf(a: Agg): Metrics {
  const dep = a.c[F.deploys];
  const prs = a.c[F.prs];
  const agent = a.c[F.prsAgent];
  const human = prs - agent;
  const failed = a.c[F.failed];
  const builds = a.c[F.builds];
  return {
    hours: a.hours,
    deploys: dep,
    perDay: a.hours > 0 ? (dep / a.hours) * 24 : 0,
    lead: dep > 0.5 ? a.leadW / dep : null,
    stages: dep > 0.5 ? a.stagesW.map((s) => s / dep) : null,
    cfr: dep > 0.5 ? Math.min(1, failed / dep) : null,
    recover: failed > 0.3 ? a.recoverW / failed : null,
    rework: dep > 0.5 ? Math.min(1, a.c[F.rework] / dep) : null,
    prs,
    aiShare: prs > 0.5 ? Math.min(1, a.c[F.prsAi] / prs) : null,
    agentPrs: agent,
    noRevHuman: human > 0.5 ? a.c[F.noRevHuman] / human : null,
    noRevAgent: agent > 0.5 ? Math.min(1, a.c[F.noRevAgent] / agent) : null,
    lines: [a.c[F.linesH], a.c[F.linesA], a.c[F.linesG]],
    defects: a.c[F.defects],
    builds,
    success: builds > 0.5 ? 1 - Math.min(builds, a.c[F.buildsFailed]) / builds : null,
    p50: builds > 0.5 ? a.p50W / builds : null,
    p95: builds > 0.5 ? a.p95W / builds : null,
    review: prs > 0.5 ? a.revW / prs : null,
    seats: a.seats,
    active: Math.round(a.active),
  };
}

export const metricsAt = (sim: Sim, scope: Scope, from: number, to: number) => metricsOf(windowAgg(sim, partsOf(scope), from, to));

/* Header KPIs --------------------------------------------------------------------------------- */

const WINDOW: Record<Range, number> = { live: 168, replay: 168, "24h": 24, "1h": 1 };
const SPARK: Record<Range, { n: number; step: number }> = {
  live: { n: 30, step: 24 },
  replay: { n: 30, step: 24 },
  "24h": { n: 14, step: 24 },
  "1h": { n: 24, step: 1 },
};

export interface KpiPoint {
  m: Metrics;
  vulns: number;
  aged: number;
}

function vulnCount(sim: Sim, scope: Scope, t: number): { open: number; aged: number } {
  const teams = new Set(teamsOf(scope));
  let open = 0;
  let aged = 0;
  for (const v of sim.vulns) {
    if (!teams.has(v.team) || (scope.kind === "repo" && v.repo !== scope.repo)) continue;
    if (v.opened <= t && v.fixed > t) {
      open++;
      if (t - v.opened > 168) aged++;
    }
  }
  return { open, aged };
}

function point(sim: Sim, parts: Part[], scope: Scope, len: number, end: number): KpiPoint {
  const v = vulnCount(sim, scope, end);
  return { m: metricsOf(windowAgg(sim, parts, end - len, end)), vulns: v.open, aged: v.aged };
}

export function kpiSeries(sim: Sim, scope: Scope, range: Range, t: number): { now: KpiPoint; prev: KpiPoint; spark: KpiPoint[] } {
  const parts = partsOf(scope);
  const len = WINDOW[range];
  const { n, step } = SPARK[range];
  const spark: KpiPoint[] = [];
  const first = sim.day0 * 24 + len;
  for (let k = n - 1; k >= 0; k--) {
    const end = t - k * step;
    if (end >= first) spark.push(point(sim, parts, scope, len, end));
  }
  const now = spark[spark.length - 1] ?? point(sim, parts, scope, len, t);
  const prevEnd = Math.max(first, t - len);
  return { now, prev: point(sim, parts, scope, len, prevEnd), spark };
}

/** The rework rule, as the model checks it for teams: the weekly rate rose three weeks running on real volume. */
export function reworkRising(sim: Sim, scope: Scope, t: number): boolean {
  const parts = partsOf(scope);
  if (t - 4 * 168 < sim.day0 * 24) return false;
  const w = [0, 1, 2, 3].map((k) => metricsOf(windowAgg(sim, parts, t - 168 * (k + 1), t - 168 * k)));
  const r = w.map((m) => m.rework ?? 0);
  const reworks = w.reduce((a, m) => a + (m.rework ?? 0) * m.deploys, 0);
  return w.every((m) => m.deploys >= 10) && reworks >= 7.5 && r[0] > r[1] + 0.01 && r[1] > r[2] + 0.01 && r[2] > r[3] + 0.01 && r[0] > 0.05;
}

/* DORA bands -------------------------------------------------------------------------------------- */

export const BAND_NAMES = ["Low", "Medium", "High", "Elite"];
export type Band = 0 | 1 | 2 | 3;

export const DORA = [
  { key: "deploys", label: "Deploys", short: "Deploy", tiny: "Dep" },
  { key: "lead", label: "Lead time", short: "Lead", tiny: "Lead" },
  { key: "cfr", label: "Change failure", short: "CFR", tiny: "CFR" },
  { key: "recover", label: "Recovery", short: "Recover", tiny: "Rec" },
  { key: "rework", label: "Rework", short: "Rework", tiny: "Rew" },
] as const;

function bandsOf(m: Metrics): (Band | null)[] {
  const b = (v: number | null, steps: number[], lowerIsBetter: boolean): Band | null => {
    if (v === null) return null;
    if (lowerIsBetter) return (v <= steps[0] ? 3 : v <= steps[1] ? 2 : v <= steps[2] ? 1 : 0) as Band;
    return (v >= steps[0] ? 3 : v >= steps[1] ? 2 : v >= steps[2] ? 1 : 0) as Band;
  };
  return [
    m.deploys > 0 ? b(m.perDay, [1, 1 / 7, 1 / 30], false) : 0,
    b(m.lead, [24, 168, 720], true),
    b(m.cfr, [0.05, 0.1, 0.15], true),
    b(m.recover, [1, 24, 168], true),
    b(m.rework, [0.02, 0.05, 0.08], true),
  ];
}

/* Children of a scope ------------------------------------------------------------------------- */

export interface Child {
  key: string;
  label: string;
  scope: Scope;
  /** The child that is the current scope, marked in charts. */
  current: boolean;
  /** Group name, shown in tooltips at organisation level. */
  context?: string;
}

const teamChild = (t: number, cur: Scope): Child => ({
  key: `t${t}`,
  label: TEAMS[t].name,
  scope: { kind: "team", team: t },
  current: cur.kind === "team" && cur.team === t,
  context: GROUPS[TEAMS[t].group].name,
});
const repoChildren = (team: number, cur: Scope): Child[] =>
  TEAMS[team].repos.map((r, i) => ({ key: `r${team}.${i}`, label: r.name, scope: { kind: "repo", team, repo: i }, current: cur.kind === "repo" && cur.repo === i, context: TEAMS[team].name }));

/** Rows of the DORA grid: every team at organisation level, then one level down. */
function gridChildren(scope: Scope): Child[] {
  if (scope.kind === "org") return TEAMS.map((t) => teamChild(t.index, scope));
  if (scope.kind === "group") return GROUPS[scope.group].teams.map((t) => teamChild(t, scope));
  return repoChildren(scope.team, scope);
}

/** Bars of the per-team panels: groups at organisation level, then one level down. */
function splitChildren(scope: Scope): Child[] {
  if (scope.kind === "org") return GROUPS.map((g) => ({ key: `g${g.index}`, label: g.name, scope: { kind: "group", group: g.index }, current: false }));
  if (scope.kind === "group") return GROUPS[scope.group].teams.map((t) => teamChild(t, scope));
  return repoChildren(scope.team, scope);
}

export const splitWord = (scope: Scope) => (scope.kind === "org" ? "By group" : scope.kind === "group" ? "By team" : "By repository");

export function gridRows(sim: Sim, scope: Scope, t: number) {
  return gridChildren(scope).map((c) => {
    const m = metricsAt(sim, c.scope, t - 168, t);
    return { child: c, m, bands: bandsOf(m) };
  });
}

/* PR cycle, review load, AI share of code ---------------------------------------------------------- */

export function cycleRows(sim: Sim, scope: Scope, t: number) {
  return splitChildren(scope).map((c) => ({ child: c, m: metricsAt(sim, c.scope, t - 168, t) }));
}

function lognormal(r: () => number, median: number, sigma: number): number {
  const u = Math.max(1e-9, r());
  const g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  return median * Math.exp(sigma * g);
}

/** Time to first review for a sample of PRs merged in the last seven days, per child. */
export function reviewRows(sim: Sim, scope: Scope, t: number) {
  return splitChildren(scope).map((c, ci) => {
    const parts = partsOf(c.scope);
    const per = Math.max(5, Math.round(44 / parts.length));
    const samples: number[] = [];
    for (const p of parts) {
      const a = windowAgg(sim, [p], t - 168, t);
      const m = metricsOf(a);
      const r = rec(sim, p.team, Math.floor((t - 1) / 24));
      if (m.review === null || !r) continue;
      let s = Math.floor(hash01(sim.seed, p.team, t, ci) * 4294967296);
      const next = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let x = Math.imul(s ^ (s >>> 15), 1 | s);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
      for (let k = 0; k < per; k++) samples.push(Math.min(m.review * 2.6, lognormal(next, m.review * 0.85, r.revSpread * 0.7)));
    }
    return { child: c, samples };
  });
}

export function shareRows(sim: Sim, scope: Scope, t: number) {
  return splitChildren(scope).map((c) => {
    const m = metricsAt(sim, c.scope, t - 168, t);
    const total = m.lines[0] + m.lines[1] + m.lines[2];
    return { child: c, lines: m.lines, ai: total > 0 ? (m.lines[1] + m.lines[2]) / total : 0 };
  });
}

/* AI adoption ---------------------------------------------------------------------------------- */

export function adoption(sim: Sim, scope: Scope, t: number) {
  const d = Math.floor((t - 1) / 24);
  let seats = 0;
  let active = 0;
  const num = LANGS.map(() => 0);
  const den = LANGS.map(() => 0);
  for (const team of teamsOf(scope)) {
    const r = rec(sim, team, d);
    if (!r) continue;
    seats += r.seats;
    active += r.active;
    TEAMS[team].langs.forEach((w, l) => {
      if (w <= 0) return;
      num[l] += w * r.active * r.accept;
      den[l] += w * r.active;
    });
  }
  const accept = LANGS.map((name, l) => ({ name, rate: den[l] > 0 ? acceptBase[l] * (num[l] / den[l]) * (0.97 + 0.06 * hash01(sim.seed, l, d, 3)) : null }));
  return { seats, active, engineers: engineersOf(scope), accept };
}

/* AI against outcomes -------------------------------------------------------------------------- */

export interface Bubble {
  team: number;
  x: number;
  y: number;
  z: number;
  cfr: number;
  current: boolean;
}

function bubbleTeams(scope: Scope): number[] {
  if (scope.kind === "org") return TEAMS.map((t) => t.index);
  if (scope.kind === "group") return GROUPS[scope.group].teams;
  return GROUPS[TEAMS[scope.team].group].teams;
}

export function bubbles(sim: Sim, scope: Scope, t: number): { points: Bubble[]; fit: { a: number; b: number } | null } {
  const points: Bubble[] = [];
  for (const team of bubbleTeams(scope)) {
    const m = metricsAt(sim, { kind: "team", team }, t - 168, t);
    if (m.aiShare === null || m.lead === null) continue;
    points.push({ team, x: m.aiShare * 100, y: m.lead, z: m.prs, cfr: (m.cfr ?? 0) * 100, current: scope.kind !== "org" && scope.kind !== "group" && scope.team === team });
  }
  if (points.length < 3) return { points, fit: null };
  const n = points.length;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const my = points.reduce((a, p) => a + p.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
  }
  const b = sxx > 0 ? sxy / sxx : 0;
  return { points, fit: { a: my - b * mx, b } };
}

/* Review safety net ------------------------------------------------------------------------------ */

/** Daily points, each the share over the seven days to that day, for the last eight weeks. */
export function safetySeries(sim: Sim, scope: Scope, t: number) {
  const parts = partsOf(scope);
  const end = Math.floor(t / 24) - 1;
  const days = 56;
  const from = Math.max(sim.day0 + 6, end - days + 1);
  const out: { day: number; human: number | null; agent: number | null }[] = [];
  for (let d = from; d <= end; d++) {
    const m = metricsOf(windowAgg(sim, parts, (d - 6) * 24, (d + 1) * 24));
    out.push({ day: d, human: m.noRevHuman === null ? null : m.noRevHuman * 100, agent: m.noRevAgent === null ? null : m.noRevAgent * 100 });
  }
  return out;
}

/* Defects ------------------------------------------------------------------------------------------- */

export function defectsByComponent(sim: Sim, scope: Scope, t: number) {
  const counts = COMPONENTS.map(() => 0);
  const end = Math.floor(t / 24);
  for (const p of partsOf(scope)) {
    const comps = TEAMS[p.team].comps;
    for (let d = end - 28; d < end; d++) {
      const r = rec(sim, p.team, d);
      if (!r || r.c[F.defects] === 0) continue;
      const ws = comps.map(([c, w]) => w * (0.6 + 0.8 * hash01(sim.seed, p.team, d, c)));
      const sum = ws.reduce((a, b) => a + b, 0);
      comps.forEach(([c], i) => {
        counts[c] += (r.c[F.defects] * p.w * p.cfr * ws[i]) / sum;
      });
    }
  }
  return COMPONENTS.map((name, i) => ({ name, count: Math.round(counts[i]) })).filter((x) => x.count > 0);
}

/* CI health ------------------------------------------------------------------------------------------ */

const CI_SPEC: Record<Range, { n: number; mins: number }> = {
  live: { n: 24, mins: 15 },
  "1h": { n: 12, mins: 5 },
  "24h": { n: 24, mins: 60 },
  replay: { n: 24, mins: 60 },
};

export interface CiBucket {
  start: number;
  builds: number;
  success: number | null;
  p50: number | null;
  p95: number | null;
}

export function ciBuckets(sim: Sim, scope: Scope, range: Range, t: number): CiBucket[] {
  const { n, mins } = CI_SPEC[range];
  const parts = partsOf(scope);
  const end = t * 60;
  const out: CiBucket[] = [];
  for (let k = n; k >= 1; k--) {
    const start = end - k * mins;
    let builds = 0;
    let failed = 0;
    let p50 = 0;
    let p95 = 0;
    for (const p of parts) {
      // A 60-minute bucket is one hour; shorter buckets split their hour evenly.
      const hour = Math.floor(start / 60);
      const r = rec(sim, p.team, Math.floor(hour / 24));
      if (!r) continue;
      const w = hoursOf(sim, r).w[hour % 24];
      const load = Math.min(1.6, w * 24 * 0.6);
      const h1 = hash01(sim.seed, p.team, start, 5);
      const h2 = hash01(sim.seed, p.team, start, 6);
      const b = r.c[F.builds] * w * (mins / 60) * p.w * (0.8 + 0.4 * h1);
      builds += b;
      failed += b * (r.c[F.builds] > 0 ? r.c[F.buildsFailed] / r.c[F.builds] : 0) * (0.4 + 1.2 * h2);
      p50 += b * r.p50 * (0.92 + 0.18 * load + 0.1 * h2);
      p95 += b * r.p95 * (0.86 + 0.35 * load + 0.25 * h1);
    }
    // Every team runs nightly builds, so a bucket is only empty before the history starts.
    out.push({
      start,
      builds,
      success: builds > 0 ? Math.max(0, 1 - failed / builds) : null,
      p50: builds > 0 ? p50 / builds : null,
      p95: builds > 0 ? p95 / builds : null,
    });
  }
  return out;
}

/* Commit rhythm -------------------------------------------------------------------------------------- */

/** Commits by weekday (Monday first) and hour over the four full weeks before today. */
export function rhythm(sim: Sim, scope: Scope, t: number) {
  const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const today = Math.floor(t / 24);
  let after = 0;
  let total = 0;
  let prevAfter = 0;
  let prevTotal = 0;
  for (const p of partsOf(scope)) {
    for (let d = today - 56; d < today; d++) {
      const r = rec(sim, p.team, d);
      if (!r) continue;
      const { cum } = hoursOf(sim, r);
      const wd = weekdayOf(sim, d);
      const row = (wd + 6) % 7;
      const recent = d >= today - 28;
      for (let h = 0; h < 24; h++) {
        const c = (cum[F.commits * 25 + h + 1] - cum[F.commits * 25 + h]) * p.w;
        const off = afterHours(wd, h);
        if (recent) {
          grid[row][h] += c;
          total += c;
          if (off) after += c;
        } else {
          prevTotal += c;
          if (off) prevAfter += c;
        }
      }
    }
  }
  return { grid, share: total > 0 ? after / total : 0, prevShare: prevTotal > 0 ? prevAfter / prevTotal : null, total };
}

/* Developer experience ------------------------------------------------------------------------------- */

export function pulses(sim: Sim, scope: Scope, t: number) {
  const today = Math.floor((t - 1) / 24);
  const teams = teamsOf(scope);
  const found: { day: number; scores: number[] }[] = [];
  for (let d = today; d >= sim.day0 && found.length < 2; d--) {
    const first = rec(sim, teams[0], d);
    if (!first?.dx) continue;
    const sum = [0, 0, 0, 0, 0];
    let w = 0;
    for (const team of teams) {
      const r = rec(sim, team, d);
      if (!r?.dx) continue;
      r.dx.forEach((v, k) => (sum[k] += v * TEAMS[team].size));
      w += TEAMS[team].size;
    }
    found.push({ day: d, scores: sum.map((s) => s / w) });
  }
  return { current: found[0] ?? null, previous: found[1] ?? null };
}

/* Hero ------------------------------------------------------------------------------------------------ */

export const HERO_DAYS = 182;

export type HeroRow = [string, number | null, number | null, number | null, number | null, number | null];

/** Rolling seven-day DORA values at the end of each day from `from` to `to`. */
export function heroRows(sim: Sim, scope: Scope, from: number, to: number, iso: (day: number) => string): HeroRow[] {
  const parts = partsOf(scope);
  const rows: HeroRow[] = [];
  const r1 = (v: number | null, k = 1) => (v === null ? null : Math.round(v * 10 ** k) / 10 ** k);
  for (let d = Math.max(from, sim.day0 + 6); d <= to; d++) {
    const m = metricsOf(windowAgg(sim, parts, (d - 6) * 24, (d + 1) * 24));
    rows.push([iso(d), r1(m.perDay, 2), r1(m.lead), m.cfr === null ? null : r1(m.cfr * 100), r1(m.recover, 2), m.rework === null ? null : r1(m.rework * 100)]);
  }
  return rows;
}

/** The last day whose numbers are complete at time `t`. */
export const completeDay = (t: number) => Math.floor(t / 24) - 1;

/* Before and after ------------------------------------------------------------------------------------- */

export function compare(sim: Sim, scope: Scope, rollout: number, t: number) {
  const today = Math.floor(t / 24);
  if (rollout - 28 < sim.day0 || today - rollout < 7) return null;
  const parts = partsOf(scope);
  const afterFrom = Math.max(rollout, today - 28);
  return {
    before: { from: rollout - 28, to: rollout - 1, m: metricsOf(windowAgg(sim, parts, (rollout - 28) * 24, rollout * 24)) },
    after: { from: afterFrom, to: today - 1, m: metricsOf(windowAgg(sim, parts, afterFrom * 24, today * 24)) },
  };
}

/* Alerts --------------------------------------------------------------------------------------------- */

export interface RailItem {
  id: string;
  status: "watch" | "critical" | "normal";
  start: number;
  end: number | null;
  title: string;
  detail: string;
  team: number;
}

export function alertsAt(sim: Sim, t: number): { open: RailItem[]; resolved: RailItem[] } {
  const open: RailItem[] = [];
  const resolved: RailItem[] = [];
  const push = (a: Omit<RailItem, "status"> & { status: "watch" | "critical" }) => {
    if (a.start > t) return;
    if (a.end === null || a.end > t) open.push({ ...a, end: null });
    else if (t - a.end <= 72) resolved.push({ ...a, status: "normal", id: `${a.id}-ok`, title: `Resolved: ${a.title}` });
  };
  for (const a of sim.alerts as AlertEntry[]) push({ id: a.id, status: a.status, start: a.start, end: a.end, title: a.title, detail: a.detail, team: a.team });
  for (const v of sim.vulns) {
    if (v.fixed - v.opened <= 168) continue;
    const repo = TEAMS[v.team].repos[v.repo].name;
    const days = Math.floor((Math.min(t, v.fixed) - v.opened) / 24);
    push({
      id: `vuln-${v.id}`,
      status: "critical",
      start: v.opened + 168,
      end: v.fixed,
      title: v.fixed <= t ? `Critical vulnerability fixed after ${days} days` : `Critical vulnerability open ${days} days`,
      detail: `${repo}. ${v.title}`,
      team: v.team,
    });
  }
  const rank = (s: RailItem["status"]) => (s === "critical" ? 0 : s === "watch" ? 1 : 2);
  open.sort((a, b) => rank(a.status) - rank(b.status) || b.start - a.start);
  resolved.sort((a, b) => (b.end ?? 0) - (a.end ?? 0));
  return { open, resolved };
}

