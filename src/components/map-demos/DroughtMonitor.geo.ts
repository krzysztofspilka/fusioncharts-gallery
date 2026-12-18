/**
 * Geography for the drought monitor.
 *
 * The bundled `usa` map is a Mercator projection in its own base units (730 by 445):
 * x = a + k * longitude, y = b - k * mercator(latitude), fitted to about one base unit.
 * Alaska and Hawaii are insets, so points inside them are stretched back to their real extent.
 *
 * States come as rows and as a raster of 4-unit cells, read from the map's own outlines. The
 * drought field is sampled on those cells, so each state's share of area in a category is a
 * weighted count of its cells. Counties are read at run time from the state map the reader opens.
 */

const RAD = Math.PI / 180;
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
const unmerc = (m: number) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

export const US_ALIAS = "usa";
const US_PROJ = { a: 1559.65, b: 715.485, k: 12.4529 };

export interface Pt {
  x: number;
  y: number;
}

export type LatLon = [lat: number, lon: number];

/** Latitude and longitude to base units on the US map (lower 48 only). */
export function toUs(lat: number, lon: number): Pt {
  return { x: US_PROJ.a + US_PROJ.k * lon, y: US_PROJ.b - US_PROJ.k * merc(lat) };
}

/** Real extents of the two inset states: south, north, west, east. */
const INSET: Record<string, [number, number, number, number]> = {
  AK: [51.2, 71.4, -179.1, -129.98],
  HI: [18.9, 22.24, -160.25, -154.8],
};

