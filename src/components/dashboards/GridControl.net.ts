/**
 * Static network data for the grid control room. The substations, circuits and transformers are fictional; the
 * interconnectors are Great Britain's real ones, with real flows replayed from Elexon data.
 *
 * Positions are on a 0 to 100 canvas with y pointing up, the way the drag-node
 * chart reads them. Each voltage level is its own drawing: the 400 kV backbone
 * covers the whole country, the 275 kV ring is the capital, and the 132 kV
 * network is the wind and battery area behind Brackwater and Dunvale.
 */

import { REAL_LINKS } from "@/components/dashboards/GridControl.real";

export type Level = "400" | "275" | "132";
export const LEVELS: Level[] = ["400", "275", "132"];

/** 0 north, 1 midlands, 2 south. Drives ambient temperature and wind on the circuits. */
export type Region = 0 | 1 | 2;
export const REGION_NAMES = ["North", "Midlands", "South"] as const;

export interface Sub {
  id: string;
  name: string;
  short: string;
  level: Level;
  x: number;
  y: number;
  region: Region;
  /** Breaker interrupting rating, kA. */
  breaker: number;
  /** Fault level with no local synchronous plant, kA. */
  baseFault: number;
  /** The 400 kV substation whose plant sets this substation's fault level. */
  parent: string;
  /** Share of its network's demand. Only lower-level substations use it. */
  load?: number;
  /** Supply point weight: lower-level substations fed from the 400 kV grid through transformers. */
  supply?: number;
}

/** Generation, demand and response at each 400 kV substation. */
export interface Bus {
  /** Share of national demand served from this substation, including the networks below it. */
  demand: number;
  wind?: number;
  solar?: number;
  gas?: number;
  nuclear?: number;
  hydro?: number;
  biomass?: number;
  /** Frequency response held here, MW, by service: fast dynamic, primary, secondary, static. */
  response: [number, number, number, number];
}

