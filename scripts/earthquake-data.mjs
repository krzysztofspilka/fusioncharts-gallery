/**
 * Writes the real data behind the Earthquake Simulator dashboard:
 * - src/components/dashboards/EarthquakeWatch.data.ts: fault traces, the coastline and where people live;
 * - src/components/dashboards/EarthquakeWatch.replay.ts: one real day of California earthquakes for the Live view.
 *
 * Run it again only to refresh the sources: `node scripts/earthquake-data.mjs`, with `--cache=<dir>` to keep what it
 * downloads between runs. The page itself fetches nothing.
 *
 * Sources:
 * - Faults: the California Geological Survey's Fault Activity Map of California (Jennings and Bryant, 2010), read
 *   through its public feature service. It is the California part of the USGS Quaternary Fault and Fold Database
 *   (public domain, doi:10.5066/P9BCVRCK), and every trace keeps its USGS fault number (QFLT_ID).
 * - Coastline: Natural Earth 1:10m land, public domain, from the world-atlas package.
 * - People: US Census Bureau, 2020 Census centers of population by census tract (public domain). The total is
 *   checked against the 2020 Census count for California, 39,538,223, as the Department of Finance tabulates it.
 * - Earthquakes: USGS ComCat, the Comprehensive Catalog (public domain), for 14 April 2025, Pacific time. The headline
 *   quake is checked against the Southern California Earthquake Data Center (SCEDC) catalog.
 *
 * Everything is stored in the California map's own base units (see `project` in EarthquakeWatch.geo.ts), simplified
 * with Douglas–Peucker and written as encoded polylines (Google's format) at 0.1 unit, about 150 m.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const require = createRequire(import.meta.url);
const { feature } = require("topojson-client");

const DATA_OUT = fileURLToPath(new URL("../src/components/dashboards/EarthquakeWatch.data.ts", import.meta.url));
const REPLAY_OUT = fileURLToPath(new URL("../src/components/dashboards/EarthquakeWatch.replay.ts", import.meta.url));
const LAND_FILE = fileURLToPath(new URL("../node_modules/world-atlas/land-10m.json", import.meta.url));
const cacheArg = process.argv.find((a) => a.startsWith("--cache="));
const CACHE = cacheArg ? cacheArg.slice("--cache=".length) : null;
const TODAY = new Date().toISOString().slice(0, 10);

/* The projection of the FusionMaps California map, as in EarthquakeWatch.geo.ts. */
const AX = 7052.702;
const KX = 56.6198;
const BY = 2618.237;
const KY = 56.3772;
const RAD = Math.PI / 180;
const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
const project = (lat, lon) => [AX + KX * lon, BY - KY * merc(lat)];

/** The frame in base units: wider than the map at any width, so lines never stop short on screen. */
const FRAME = { x0: -300, y0: -120, x1: 905, y1: 820 };

const CGS = "https://gis.conservation.ca.gov/server/rest/services/CGS/FAM_QFaults/FeatureServer/0/query";
const CENSUS = "https://www2.census.gov/geo/docs/reference/cenpop2020/tract/CenPop2020_Mean_TR06.txt";
const COMCAT = "https://earthquake.usgs.gov/fdsnws/event/1/query";
const SCEDC = "https://service.scedc.caltech.edu/fdsnws/event/1/query";

/* Downloads ------------------------------------------------------------------------------------------------------ */