/** States on the bundled FusionMaps `usa` definition, in its own base units (730 by 445): code, name, box [x0, y0, x1, y1] and centre [x, y] of the largest outline. */
const STATE_ROWS: [code: string, name: string, box: [number, number, number, number], centre: [number, number]][] = [
  ["AK", "Alaska", [5.4, 290.6, 178.0, 442.5], [98.03, 352.0]],
  ["AL", "Alabama", [456.7, 249.4, 501.7, 321.1], [478.09, 282.71]],
  ["AR", "Arkansas", [382.3, 226.7, 443.9, 278.9], [408.74, 250.71]],
  ["AZ", "Arizona", [129.3, 218.6, 201.4, 304.6], [168.51, 259.81]],
  ["CA", "California", [11.5, 137.4, 138.0, 287.0], [69.31, 213.84]],
  ["CO", "Colorado", [201.6, 154.4, 290.3, 219.0], [245.68, 187.02]],
  ["CT", "Connecticut", [643.1, 136.1, 665.9, 156.8], [654.11, 145.18]],
  ["DC", "District of Columbia", [597.3, 191.3, 603.4, 196.0], [600.8, 193.88]],
  ["DE", "Delaware", [615.8, 173.7, 626.3, 197.7], [620.5, 186.99]],
  ["FL", "Florida", [469.2, 308.7, 563.7, 392.8], [531.91, 342.36]],
  ["GA", "Georgia", [493.6, 249.3, 552.0, 318.6], [520.35, 284.63]],
  ["HI", "Hawaii", [173.6, 352.3, 266.1, 411.7], [253.97, 399.63]],
  ["IA", "Iowa", [356.1, 112.7, 437.1, 166.0], [395.41, 136.75]],
  ["ID", "Idaho", [99.3, 13.7, 176.4, 138.0], [130.91, 96.0]],
  ["IL", "Illinois", [420.0, 128.7, 470.4, 219.7], [449.02, 169.64]],
  ["IN", "Indiana", [462.7, 141.3, 504.7, 207.3], [485.52, 172.33]],
  ["KS", "Kansas", [289.0, 170.8, 381.7, 219.2], [334.79, 195.34]],
  ["KY", "Kentucky", [444.9, 185.4, 537.7, 226.8], [497.24, 211.22]],
  ["LA", "Louisiana", [388.1, 278.8, 451.1, 338.0], [414.05, 308.42]],
  ["MA", "Massachusetts", [644.3, 118.4, 691.3, 150.4], [667.6, 134.72]],
  ["MD", "Maryland", [569.7, 175.4, 625.1, 215.9], [605.15, 187.94]],
  ["ME", "Maine", [674.4, 43.3, 725.5, 120.8], [697.95, 80.64]],
  ["MI", "Michigan", [436.4, 41.4, 534.1, 143.7], [495.63, 97.16]],
  ["MN", "Minnesota", [348.9, 7.6, 457.7, 113.1], [385.59, 62.51]],
  ["MO", "Missouri", [367.2, 160.1, 449.3, 235.1], [407.77, 196.93]],
  ["MS", "Mississippi", [420.0, 249.4, 463.2, 321.5], [443.28, 282.92]],
  ["MT", "Montana", [113.6, 14.9, 263.9, 97.5], [193.82, 50.22]],
  ["NC", "North Carolina", [510.1, 224.7, 618.1, 267.4], [572.22, 241.43]],
  ["ND", "North Dakota", [263.9, 14.8, 357.8, 70.5], [308.74, 42.91]],
  ["NE", "Nebraska", [264.1, 120.7, 373.3, 171.5], [316.62, 146.05]],
  ["NH", "New Hampshire", [656.6, 81.2, 679.9, 127.5], [668.92, 109.57]],
  ["NJ", "New Jersey", [620.3, 150.2, 639.9, 187.9], [630.47, 168.47]],
  ["NM", "New Mexico", [200.9, 219.0, 275.8, 305.2], [237.74, 258.22]],
  ["NV", "Nevada", [64.2, 137.9, 139.1, 248.2], [106.2, 180.67]],
  ["NY", "New York", [566.2, 85.6, 663.6, 162.6], [620.25, 122.17]],
  ["OH", "Ohio", [503.4, 139.6, 556.8, 197.8], [528.78, 166.69]],
  ["OK", "Oklahoma", [275.8, 219.0, 384.5, 270.4], [345.01, 240.63]],
  ["OR", "Oregon", [8.9, 64.4, 108.2, 139.6], [58.0, 104.93]],
  ["PA", "Pennsylvania", [556.2, 134.1, 629.9, 176.9], [590.82, 157.04]],
  ["RI", "Rhode Island", [664.6, 138.4, 674.5, 151.2], [668.78, 144.53]],
  ["SC", "South Carolina", [522.1, 246.4, 581.9, 294.9], [552.36, 266.55]],
  ["SD", "South Dakota", [264.2, 70.2, 359.5, 128.5], [311.82, 96.57]],
  ["TN", "Tennessee", [436.5, 224.7, 544.0, 249.4], [485.52, 236.84]],
  ["TX", "Texas", [231.7, 227.1, 395.1, 382.1], [322.29, 301.28]],
  ["UT", "Utah", [138.7, 138.1, 201.6, 219.1], [168.48, 181.7]],
  ["VA", "Virginia", [520.6, 181.8, 615.0, 226.4], [578.9, 210.64]],
  ["VT", "Vermont", [644.9, 85.0, 670.1, 127.9], [655.35, 102.42]],
  ["WA", "Washington", [5.6, 12.5, 103.1, 77.4], [60.04, 43.63]],
  ["WI", "Wisconsin", [403.1, 52.7, 475.8, 130.1], [438.57, 92.47]],
  ["WV", "West Virginia", [530.9, 162.0, 593.2, 216.4], [555.83, 193.64]],
  ["WY", "Wyoming", [176.6, 86.5, 264.1, 156.0], [220.14, 120.95]],
];

