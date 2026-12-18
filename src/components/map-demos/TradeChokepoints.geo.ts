/**
 * Geography for Trade chokepoints: the eight chokepoints, 30 hub ports, and a sea network
 * of waypoints that keeps every lane on water. Lanes are routed along its edges.
 *
 * The FusionMaps `worldwithcountries` map is a Miller cylindrical projection. `project` turns
 * latitude and longitude into its own units (2560 by 1120), fitted to its coastlines and
 * good to a few units, the same fit the Outbreak example uses.
 */

export const WORLD_ALIAS = "worldwithcountries";

/** Size of the map definition, in its own units. */
export const MAP_W = 2560;
export const MAP_H = 1120;
/**
 * The Arctic above about 76° N carries no shipping lanes, so the chart is drawn taller than its
 * box and the top is cropped. The sides are not cropped: FusionCharts keeps tooltips inside the
 * chart's own width, so a chart wider than its box would cut them off.
 */
export const CROP_TOP = 140;

const RAD = Math.PI / 180;

export interface Point {
  x: number;
  y: number;
}

export function project(lat: number, lon: number): Point {
  return { x: 1007.1 + 5.889 * lon, y: 726.8 - 424.75 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)) };
}

/** Great-circle distance in nautical miles. */
function nm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = lat1 * RAD;
  const p2 = lat2 * RAD;
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return (2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))) / 1.852;
}

export type ChokeId = "suez" | "bab" | "hormuz" | "malacca" | "panama" | "gibraltar" | "bosphorus" | "cape";

export interface Chokepoint {
  id: ChokeId;
  name: string;
  /** Short name for labels and charts. */
  short: string;
  lat: number;
  lon: number;
  /** Ships a day in a normal week, real-world scale. */
  normal: number;
  /** What it connects. */
  links: string;
  /** Where its label sits next to the marker. */
  labelPos: "top" | "bottom" | "left" | "right";
}

/** Normal transits are rounded 2023 levels from public transit counts; every number in the example is simulated around them. */
export const CHOKEPOINTS: Chokepoint[] = [
  { id: "suez", name: "Suez Canal", short: "Suez", lat: 30.45, lon: 32.35, normal: 72, links: "Links the Mediterranean and the Red Sea", labelPos: "top" },
  { id: "bab", name: "Bab el-Mandeb", short: "Bab el-Mandeb", lat: 12.55, lon: 43.35, normal: 68, links: "Links the Red Sea and the Gulf of Aden", labelPos: "left" },
  { id: "hormuz", name: "Strait of Hormuz", short: "Hormuz", lat: 26.55, lon: 56.4, normal: 100, links: "Links the Gulf and the Gulf of Oman", labelPos: "top" },
  { id: "malacca", name: "Strait of Malacca", short: "Malacca", lat: 3.0, lon: 100.6, normal: 230, links: "Links the Indian Ocean and the Pacific", labelPos: "left" },
  { id: "panama", name: "Panama Canal", short: "Panama", lat: 9.15, lon: -79.75, normal: 36, links: "Links the Atlantic and the Pacific", labelPos: "left" },
  { id: "gibraltar", name: "Strait of Gibraltar", short: "Gibraltar", lat: 35.95, lon: -5.6, normal: 240, links: "Links the Atlantic and the Mediterranean", labelPos: "left" },
  { id: "bosphorus", name: "Bosphorus", short: "Bosphorus", lat: 41.1, lon: 29.05, normal: 115, links: "Links the Black Sea and the Mediterranean", labelPos: "top" },
  { id: "cape", name: "Cape of Good Hope", short: "Cape", lat: -35.6, lon: 19.6, normal: 50, links: "The sea route around southern Africa", labelPos: "bottom" },
];

export const CHOKE: Record<ChokeId, Chokepoint> = Object.fromEntries(CHOKEPOINTS.map((c) => [c.id, c])) as Record<ChokeId, Chokepoint>;
export const CHOKE_IDS = CHOKEPOINTS.map((c) => c.id);

export interface Port {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}