export const SUBS: Sub[] = [
  // 400 kV backbone
  { id: "KP", name: "Kestrel Point", short: "Kestrel", level: "400", x: 66, y: 93, region: 0, breaker: 63, baseFault: 30, parent: "KP" },
  { id: "CM", name: "Corrin Moor", short: "Corrin", level: "400", x: 25, y: 87, region: 0, breaker: 63, baseFault: 29, parent: "CM" },
  { id: "BW", name: "Brackwater", short: "Brackw.", level: "400", x: 47, y: 74, region: 0, breaker: 63, baseFault: 37, parent: "BW" },
  { id: "DV", name: "Dunvale", short: "Dunvale", level: "400", x: 19, y: 60, region: 1, breaker: 63, baseFault: 39, parent: "DV" },
  { id: "EG", name: "Elmsgate", short: "Elmsgate", level: "400", x: 67, y: 61, region: 1, breaker: 63, baseFault: 40, parent: "EG" },
  { id: "GR", name: "Glenrook", short: "Glenrook", level: "400", x: 9, y: 41, region: 1, breaker: 63, baseFault: 33, parent: "GR" },
  { id: "HC", name: "Hollin Cross", short: "Hollin", level: "400", x: 41, y: 45, region: 1, breaker: 63, baseFault: 43, parent: "HC" },
  { id: "FM", name: "Farrowmere", short: "Farrow.", level: "400", x: 84, y: 45, region: 1, breaker: 63, baseFault: 31, parent: "FM" },
  { id: "MB", name: "Marrowby", short: "Marrowby", level: "400", x: 15, y: 22, region: 2, breaker: 63, baseFault: 40, parent: "MB" },
  { id: "TE", name: "Thurlow Edge", short: "Thurlow", level: "400", x: 44, y: 24, region: 2, breaker: 63, baseFault: 45, parent: "TE" },
  { id: "SM", name: "Saltmere", short: "Saltmere", level: "400", x: 75, y: 27, region: 2, breaker: 63, baseFault: 37, parent: "SM" },
  { id: "IV", name: "Ivelmouth", short: "Ivelm.", level: "400", x: 58, y: 7, region: 2, breaker: 63, baseFault: 36, parent: "IV" },

  // 275 kV ring around the capital
  { id: "TE2", name: "Thurlow Edge 275", short: "Thurlow", level: "275", x: 47, y: 48, region: 2, breaker: 40, baseFault: 27, parent: "TE", supply: 0.45, load: 0.14 },
  { id: "HC2", name: "Hollin Cross 275", short: "Hollin", level: "275", x: 18, y: 87, region: 1, breaker: 40, baseFault: 25, parent: "HC", supply: 0.3 },
  { id: "SM2", name: "Saltmere 275", short: "Saltmere", level: "275", x: 87, y: 45, region: 2, breaker: 40, baseFault: 23, parent: "SM", supply: 0.25 },
  { id: "QF", name: "Quarry Fold", short: "Quarry", level: "275", x: 52, y: 90, region: 2, breaker: 40, baseFault: 21, parent: "HC", load: 0.1 },
  { id: "RN", name: "Riverside North", short: "Riverside", level: "275", x: 82, y: 77, region: 2, breaker: 40, baseFault: 22, parent: "TE", load: 0.14 },
  { id: "KW", name: "Kilnworth", short: "Kilnworth", level: "275", x: 80, y: 12, region: 2, breaker: 40, baseFault: 19, parent: "SM", load: 0.12 },
  { id: "OS", name: "Oxlade Street", short: "Oxlade", level: "275", x: 50, y: 8, region: 2, breaker: 31.5, baseFault: 26.4, parent: "TE", load: 0.18 },
  { id: "LM", name: "Lowmere", short: "Lowmere", level: "275", x: 18, y: 16, region: 2, breaker: 40, baseFault: 20, parent: "TE", load: 0.12 },
  { id: "PM", name: "Penmarren", short: "Penmarren", level: "275", x: 9, y: 52, region: 2, breaker: 40, baseFault: 18, parent: "HC", load: 0.1 },
  { id: "WF", name: "Wrenfield", short: "Wrenfield", level: "275", x: 28, y: 32, region: 2, breaker: 40, baseFault: 21, parent: "TE", load: 0.1 },

  // 132 kV wind and battery network
  { id: "BW1", name: "Brackwater 132", short: "Brackw.", level: "132", x: 48, y: 84, region: 0, breaker: 31.5, baseFault: 17, parent: "BW", supply: 0.6 },
  { id: "DV1", name: "Dunvale 132", short: "Dunvale", level: "132", x: 22, y: 14, region: 1, breaker: 31.5, baseFault: 16, parent: "DV", supply: 0.4 },
  { id: "HM", name: "Haddon Mills", short: "Haddon", level: "132", x: 24, y: 62, region: 0, breaker: 25, baseFault: 13, parent: "BW", load: 0.18 },
  { id: "SV", name: "Stavely Moor", short: "Stavely", level: "132", x: 84, y: 90, region: 0, breaker: 25, baseFault: 10, parent: "BW" },
  { id: "FB", name: "Fenby", short: "Fenby", level: "132", x: 80, y: 60, region: 0, breaker: 25, baseFault: 12, parent: "BW", load: 0.16 },
  { id: "NH", name: "Netherhay", short: "Netherhay", level: "132", x: 52, y: 46, region: 1, breaker: 25, baseFault: 14, parent: "DV", load: 0.22 },
  { id: "BH", name: "Brindle Wharf", short: "Brindle", level: "132", x: 88, y: 28, region: 1, breaker: 25, baseFault: 11, parent: "DV" },
  { id: "YB", name: "Yarrowby", short: "Yarrowby", level: "132", x: 14, y: 92, region: 0, breaker: 25, baseFault: 9, parent: "BW" },
  { id: "OL", name: "Ostley", short: "Ostley", level: "132", x: 58, y: 12, region: 1, breaker: 25, baseFault: 13, parent: "DV", load: 0.24 },
  { id: "LH", name: "Larkhollow", short: "Larkh.", level: "132", x: 8, y: 38, region: 1, breaker: 25, baseFault: 10, parent: "DV", load: 0.2 },
];

export const SUB_BY_ID: Record<string, Sub> = Object.fromEntries(SUBS.map((s) => [s.id, s]));

export const BUSES: Record<string, Bus> = {
  KP: { demand: 0.02, wind: 4000, response: [0, 0, 0, 0] },
  CM: { demand: 0.03, wind: 3000, hydro: 1, response: [150, 0, 560, 420] },
  BW: { demand: 0.08, wind: 2000, response: [300, 0, 0, 0] },
  DV: { demand: 0.1, gas: 2000, solar: 1500, response: [150, 70, 0, 20] },
  EG: { demand: 0.09, gas: 3500, biomass: 2600, response: [0, 140, 100, 20] },
  GR: { demand: 0.04, gas: 1500, nuclear: 1200, response: [0, 35, 0, 0] },
  HC: { demand: 0.12, gas: 4000, solar: 1500, biomass: 600, response: [0, 175, 120, 40] },
  FM: { demand: 0.05, gas: 2000, wind: 4000, response: [0, 70, 0, 0] },
  MB: { demand: 0.09, gas: 2500, solar: 2500, response: [0, 105, 80, 0] },
  TE: { demand: 0.24, gas: 2500, solar: 2000, response: [250, 105, 0, 80] },
  SM: { demand: 0.09, wind: 1000, solar: 2500, response: [150, 0, 0, 0] },
  IV: { demand: 0.05, nuclear: 2360, solar: 2000, response: [0, 0, 0, 0] },
};

