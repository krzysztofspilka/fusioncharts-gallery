/**
 * The cast of the song contest: the 38 countries that vote, the 25 acts in the final and the
 * blocs that shape how neighbours vote. The contest, its acts and its songs are fictional.
 */

export type Bloc = "nordic" | "west" | "south" | "central" | "balkan" | "east";

export const BLOCS: { id: Bloc; label: string }[] = [
  { id: "nordic", label: "Nordic and Baltic" },
  { id: "west", label: "Western" },
  { id: "south", label: "Southern" },
  { id: "central", label: "Central" },
  { id: "balkan", label: "Balkan" },
  { id: "east", label: "Eastern" },
];

export interface Country {
  /** Entity id in the FusionMaps Europe map. */
  id: string;
  code: string;
  name: string;
  /** Where its marker sits: the capital, nudged where two capitals would overlap. */
  lat: number;
  lon: number;
  bloc: Bloc;
}

const C = (id: string, code: string, name: string, lat: number, lon: number, bloc: Bloc): Country => ({ id, code, name, lat, lon, bloc });

/** Every country taking part. All of them vote; 25 of them are in the final. */
export const COUNTRIES: Country[] = [
  C("017", "IS", "Iceland", 64.15, -21.94, "nordic"),
  C("030", "NO", "Norway", 59.91, 10.75, "nordic"),
  C("039", "SE", "Sweden", 59.33, 18.07, "nordic"),
  C("010", "DK", "Denmark", 55.68, 12.57, "nordic"),
  C("012", "FI", "Finland", 61.0, 25.5, "nordic"),
  C("011", "EE", "Estonia", 58.6, 25.9, "nordic"),
  C("020", "LV", "Latvia", 56.95, 24.11, "nordic"),
  C("022", "LT", "Lithuania", 54.69, 25.28, "nordic"),
  C("042", "UK", "United Kingdom", 51.51, -0.13, "west"),
  C("018", "IE", "Ireland", 53.35, -6.26, "west"),
  C("013", "FR", "France", 48.86, 2.35, "west"),
  C("005", "BE", "Belgium", 50.85, 4.35, "west"),
  C("029", "NL", "Netherlands", 52.37, 4.9, "west"),
  C("023", "LU", "Luxembourg", 49.61, 6.13, "west"),
  C("040", "CH", "Switzerland", 46.95, 7.45, "west"),
  C("014", "DE", "Germany", 52.52, 13.4, "west"),
  C("003", "AT", "Austria", 48.21, 16.37, "west"),
  C("032", "PT", "Portugal", 38.72, -9.14, "south"),
  C("038", "ES", "Spain", 40.42, -3.7, "south"),
  C("019", "IT", "Italy", 41.9, 12.5, "south"),
  C("034", "SM", "San Marino", 43.94, 12.45, "south"),
  C("025", "MT", "Malta", 35.9, 14.51, "south"),
  C("015", "GR", "Greece", 37.98, 23.73, "south"),
  C("044", "CY", "Cyprus", 35.17, 33.36, "south"),
  C("031", "PL", "Poland", 52.23, 21.01, "central"),
  C("009", "CZ", "Czechia", 50.08, 14.44, "central"),
  C("016", "HU", "Hungary", 47.5, 19.04, "central"),
  C("037", "SI", "Slovenia", 46.06, 14.51, "central"),
  C("008", "HR", "Croatia", 45.81, 15.98, "central"),
  C("006", "BA", "Bosnia and Herzegovina", 43.86, 18.41, "balkan"),
  C("035", "RS", "Serbia", 44.79, 20.45, "balkan"),
  C("028", "ME", "Montenegro", 42.44, 19.26, "balkan"),
  C("024", "MK", "North Macedonia", 42.0, 21.43, "balkan"),
  C("001", "AL", "Albania", 41.33, 19.82, "balkan"),
  C("007", "BG", "Bulgaria", 42.7, 23.32, "east"),
  C("033", "RO", "Romania", 44.43, 26.1, "east"),
  C("026", "MD", "Moldova", 47.01, 28.86, "east"),
  C("041", "UA", "Ukraine", 50.45, 30.52, "east"),
];

const BY_CODE = new Map(COUNTRIES.map((c, i) => [c.code, i]));
export const idx = (code: string): number => {
  const i = BY_CODE.get(code);
  if (i === undefined) throw new Error(`Unknown country ${code}`);
  return i;
};

/** Countries on the map that sit this year out. They stay grey. */
export const NOT_TAKING_PART: { id: string; name: string }[] = [
  { id: "021", name: "Liechtenstein" },
  { id: "002", name: "Andorra" },
  { id: "027", name: "Monaco" },
  { id: "043", name: "Vatican City" },
  { id: "036", name: "Slovakia" },
  { id: "045", name: "Turkey" },
  { id: "004", name: "Belarus" },
  { id: "046", name: "Russia" },
  { id: "047", name: "Kosovo" },
];

export interface Act {
  code: string;
  artist: string;
  song: string;
  /** How much the professional juries like it, roughly 0 to 1. */
  jury: number;
  /** How much the viewers at home like it. */
  tele: number;
}

