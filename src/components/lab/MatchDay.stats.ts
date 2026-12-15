import { PITCH_LENGTH, type Match, type Player, type Role, type Side } from "@/components/lab/MatchDay.engine";

export interface PlayerStats {
  minutes: number;
  touches: number;
  passes: number;
  passesOk: number;
  keyPasses: number;
  assists: number;
  progressive: number;
  duels: number;
  duelsWon: number;
  tackles: number;
  interceptions: number;
  defActions: number;
  shots: number;
  onTarget: number;
  xg: number;
  goals: number;
}

export interface Node {
  id: string;
  number: number;
  x: number;
  y: number;
  count: number;
  sub: boolean;
}

export interface Link {
  a: string;
  b: string;
  count: number;
}

export interface Network {
  nodes: Node[];
  links: Link[];
  verticality: number;
  medianHeight: number;
  passes: number;
}

export interface Defence {
  zones: number[][];
  players: Node[];
  compactness: number;
  line: number;
  actions: number;
}

export const COLS = 6;
export const ROWS = 4;

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function zoneOf(x: number, y: number): [number, number] {
  const c = Math.min(COLS - 1, Math.max(0, Math.floor((x / 100) * COLS)));
  const r = Math.min(ROWS - 1, Math.max(0, Math.floor(((100 - y) / 100) * ROWS)));
  return [r, c];
}

function emptyZones(): number[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 0));
}

export function minutesPlayed(p: Player, minute: number): number {
  return Math.max(0, Math.min(minute, p.off) - p.on);
}

export function playerStats(match: Match, pid: string, minute: number): PlayerStats {
  const p = match.players[pid];
  const s: PlayerStats = { minutes: minutesPlayed(p, minute), touches: 0, passes: 0, passesOk: 0, keyPasses: 0, assists: 0, progressive: 0, duels: 0, duelsWon: 0, tackles: 0, interceptions: 0, defActions: 0, shots: 0, onTarget: 0, xg: 0, goals: 0 };
  for (const pass of match.passes) {
    if (pass.minute > minute) break;
    if (pass.from === pid) {
      s.passes += 1;
      s.touches += 1;
      if (pass.ok) s.passesOk += 1;
      if (pass.key) s.keyPasses += 1;
      if (pass.prog) s.progressive += 1;
    } else if (pass.to === pid && pass.ok) s.touches += 1;
  }
  for (const d of match.defs) {
    if (d.minute > minute) break;
    if (d.player !== pid) continue;
    s.defActions += 1;
    s.touches += 1;
    if (d.kind === "Tackle" && d.won) s.tackles += 1;
    if (d.kind === "Interception") s.interceptions += 1;
  }
  for (const d of match.duels) {
    if (d.minute > minute) break;
    if (d.player !== pid) continue;
    s.duels += 1;
    if (d.won) s.duelsWon += 1;
  }
  for (const shot of match.shots) {
    if (shot.minute > minute) break;
    if (shot.player === pid) {
      s.shots += 1;
      s.touches += 1;
      s.xg += shot.xg;
      if (shot.outcome === "Goal" || shot.outcome === "Saved") s.onTarget += 1;
      if (shot.outcome === "Goal") s.goals += 1;
    }
    if (shot.assist === pid && shot.outcome === "Goal") s.assists += 1;
  }
  return s;
}

export function touchZones(match: Match, pid: string, minute: number): number[][] {
  const zones = emptyZones();
  const add = (x: number, y: number) => {
    const [r, c] = zoneOf(x, y);
    zones[r][c] += 1;
  };
  for (const pass of match.passes) {
    if (pass.minute > minute) break;
    if (pass.from === pid) add(pass.x, pass.y);
    else if (pass.to === pid && pass.ok) add(pass.ex, pass.ey);
  }
  match.defs.forEach((d) => d.minute <= minute && d.player === pid && add(d.x, d.y));
  match.shots.forEach((s) => s.minute <= minute && s.player === pid && add(s.x, s.y));
  return zones;
}