export interface CircuitDef {
  id: string;
  level: Level;
  from: string;
  to: string;
  /** Circuit number on a double circuit route. */
  n?: number;
  /** Loading at the circuit's busiest moment of the day. Sets its static rating. */
  design: number;
  /** Rated from the 14:05 case instead of the daily peak: the constrained boundary in the demo. */
  fromRef?: boolean;
  /** Out for maintenance: breakers open, drawn dashed. */
  outage?: boolean;
}

const c = (level: Level, from: string, to: string, design: number, n?: number, extra?: Partial<CircuitDef>): CircuitDef => ({
  id: `${from}-${to}${n ? `-${n}` : ""}`,
  level,
  from,
  to,
  n,
  design,
  ...extra,
});

export const CIRCUITS: CircuitDef[] = [
  c("400", "KP", "BW", 0.74, 1),
  c("400", "KP", "BW", 0.74, 2),
  c("400", "KP", "EG", 0.7),
  c("400", "CM", "BW", 0.62),
  c("400", "CM", "DV", 0.85, 1, { fromRef: true, outage: true }),
  c("400", "CM", "DV", 0.85, 2, { fromRef: true }),
  c("400", "BW", "DV", 0.84),
  c("400", "BW", "EG", 0.55, 1),
  c("400", "BW", "EG", 0.55, 2),
  c("400", "DV", "GR", 0.5),
  c("400", "DV", "HC", 0.85),
  c("400", "EG", "HC", 0.8),
  c("400", "EG", "FM", 0.6),
  c("400", "GR", "MB", 0.72),
  c("400", "HC", "TE", 0.88, 1),
  c("400", "HC", "TE", 0.88, 2),
  c("400", "HC", "MB", 0.6),
  c("400", "FM", "SM", 0.86),
  c("400", "MB", "TE", 0.78),
  c("400", "TE", "SM", 0.82),
  c("400", "SM", "IV", 0.62),
  c("400", "IV", "TE", 0.7),

  c("275", "HC2", "QF", 0.78),
  c("275", "QF", "RN", 0.6),
  c("275", "RN", "SM2", 0.66),
  c("275", "SM2", "KW", 0.8),
  c("275", "KW", "OS", 0.72),
  c("275", "OS", "LM", 0.55),
  c("275", "LM", "PM", 0.6),
  c("275", "PM", "HC2", 0.82),
  c("275", "TE2", "QF", 0.55),
  c("275", "TE2", "RN", 0.84),
  c("275", "TE2", "OS", 0.87, 1),
  c("275", "TE2", "OS", 0.87, 2),
  c("275", "TE2", "WF", 0.76),
  c("275", "WF", "LM", 0.62),

  c("132", "BW1", "HM", 0.78),
  c("132", "BW1", "SV", 0.72),
  c("132", "BW1", "NH", 0.82),
  c("132", "BW1", "YB", 0.66),
  c("132", "YB", "HM", 0.55),
  c("132", "HM", "LH", 0.62),
  c("132", "LH", "DV1", 0.7),
  c("132", "HM", "NH", 0.6),
  c("132", "NH", "FB", 0.62),
  c("132", "SV", "FB", 0.78),
  c("132", "FB", "BH", 0.86),
  c("132", "BH", "OL", 0.8),
  c("132", "OL", "DV1", 0.8),
  c("132", "NH", "OL", 0.66),
];

export function circuitName(def: CircuitDef): string {
  const a = SUB_BY_ID[def.from].name.replace(/ (275|132)$/, "");
  const b = SUB_BY_ID[def.to].name.replace(/ (275|132)$/, "");
  return `${a}–${b}${def.n ? ` ${def.n}` : ""}`;
}

export interface Link {
  id: string;
  name: string;
  /** The country at the far end. */
  short: string;
  bus: string;
  /** Capacity, MW. */
  cap: number;
  x: number;
  y: number;
}

