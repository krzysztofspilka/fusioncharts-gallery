import { rng } from "@/lib/data";

export type Side = 0 | 1;
export type Tactic = "press" | "block";
export type Role = "GK" | "CB" | "FB" | "DM" | "CM" | "AM" | "W" | "ST";

export interface Player {
  id: string;
  side: Side;
  number: number;
  name: string;
  role: Role;
  pos: string;
  x: number;
  y: number;
  starter: boolean;
  on: number;
  off: number;
}

export interface Team {
  name: string;
  short: string;
  formation: string;
  players: Player[];
}

export interface Pass {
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

export interface DefAction {
  minute: number;
  side: Side;
  player: string;
  kind: "Tackle" | "Interception" | "Clearance" | "Recovery" | "Aerial";
  x: number;
  y: number;
  won: boolean;
}

export interface Duel {
  minute: number;
  side: Side;
  player: string;
  won: boolean;
}

export interface Shot {
  id: number;
  minute: number;
  side: Side;
  player: string;
  assist: string | null;
  x: number;
  y: number;
  xg: number;
  outcome: "Goal" | "Saved" | "Blocked" | "Off target" | "Woodwork";
  body: "Right foot" | "Left foot" | "Header" | "Penalty";
  score: [number, number];
}

export interface TimelineEvent {
  id: number;
  minute: number;
  side: Side;
  kind: "goal" | "yellow" | "red" | "sub" | "half" | "full" | "kickoff" | "chance";
  player?: string;
  other?: string;
  shot?: Shot;
  score: [number, number];
}

export interface Match {
  seed: number;
  tactic: Tactic;
  teams: [Team, Team];
  passes: Pass[];
  defs: DefAction[];
  duels: Duel[];
  shots: Shot[];
  timeline: TimelineEvent[];
  ratings: Record<string, number[]>;
  momentum: number[];
  players: Record<string, Player>;
}

export const FULL_TIME = 90;
export const PITCH_LENGTH = 105;

const FORMATIONS: Record<string, [string, Role, number, number][]> = {
  "4-2-3-1": [
    ["GK", "GK", 5, 50],
    ["RB", "FB", 30, 13],
    ["CB", "CB", 21, 37],
    ["CB", "CB", 21, 63],
    ["LB", "FB", 30, 87],
    ["DM", "DM", 39, 40],
    ["DM", "DM", 39, 60],
    ["RW", "W", 62, 17],
    ["AM", "AM", 60, 50],
    ["LW", "W", 62, 83],
    ["ST", "ST", 76, 50],
  ],
  "4-3-3": [
    ["GK", "GK", 5, 50],
    ["RB", "FB", 30, 13],
    ["CB", "CB", 21, 37],
    ["CB", "CB", 21, 63],
    ["LB", "FB", 30, 87],
    ["DM", "DM", 37, 50],
    ["CM", "CM", 51, 32],
    ["CM", "CM", 51, 68],
    ["RW", "W", 70, 16],
    ["ST", "ST", 76, 50],
    ["LW", "W", 70, 84],
  ],
};

const SQUADS: { name: string; short: string; formation: string; numbers: number[]; names: string[]; subs: [number, string, number][] }[] = [
  {
    name: "Northvale",
    short: "NOR",
    formation: "4-2-3-1",
    numbers: [1, 2, 4, 5, 3, 6, 8, 7, 10, 11, 9],
    names: ["Okafor", "Lindqvist", "Brandt", "Achter", "Silvano", "Hale", "Moreau", "Kowal", "Navarro", "Ibe", "Pryce"],
    subs: [[17, "Ruiz", 9], [14, "Danso", 7], [21, "Varga", 6]],
  },
  {
    name: "Port Ember",
    short: "EMB",
    formation: "4-3-3",
    numbers: [1, 2, 4, 5, 3, 6, 8, 10, 7, 9, 11],
    names: ["Castell", "Duarte", "Fenwick", "Gallo", "Ishaq", "Juric", "Kerr", "Lomax", "Mbeki", "Ostrander", "Tanaka"],
    subs: [[19, "Quist", 8], [15, "Rhee", 6], [22, "Sowa", 9]],
  },
];

const PASS_WEIGHT: Record<Role, number> = { GK: 0.5, CB: 1.5, FB: 1.2, DM: 1.6, CM: 1.4, AM: 1.1, W: 0.9, ST: 0.55 };
const DEF_WEIGHT: Record<Role, number> = { GK: 0.15, CB: 1.6, FB: 1.3, DM: 1.5, CM: 1.0, AM: 0.6, W: 0.55, ST: 0.35 };
const SHOT_WEIGHT: Record<Role, number> = { GK: 0, CB: 0.25, FB: 0.25, DM: 0.45, CM: 0.8, AM: 1.6, W: 1.5, ST: 2.6 };
const LINE_SHIFT: Record<Role, number> = { GK: 0.25, CB: 1, FB: 1, DM: 0.85, CM: 0.75, AM: 0.6, W: 0.55, ST: 0.45 };

interface TacticProfile {
  shift: number;
  press: number;
  defRate: number;
  possession: number;
  shotRate: number;
  counterXg: number;
  concede: number;
  concedeXg: number;
}

const TACTICS: Record<Tactic, TacticProfile> = {
  press: { shift: 9, press: 0.15, defRate: 1.35, possession: 5, shotRate: 1.18, counterXg: 1, concede: 0.85, concedeXg: 1.3 },
  block: { shift: -12, press: 0.03, defRate: 1.05, possession: -12, shotRate: 0.72, counterXg: 1.25, concede: 1.2, concedeXg: 0.78 },
};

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

function xgAt(x: number, y: number): number {
  const along = ((100 - x) / 100) * PITCH_LENGTH;
  const off = ((y - 50) / 100) * 68;
  const dist = Math.hypot(along, off);
  let angle = Math.atan2(7.32 * along, along * along + off * off - 13.4);
  if (angle < 0) angle += Math.PI;
  return clamp(1 / (1 + Math.exp(-(-1.9 + 2.4 * angle - 0.09 * dist))), 0.01, 0.8);
}

function buildTeam(side: Side): Team {
  const squad = SQUADS[side];
  const shape = FORMATIONS[squad.formation];
  const starters: Player[] = shape.map(([pos, role, x, y], i) => ({
    id: `${side}-${squad.numbers[i]}`,
    side,
    number: squad.numbers[i],
    name: squad.names[i],
    role,
    pos,
    x,
    y,
    starter: true,
    on: 0,
    off: FULL_TIME,
  }));
  const subs: Player[] = squad.subs.map(([number, name, replaces], i) => {
    const out = starters.find((p) => p.number === replaces) ?? starters[10];
    const minute = [61, 70, 79][i];
    out.off = minute;
    return { ...out, id: `${side}-${number}`, number, name, starter: false, on: minute, off: FULL_TIME };
  });
  return { name: squad.name, short: squad.short, formation: squad.formation, players: [...starters, ...subs] };
}

export function simulate(seed: number, tactic: Tactic): Match {
  const rand = rng(seed * 7919 + 31);
  const teams: [Team, Team] = [buildTeam(0), buildTeam(1)];
  const players: Record<string, Player> = {};
  teams.forEach((t) => t.players.forEach((p) => (players[p.id] = p)));
  const profile: [TacticProfile, TacticProfile] = [TACTICS[tactic], { shift: 0, press: 0.07, defRate: 1.15, possession: 0, shotRate: 1, counterXg: 1, concede: 1, concedeXg: 1 }];
  const strength: [number, number] = [1 + rand() * 0.25, 1 + rand() * 0.25];

  const passes: Pass[] = [];
  const defs: DefAction[] = [];
  const duels: Duel[] = [];
  const shots: Shot[] = [];
  const timeline: TimelineEvent[] = [];
  const ratings: Record<string, number[]> = {};
  const rating: Record<string, number> = {};
  Object.values(players).forEach((p) => {
    rating[p.id] = 6.2;
    ratings[p.id] = [];
  });
  const momentum: number[] = [0];
  const score: [number, number] = [0, 0];
  const booked = new Set<string>();
  const sentOff = new Set<string>();
  let id = 0;
  let swing = (strength[0] - strength[1]) * 0.6 + profile[0].possession / 40;
  let smooth = 0;

  const bump = (pid: string, d: number) => (rating[pid] = clamp(rating[pid] + d, 3.5, 10));
  const onPitch = (side: Side, minute: number) => teams[side].players.filter((p) => p.on < minute && p.off >= minute && !sentOff.has(p.id));
  const where = (p: Player, minute: number, attacking: boolean) => {
    const shift = profile[p.side].shift * LINE_SHIFT[p.role] * (minute > 75 && score[p.side] > score[1 - p.side] ? 0.6 : 1);
    const phase = p.role === "GK" ? 0 : attacking ? 6 : -4;
    return {
      x: clamp(p.x + shift + phase + gauss(rand) * (p.role === "GK" ? 2 : 7), 1, 99),
      y: clamp(p.y + gauss(rand) * (p.role === "W" || p.role === "FB" ? 6 : 9), 2, 98),
    };
  };
  const push = (e: Omit<TimelineEvent, "id" | "score">) => timeline.push({ ...e, id: (id += 1), score: [score[0], score[1]] });

  push({ minute: 0, side: 0, kind: "kickoff" });
  Object.values(players).forEach((p) => ratings[p.id].push(p.starter ? rating[p.id] : NaN));

  for (let minute = 1; minute <= FULL_TIME; minute += 1) {
    swing = clamp(0.82 * swing + 0.18 * ((strength[0] - strength[1]) * 0.6 + profile[0].possession / 40) + gauss(rand) * 0.28, -1, 1);
    const share = clamp(0.5 + swing * 0.12 + profile[0].possession / 100 + (score[1] - score[0]) * 0.03, 0.22, 0.78);
    const threat: [number, number] = [0, 0];

    ([0, 1] as Side[]).forEach((side) => {
      const opp = (1 - side) as Side;
      const mine = onPitch(side, minute);
      const theirs = onPitch(opp, minute);
      const own = side === 0 ? share : 1 - share;
      const count = Math.max(2, Math.round(10 * own + gauss(rand) * 1.4));
      let lastPass: Pass | null = null;
      for (let k = 0; k < count; k += 1) {
        const passer = weighted(rand, mine, (p) => PASS_WEIGHT[p.role]);
        const a = where(passer, minute, true);
        const receiver = weighted(
          rand,
          mine.filter((p) => p.id !== passer.id),
          (p) => Math.exp(-Math.hypot(p.x - passer.x, p.y - passer.y) / 20) * (p.x > passer.x ? 1.35 : 1) * (p.role === "GK" ? 0.3 : 1),
        );
        const b = where(receiver, minute, true);
        const length = Math.hypot((b.x - a.x) * 1.05, (b.y - a.y) * 0.68);
        const long = length > 32;
        const ok = rand() < clamp(0.94 - profile[opp].press * (a.x > 50 ? 0.5 : 1.2) - (long ? 0.22 : 0) - (b.x > 75 ? 0.12 : 0), 0.35, 0.97);
        const prog = ok && b.x - a.x > 12 && b.x > 45;
        const pass: Pass = { minute, side, from: passer.id, to: receiver.id, x: a.x, y: a.y, ex: b.x, ey: b.y, ok, prog, long, key: false };
        passes.push(pass);
        bump(passer.id, ok ? 0.004 + (prog ? 0.018 : 0) : -0.008);
        if (ok) {
          lastPass = pass;
          threat[side] += Math.max(0, 0.002 * Math.exp(b.x / 22) - 0.002 * Math.exp(a.x / 22));
        }
        if (!ok && rand() < 0.35) {
          const winner = weighted(rand, theirs, (p) => DEF_WEIGHT[p.role] * Math.exp(-Math.abs(100 - p.x - a.x) / 25));
          const at = { x: 100 - a.x, y: 100 - a.y };
          const kind = rand() < 0.55 ? "Interception" : "Recovery";
          defs.push({ minute, side: opp, player: winner.id, kind, x: at.x, y: at.y, won: true });
          bump(winner.id, kind === "Interception" ? 0.045 : 0.02);
        }
      }

      const defending = theirs;
      const defCount = Math.round(0.55 * profile[opp].defRate * own * 2 + gauss(rand) * 0.5);
      for (let k = 0; k < defCount; k += 1) {
        const defender = weighted(rand, defending, (p) => DEF_WEIGHT[p.role]);
        const at = where(defender, minute, false);
        const roll = rand();
        const kind = at.x < 22 && roll < 0.35 ? "Clearance" : roll < 0.6 ? "Tackle" : roll < 0.82 ? "Aerial" : "Recovery";
        const won = kind === "Clearance" || kind === "Recovery" ? true : rand() < (kind === "Tackle" ? 0.64 : 0.5);
        defs.push({ minute, side: opp, player: defender.id, kind, x: at.x, y: at.y, won });
        bump(defender.id, won ? (kind === "Tackle" ? 0.06 : 0.03) : -0.035);
        if (kind === "Tackle" || kind === "Aerial") {
          const rival = weighted(rand, mine, (p) => Math.exp(-Math.hypot(100 - p.x - at.x, 100 - p.y - at.y) / 18));
          duels.push({ minute, side: opp, player: defender.id, won });
          duels.push({ minute, side, player: rival.id, won: !won });
          bump(rival.id, won ? -0.025 : 0.04);
        }
      }

      const runners = mine.filter((p) => p.role === "W" || p.role === "AM" || p.role === "ST" || p.role === "FB");
      if (runners.length && rand() < 0.55 * own * 2) {
        const runner = weighted(rand, runners, (p) => (p.role === "W" ? 2 : 1));
        const won = rand() < 0.47;
        duels.push({ minute, side, player: runner.id, won });
        bump(runner.id, won ? 0.06 : -0.03);
        const marker = weighted(rand, theirs, (p) => DEF_WEIGHT[p.role]);
        duels.push({ minute, side: opp, player: marker.id, won: !won });
      }

      const tacticShot = side === 0 ? profile[0].shotRate : profile[0].concede;
      const chance = 0.115 * strength[side] * tacticShot * (0.6 + own) * (mine.length < 11 ? 0.75 : 1);
      if (rand() < chance) {
        const penalty = rand() < 0.03;
        const shooter = penalty ? mine.find((p) => p.role === "ST") ?? mine[mine.length - 1] : weighted(rand, mine, (p) => SHOT_WEIGHT[p.role]);
        const quality = side === 0 ? profile[0].counterXg : profile[0].concedeXg;
        const r = penalty ? 0 : clamp((6 + 26 * rand() ** 1.1) / Math.sqrt(quality), 4, 34);
        const theta = penalty ? 0 : clamp(gauss(rand) * 0.55, -1.2, 1.2);
        const x = penalty ? 100 - (11 / PITCH_LENGTH) * 100 : clamp(100 - ((r * Math.cos(theta)) / PITCH_LENGTH) * 100, 55, 99.5);
        const y = penalty ? 50 : clamp(50 + ((r * Math.sin(theta)) / 68) * 100, 4, 96);
        const header = !penalty && 100 - x < 12 && rand() < 0.25;
        const xg = penalty ? 0.76 : clamp(xgAt(x, y) * (header ? 0.55 : 1), 0.01, 0.8);
        const direct = !penalty && lastPass && lastPass.to === shooter.id ? lastPass : null;
        const recent = passes.filter((p) => p.side === side && p.ok && p.minute === minute && p.from !== shooter.id).pop() ?? null;
        const assistPass = direct ?? (!penalty && rand() < 0.65 ? recent : null);
        if (assistPass) assistPass.key = true;
        const goal = rand() < xg;
        const roll = rand();
        const outcome: Shot["outcome"] = goal ? "Goal" : roll < 0.3 + xg * 0.4 ? "Saved" : roll < 0.56 ? "Blocked" : roll < 0.59 ? "Woodwork" : "Off target";
        if (goal) score[side] += 1;
        const shot: Shot = {
          id: (id += 1),
          minute,
          side,
          player: shooter.id,
          assist: assistPass ? assistPass.from : null,
          x,
          y,
          xg,
          outcome,
          body: penalty ? "Penalty" : header ? "Header" : rand() < 0.68 ? "Right foot" : "Left foot",
          score: [score[0], score[1]],
        };
        shots.push(shot);
        threat[side] += Math.min(0.12, xg * 0.6);
        bump(shooter.id, goal ? 0.9 : outcome === "Saved" ? 0.1 : outcome === "Woodwork" ? 0.08 : -0.03);
        if (assistPass) bump(assistPass.from, goal ? 0.55 : 0.16);
        const keeper = theirs.find((p) => p.role === "GK");
        if (keeper && outcome === "Saved") bump(keeper.id, 0.22);
        if (goal) {
          mine.forEach((p) => bump(p.id, 0.05));
          theirs.forEach((p) => bump(p.id, p.role === "GK" ? -0.28 : p.role === "CB" || p.role === "FB" ? -0.16 : -0.04));
          push({ minute, side, kind: "goal", player: shooter.id, other: assistPass?.from, shot });
        } else if (xg >= 0.2 || outcome === "Woodwork") {
          push({ minute, side, kind: "chance", player: shooter.id, shot });
        }
      }

      if (rand() < 0.02) {
        const player = weighted(
          rand,
          mine.filter((p) => p.role !== "GK"),
          (p) => DEF_WEIGHT[p.role] + (side === 0 && profile[0].press > 0.1 ? 0.3 : 0),
        );
        if (booked.has(player.id) && rand() < 0.5) {
          sentOff.add(player.id);
          bump(player.id, -1.2);
          push({ minute, side, kind: "red", player: player.id });
        } else if (!booked.has(player.id)) {
          booked.add(player.id);
          bump(player.id, -0.25);
          push({ minute, side, kind: "yellow", player: player.id });
        }
      }
    });

    teams.forEach((t) =>
      t.players
        .filter((p) => !p.starter && p.on === minute)
        .forEach((p) => push({ minute, side: p.side, kind: "sub", player: p.id, other: t.players.find((o) => o.starter && o.off === minute)?.id })),
    );

    smooth = 0.55 * smooth + 0.45 * (threat[0] - threat[1]);
    momentum.push(clamp(smooth * 260, -100, 100));
    if (minute === 45) push({ minute, side: 0, kind: "half" });
    if (minute === FULL_TIME) push({ minute, side: 0, kind: "full" });
    Object.values(players).forEach((p) => ratings[p.id].push(p.on < minute || p.starter ? rating[p.id] : NaN));
  }

  return { seed, tactic, teams, passes, defs, duels, shots, timeline, ratings, momentum, players };
}

export function scoreAt(match: Match, minute: number): [number, number] {
  const goals = match.shots.filter((s) => s.outcome === "Goal" && s.minute <= minute);
  return [goals.filter((g) => g.side === 0).length, goals.filter((g) => g.side === 1).length];
}

export function ratingAt(match: Match, pid: string, minute: number): number | null {
  const v = match.ratings[pid]?.[Math.min(minute, FULL_TIME)];
  return v === undefined || Number.isNaN(v) ? null : v;
}

export function activeAt(p: Player, minute: number): boolean {
  return p.starter ? true : p.on <= minute;
}
