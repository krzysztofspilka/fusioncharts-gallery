/**
 * Geography for Sky over Europe: the FusionMaps Europe map, the five country maps the
 * reader can drill into, airports, and a coarse airspace grid.
 *
 * FusionMaps ships no projection with its map definitions, so each one was fitted.
 * Europe (450 by 440 base units) is an azimuthal equidistant projection centred on
 * 36° N 2° W followed by an affine fit to 160 coastline and border points; the median
 * error is about one base unit (9 km). The country maps were fitted the same way on a
 * Mercator base, to 3 to 4 base units (5 to 8 km).
 */

export interface Point {
  x: number;
  y: number;
}

export type MapId = "europe" | "germany" | "france" | "uk" | "spain" | "italy";

const RAD = Math.PI / 180;

interface Fit {
  kind: "aeqd" | "merc";
  /** Affine from the projected plane to map units: x = a u + b v + c, y = d u + e v + f. */
  t: [number, number, number, number, number, number];
  /** Base width and height of the map definition. */
  w: number;
  h: number;
}

const FITS: Record<MapId, Fit> = {
  europe: { kind: "aeqd", t: [644.792, -13.919, 104.026, 12.214, 651.705, 427.271], w: 450, h: 440 },
  germany: { kind: "merc", t: [2336.147, -8.745, -198.895, -304.678, 2537.301, 2985.864], w: 446, h: 575 },
  france: { kind: "merc", t: [2144.166, -50.106, 229.744, 9.803, 2230.363, 2327.094], w: 630, h: 561 },
  uk: { kind: "merc", t: [1751.825, -8.722, 253.959, -56.384, 1951.084, 2508.471], w: 335, h: 551 },
  spain: { kind: "merc", t: [1891.145, -21.841, 381.894, -34.274, 1892.932, 1609.423], w: 550, h: 395 },
  italy: { kind: "merc", t: [2266.444, -0.331, -254.048, -32.59, 2254.979, 2119.291], w: 480, h: 560 },
};

const SIN0 = Math.sin(36 * RAD);
const COS0 = Math.cos(36 * RAD);

/** Azimuthal equidistant, centred on 36° N 2° W. */
function aeqd(lat: number, lon: number): [number, number] {
  const p = lat * RAD;
  const l = (lon + 2) * RAD;
  const c = Math.max(-1, Math.min(1, SIN0 * Math.sin(p) + COS0 * Math.cos(p) * Math.cos(l)));
  const a = Math.acos(c);
  const k = a < 1e-9 ? 1 : a / Math.sin(a);
  return [k * Math.cos(p) * Math.sin(l), -k * (COS0 * Math.sin(p) - SIN0 * Math.cos(p) * Math.cos(l))];
}

function merc(lat: number, lon: number): [number, number] {
  return [lon * RAD, -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))];
}

/** Latitude and longitude to base units of a map definition. */
export function project(map: MapId, lat: number, lon: number): Point {
  const fit = FITS[map];
  const [u, v] = fit.kind === "aeqd" ? aeqd(lat, lon) : merc(lat, lon);
  const [a, b, c, d, e, f] = fit.t;
  return { x: a * u + b * v + c, y: d * u + e * v + f };
}

export function mapSize(map: MapId): { w: number; h: number } {
  return { w: FITS[map].w, h: FITS[map].h };
}

/** Great-circle distance in km. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = lat1 * RAD;
  const p2 = lat2 * RAD;
  const dp = p2 - p1;
  const dl = (lon2 - lon1) * RAD;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A point along the great circle from a to b, 0 ≤ f ≤ 1. */
export function greatCircle(lat1: number, lon1: number, lat2: number, lon2: number, f: number): [number, number] {
  const p1 = lat1 * RAD;
  const l1 = lon1 * RAD;
  const p2 = lat2 * RAD;
  const l2 = lon2 * RAD;
  const d = distanceKm(lat1, lon1, lat2, lon2) / 6371;
  if (d < 1e-9) return [lat1, lon1];
  const a = Math.sin((1 - f) * d) / Math.sin(d);
  const b = Math.sin(f * d) / Math.sin(d);
  const x = a * Math.cos(p1) * Math.cos(l1) + b * Math.cos(p2) * Math.cos(l2);
  const y = a * Math.cos(p1) * Math.sin(l1) + b * Math.cos(p2) * Math.sin(l2);
  const z = a * Math.sin(p1) + b * Math.sin(p2);
  return [Math.atan2(z, Math.hypot(x, y)) / RAD, Math.atan2(y, x) / RAD];
}