/** The 30 hub ports drawn on the map. */
export const PORTS: Port[] = [
  { id: "shanghai", name: "Shanghai", country: "China", lat: 30.8, lon: 122.4 },
  { id: "qingdao", name: "Qingdao", country: "China", lat: 36.05, lon: 120.35 },
  { id: "busan", name: "Busan", country: "South Korea", lat: 35.08, lon: 129.05 },
  { id: "tokyo", name: "Tokyo", country: "Japan", lat: 35.45, lon: 139.8 },
  { id: "shenzhen", name: "Shenzhen", country: "China", lat: 22.5, lon: 113.9 },
  { id: "singapore", name: "Singapore", country: "Singapore", lat: 1.25, lon: 103.85 },
  { id: "laemchabang", name: "Laem Chabang", country: "Thailand", lat: 13.08, lon: 100.88 },
  { id: "colombo", name: "Colombo", country: "Sri Lanka", lat: 6.95, lon: 79.85 },
  { id: "mumbai", name: "Mumbai", country: "India", lat: 18.95, lon: 72.95 },
  { id: "rastanura", name: "Ras Tanura", country: "Saudi Arabia", lat: 26.65, lon: 50.15 },
  { id: "salalah", name: "Salalah", country: "Oman", lat: 16.95, lon: 54.0 },
  { id: "jeddah", name: "Jeddah", country: "Saudi Arabia", lat: 21.45, lon: 39.15 },
  { id: "piraeus", name: "Piraeus", country: "Greece", lat: 37.94, lon: 23.62 },
  { id: "genoa", name: "Genoa", country: "Italy", lat: 44.4, lon: 8.92 },
  { id: "valencia", name: "Valencia", country: "Spain", lat: 39.45, lon: -0.32 },
  { id: "rotterdam", name: "Rotterdam", country: "Netherlands", lat: 51.95, lon: 4.05 },
  { id: "hamburg", name: "Hamburg", country: "Germany", lat: 53.55, lon: 9.95 },
  { id: "felixstowe", name: "Felixstowe", country: "United Kingdom", lat: 51.95, lon: 1.32 },
  { id: "gdansk", name: "Gdańsk", country: "Poland", lat: 54.4, lon: 18.67 },
  { id: "constanta", name: "Constanța", country: "Romania", lat: 44.15, lon: 28.65 },
  { id: "lagos", name: "Lagos", country: "Nigeria", lat: 6.43, lon: 3.4 },
  { id: "durban", name: "Durban", country: "South Africa", lat: -29.87, lon: 31.03 },
  { id: "mombasa", name: "Mombasa", country: "Kenya", lat: -4.05, lon: 39.67 },
  { id: "santos", name: "Santos", country: "Brazil", lat: -23.98, lon: -46.3 },
  { id: "newyork", name: "New York", country: "United States", lat: 40.6, lon: -74.05 },
  { id: "savannah", name: "Savannah", country: "United States", lat: 31.95, lon: -80.8 },
  { id: "houston", name: "Houston", country: "United States", lat: 29.5, lon: -94.9 },
  { id: "losangeles", name: "Los Angeles", country: "United States", lat: 33.73, lon: -118.26 },
  { id: "callao", name: "Callao", country: "Peru", lat: -12.05, lon: -77.15 },
  { id: "melbourne", name: "Melbourne", country: "Australia", lat: -37.84, lon: 144.92 },
];

/** Other ports the trade model uses as gateways. Not drawn. */
const HIDDEN_PORTS: [id: string, lat: number, lon: number][] = [
  ["jakarta", -6.1, 106.85],
  ["djibouti", 11.6, 43.15],
  ["porthedland", -20.31, 118.58],
  ["cartagena", 10.4, -75.55],
  ["casablanca", 33.6, -7.6],
];

