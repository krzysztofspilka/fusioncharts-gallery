/**
 * The fictional Mont Selvane ski area: 24 lifts, six sectors, 85 anemometers and the planned works.
 * Map positions are axis units on the lift map, 0 to 100 across and 0 (valley) to 100 (summit) up, with north at the top.
 */

export const RESORT = "Mont Selvane";

export type LiftType = "gondola" | "chair" | "tbar";

export interface LiftDef {
  id: string;
  name: string;
  type: LiftType;
  /** What the operator calls it, such as "Detachable six-seat chair". */
  kind: string;
  sector: number;
  from: [number, number];
  to: [number, number];
  altBottom: number;
  altTop: number;
  /** Slope length in metres. */
  length: number;
  towers: number;
  /** Design capacity, people per hour. */
  cap: number;
  /** Design rope speed, m/s. */
  speed: number;
  /** People per carrier. */
  seats: number;
  /** Wind at the critical tower as a share of the summit wind. */
  exposure: number;
  /** Demand weight against capacity. */
  attract: number;
  /** Carries skiers up from the valley, so it is busiest in the morning. */
  base?: boolean;
  /** Where most of its skiers go when it stops. */
  alt?: string;
  /** Tower with the critical anemometer. */
  critical: number;
  /** Detachable carriers come off the rope at night. */
  detach: boolean;
}

export const SECTORS = ["Village", "Larchwood", "North Ridge", "Summit", "Sun Bowl", "Glacier"] as const;