/* Countries on the Europe map. */

export interface Country {
  /** Entity id in the Europe map definition. */
  id: string;
  name: string;
  /** Country map to drill into, when there is one. */
  drill?: Exclude<MapId, "europe">;
  /** Baseline en-route delay, minutes per hour at the daily peak. */
  delay: number;
}

export const COUNTRIES: Country[] = [
  { id: "001", name: "Albania", delay: 0 },
  { id: "002", name: "Andorra", delay: 0 },
  { id: "003", name: "Austria", delay: 60 },
  { id: "004", name: "Belarus", delay: 0 },
  { id: "005", name: "Belgium", delay: 40 },
  { id: "006", name: "Bosnia and Herzegovina", delay: 0 },
  { id: "007", name: "Bulgaria", delay: 20 },
  { id: "008", name: "Croatia", delay: 120 },
  { id: "009", name: "Czech Republic", delay: 40 },
  { id: "010", name: "Denmark", delay: 10 },
  { id: "011", name: "Estonia", delay: 0 },
  { id: "012", name: "Finland", delay: 0 },
  { id: "013", name: "France", drill: "france", delay: 900 },
  { id: "014", name: "Germany", drill: "germany", delay: 520 },
  { id: "015", name: "Greece", delay: 260 },
  { id: "016", name: "Hungary", delay: 70 },
  { id: "017", name: "Iceland", delay: 0 },
  { id: "018", name: "Ireland", delay: 10 },
  { id: "019", name: "Italy", drill: "italy", delay: 180 },
  { id: "020", name: "Latvia", delay: 0 },
  { id: "021", name: "Liechtenstein", delay: 0 },
  { id: "022", name: "Lithuania", delay: 0 },
  { id: "023", name: "Luxembourg", delay: 0 },
  { id: "024", name: "North Macedonia", delay: 0 },
  { id: "025", name: "Malta", delay: 0 },
  { id: "026", name: "Moldova", delay: 0 },
  { id: "027", name: "Monaco", delay: 0 },
  { id: "028", name: "Montenegro", delay: 0 },
  { id: "029", name: "Netherlands", delay: 90 },
  { id: "030", name: "Norway", delay: 10 },
  { id: "031", name: "Poland", delay: 150 },
  { id: "032", name: "Portugal", delay: 60 },
  { id: "033", name: "Romania", delay: 30 },
  { id: "034", name: "San Marino", delay: 0 },
  { id: "035", name: "Serbia", delay: 30 },
  { id: "036", name: "Slovakia", delay: 20 },
  { id: "037", name: "Slovenia", delay: 10 },
  { id: "038", name: "Spain", drill: "spain", delay: 380 },
  { id: "039", name: "Sweden", delay: 20 },
  { id: "040", name: "Switzerland", delay: 110 },
  { id: "041", name: "Ukraine", delay: 0 },
  { id: "042", name: "United Kingdom", drill: "uk", delay: 220 },
  { id: "043", name: "Vatican City", delay: 0 },
  { id: "044", name: "Cyprus", delay: 40 },
  { id: "045", name: "Turkey", delay: 150 },
  { id: "046", name: "Russia", delay: 0 },
  { id: "047", name: "Kosovo", delay: 0 },
];

export const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));

/** Countries whose airspace is closed to these flights; they show no traffic. */
export const CLOSED = new Set(["004", "026", "041", "046"]);

/* Airspace grid: which country's airspace each 4-unit cell of the Europe map belongs to. */

