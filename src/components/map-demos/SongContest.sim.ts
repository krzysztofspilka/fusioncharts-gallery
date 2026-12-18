/**
 * The vote model for the song contest. Pure and seeded: every country ranks the 25 acts twice,
 * once as a professional jury and once as a televote, and hands out 12, 10 and 8 to 1 points.
 * The juries announce one country at a time, then the televote totals are revealed from the
 * lowest to the highest. Everything is computed once; the page only reads it.
 */
import { rng } from "@/lib/data";
import { ACTS, COUNTRIES, idx, TIES, type Act } from "./SongContest.data";

const POINTS = [12, 10, 8, 7, 6, 5, 4, 3, 2, 1] as const;
/** Points one country gives in one set. */
const SET_TOTAL = 58;

/**
 * The seed and the size of the noise were picked so the evening tells the scripted story:
 * France leads by 41 after the juries, and Finland, the televote favourite, overtakes on the last reveal.
 */
const SEED = 6765;
const NOISE_JURY = 0.19;
const NOISE_TELE = 0.13;

export type Kind = "jury" | "tele";
export type View = "both" | Kind;

export const N = COUNTRIES.length;
/** Country index of each act, in running order. */
export const FINALISTS: number[] = ACTS.map((a) => idx(a.code));
export const IS_FINALIST: boolean[] = COUNTRIES.map((_, i) => FINALISTS.includes(i));
export const ACT_OF: (Act | null)[] = COUNTRIES.map((c) => ACTS.find((a) => a.code === c.code) ?? null);
const RUNNING: number[] = COUNTRIES.map((_, i) => FINALISTS.indexOf(i));

type Step = { kind: "start" } | { kind: "jury"; voter: number } | { kind: "break" } | { kind: "tele"; finalist: number } | { kind: "final" };

export interface Contest {
  /** points[kind][voter][receiver]. */
  jury: number[][];
  tele: number[][];
  /** Every step of the evening: the start, 38 jury announcements, the jury result, 25 televote reveals and the winner. */
  steps: Step[];
  /** At each step, the points each country has from the juries and from the televote so far. */
  juryAt: number[][];
  teleAt: number[][];
  /** Step at which each voter's jury points were announced, and each finalist's televote total revealed. */
  juryStep: number[];
  teleStep: number[];
  /** Totals at the end. */
  juryTotal: number[];
  teleTotal: number[];
  /** The step between the juries and the televote, and the final reveal. */
  juryEnd: number;
  lastReveal: number;
  winner: number;
  /** The jury leader, overtaken on the last reveal. */
  juryLeader: number;
}