/** States rasterised on a 4-unit grid (183 by 112 cells), one string a row: runs of a state letter ("." for none, then STATE_ROWS order from "A") and a base-36 length. */
const GRID = { step: 4, cols: 183, rows: 112 };
const RASTER: string[] = [
  ".53",
  ".53",
  ".2mX01.2g",
  ".08v0g.02N02.1uX01.2g",
  ".08v0hN03a12c0mX07.2g",
  ".06v01.01v0hN03a12c0mX0a.01X02.2a",
  ".08v0hN03a12c0mX0e.29",
  ".02v02.03v01.01v0gN03a12c0mX0g.02X02.23",
  ".02v06.01v0gN04a11c0mX0n.01X02.1x",
  ".03v04.02v0gN04a11c0mX0l.22",
  ".03v04.02v0gN05a10c0nX0i.08W01.1v",
  ".03v04.02v0gN05a10c0mX0i.08W02.1mV01.02V01.05",
  ".03v0mN06a0zc0mX0h.08W02.1mV06.04",
  ".04v0lN07a0yc0mX0g.02w01.04W06.1kV06.04",
  ".04v0lN09a0wc0nX0ew04.02W08.05W03.1bV07.04",
  ".04v0mN08a0wc0nX0ew06W0j.18V07.04",
  ".05l02v0jN07a0xc0nX0ew09W0g.17V08.04",
  ".04l04v0bl06N09a0wc0nX0dw0cW09.06W01.15V08.04",
  ".04l04v03l01v02l0dN06a0xp0nX0cw0fW03.07W01.18V08.04",
  ".04l0nN07a0wp0nX0cw0gW01.07W04.15V0a.03",
  ".04l0nN09a0up0oX0bw0gW01.06W06.13V0b.03",
  ".04l0mN0aa0up0oX0bw0g.01w01.05W07.0qi05u05e02V0c.02",
  ".04l0mN0ba07y0mp0oX0bw0h.04W01.01W07.0pi06u05e02V0c.02",
  ".04l0lN0da05N01y0mp0oX0cw0e.01w01.03W0a.0oi07u05e02V0b.03",
  ".04l0lN0jy0mp0oX0dw0e.04W09.0oi08u05e02V09.05",
  ".03l0nN0iy0mp0nX0fw0d.04W09.0ni08u05e03V06.08",
  ".03l0mN0jy0mp0oX0gw0b.04W08.02W01.0li08u04e04V05.09",
  ".03l0mN0jy0mp0nX0hw0a.05W08.01W03.0ki08u04e04V03.0b",
  ".03l0mN0jy0mp0nM0hw0a.05W0c.0ji0au03e04V02.0c",
  ".03l0mN0jy0mp0nM0hw0a.05W0c.0bi04.01i0du03e04V01.0d",
  ".02l0nN0jy0md0bp0dM0gw0a.06W0b.0bi0iu02e06.0d",
  ".02l0nN0jy0md0mp01M0iw0a.05W0b.0bi0iT04e01T03.0d",
  ".03l0mN0jy0md0nM0jO08.06W0a.0bi0jT08.0d",
  ".03l0mN0jy0md0oM0iO08.05W0b.0ai0jT08.0e",
  ".03l02E03l0hh0a.09y0md0oM0jO08.04W0a.09m02i0jT03G02T04.0d",
  ".03E0dh0js09y0md0pM0iO08.03P01W01P01W08.07j01m0hi05G05n02T05.0a",
  ".03E0dh0js09y0md0pM0hO09P01.01P07j05.05j03m0ii04G05n03.01T01.0c",
  ".04E0ch0js09y0md0pM0fO0bP09j0dm0ii04G05n01.0g",
  ".03E0dh0js09y0md0pM0gO0aP09j0dm0if02i02G01.02i01.0i",
  ".03E0dh0js0fF0md0jM0fO0bP09j0dm0hf04i04.0j",
  ".03E0dh0js0fF0md0kY0dM01O0bP09j0dm0hf03.01i01.0m",
  ".03E0dh0js0fF0md0kY0dO0cP09j0dm0hf03.0o",
  ".04E0ch0js0fF0md0lY0cO0cP09j0dm0if03.0n",
  ".04E0ch0js0fF0mQ0mY0bO0cP09j0cx01m0f.01f05.0n",
  ".05E0bh0js0fF0mQ0mY0cO0cP08j0cx04U04x01U07I01f04.0o",
  ".05E0bh0js0fF0mQ0mY0dO0aP09j0ax06U01x03t01x01U04.01U01I01f03.0p",
  ".05E0bh0js0fF0mQ0nY0dO09P09R01j09x09t04U03.01U01I01.02f01.0p",
  ".05E0bh0js0fF0mQ0nY0eO08P09R02j06x0bt05U04I02.0r",
  ".06E0ch0hs0fF0mQ0nY0eO08P07R08j02x0at05H02U01.01U01I02.0r",
  ".07E0ch0gs0fF0mQ0nY0eO08P06R0ax09t08.03U03.0r",
  ".07E01.01E01.01E09h0fs0fF0mQ0nY0eO07P07R0ax08t0b.02U02.0r",
  ".09E0ch0es0fF0mQ0nY0gO05P01R01P01R0ex08t0c.01U01.0s",
  ".08E01.01E0c.01h0cs0fF0nQ0mY0gO05R0ix06t0d.01U01.0s",
  ".09E0eh0cs0fF0nQ0mY0gO04R0jt01x03t0e.01U01.0t",
  ".09E0gh0as0fF0nQ0mY0hR0lt0j.0v",
  ".0bE0fh09D0fg0jk0qY0hR0jt0n.0t",
  ".0aE0hh07D0gg0jk0qY0gR0aq0fb0et04.0t",
  ".0aE0ih07D0fg0jr0ak0hC0eY01q0ob0i.0u",
  ".0bE0ih03D02h01D0fg0jr0ak0hC0dY02q0mb0l.0t",
  ".0cE0ih03D0hg0jr0ak0hC0eq0lb0n.0t",
  ".0dE0ih02D0hg0jr0ak0hC0eq0jb0p.0t",
  ".0dE0jh01D0hg0jr0ak0hC0dq0jb0o.0v",
  ".0eE0jD0hg0jr0ak0hC0dZ07B07K09o06b0d.0w",
  ".0eE0jD0hg0jr0ak0hC0cZ08B07K08o0bb0a.0v",
  ".0gE0iD0gg0jr0ak0hC0cZ07B08K08o0cb06.0y",
  ".0jE0fD0gg0jr0dk0eC0bZ08B09K08o0cb04.0z",
  ".0lE0dD0gg0jr0gk01r01k09C0bZ08B09K09o0cb02.10",
  ".0nE0aD0hg0jr0rC0aZ09B09K0ao0b.12",
  ".0nE0aD0hg0jr0sC09Z09B09K0bo09.13",
  ".0oE09D0hg0jr0sC09Z09B09K0bo08.14",
  ".0oE0aD0gg0jr0sS09Z09B0aK0bo06.15",
  ".0pE03.04D0ig0jr0sS09Z09B0aK0co04.16",
  ".0xD0hg0jr0sS09Z09B0aK0co02.18",
  ".0kA02.01A01.0dD0dg0jr0sS09Z08B0bK0d.19",
  ".0iA07.0fD0ag03.03g02r14S08Z08B0bK0d.19",
  ".0gA0e.0cD08g03.06r13S07Z09B0bK0c.1a",
  ".0fA0i.0sr11S07Z0aB0aK0c.1a",
  ".0fA0j.0rr12S0cZ04B02J08K0b.1b",
  ".0eA0k.0sr10S0cZ05B03J08K09J01.1b",
  ".0cA0m.0ur0yS0b.01S01Z04.01B02J02.01J0f.1b",
  ".0cA0m.0ur0yS0a.0gJ0d.1a",
  ".0eA0k.0ur0xS0f.0cJ03.03J07.1a",
  ".0eA0k.0vr05.04r0k.01r02.04S02.01S08.0iJ07.1a",
  ".0gA0i.0xr03.06r0j.0bS04.01S02.0iJ07.19",
  ".0dA01.02A0i.16r0i.12J06.19",
  ".0cA0m.17r0f.15J05.19",
  ".0bA0n.17r0c.18J06.18",
  ".0aA01.01A0m.18r0c.16J07.18",
  ".0dA01.01A01.01A0h.0cL02.0vr09.18J07.18",
  ".0hA0h.0aL01.01L02.0wr07.1aJ07.17",
  ".07A02.08A0h.1ar06.1bJ07.17",
  ".09A01.03A0l.0iL02.0rr06.1aJ08.16",
  ".0dA0l.1br06.1bJ07.16",
  ".0dA0l.1cr05.1cJ06.16",
  ".0cA0m.0nL01.01L03.0mr04.1cJ05.16",
  ".0dA0c.01A08.2vJ04.16",
  ".06A01.04A01.01A0b.01A09.2vJ03.17",
  ".0cA01.01A01.01A08.01A02.07A03.0pL02.22J02.17",
  ".0gA07.0dA05.0lL03.3a",
  ".0gA01.01A05.0eA04.0kL05.39",
  ".0kA03.01A01.0dA04.0kL04.39",
  ".0jA02.02A02.0eA03.0kL02.3b",
  ".0iA02.03A01.0fA04.0jL01.3c",
  ".0hA02.0lA04.3v",
  ".0gA02.0nA03.3v",
  ".0eA02.01A01.0nA03.3v",
  ".0dA01.4p",
  ".0bA01.4r",
  ".53",
  ".06A02.4v",
  ".01A01.51",
  ".53",
];