const CELL = 4;
const GRID_W = 113;
const GRID_H = 110;
const GRID_RLE =
  ".50d12t51.49d13t51.48d14t51.47d14t52.46d11Ld3t52.45d12L2dt53.44d12L4t53.43d14L3t53.42d15L3t53.4Q.36d11Ld2L7t51.3Q3.35d10m2L10t50.2Q5.Q.2Q.28d11m4L8t50.Q12.26d10" +
  "m7L7t50Q14.26d9m7L8t49Q15.26d6m10L8t48Q16.24d8m10L7t48Q17.23d9m9L7t48Q18.21d9m10L8t47Q19.20d9m10L9t46Q20.19d8m11L10t45Q20.19d8m11L10t45Q20.18d10m10L12t43Q21.18d" +
  "9m11L12t42Q20.18d9m11L13t42Q19.18d11m10L12t43Q18.19d10m10L13t43Q17.19d10m10L14t43Q16.19d11m10L13t44.Q14.19d12m10L13t44.2Q12.20d12m11L12t44.3Q10.15p.4d14m10L12t4" +
  "4.5Q7.15p3.2d15m10L12t44.6Q.19p5d16m10L10K2t44.25p6d17m10L7K7t41.24p8d15m12L5K7t42.23p9d16m12L3K8t42.20p.p11d15m12L2K10t41.19p15d14m13K11t41.18p16d13m13K6T7t40." +
  "17p16d15m12K4TKT8t39.16p17d14m14T14D2t2Dt33.15p18d13m15T13D6t33.14p19d13m15T12D8t32.13p19.d12Jm15T5V7D9t31.14p19.d10J3m14T3V9D12t28.13p21.d8J5m12V12D14t27.14p20" +
  ".2d5J7m12V12D12t29.14p20.2J13m10e2t3V8D12t3o2t24.13R4p16.3J13m8e4t7V3D14to4t23.12R6p15.4J13m6e6t6eD15o8t21.11R8p15.3J14m4e7t3e5D13o11t2o6t11.10R9p16.3J13m3e16D1" +
  "4o19t10.9R10p16.3J13N2e18D9o24t9.8R10p17.2c4N12e18D2o30t10.7R11p18c5N14e15D2o30t11.7R13p16c5N14e17o29t12.7R16p13c5N13e17o30t12.7R15p14c7N12e18o28t12.7R15p13c8N1" +
  "3e17o28t12.6R16p14c6N14e16o29t12.6R15p15c7N14e15o29t12.7R13p16c5N17e14o28t13.8R12p14ME2c4N15I3e13o8Z3o17t13.9R11p14ME2cE3N14I7eIe4j2ejo7g2Z3o17t12.10R9p14M2E6N1" +
  "2I12e2j5o6g3Z3o17t12.11R6p15M4E6N11I11j7o6g6Z3o15t12.12R4p16M6E3N13I9j5P5g11Z2o15t12.13R3p12M12EWN13I5C3j4P6g11Zo16t12.14R2p10M16N15I2C4j2P7g13o16t12.16p5M25N9C" +
  "8P9g20o9t2st9.16M29N10C7P10g20o9s12.15M30N11C6P9g22o7s13.15M30N8C9P8g24o5s14.16M28nNn3NC11kHP6ig25o3s15.17M26n7CS6k5H2P2Hi5g12G11.os16.18M25n8S6k4H6i6g2ig7G10s2" +
  "0.19M23n9S6k4H7i8g6G10s21.14l.5M24n2S11H6F5i8GgG13s22.12l8.M23S13H5F7i8G14s22.11l10M23S13H5F8i8G12s23.10l13M21S13H6F7i7G9s27.9l14M21S15H6F4b2i2ui3G8Os27.8l16M20" +
  "S16H6F2b4u3iX2G6O2s27.7l18M21S15H5F2b3A2u2X4G2O5s27.6l20M20S17H3F2b3A2X6O7s27.5l21M20S2M2S15HF2b3A3X3O9s27.4l23M19SM4S17bA6X2O9s27.5l24M2lM20S17A6O11s27.5l28BlM" +
  "17S18A5O9s29.5f9l26M13S18A4O9s29.5f12l24M9S21A4O10s28.5f12l24M3S27A3O12s27.5f10l26MS29A3O14s25.4f11l26.S30A2O14s25.4f11l27S30A2O15s19rs4.3f12l27S30AO16s18r6.3f1" +
  "1l29S30O15s17r8.2f12l29S30O17s13r10.3f11l28.2S28.O18s8r14.4f10l27.4S26.3O21s4r14.4f10l26.6S26.3O20s2.2r14.3f10l26.8S5.2S17.5O19s.4r12.4f10l25.10S3.4S15.7O18.6r1" +
  "0.6f9l21.2l.12S.6S13.9O16.8r8.8f8l20.24S11.11O.O12.10r6.10f7l19.26S9.15O10.12r4.12f6l18.28S7.18O7.15r.14f5l17.31S4.20O.2O.33f4l16.94f3l15.85";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