/** Sea waypoints. They keep straight connectors off land at world scale. */
const WAYPOINTS: [id: string, lat: number, lon: number][] = [
  ["jpn_s", 32.3, 136.2],
  ["pac_w", 34.0, 179.5],
  ["pac_e", 34.0, -179.5],
  ["luzon", 21.0, 121.0],
  ["taiwan", 24.5, 119.7],
  ["vn_s", 7.6, 107.6],
  ["sunda", -6.3, 105.6],
  ["andaman", 6.6, 95.6],
  ["dondra", 5.4, 80.7],
  ["laccadive", 9.5, 74.2],
  ["arab", 14.5, 63.0],
  ["hadd", 22.3, 60.3],
  ["guardafui", 12.3, 51.8],
  ["horn_e", 4.5, 51.0],
  ["mozch", -16.5, 41.8],
  ["mad_s", -28.5, 50.0],
  ["agulhas", -35.2, 27.0],
  ["redsea_s", 14.8, 41.9],
  ["redsea_m", 21.0, 38.4],
  ["redsea_n", 27.3, 34.2],
  ["portsaid", 31.6, 32.3],
  ["crete_s", 34.3, 25.0],
  ["kasos", 35.5, 26.7],
  ["aegean", 38.2, 25.1],
  ["dardanelles", 40.0, 26.1],
  ["kythera", 36.1, 23.0],
  ["sicily", 37.3, 11.8],
  ["med_w", 37.6, 3.0],
  ["alboran", 36.0, -2.5],
  ["stvincent", 36.6, -9.8],
  ["finisterre", 43.6, -10.2],
  ["ushant", 48.6, -6.0],
  ["dover", 51.0, 1.7],
  ["helgoland", 54.1, 7.6],
  ["jutland", 56.8, 7.2],
  ["skagen", 57.9, 10.9],
  ["baltic", 54.85, 14.2],
  ["canaries", 28.8, -18.8],
  ["dakar", 14.3, -19.0],
  ["gog_w", 3.0, -10.0],
  ["sa_atl", -31.5, 14.5],
  ["atl", 32.0, -42.0],
  ["carib_e", 13.0, -57.5],
  ["carib_c", 14.8, -72.5],
  ["windward", 20.0, -73.9],
  ["bahamas_e", 24.3, -73.0],
  ["florida_s", 23.9, -82.0],
  ["florida_e", 26.5, -79.6],
  ["yucatan", 21.8, -86.0],
  ["panama_pac", 7.3, -79.6],
  ["ecuador", -3.5, -83.5],
  ["baja", 22.0, -111.5],
  ["brazil_se", -24.5, -41.5],
  ["brazil_ne", -5.2, -32.5],
  ["chile_s", -50.0, -78.0],
  ["drake_w", -57.5, -72.0],
  ["drake_e", -56.5, -58.0],
];

type NodeKind = "choke" | "port" | "hidden" | "way";

export interface SeaNode {
  id: string;
  kind: NodeKind;
  lat: number;
  lon: number;
  /** Position on the map, in map units. */
  x: number;
  y: number;
}