function gauss(r: () => number): number {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** One country's points for one set: its ten favourite acts, never its own. */
function rank(voter: number, kind: Kind, r: () => number, tie: Map<string, [number, number]>): number[] {
  const out = new Array<number>(N).fill(0);
  const scored: { f: number; s: number }[] = [];
  for (const f of FINALISTS) {
    if (f === voter) continue;
    const act = ACT_OF[f] as Act;
    const same = COUNTRIES[f].bloc === COUNTRIES[voter].bloc;
    const t = tie.get(`${COUNTRIES[voter].code}>${COUNTRIES[f].code}`);
    const s = (kind === "jury" ? act.jury : act.tele) + (same ? (kind === "jury" ? 0.06 : 0.14) : 0) + (t ? t[kind === "jury" ? 0 : 1] : 0) + gauss(r) * (kind === "jury" ? NOISE_JURY : NOISE_TELE);
    scored.push({ f, s });
  }
  scored.sort((a, b) => b.s - a.s);
  for (let k = 0; k < POINTS.length; k++) out[scored[k].f] = POINTS[k];
  return out;
}

function buildContest(seed = SEED): Contest {
  const r = rng(seed);
  const tie = new Map(TIES.map(([a, b, j, t]) => [`${a}>${b}`, [j, t] as [number, number]]));
  const jury: number[][] = [];
  const tele: number[][] = [];
  for (let v = 0; v < N; v++) {
    jury.push(rank(v, "jury", r, tie));
    tele.push(rank(v, "tele", r, tie));
  }

  // The juries announce in a shuffled order.
  const order = COUNTRIES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const juryTotal = new Array<number>(N).fill(0);
  const teleTotal = new Array<number>(N).fill(0);
  for (let v = 0; v < N; v++) {
    for (let c = 0; c < N; c++) {
      juryTotal[c] += jury[v][c];
      teleTotal[c] += tele[v][c];
    }
  }

  // Televote totals come out from the lowest to the highest; a tie goes to the lower jury score first.
  const reveal = [...FINALISTS].sort((a, b) => teleTotal[a] - teleTotal[b] || juryTotal[a] - juryTotal[b]);

  const steps: Step[] = [{ kind: "start" }, ...order.map((voter) => ({ kind: "jury" as const, voter })), { kind: "break" }, ...reveal.map((finalist) => ({ kind: "tele" as const, finalist })), { kind: "final" }];
  const juryAt: number[][] = [];
  const teleAt: number[][] = [];
  const juryStep = new Array<number>(N).fill(-1);
  const teleStep = new Array<number>(N).fill(-1);
  let j = new Array<number>(N).fill(0);
  let t = new Array<number>(N).fill(0);
  steps.forEach((s, k) => {
    if (s.kind === "jury") {
      j = j.map((x, c) => x + jury[s.voter][c]);
      juryStep[s.voter] = k;
    } else if (s.kind === "tele") {
      t = t.map((x, c) => (c === s.finalist ? teleTotal[c] : x));
      teleStep[s.finalist] = k;
    }
    juryAt.push(j);
    teleAt.push(t);
  });

  const final = juryTotal.map((x, c) => x + teleTotal[c]);
  const winner = FINALISTS.reduce((a, b) => (final[b] > final[a] ? b : a));
  const juryLeader = FINALISTS.reduce((a, b) => (juryTotal[b] > juryTotal[a] ? b : a));
  return { jury, tele, steps, juryAt, teleAt, juryStep, teleStep, juryTotal, teleTotal, juryEnd: N + 1, lastReveal: steps.length - 2, winner, juryLeader };
}

let cached: Contest | null = null;
export function getContest(): Contest {
  if (!cached) cached = buildContest();
  return cached;
}

/* Reading the contest at a step. */

export const includes = (view: View, kind: Kind) => view === "both" || view === kind;

export function scoresAt(ct: Contest, step: number, view: View): number[] {
  const j = ct.juryAt[step];
  const t = ct.teleAt[step];
  return j.map((x, c) => (includes(view, "jury") ? x : 0) + (includes(view, "tele") ? t[c] : 0));
}

/** Finalists from first to last. Ties go to the act with more televote points, then running order. */
export function standings(ct: Contest, step: number, view: View): number[] {
  const s = scoresAt(ct, step, view);
  const t = ct.teleAt[step];
  return [...FINALISTS].sort((a, b) => s[b] - s[a] || t[b] - t[a] || RUNNING[a] - RUNNING[b]);
}

/** Points still to be handed out in the view. */
export function pointsLeft(ct: Contest, step: number, view: View): number {
  let left = 0;
  if (includes(view, "jury")) {
    for (let v = 0; v < N; v++) if (ct.juryStep[v] > step) left += SET_TOTAL;
  }
  if (includes(view, "tele")) {
    for (const f of FINALISTS) if (ct.teleStep[f] > step) left += ct.teleTotal[f];
  }
  return left;
}

/**
 * The most a finalist could still gain. A jury that has not voted can give it 12; an unrevealed
 * televote can give it up to 12 from every other country.
 */
function maxGain(ct: Contest, step: number, view: View, f: number): number {
  let gain = 0;
  if (includes(view, "jury")) {
    for (let v = 0; v < N; v++) if (v !== f && ct.juryStep[v] > step) gain += 12;
  }
  if (includes(view, "tele") && ct.teleStep[f] > step) gain += 12 * (N - 1);
  return gain;
}

/** Finalists that can still mathematically win. */
export function stillInIt(ct: Contest, step: number, view: View): number {
  const s = scoresAt(ct, step, view);
  const lead = Math.max(...FINALISTS.map((f) => s[f]));
  return FINALISTS.filter((f) => s[f] + maxGain(ct, step, view, f) >= lead).length;
}

export interface Flow {
  from: number;
  to: number;
  points: number;
  kind: Kind;
}

/** The points that change hands at one step. */
export function flowsAt(ct: Contest, step: number, view: View): Flow[] {
  const s = ct.steps[step];
  const out: Flow[] = [];
  if (s?.kind === "jury" && includes(view, "jury")) {
    for (let c = 0; c < N; c++) if (ct.jury[s.voter][c] > 0) out.push({ from: s.voter, to: c, points: ct.jury[s.voter][c], kind: "jury" });
  } else if (s?.kind === "tele" && includes(view, "tele")) {
    for (let v = 0; v < N; v++) if (ct.tele[v][s.finalist] > 0) out.push({ from: v, to: s.finalist, points: ct.tele[v][s.finalist], kind: "tele" });
  }
  return out.sort((a, b) => a.points - b.points);
}

export type Direction = "received" | "gave";

export interface PairFlow {
  other: number;
  jury: number;
  tele: number;
}

/** Everything one country has received or given so far, one entry per other country. */
export function pairFlows(ct: Contest, step: number, view: View, c: number, dir: Direction): PairFlow[] {
  const out: PairFlow[] = [];
  for (let o = 0; o < N; o++) {
    if (o === c) continue;
    const voter = dir === "received" ? o : c;
    const receiver = dir === "received" ? c : o;
    const j = includes(view, "jury") && ct.juryStep[voter] <= step ? ct.jury[voter][receiver] : 0;
    const t = includes(view, "tele") && ct.teleStep[receiver] <= step ? ct.tele[voter][receiver] : 0;
    if (j + t > 0) out.push({ other: o, jury: j, tele: t });
  }
  return out.sort((a, b) => a.jury + a.tele - (b.jury + b.tele));
}

/** Every 12 handed out so far: [voter, receiver, kind]. */
export function twelvesAt(ct: Contest, step: number, view: View): [number, number, Kind][] {
  const out: [number, number, Kind][] = [];
  for (let v = 0; v < N; v++) {
    for (let c = 0; c < N; c++) {
      if (includes(view, "jury") && ct.jury[v][c] === 12 && ct.juryStep[v] <= step) out.push([v, c, "jury"]);
      if (includes(view, "tele") && ct.tele[v][c] === 12 && ct.teleStep[c] <= step) out.push([v, c, "tele"]);
    }
  }
  return out;
}