export interface StateGeo {
  index: number;
  code: string;
  name: string;
  /** FusionMaps alias of the state's county map. */
  alias: string;
  box: [number, number, number, number];
  centre: Pt;
  /** In the lower 48 plus DC, the area national totals cover. */
  conus: boolean;
  /** Whether the state opens a county map. */
  drill: boolean;
}

export const STATES: StateGeo[] = STATE_ROWS.map(([code, name, box, centre], index) => ({
  index,
  code,
  name,
  alias: name.toLowerCase().replace(/[^a-z]/g, ""),
  box,
  centre: { x: centre[0], y: centre[1] },
  conus: code !== "AK" && code !== "HI",
  drill: code !== "DC",
}));

export const STATE_BY_CODE: Record<string, StateGeo> = Object.fromEntries(STATES.map((s) => [s.code, s]));

/** States a reader can open, by name, for the keyboard menu. */
export const DRILL_MENU = STATES.filter((s) => s.drill).sort((a, b) => a.name.localeCompare(b.name));

/** A point on the US map to latitude and longitude, stretching the Alaska and Hawaii insets back to their real place. */
export function usToLatLon(code: string, x: number, y: number): LatLon {
  const inset = INSET[code];
  if (inset) {
    const st = STATE_BY_CODE[code];
    const [x0, y0, x1, y1] = st.box;
    const [s, n, w, e] = inset;
    const fx = (x - x0) / (x1 - x0);
    const fy = (y - y0) / (y1 - y0);
    const lon = w + fx * (e - w);
    const lat = unmerc(merc(n) - fy * (merc(n) - merc(s)));
    return [lat, lon];
  }
  return [unmerc((US_PROJ.b - y) / US_PROJ.k), (x - US_PROJ.a) / US_PROJ.k];
}

