/**
 * Geography for the European power grid map: the FusionMaps Europe map, the countries
 * the model runs, where each country's marker sits and the interconnectors between them.
 *
 * FusionMaps ships no projection with its map definitions. The Europe map (450 by 440 base
 * units) matches an azimuthal equidistant projection centred on 36° N 2° W followed by an
 * affine fit; checked against 15 headlands and ports, it lands within about 1 to 2 base units
 * (10 to 20 km) of the map's own coastline.
 */

export const MAP_ALIAS = "europe";
export const MAP_TYPE = "maps/europe";
export const BASE_W = 450;
export const BASE_H = 440;

const RAD = Math.PI / 180;
const SIN0 = Math.sin(36 * RAD);
const COS0 = Math.cos(36 * RAD);
const FIT = [644.792, -13.919, 104.026, 12.214, 651.705, 427.271] as const;

export interface Point {
  x: number;
  y: number;
}

/** Latitude and longitude to Europe map base units. */
export function project(lat: number, lon: number): Point {
  const p = lat * RAD;
  const l = (lon + 2) * RAD;
  const c = Math.max(-1, Math.min(1, SIN0 * Math.sin(p) + COS0 * Math.cos(p) * Math.cos(l)));
  const a = Math.acos(c);
  const k = a < 1e-9 ? 1 : a / Math.sin(a);
  const u = k * Math.cos(p) * Math.sin(l);
  const v = -k * (COS0 * Math.sin(p) - SIN0 * Math.cos(p) * Math.cos(l));
  const [ta, tb, tc, td, te, tf] = FIT;
  return { x: ta * u + tb * v + tc, y: td * u + te * v + tf };
}

/**
 * The rows of the map to show, in base units. The map always shows its full width, so FusionMaps
 * keeps every tooltip inside the visible area; only the far north is cropped off the top.
 */
export interface MapWindow {
  y0: number;
  h: number;
}

/** Crete to central Finland. */
export const WINDOW_WIDE: MapWindow = { y0: 58, h: 382 };
/** Phones: Lapland goes too. */
export const WINDOW_NARROW: MapWindow = { y0: 78, h: 362 };

/** Hours relative to Central European Time. */
type Zone = -1 | 0 | 1;

export interface CountryDef {
  /** Entity id in the Europe map definition. */
  id: string;
  code: string;
  name: string;
  /** Where the country's marker sits. */
  lat: number;
  lon: number;
  tz: Zone;
  /** Average December demand, GW. */
  demand: number;
  /** Installed capacity, GW. */
  nuclear: number;
  hydro: number;
  wind: number;
  solar: number;
  coal: number;
  gas: number;
  other: number;
  /** Share of hydro that is run-of-river and cannot be held back. */
  ror: number;
  /** Share of coal that is lignite. */
  lignite: number;
  /** How much December sun reaches the panels, 0 to 1. */
  clear: number;
  /** Mean December wind capacity factor. */
  windCf: number;
  /** What stored water is worth, €/MWh. */
  water: number;
  /** Carbon price applies (EU and UK). Outside it, lignite runs at fuel cost. */
  ets: boolean;
  /** Marker size class: 2 large, 1 medium, 0 small. */
  size: 0 | 1 | 2;
}

const C = (
  id: string,
  code: string,
  name: string,
  lat: number,
  lon: number,
  tz: Zone,
  demand: number,
  cap: { nuclear?: number; hydro?: number; wind?: number; solar?: number; coal?: number; gas?: number; other?: number },
  opt: { ror?: number; lignite?: number; clear?: number; windCf?: number; water?: number; ets?: boolean; size?: 0 | 1 | 2 },
): CountryDef => ({
  id,
  code,
  name,
  lat,
  lon,
  tz,
  demand,
  nuclear: cap.nuclear ?? 0,
  hydro: cap.hydro ?? 0,
  wind: cap.wind ?? 0,
  solar: cap.solar ?? 0,
  coal: cap.coal ?? 0,
  gas: cap.gas ?? 0,
  other: cap.other ?? 0,
  ror: opt.ror ?? 0.5,
  lignite: opt.lignite ?? 0,
  clear: opt.clear ?? 0.4,
  windCf: opt.windCf ?? 0.28,
  water: opt.water ?? 80,
  ets: opt.ets ?? true,
  size: opt.size ?? 1,
});

/**
 * The 33 countries the model runs. Capacities and demand are rounded public figures for
 * the winter of 2026; everything the model does with them is simulated.
 */