/** The 25 acts in the final, in running order. Every artist and song is invented. */
export const ACTS: Act[] = [
  { code: "NO", artist: "Ida Brekke", song: "Wolves in the Rain", jury: 0.56, tele: 0.62 },
  { code: "MT", artist: "Clara Debono", song: "Silver Tide", jury: 0.5, tele: 0.3 },
  { code: "CZ", artist: "Vltava Kids", song: "Paper Crown", jury: 0.42, tele: 0.4 },
  { code: "DE", artist: "Mira Falk", song: "Echolot", jury: 0.4, tele: 0.3 },
  { code: "LT", artist: "Jonas Vėjas", song: "Amber Road", jury: 0.44, tele: 0.46 },
  { code: "CY", artist: "Andreas Lyra", song: "Salt and Honey", jury: 0.36, tele: 0.44 },
  { code: "ES", artist: "Lucía Sol", song: "Fuego lento", jury: 0.5, tele: 0.42 },
  { code: "SE", artist: "Ebba Lindqvist", song: "Glasshouse", jury: 0.64, tele: 0.6 },
  { code: "RS", artist: "Nebo", song: "Ponoć", jury: 0.46, tele: 0.48 },
  { code: "IT", artist: "I Lampioni", song: "Notte di vetro", jury: 0.6, tele: 0.66 },
  { code: "EE", artist: "Mari Kask", song: "Static Heart", jury: 0.34, tele: 0.5 },
  { code: "UK", artist: "Nova Hart", song: "Tidal", jury: 0.52, tele: 0.24 },
  { code: "GR", artist: "Eleni Kyra", song: "Meltemi", jury: 0.48, tele: 0.5 },
  { code: "FI", artist: "Kuura", song: "Hullu yö", jury: 0.78, tele: 0.8 },
  { code: "AL", artist: "Arta", song: "Zemër", jury: 0.4, tele: 0.44 },
  { code: "PT", artist: "Inês Mar", song: "Saudade azul", jury: 0.54, tele: 0.32 },
  { code: "UA", artist: "Svitlo", song: "Kolo", jury: 0.58, tele: 0.74 },
  { code: "CH", artist: "Aline Roth", song: "Silent Peaks", jury: 0.66, tele: 0.36 },
  { code: "HR", artist: "Luka Marin", song: "Bura", jury: 0.42, tele: 0.5 },
  { code: "IS", artist: "Sólveig", song: "Ice Choir", jury: 0.44, tele: 0.4 },
  { code: "PL", artist: "Zofia", song: "Burza", jury: 0.38, tele: 0.56 },
  { code: "NL", artist: "Daan Visser", song: "Polder Blues", jury: 0.58, tele: 0.4 },
  { code: "AT", artist: "Felix Brandt", song: "Donaukind", jury: 0.52, tele: 0.34 },
  { code: "FR", artist: "Céleste Moreau", song: "Lumière noire", jury: 0.84, tele: 0.72 },
  { code: "DK", artist: "Kasper Holm", song: "Copper Sky", jury: 0.46, tele: 0.36 },
];

/**
 * Who likes whom beyond the blocs: neighbours, shared languages and the diaspora vote.
 * [voter, receiver, jury bonus, televote bonus].
 */
export const TIES: [string, string, number, number][] = [
  ["GR", "CY", 0.5, 0.7],
  ["CY", "GR", 0.5, 0.7],
  ["MD", "RO", 0.4, 0.6],
  ["RO", "MD", 0.3, 0.4],
  ["UK", "IE", 0.15, 0.2],
  ["IE", "UK", 0.15, 0.2],
  ["IE", "PL", 0, 0.3],
  ["UK", "PL", 0, 0.25],
  ["DE", "PL", 0, 0.2],
  ["NL", "PL", 0, 0.15],
  ["PL", "UA", 0.1, 0.4],
  ["CZ", "UA", 0.05, 0.3],
  ["IT", "AL", 0, 0.35],
  ["GR", "AL", 0, 0.3],
  ["CH", "AL", 0, 0.3],
  ["MK", "AL", 0.2, 0.5],
  ["ME", "RS", 0.3, 0.5],
  ["BA", "RS", 0.2, 0.4],
  ["BA", "HR", 0.3, 0.45],
  ["SI", "HR", 0.3, 0.4],
  ["HR", "RS", 0.1, 0.3],
  ["RS", "HR", 0.1, 0.3],
  ["ES", "PT", 0.2, 0.25],
  ["PT", "ES", 0.2, 0.25],
  ["SM", "IT", 0.4, 0.6],
  ["MT", "IT", 0.25, 0.35],
  ["AT", "DE", 0.1, 0.2],
  ["DE", "AT", 0.1, 0.15],
  ["CH", "IT", 0.1, 0.25],
  ["LU", "FR", 0.2, 0.25],
  ["BE", "NL", 0.15, 0.25],
  ["NL", "BE", 0.15, 0.2],
  ["EE", "FI", 0.25, 0.5],
  ["FI", "EE", 0.2, 0.3],
  ["SE", "FI", 0.1, 0.35],
  ["NO", "FI", 0.05, 0.3],
  ["LV", "LT", 0.25, 0.4],
  ["LT", "LV", 0.2, 0.3],
  ["LV", "EE", 0.2, 0.3],
  ["LT", "UA", 0.1, 0.35],
  ["BG", "GR", 0.15, 0.2],
  ["HU", "UA", 0, 0.2],
  ["DK", "SE", 0.1, 0.2],
  ["NO", "SE", 0.1, 0.25],
  ["IS", "NO", 0.15, 0.25],
];
