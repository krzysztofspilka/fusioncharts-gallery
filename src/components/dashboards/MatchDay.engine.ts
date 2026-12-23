import { rng } from "@/lib/data";
import { CARDS, CORNERS, GOALS, OFFSIDES, PERIODS, SHOTS, SIDES, SUBS, TOTALS } from "@/components/dashboards/MatchDay.real";

/**
 * A replay of the 2026 World Cup final, Spain against Argentina, one tick per minute of play.
 *
 * The skeleton is real, from MatchDay.real.ts: line-ups, every substitution and card, the goal, every attempt at goal,
 * corners, offsides and the length of each period with its added time. Around it, the passes, duels and defensive
 * actions no open source publishes are simulated, with the team pass totals matched to the official ones. Player
 * ratings are simulated from both.
 */

export type Side = 0 | 1;
export type Role = "GK" | "CB" | "FB" | "DM" | "CM" | "AM" | "W" | "ST";

export interface Player {
  id: string;
  side: Side;
  number: number;
  name: string;
  short: string;
  role: Role;
  /** FIFA's position group, such as Midfielder. */
  group: string;
  x: number;
  y: number;
  starter: boolean;
  /** First and last tick on the pitch. */
  on: number;
  off: number;
}

interface Team {
  name: string;
  short: string;
  players: Player[];
}

interface Pass {
  minute: number;
  side: Side;
  from: string;
  to: string;
  x: number;
  y: number;
  ex: number;
  ey: number;
  ok: boolean;
  prog: boolean;
  long: boolean;
  key: boolean;
}

interface DefAction {
  minute: number;
  side: Side;
  player: string;
  kind: "Tackle" | "Interception" | "Clearance" | "Recovery" | "Aerial";
  x: number;
  y: number;
  won: boolean;
}

interface Duel {
  minute: number;
  side: Side;
  player: string;
  won: boolean;
}

interface Shot {
  id: number;
  minute: number;
  side: Side;
  player: string;
  assist: string | null;
  /** Approximate, from where the commentary says the shot was taken. */
  x: number;
  y: number;
  outcome: "Goal" | "Saved" | "Blocked" | "Off target";
  body: "Right foot" | "Left foot" | "Header";
  /** Where from, as the commentary puts it: 6 close range, C centre of the box, L or R side of it, O outside it. */
  zone: string;
  label: string;
  score: [number, number];
}

export interface TimelineEvent {
  id: number;
  minute: number;
  side: Side;
  kind: "goal" | "yellow" | "red" | "sub" | "period" | "chance";
  title?: string;
  player?: string;
  other?: string;
  shot?: Shot;
  label: string;
  score: [number, number];
}

export interface Match {
  teams: [Team, Team];
  passes: Pass[];
  defs: DefAction[];
  duels: Duel[];
  shots: Shot[];
  corners: [number, number][];
  offsides: [number, number][];
  cards: { minute: number; side: Side; player: string; red: boolean }[];
  timeline: TimelineEvent[];
  ratings: Record<string, number[]>;
  momentum: number[];
  players: Record<string, Player>;
}

export const PITCH_LENGTH = 105;

/* ------------------------------------------------------------------ */
/* The clock: one tick per minute played, added time included          */
/* ------------------------------------------------------------------ */

/** Last tick of each period: the first half, the second, and the two halves of extra time. */
export const PERIOD_END: number[] = PERIODS.reduce<number[]>((ends, [, reg, added]) => [...ends, (ends[ends.length - 1] ?? 0) + reg + added], []);
export const FULL_TIME = PERIOD_END[PERIOD_END.length - 1];

/** The minute as a match clock shows it, such as 45+3' or 106'. Tick 0 is the kick-off. */
export function minuteLabel(tick: number): string {
  if (tick <= 0) return "0'";
  let before = 0;
  for (let p = 0; p < PERIODS.length; p++) {
    const [base, reg, added] = PERIODS[p];
    if (tick <= before + reg + added) {
      const n = tick - before;
      return n <= reg ? `${base + n}'` : `${base + reg}+${n - reg}'`;
    }
    before += reg + added;
  }
  return `${PERIODS[3][0] + PERIODS[3][1]}'`;
}

