import { mapEntities, rng } from "@/lib/data";

export type Party = 0 | 1;
export type Pick = Party | null;
export type Tier = "Safe" | "Likely" | "Lean";
type Region = "northeast" | "south" | "midwest" | "plains" | "southcentral" | "mountain" | "pacific";

const SEEDS: Record<string, [ev: number, close: number, region: Region]> = {
  AL: [9, 60, "south"],
  AK: [3, 360, "pacific"],
  AZ: [11, 120, "mountain"],
  AR: [6, 90, "southcentral"],
  CA: [54, 240, "pacific"],
  CO: [10, 120, "mountain"],
  CT: [7, 60, "northeast"],
  DE: [3, 60, "northeast"],
  DC: [3, 60, "northeast"],
  FL: [30, 60, "south"],
  GA: [16, 0, "south"],
  HI: [4, 300, "pacific"],
  ID: [4, 240, "mountain"],
  IL: [19, 60, "midwest"],
  IN: [11, 0, "midwest"],
  IA: [6, 180, "midwest"],
  KS: [6, 120, "plains"],
  KY: [8, 0, "south"],
  LA: [8, 120, "southcentral"],
  ME: [4, 60, "northeast"],
  MD: [10, 60, "northeast"],
  MA: [11, 60, "northeast"],
  MI: [15, 120, "midwest"],
  MN: [10, 120, "midwest"],
  MS: [6, 60, "south"],
  MO: [10, 60, "midwest"],
  MT: [4, 180, "mountain"],
  NE: [5, 120, "plains"],
  NV: [6, 180, "mountain"],
  NH: [4, 60, "northeast"],
  NJ: [14, 60, "northeast"],
  NM: [5, 120, "mountain"],
  NY: [28, 120, "northeast"],
  NC: [16, 30, "south"],
  ND: [3, 120, "plains"],
  OH: [17, 30, "midwest"],
  OK: [7, 60, "plains"],
  OR: [8, 240, "pacific"],
  PA: [19, 60, "northeast"],
  RI: [4, 60, "northeast"],
  SC: [9, 0, "south"],
  SD: [3, 120, "plains"],
  TN: [11, 60, "south"],
  TX: [40, 120, "southcentral"],
  UT: [6, 180, "mountain"],
  VT: [3, 0, "northeast"],
  VA: [13, 0, "south"],
  WA: [12, 240, "pacific"],
  WV: [4, 30, "south"],
  WI: [10, 120, "midwest"],
  WY: [3, 120, "mountain"],
};

const REGIONS: Region[] = ["northeast", "south", "midwest", "plains", "southcentral", "mountain", "pacific"];

export interface UsState {
  id: string;
  name: string;
  ev: number;
  close: number;
}

export const STATES: UsState[] = mapEntities("usa").map(([id, name]) => ({ id, name, ev: SEEDS[id][0], close: SEEDS[id][1] }));
export const TOTAL_EV = STATES.reduce((sum, s) => sum + s.ev, 0);
export const MAJORITY = Math.floor(TOTAL_EV / 2) + 1;
export const CLOSE_TIMES = [...new Set(STATES.map((s) => s.close))].sort((a, b) => a - b);
export const START = -12;
export const MINUTES_PER_SECOND = 8;

export interface StateRace extends UsState {
  lead: number;
  winner: Party;
  margin: number;
  tier: Tier;
  at: number;
  tau: number;
  dev: number;
  pollDev: number;
}

export interface Election {
  seed: number;
  states: StateRace[];
  calls: StateRace[];
  byId: Record<string, StateRace>;
  end: number;
  clinch: { party: Party; index: number; at: number } | null;
}

export type Overrides = Record<string, Pick>;

export function tierOf(margin: number): Tier {
  if (margin >= 10) return "Safe";
  if (margin >= 4) return "Likely";
  return "Lean";
}

function gaussian(r: () => number): () => number {
  return () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());
}

const cache = new Map<number, Election>();

export function simulate(seed: number): Election {
  const hit = cache.get(seed);
  if (hit) return hit;
  const r = rng(seed);
  const gauss = gaussian(r);
  const lean = Object.fromEntries(REGIONS.map((region) => [region, gauss() * 13])) as Record<Region, number>;
  const raw = STATES.map((s) => lean[SEEDS[s.id][2]] + gauss() * 8);
  const target = MAJORITY + Math.round((r() - 0.5) * 100);

  let shift = 0;
  let gap = Infinity;
  for (let x = -45; x <= 45; x += 0.25) {
    const ev = STATES.reduce((sum, s, i) => sum + (raw[i] + x >= 0 ? s.ev : 0), 0);
    const g = Math.abs(ev - target) + (ev * 2 === TOTAL_EV ? 1000 : 0);
    if (g < gap) {
      gap = g;
      shift = x;
    }
  }

  const states: StateRace[] = STATES.map((s, i) => {
    const signed = raw[i] + shift;
    const margin = Math.max(0.2, Math.round(Math.abs(signed) * 10) / 10);
    const winner: Party = signed >= 0 ? 0 : 1;
    const tier = tierOf(margin);
    const delay = tier === "Safe" ? r() * 6 : tier === "Likely" ? 25 + r() * 70 : 95 + r() * 190;
    return {
      ...s,
      lead: winner === 0 ? margin : -margin,
      winner,
      margin,
      tier,
      at: Math.round(Math.min(s.close + delay, 470) * 10) / 10,
      tau: 25 + r() * 45,
      dev: gauss() * 4,
      pollDev: gauss() * 3.5,
    };
  });

  const calls = [...states].sort((a, b) => a.at - b.at || b.ev - a.ev);
  const tally = [0, 0];
  let clinch: Election["clinch"] = null;
  calls.forEach((c, index) => {
    tally[c.winner] += c.ev;
    if (!clinch && tally[c.winner] >= MAJORITY) clinch = { party: c.winner, index, at: c.at };
  });

  const election: Election = {
    seed,
    states,
    calls,
    byId: Object.fromEntries(states.map((s) => [s.id, s])),
    end: Math.ceil(calls[calls.length - 1].at + 12),
    clinch,
  };
  cache.set(seed, election);
  return election;
}