let grid: Int8Array | null = null;

function airspaceGrid(): Int8Array {
  if (grid) return grid;
  const out = new Int8Array(GRID_W * GRID_H).fill(-1);
  let i = 0;
  let at = 0;
  while (i < GRID_RLE.length) {
    const ch = GRID_RLE[i++];
    let digits = "";
    while (i < GRID_RLE.length && GRID_RLE[i] >= "0" && GRID_RLE[i] <= "9") digits += GRID_RLE[i++];
    const n = digits ? Number(digits) : 1;
    const v = ch === "." ? -1 : ALPHABET.indexOf(ch);
    out.fill(v, at, at + n);
    at += n;
  }
  grid = out;
  return out;
}

/** Entity id of the country whose airspace contains a Europe map point, or null over open sea. */
export function airspaceAt(p: Point): string | null {
  const c = Math.floor(p.x / CELL);
  const r = Math.floor(p.y / CELL);
  if (c < 0 || r < 0 || c >= GRID_W || r >= GRID_H) return null;
  const v = airspaceGrid()[r * GRID_W + c];
  return v < 0 ? null : String(v + 1).padStart(3, "0");
}

/* Airports. */

export interface Airport {
  code: string;
  city: string;
  lat: number;
  lon: number;
  /** Europe map entity id of its country. */
  country: string;
  /** Movements on a busy summer day. */
  daily: number;
  /** Declared movements per hour. */
  cap: number;
  /** Shown on the Europe map. Others appear only after drilling into their country. */
  top: boolean;
}

const A = (code: string, city: string, lat: number, lon: number, country: string, daily: number, cap: number, top = false): Airport => ({ code, city, lat, lon, country, daily, cap, top });