function node(id: string, kind: NodeKind, lat: number, lon: number): SeaNode {
  const p = project(lat, lon);
  return { id, kind, lat, lon, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
}

const NODES: SeaNode[] = [
  ...CHOKEPOINTS.map((c) => node(c.id, "choke", c.lat, c.lon)),
  ...PORTS.map((p) => node(p.id, "port", p.lat, p.lon)),
  ...HIDDEN_PORTS.map(([id, lat, lon]) => node(id, "hidden", lat, lon)),
  ...WAYPOINTS.map(([id, lat, lon]) => node(id, "way", lat, lon)),
];

export const NODE: Record<string, SeaNode> = Object.fromEntries(NODES.map((n) => [n.id, n]));

// The map definition runs from about 171° W to a blank strip east of the date line. Lanes that
// cross the Pacific are drawn to the canvas edges, so they leave on the right and come back on the left.
NODE.pac_w.x = MAP_W - 4;
NODE.pac_e.x = 4;

export const PORT: Record<string, Port> = Object.fromEntries(PORTS.map((p) => [p.id, p]));

export interface Edge {
  a: string;
  b: string;
  /** Sea distance, nautical miles. */
  nm: number;
  /** Routing cost multiplier: the Sunda Strait is shallower and slower for big ships. */
  cost: number;
  /** Crosses the date line: routed, never drawn. */
  wrap: boolean;
}

/** Sea legs. Distances are great-circle with a small allowance for coastal detours. */
const LEGS: [a: string, b: string, cost?: number][] = [
  // East Asia and the Pacific.
  ["qingdao", "shanghai"],
  ["shanghai", "busan"],
  ["shanghai", "taiwan"],
  ["taiwan", "shenzhen"],
  ["shanghai", "pac_w"],
  ["busan", "jpn_s"],
  ["tokyo", "jpn_s"],
  ["tokyo", "pac_w"],
  ["jpn_s", "pac_w"],
  ["luzon", "jpn_s"],
  ["shenzhen", "luzon"],
  ["shenzhen", "vn_s"],
  ["vn_s", "luzon"],
  ["vn_s", "singapore"],
  ["laemchabang", "vn_s"],
  ["singapore", "malacca"],
  ["singapore", "jakarta"],
  ["singapore", "sunda", 1.15],
  ["jakarta", "sunda"],
  ["sunda", "mad_s"],
  ["sunda", "dondra", 1.15],
  ["porthedland", "sunda"],
  ["porthedland", "luzon"],
  ["melbourne", "porthedland"],
  ["melbourne", "luzon"],
  ["pac_w", "pac_e"],
  // Indian Ocean.
  ["malacca", "andaman"],
  ["andaman", "dondra"],
  ["colombo", "dondra"],
  ["mumbai", "laccadive"],
  ["laccadive", "dondra"],
  ["mumbai", "arab"],
  ["dondra", "arab"],
  ["dondra", "mad_s"],
  ["dondra", "horn_e"],
  ["arab", "hadd"],
  ["arab", "guardafui"],
  ["arab", "salalah"],
  ["salalah", "guardafui"],
  ["hadd", "hormuz"],
  ["hadd", "guardafui"],
  ["rastanura", "hormuz"],
  ["guardafui", "bab"],
  ["guardafui", "djibouti"],
  ["djibouti", "bab"],
  ["guardafui", "horn_e"],
  ["horn_e", "mombasa"],
  ["mombasa", "mozch"],
  ["mozch", "durban"],
  ["durban", "agulhas"],
  ["mad_s", "agulhas"],
  ["agulhas", "cape"],
  // Red Sea and the Mediterranean.
  ["bab", "redsea_s"],
  ["redsea_s", "redsea_m"],
  ["redsea_m", "jeddah"],
  ["redsea_m", "redsea_n"],
  ["redsea_n", "suez"],
  ["suez", "portsaid"],
  ["portsaid", "crete_s"],
  ["portsaid", "kasos"],
  ["kasos", "aegean"],
  ["kasos", "piraeus"],
  ["aegean", "piraeus"],
  ["aegean", "dardanelles"],
  ["dardanelles", "bosphorus"],
  ["bosphorus", "constanta"],
  ["piraeus", "kythera"],
  ["kythera", "sicily"],
  ["crete_s", "sicily"],
  ["sicily", "genoa"],
  ["sicily", "med_w"],
  ["genoa", "med_w"],
  ["valencia", "med_w"],
  ["med_w", "alboran"],
  ["alboran", "gibraltar"],
  // Atlantic, Europe and Africa.
  ["gibraltar", "stvincent"],
  ["gibraltar", "canaries"],
  ["casablanca", "stvincent"],
  ["casablanca", "canaries"],
  ["stvincent", "finisterre"],
  ["finisterre", "ushant"],
  ["finisterre", "canaries"],
  ["ushant", "dover"],
  ["dover", "felixstowe"],
  ["dover", "rotterdam"],
  ["dover", "helgoland"],
  ["rotterdam", "helgoland"],
  ["helgoland", "hamburg"],
  ["helgoland", "jutland"],
  ["jutland", "skagen"],
  ["skagen", "baltic"],
  ["baltic", "gdansk"],
  ["canaries", "dakar"],
  ["dakar", "gog_w"],
  ["gog_w", "lagos"],
  ["dakar", "sa_atl"],
  ["lagos", "sa_atl"],
  ["sa_atl", "cape"],
  ["dakar", "brazil_ne"],
  ["sa_atl", "brazil_ne"],
  ["brazil_ne", "atl"],
  ["lagos", "brazil_ne"],
  ["brazil_se", "sa_atl"],
  ["santos", "brazil_se"],
  ["brazil_se", "brazil_ne"],
  ["brazil_se", "drake_e"],
  // The Americas.
  ["brazil_ne", "carib_e"],
  ["carib_e", "carib_c"],
  ["carib_e", "atl"],
  ["atl", "ushant"],
  ["atl", "stvincent"],
  ["atl", "newyork"],
  ["atl", "savannah"],
  ["atl", "florida_e"],
  ["newyork", "ushant"],
  ["newyork", "stvincent"],
  ["newyork", "bahamas_e"],
  ["savannah", "bahamas_e"],
  ["savannah", "florida_e"],
  ["bahamas_e", "windward"],
  ["windward", "carib_c"],
  ["florida_e", "florida_s"],
  ["houston", "florida_s"],
  ["houston", "yucatan"],
  ["yucatan", "panama"],
  ["yucatan", "carib_c"],
  ["carib_c", "panama"],
  ["carib_c", "cartagena"],
  ["panama", "panama_pac"],
  ["panama_pac", "ecuador"],
  ["ecuador", "callao"],
  ["panama_pac", "baja"],
  ["baja", "losangeles"],
  ["panama_pac", "pac_e"],
  ["losangeles", "pac_e"],
  ["callao", "chile_s"],
  ["chile_s", "drake_w"],
  ["drake_w", "drake_e"],
];

/**
 * Extra routing cost for passing a node, in nautical miles. The Panama Canal's locks limit ship size
 * and slots, so the biggest Asia to Europe ships never divert through it.
 */
export const PASS_COST: Record<string, number> = { panama: 900 };

/** Coastal routes are a little longer than the great circle between waypoints. */
const DETOUR = 1.04;

export const EDGES: Edge[] = LEGS.map(([a, b, cost = 1]) => {
  const na = NODE[a];
  const nb = NODE[b];
  if (!na || !nb) throw new Error(`Unknown sea node in leg ${a}-${b}`);
  return { a, b, nm: nm(na.lat, na.lon, nb.lat, nb.lon) * DETOUR, cost, wrap: Math.abs(na.lon - nb.lon) > 180 };
});

/** Stable key of an undirected edge. */
export const edgeKey = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);