async function get(url, label) {
  const key = CACHE ? `${CACHE}/${label}` : null;
  if (key && existsSync(key)) return readFileSync(key, "utf8");
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "fusioncharts-demo-data-script" } });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const text = await res.text();
      if (key) {
        mkdirSync(CACHE, { recursive: true });
        writeFileSync(key, text);
      }
      return text;
    } catch (err) {
      if (attempt >= 3) throw new Error(`${label}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

/* Geometry helpers ----------------------------------------------------------------------------------------------- */

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let best = -1;
    let far = tolerance;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / len;
      if (d > far) {
        far = d;
        best = i;
      }
    }
    if (best > 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Douglas–Peucker for a closed ring: split at the point farthest from the start, simplify both halves. */
function simplifyRing(ring, tolerance) {
  let far = 0;
  ring.forEach((p, i) => {
    if (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i;
  });
  const a = simplify(ring.slice(0, far + 1), tolerance);
  const b = simplify([...ring.slice(far), ring[0]], tolerance);
  return [...a, ...b.slice(1, -1)];
}

/** Clips a closed ring to the frame (Sutherland–Hodgman). The frame is convex, so this is exact. */
function clipRing(ring) {
  const edges = [
    (p) => p[0] >= FRAME.x0,
    (p) => p[0] <= FRAME.x1,
    (p) => p[1] >= FRAME.y0,
    (p) => p[1] <= FRAME.y1,
  ];
  const cut = [
    (a, b) => [FRAME.x0, a[1] + ((b[1] - a[1]) * (FRAME.x0 - a[0])) / (b[0] - a[0])],
    (a, b) => [FRAME.x1, a[1] + ((b[1] - a[1]) * (FRAME.x1 - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (FRAME.y0 - a[1])) / (b[1] - a[1]), FRAME.y0],
    (a, b) => [a[0] + ((b[0] - a[0]) * (FRAME.y1 - a[1])) / (b[1] - a[1]), FRAME.y1],
  ];
  let out = ring;
  for (let e = 0; e < 4 && out.length; e++) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const inCur = edges[e](cur);
      const inPrev = edges[e](prev);
      if (inCur) {
        if (!inPrev) out.push(cut[e](prev, cur));
        out.push(cur);
      } else if (inPrev) out.push(cut[e](prev, cur));
    }
  }
  return out;
}

const inFrame = ([x, y]) => x >= FRAME.x0 && x <= FRAME.x1 && y >= FRAME.y0 && y <= FRAME.y1;

/** Google's encoded polyline, on base units times ten. */
function encode(points) {
  let px = 0;
  let py = 0;
  let out = "";
  const put = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    while (n >= 0x20) {
      out += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    out += String.fromCharCode(n + 63);
  };
  for (const [x, y] of points) {
    const ix = Math.round(x * 10);
    const iy = Math.round(y * 10);
    put(ix - px);
    put(iy - py);
    px = ix;
    py = iy;
  }
  return out;
}

const lengthOf = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** Joins lines whose ends meet, so a fault drawn in many short pieces becomes a few long lines. */
function join(lines, gap) {
  const left = lines.map((l) => [...l]);
  const out = [];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= gap;
  while (left.length) {
    let line = left.pop();
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const o = left[i];
        const head = line[0];
        const tail = line[line.length - 1];
        let next = null;
        if (near(tail, o[0])) next = [...line, ...o.slice(1)];
        else if (near(tail, o[o.length - 1])) next = [...line, ...[...o].reverse().slice(1)];
        else if (near(head, o[o.length - 1])) next = [...o, ...line.slice(1)];
        else if (near(head, o[0])) next = [...[...o].reverse(), ...line.slice(1)];
        if (next) {
          line = next;
          left.splice(i, 1);
          grew = true;
          break;
        }
      }
    }
    out.push(line);
  }
  return out;
}

/* Faults --------------------------------------------------------------------------------------------------------- */

/**
 * The faults drawn on the map, by USGS fault number. `ages` lists the fault ages drawn: historic ruptures (HIS),
 * the Holocene (HOL) and, for faults mapped mostly offshore or at depth, the late Quaternary (LTQT).
 */
const FAULTS = [
  { id: 1, name: "San Andreas fault", label: "San Andreas", ages: ["HIS", "HOL"] },
  { id: 55, name: "Hayward fault", label: "Hayward", ages: ["HIS", "HOL"] },
  { id: 32, name: "Rodgers Creek fault", label: "Rodgers Creek", ages: ["HIS", "HOL"] },
  { id: 54, name: "Calaveras fault", label: "Calaveras", ages: ["HIS", "HOL"] },
  { id: 37, name: "Green Valley fault", label: "Green Valley", ages: ["HIS", "HOL"] },
  { id: 53, name: "Greenville fault", label: "Greenville", ages: ["HIS", "HOL"] },
  { id: 36, name: "West Napa fault", label: "West Napa", ages: ["HIS", "HOL", "LTQT"] },
  { id: 30, name: "Maacama fault", label: "Maacama", ages: ["HIS", "HOL"] },
  { id: 60, name: "San Gregorio fault", label: "San Gregorio", ages: ["HIS", "HOL", "LTQT"] },
  { id: 81, name: "Hosgri fault", label: "Hosgri", ages: ["HIS", "HOL", "LTQT", "QT"] },
  { id: 18, name: "Mendocino fault", label: "Mendocino", ages: ["HIS", "HOL", "LTQT"] },
  { id: 69, name: "Garlock fault", label: "Garlock", ages: ["HIS", "HOL"] },
  { id: 74, name: "White Wolf fault", label: "White Wolf", ages: ["HIS", "HOL", "LTQT"] },
  { id: 51, name: "Owens Valley fault", label: "Owens Valley", ages: ["HIS", "HOL"] },
  { id: 72, name: "Little Lake fault", label: "Little Lake", ages: ["HIS", "HOL", "LTQT"] },
  { id: 73, name: "Airport Lake fault", label: "Airport Lake", ages: ["HIS", "HOL", "LTQT"] },
  { id: 105, name: "Sierra Madre fault", label: "Sierra Madre", ages: ["HIS", "HOL"] },
  { id: 274, name: "Northridge Hills fault", label: "Northridge Hills", ages: ["HIS", "HOL", "LTQT"] },
  { id: 127, name: "Newport–Inglewood fault", label: "Newport–Inglewood", ages: ["HIS", "HOL", "LTQT"] },
  { id: 128, name: "Palos Verdes fault", label: "Palos Verdes", ages: ["HIS", "HOL", "LTQT"] },
  { id: 126, name: "Elsinore fault", label: "Elsinore", ages: ["HIS", "HOL"] },
  { id: 125, name: "San Jacinto fault", label: "San Jacinto", ages: ["HIS", "HOL"] },
  { id: 132, name: "Imperial fault", label: "Imperial", ages: ["HIS", "HOL"] },
  { id: 115, name: "Johnson Valley fault", label: "Johnson Valley", ages: ["HIS", "HOL"] },
  { id: 114, name: "Camp Rock–Emerson fault", label: "Camp Rock", ages: ["HIS", "HOL"] },
  { id: 121, name: "Calico fault", label: "Calico", ages: ["HIS", "HOL"] },
  { id: 122, name: "Pisgah fault", label: "Pisgah", ages: ["HIS", "HOL"] },
];

/** Shortest piece kept, in base units (about 3 km): smaller splays add clutter, not meaning. */
const MIN_PIECE = 2;
const FAULT_TOLERANCE = 0.45;

async function faults() {
  const out = [];
  for (const f of FAULTS) {
    const params = new URLSearchParams({
      where: `QFLT_ID = '${f.id}' AND FLT_AGE IN (${f.ages.map((a) => `'${a}'`).join(",")})`,
      outFields: "FLT_AGE",
      outSR: "4326",
      geometryPrecision: "5",
      returnGeometry: "true",
      f: "geojson",
    });
    const geo = JSON.parse(await get(`${CGS}?${params}`, `fault-${f.id}.geojson`));
    const pieces = [];
    for (const feat of geo.features ?? []) {
      const g = feat.geometry;
      if (!g) continue;
      const parts = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
      for (const part of parts) {
        const pts = part.map(([lon, lat]) => project(lat, lon)).filter(inFrame);
        if (pts.length >= 2) pieces.push(pts);
      }
    }
    const lines = join(pieces, 0.6)
      .map((l) => simplify(l, FAULT_TOLERANCE))
      .filter((l) => lengthOf(l) >= MIN_PIECE);
    if (!lines.length) throw new Error(`No trace for ${f.name}`);
    const total = lines.reduce((a, l) => a + lengthOf(l), 0);
    out.push({ ...f, lines, total });
    console.log(`${f.name}: ${geo.features?.length ?? 0} features, ${lines.length} lines, ${Math.round(total)} units`);
  }
  return out;
}

/* Coastline ------------------------------------------------------------------------------------------------------ */

function land() {
  const topo = JSON.parse(readFileSync(LAND_FILE, "utf8"));
  const geo = feature(topo, topo.objects.land);
  const rings = [];
  const feats = geo.type === "FeatureCollection" ? geo.features : [geo];
  const polys = feats.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
  for (const poly of polys) {
    for (const ring of poly) {
      // Skip rings far outside the frame before projecting them.
      if (!ring.some(([lon, lat]) => lon > -131 && lon < -107 && lat > 29 && lat < 45)) continue;
      const clipped = clipRing(ring.map(([lon, lat]) => project(lat, lon)));
      if (clipped.length < 3) continue;
      const simple = simplifyRing(clipped, 0.35);
      if (simple.length < 3) continue;
      const area = Math.abs(simple.reduce((a, p, i) => a + p[0] * simple[(i + 1) % simple.length][1] - simple[(i + 1) % simple.length][0] * p[1], 0)) / 2;
      if (area < 1.5) continue;
      rings.push(simple);
    }
  }
  console.log(`land: ${rings.length} rings, ${rings.reduce((a, r) => a + r.length, 0)} points`);
  return rings;
}

/* People --------------------------------------------------------------------------------------------------------- */

const CA_2020 = 39538223;
/** Grid cell, in degrees: 0.1° is about 10 km, finer than any shaking band. */
const CELL = 0.1;

async function people() {
  const text = await get(CENSUS, "cenpop2020-tracts-06.txt");
  const cells = new Map();
  let total = 0;
  for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1)) {
    const [, , , popText, latText, lonText] = line.split(",");
    const pop = Number(popText);
    if (!pop) continue;
    const lat = Number(latText);
    const lon = Number(lonText);
    total += pop;
    const key = `${Math.floor(lat / CELL)},${Math.floor(lon / CELL)}`;
    const c = cells.get(key) ?? { pop: 0, lat: 0, lon: 0 };
    c.pop += pop;
    c.lat += lat * pop;
    c.lon += lon * pop;
    cells.set(key, c);
  }
  if (total !== CA_2020) throw new Error(`Tract total ${total} does not match the 2020 Census count ${CA_2020}`);
  const flat = [];
  for (const c of cells.values()) {
    const [x, y] = project(c.lat / c.pop, c.lon / c.pop);
    flat.push(Math.round(x), Math.round(y), c.pop);
  }
  console.log(`people: ${total} in ${cells.size} cells`);
  return flat;
}

/* The replay day ------------------------------------------------------------------------------------------------- */

const DAY = { date: "2025-04-14", startUtc: "2025-04-14T07:00:00Z", endUtc: "2025-04-15T07:00:00Z", zone: "PDT", offsetHours: -7 };
const HEADLINE = { id: "ci40925991", scedc: "40925991" };
const MIN_MAG = 0.5;

/** Distance from a point to a polyline, in base units. */
function toLine(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
  }
  return best;
}

/** Kilometres per base unit at a given map height. */
const kmPerUnit = (y) => {
  const lat = (2 * Math.atan(Math.exp(((BY - y) / KY) * RAD)) - Math.PI / 2) / RAD;
  return (111.32 * Math.cos(lat * RAD)) / KX;
};

async function replay(faultList) {
  const params = new URLSearchParams({
    format: "geojson",
    starttime: DAY.startUtc.slice(0, 19),
    endtime: DAY.endUtc.slice(0, 19),
    minmagnitude: String(MIN_MAG),
    minlatitude: "32.3",
    maxlatitude: "42.2",
    minlongitude: "-125.6",
    maxlongitude: "-113.9",
    eventtype: "earthquake",
    orderby: "time-asc",
  });
  const geo = JSON.parse(await get(`${COMCAT}?${params}`, `comcat-${DAY.date}.geojson`));
  const start = Date.parse(DAY.startUtc);
  const events = [];
  for (const f of geo.features) {
    const [lon, lat, depth] = f.geometry.coordinates;
    const p = project(lat, lon);
    if (!inFrame(p)) continue;
    let fault = -1;
    let near = 10 / kmPerUnit(p[1]);
    faultList.forEach((fl, i) => {
      for (const line of fl.lines) {
        const d = toLine(p, line);
        if (d < near) {
          near = d;
          fault = i;
        }
      }
    });
    events.push({
      t: Math.round((f.properties.time - start) / 100) / 10,
      x: p[0],
      y: p[1],
      depth: Math.max(0, depth),
      mag: f.properties.mag,
      felt: f.properties.felt ?? 0,
      fault,
      place: String(f.properties.place ?? "").replace(/, CA$/, ""),
      id: f.id,
    });
  }
  const head = events.find((e) => e.id === HEADLINE.id);
  if (!head) throw new Error("Headline quake missing from ComCat");
  const scedc = await get(`${SCEDC}?eventid=${HEADLINE.scedc}&format=text`, `scedc-${HEADLINE.scedc}.txt`);
  const row = scedc.split("\n").find((l) => l.startsWith(HEADLINE.scedc));
  const cols = row?.split("|").map((s) => s.trim()) ?? [];
  const sMag = Number(cols[10]);
  const sDepth = Number(cols[4]);
  if (!row || Math.abs(sMag - head.mag) > 0.05 || Math.abs(sDepth - head.depth) > 1) {
    throw new Error(`SCEDC does not match ComCat for the headline quake: ${row}`);
  }
  console.log(`replay: ${events.length} events, headline M${head.mag} at ${head.t} s, SCEDC M${sMag} ${sDepth} km`);
  return { events, head };
}

/* Output --------------------------------------------------------------------------------------------------------- */

const header = (lines) => `/**\n${lines.map((l) => ` * ${l}`.trimEnd()).join("\n")}\n */\n`;

function writeData(faultList, rings, pop) {
  const body = [
    header([
      `Generated by scripts/earthquake-data.mjs on ${TODAY}. Do not edit by hand.`,
      "",
      "Real geography for the Earthquake Simulator, in the California map's base units (see EarthquakeWatch.geo.ts).",
      "Lines are encoded polylines (Google's format) at 0.1 unit.",
      "- Faults: California Geological Survey, Fault Activity Map of California (2010), the California part of the",
      "  USGS Quaternary Fault and Fold Database (public domain, doi:10.5066/P9BCVRCK). `id` is the USGS fault number.",
      "- Land: Natural Earth 1:10m land, public domain.",
      "- People: US Census Bureau, 2020 Census centers of population by tract, summed into 0.1° cells (public domain).",
    ]),
    "export interface FaultData {",
    "  /** USGS Quaternary fault number. */",
    "  id: number;",
    "  name: string;",
    "  label: string;",
    "  lines: string[];",
    "}",
    "",
    `export const FAULT_DATA: FaultData[] = ${JSON.stringify(
      faultList.map((f) => ({ id: f.id, name: f.name, label: f.label, lines: f.lines.map(encode) })),
      null,
      0,
    )};`,
    "",
    "/** Land outlines, clipped to a frame a little wider than the map. */",
    `export const LAND_RINGS: string[] = ${JSON.stringify(rings.map(encode))};`,
    "",
    "/** Where Californians live: x, y and people for each 0.1° cell, from the 2020 Census. */",
    `export const PEOPLE: number[] = [${pop.join(",")}];`,
    "",
    `export const PEOPLE_TOTAL = ${CA_2020};`,
    "",
  ].join("\n");
  writeFileSync(DATA_OUT, body);
  return body;
}

function writeReplay({ events, head }) {
  const flat = events.flatMap((e) => [Math.round(e.t * 10), Math.round(e.x * 10), Math.round(e.y * 10), Math.round(e.depth * 10), Math.round(e.mag * 100), e.felt, e.fault]);
  const places = [...new Set(events.map((e) => e.place))];
  const placeIndex = events.map((e) => places.indexOf(e.place));
  const body = [
    header([
      `Generated by scripts/earthquake-data.mjs on ${TODAY}. Do not edit by hand.`,
      "",
      `Every earthquake of M${MIN_MAG} or more in the California map's frame on ${DAY.date}, Pacific time, from USGS ComCat`,
      "(public domain). The headline M" + head.mag.toFixed(1) + " near Julian is checked against the SCEDC catalog.",
      "Each event is seven numbers: seconds after midnight ×10, x ×10, y ×10, depth km ×10, magnitude ×100,",
      "felt reports, and the index of the nearest mapped fault within 10 km, or -1.",
    ]),
    `export const REPLAY_DAY = ${JSON.stringify({ date: DAY.date, zone: DAY.zone, offsetHours: DAY.offsetHours, headlineId: head.id })};`,
    "",
    `export const REPLAY_EVENTS: number[] = [${flat.join(",")}];`,
    "",
    `export const REPLAY_PLACES: string[] = ${JSON.stringify(places)};`,
    "",
    `export const REPLAY_PLACE_OF: number[] = [${placeIndex.join(",")}];`,
    "",
  ].join("\n");
  writeFileSync(REPLAY_OUT, body);
  return body;
}

const kb = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB, ${(gzipSync(s).length / 1024).toFixed(1)} KB gzip`;

const faultList = await faults();
const rings = land();
const pop = await people();
const day = await replay(faultList);
console.log(`data module: ${kb(writeData(faultList, rings, pop))}`);
console.log(`replay module: ${kb(writeReplay(day))}`);