export function network(match: Match, side: Side, minute: number): Network {
  const sums = new Map<string, { x: number; y: number; n: number }>();
  const pairs = new Map<string, number>();
  const heights: number[] = [];
  let forward = 0;
  let completed = 0;
  const touch = (id: string, x: number, y: number) => {
    const s = sums.get(id) ?? { x: 0, y: 0, n: 0 };
    s.x += x;
    s.y += y;
    s.n += 1;
    sums.set(id, s);
  };
  for (const p of match.passes) {
    if (p.minute > minute) break;
    if (p.side !== side) continue;
    touch(p.from, p.x, p.y);
    heights.push((p.x / 100) * PITCH_LENGTH);
    if (!p.ok) continue;
    completed += 1;
    touch(p.to, p.ex, p.ey);
    const dx = (p.ex - p.x) * 1.05;
    const dy = (p.ey - p.y) * 0.68;
    if (dx > 0 && Math.abs(Math.atan2(dy, dx)) < Math.PI / 4) forward += 1;
    const key = p.from < p.to ? `${p.from}|${p.to}` : `${p.to}|${p.from}`;
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
  const nodes: Node[] = match.teams[side].players
    .filter((pl) => sums.has(pl.id))
    .map((pl) => {
      const s = sums.get(pl.id) ?? { x: pl.x, y: pl.y, n: 1 };
      return { id: pl.id, number: pl.number, x: s.x / s.n, y: s.y / s.n, count: s.n, sub: !pl.starter };
    });
  const links = [...pairs.entries()].map(([k, count]) => {
    const [a, b] = k.split("|");
    return { a, b, count };
  });
  return { nodes, links, verticality: completed ? (forward / completed) * 100 : 0, medianHeight: median(heights), passes: completed };
}

export function defence(match: Match, side: Side, minute: number): Defence {
  const zones = emptyZones();
  const sums = new Map<string, { x: number; y: number; n: number }>();
  const lineX: number[] = [];
  let actions = 0;
  for (const d of match.defs) {
    if (d.minute > minute) break;
    if (d.side !== side) continue;
    actions += 1;
    const [r, c] = zoneOf(d.x, d.y);
    zones[r][c] += 1;
    const s = sums.get(d.player) ?? { x: 0, y: 0, n: 0 };
    s.x += d.x;
    s.y += d.y;
    s.n += 1;
    sums.set(d.player, s);
    const role = match.players[d.player].role;
    if (role === "CB" || role === "FB") lineX.push(d.x);
  }
  const players: Node[] = match.teams[side].players
    .filter((pl) => sums.has(pl.id))
    .map((pl) => {
      const s = sums.get(pl.id) ?? { x: 0, y: 0, n: 1 };
      return { id: pl.id, number: pl.number, x: s.x / s.n, y: s.y / s.n, count: s.n, sub: !pl.starter };
    });
  const outfield = players.filter((p) => match.players[p.id].role !== "GK");
  const spread = outfield.length > 1 ? Math.max(...outfield.map((p) => p.x)) - Math.min(...outfield.map((p) => p.x)) : 0;
  const width = outfield.length > 1 ? Math.max(...outfield.map((p) => p.y)) - Math.min(...outfield.map((p) => p.y)) : 0;
  const compactness = 100 - ((spread / 100) * (width / 100)) * 100;
  const line = lineX.length ? (lineX.reduce((a, b) => a + b, 0) / lineX.length / 100) * PITCH_LENGTH : 0;
  return { zones, players, compactness, line, actions };
}

export interface TeamStats {
  possession: number;
  tilt: number;
  passes: number;
  accuracy: number;
  longBalls: number;
  progressive: number;
  tackles: number;
  interceptions: number;
  clearances: number;
  aerials: number;
  shots: number;
  onTarget: number;
  xg: number;
}

export function teamStats(match: Match, minute: number): [TeamStats, TeamStats] {
  const make = (): TeamStats => ({ possession: 0, tilt: 0, passes: 0, accuracy: 0, longBalls: 0, progressive: 0, tackles: 0, interceptions: 0, clearances: 0, aerials: 0, shots: 0, onTarget: 0, xg: 0 });
  const out: [TeamStats, TeamStats] = [make(), make()];
  const attempts = [0, 0];
  const final = [0, 0];
  for (const p of match.passes) {
    if (p.minute > minute) break;
    attempts[p.side] += 1;
    if (p.x > 66) final[p.side] += 1;
    if (p.ok) out[p.side].passes += 1;
    if (p.long) out[p.side].longBalls += 1;
    if (p.prog) out[p.side].progressive += 1;
  }
  for (const d of match.defs) {
    if (d.minute > minute) break;
    const t = out[d.side];
    if (d.kind === "Tackle" && d.won) t.tackles += 1;
    if (d.kind === "Interception") t.interceptions += 1;
    if (d.kind === "Clearance") t.clearances += 1;
    if (d.kind === "Aerial" && d.won) t.aerials += 1;
  }
  for (const s of match.shots) {
    if (s.minute > minute) break;
    const t = out[s.side];
    t.shots += 1;
    t.xg += s.xg;
    if (s.outcome === "Goal" || s.outcome === "Saved") t.onTarget += 1;
  }
  const total = attempts[0] + attempts[1] || 1;
  const tilt = final[0] + final[1] || 1;
  ([0, 1] as Side[]).forEach((i) => {
    out[i].possession = (attempts[i] / total) * 100;
    out[i].tilt = (final[i] / tilt) * 100;
    out[i].accuracy = attempts[i] ? (out[i].passes / attempts[i]) * 100 : 0;
  });
  return out;
}

export const RADAR_AXES = ["Passing", "Creativity", "Threat", "Duels", "Defending", "Involvement"];
const RADAR_MAX = [75, 3.5, 0.9, 100, 14, 110];
const ROLE_AVERAGE: Record<Role, number[]> = {
  GK: [28, 0.05, 0, 55, 2, 38],
  CB: [52, 0.3, 0.06, 62, 10, 70],
  FB: [44, 0.9, 0.08, 52, 8, 72],
  DM: [55, 0.9, 0.08, 55, 9, 78],
  CM: [48, 1.3, 0.15, 50, 6, 70],
  AM: [36, 2.1, 0.3, 46, 3.5, 62],
  W: [28, 1.8, 0.32, 45, 3, 55],
  ST: [18, 1.2, 0.55, 44, 2.5, 42],
};

export function radar(match: Match, pid: string, minute: number): { player: number[]; average: number[] } {
  const p = match.players[pid];
  const s = playerStats(match, pid, minute);
  const per90 = (v: number) => (s.minutes > 0 ? (v / s.minutes) * 90 : 0);
  const raw = [per90(s.passesOk), per90(s.keyPasses), per90(s.xg), s.duels ? (s.duelsWon / s.duels) * 100 : 0, per90(s.defActions), per90(s.touches)];
  const norm = (v: number, i: number) => Math.min(100, (v / RADAR_MAX[i]) * 100);
  return { player: raw.map(norm), average: ROLE_AVERAGE[p.role].map(norm) };
}