/** The clock minute without added time, so 90+3' counts as 90. For minutes played. */
export function clockMinute(tick: number): number {
  let before = 0;
  for (const [base, reg, added] of PERIODS) {
    if (tick <= before + reg + added) return base + Math.min(reg, Math.max(0, tick - before));
    before += reg + added;
  }
  return PERIODS[3][0] + PERIODS[3][1];
}

/** Which part of the match a tick falls in, for the scoreboard. */
export function phase(tick: number): string {
  if (tick <= 0) return "Kick-off";
  if (tick < PERIOD_END[0]) return "First half";
  if (tick === PERIOD_END[0]) return "Half-time";
  if (tick < PERIOD_END[1]) return "Second half";
  if (tick === PERIOD_END[1]) return "End of 90 minutes";
  if (tick < PERIOD_END[2]) return "Extra time";
  if (tick === PERIOD_END[2]) return "Extra time, half-time";
  if (tick < FULL_TIME) return "Extra time, second half";
  return "Full time, after extra time";
}

/* ------------------------------------------------------------------ */
/* Line-ups                                                            */
/* ------------------------------------------------------------------ */

/** Pitch places by ESPN formation slot. y runs from the right touchline (0) to the left (100), facing the attack. */
const SLOTS: Record<string, Record<number, [Role, number, number]>> = {
  "4-2-3-1": { 1: ["GK", 5, 50], 2: ["FB", 30, 13], 5: ["CB", 21, 37], 6: ["CB", 21, 63], 3: ["FB", 30, 87], 8: ["DM", 39, 40], 4: ["DM", 39, 60], 7: ["W", 62, 17], 10: ["AM", 60, 50], 11: ["W", 62, 83], 9: ["ST", 76, 50] },
  "4-4-2": { 1: ["GK", 5, 50], 2: ["FB", 30, 13], 5: ["CB", 21, 37], 6: ["CB", 21, 63], 3: ["FB", 30, 87], 4: ["CM", 44, 40], 8: ["CM", 44, 60], 7: ["W", 52, 14], 11: ["W", 52, 86], 10: ["ST", 72, 40], 9: ["ST", 74, 60] },
};
const GROUP_NAME: Record<string, string> = { GK: "Goalkeeper", DF: "Defender", MF: "Midfielder", FW: "Forward" };
/** Where a substitute from a different position group than the player he replaces lines up. */
const GROUP_SPOT: Record<string, [Role, number, number]> = { GK: ["GK", 5, 50], DF: ["CB", 21, 50], MF: ["CM", 45, 50], FW: ["ST", 74, 50] };
const GROUP_OF_ROLE: Record<Role, string> = { GK: "GK", CB: "DF", FB: "DF", DM: "MF", CM: "MF", AM: "MF", W: "FW", ST: "FW" };

function buildTeam(side: Side): Team {
  const src = SIDES[side];
  const shape = SLOTS[src.shape];
  const pid = (no: number) => `${side}-${no}`;
  const made = new Map<number, Player>();
  for (const [no, name, short, group, slot] of src.players) {
    if (!slot) continue;
    const [role, x, y] = shape[slot];
    made.set(no, { id: pid(no), side, number: no, name, short, role, group: GROUP_NAME[group], x, y, starter: true, on: 0, off: FULL_TIME });
  }
  for (const [tick, s, on, off] of SUBS) {
    const out = made.get(off);
    const entry = src.players.find((p) => p[0] === on);
    if (s !== side || !out || !entry) continue;
    const [, name, short, group] = entry;
    out.off = tick - 1;
    const same = GROUP_OF_ROLE[out.role] === group;
    const [role, x, y] = same ? [out.role, out.x, out.y] : GROUP_SPOT[group];
    made.set(on, { id: pid(on), side, number: on, name, short, role, group: GROUP_NAME[group], x, y, starter: false, on: tick, off: FULL_TIME });
  }
  // A player sent off is gone from the minute of the card.
  for (const [tick, s, no, kind] of CARDS) {
    const p = made.get(no);
    if (s === side && kind === "R" && p) p.off = tick - 1;
  }
  return { name: src.name, short: src.short, players: [...made.values()] };
}