export type ZoneId = "redsea" | "hormuz";

export interface Zone {
  id: ZoneId;
  name: string;
  /** The zone in a sentence, for example "the southern Red Sea". */
  where: string;
  /** The chokepoint whose closure the zone belongs to. */
  choke: ChokeId;
  path: [lat: number, lon: number][];
}

/** Areas under security warnings for merchant ships. Outlines are schematic. */
const ZONES: Zone[] = [
  {
    id: "redsea",
    name: "Southern Red Sea and Gulf of Aden",
    where: "the southern Red Sea",
    choke: "bab",
    path: [
      [17.4, 39.4],
      [17.6, 42.1],
      [15.0, 42.9],
      [13.6, 45.0],
      [14.4, 48.6],
      [15.3, 52.2],
      [13.0, 54.6],
      [11.4, 52.4],
      [11.0, 49.0],
      [10.6, 45.2],
      [11.4, 43.4],
      [12.8, 42.4],
      [15.2, 39.9],
    ],
  },
  {
    id: "hormuz",
    name: "Strait of Hormuz and Gulf of Oman",
    where: "the Strait of Hormuz",
    choke: "hormuz",
    path: [
      [27.4, 55.2],
      [27.0, 57.0],
      [25.6, 58.6],
      [24.0, 59.8],
      [22.9, 59.6],
      [24.2, 57.6],
      [25.6, 56.3],
      [26.0, 55.0],
    ],
  },
];

export const ZONE: Record<ZoneId, Zone> = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, Zone>;

/* Countries for the trade-share layer. */

export interface Country {
  /** Entity id on the `worldwithcountries` map. */
  id: string;
  name: string;
  /** Short name for the ranking chart. */
  short: string;
  /** Ports the country's seaborne trade leaves from, with their share. */
  gateways: [port: string, share: number][];
}

type Row = [id: string, name: string, short: string, gateways: [string, number][] | string];