/* Cells ------------------------------------------------------------------------------------------- */

export interface Cells {
  n: number;
  state: Uint8Array;
  lat: Float32Array;
  lon: Float32Array;
  /** Real area of the cell, relative: Mercator stretches area by 1 / cos² of latitude. */
  weight: Float32Array;
}

const B36 = "0123456789abcdefghijklmnopqrstuvwxyz";
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export function decodeCells(): Cells {
  const state: number[] = [];
  const lat: number[] = [];
  const lon: number[] = [];
  const weight: number[] = [];
  RASTER.forEach((row, j) => {
    let i = 0;
    for (let p = 0; p < row.length; p += 3) {
      const s = LETTERS.indexOf(row[p]);
      const len = B36.indexOf(row[p + 1]) * 36 + B36.indexOf(row[p + 2]);
      if (s > 0) {
        const code = STATES[s - 1].code;
        for (let k = 0; k < len; k++) {
          const [la, lo] = usToLatLon(code, (i + k + 0.5) * GRID.step, (j + 0.5) * GRID.step);
          state.push(s - 1);
          lat.push(la);
          lon.push(lo);
          weight.push(Math.cos(la * RAD) ** 2);
        }
      }
      i += len;
    }
  });
  // States too small for the grid (DC) get one cell at their centre.
  const seen = new Set(state);
  for (const st of STATES) {
    if (seen.has(st.index)) continue;
    const [la, lo] = usToLatLon(st.code, st.centre.x, st.centre.y);
    state.push(st.index);
    lat.push(la);
    lon.push(lo);
    weight.push(Math.cos(la * RAD) ** 2 * 0.3);
  }
  return { n: state.length, state: Uint8Array.from(state), lat: Float32Array.from(lat), lon: Float32Array.from(lon), weight: Float32Array.from(weight) };
}

/* Counties ---------------------------------------------------------------------------------------- */

export interface CountyShape {
  id: string;
  name: string;
  /** Centre of the largest outline in the state map's base units. */
  x: number;
  y: number;
}

export interface StateFrame {
  /** State map base units to US map base units and back. */
  toUs: (x: number, y: number) => Pt;
  fromUs: (x: number, y: number) => Pt;
}

