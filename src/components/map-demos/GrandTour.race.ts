/**
 * The race model for the grand tour stage. Pure and deterministic: every number on the
 * page is a function of the race clock, so the scrubber can jump anywhere at once.
 *
 * The breakaway sets the pace from the gradient. Every other group is described by its
 * time gap to the breakaway at each kilometre, the way gaps are measured at a real race:
 * how long after the breakaway passed a point does this group pass it. Positions come from
 * inverting those passing times. Riders move between groups as the peloton reaches the
 * kilometre where each one is dropped.
 */
import { rng } from "@/lib/data";
import { altitudeAt, gradientAt, STAGE_KM } from "./GrandTour.geo";

/* Clock. */

/** Model ticks once a second; each tick advances the race by `speed` seconds. */
export const TICK_MS = 1000;

export function clock(t: number): string {
  const s = Math.max(0, Math.round(t));
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** A time gap as m:ss, or h:mm:ss past an hour. */
export function gapText(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s >= 3600) return clock(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* Pace. */

const STEP = 0.1;
const N = Math.round(STAGE_KM / STEP) + 1;
const kmOf = (i: number) => Math.min(STAGE_KM, i * STEP);

/** Breakaway speed in km/h on a gradient in %. Climbing speed follows a steady 1,480 m an hour of climbing. */
function paceKmh(g: number): number {
  if (g >= 1) return Math.min(42 - 1.5 * g, 1480 / (10 * g));
  if (g > -1) return 42 - 1.5 * g;
  return Math.min(66, 42 + 3.6 * -g);
}

/* Gaps to the breakaway, seconds, by kilometre. Shape-preserving cubic, so the lines never overshoot. */

type Curve = (km: number) => number;

function pchip(points: [number, number][]): Curve {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = new Array<number>(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (xs[i + 1] < x) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Kilometre marks of the story. */
const BREAK_KM = 6;
const GRUPPETTO_KM = 74;
const CHASE_FROM = 118;
const CHASE_CAUGHT = 172.5;
const ABSORBED = STAGE_KM - 3;
const TWENTY_TO_GO = STAGE_KM - 20;

/** Peloton behind the breakaway: 6:02 at the foot of the Tourmalet, 1:40 with 20 km to go, then the final climb. */
const PELOTON: Curve = pchip([
  [0, 0],
  [BREAK_KM, 0],
  [12, 70],
  [20, 150],
  [30, 230],
  [43, 300],
  [56, 340],
  [66, 358],
  [73, 362],
  [92, 300],
  [109, 268],
  [121.8, 225],
  [134.3, 200],
  [147.5, 150],
  [TWENTY_TO_GO, 100],
  [162.8, 96],
  [169.8, 78],
  [CHASE_CAUGHT, 60],
  [175, 34],
  [177, 13],
  [ABSORBED, 0],
  [STAGE_KM, 0],
]);

/** Three riders attack out of the peloton on the Aspin and are caught on the final climb. */
const CHASE_RAW: Curve = pchip([
  [121.8, 205],
  [134.3, 160],
  [147.5, 95],
  [TWENTY_TO_GO, 48],
  [162.8, 45],
  [166, 47],
  [169.8, 60],
  [171.5, 64],
  [CHASE_CAUGHT, 60],
]);
const CHASE: Curve = (km) => {
  if (km <= CHASE_FROM || km >= CHASE_CAUGHT) return PELOTON(km);
  // From the attack to the top of the Aspin the three pull away from the peloton steadily.
  if (km < 121.8) return PELOTON(CHASE_FROM) + ((CHASE_RAW(121.8) - PELOTON(CHASE_FROM)) * (km - CHASE_FROM)) / (121.8 - CHASE_FROM);
  return Math.min(PELOTON(km), CHASE_RAW(km));
};

/** The gruppetto's deficit to the peloton, from the foot of the Tourmalet. */
const BEHIND_PELOTON: Curve = pchip([
  [GRUPPETTO_KM, 0],
  [80, 90],
  [86, 240],
  [92, 480],
  [101, 470],
  [109, 470],
  [116, 560],
  [121.8, 640],
  [134.3, 650],
  [141, 760],
  [147.5, 870],
  [TWENTY_TO_GO, 880],
  [162.8, 880],
  [172, 1150],
  [ABSORBED, 1350],
  [STAGE_KM, 1440],
]);
const GRUPPETTO: Curve = (km) => PELOTON(km) + (km <= GRUPPETTO_KM ? 0 : BEHIND_PELOTON(km));

/* Passing times at every 100 m, for each group. */

export type GroupId = "break" | "chase" | "peloton" | "gruppetto";
const GROUP_IDS: GroupId[] = ["break", "chase", "peloton", "gruppetto"];
export const GROUP_NAME: Record<GroupId, string> = { break: "Breakaway", chase: "Chasers", peloton: "Peloton", gruppetto: "Gruppetto" };

const TB = new Float64Array(N);
for (let i = 1; i < N; i++) TB[i] = TB[i - 1] + ((kmOf(i) - kmOf(i - 1)) / paceKmh(gradientAt(kmOf(i - 1)))) * 3600;

function passing(gap: Curve): Float64Array {
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) out[i] = TB[i] + gap(kmOf(i));
  // Guard: passing times must rise along the road.
  for (let i = 1; i < N; i++) if (out[i] <= out[i - 1]) out[i] = out[i - 1] + 0.5;
  return out;
}

const PASS: Record<GroupId, Float64Array> = {
  break: TB,
  chase: passing(CHASE),
  peloton: passing(PELOTON),
  gruppetto: passing(GRUPPETTO),
};

/** When a group passes a kilometre. */
export function passAt(group: GroupId, km: number): number {
  const arr = PASS[group];
  const f = Math.max(0, Math.min(STAGE_KM, km)) / STEP;
  const i = Math.min(N - 2, Math.floor(f));
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
}

/** Where a group is at race time t. */
function positionOf(group: GroupId, t: number): number {
  const arr = PASS[group];
  if (t <= 0) return 0;
  if (t >= arr[N - 1]) return STAGE_KM;
  let lo = 0;
  let hi = N - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= t) lo = mid;
    else hi = mid;
  }
  return Math.min(STAGE_KM, kmOf(lo) + ((t - arr[lo]) / (arr[hi] - arr[lo])) * STEP);
}

/** Where the head of the race is at time t: the breakaway while it is clear, otherwise the peloton. */
export function headKmAt(t: number): number {
  return Math.max(positionOf("break", t), positionOf("peloton", t));
}

/* Key moments. */

export const T_BREAK = passAt("peloton", BREAK_KM);
const T_GRUPPETTO = passAt("peloton", GRUPPETTO_KM);
const T_CHASE = passAt("peloton", CHASE_FROM);
const T_CAUGHT = passAt("peloton", CHASE_CAUGHT);
const T_ABSORBED = passAt("peloton", ABSORBED);
const T_WIN = passAt("peloton", STAGE_KM);
const T_LAST = passAt("gruppetto", STAGE_KM);
/** The scrubber runs to two minutes after the gruppetto finishes. */
export const END_T = Math.ceil(T_LAST + 120);
/** Time cut: 16 % of the winner's time, a common figure for a hard mountain stage. */
export const TIME_CUT = Math.round(T_WIN * 0.16);

/** The page opens with the breakaway on the descent of the Tourmalet and the gruppetto still climbing. */
export const START_T = Math.round(passAt("break", 100));

/** Run scenario: 20 km to go until the stage is won, in about 60 seconds. */
export const SCENARIO_SECONDS = 60;
export const SCENARIO_FROM = Math.round(passAt("break", TWENTY_TO_GO));
export const SCENARIO_TO = Math.ceil(T_WIN + 4);

/* Teams and riders. All fictional. */

export interface Team {
  name: string;
  color: string;
}

export const TEAMS: Team[] = [
  { name: "Cobalt Ridge", color: "#2f6fe0" },
  { name: "Marigold Racing", color: "#f2b705" },
  { name: "Nordvik Pro", color: "#18a999" },
  { name: "Solano Cycling", color: "#ff7a00" },
  { name: "Velox Alpine", color: "#e8443a" },
  { name: "Basaltina", color: "#3a3f4b" },
  { name: "Verdeluce", color: "#2fb344" },
  { name: "Ferrovia Rossa", color: "#b3122e" },
  { name: "Halcyon Coast", color: "#69c3ff" },
  { name: "Granitek", color: "#8d6e63" },
  { name: "Lumena Velo", color: "#ffe14d" },
  { name: "Rosalind Cycling", color: "#ff5fa2" },
  { name: "Orcadia", color: "#1d3f91" },
  { name: "Sierra Clara", color: "#8bc34a" },
  { name: "Brightwater", color: "#5c6bc0" },
  { name: "Quarzite", color: "#9e9e9e" },
  { name: "Tidewell", color: "#00acc1" },
  { name: "Mistral Ouest", color: "#7a4cff" },
  { name: "Coppervale", color: "#c76b29" },
  { name: "Ivory Peaks", color: "#ecebe4" },
];

type Role = "break" | "chase" | "fav" | "rider";

export interface Rider {
  id: number;
  name: string;
  team: number;
  role: Role;
  /** Peloton position at which the rider is dropped to the back, or Infinity. */
  drop: number;
}

const FIRST = ["Antoine", "Bastien", "Clément", "Damien", "Elias", "Florian", "Gaspard", "Hugo", "Jules", "Mathis", "Noé", "Pieter", "Bram", "Daan", "Joris", "Sander", "Mikel", "Iker", "Unai", "Pablo", "Diego", "Marco", "Matteo", "Davide", "Kasper", "Tobias", "Anders", "Ethan", "Oliver", "Callum", "Lachlan", "Felipe", "Santiago", "Luka", "Matej", "Lukas", "Felix", "Nils", "Emil", "Adrià", "Rémi", "Thibault", "Arnaud", "Jesper", "Rasmus", "Owen", "Finn", "Teo", "Milan", "Aurélien"];
const LAST = ["Delorme", "Fabre", "Garnier", "Lemaire", "Marchand", "Perrin", "Rouvière", "Vasseur", "Brunet", "Lacombe", "Claes", "Verlinden", "Hendrickx", "De Wolf", "Visser", "De Groot", "Mulder", "Smit", "Arrieta", "Ibarra", "Salcedo", "Navarro", "Lozano", "Etxeberria", "Bellandi", "Galli", "Marchetti", "Rinaldi", "Sartori", "Testa", "Lund", "Holm", "Dahl", "Strand", "Haugen", "Nygård", "Ashby", "Calder", "Fenwick", "Pryce", "Whitlock", "Keane", "Cardona", "Restrepo", "Ospina", "Zuluaga", "Kranjc", "Zupan", "Hribar", "Brandt", "Krüger", "Vogt", "Wendt", "Moser", "Imhof", "Kessler", "Duarte", "Pires", "Lindqvist", "Sjöberg", "Okafor", "Varga", "Horvat", "Novotný", "Kowal", "Ferreira", "Aubry", "Bonnard", "Carrel", "Daval"];

/** Riders who abandoned on earlier stages: 8 of the 160 starters. */
const ABANDONED = new Set([13, 37, 58, 71, 94, 117, 131, 150]);

const RIDERS: Rider[] = (() => {
  const r = rng(20261217);
  const names = new Set<string>();
  const out: Rider[] = [];
  let id = 0;
  while (names.size < 160) {
    const name = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    if (names.has(name)) continue;
    names.add(name);
    const team = Math.floor(id / 8);
    if (!ABANDONED.has(id)) out.push({ id, name, team, role: "rider", drop: Infinity });
    id++;
  }
  // Breakaway: six riders from six teams. Chasers: three. Favourites: the twelve who finish with the front group.
  const pick = (team: number, k: number) => out.filter((x) => x.team === team)[k];
  const breakers = [pick(3, 1), pick(7, 2), pick(10, 0), pick(13, 3), pick(16, 1), pick(19, 2)];
  breakers.forEach((x, i) => {
    x.role = "break";
    // After the catch, four of them cannot hold the pace.
    x.drop = i < 4 ? ABSORBED + 0.6 + i * 0.5 : Infinity;
  });
  const chasers = [pick(1, 2), pick(5, 0), pick(12, 1)];
  chasers.forEach((x, i) => {
    x.role = "chase";
    x.drop = CHASE_CAUGHT + 1 + i * 0.6;
  });
  const favs = [pick(0, 0), pick(2, 0), pick(4, 0), pick(8, 0), pick(17, 0), pick(0, 1), pick(11, 0), pick(14, 0), pick(6, 0), pick(9, 0), pick(15, 0), pick(18, 0)];
  favs.forEach((x) => (x.role = "fav"));
  // Everyone else is dropped on one of the four climbs.
  const rest = out.filter((x) => x.role === "rider");
  const order = rest.map((x) => ({ x, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.x);
  const bands: [number, number, number][] = [
    [62, GRUPPETTO_KM, 91],
    [18, 112, 121.5],
    [21, 137, 147],
    [30, 164.5, 180.5],
  ];
  let k = 0;
  for (const [count, from, to] of bands) {
    for (let j = 0; j < count && k < order.length; j++, k++) order[k].drop = from + ((to - from) * (j + r() * 0.9)) / count;
  }
  for (; k < order.length; k++) order[k].drop = 164.5 + r() * 16;
  return out;
})();

const BREAKAWAY = RIDERS.filter((x) => x.role === "break");
const CHASERS = RIDERS.filter((x) => x.role === "chase");
const FAVOURITES = RIDERS.filter((x) => x.role === "fav");
export const WINNER = FAVOURITES[1];
/* The race at one moment. */

export interface GroupNow {
  id: GroupId;
  name: string;
  km: number;
  riders: number;
  /** Seconds behind the head of the race, measured at this group's position. */
  gapToHead: number;
  /** Seconds behind the group ahead, or 0 for the head. */
  gapToPrev: number;
  speed: number;
  altitude: number;
  gradient: number;
  finished: boolean;
}

export interface RaceNow {
  t: number;
  /** Groups on the road, head of the race first. */
  groups: GroupNow[];
  head: GroupNow;
  /** Breakaway lead over the peloton, seconds, or null once it is caught or before it forms. */
  lead: number | null;
  started: boolean;
  /** Front group has crossed the line. */
  won: boolean;
}

function exists(group: GroupId, t: number): boolean {
  switch (group) {
    case "break":
      return t >= T_BREAK && t < T_ABSORBED;
    case "chase":
      return t >= T_CHASE && t < T_CAUGHT;
    case "gruppetto":
      return t >= T_GRUPPETTO;
    case "peloton":
      return true;
  }
}

/** Small, repeatable wobble so live speeds do not look ruled. */
function wobble(t: number, salt: number): number {
  const a = Math.sin(t / 37 + salt * 1.7) + Math.sin(t / 11.3 + salt * 0.9) * 0.6 + Math.sin(t / 5.1 + salt * 2.3) * 0.35;
  return a / 1.95;
}

/** Speed of a group in km/h at time t. */
export function speedOf(group: GroupId, t: number): number {
  const km = positionOf(group, t);
  if (km >= STAGE_KM || t <= 0) return 0;
  const a = passAt(group, km);
  const b = passAt(group, Math.min(STAGE_KM, km + 0.2));
  const v = b > a ? (0.2 / (b - a)) * 3600 : 0;
  return Math.max(0, v * (1 + 0.035 * wobble(t, GROUP_IDS.indexOf(group))));
}

/** Where every rider is: group id per rider, at time t. */
function groupOfRider(r: Rider, t: number): GroupId {
  const pel = positionOf("peloton", t);
  if (r.role === "break" && exists("break", t)) return "break";
  if (r.role === "chase" && exists("chase", t)) return "chase";
  return pel >= r.drop && exists("gruppetto", t) ? "gruppetto" : "peloton";
}

export function membersOf(group: GroupId, t: number): Rider[] {
  return RIDERS.filter((r) => groupOfRider(r, t) === group);
}

export function raceAt(t: number): RaceNow {
  const counts: Record<GroupId, number> = { break: 0, chase: 0, peloton: 0, gruppetto: 0 };
  for (const r of RIDERS) counts[groupOfRider(r, t)]++;
  const on = GROUP_IDS.filter((g) => exists(g, t) && counts[g] > 0);
  const raw = on.map((id) => ({ id, km: positionOf(id, t) }));
  raw.sort((a, b) => b.km - a.km || GROUP_IDS.indexOf(a.id) - GROUP_IDS.indexOf(b.id));
  const headId = raw[0].id;
  const groups: GroupNow[] = raw.map(({ id, km }, i) => {
    const finished = km >= STAGE_KM - 1e-6;
    // Gaps are passing-time differences at this group's position; a finished group's gap is fixed at the line.
    const at = finished ? STAGE_KM : km;
    const gapToHead = Math.max(0, passAt(id, at) - passAt(headId, at));
    const prev = i > 0 ? raw[i - 1].id : null;
    const gapToPrev = prev ? Math.max(0, passAt(id, at) - passAt(prev, at)) : 0;
    return {
      id,
      name: GROUP_NAME[id],
      km,
      riders: counts[id],
      gapToHead,
      gapToPrev,
      speed: speedOf(id, t),
      altitude: altitudeAt(km),
      gradient: gradientAt(km),
      finished,
    };
  });
  const brk = groups.find((g) => g.id === "break");
  const pel = groups.find((g) => g.id === "peloton")!;
  const lead = brk && pel ? Math.max(0, PELOTON(pel.km)) : null;
  return { t, groups, head: groups[0], lead, started: t > 0, won: t >= T_WIN };
}

/** Breakaway lead over the peloton at every whole kilometre the peloton has passed. */
export function leadByKm(t: number): (number | null)[] {
  const pel = positionOf("peloton", t);
  const out: (number | null)[] = [];
  for (let k = 0; k <= Math.floor(STAGE_KM); k++) out.push(k < BREAK_KM || k > pel || k > ABSORBED + 0.5 ? null : Math.max(0, Math.round(PELOTON(k))));
  return out;
}

/* Race radio. */

type RadioStatus = "normal" | "watch" | "critical";

export interface RadioItem {
  id: string;
  t: number;
  status: RadioStatus;
  title: string;
  detail: string;
}

const short = (r: Rider) => `${r.name} (${TEAMS[r.team].name})`;

/** First rider over each summit, for the climb panel. */
export const KOM: Record<string, Rider> = {
  tourmalet: BREAKAWAY[2],
  aspin: BREAKAWAY[4],
  peyresourde: BREAKAWAY[2],
  superbagneres: WINNER,
};

export const RADIO: RadioItem[] = (() => {
  const at = (km: number, g: GroupId = "break") => passAt(g, km);
  const items: RadioItem[] = [
    { id: "start", t: 0, status: "normal", title: "Flag drop in Pau", detail: `${RIDERS.length} riders start the queen stage. Four big climbs and 181 km to Superbagnères.` },
    { id: "break", t: T_BREAK, status: "watch", title: "Six riders go clear", detail: `${short(BREAKAWAY[0])} leads the move. The peloton lets them go.` },
    { id: "sprint", t: at(43), status: "normal", title: "Intermediate sprint in Lourdes", detail: `${short(BREAKAWAY[0])} takes the points. The breakaway leads by ${gapText(PELOTON(43))}.` },
    { id: "max", t: at(73, "peloton"), status: "normal", title: `Lead peaks at ${gapText(PELOTON(73))}`, detail: "The breakaway reaches Luz-Saint-Sauveur, the foot of the Tourmalet." },
    { id: "gruppetto", t: T_GRUPPETTO, status: "normal", title: "A gruppetto forms", detail: "The sprinters sit up on the lower slopes of the Tourmalet." },
    { id: "tourmalet", t: at(92), status: "normal", title: "First over the Tourmalet", detail: `${short(KOM.tourmalet)} takes 20 mountain points at 2,115 m.` },
    { id: "feed", t: at(109), status: "normal", title: "Feed zone in Sainte-Marie-de-Campan", detail: `Musettes for the breakaway. The peloton follows ${gapText(PELOTON(109))} later.` },
    { id: "chase", t: T_CHASE, status: "watch", title: "Three riders attack on the Aspin", detail: `${short(CHASERS[0])} leads the counter-attack out of the peloton.` },
    { id: "aspin", t: at(121.8), status: "normal", title: "First over the Aspin", detail: `${short(KOM.aspin)} crests with the breakaway.` },
    { id: "peyresourde", t: at(147.5), status: "normal", title: "First over the Peyresourde", detail: `${short(KOM.peyresourde)} leads into Haute-Garonne.` },
    { id: "twenty", t: SCENARIO_FROM, status: "watch", title: "20 km to go", detail: `The breakaway leads by ${gapText(PELOTON(TWENTY_TO_GO))}. The final climb starts in Luchon.` },
    { id: "final", t: at(162.8), status: "watch", title: "Final climb: Superbagnères", detail: "18.5 km at 6.3 %. The peloton's pacers move to the front." },
    { id: "caught", t: T_CAUGHT, status: "watch", title: "Chasers caught", detail: `The peloton swallows the counter-attack ${(STAGE_KM - CHASE_CAUGHT).toFixed(1)} km from the line.` },
    { id: "absorbed", t: T_ABSORBED, status: "critical", title: "Breakaway caught 3 km from the line", detail: "The gap reaches zero. The favourites have the stage to themselves." },
    { id: "win", t: T_WIN, status: "normal", title: `${WINNER.name} wins at Superbagnères`, detail: `${TEAMS[WINNER.team].name} take the queen stage in ${clock(T_WIN)}.` },
    { id: "last", t: T_LAST, status: "normal", title: "Gruppetto finishes", detail: `${gapText(T_LAST - T_WIN)} down, inside the ${gapText(TIME_CUT)} time cut.` },
  ];
  return items;
})();

export function radioUntil(t: number): RadioItem[] {
  return RADIO.filter((r) => r.t <= t).reverse();
}

;