const COUNTRY_ROWS: Row[] = [
  // East Asia.
  ["101", "China", "China", [["shanghai", 0.45], ["shenzhen", 0.35], ["qingdao", 0.2]]],
  ["107", "Japan", "Japan", "tokyo"],
  ["110", "South Korea", "S. Korea", "busan"],
  ["109", "North Korea", "N. Korea", "busan"],
  ["114", "Mongolia", "Mongolia", "qingdao"],
  // Southeast Asia.
  ["119", "Singapore", "Singapore", "singapore"],
  ["113", "Malaysia", "Malaysia", "singapore"],
  ["105", "Indonesia", "Indonesia", [["jakarta", 0.6], ["singapore", 0.4]]],
  ["122", "Thailand", "Thailand", "laemchabang"],
  ["125", "Vietnam", "Vietnam", [["laemchabang", 0.5], ["shenzhen", 0.5]]],
  ["100", "Cambodia", "Cambodia", "laemchabang"],
  ["112", "Laos", "Laos", "laemchabang"],
  ["99", "Burma (Myanmar)", "Myanmar", "colombo"],
  ["117", "Philippines", "Philippines", "shenzhen"],
  ["98", "Brunei", "Brunei", "singapore"],
  ["102", "Timor-Leste", "Timor-Leste", "jakarta"],
  // South Asia.
  ["104", "India", "India", [["mumbai", 0.6], ["colombo", 0.4]]],
  ["116", "Pakistan", "Pakistan", "mumbai"],
  ["96", "Bangladesh", "Bangladesh", "colombo"],
  ["120", "Sri Lanka", "Sri Lanka", "colombo"],
  ["115", "Nepal", "Nepal", "colombo"],
  ["97", "Bhutan", "Bhutan", "colombo"],
  ["93", "Afghanistan", "Afghanistan", "mumbai"],
  // Central Asia and the Caucasus.
  ["108", "Kazakhstan", "Kazakhstan", [["constanta", 0.6], ["qingdao", 0.4]]],
  ["124", "Uzbekistan", "Uzbekistan", [["constanta", 0.5], ["rastanura", 0.5]]],
  ["123", "Turkmenistan", "Turkmenistan", [["constanta", 0.5], ["rastanura", 0.5]]],
  ["103", "Georgia", "Georgia", "constanta"],
  ["94", "Armenia", "Armenia", "constanta"],
  ["95", "Azerbaijan", "Azerbaijan", "constanta"],
  // Middle East.
  ["198", "Saudi Arabia", "Saudi Arabia", [["rastanura", 0.65], ["jeddah", 0.35]]],
  ["200", "United Arab Emirates", "UAE", [["rastanura", 0.7], ["salalah", 0.3]]],
  ["197", "Qatar", "Qatar", "rastanura"],
  ["194", "Kuwait", "Kuwait", "rastanura"],
  ["190", "Bahrain", "Bahrain", "rastanura"],
  ["191", "Iraq", "Iraq", "rastanura"],
  ["106", "Iran", "Iran", "rastanura"],
  ["196", "Oman", "Oman", "salalah"],
  ["201", "Yemen", "Yemen", [["djibouti", 0.6], ["jeddah", 0.4]]],
  ["193", "Jordan", "Jordan", "jeddah"],
  ["192", "Israel", "Israel", "piraeus"],
  ["195", "Lebanon", "Lebanon", "piraeus"],
  ["199", "Syria", "Syria", "piraeus"],
  ["173", "Turkey", "Turkey", [["piraeus", 0.75], ["constanta", 0.25]]],
  ["172", "Cyprus", "Cyprus", "piraeus"],
  // Europe.
  ["157", "Netherlands", "Netherlands", "rotterdam"],
  ["133", "Belgium", "Belgium", "rotterdam"],
  ["151", "Luxembourg", "Luxembourg", "rotterdam"],
  ["142", "Germany", "Germany", [["hamburg", 0.55], ["rotterdam", 0.45]]],
  ["141", "France", "France", [["rotterdam", 0.6], ["genoa", 0.4]]],
  ["170", "United Kingdom", "UK", "felixstowe"],
  ["146", "Ireland", "Ireland", "felixstowe"],
  ["145", "Iceland", "Iceland", "felixstowe"],
  ["166", "Spain", "Spain", [["valencia", 0.7], ["casablanca", 0.3]]],
  ["160", "Portugal", "Portugal", "casablanca"],
  ["147", "Italy", "Italy", "genoa"],
  ["153", "Malta", "Malta", "genoa"],
  ["168", "Switzerland", "Switzerland", [["rotterdam", 0.6], ["genoa", 0.4]]],
  ["131", "Austria", "Austria", [["hamburg", 0.6], ["genoa", 0.4]]],
  ["137", "Czech Republic", "Czechia", "hamburg"],
  ["164", "Slovakia", "Slovakia", "hamburg"],
  ["144", "Hungary", "Hungary", [["hamburg", 0.5], ["constanta", 0.5]]],
  ["165", "Slovenia", "Slovenia", "genoa"],
  ["136", "Croatia", "Croatia", "genoa"],
  ["134", "Bosnia and Herzegovina", "Bosnia", "genoa"],
  ["163", "Serbia", "Serbia", [["piraeus", 0.5], ["constanta", 0.5]]],
  ["156", "Montenegro", "Montenegro", "genoa"],
  ["129", "Albania", "Albania", "piraeus"],
  ["152", "Macedonia", "N. Macedonia", "piraeus"],
  ["205", "Kosovo", "Kosovo", "piraeus"],
  ["143", "Greece", "Greece", "piraeus"],
  ["135", "Bulgaria", "Bulgaria", "constanta"],
  ["161", "Romania", "Romania", "constanta"],
  ["154", "Moldova", "Moldova", "constanta"],
  ["169", "Ukraine", "Ukraine", "constanta"],
  ["132", "Belarus", "Belarus", "gdansk"],
  ["159", "Poland", "Poland", "gdansk"],
  ["150", "Lithuania", "Lithuania", "gdansk"],
  ["148", "Latvia", "Latvia", "gdansk"],
  ["139", "Estonia", "Estonia", "gdansk"],
  ["140", "Finland", "Finland", "gdansk"],
  ["167", "Sweden", "Sweden", "gdansk"],
  ["138", "Denmark", "Denmark", "hamburg"],
  ["158", "Norway", "Norway", "rotterdam"],
  ["118", "Russia", "Russia", [["gdansk", 0.4], ["constanta", 0.35], ["busan", 0.25]]],
  // Africa.
  ["53", "Egypt", "Egypt", [["piraeus", 0.7], ["jeddah", 0.3]]],
  ["64", "Libya", "Libya", "piraeus"],
  ["85", "Tunisia", "Tunisia", "genoa"],
  ["39", "Algeria", "Algeria", "valencia"],
  ["69", "Morocco", "Morocco", "casablanca"],
  ["87", "Western Sahara", "W. Sahara", "casablanca"],
  ["68", "Mauritania", "Mauritania", "casablanca"],
  ["81", "Republic of Sudan", "Sudan", "jeddah"],
  ["204", "South Sudan", "S. Sudan", "mombasa"],
  ["55", "Eritrea", "Eritrea", "jeddah"],
  ["52", "Djibouti", "Djibouti", "djibouti"],
  ["56", "Ethiopia", "Ethiopia", "djibouti"],
  ["79", "Somalia", "Somalia", "djibouti"],
  ["61", "Kenya", "Kenya", "mombasa"],
  ["86", "Uganda", "Uganda", "mombasa"],
  ["74", "Rwanda", "Rwanda", "mombasa"],
  ["44", "Burundi", "Burundi", "mombasa"],
  ["83", "Tanzania", "Tanzania", "mombasa"],
  ["51", "DR Congo", "DR Congo", [["mombasa", 0.5], ["lagos", 0.5]]],
  ["91", "Congo", "Congo", "lagos"],
  ["57", "Gabon", "Gabon", "lagos"],
  ["54", "Equatorial Guinea", "Eq. Guinea", "lagos"],
  ["45", "Cameroon", "Cameroon", "lagos"],
  ["47", "Central African Republic", "CAR", "lagos"],
  ["48", "Chad", "Chad", "lagos"],
  ["73", "Nigeria", "Nigeria", "lagos"],
  ["72", "Niger", "Niger", "lagos"],
  ["41", "Benin", "Benin", "lagos"],
  ["84", "Togo", "Togo", "lagos"],
  ["58", "Ghana", "Ghana", "lagos"],
  ["43", "Burkina Faso", "Burkina Faso", "lagos"],
  ["50", "Ivory Coast", "Ivory Coast", "lagos"],
  ["63", "Liberia", "Liberia", "lagos"],
  ["78", "Sierra Leone", "Sierra Leone", "lagos"],
  ["59", "Guinea", "Guinea", "lagos"],
  ["60", "Guinea-Bissau", "Guinea-Bissau", "lagos"],
  ["76", "Senegal", "Senegal", "casablanca"],
  ["90", "Gambia", "Gambia", "casablanca"],
  ["67", "Mali", "Mali", "lagos"],
  ["40", "Angola", "Angola", "lagos"],
  ["88", "Zambia", "Zambia", "durban"],
  ["66", "Malawi", "Malawi", "durban"],
  ["70", "Mozambique", "Mozambique", "durban"],
  ["89", "Zimbabwe", "Zimbabwe", "durban"],
  ["42", "Botswana", "Botswana", "durban"],
  ["71", "Namibia", "Namibia", "durban"],
  ["80", "South Africa", "South Africa", "durban"],
  ["62", "Lesotho", "Lesotho", "durban"],
  ["82", "Swaziland", "Eswatini", "durban"],
  ["65", "Madagascar", "Madagascar", "durban"],
  // The Americas.
  ["23", "United States", "US", [["newyork", 0.35], ["savannah", 0.15], ["houston", 0.2], ["losangeles", 0.3]]],
  ["05", "Canada", "Canada", [["newyork", 0.5], ["losangeles", 0.5]]],
  ["16", "Mexico", "Mexico", [["houston", 0.6], ["losangeles", 0.4]]],
  ["12", "Guatemala", "Guatemala", "cartagena"],
  ["04", "Belize", "Belize", "cartagena"],
  ["14", "Honduras", "Honduras", "cartagena"],
  ["10", "El Salvador", "El Salvador", "cartagena"],
  ["17", "Nicaragua", "Nicaragua", "cartagena"],
  ["06", "Costa Rica", "Costa Rica", "cartagena"],
  ["18", "Panama", "Panama", "cartagena"],
  ["07", "Cuba", "Cuba", "cartagena"],
  ["09", "Dominican Republic", "Dominican Rep.", "cartagena"],
  ["13", "Haiti", "Haiti", "cartagena"],
  ["15", "Jamaica", "Jamaica", "cartagena"],
  ["29", "Colombia", "Colombia", "cartagena"],
  ["38", "Venezuela", "Venezuela", "cartagena"],
  ["33", "Guyana", "Guyana", "cartagena"],
  ["36", "Suriname", "Suriname", "cartagena"],
  ["30", "Ecuador", "Ecuador", "callao"],
  ["35", "Peru", "Peru", "callao"],
  ["26", "Bolivia", "Bolivia", [["callao", 0.5], ["santos", 0.5]]],
  ["28", "Chile", "Chile", "callao"],
  ["27", "Brazil", "Brazil", "santos"],
  ["34", "Paraguay", "Paraguay", "santos"],
  ["37", "Uruguay", "Uruguay", "santos"],
  ["25", "Argentina", "Argentina", "santos"],
  // Oceania.
  ["175", "Australia", "Australia", [["melbourne", 0.5], ["porthedland", 0.5]]],
  ["181", "New Zealand", "New Zealand", "melbourne"],
  ["183", "Papua New Guinea", "PNG", "porthedland"],
];