export const AIRPORTS: Airport[] = [
  A("IST", "Istanbul", 41.26, 28.74, "045", 1520, 120, true),
  A("AMS", "Amsterdam", 52.31, 4.76, "029", 1380, 112, true),
  A("CDG", "Paris CDG", 49.01, 2.55, "013", 1360, 120, true),
  A("LHR", "London Heathrow", 51.47, -0.45, "042", 1320, 88, true),
  A("FRA", "Frankfurt", 50.04, 8.56, "014", 1260, 104, true),
  A("MAD", "Madrid", 40.49, -3.57, "038", 1120, 100, true),
  A("BCN", "Barcelona", 41.3, 2.08, "038", 960, 78, true),
  A("MUC", "Munich", 48.35, 11.79, "014", 950, 90, true),
  A("AYT", "Antalya", 36.9, 30.8, "045", 900, 80, true),
  A("PMI", "Palma", 39.55, 2.74, "038", 880, 66, true),
  A("FCO", "Rome", 41.8, 12.25, "019", 860, 90, true),
  A("LGW", "London Gatwick", 51.15, -0.19, "042", 760, 55, true),
  A("ZRH", "Zurich", 47.46, 8.55, "040", 760, 66, true),
  A("CPH", "Copenhagen", 55.62, 12.65, "010", 750, 83, true),
  A("VIE", "Vienna", 48.11, 16.57, "003", 750, 74, true),
  A("DUB", "Dublin", 53.42, -6.27, "018", 680, 48, true),
  A("ATH", "Athens", 37.94, 23.94, "015", 680, 64, true),
  A("OSL", "Oslo", 60.19, 11.1, "030", 650, 64, true),
  A("LIS", "Lisbon", 38.77, -9.13, "032", 650, 40, true),
  A("SAW", "Istanbul Sabiha", 40.9, 29.31, "045", 640, 56, true),
  A("BRU", "Brussels", 50.9, 4.48, "005", 610, 74, true),
  A("ORY", "Paris Orly", 48.72, 2.38, "013", 600, 70, true),
  A("BER", "Berlin", 52.37, 13.5, "014", 600, 60, true),
  A("AGP", "Malaga", 36.67, -4.5, "038", 600, 40, true),
  A("ARN", "Stockholm", 59.65, 17.92, "039", 560, 80, true),
  A("DUS", "Dusseldorf", 51.29, 6.77, "014", 550, 47, true),
  A("MAN", "Manchester", 53.35, -2.28, "042", 550, 61, true),
  A("WAW", "Warsaw", 52.17, 20.97, "031", 550, 50, true),
  A("STN", "London Stansted", 51.89, 0.24, "042", 540, 50, true),
  A("MXP", "Milan Malpensa", 45.63, 8.72, "019", 500, 70, true),
  A("NCE", "Nice", 43.66, 7.21, "013", 500, 52, true),
  A("GVA", "Geneva", 46.24, 6.11, "040", 480, 40, true),
  A("HEL", "Helsinki", 60.32, 24.96, "012", 460, 60, true),
  A("ALC", "Alicante", 38.28, -0.56, "038", 450, 30, true),
  A("HAM", "Hamburg", 53.63, 9.99, "014", 400, 46, true),
  A("PRG", "Prague", 50.1, 14.26, "009", 400, 46, true),
  A("BUD", "Budapest", 47.44, 19.26, "016", 360, 50, true),
  A("EDI", "Edinburgh", 55.95, -3.36, "042", 350, 40, true),
  A("OTP", "Bucharest", 44.57, 26.08, "033", 340, 32, true),
  A("LYS", "Lyon", 45.73, 5.08, "013", 300, 40, true),
  // Regional airports, shown after drilling into their country.
  A("STR", "Stuttgart", 48.69, 9.22, "014", 330, 42),
  A("CGN", "Cologne Bonn", 50.87, 7.14, "014", 380, 52),
  A("HAJ", "Hanover", 52.46, 9.69, "014", 180, 38),
  A("NUE", "Nuremberg", 49.5, 11.07, "014", 150, 30),
  A("LEJ", "Leipzig", 51.42, 12.24, "014", 200, 30),
  A("BRE", "Bremen", 53.05, 8.79, "014", 90, 24),
  A("DTM", "Dortmund", 51.52, 7.61, "014", 80, 20),
  A("FMM", "Memmingen", 47.99, 10.24, "014", 40, 16),
  A("FDH", "Friedrichshafen", 47.67, 9.51, "014", 30, 14),
  A("MRS", "Marseille", 43.44, 5.22, "013", 320, 40),
  A("TLS", "Toulouse", 43.63, 1.36, "013", 260, 34),
  A("BOD", "Bordeaux", 44.83, -0.72, "013", 200, 28),
  A("NTE", "Nantes", 47.15, -1.61, "013", 200, 26),
  A("MLH", "Basel Mulhouse", 47.59, 7.53, "013", 260, 32),
  A("MPL", "Montpellier", 43.58, 3.96, "013", 70, 20),
  A("BIQ", "Biarritz", 43.47, -1.52, "013", 50, 16),
  A("AJA", "Ajaccio", 41.92, 8.8, "013", 60, 18),
  A("BIA", "Bastia", 42.55, 9.48, "013", 60, 18),
  A("LIL", "Lille", 50.56, 3.09, "013", 70, 20),
  A("LTN", "London Luton", 51.87, -0.37, "042", 380, 36),
  A("BHX", "Birmingham", 52.45, -1.75, "042", 280, 36),
  A("GLA", "Glasgow", 55.87, -4.43, "042", 230, 30),
  A("BRS", "Bristol", 51.38, -2.72, "042", 190, 26),
  A("LCY", "London City", 51.5, 0.05, "042", 150, 40),
  A("NCL", "Newcastle", 55.04, -1.69, "042", 110, 22),
  A("BFS", "Belfast", 54.66, -6.22, "042", 160, 24),
  A("EMA", "East Midlands", 52.83, -1.33, "042", 150, 24),
  A("ABZ", "Aberdeen", 57.2, -2.2, "042", 200, 26),
  A("IBZ", "Ibiza", 38.87, 1.37, "038", 350, 32),
  A("VLC", "Valencia", 39.49, -0.48, "038", 270, 30),
  A("SVQ", "Seville", 37.42, -5.9, "038", 200, 28),
  A("BIO", "Bilbao", 43.3, -2.91, "038", 200, 26),
  A("MAH", "Menorca", 39.86, 4.22, "038", 150, 22),
  A("SCQ", "Santiago", 42.9, -8.42, "038", 90, 18),
  A("GRX", "Granada", 37.19, -3.78, "038", 50, 14),
  A("OVD", "Asturias", 43.56, -6.03, "038", 50, 14),
  A("BGY", "Bergamo", 45.67, 9.7, "019", 330, 30),
  A("LIN", "Milan Linate", 45.45, 9.28, "019", 300, 32),
  A("VCE", "Venice", 45.51, 12.35, "019", 330, 34),
  A("NAP", "Naples", 40.89, 14.29, "019", 330, 30),
  A("CTA", "Catania", 37.47, 15.07, "019", 270, 28),
  A("BLQ", "Bologna", 44.53, 11.29, "019", 230, 26),
  A("PMO", "Palermo", 38.18, 13.1, "019", 200, 24),
  A("CAG", "Cagliari", 39.25, 9.06, "019", 130, 20),
  A("BRI", "Bari", 41.14, 16.76, "019", 150, 22),
  A("PSA", "Pisa", 43.68, 10.4, "019", 130, 20),
  A("OLB", "Olbia", 40.9, 9.52, "019", 120, 20),
  A("TRN", "Turin", 45.2, 7.65, "019", 120, 20),
];