export const COUNTRIES: CountryDef[] = [
  C("013", "FR", "France", 46.7, 2.4, 0, 61, { nuclear: 63, hydro: 25.5, wind: 26, solar: 25, coal: 1.8, gas: 12.5, other: 2.5 }, { ror: 0.45, clear: 0.45, windCf: 0.27, water: 84, size: 2 }),
  C("014", "DE", "Germany", 51.1, 10.3, 0, 58, { hydro: 5.5, wind: 75, solar: 115, coal: 30, gas: 37, other: 9 }, { ror: 0.75, lignite: 0.53, clear: 0.38, windCf: 0.28, size: 2 }),
  C("042", "UK", "United Kingdom", 52.7, -1.6, -1, 33, { nuclear: 5, hydro: 2, wind: 34, solar: 20, gas: 32, other: 5 }, { ror: 0.8, clear: 0.32, windCf: 0.38, size: 2 }),
  C("018", "IE", "Ireland", 53.2, -7.9, -1, 4.6, { hydro: 0.2, wind: 5.2, solar: 1.5, gas: 4.5, other: 0.3 }, { clear: 0.32, windCf: 0.38, size: 1 }),
  C("038", "ES", "Spain", 40.1, -3.6, 0, 29, { nuclear: 7.1, hydro: 17, wind: 33, solar: 42, coal: 0.5, gas: 26, other: 1.5 }, { ror: 0.25, clear: 0.86, windCf: 0.27, water: 76, size: 2 }),
  C("032", "PT", "Portugal", 39.7, -8.0, -1, 6, { hydro: 8.5, wind: 6, solar: 6, gas: 3.8, other: 0.7 }, { ror: 0.3, clear: 0.86, windCf: 0.3, water: 74, size: 1 }),
  C("019", "IT", "Italy", 42.9, 12.4, 0, 35, { hydro: 22.5, wind: 13.5, solar: 42, coal: 2.5, gas: 46, other: 4 }, { ror: 0.35, clear: 0.64, windCf: 0.22, water: 98, size: 2 }),
  C("029", "NL", "Netherlands", 52.3, 5.7, 0, 13.5, { nuclear: 0.48, wind: 13, solar: 28, coal: 3.5, gas: 16, other: 1 }, { clear: 0.33, windCf: 0.37, size: 1 }),
  C("005", "BE", "Belgium", 50.6, 4.6, 0, 9.6, { nuclear: 3.9, hydro: 0.15, wind: 5.8, solar: 10.5, gas: 7.5, other: 1 }, { clear: 0.33, windCf: 0.33, size: 1 }),
  C("040", "CH", "Switzerland", 46.8, 8.1, 0, 7.6, { nuclear: 3, hydro: 15.5, wind: 0.1, solar: 7.5, other: 0.4 }, { ror: 0.3, clear: 0.5, water: 80, size: 1 }),
  C("003", "AT", "Austria", 47.6, 14.3, 0, 8.1, { hydro: 15, wind: 4.5, solar: 9.5, gas: 4.5, other: 0.8 }, { ror: 0.45, clear: 0.5, windCf: 0.27, water: 82, size: 1 }),
  C("010", "DK", "Denmark", 56.1, 9.2, 0, 4.3, { wind: 7.6, solar: 4.5, coal: 0.8, gas: 0.8, other: 2 }, { clear: 0.28, windCf: 0.41, size: 1 }),
  C("030", "NO", "Norway", 61.2, 9.0, 0, 17.5, { hydro: 34, wind: 5.3, solar: 0.5 }, { ror: 0.2, clear: 0.12, windCf: 0.36, water: 42, ets: true, size: 2 }),
  C("039", "SE", "Sweden", 61.6, 15.6, 0, 17, { nuclear: 7, hydro: 16.4, wind: 17.5, solar: 4.5, other: 3.5 }, { ror: 0.2, clear: 0.18, windCf: 0.34, water: 46, size: 2 }),
  C("012", "FI", "Finland", 63.0, 26.4, 1, 10, { nuclear: 4.4, hydro: 3.2, wind: 9.5, solar: 1.8, coal: 0.3, gas: 0.4, other: 3 }, { ror: 0.6, clear: 0.1, windCf: 0.36, water: 50, size: 2 }),
  C("011", "EE", "Estonia", 58.7, 25.6, 1, 1, { wind: 0.8, solar: 0.8, coal: 1, gas: 0.2, other: 0.3 }, { lignite: 1, clear: 0.15, windCf: 0.34, size: 0 }),
  C("020", "LV", "Latvia", 56.9, 25.3, 1, 0.8, { hydro: 1.55, wind: 0.3, solar: 0.4, gas: 1, other: 0.15 }, { clear: 0.15, windCf: 0.3, water: 60, size: 0 }),
  C("022", "LT", "Lithuania", 55.3, 23.9, 1, 1.5, { hydro: 0.13, wind: 1.8, solar: 1.6, gas: 1, other: 0.25 }, { clear: 0.15, windCf: 0.34, size: 0 }),
  C("031", "PL", "Poland", 52.1, 19.3, 0, 20.5, { hydro: 1, wind: 11.5, solar: 23, coal: 26, gas: 6, other: 1.5 }, { ror: 0.7, lignite: 0.3, clear: 0.33, windCf: 0.3, size: 2 }),
  C("009", "CZ", "Czech Republic", 49.8, 15.4, 0, 7.8, { nuclear: 4.2, hydro: 1.1, wind: 0.4, solar: 4.5, coal: 7.5, gas: 1.5, other: 0.8 }, { ror: 0.7, lignite: 0.85, clear: 0.35, windCf: 0.25, size: 1 }),
  C("036", "SK", "Slovakia", 48.7, 19.6, 0, 3.3, { nuclear: 2.9, hydro: 2.5, solar: 0.8, gas: 0.8, other: 0.3 }, { ror: 0.6, clear: 0.4, water: 70, size: 1 }),
  C("016", "HU", "Hungary", 47.1, 19.4, 0, 5.2, { nuclear: 2, hydro: 0.06, wind: 0.33, solar: 7.5, coal: 0.2, gas: 3.5, other: 0.5 }, { lignite: 1, clear: 0.45, windCf: 0.25, size: 1 }),
  C("037", "SI", "Slovenia", 46.1, 14.8, 0, 1.6, { nuclear: 0.7, hydro: 1.3, solar: 1.4, coal: 0.6, gas: 0.1 }, { ror: 0.6, lignite: 1, clear: 0.45, water: 70, size: 0 }),
  C("008", "HR", "Croatia", 45.6, 16.2, 0, 2.1, { hydro: 2.2, wind: 1.3, solar: 1, coal: 0.2, gas: 0.8, other: 0.15 }, { ror: 0.4, clear: 0.55, windCf: 0.3, water: 70, size: 0 }),
  C("033", "RO", "Romania", 45.9, 24.9, 1, 6.6, { nuclear: 1.4, hydro: 6.6, wind: 3.1, solar: 4.5, coal: 2.8, gas: 3, other: 0.15 }, { ror: 0.4, lignite: 0.9, clear: 0.5, windCf: 0.25, water: 66, size: 2 }),
  C("007", "BG", "Bulgaria", 42.7, 25.2, 1, 4.6, { nuclear: 2, hydro: 3.2, wind: 0.75, solar: 4.5, coal: 4, gas: 0.8 }, { ror: 0.3, lignite: 0.95, clear: 0.55, windCf: 0.24, water: 70, size: 1 }),
  C("015", "GR", "Greece", 39.6, 22.2, 1, 5.8, { hydro: 3.4, wind: 5.8, solar: 11, coal: 1.5, gas: 7.5, other: 0.1 }, { ror: 0.15, lignite: 1, clear: 0.7, windCf: 0.33, water: 86, size: 1 }),
  C("035", "RS", "Serbia", 44.0, 20.8, 0, 4.4, { hydro: 3, wind: 0.5, solar: 0.3, coal: 4.4, gas: 0.4 }, { ror: 0.5, lignite: 1, clear: 0.5, windCf: 0.28, water: 66, ets: false, size: 1 }),
  C("006", "BA", "Bosnia and Herzegovina", 44.2, 17.8, 0, 1.4, { hydro: 2.1, wind: 0.2, solar: 0.2, coal: 2 }, { ror: 0.4, lignite: 1, clear: 0.55, water: 66, ets: false, size: 0 }),
  C("028", "ME", "Montenegro", 42.8, 19.3, 0, 0.42, { hydro: 0.7, wind: 0.12, solar: 0.05, coal: 0.22 }, { ror: 0.3, lignite: 1, clear: 0.6, water: 66, ets: false, size: 0 }),
  C("024", "MK", "North Macedonia", 41.6, 21.7, 0, 0.95, { hydro: 0.7, wind: 0.04, solar: 0.5, coal: 0.8, gas: 0.3 }, { ror: 0.3, lignite: 1, clear: 0.6, water: 70, ets: false, size: 0 }),
  C("001", "AL", "Albania", 40.9, 20.0, 0, 0.9, { hydro: 2.5, solar: 0.4 }, { ror: 0.3, clear: 0.65, water: 60, ets: false, size: 0 }),
  C("047", "KO", "Kosovo", 42.6, 20.9, 0, 0.75, { hydro: 0.08, wind: 0.14, solar: 0.05, coal: 1 }, { lignite: 1, clear: 0.5, ets: false, size: 0 }),
];