export function calledCount(election: Election, minute: number): number {
  const i = election.calls.findIndex((c) => c.at > minute);
  return i === -1 ? election.calls.length : i;
}

export function reporting(s: StateRace, minute: number): number {
  if (minute < s.close) return 0;
  return Math.min(0.99, 1 - Math.exp(-(minute - s.close) / s.tau));
}

export function estimate(s: StateRace, minute: number): number {
  if (minute >= s.at) return s.lead;
  if (minute < s.close) return s.lead + s.pollDev;
  return s.lead + s.dev * (1 - reporting(s, minute));
}

export function actualPick(s: StateRace, minute: number): Pick {
  return s.at <= minute ? s.winner : null;
}

export function picksFor(election: Election, called: number, overrides: Overrides): Record<string, Pick> {
  const picks: Record<string, Pick> = Object.fromEntries(election.states.map((s) => [s.id, null]));
  election.calls.slice(0, called).forEach((c) => {
    picks[c.id] = c.winner;
  });
  Object.entries(overrides).forEach(([id, pick]) => {
    picks[id] = pick;
  });
  return picks;
}

export function cyclePick(current: Pick): Pick {
  if (current === null) return 0;
  if (current === 0) return 1;
  return null;
}

export interface Tally {
  ev: [number, number, number];
  states: [number, number, number];
}

export function tallyOf(election: Election, picks: Record<string, Pick>): Tally {
  const ev: [number, number, number] = [0, 0, 0];
  const states: [number, number, number] = [0, 0, 0];
  election.states.forEach((s) => {
    const p = picks[s.id];
    const slot = p === null ? 2 : p;
    ev[slot] += s.ev;
    states[slot] += 1;
  });
  return { ev, states };
}

export interface PartyPath {
  need: number;
  ways: number;
  fewest: StateRace[];
  mustWin: StateRace[];
}

export interface Paths {
  open: StateRace[];
  total: number;
  ties: number;
  parties: [PartyPath, PartyPath];
}

export function pathsTo270(election: Election, picks: Record<string, Pick>, tally: Tally): Paths {
  const open = election.states.filter((s) => picks[s.id] === null).sort((a, b) => b.ev - a.ev);
  const pool = tally.ev[2];
  const ways = new Array<number>(pool + 1).fill(0);
  ways[0] = 1;
  open.forEach((s) => {
    for (let k = pool; k >= s.ev; k -= 1) ways[k] += ways[k - s.ev];
  });
  const [a, b] = tally.ev;
  let aWins = 0;
  let bWins = 0;
  let ties = 0;
  ways.forEach((n, k) => {
    if (a + k >= MAJORITY) aWins += n;
    else if (b + pool - k >= MAJORITY) bWins += n;
    else ties += n;
  });
  const party = (have: number, count: number): PartyPath => {
    const need = Math.max(0, MAJORITY - have);
    const fewest: StateRace[] = [];
    let sum = 0;
    for (const s of open) {
      if (sum >= need) break;
      fewest.push(s);
      sum += s.ev;
    }
    const reachable = have + pool >= MAJORITY;
    const mustWin = need > 0 && reachable ? open.filter((s) => have + pool - s.ev < MAJORITY) : [];
    return { need, ways: count, fewest: sum >= need ? fewest : [], mustWin };
  };
  return { open, total: 2 ** open.length, ties, parties: [party(a, aWins), party(b, bWins)] };
}

export function chances(election: Election, minute: number, picks: Record<string, Pick>, runs = 3000): [number, number, number] {
  const tally = tallyOf(election, picks);
  if (tally.ev[0] >= MAJORITY) return [1, 0, 0];
  if (tally.ev[1] >= MAJORITY) return [0, 1, 0];
  const open = election.states
    .filter((s) => picks[s.id] === null)
    .map((s) => {
      const rep = reporting(s, minute);
      const counted = minute >= s.close;
      return {
        ev: s.ev,
        mu: estimate(s, minute),
        sigma: counted ? 0.8 + 4.5 * (1 - rep) : 5,
        weight: counted ? 1 - rep : 1,
      };
    });
  const gauss = gaussian(rng((election.seed * 7 + 3) >>> 0));
  let a = 0;
  let b = 0;
  for (let run = 0; run < runs; run += 1) {
    const swing = gauss() * 2.2;
    let ev = tally.ev[0];
    for (const s of open) {
      if (s.mu + swing * s.weight + gauss() * s.sigma > 0) ev += s.ev;
    }
    if (ev >= MAJORITY) a += 1;
    else if (TOTAL_EV - ev >= MAJORITY) b += 1;
  }
  return [a / runs, b / runs, (runs - a - b) / runs];
}

export function clock(minute: number): string {
  const total = Math.floor(19 * 60 + minute);
  const h24 = Math.floor(total / 60) % 24;
  const mm = String(((total % 60) + 60) % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
}
