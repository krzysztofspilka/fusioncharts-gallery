import { mapEntities } from "@/lib/data";
import { CANDIDATES, DISTRICTS, RESULTS } from "@/components/dashboards/ElectionNight.data";

/** 0 is Harris and 1 is Trump, in alphabetical order of surname. */
export type Party = 0 | 1;
export type Pick = Party | null;
export type Tier = "Wide" | "Clear" | "Narrow";

export { CANDIDATES };

export interface Contest {
  id: string;
  /** The state's id on the map. A district shares its state's. */
  state: string;
  name: string;
  /** "NE-2" for a district, else the state's id. */
  short: string;
  district: boolean;
  ev: number;
  /** Minutes after 7:00 PM Eastern when the last polls closed. */
  close: number;
  votes: [number, number];
  winner: Party;
  /** The winner's lead in points of the two-candidate vote. */
  margin: number;
  tier: Tier;
}

const STATE_NAMES = Object.fromEntries(mapEntities("usa"));

function tierOf(margin: number): Tier {
  if (margin >= 10) return "Wide";
  if (margin >= 4) return "Clear";
  return "Narrow";
}

const name = (id: string) => DISTRICTS[id]?.name ?? STATE_NAMES[id] ?? id;

/** Every contest in the order its result is revealed: by poll closing time, then by name. */
export const CONTESTS: Contest[] = RESULTS.map(([id, ev, close, harris, trump]) => {
  const district = id in DISTRICTS;
  const winner: Party = harris > trump ? 0 : 1;
  const margin = (Math.abs(harris - trump) / (harris + trump)) * 100;
  return {
    id,
    state: district ? DISTRICTS[id].state : id,
    name: name(id),
    short: district ? `${id.slice(0, 2)}-${id.slice(2)}` : id,
    district,
    ev,
    close,
    votes: [harris, trump] as [number, number],
    winner,
    margin,
    tier: tierOf(margin),
  };
}).sort((a, b) => a.close - b.close || a.name.localeCompare(b.name));

export const BY_ID: Record<string, Contest> = Object.fromEntries(CONTESTS.map((c) => [c.id, c]));
export const STATES = CONTESTS.filter((c) => !c.district);
export const TOTAL_EV = CONTESTS.reduce((sum, c) => sum + c.ev, 0);
export const MAJORITY = Math.floor(TOTAL_EV / 2) + 1;
const CLOSE_TIMES = [...new Set(CONTESTS.map((c) => c.close))];
/** The eight closest results, narrowest first. */
export const CLOSEST = [...CONTESTS].sort((a, b) => a.margin - b.margin).slice(0, 8);

export const START = -12;
export const END = CLOSE_TIMES[CLOSE_TIMES.length - 1] + 12;

/*
 * The replay timeline at 1×, in seconds. The clock runs between closing times, faster across the long gaps, then
 * holds while that hour's results come in one by one.
 */
const RATE = 12;
const GAP = [1, 2.6];
const REVEAL_S = 0.24;

interface Key {
  s: number;
  minute: number;
  shown: number;
}

const KEYS: Key[] = (() => {
  const keys: Key[] = [{ s: 0, minute: START, shown: 0 }];
  let shown = 0;
  for (const t of CLOSE_TIMES) {
    const last = keys[keys.length - 1];
    keys.push({ s: last.s + Math.min(GAP[1], Math.max(GAP[0], (t - last.minute) / RATE)), minute: t, shown });
    shown += CONTESTS.filter((c) => c.close === t).length;
    keys.push({ s: keys[keys.length - 1].s + (shown - keys[keys.length - 1].shown) * REVEAL_S, minute: t, shown });
  }
  const last = keys[keys.length - 1];
  keys.push({ s: last.s + 1, minute: END, shown });
  return keys;
})();

export const LENGTH_S = KEYS[KEYS.length - 1].s;