export const LIFTS: LiftDef[] = [
  { id: "G1", name: "Selvane Summit", type: "gondola", kind: "10-seat gondola", sector: 3, from: [50, 52], to: [55, 91], altBottom: 2150, altTop: 3050, length: 2600, towers: 9, cap: 2400, speed: 6, seats: 10, exposure: 0.97, attract: 1.05, alt: "C7", critical: 9, detach: true },
  { id: "G2", name: "Village Express", type: "gondola", kind: "10-seat gondola", sector: 0, from: [50, 9], to: [50, 47], altBottom: 1450, altTop: 2150, length: 3100, towers: 14, cap: 3600, speed: 6, seats: 10, exposure: 0.45, attract: 0.82, base: true, critical: 11, detach: true },
  { id: "G3", name: "Larchwood", type: "gondola", kind: "8-seat gondola", sector: 1, from: [17, 12], to: [19, 52], altBottom: 1520, altTop: 2350, length: 2900, towers: 12, cap: 2800, speed: 6, seats: 8, exposure: 0.55, attract: 0.8, base: true, critical: 10, detach: true },
  { id: "G4", name: "Sun Bowl", type: "gondola", kind: "10-seat gondola", sector: 4, from: [83, 10], to: [80, 54], altBottom: 1500, altTop: 2450, length: 3000, towers: 13, cap: 3000, speed: 6, seats: 10, exposure: 0.5, attract: 0.8, base: true, critical: 12, detach: true },
  { id: "G5", name: "Glacier Express", type: "gondola", kind: "10-seat gondola", sector: 5, from: [81, 58], to: [87, 88], altBottom: 2450, altTop: 3100, length: 2200, towers: 8, cap: 2000, speed: 6, seats: 10, exposure: 0.85, attract: 0.86, critical: 7, detach: true },
  { id: "G6", name: "North Ridge", type: "gondola", kind: "8-seat gondola", sector: 2, from: [21, 56], to: [27, 84], altBottom: 2350, altTop: 2780, length: 1700, towers: 7, cap: 2400, speed: 5.5, seats: 8, exposure: 0.8, attract: 0.78, critical: 6, detach: true },
  { id: "C1", name: "Alder", type: "chair", kind: "Fixed-grip quad chair", sector: 0, from: [37, 9], to: [33, 30], altBottom: 1460, altTop: 1800, length: 1100, towers: 11, cap: 1800, speed: 2.4, seats: 4, exposure: 0.3, attract: 0.62, critical: 8, detach: false },
  { id: "C2", name: "Rowan", type: "chair", kind: "Detachable quad chair", sector: 0, from: [61, 10], to: [65, 33], altBottom: 1470, altTop: 1900, length: 1500, towers: 12, cap: 2400, speed: 5, seats: 4, exposure: 0.35, attract: 0.74, critical: 9, detach: true },
  { id: "C3", name: "Gentian", type: "chair", kind: "Detachable six-seat chair", sector: 1, from: [8, 24], to: [7, 48], altBottom: 1600, altTop: 2200, length: 1800, towers: 14, cap: 3000, speed: 5, seats: 6, exposure: 0.5, attract: 0.78, critical: 11, detach: true },
  { id: "C4", name: "Marmot", type: "chair", kind: "Fixed-grip quad chair", sector: 1, from: [25, 30], to: [34, 46], altBottom: 1750, altTop: 2100, length: 1200, towers: 10, cap: 1800, speed: 2.4, seats: 4, exposure: 0.45, attract: 0.7, critical: 7, detach: false },
  { id: "C5", name: "Ptarmigan", type: "chair", kind: "Detachable quad chair", sector: 2, from: [13, 60], to: [15, 82], altBottom: 2300, altTop: 2700, length: 1400, towers: 11, cap: 2400, speed: 5, seats: 4, exposure: 0.52, attract: 0.76, critical: 9, detach: true },
  { id: "C6", name: "Kestrel", type: "chair", kind: "Fixed-grip double chair", sector: 2, from: [34, 61], to: [38, 79], altBottom: 2250, altTop: 2650, length: 1300, towers: 10, cap: 1200, speed: 2.2, seats: 2, exposure: 0.66, attract: 0.7, critical: 8, detach: false },
  { id: "C7", name: "Ibex Express", type: "chair", kind: "Detachable six-seat chair", sector: 3, from: [57, 50], to: [65, 82], altBottom: 2150, altTop: 2900, length: 2300, towers: 16, cap: 3000, speed: 5, seats: 6, exposure: 0.7, attract: 1.0, critical: 13, detach: true },
  { id: "C8", name: "Chamois", type: "chair", kind: "Detachable quad chair", sector: 3, from: [43, 53], to: [44, 75], altBottom: 2150, altTop: 2600, length: 1500, towers: 12, cap: 2400, speed: 5, seats: 4, exposure: 0.5, attract: 0.78, critical: 10, detach: true },
  { id: "C9", name: "Juniper", type: "chair", kind: "Detachable six-seat chair", sector: 4, from: [70, 16], to: [72, 45], altBottom: 1600, altTop: 2200, length: 1900, towers: 15, cap: 3000, speed: 5, seats: 6, exposure: 0.45, attract: 0.8, critical: 12, detach: true },
  { id: "C10", name: "Arnica", type: "chair", kind: "Fixed-grip quad chair", sector: 4, from: [91, 20], to: [93, 45], altBottom: 1650, altTop: 2150, length: 1300, towers: 11, cap: 1800, speed: 2.4, seats: 4, exposure: 0.45, attract: 0.66, critical: 9, detach: false },
  { id: "C11", name: "Lynx", type: "chair", kind: "Detachable quad chair", sector: 4, from: [73, 52], to: [68, 71], altBottom: 2300, altTop: 2700, length: 1400, towers: 11, cap: 2400, speed: 5, seats: 4, exposure: 0.55, attract: 0.76, critical: 8, detach: true },
  { id: "C12", name: "Falcon", type: "chair", kind: "Detachable six-seat chair", sector: 5, from: [92, 58], to: [94, 82], altBottom: 2450, altTop: 3000, length: 1900, towers: 14, cap: 3000, speed: 5, seats: 6, exposure: 0.85, attract: 0.8, critical: 11, detach: true },
  { id: "C13", name: "Saxifrage", type: "chair", kind: "Detachable quad chair", sector: 5, from: [76, 73], to: [82, 91], altBottom: 2700, altTop: 3050, length: 1300, towers: 10, cap: 2400, speed: 5, seats: 4, exposure: 0.9, attract: 0.76, critical: 8, detach: true },
  { id: "C14", name: "Larch", type: "chair", kind: "Fixed-grip double chair", sector: 0, from: [41, 22], to: [44, 39], altBottom: 1650, altTop: 1950, length: 1000, towers: 9, cap: 1200, speed: 2.2, seats: 2, exposure: 0.35, attract: 0.62, critical: 6, detach: false },
  { id: "T1", name: "Nursery", type: "tbar", kind: "T-bar", sector: 0, from: [44, 4], to: [43, 14], altBottom: 1450, altTop: 1520, length: 450, towers: 5, cap: 900, speed: 3, seats: 2, exposure: 0.25, attract: 0.6, critical: 4, detach: false },
  { id: "T2", name: "Glacier T-bar", type: "tbar", kind: "T-bar", sector: 5, from: [90, 86], to: [96, 96], altBottom: 3000, altTop: 3180, length: 900, towers: 8, cap: 1200, speed: 3.2, seats: 2, exposure: 0.95, attract: 0.7, critical: 6, detach: false },
  { id: "T3", name: "School", type: "tbar", kind: "T-bar", sector: 0, from: [56, 4], to: [58, 15], altBottom: 1450, altTop: 1540, length: 500, towers: 5, cap: 900, speed: 3, seats: 2, exposure: 0.25, attract: 0.6, critical: 4, detach: false },
  { id: "T4", name: "Col", type: "tbar", kind: "T-bar", sector: 3, from: [67, 84], to: [72, 94], altBottom: 2880, altTop: 3020, length: 800, towers: 7, cap: 1200, speed: 3.2, seats: 2, exposure: 0.85, attract: 0.7, critical: 5, detach: false },
];