/** The bigger seaborne traders: the ranking chart only lists these, so it is not a list of ties between small neighbours. */
export const MAJOR = new Set([
  "China", "Japan", "South Korea", "Singapore", "Malaysia", "Indonesia", "Thailand", "Vietnam", "Philippines", "India", "Pakistan", "Bangladesh", "Sri Lanka",
  "Kazakhstan", "Saudi Arabia", "United Arab Emirates", "Qatar", "Kuwait", "Iraq", "Iran", "Oman", "Israel", "Turkey", "Netherlands", "Belgium", "Germany",
  "France", "United Kingdom", "Ireland", "Spain", "Portugal", "Italy", "Switzerland", "Austria", "Czech Republic", "Hungary", "Greece", "Romania", "Ukraine",
  "Poland", "Finland", "Sweden", "Denmark", "Norway", "Russia", "Egypt", "Algeria", "Morocco", "Ethiopia", "Kenya", "Tanzania", "Nigeria", "Ghana", "Angola",
  "South Africa", "United States", "Canada", "Mexico", "Panama", "Colombia", "Ecuador", "Peru", "Chile", "Brazil", "Argentina", "Australia", "New Zealand",
]);

export const COUNTRIES: Country[] = COUNTRY_ROWS.map(([id, name, short, g]) => ({ id, name, short, gateways: typeof g === "string" ? [[g, 1]] : g }));

/**
 * Relative weight of each gateway in world seaborne trade, for the gravity model that splits
 * a country's trade between partners. Rough real-world proportions.
 */
export const GATEWAY_MASS: Record<string, number> = {
  shanghai: 14,
  qingdao: 4,
  busan: 5,
  tokyo: 6,
  shenzhen: 9,
  singapore: 6,
  laemchabang: 4,
  jakarta: 3,
  colombo: 3,
  mumbai: 5,
  rastanura: 8,
  salalah: 1,
  jeddah: 2,
  djibouti: 0.8,
  mombasa: 1.2,
  durban: 2,
  lagos: 2.5,
  piraeus: 3,
  genoa: 4,
  valencia: 3,
  casablanca: 1,
  rotterdam: 9,
  hamburg: 5,
  felixstowe: 4,
  gdansk: 3,
  constanta: 3,
  newyork: 5,
  savannah: 3,
  houston: 5,
  losangeles: 7,
  cartagena: 1.5,
  callao: 2,
  santos: 4.5,
  melbourne: 2.5,
  porthedland: 3,
};