/** The clock and the number of revealed results at a point in the replay. */
function frame(s: number): { minute: number; shown: number } {
  const at = Math.max(0, Math.min(LENGTH_S, s));
  for (let i = 1; i < KEYS.length; i += 1) {
    const [a, b] = [KEYS[i - 1], KEYS[i]];
    if (at > b.s) continue;
    const f = b.s > a.s ? (at - a.s) / (b.s - a.s) : 1;
    if (a.minute !== b.minute) return { minute: a.minute + (b.minute - a.minute) * f, shown: a.shown };
    // The first result of the hour shows the moment the clock reaches it.
    return { minute: a.minute, shown: Math.min(b.shown, a.shown + Math.floor(f * (b.shown - a.shown)) + 1) };
  }
  return { minute: END, shown: CONTESTS.length };
}

export const minuteAt = (s: number) => frame(s).minute;
export const shownAt = (s: number) => frame(s).shown;

/** The replay second for a clock minute. A closing time lands after all its results are in. */
export function secondAt(minute: number): number {
  for (let i = KEYS.length - 1; i > 0; i -= 1) {
    const [a, b] = [KEYS[i - 1], KEYS[i]];
    if (minute >= b.minute) return b.s;
    if (minute > a.minute) return a.s + ((minute - a.minute) / (b.minute - a.minute)) * (b.s - a.s);
  }
  return 0;
}

export type Overrides = Record<string, Pick>;

export function picksFor(shown: number, overrides: Overrides): Record<string, Pick> {
  const picks: Record<string, Pick> = Object.fromEntries(CONTESTS.map((c) => [c.id, null]));
  CONTESTS.slice(0, shown).forEach((c) => {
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
  /** Statewide contests only, so the count reads as states. */
  states: [number, number, number];
}

export function tallyOf(picks: Record<string, Pick>): Tally {
  const ev: [number, number, number] = [0, 0, 0];
  const states: [number, number, number] = [0, 0, 0];
  CONTESTS.forEach((c) => {
    const p = picks[c.id];
    const slot = p === null ? 2 : p;
    ev[slot] += c.ev;
    if (!c.district) states[slot] += 1;
  });
  return { ev, states };
}

/** Certified votes in the states whose results are in. Districts are part of their state, so they aren't added. */
export function popularVote(shown: number): [number, number] {
  const votes: [number, number] = [0, 0];
  CONTESTS.slice(0, shown).forEach((c) => {
    if (c.district) return;
    votes[0] += c.votes[0];
    votes[1] += c.votes[1];
  });
  return votes;
}

/** Where the leader first reached 270 in the real order, if they have. */
export const CLINCH = (() => {
  const ev = [0, 0];
  for (let i = 0; i < CONTESTS.length; i += 1) {
    const c = CONTESTS[i];
    ev[c.winner] += c.ev;
    if (ev[c.winner] >= MAJORITY) return { party: c.winner, index: i, close: c.close };
  }
  return null;
})();

interface PartyPath {
  need: number;
  ways: number;
  fewest: Contest[];
  mustWin: Contest[];
}

export interface Paths {
  open: Contest[];
  total: number;
  ties: number;
  parties: [PartyPath, PartyPath];
}

export function pathsTo270(picks: Record<string, Pick>, tally: Tally): Paths {
  const open = CONTESTS.filter((c) => picks[c.id] === null).sort((a, b) => b.ev - a.ev);
  const pool = tally.ev[2];
  const ways = new Array<number>(pool + 1).fill(0);
  ways[0] = 1;
  open.forEach((c) => {
    for (let k = pool; k >= c.ev; k -= 1) ways[k] += ways[k - c.ev];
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
    const fewest: Contest[] = [];
    let sum = 0;
    for (const c of open) {
      if (sum >= need) break;
      fewest.push(c);
      sum += c.ev;
    }
    const reachable = have + pool >= MAJORITY;
    const mustWin = need > 0 && reachable ? open.filter((c) => have + pool - c.ev < MAJORITY) : [];
    return { need, ways: count, fewest: sum >= need ? fewest : [], mustWin };
  };
  return { open, total: 2 ** open.length, ties, parties: [party(a, aWins), party(b, bWins)] };
}

export function clock(minute: number): string {
  const total = Math.floor(19 * 60 + minute);
  const h24 = Math.floor(total / 60) % 24;
  const mm = String(((total % 60) + 60) % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
}