interface EntityConfig {
  id?: string;
  originalId?: string;
  origId?: string;
  label?: string;
  outlines?: unknown[];
  labelPosition?: [number, number];
}

function ringArea(pts: number[]): { a: number; cx: number; cy: number } {
  let a = 0;
  let cx = 0;
  let cy = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const x1 = pts[2 * i];
    const y1 = pts[2 * i + 1];
    const j = (i + 1) % n;
    const x2 = pts[2 * j];
    const y2 = pts[2 * j + 1];
    const f = x1 * y2 - x2 * y1;
    a += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  a /= 2;
  return a === 0 ? { a: 0, cx: pts[0] ?? 0, cy: pts[1] ?? 0 } : { a, cx: cx / (6 * a), cy: cy / (6 * a) };
}

/**
 * Reads counties from a drawn FusionMaps state map: ids, names and outline centres, plus the box of
 * the whole state, from the entity configs FusionMaps keeps (not a documented API, so every step is guarded).
 */
export function readCounties(configs: EntityConfig[], scale: number): { shapes: CountyShape[]; box: [number, number, number, number] } | null {
  const shapes: CountyShape[] = [];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const seen = new Set<string>();
  for (const c of configs) {
    const id = String(c.originalId ?? c.origId ?? c.id ?? "");
    if (!id || seen.has(id) || !Array.isArray(c.outlines)) continue;
    seen.add(id);
    let best = { a: 0, cx: NaN, cy: NaN };
    for (const ring of c.outlines) {
      if (!Array.isArray(ring)) continue;
      const pts: number[] = [];
      for (const v of ring) if (typeof v === "number") pts.push(v / scale);
      for (let i = 0; i + 1 < pts.length; i += 2) {
        x0 = Math.min(x0, pts[i]);
        x1 = Math.max(x1, pts[i]);
        y0 = Math.min(y0, pts[i + 1]);
        y1 = Math.max(y1, pts[i + 1]);
      }
      if (pts.length < 6) continue;
      const r = ringArea(pts);
      if (Math.abs(r.a) > Math.abs(best.a)) best = r;
    }
    const lp = c.labelPosition;
    const x = Number.isFinite(best.cx) ? best.cx : lp ? lp[0] : NaN;
    const y = Number.isFinite(best.cy) ? best.cy : lp ? lp[1] : NaN;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    shapes.push({ id, name: String(c.label ?? id), x, y });
  }
  if (!shapes.length || !Number.isFinite(x0) || x1 <= x0 || y1 <= y0) return null;
  return { shapes, box: [x0, y0, x1, y1] };
}

/** Lines a state map up with the state's place on the US map. Both are Mercator, so a box-to-box fit is close. */
export function stateFrame(st: StateGeo, box: [number, number, number, number]): StateFrame {
  const [sx0, sy0, sx1, sy1] = box;
  const [ux0, uy0, ux1, uy1] = st.box;
  const kx = (ux1 - ux0) / (sx1 - sx0);
  const ky = (uy1 - uy0) / (sy1 - sy0);
  return {
    toUs: (x, y) => ({ x: ux0 + (x - sx0) * kx, y: uy0 + (y - sy0) * ky }),
    fromUs: (x, y) => ({ x: sx0 + (x - ux0) / kx, y: sy0 + (y - uy0) / ky }),
  };
}

/** Without readable outlines, counties are spread around the state's centre so the map still plays. */
export function fallbackCounties(list: { id: string; label?: string }[]): { shapes: CountyShape[]; box: [number, number, number, number] } {
  const shapes = list.map((e, i) => {
    const t = i * 2.399963;
    const d = Math.sqrt((i + 0.5) / list.length) * 0.45;
    return { id: e.id, name: e.label ?? e.id, x: 0.5 + d * Math.cos(t), y: 0.5 + d * Math.sin(t) };
  });
  return { shapes, box: [0, 0, 1, 1] };
}

/* Reservoirs -------------------------------------------------------------------------------------- */