export const LIFT_INDEX: Record<string, number> = Object.fromEntries(LIFTS.map((l, i) => [l.id, i]));

/** Lifts shown on the wind chart: the six with the most exposed critical towers. */
export const EXPOSED = ["G1", "G5", "G6", "C7", "C13", "T2"].map((id) => LIFT_INDEX[id]);

/** Line bearing from the bottom to the top station, degrees from north, on a map about 1.8 times wider than tall. */
export const BEARING: number[] = LIFTS.map((l) => {
  const dx = (l.to[0] - l.from[0]) * 1.8;
  const dy = l.to[1] - l.from[1];
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
});

/** Carriers on the rope in both directions when the lift runs at design spacing. */
export const CARRIERS: number[] = LIFTS.map((l) => {
  const spacing = (l.speed * l.seats * 3600) / l.cap;
  return Math.round((2 * l.length) / spacing);
});

export interface Sensor {
  name: string;
  /** Wind there as a share of the critical tower's. */
  factor: number;
  critical?: boolean;
}

/** 85 anemometers: five on each gondola, four on each detachable chair, three on each fixed-grip chair, one on each T-bar. */
export const SENSORS: Sensor[][] = LIFTS.map((l) => {
  const top: Sensor = { name: "Top station", factor: 0.92 };
  const crit: Sensor = { name: `Tower ${l.critical}`, factor: 1, critical: true };
  const bottom: Sensor = { name: "Bottom station", factor: 0.55 };
  const at = (n: number, factor: number): Sensor => ({ name: `Tower ${n}`, factor });
  if (l.type === "gondola") return [bottom, at(Math.max(2, Math.round(l.towers / 3)), 0.7), at(Math.round((l.towers * 2) / 3), 0.82), crit, top];
  if (l.type === "tbar") return [{ ...crit, name: `Tower ${l.critical}` }];
  if (l.detach) return [bottom, at(Math.round(l.towers / 2), 0.78), crit, top];
  return [bottom, crit, top];
});

export const SENSOR_COUNT = SENSORS.reduce((a, s) => a + s.length, 0);
export const GATE_COUNT = 120;
export const GUNS_INSTALLED = 180;

/** Periodic inspection interval in operating hours. */
export const INSPECT_LIMIT: Record<LiftType, number> = { gondola: 250, chair: 250, tbar: 300 };

/** Operating hours since the last periodic inspection, at midnight today. */
export const HOURS_AT_START: number[] = [168, 236, 142, 96, 188, 121, 205, 77, 228, 154, 113, 61, 219, 134, 182, 47, 92, 12, 201, 159, 88, 264, 39, 117];

export interface Work {
  row: string;
  label: string;
  /** Day after today and hour of day, so 0 and 7 is today at 07:00. */
  from: [number, number];
  to: [number, number];
}

/** Planned works for the next seven days. */
export const WORKS: Work[] = [
  { row: "C12 Falcon", label: "Rope splice and load test", from: [0, 7], to: [1, 7] },
  { row: "G2 Village Express", label: "Gearbox oil change", from: [1, 17], to: [2, 7] },
  { row: "C3 Gentian", label: "250 h inspection", from: [2, 5.5], to: [2, 8.5] },
  { row: "T2 Glacier T-bar", label: "Track rebuild", from: [3, 7], to: [3, 17] },
  { row: "Snowmaking", label: "Pipe test in Larchwood", from: [4, 17], to: [5, 6] },
  { row: "G4 Sun Bowl", label: "Grip inspection", from: [5, 16.5], to: [6, 7.5] },
  { row: "C7 Ibex Express", label: "Brake test", from: [6, 5.5], to: [6, 8.5] },
];

/** Lifts closed for today's planned works, and the T-bar waiting for avalanche control, with the hour it opens. */
export const CLOSED_TODAY: Record<number, { reason: string; until: number | null }> = {
  [LIFT_INDEX.C12]: { reason: "Rope splice and load test", until: null },
  [LIFT_INDEX.T4]: { reason: "Waiting for avalanche control", until: 12.5 * 3600 },
};

export const DANGER_WORD = ["", "Low", "Moderate", "Considerable", "High", "Very high"] as const;

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"] as const;
export const ROSE = COMPASS;

const COMPASS_WORDS = [
  "north",
  "north-northeast",
  "northeast",
  "east-northeast",
  "east",
  "east-southeast",
  "southeast",
  "south-southeast",
  "south",
  "south-southwest",
  "southwest",
  "west-southwest",
  "west",
  "west-northwest",
  "northwest",
  "north-northwest",
];

const compassIndex = (deg: number) => Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
export const compass = (deg: number) => COMPASS[compassIndex(deg)];
export const compassWord = (deg: number) => COMPASS_WORDS[compassIndex(deg)];

export const liftLabel = (i: number) => `${LIFTS[i].id} ${LIFTS[i].name}`;