export const COUNTRY_INDEX = new Map(COUNTRIES.map((c, i) => [c.code, i]));
export const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));

/**
 * Microstates and islands too small to model on their own. They take most of their
 * electricity from a neighbour, so they show the neighbour's colour blended with their own.
 */
export const PASSENGERS: { id: string; name: string; parents: [string, number][]; own: number }[] = [
  { id: "023", name: "Luxembourg", parents: [["DE", 0.7], ["BE", 0.2]], own: 0.1 },
  { id: "021", name: "Liechtenstein", parents: [["CH", 0.8]], own: 0.2 },
  { id: "002", name: "Andorra", parents: [["ES", 0.5], ["FR", 0.3]], own: 0.2 },
  { id: "027", name: "Monaco", parents: [["FR", 1]], own: 0 },
  { id: "034", name: "San Marino", parents: [["IT", 1]], own: 0 },
  { id: "043", name: "Vatican City", parents: [["IT", 1]], own: 0 },
  { id: "025", name: "Malta", parents: [["IT", 0.4]], own: 0.6 },
];

/** Countries on the map that the model leaves out. They stay grey. */
export const OUTSIDE: { id: string; name: string }[] = [
  { id: "017", name: "Iceland" },
  { id: "004", name: "Belarus" },
  { id: "041", name: "Ukraine" },
  { id: "026", name: "Moldova" },
  { id: "046", name: "Russia" },
  { id: "045", name: "Turkey" },
  { id: "044", name: "Cyprus" },
];