export const AIRPORT_INDEX = new Map(AIRPORTS.map((a, i) => [a.code, i]));
/* Regions of the country maps, with the centroid of their largest outline in base units. */

export const REGIONS: Record<Exclude<MapId, "europe">, [id: string, name: string, x: number, y: number][]> = {
  germany: [
    ["001", "Baden-Württemberg", 190.7, 472.3],
    ["002", "Bavaria", 285.1, 430.4],
    ["003", "Berlin", 361.3, 161.8],
    ["004", "Brandenburg", 350.1, 168.6],
    ["005", "Bremen", 164.8, 145.7],
    ["006", "Hamburg", 216.9, 101.3],
    ["007", "Hesse", 171.9, 317.5],
    ["008", "Mecklenburg-Vorpommern", 318.1, 90.9],
    ["009", "Lower Saxony", 173.6, 162.8],
    ["010", "North Rhine-Westphalia", 88.3, 266.8],
    ["011", "Rhineland-Palatinate", 92.2, 376.6],
    ["012", "Saarland", 64.4, 415.5],
    ["013", "Saxony", 354.6, 272.2],
    ["014", "Saxony-Anhalt", 280.4, 206.6],
    ["015", "Schleswig-Holstein", 205.5, 54.9],
    ["016", "Thuringia", 259.9, 285.5],
  ],
  france: [
    ["002", "Alsace", 558.4, 163.3],
    ["003", "Aquitaine", 264.2, 403.2],
    ["004", "Auvergne", 406.6, 345.2],
    ["005", "Brittany", 163.7, 178],
    ["006", "Burgundy", 443.4, 238.2],
    ["007", "Centre-Val de Loire", 356.2, 231.4],
    ["008", "Champagne-Ardenne", 461.2, 148],
    ["009", "Corsica", 609.7, 511.3],
    ["010", "Franche-Comté", 509.3, 240.9],
    ["011", "Île-de-France", 391.9, 146.3],
    ["012", "Languedoc-Roussillon", 395.8, 452.1],
    ["013", "Limousin", 352.4, 337],
    ["014", "Lorraine", 512, 144.6],
    ["015", "Midi-Pyrénées", 326.5, 436.5],
    ["016", "Nord-Pas-de-Calais", 387, 44.2],
    ["017", "Lower Normandy", 270.6, 141.1],
    ["018", "Pays de la Loire", 248.1, 223.4],
    ["019", "Picardy", 392.1, 90.5],
    ["020", "Poitou-Charentes", 276.3, 300.1],
    ["021", "Provence-Alpes-Côte d'Azur", 520.9, 425],
    ["022", "Rhône-Alpes", 485.1, 351.7],
    ["023", "Upper Normandy", 324.6, 107.7],
  ],
  uk: [
    ["001", "England", 219, 396.5],
    ["002", "Scotland", 142.4, 162.7],
    ["003", "Northern Ireland", 56.7, 294.5],
    ["004", "Wales", 148.2, 407.9],
  ],
  spain: [
    ["001", "Andalusia", 242.5, 274.9],
    ["002", "Aragon", 373.1, 99.1],
    ["003", "Asturias", 197.5, 23.5],
    ["004", "Balearic Islands", 499.4, 174.4],
    ["007", "Cantabria", 260.8, 29.1],
    ["008", "Castilla-La Mancha", 296.2, 184.3],
    ["009", "Castile and León", 236, 90.3],
    ["010", "Catalonia", 444.4, 83.7],
    ["011", "Valencian Community", 380.7, 189.7],
    ["012", "Extremadura", 186.9, 198.2],
    ["013", "Galicia", 135.8, 46.1],
    ["014", "La Rioja", 311, 66.9],
    ["015", "Community of Madrid", 273.1, 145.2],
    ["017", "Region of Murcia", 351.3, 251.1],
    ["018", "Navarre", 338.5, 50.5],
    ["019", "Basque Country", 307, 35.3],
  ],
  italy: [
    ["001", "Abruzzo", 308.8, 283.3],
    ["002", "Basilicata", 391.4, 366.8],
    ["003", "Calabria", 395.2, 435.2],
    ["004", "Campania", 346.3, 348.2],
    ["005", "Emilia-Romagna", 184.6, 151.2],
    ["006", "Friuli-Venezia Giulia", 270, 61],
    ["007", "Lazio", 266.5, 294.4],
    ["008", "Liguria", 89.1, 167.7],
    ["009", "Lombardy", 137.1, 82.6],
    ["010", "Marche", 276.6, 222.4],
    ["011", "Molise", 334.6, 307.5],
    ["012", "Piedmont", 64.1, 120.4],
    ["013", "Apulia", 407.4, 336.7],
    ["014", "Sardinia", 79.8, 388.9],
    ["015", "Sicily", 319.1, 519.7],
    ["016", "Tuscany", 198, 216.3],
    ["017", "Trentino-Alto Adige", 203.9, 41.7],
    ["018", "Umbria", 257.2, 248.4],
    ["019", "Aosta Valley", 43.4, 85.7],
    ["020", "Veneto", 219.4, 89.6],
  ],
};

/** The country map's entity id for a point, by nearest region centroid; null when far from every region. */
export function regionAt(map: Exclude<MapId, "europe">, p: Point): string | null {
  let best: string | null = null;
  let d = Infinity;
  for (const [id, , x, y] of REGIONS[map]) {
    const dd = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (dd < d) {
      d = dd;
      best = id;
    }
  }
  return d < 140 * 140 ? best : null;
}

export const DRILL_NAMES: Record<Exclude<MapId, "europe">, string> = {
  germany: "Germany",
  france: "France",
  uk: "United Kingdom",
  spain: "Spain",
  italy: "Italy",
};

/** Europe map entity id per country map. */
export const DRILL_COUNTRY: Record<Exclude<MapId, "europe">, string> = {
  germany: "014",
  france: "013",
  uk: "042",
  spain: "038",
  italy: "019",
};

/** Part of each map to show, in base units. The Europe map is cropped to where the traffic is. */
export interface MapWindow {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

export const EUROPE_WINDOW: MapWindow = { x0: 22, y0: 104, w: 424, h: 322 };
/** On phones the map loses the far north and east, so the busy core stays readable. */
export const EUROPE_WINDOW_NARROW: MapWindow = { x0: 30, y0: 150, w: 336, h: 278 };