/* ------------------------------------------------------------------ */
/* The replay                                                          */
/* ------------------------------------------------------------------ */

const PASS_WEIGHT: Record<Role, number> = { GK: 0.5, CB: 1.5, FB: 1.2, DM: 1.6, CM: 1.4, AM: 1.1, W: 0.9, ST: 0.55 };
const DEF_WEIGHT: Record<Role, number> = { GK: 0.15, CB: 1.6, FB: 1.3, DM: 1.5, CM: 1.0, AM: 0.6, W: 0.55, ST: 0.35 };

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function gauss(rand: () => number): number {
  return Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
}

function weighted<T>(rand: () => number, items: T[], weight: (t: T) => number): T {
  const total = items.reduce((a, t) => a + weight(t), 0);
  let roll = rand() * total;
  for (const t of items) {
    roll -= weight(t);
    if (roll <= 0) return t;
  }
  return items[items.length - 1];
}

/** Splits `total` across ticks in proportion to `weights`, as whole numbers that add up exactly. */
function apportion(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r);
  for (const { i } of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

const SHOT_SPOT: Record<string, [number, number, number, number]> = {
  "6": [94, 97, 44, 56],
  C: [86, 91, 38, 62],
  L: [84, 91, 66, 80],
  R: [84, 91, 20, 34],
  O: [70, 81, 30, 70],
};
const OUTCOME: Record<string, Shot["outcome"]> = { G: "Goal", S: "Saved", B: "Blocked", M: "Off target" };
const BODY: Record<string, Shot["body"]> = { L: "Left foot", R: "Right foot", H: "Header" };

export function replayMatch(): Match {
  const rand = rng(20260719);
  const teams: [Team, Team] = [buildTeam(0), buildTeam(1)];
  const players: Record<string, Player> = {};
  teams.forEach((t) => t.players.forEach((p) => (players[p.id] = p)));
  const pid = (side: number, no: number) => `${side}-${no}`;
  const onPitch = (side: Side, minute: number) => teams[side].players.filter((p) => p.on <= minute && p.off >= minute);
  const where = (p: Player, attacking: boolean) => {
    const phase = p.role === "GK" ? 0 : attacking ? 6 : -4;
    return {
      x: clamp(p.x + phase + gauss(rand) * (p.role === "GK" ? 2 : 7), 1, 99),
      y: clamp(p.y + gauss(rand) * (p.role === "W" || p.role === "FB" ? 6 : 9), 2, 98),
    };
  };

  // Possession swings minute to minute around the real share, and tilts further once Argentina are down to ten.
  const redAt = CARDS.find((c) => c[3] === "R")?.[0] ?? Infinity;
  const share: number[] = [0];
  let swing = 0;
  for (let m = 1; m <= FULL_TIME; m++) {
    swing = clamp(0.8 * swing + gauss(rand) * 0.07, -0.2, 0.2);
    share.push(clamp(0.63 + swing + (m > redAt ? 0.06 : 0), 0.3, 0.9));
  }
  const weights: [number[], number[]] = [share.map((s, m) => (m === 0 ? 0 : s)), share.map((s, m) => (m === 0 ? 0 : 1 - s))];
  const counts = ([0, 1] as Side[]).map((side) => apportion(TOTALS.passes[side], weights[side]));

  // Passes, with the easiest ones completed until the real number of completions is reached.
  const passes: (Pass & { hard: number })[] = [];
  for (let minute = 1; minute <= FULL_TIME; minute++) {
    for (const side of [0, 1] as Side[]) {
      const mine = onPitch(side, minute);
      for (let k = 0; k < counts[side][minute]; k++) {
        const passer = weighted(rand, mine, (p) => PASS_WEIGHT[p.role]);
        const a = where(passer, true);
        const receiver = weighted(
          rand,
          mine.filter((p) => p.id !== passer.id),
          (p) => Math.exp(-Math.hypot(p.x - passer.x, p.y - passer.y) / 20) * (p.x > passer.x ? 1.35 : 1) * (p.role === "GK" ? 0.3 : 1),
        );
        const b = where(receiver, true);
        const long = Math.hypot((b.x - a.x) * 1.05, (b.y - a.y) * 0.68) > 32;
        const hard = rand() + (long ? 0.35 : 0) + (b.x > 75 ? 0.2 : 0) + (side === 1 ? 0.05 : 0);
        passes.push({ minute, side, from: passer.id, to: receiver.id, x: a.x, y: a.y, ex: b.x, ey: b.y, ok: false, prog: false, long, key: false, hard });
      }
    }
  }
  for (const side of [0, 1] as Side[]) {
    const own = passes.filter((p) => p.side === side).sort((p, q) => p.hard - q.hard);
    own.slice(0, TOTALS.completed[side]).forEach((p) => {
      p.ok = true;
      p.prog = p.ex - p.x > 12 && p.ex > 45;
    });
  }

  const shots: Shot[] = [];
  const score: [number, number] = [0, 0];
  let id = 0;
  for (const [minute, side, no, outcome, body, zone, label] of SHOTS) {
    const s = side as Side;
    const [x0, x1, y0, y1] = SHOT_SPOT[zone];
    const goal = GOALS.find((g) => g[0] === minute && g[2] === no);
    if (outcome === "G") score[s] += 1;
    shots.push({
      id: (id += 1),
      minute,
      side: s,
      player: pid(s, no),
      assist: goal && goal[3] ? pid(s, goal[3]) : null,
      x: x0 + rand() * (x1 - x0),
      y: y0 + rand() * (y1 - y0),
      outcome: OUTCOME[outcome],
      body: BODY[body],
      zone,
      label,
      score: [score[0], score[1]],
    });
  }
  // The pass before each attempt that a teammate played in that minute counts as the key pass.
  for (const shot of shots) {
    const assist = shot.assist;
    const key = [...passes].reverse().find((p) => p.side === shot.side && p.ok && p.minute === shot.minute && (assist ? p.from === assist : p.from !== shot.player));
    if (key) {
      key.key = true;
      key.to = shot.player;
    }
  }

  const defs: DefAction[] = [];
  const duels: Duel[] = [];
  const ratings: Record<string, number[]> = {};
  const rating: Record<string, number> = {};
  Object.values(players).forEach((p) => {
    rating[p.id] = 6.2;
    ratings[p.id] = [p.starter ? 6.2 : NaN];
  });
  const bump = (who: string, d: number) => (rating[who] = clamp(rating[who] + d, 3.5, 10));
  const cards = CARDS.map(([minute, side, no, kind]) => ({ minute, side: side as Side, player: pid(side, no), red: kind === "R" }));
  const corners = CORNERS.map(([m, s]) => [m, s] as [number, number]);
  const offsides = OFFSIDES.map(([m, s]) => [m, s] as [number, number]);
  const momentum: number[] = [0];
  let smooth = 0;

  for (let minute = 1; minute <= FULL_TIME; minute++) {
    for (const p of passes) if (p.minute === minute) bump(p.from, p.ok ? 0.004 + (p.prog ? 0.018 : 0) + (p.key ? 0.12 : 0) : -0.008);
    for (const side of [0, 1] as Side[]) {
      const opp = (1 - side) as Side;
      const mine = onPitch(side, minute);
      const theirs = onPitch(opp, minute);
      const own = side === 0 ? share[minute] : 1 - share[minute];
      const defCount = Math.round(1.2 * (1 - own) * 2 + gauss(rand) * 0.5);
      for (let k = 0; k < defCount; k++) {
        const defender = weighted(rand, mine, (p) => DEF_WEIGHT[p.role]);
        const at = where(defender, false);
        const roll = rand();
        const kind = at.x < 22 && roll < 0.35 ? "Clearance" : roll < 0.5 ? "Tackle" : roll < 0.7 ? "Interception" : roll < 0.85 ? "Aerial" : "Recovery";
        const won = kind === "Clearance" || kind === "Recovery" || kind === "Interception" ? true : rand() < (kind === "Tackle" ? 0.64 : 0.5);
        defs.push({ minute, side, player: defender.id, kind, x: at.x, y: at.y, won });
        bump(defender.id, won ? (kind === "Tackle" || kind === "Interception" ? 0.05 : 0.025) : -0.035);
        if ((kind === "Tackle" || kind === "Aerial") && theirs.length) {
          const rival = weighted(rand, theirs, (p) => Math.exp(-Math.hypot(100 - p.x - at.x, 100 - p.y - at.y) / 18));
          duels.push({ minute, side, player: defender.id, won });
          duels.push({ minute, side: opp, player: rival.id, won: !won });
          bump(rival.id, won ? -0.025 : 0.04);
        }
      }
    }
    // Real events move the ratings most.
    const threat = [0, 0];
    for (const s of shots.filter((x) => x.minute === minute)) {
      const keeper = onPitch((1 - s.side) as Side, minute).find((p) => p.role === "GK");
      bump(s.player, s.outcome === "Goal" ? 0.9 : s.outcome === "Saved" ? 0.12 : -0.03);
      if (s.assist) bump(s.assist, 0.55);
      if (keeper && s.outcome === "Saved") bump(keeper.id, 0.22);
      if (s.outcome === "Goal") {
        onPitch(s.side, minute).forEach((p) => bump(p.id, 0.05));
        onPitch((1 - s.side) as Side, minute).forEach((p) => bump(p.id, p.role === "GK" ? -0.28 : p.role === "CB" || p.role === "FB" ? -0.16 : -0.04));
      }
      threat[s.side] += s.outcome === "Goal" ? 1.6 : s.outcome === "Saved" ? 1 : 0.6;
    }
    for (const [m, side] of corners) if (m === minute) threat[side] += 0.4;
    for (const c of cards) if (c.minute === minute) bump(c.player, c.red ? -1.2 : -0.25);
    smooth = 0.6 * smooth + 0.4 * (threat[0] - threat[1]);
    momentum.push(clamp(smooth * 70, -100, 100));
    Object.values(players).forEach((p) => ratings[p.id].push(p.on <= minute ? rating[p.id] : NaN));
  }

  // The timeline, real events only.
  const timeline: TimelineEvent[] = [];
  let seq = 0;
  const scoreAtTick = (m: number): [number, number] => [shots.filter((s) => s.side === 0 && s.outcome === "Goal" && s.minute <= m).length, shots.filter((s) => s.side === 1 && s.outcome === "Goal" && s.minute <= m).length];
  const push = (e: Omit<TimelineEvent, "id" | "score">) => timeline.push({ ...e, id: (seq += 1), score: scoreAtTick(e.minute) });
  push({ minute: 0, side: 0, kind: "period", title: "Kick-off", label: "0'" });
  const PERIOD_TITLE = ["Half-time", "End of 90 minutes", "Extra time, half-time", "Full time"];
  PERIOD_END.forEach((m, n) => push({ minute: m, side: 0, kind: "period", title: PERIOD_TITLE[n], label: minuteLabel(m) }));
  for (const s of shots) {
    if (s.outcome === "Goal") push({ minute: s.minute, side: s.side, kind: "goal", player: s.player, other: s.assist ?? undefined, shot: s, label: s.label });
    else if (s.outcome === "Saved") push({ minute: s.minute, side: s.side, kind: "chance", player: s.player, shot: s, label: s.label });
  }
  for (const [minute, side, no, kind, label] of CARDS) push({ minute, side: side as Side, kind: kind === "R" ? "red" : "yellow", player: pid(side, no), label });
  for (const [minute, side, on, off, label] of SUBS) push({ minute, side: side as Side, kind: "sub", player: pid(side, on), other: pid(side, off), label });
  timeline.sort((a, b) => a.minute - b.minute || a.id - b.id);

  return { teams, passes, defs, duels, shots, corners, offsides, cards, timeline, ratings, momentum, players };
}

export function scoreAt(match: Match, minute: number): [number, number] {
  const goals = match.shots.filter((s) => s.outcome === "Goal" && s.minute <= minute);
  return [goals.filter((g) => g.side === 0).length, goals.filter((g) => g.side === 1).length];
}

export function ratingAt(match: Match, pid: string, minute: number): number | null {
  const v = match.ratings[pid]?.[Math.min(minute, FULL_TIME)];
  return v === undefined || Number.isNaN(v) ? null : v;
}