export interface Reservoir {
  id: string;
  name: string;
  /** States it sits in; the first is where its dam is. */
  states: string[];
  lat: number;
  lon: number;
  /** Capacity, million acre-feet (real-world magnitudes). */
  capacity: number;
  /** Where its water comes from: the drought there drains it. */
  basin: LatLon;
  /** Simulated: level with no drought, seasonal swing, peak day of the year, drain per drought category, response speed. */
  full: number;
  swing: number;
  peak: number;
  drain: number;
  speed: number;
  labelPos: "left" | "right" | "top" | "bottom";
}

const r = (id: string, name: string, states: string[], lat: number, lon: number, capacity: number, basin: LatLon, full: number, swing: number, peak: number, drain: number, speed: number, labelPos: Reservoir["labelPos"]): Reservoir => ({
  id, name, states, lat, lon, capacity, basin, full, swing, peak, drain, speed, labelPos,
});

export const RESERVOIRS: Reservoir[] = [
  r("mead", "Lake Mead", ["NV", "AZ"], 36.15, -114.4, 26.1, [39.4, -106.8], 44, 3, 190, 4, 0.05, "left"),
  r("powell", "Lake Powell", ["UT", "AZ"], 37.1, -111.25, 24.3, [39.8, -107.6], 58, 6, 175, 4, 0.05, "right"),
  r("flaminggorge", "Flaming Gorge", ["UT", "WY"], 41.05, -109.55, 3.79, [42.6, -109.9], 84, 4, 180, 4, 0.05, "right"),
  r("sakakawea", "Lake Sakakawea", ["ND"], 47.6, -102.1, 23.8, [47.4, -109.5], 80, 5, 180, 4.5, 0.06, "right"),
  r("oahe", "Lake Oahe", ["SD", "ND"], 44.85, -100.55, 23.1, [45.8, -103.8], 78, 4, 195, 4.5, 0.06, "right"),
  r("fortpeck", "Fort Peck Lake", ["MT"], 47.7, -106.6, 18.7, [47.3, -110.6], 82, 5, 180, 4.5, 0.06, "left"),
  r("roosevelt", "Lake Roosevelt", ["WA"], 47.95, -118.95, 9.6, [48.4, -116.6], 82, 12, 185, 4, 0.08, "right"),
  r("shasta", "Shasta Lake", ["CA"], 40.75, -122.4, 4.55, [41.1, -122.1], 66, 14, 125, 7, 0.12, "right"),
  r("oroville", "Lake Oroville", ["CA"], 39.55, -121.45, 3.54, [40.0, -120.9], 64, 16, 120, 7.5, 0.12, "left"),
  r("elephantbutte", "Elephant Butte", ["NM"], 33.2, -107.2, 2.0, [36.6, -106.4], 40, 6, 135, 5, 0.06, "right"),
  r("texoma", "Lake Texoma", ["TX", "OK"], 33.85, -96.65, 2.5, [33.3, -97.6], 80, 4, 140, 18, 0.35, "right"),
  r("travis", "Lake Travis", ["TX"], 30.42, -97.95, 1.1, [30.8, -98.5], 75, 3, 140, 14.7, 0.35, "left"),
  r("toledobend", "Toledo Bend", ["TX", "LA"], 31.4, -93.75, 4.5, [32.2, -94.3], 88, 5, 105, 8, 0.15, "right"),
  r("amistad", "Amistad", ["TX"], 29.55, -101.05, 3.2, [30.8, -102.8], 58, 4, 160, 6, 0.08, "left"),
  r("falcon", "Falcon Lake", ["TX"], 26.75, -99.2, 2.6, [27.9, -99.8], 62, 4, 160, 7, 0.1, "right"),
  r("lanier", "Lake Lanier", ["GA"], 34.25, -83.95, 1.9, [34.6, -83.9], 86, 5, 150, 6, 0.2, "left"),
  r("kentucky", "Kentucky Lake", ["KY", "TN"], 36.65, -88.1, 6.1, [36.0, -86.6], 80, 8, 165, 4, 0.1, "right"),
  r("okeechobee", "Lake Okeechobee", ["FL"], 26.95, -80.85, 3.0, [27.8, -81.2], 70, 8, 290, 6, 0.12, "right"),
  r("quabbin", "Quabbin Reservoir", ["MA"], 42.38, -72.3, 1.26, [42.5, -72.3], 93, 3, 105, 5, 0.06, "right"),
];

