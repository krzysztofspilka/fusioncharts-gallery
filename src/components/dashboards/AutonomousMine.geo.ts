/**
 * Site layout for the Ardena Iron operations centre: four fictional open pits, their haul
 * roads, shovels and crushers, and the rail line to two ports.
 *
 * Pit maps use one template in map units (0 to 100 across, 0 to 62 up, about 50 m a unit).
 * Each pit scales the template and two of them mirror it, so the four maps differ.
 * Pure data and geometry: no React, no randomness.
 */

export interface Pt {
  x: number;
  y: number;
}

export const MAP_W = 100;
export const MAP_H = 62;
/** Metres per map unit, for tooltips. */
export const UNIT_M = 50;

/* Paths ---------------------------------------------------------------------------------------- */

export interface Path {
  pts: Pt[];
  /** Distance from the first point to each point. */
  cum: number[];
  len: number;
}

function makePath(pts: Pt[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1] };
}

/** The point at distance `d`, with the unit direction of travel there. */
export function pointAt(path: Path, d: number): { x: number; y: number; dx: number; dy: number } {
  const { pts, cum, len } = path;
  const t = Math.max(0, Math.min(len, d));
  let i = 1;
  while (i < pts.length - 1 && cum[i] < t) i++;
  const a = pts[i - 1];
  const b = pts[i];
  const seg = cum[i] - cum[i - 1] || 1;
  const f = (t - cum[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: (b.x - a.x) / seg, dy: (b.y - a.y) / seg };
}

/* Mines ---------------------------------------------------------------------------------------- */

export type Dest = "K1" | "K2" | "D";

interface ShovelDef {
  /** Short name on the map, for example S1. */
  short: string;
  ore: boolean;
  /** Iron content of the ore at this face, in %. */
  fe: number;
  /** On the pit floor: its loaded trucks climb the whole main ramp, and it can reroute via the south ramp. */
  deep: boolean;
  /** Position on the pit ellipse for shovels on the benches: angle in degrees and radius fraction. */
  at: [number, number];
  dest: Dest;
  trucks: number;
}

export interface MineDef {
  id: string;
  name: string;
  /** Two-letter prefix for trucks, shovels and crushers. */
  code: string;
  mirror: boolean;
  scale: number;
  crushers: Exclude<Dest, "D">[];
  shovels: ShovelDef[];
  /** The product railed from this mine. */
  grade: string;
  /** The port that takes its trains. */
  port: number;
}

export const COMPANY = "Ardena Iron";

export const MINES: MineDef[] = [
  {
    id: "mulga",
    name: "Mulga Bend",
    code: "MB",
    mirror: false,
    scale: 1,
    crushers: ["K1", "K2"],
    grade: "Mulga Lump",
    port: 0,
    shovels: [
      { short: "S1", ore: true, fe: 63.0, deep: true, at: [250, 0.14], dest: "K1", trucks: 7 },
      { short: "S2", ore: true, fe: 62.0, deep: true, at: [40, 0.12], dest: "K2", trucks: 7 },
      { short: "S3", ore: true, fe: 61.7, deep: false, at: [122, 0.6], dest: "K1", trucks: 7 },
      { short: "S4", ore: true, fe: 62.5, deep: false, at: [72, 0.52], dest: "K2", trucks: 7 },
      { short: "S5", ore: false, fe: 0, deep: false, at: [36, 0.74], dest: "D", trucks: 7 },
      { short: "S6", ore: false, fe: 0, deep: false, at: [138, 0.82], dest: "D", trucks: 7 },
    ],
  },
  {
    id: "kite",
    name: "Red Kite",
    code: "RK",
    mirror: true,
    scale: 0.95,
    crushers: ["K1"],
    grade: "Kite Fines",
    port: 0,
    shovels: [
      { short: "S1", ore: true, fe: 63.2, deep: true, at: [250, 0.12], dest: "K1", trucks: 9 },
      { short: "S2", ore: true, fe: 60.9, deep: false, at: [112, 0.56], dest: "K1", trucks: 7 },
      { short: "S3", ore: true, fe: 61.5, deep: false, at: [62, 0.6], dest: "K1", trucks: 7 },
      { short: "S4", ore: false, fe: 0, deep: false, at: [136, 0.78], dest: "D", trucks: 7 },
      { short: "S5", ore: false, fe: 0, deep: false, at: [32, 0.8], dest: "D", trucks: 6 },
    ],
  },
  {
    id: "gidgee",
    name: "Gidgee Flat",
    code: "GF",
    mirror: false,
    scale: 0.9,
    crushers: ["K1"],
    grade: "Gidgee Fines",
    port: 1,
    shovels: [
      { short: "S1", ore: true, fe: 61.0, deep: true, at: [250, 0.12], dest: "K1", trucks: 7 },
      { short: "S2", ore: true, fe: 60.3, deep: false, at: [100, 0.58], dest: "K1", trucks: 7 },
      { short: "S3", ore: false, fe: 0, deep: false, at: [48, 0.7], dest: "D", trucks: 7 },
      { short: "S4", ore: false, fe: 0, deep: false, at: [134, 0.78], dest: "D", trucks: 7 },
    ],
  },
  {
    id: "ochre",
    name: "Ochre Bluff",
    code: "OB",
    mirror: true,
    scale: 0.86,
    crushers: ["K1"],
    grade: "Ochre Blend",
    port: 1,
    shovels: [
      { short: "S1", ore: true, fe: 62.9, deep: true, at: [250, 0.12], dest: "K1", trucks: 9 },
      { short: "S2", ore: true, fe: 62.1, deep: false, at: [84, 0.56], dest: "K1", trucks: 8 },
      { short: "S3", ore: false, fe: 0, deep: false, at: [126, 0.76], dest: "D", trucks: 7 },
    ],
  },
];

/* Pit template --------------------------------------------------------------------------------- */

const C: Pt = { x: 38, y: 31 };
const RX = 30;
const RY = 23;
const RAMP_STEPS = 20;
/** Shovels on the benches join the main ramp at or above this step, so a fault below it only blocks the floor. */
const UPPER_JOIN = 6;
/** The low part of the main ramp, where the scenario fault happens: steps 1 to 5. */
export const LOW_RAMP: [number, number] = [1, 5];

const rad = (deg: number) => (deg * Math.PI) / 180;

function ell(deg: number, f: number, s: number): Pt {
  return { x: C.x + RX * s * f * Math.cos(rad(deg)), y: C.y + RY * s * f * Math.sin(rad(deg)) };
}

function spiral(from: number, to: number, s: number): Pt[] {
  return Array.from({ length: RAMP_STEPS + 1 }, (_, k) => ell(from + ((to - from) * k) / RAMP_STEPS, 0.2 + (0.8 * k) / RAMP_STEPS, s));
}

const BENCHES = [1, 0.78, 0.56, 0.34];

function bench(f: number, s: number, phase: number): Pt[] {
  return Array.from({ length: 49 }, (_, k) => {
    const deg = (k * 360) / 48;
    const w = 1 + 0.045 * Math.sin(rad(deg * 3 + phase)) + 0.025 * Math.cos(rad(deg * 5 - phase));
    return ell(deg, f * w, s);
  });
}

const HUB: Pt = { x: 76, y: 33 };
const K1: Pt = { x: 88, y: 46 };
const K2: Pt = { x: 90, y: 21 };
const DUMP: Pt = { x: 84, y: 8.5 };

const LEGS: Record<Dest, Pt[]> = {
  K1: [HUB, { x: 82, y: 40 }, K1],
  K2: [HUB, { x: 84, y: 27 }, K2],
  D: [HUB, { x: 79, y: 20 }, DUMP],
};

/* Built layout --------------------------------------------------------------------------------- */

type RoadKind = "ramp" | "road";

interface RouteRange {
  id: string;
  kind: RoadKind;
  /** Route distance where this piece starts and ends. */
  from: number;
  to: number;
  /** Distance along the named road where the route enters it. */
  local: number;
}

export interface Route {
  path: Path;
  ranges: RouteRange[];
}

interface ShovelGeo {
  pos: Pt;
  routes: [Route, Route | null];
}

interface Line {
  id: string;
  kind: "bench" | "road" | "ramp" | "dump";
  pts: Pt[];
}

export interface PitGeo {
  lines: Line[];
  shovels: ShovelGeo[];
  crushers: Pt[];
  dump: Pt;
  /** Main ramp as a path, for placing faults. */
  ramp: Path;
  rampSteps: Pt[];
  /** Label anchors for the two ramps. */
  mainLabel: Pt;
  southLabel: Pt;
}

function flip(p: Pt, mirror: boolean): Pt {
  return mirror ? { x: MAP_W - p.x, y: p.y } : p;
}

function buildRoute(pieces: { id: string; kind: RoadKind; pts: Pt[]; local?: number }[]): Route {
  const pts: Pt[] = [];
  const ranges: RouteRange[] = [];
  let d = 0;
  for (const piece of pieces) {
    const path = makePath(piece.pts);
    const start = pts.length ? 1 : 0;
    // Pieces share their end points, so skip the first point after the first piece.
    for (let i = start; i < piece.pts.length; i++) pts.push(piece.pts[i]);
    ranges.push({ id: piece.id, kind: piece.kind, from: d, to: d + path.len, local: piece.local ?? 0 });
    d += path.len;
  }
  return { path: makePath(pts), ranges };
}

function buildPit(def: MineDef): PitGeo {
  const s = def.scale;
  const F = (p: Pt) => flip(p, def.mirror);
  const FF = (pts: Pt[]) => pts.map(F);
  // Everything is laid out unmirrored, then flipped once.
  const main = spiral(200, 10, s);
  const south = spiral(340, 170, s);
  const junction: Pt = { x: C.x, y: C.y - 1.5 * s };
  const east = main[main.length - 1];
  const west = south[south.length - 1];
  const eastRoad: Pt[] = [east, { x: (east.x + HUB.x) / 2, y: (east.y + HUB.y) / 2 + 0.6 }, HUB];
  const northRoad: Pt[] = [west, { x: 5, y: 46 }, { x: 15, y: 56.5 }, { x: 38, y: 59 }, { x: 61, y: 57 }, { x: 73, y: 48 }, HUB];
  const mainPath = makePath(main);
  const spurs: Pt[][] = [];

  const shovels: ShovelGeo[] = def.shovels.map((sh) => {
    const leg = FF(LEGS[sh.dest]);
    const pos = ell(sh.at[0], sh.at[1], s);
    if (sh.deep) {
      spurs.push(FF([pos, junction]));
      const a = buildRoute([
        { id: `spur-${sh.short}`, kind: "road", pts: FF([pos, junction, main[0]]) },
        { id: "main", kind: "ramp", pts: FF(main), local: 0 },
        { id: "east", kind: "road", pts: FF(eastRoad) },
        { id: `to-${sh.dest}`, kind: "road", pts: leg },
      ]);
      const b = buildRoute([
        { id: `spur-${sh.short}-s`, kind: "road", pts: FF([pos, junction, south[0]]) },
        { id: "south", kind: "ramp", pts: FF(south), local: 0 },
        { id: "north", kind: "road", pts: FF(northRoad) },
        { id: `to-${sh.dest}`, kind: "road", pts: leg },
      ]);
      return { pos: F(pos), routes: [a, b] };
    }
    let join = UPPER_JOIN;
    let best = Infinity;
    for (let k = UPPER_JOIN; k < main.length - 2; k++) {
      const dd = Math.hypot(main[k].x - pos.x, main[k].y - pos.y);
      if (dd < best) {
        best = dd;
        join = k;
      }
    }
    spurs.push(FF([pos, main[join]]));
    const a = buildRoute([
      { id: `spur-${sh.short}`, kind: "road", pts: FF([pos, main[join]]) },
      { id: "main", kind: "ramp", pts: FF(main.slice(join)), local: mainPath.cum[join] },
      { id: "east", kind: "road", pts: FF(eastRoad) },
      { id: `to-${sh.dest}`, kind: "road", pts: leg },
    ]);
    return { pos: F(pos), routes: [a, null] };
  });

  const dumpOutline = Array.from({ length: 25 }, (_, k) => {
    const deg = (k * 360) / 24;
    const w = 1 + 0.12 * Math.sin(rad(deg * 3 + 20));
    return { x: DUMP.x + 6.5 * w * Math.cos(rad(deg)), y: DUMP.y + 4.4 * w * Math.sin(rad(deg)) };
  });

  const lines: Line[] = [
    ...BENCHES.map((f, i) => ({ id: `bench${i}`, kind: "bench" as const, pts: FF(bench(f, s, 40 + i * 25)) })),
    { id: "dump", kind: "dump", pts: FF(dumpOutline) },
    { id: "south", kind: "ramp", pts: FF(south) },
    { id: "north", kind: "road", pts: FF(northRoad) },
    { id: "floor", kind: "road", pts: FF([main[0], junction, south[0]]) },
    { id: "main", kind: "ramp", pts: FF(main) },
    { id: "east", kind: "road", pts: FF(eastRoad) },
    ...def.crushers.map((k) => ({ id: `to-${k}`, kind: "road" as const, pts: FF(LEGS[k]) })),
    { id: "to-D", kind: "road", pts: FF(LEGS.D) },
    ...spurs.map((pts, i) => ({ id: `spur${i}`, kind: "road" as const, pts })),
  ];
  return {
    lines,
    shovels,
    crushers: def.crushers.map((k) => F(k === "K1" ? K1 : K2)),
    dump: F(DUMP),
    ramp: makePath(FF(main)),
    rampSteps: FF(main),
    mainLabel: F(main[Math.round(RAMP_STEPS * 0.55)]),
    southLabel: F(south[Math.round(RAMP_STEPS * 0.5)]),
  };
}

export const PITS: PitGeo[] = MINES.map(buildPit);

/* Fleet ---------------------------------------------------------------------------------------- */

export interface ShovelRef {
  mine: number;
  /** Index within the mine. */
  local: number;
  name: string;
  def: ShovelDef;
}

export const SHOVELS: ShovelRef[] = MINES.flatMap((m, mi) => m.shovels.map((def, local) => ({ mine: mi, local, name: `${m.code}-${def.short}`, def })));

export interface CrusherRef {
  mine: number;
  dest: Exclude<Dest, "D">;
  name: string;
}

export const CRUSHERS: CrusherRef[] = MINES.flatMap((m, mi) => m.crushers.map((dest) => ({ mine: mi, dest, name: `${m.name} ${dest === "K1" ? "C1" : "C2"}` })));

export const crusherIndex = (mine: number, dest: Exclude<Dest, "D">) => CRUSHERS.findIndex((c) => c.mine === mine && c.dest === dest);

export interface TruckRef {
  mine: number;
  shovel: number;
  name: string;
}

export const TRUCKS: TruckRef[] = (() => {
  const out: TruckRef[] = [];
  MINES.forEach((m, mi) => {
    let n = 0;
    SHOVELS.forEach((sh, si) => {
      if (sh.mine !== mi) return;
      for (let k = 0; k < sh.def.trucks; k++) out.push({ mine: mi, shovel: si, name: `${m.code}-${String(++n).padStart(2, "0")}` });
    });
  });
  return out;
})();

/* Rail ----------------------------------------------------------------------------------------- */

export interface RailNode {
  id: string;
  name: string;
  kind: "mine" | "junction" | "port";
  x: number;
  y: number;
}

export const RAIL_NODES: RailNode[] = [
  { id: "PA", name: "Port Ardena", kind: "port", x: 24, y: 88 },
  { id: "CW", name: "Cape Wren", kind: "port", x: 76, y: 88 },
  { id: "EJ", name: "Emu Junction", kind: "junction", x: 30, y: 52 },
  { id: "SJ", name: "Saltbush Junction", kind: "junction", x: 68, y: 50 },
  { id: "MB", name: "Mulga Bend", kind: "mine", x: 9, y: 14 },
  { id: "RK", name: "Red Kite", kind: "mine", x: 38, y: 12 },
  { id: "GF", name: "Gidgee Flat", kind: "mine", x: 62, y: 12 },
  { id: "OB", name: "Ochre Bluff", kind: "mine", x: 91, y: 16 },
];

/** Track sections with their length in km. The network is 1,700 km in all. */
export const RAIL_LINKS: { from: string; to: string; km: number }[] = [
  { from: "MB", to: "EJ", km: 240 },
  { from: "RK", to: "EJ", km: 180 },
  { from: "EJ", to: "PA", km: 320 },
  { from: "GF", to: "SJ", km: 210 },
  { from: "OB", to: "SJ", km: 260 },
  { from: "SJ", to: "CW", km: 300 },
  { from: "EJ", to: "SJ", km: 190 },
];

/** Each mine's line to its port, as node ids. */
const RAIL_ROUTES: string[][] = [
  ["MB", "EJ", "PA"],
  ["RK", "EJ", "PA"],
  ["GF", "SJ", "CW"],
  ["OB", "SJ", "CW"],
];

export const railNode = (id: string) => RAIL_NODES.find((n) => n.id === id)!;

function linkKm(a: string, b: string): number {
  const l = RAIL_LINKS.find((x) => (x.from === a && x.to === b) || (x.from === b && x.to === a));
  return l ? l.km : 0;
}

export const RAIL_KM = RAIL_ROUTES.map((r) => r.slice(1).reduce((sum, id, i) => sum + linkKm(r[i], id), 0));

/** Where a train is drawn: `km` from the mine along its line, nudged sideways so the two directions do not overlap. */
export function railPoint(mine: number, km: number, side: number): Pt & { at: string } {
  const r = RAIL_ROUTES[mine];
  let left = Math.max(0, Math.min(RAIL_KM[mine], km));
  for (let i = 1; i < r.length; i++) {
    const a = railNode(r[i - 1]);
    const b = railNode(r[i]);
    const seg = linkKm(r[i - 1], r[i]);
    if (left <= seg || i === r.length - 1) {
      const f = Math.min(1, left / seg);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const n = Math.hypot(dx, dy) || 1;
      return { x: a.x + dx * f + (-dy / n) * side, y: a.y + dy * f + (dx / n) * side, at: `${a.name} to ${b.name}` };
    }
    left -= seg;
  }
  const end = railNode(r[r.length - 1]);
  return { x: end.x, y: end.y, at: end.name };
}