/** Where each of Britain's interconnectors lands on this fictional network, and where its box sits. Schematic. */
const LANDING: Record<string, { bus: string; x: number; y: number }> = {
  NSL: { bus: "KP", x: 88, y: 97 },
  MOY: { bus: "CM", x: 7, y: 96 },
  VKL: { bus: "FM", x: 93, y: 60 },
  IFA: { bus: "SM", x: 93, y: 34 },
  ELC: { bus: "SM", x: 93, y: 19 },
  IF2: { bus: "IV", x: 79, y: 5 },
  GRN: { bus: "MB", x: 7, y: 8 },
  EWC: { bus: "GR", x: 7, y: 27 },
  BRN: { bus: "TE", x: 30, y: 5 },
  NEM: { bus: "EG", x: 93, y: 76 },
};

/** Great Britain's interconnectors, in the order of the real flows in `LINK_MW`. */
export const LINKS: Link[] = REAL_LINKS.map((l) => {
  const [name, short] = l.name.split(", ");
  return { id: l.id, name, short, cap: l.cap, ...LANDING[l.id] };
});

/** The interconnector that trips in the simulated incident: the biggest import at 14:05 on the replay day. */
export const TRIP_LINK = "BRN";

export interface Unit {
  name: string;
  bus: string;
  mw: number;
}

/** Single units that could be the largest loss, besides the interconnectors. */
export const UNITS: Unit[] = [
  { name: "Ivelmouth unit 1", bus: "IV", mw: 1180 },
  { name: "Ivelmouth unit 2", bus: "IV", mw: 1180 },
  { name: "Glenrook unit 1", bus: "GR", mw: 600 },
  { name: "Hollin Cross CCGT", bus: "HC", mw: 860 },
];

export interface Sgt {
  id: string;
  name: string;
  sub: string;
  /** MVA. */
  rating: number;
  /** Hot-spot rise multiplier. Above 1 means reduced cooling. */
  cooling: number;
}

export const SGTS: Sgt[] = [
  { id: "BW-1", name: "Brackwater SGT1", sub: "BW", rating: 520, cooling: 1 },
  { id: "BW-2", name: "Brackwater SGT2", sub: "BW", rating: 520, cooling: 1 },
  { id: "CM-1", name: "Corrin Moor SGT1", sub: "CM", rating: 1000, cooling: 1 },
  { id: "CM-2", name: "Corrin Moor SGT2", sub: "CM", rating: 1000, cooling: 1 },
  { id: "DV-1", name: "Dunvale SGT1", sub: "DV", rating: 420, cooling: 1 },
  { id: "DV-2", name: "Dunvale SGT2", sub: "DV", rating: 420, cooling: 1.05 },
  { id: "EG-1", name: "Elmsgate SGT1", sub: "EG", rating: 240, cooling: 1 },
  { id: "EG-2", name: "Elmsgate SGT2", sub: "EG", rating: 240, cooling: 1 },
  { id: "HC-1", name: "Hollin Cross SGT1", sub: "HC", rating: 750, cooling: 1 },
  { id: "HC-2", name: "Hollin Cross SGT2", sub: "HC", rating: 600, cooling: 1.45 },
  { id: "MB-1", name: "Marrowby SGT1", sub: "MB", rating: 240, cooling: 1 },
  { id: "MB-2", name: "Marrowby SGT2", sub: "MB", rating: 240, cooling: 1 },
  { id: "TE-1", name: "Thurlow Edge SGT1", sub: "TE", rating: 1000, cooling: 1 },
  { id: "TE-2", name: "Thurlow Edge SGT2", sub: "TE", rating: 1000, cooling: 1 },
  { id: "SM-1", name: "Saltmere SGT1", sub: "SM", rating: 750, cooling: 1 },
  { id: "SM-2", name: "Saltmere SGT2", sub: "SM", rating: 750, cooling: 1 },
];

export const SGT_LIMIT = 110;
export const SGTS_MONITORED = 60;

export const SERVICES = ["Fast dynamic", "Primary", "Secondary", "Static"] as const;
/** How each service's holding splits between batteries, generators and demand side. */
export const PROVIDERS = ["Batteries", "Generators", "Demand side"] as const;
export const SERVICE_SPLIT: [number, number, number][] = [
  [0.85, 0, 0.15],
  [0.12, 0.88, 0],
  [0.15, 0.85, 0],
  [0, 0.68, 0.32],
];
/** Requirement per service as a share of the largest single infeed. */
export const REQUIREMENT = [0.66, 0.38, 0.52, 0.36];

/** Generation by source. Wind and solar include the estimate for the distribution networks; Other includes batteries. */
export const MIX = ["Wind", "Solar", "Gas", "Nuclear", "Hydro", "Biomass", "Imports", "Other"] as const;