export interface LineDef {
  a: string;
  b: string;
  /** Transfer capacity a to b, GW. */
  ab: number;
  /** Transfer capacity b to a, GW. */
  ba: number;
}

const L = (a: string, b: string, ab: number, ba = ab): LineDef => ({ a, b, ab, ba });

/** Cross-border transfer capacities, rounded winter values. */
export const LINES: LineDef[] = [
  L("PT", "ES", 4.2, 3.5),
  L("ES", "FR", 3.3, 3.0),
  L("FR", "BE", 3.3, 2.8),
  L("FR", "DE", 3.0),
  L("FR", "CH", 3.2, 1.3),
  L("FR", "IT", 4.3, 1.1),
  L("FR", "UK", 4.0),
  L("BE", "NL", 2.4),
  L("BE", "DE", 1.0),
  L("BE", "UK", 1.0),
  L("NL", "DE", 4.2),
  L("NL", "UK", 1.0),
  L("NL", "NO", 0.7),
  L("NL", "DK", 0.7),
  L("DE", "DK", 3.5),
  L("DE", "NO", 1.4),
  L("DE", "SE", 0.6),
  L("DE", "PL", 2.0, 0.6),
  L("DE", "CZ", 2.6, 2.1),
  L("DE", "AT", 4.9),
  L("DE", "CH", 4.0, 2.0),
  L("UK", "NO", 1.4),
  L("UK", "DK", 1.4),
  L("UK", "IE", 1.0),
  L("DK", "NO", 1.6),
  L("DK", "SE", 2.4),
  L("NO", "SE", 3.6),
  L("SE", "FI", 2.7, 2.2),
  L("SE", "PL", 0.6),
  L("SE", "LT", 0.7),
  L("FI", "EE", 1.0),
  L("EE", "LV", 1.3),
  L("LV", "LT", 1.3),
  L("LT", "PL", 0.5),
  L("PL", "CZ", 0.8, 0.6),
  L("PL", "SK", 0.9, 0.5),
  L("CZ", "SK", 2.0, 1.2),
  L("CZ", "AT", 1.0),
  L("AT", "CH", 1.2),
  L("AT", "IT", 0.4),
  L("AT", "SI", 1.2),
  L("AT", "HU", 0.8),
  L("CH", "IT", 4.2, 1.9),
  L("IT", "SI", 0.7),
  L("IT", "GR", 0.5),
  L("IT", "ME", 0.6),
  L("SI", "HR", 1.5),
  L("HU", "SK", 1.4),
  L("HU", "HR", 1.2),
  L("HU", "RS", 0.7),
  L("HU", "RO", 1.0),
  L("HR", "BA", 0.8),
  L("HR", "RS", 0.6),
  L("BA", "RS", 0.6),
  L("BA", "ME", 0.5),
  L("RS", "ME", 0.5),
  L("RS", "RO", 0.8),
  L("RS", "BG", 0.4),
  L("RS", "MK", 0.5),
  L("KO", "AL", 0.4),
  L("KO", "MK", 0.3),
  L("ME", "AL", 0.4),
  L("AL", "GR", 0.3),
  L("MK", "GR", 0.4),
  L("MK", "BG", 0.3),
  L("BG", "GR", 0.6),
  L("BG", "RO", 0.8),
];

/** Marker positions in base units, one per modelled country. */
export const MARKER_XY: Point[] = COUNTRIES.map((c) => project(c.lat, c.lon));
