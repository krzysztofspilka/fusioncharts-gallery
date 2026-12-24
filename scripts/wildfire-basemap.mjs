/**
 * Writes the base map under the wildfire example's incident view:
 * - src/components/map-demos/WildfireSmoke.basemap.ts, the lines, water and labels;
 * - public/maps/wildfire-relief.webp, a soft hillshade of the same frame.
 *
 * Run it again only to refresh the sources: `node scripts/wildfire-basemap.mjs`, with `--cache=<dir>` to keep what it
 * downloads between runs. The page itself fetches nothing.
 *
 * Every source is public domain, from the US government:
 * - US Census Bureau TIGER/Line, read through TIGERweb: county lines, roads, lakes and streams.
 * - USGS 3D Elevation Program (3DEP): the elevation behind the relief.
 * - USGS Geographic Names Information System (GNIS): where towns and peaks are.
 *
 * Lines are clipped to the frame, simplified with Douglas–Peucker and stored as encoded polylines (Google's format, at
 * 1e-4 degrees, about 10 m). The relief is drawn in Web Mercator, so it lines up with the map's own Mercator projection.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync, gzipSync } from "node:zlib";
import sharp from "sharp";

const OUT = fileURLToPath(new URL("../src/components/map-demos/WildfireSmoke.basemap.ts", import.meta.url));
const RELIEF_PATH = "/maps/wildfire-relief.webp";
const RELIEF_OUT = fileURLToPath(new URL(`../public${RELIEF_PATH}`, import.meta.url));
const cacheArg = process.argv.find((a) => a.startsWith("--cache="));
const CACHE = cacheArg ? cacheArg.slice("--cache=".length) : null;
const TODAY = new Date().toISOString().slice(0, 10);

/** The frame: a little wider than the incident view at any width, so lines never stop short on screen. */
const BOX = { s: 38.88, w: -123.16, n: 39.88, e: -121.88 };
const MID = (BOX.s + BOX.n) / 2;
const KX = 111.32 * Math.cos((MID * Math.PI) / 180);
const KY = 110.57;

const TIGER = "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb";
const DEM = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";
const GNIS = "https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer";

/* Downloads ------------------------------------------------------------------------------------------------------ */

async function get(url, binary = false) {
  const key = CACHE ? `${CACHE}/${createHash("sha1").update(url).digest("hex")}` : null;
  if (key && existsSync(key)) return binary ? readFileSync(key) : JSON.parse(readFileSync(key, "utf8"));
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "basemap-generator" } });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!binary) {
        const json = JSON.parse(buf.toString("utf8"));
        if (json.error) throw new Error(JSON.stringify(json.error));
        if (key) {
          mkdirSync(CACHE, { recursive: true });
          writeFileSync(key, buf);
        }
        return json;
      }
      if (key) {
        mkdirSync(CACHE, { recursive: true });
        writeFileSync(key, buf);
      }
      return buf;
    } catch (err) {
      if (attempt >= 4) throw new Error(`${url}\n${err}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

/** GeoJSON features of a TIGERweb layer inside the frame, page by page. */
async function tiger(service, layer, where, fields) {
  const out = [];
  for (let offset = 0; ; offset += 2000) {
    const q = new URLSearchParams({
      where,
      outFields: fields,
      geometry: `${BOX.w},${BOX.s},${BOX.e},${BOX.n}`,
      geometryType: "esriGeometryEnvelope",
      inSR: "4326",
      outSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      returnGeometry: "true",
      geometryPrecision: "6",
      resultOffset: String(offset),
      resultRecordCount: "2000",
      f: "geojson",
    });
    const page = await get(`${TIGER}/${service}/MapServer/${layer}/query?${q}`);
    out.push(...page.features);
    if (page.features.length < 2000) return out;
  }
}

async function gnis(layer, names) {
  const q = new URLSearchParams({
    where: `state_alpha='CA' AND gaz_name IN (${names.map((n) => `'${n}'`).join(",")})`,
    outFields: "gaz_name,county_name",
    geometry: `${BOX.w},${BOX.s},${BOX.e},${BOX.n}`,
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    outSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    returnGeometry: "true",
    f: "json",
  });
  const res = await get(`${GNIS}/${layer}/query?${q}`);
  const at = {};
  for (const f of res.features) {
    const p = f.geometry.points ? f.geometry.points[0] : [f.geometry.x, f.geometry.y];
    at[f.attributes.gaz_name] = [round(p[1], 4), round(p[0], 4)];
  }
  return at;
}

/* Geometry: points are [lon, lat] as in GeoJSON -------------------------------------------------------------------- */

const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
const km = (a, b) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);

function lengthKm(line) {
  let d = 0;
  for (let i = 1; i < line.length; i++) d += km(line[i - 1], line[i]);
  return d;
}

/** Lines of a GeoJSON geometry. */
function linesOf(g) {
  if (!g) return [];
  if (g.type === "LineString") return [g.coordinates];
  if (g.type === "MultiLineString") return g.coordinates;
  if (g.type === "Polygon") return g.coordinates;
  if (g.type === "MultiPolygon") return g.coordinates.flat();
  return [];
}

/** Clips a polyline to the frame, segment by segment (Liang–Barsky). */
function clipLine(line) {
  const out = [];
  let cur = null;
  for (let i = 1; i < line.length; i++) {
    const seg = clipSegment(line[i - 1], line[i]);
    if (!seg) {
      cur = null;
      continue;
    }
    if (!cur || cur[cur.length - 1][0] !== seg[0][0] || cur[cur.length - 1][1] !== seg[0][1]) {
      cur = [seg[0]];
      out.push(cur);
    }
    cur.push(seg[1]);
  }
  return out.filter((l) => l.length > 1);
}

function clipSegment(a, b) {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const edges = [
    [-dx, a[0] - BOX.w],
    [dx, BOX.e - a[0]],
    [-dy, a[1] - BOX.s],
    [dy, BOX.n - a[1]],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    if (t0 > t1) return null;
  }
  const at = (t) => (t === 0 ? a : t === 1 ? b : [a[0] + dx * t, a[1] + dy * t]);
  return [at(t0), at(t1)];
}

/** Clips a closed ring to the frame (Sutherland–Hodgman). */
function clipRing(ring) {
  let pts = ring.slice(0, -1);
  const sides = [
    (p) => p[0] >= BOX.w,
    (p) => p[0] <= BOX.e,
    (p) => p[1] >= BOX.s,
    (p) => p[1] <= BOX.n,
  ];
  const cut = [
    (a, b) => [BOX.w, a[1] + ((b[1] - a[1]) * (BOX.w - a[0])) / (b[0] - a[0])],
    (a, b) => [BOX.e, a[1] + ((b[1] - a[1]) * (BOX.e - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (BOX.s - a[1])) / (b[1] - a[1]), BOX.s],
    (a, b) => [a[0] + ((b[0] - a[0]) * (BOX.n - a[1])) / (b[1] - a[1]), BOX.n],
  ];
  for (let k = 0; k < 4 && pts.length; k++) {
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const ina = sides[k](a);
      const inb = sides[k](b);
      if (inb) {
        if (!ina) next.push(cut[k](a, b));
        next.push(b);
      } else if (ina) next.push(cut[k](a, b));
    }
    pts = next;
  }
  return pts.length > 2 ? [...pts, pts[0]] : null;
}

/** Douglas–Peucker, with the tolerance in kilometres. */
function simplify(line, tol) {
  if (line.length < 3) return line;
  const keep = new Uint8Array(line.length);
  keep[0] = keep[line.length - 1] = 1;
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    const ax = line[i][0] * KX;
    const ay = line[i][1] * KY;
    const bx = line[j][0] * KX;
    const by = line[j][1] * KY;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let best = -1;
    let at = -1;
    for (let k = i + 1; k < j; k++) {
      const px = line[k][0] * KX;
      const py = line[k][1] * KY;
      let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > best) {
        best = d;
        at = k;
      }
    }
    if (best > tol) {
      keep[at] = 1;
      stack.push([i, at], [at, j]);
    }
  }
  return line.filter((_, k) => keep[k]);
}

/** A closed ring, simplified from its two farthest-apart halves so it keeps its shape. */
function simplifyRing(ring, tol) {
  const pts = ring.slice(0, -1);
  if (pts.length < 6) return ring;
  let far = 0;
  let best = 0;
  for (let k = 1; k < pts.length; k++) {
    const d = km(pts[0], pts[k]);
    if (d > best) {
      best = d;
      far = k;
    }
  }
  const a = simplify(pts.slice(0, far + 1), tol);
  const b = simplify([...pts.slice(far), pts[0]], tol);
  const out = [...a, ...b.slice(1)];
  return out.length > 3 ? out : null;
}

const key = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;

/** Joins lines that meet end to end into longer chains, so each chain simplifies as one. */
function chain(lines) {
  const pool = lines.map((l) => l.slice());
  const ends = new Map();
  const add = (i) => {
    for (const p of [pool[i][0], pool[i][pool[i].length - 1]]) {
      const k = key(p);
      if (!ends.has(k)) ends.set(k, new Set());
      ends.get(k).add(i);
    }
  };
  const drop = (i) => {
    for (const p of [pool[i][0], pool[i][pool[i].length - 1]]) ends.get(key(p))?.delete(i);
  };
  pool.forEach((_, i) => add(i));
  const used = new Uint8Array(pool.length);
  const out = [];
  for (let i = 0; i < pool.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    drop(i);
    let line = pool[i];
    for (const side of ["end", "start"]) {
      for (;;) {
        const tip = side === "end" ? line[line.length - 1] : line[0];
        const set = ends.get(key(tip));
        // Only join where exactly one other line meets: at a junction the lines stay apart.
        if (!set || set.size !== 1) break;
        const j = [...set][0];
        used[j] = 1;
        drop(j);
        let next = pool[j];
        if (side === "end") {
          if (key(next[0]) !== key(tip)) next = next.slice().reverse();
          line = [...line, ...next.slice(1)];
        } else {
          if (key(next[next.length - 1]) !== key(tip)) next = next.slice().reverse();
          line = [...next, ...line.slice(1)];
        }
      }
    }
    out.push(line);
  }
  return out;
}

/** Google's encoded polyline, at 1e-4 degrees, latitude first. */
function encode(line) {
  let out = "";
  let plat = 0;
  let plon = 0;
  const num = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = "";
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lon, lat] of line) {
    const la = Math.round(lat * 1e4);
    const lo = Math.round(lon * 1e4);
    if (out && la === plat && lo === plon) continue;
    out += num(la - plat) + num(lo - plon);
    plat = la;
    plon = lo;
  }
  return out;
}

/* County lines: the edges two counties share --------------------------------------------------------------------- */

function countyLines(features) {
  const count = new Map();
  for (const f of features) {
    for (const ring of linesOf(f.geometry)) {
      for (let i = 1; i < ring.length; i++) {
        const a = key(ring[i - 1]);
        const b = key(ring[i]);
        if (a === b) continue;
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        const hit = count.get(k);
        count.set(k, hit ? { n: hit.n + 1, seg: hit.seg } : { n: 1, seg: [ring[i - 1], ring[i]] });
      }
    }
  }
  const shared = [...count.values()].filter((v) => v.n >= 2).map((v) => v.seg);
  return chain(shared);
}

/* Relief ---------------------------------------------------------------------------------------------------------- */

const R = 6378137;
const mercX = (lon) => (R * lon * Math.PI) / 180;
const mercY = (lat) => R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

async function relief(width) {
  const x0 = mercX(BOX.w);
  const x1 = mercX(BOX.e);
  const y0 = mercY(BOX.s);
  const y1 = mercY(BOX.n);
  const height = Math.round((width * (y1 - y0)) / (x1 - x0));
  const q = new URLSearchParams({
    bbox: `${x0},${y0},${x1},${y1}`,
    bboxSR: "3857",
    imageSR: "3857",
    size: `${width},${height}`,
    format: "bsq",
    pixelType: "F32",
    interpolation: "RSP_BilinearInterpolation",
    f: "image",
  });
  const buf = await get(`${DEM}?${q}`, true);
  const n = width * height;
  if (buf.length < n * 4) throw new Error(`Elevation: ${buf.length} bytes for ${n} cells`);
  const z = new Float32Array(n);
  for (let i = 0; i < n; i++) z[i] = buf.readFloatLE(i * 4);
  // Ground size of a cell: Mercator metres shrink by the cosine of latitude.
  const cellMerc = (x1 - x0) / width;
  const latOf = (row) => (Math.atan(Math.exp((y1 - (row + 0.5) * cellMerc) / R)) * 360) / Math.PI - 90;
  // Light from the north-west, with a little from the west and north for softer, rounder ridges.
  const suns = [
    { az: 315, w: 0.6 },
    { az: 270, w: 0.2 },
    { az: 360, w: 0.2 },
  ];
  const alt = (45 * Math.PI) / 180;
  const exaggerate = 1.6;
  const flat = Math.sin(alt);
  const at = (r, c) => z[Math.max(0, Math.min(height - 1, r)) * width + Math.max(0, Math.min(width - 1, c))];
  const gray = new Uint8Array(n);
  let lo = Infinity;
  let hi = -Infinity;
  for (let r = 0; r < height; r++) {
    const cell = cellMerc * Math.cos((latOf(r) * Math.PI) / 180);
    for (let c = 0; c < width; c++) {
      const v = at(r, c);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
      // Horn's method.
      const a = at(r - 1, c - 1);
      const b = at(r - 1, c);
      const cc = at(r - 1, c + 1);
      const d = at(r, c - 1);
      const f = at(r, c + 1);
      const g = at(r + 1, c - 1);
      const h = at(r + 1, c);
      const i = at(r + 1, c + 1);
      const dzdx = (exaggerate * (cc + 2 * f + i - (a + 2 * d + g))) / (8 * cell);
      const dzdy = (exaggerate * (g + 2 * h + i - (a + 2 * b + cc))) / (8 * cell);
      const slope = Math.atan(Math.hypot(dzdx, dzdy));
      const aspect = Math.atan2(dzdy, -dzdx);
      let shade = 0;
      for (const s of suns) {
        const azimuth = ((360 - s.az + 90) % 360) * (Math.PI / 180);
        shade += s.w * (Math.sin(alt) * Math.cos(slope) + Math.cos(alt) * Math.sin(slope) * Math.cos(azimuth - aspect));
      }
      // Mid grey is flat ground: the page blends it so that grey leaves the land tint as it is.
      const g8 = 128 + Math.max(-1, Math.min(1, (shade - flat) * 1.7)) * 127;
      // Coarse steps compress far better and the eye cannot tell at this softness.
      gray[r * width + c] = Math.max(0, Math.min(255, Math.round(g8 / 6) * 6 + 2));
    }
  }
  return { png: png(gray, width, height), width, height, lo, hi };
}

/** A greyscale PNG, with the best of the five row filters picked per row. */
function png(gray, width, height) {
  const rows = Buffer.alloc((width + 1) * height);
  const prev = new Uint8Array(width);
  for (let r = 0; r < height; r++) {
    const row = gray.subarray(r * width, (r + 1) * width);
    const up = r ? gray.subarray((r - 1) * width, r * width) : prev;
    const cands = [0, 1, 2, 3, 4].map((type) => {
      const out = new Uint8Array(width);
      let sum = 0;
      for (let c = 0; c < width; c++) {
        const a = c ? row[c - 1] : 0;
        const b = up[c];
        const cc = c ? up[c - 1] : 0;
        let p = 0;
        if (type === 1) p = a;
        else if (type === 2) p = b;
        else if (type === 3) p = (a + b) >> 1;
        else if (type === 4) {
          const pa = Math.abs(b - cc);
          const pb = Math.abs(a - cc);
          const pc = Math.abs(a + b - 2 * cc);
          p = pa <= pb && pa <= pc ? a : pb <= pc ? b : cc;
        }
        out[c] = (row[c] - p) & 0xff;
        sum += out[c] < 128 ? out[c] : 256 - out[c];
      }
      return { type, out, sum };
    });
    const best = cands.reduce((x, y) => (y.sum < x.sum ? y : x));
    rows[r * (width + 1)] = best.type;
    rows.set(best.out, r * (width + 1) + 1);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

/* What goes on the map ------------------------------------------------------------------------------------------- */

/** State routes by their number, as TIGER names them. */
const ROUTE = /^(?:State (?:Rte|Hwy)|Hwy|E Hwy|US Hwy) (\d+)\b/;

/** County roads that link the towns, by their TIGER names, spellings as TIGER has them. */
const COUNTY_ROADS = [
  "Maxwell Sites Rd",
  "Sites Lodoga Rd",
  "Lodoga Stonyford Rd",
  "Leesville Lodoga Rd",
  "Ladoga Leeville Rd",
  "Leesville Rd",
  "Bear Valley Rd",
  "Huffmaster Rd",
  "Ekl Creek Stonyford Rd",
  "Stonyford Rd",
  "Co Rd 306",
  "Rd 306",
  "Fouts Springs Rd",
  "Fouts Spring Rd",
  "Wilbur Springs Rd",
  "Bartlett Springs Rd",
  "Walker Ridge Rd",
  "Indian Valley Rsvr Rd",
  "Elk Mountain Rd",
  "Co Rd 200",
  "Letts Valley Rd",
  "Forest Rte M10",
];

/** Lakes and reservoirs, by their TIGER names. The Sacramento River is wide enough to be an area too. */
const LAKES = ["East Park Reservoir", "Stony Gorge Reservoir", "Indian Valley Reservoir", "Clear Lk", "Black Butte Lk", "Letts Lk"];
const STREAMS = ["Stony Crk", "Little Stony Crk", "North Fork Stony Crk", "Grindstone Crk", "Bear Crk", "Cache Crk", "North Fork Cache Crk", "Sacramento Riv", "Funks Crk", "Stone Corral Crk", "Tehama-Colusa Cnl", "Glenn-Colusa Cnl"];
/** Streams this long inside the frame or longer: the rest are stubs of creeks that flow elsewhere. */
const STREAM_MIN_KM = 8;
/** Streams kept whole, even where reservoirs cut them into short reaches. */
const MAIN_STREAMS = new Set(["Stony Crk", "Little Stony Crk", "Sacramento Riv"]);

const TOWNS = ["Stonyford", "Lodoga", "Elk Creek", "Sites", "Leesville", "Maxwell", "Willows", "Williams", "Upper Lake", "Nice", "Lucerne", "Princeton", "Arbuckle"];
const PEAKS = ["Snow Mountain", "Saint John Mountain", "Goat Mountain", "Hull Mountain"];

/**
 * Labels, placed by hand clear of the fire, its zones and the incident's own symbols, then checked against the data:
 * a county name must sit inside its county, a shield on its road, a lake name beside its lake. `narrow` keeps a label
 * on a phone, where the map is a third as wide.
 */
const LABELS = [
  { kind: "county", text: "Glenn", county: "Glenn County", at: [39.405, -122.405] },
  { kind: "county", text: "Colusa", county: "Colusa County", at: [39.362, -122.405] },
  { kind: "county", text: "Lake", county: "Lake County", at: [39.235, -122.93] },
  { kind: "water", text: "East Park Reservoir", lake: "East Park Reservoir", side: "e", lat: 39.327 },
  { kind: "water", text: "Stony Gorge Reservoir", lake: "Stony Gorge Reservoir", side: "w" },
  { kind: "water", text: "Sacramento River", at: [39.33, -121.985], rotate: -90 },
  { kind: "peak", text: "Hull Mountain", peak: "Hull Mountain" },
  { kind: "peak", text: "Goat Mountain", peak: "Goat Mountain" },
  { kind: "town", text: "Willows", town: "Willows", dx: 16 },
  { kind: "town", text: "Williams", town: "Williams", dx: 16 },
  { kind: "town", text: "Princeton", town: "Princeton", dx: -6 },
  { kind: "interstate", text: "5", road: "I5", at: [39.41, -122.2], narrow: true },
  { kind: "highway", text: "162", road: "CA162", at: [39.522, -122.3] },
  { kind: "highway", text: "45", road: "CA45", at: [39.47, -122.01] },
];

/** Where the incident's helicopters fill their buckets: each must sit on its reservoir. */
const DIP_SITES = [
  ["East Park Reservoir", 39.359, -122.507],
  ["Stony Gorge Reservoir", 39.583, -122.528],
  ["Indian Valley Reservoir", 39.092, -122.536],
];

function inRing(p, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

const outerRings = (g) => (g.type === "Polygon" ? [g.coordinates[0]] : g.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : []);

/** The point of a set of lines nearest to a place, [lon, lat], with its distance in km. */
function nearest(lines, at) {
  let best = null;
  for (const l of lines) {
    for (const p of l) {
      const d = km(p, at);
      if (!best || d < best.d) best = { p, d };
    }
  }
  return best;
}

async function main() {
  console.log("Counties");
  const counties = await tiger("State_County", 1, "1=1", "NAME,GEOID");
  console.log(`  ${counties.map((f) => f.properties.NAME).sort().join(", ")}`);

  console.log("Roads");
  const primary = await tiger("Transportation", 2, "1=1", "NAME,RTTYP,MTFCC");
  const secondary = await tiger("Transportation", 6, "1=1", "NAME,RTTYP,MTFCC");
  const local = await tiger("Transportation", 8, `MTFCC='S1400' AND NAME IN (${COUNTY_ROADS.map((n) => `'${n}'`).join(",")})`, "NAME,MTFCC");

  console.log("Water");
  const area = await tiger("Hydro", 1, `NAME IN (${[...LAKES, "Sacramento Riv"].map((n) => `'${n}'`).join(",")})`, "NAME,MTFCC");
  const linear = await tiger("Hydro", 0, `NAME IN (${STREAMS.map((n) => `'${n}'`).join(",")})`, "NAME,MTFCC");

  console.log("Names");
  const towns = await gnis(3, TOWNS);
  const peaks = await gnis(5, PEAKS);
  for (const n of [...TOWNS, ...PEAKS]) if (!towns[n] && !peaks[n]) throw new Error(`GNIS has no ${n} in the frame`);
  console.log(`  ${Object.entries(towns).map(([n, p]) => `${n} ${p.join(",")}`).join("; ")}`);

  console.log("Relief");
  const rel = await relief(520);

  /* Lines, each simplified as a chain. */
  const lines = [];
  const take = (kind, list, tol, minKm = 0, name = "") => {
    for (const l of chain(list.flatMap((x) => clipLine(x)))) {
      const len = lengthKm(l);
      if (len < minKm) continue;
      const s = simplify(l, tol);
      if (s.length > 1) lines.push({ kind, line: s, name, len });
    }
  };

  // Highways: I-5, then state routes by number.
  const highways = new Map();
  for (const f of [...primary, ...secondary]) {
    const name = f.properties.NAME ?? "";
    const id = /^I- ?5\b/.test(name) ? "I5" : name.match(ROUTE)?.[1];
    if (!id) continue;
    const k = id === "I5" ? "I5" : `CA${id}`;
    if (!highways.has(k)) highways.set(k, []);
    highways.get(k).push(...linesOf(f.geometry));
  }
  for (const [k, list] of highways) take(k === "I5" ? "interstate" : "highway", list, 0.05, 0.5, k);
  console.log(`  highways: ${[...new Set(lines.map((l) => l.name))].join(", ")}`);
  take("road", local.flatMap((f) => linesOf(f.geometry)), 0.07, 1.5);

  // Streams: per name, so a stub of one creek is not kept for the length of another.
  const byName = new Map();
  for (const f of linear) {
    const n = f.properties.NAME;
    if (!byName.has(n)) byName.set(n, []);
    byName.get(n).push(...linesOf(f.geometry));
  }
  for (const [n, list] of byName) take(/Cnl$/.test(n) ? "canal" : "stream", list, 0.08, MAIN_STREAMS.has(n) ? 1 : STREAM_MIN_KM, n);
  console.log(`  streams: ${lines.filter((l) => l.kind === "stream" || l.kind === "canal").map((l) => `${l.name} ${Math.round(l.len)} km`).join(", ")}`);

  take("county", countyLines(counties), 0.06);

  /* Lakes and the wide river. */
  const water = [];
  for (const f of area) {
    for (const ring of outerRings(f.geometry)) {
      const clipped = clipRing(ring);
      if (!clipped) continue;
      const s = simplifyRing(clipped, f.properties.NAME === "Clear Lk" ? 0.12 : 0.04);
      if (!s) continue;
      let a = 0;
      for (let i = 1; i < s.length; i++) a += s[i - 1][0] * KX * s[i][1] * KY - s[i][0] * KX * s[i - 1][1] * KY;
      if (Math.abs(a / 2) < 0.08) continue;
      water.push({ name: f.properties.NAME, ring: s });
    }
  }

  /* Checks: dip sites on their water, labels where they belong. */
  for (const [name, lat, lon] of DIP_SITES) {
    const rings = water.filter((w) => w.name === name).map((w) => w.ring);
    const on = rings.some((r) => inRing([lon, lat], r));
    const near = nearest(rings, [lon, lat]);
    // The point of the water farthest from its shore, near the given place: where a dip site belongs.
    let best = null;
    for (let la = lat - 0.03; la <= lat + 0.03; la += 0.0005) {
      for (let lo = lon - 0.03; lo <= lon + 0.03; lo += 0.0005) {
        if (!rings.some((r) => inRing([lo, la], r))) continue;
        const shore = nearest(rings, [lo, la]).d;
        const score = shore - 0.3 * km([lo, la], [lon, lat]);
        if (!best || score > best.score) best = { la, lo, shore, score };
      }
    }
    console.log(`  dip site ${name}: ${on ? "on the water" : `OFF the water, shore ${near.d.toFixed(2)} km away`}; open water at ${best.la.toFixed(3)},${best.lo.toFixed(3)}, ${best.shore.toFixed(2)} km from shore`);
  }
  const labels = LABELS.map((l) => {
    const out = { kind: l.kind, text: l.text };
    if (l.county) {
      const f = counties.find((c) => c.properties.NAME === l.county);
      if (!f || !outerRings(f.geometry).some((r) => inRing([l.at[1], l.at[0]], r))) throw new Error(`${l.text} is not inside ${l.county}`);
      out.at = l.at;
    } else if (l.road) {
      const hit = nearest(
        lines.filter((x) => x.name === l.road).map((x) => x.line),
        [l.at[1], l.at[0]],
      );
      if (!hit || hit.d > 3) throw new Error(`No ${l.road} near ${l.at}: nearest ${hit ? `${hit.p[1]},${hit.p[0]}` : "none"}`);
      out.at = [round(hit.p[1], 4), round(hit.p[0], 4)];
    } else if (l.lake) {
      const rings = water.filter((w) => w.name === l.lake).map((w) => w.ring);
      if (!rings.length) throw new Error(`No ${l.lake}`);
      const all = rings.flat();
      const lats = all.map((p) => p[1]);
      const midLat = l.lat ?? (Math.min(...lats) + Math.max(...lats)) / 2;
      // The lake's edge at the label's latitude.
      const pts = all.filter((p) => Math.abs(p[1] - midLat) < 0.006);
      if (!pts.length) throw new Error(`${l.lake} does not reach ${midLat}`);
      const lons = pts.map((p) => p[0]);
      // Beside the lake at its middle, or at its middle for a lake big enough to hold its name.
      const lon = l.side === "e" ? Math.max(...lons) : l.side === "w" ? Math.min(...lons) : (Math.min(...lons) + Math.max(...lons)) / 2;
      out.at = [round(midLat, 4), round(lon, 4)];
      out.side = l.side;
    } else if (l.peak) out.at = peaks[l.peak];
    else if (l.town) out.at = towns[l.town];
    else out.at = l.at;
    if (l.rotate) out.rotate = l.rotate;
    if (l.dx) out.dx = l.dx;
    if (l.narrow) out.narrow = true;
    return out;
  });

  /* Report and write. */
  const points = lines.reduce((s, l) => s + l.line.length, 0) + water.reduce((s, w) => s + w.ring.length, 0);
  const byKind = {};
  for (const l of lines) byKind[l.kind] = (byKind[l.kind] ?? 0) + l.line.length;
  console.log(`  ${points} points: ${JSON.stringify(byKind)}, water ${water.reduce((s, w) => s + w.ring.length, 0)}`);
  console.log(`  elevation ${Math.round(rel.lo)} to ${Math.round(rel.hi)} m`);

  mkdirSync(dirname(RELIEF_OUT), { recursive: true });
  // WebP at quality 80 is under half the PNG's size, and a soft hillshade shows no difference.
  const webp = await sharp(rel.png).webp({ quality: 80, effort: 6 }).toBuffer();
  writeFileSync(RELIEF_OUT, webp);
  console.log(`  relief ${rel.width}×${rel.height}, ${(webp.length / 1024).toFixed(1)} KB`);

  const order = ["county", "canal", "stream", "road", "highway", "interstate"];
  lines.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const ts = module({ lines: lines.map((l) => [l.kind, encode(l.line)]), water: water.map((w) => encode(w.ring)), labels, rel });
  writeFileSync(OUT, ts);
  console.log(`Wrote ${OUT}: ${(ts.length / 1024).toFixed(1)} KB, ${(gzipSync(ts).length / 1024).toFixed(1)} KB gzipped`);
}

function module({ lines, water, labels, rel }) {
  const q = (s) => JSON.stringify(s);
  return `/**
 * Base map for the incident view of the wildfire example: real geography under a fictional fire.
 * Generated by scripts/wildfire-basemap.mjs on ${TODAY}. Do not edit by hand: run the script again.
 *
 * Sources, all public domain:
 * - US Census Bureau, TIGER/Line, January 1, 2026 vintage, read through TIGERweb on ${TODAY}. County lines, roads,
 *   lakes and streams. ${TIGER}
 * - USGS 3D Elevation Program (3DEP), read on ${TODAY}. Elevation for the relief image, public${RELIEF_PATH}.
 *   ${DEM}
 * - USGS Geographic Names Information System (GNIS), read on ${TODAY}. Towns and peaks. ${GNIS}
 *
 * Lines are clipped to the frame and simplified with Douglas–Peucker, then stored as encoded polylines (Google's
 * format at 1e-4 degrees, latitude first). The relief is a Web Mercator image of the frame: mid grey is flat ground.
 */

export type BaseKind = "interstate" | "highway" | "road" | "stream" | "canal" | "county";
type LabelKind = "county" | "water" | "peak" | "town" | "interstate" | "highway";

export interface BaseLabel {
  kind: LabelKind;
  text: string;
  /** Latitude, longitude. */
  at: readonly [number, number];
  /** For a lake: the label sits east or west of it, or in its middle. */
  side?: "e" | "w" | "c";
  rotate?: number;
  /** Pixels from the place to the name: to the left when negative. Further out for a town with an incident symbol on it. */
  dx?: number;
  /** Kept on a phone. */
  narrow?: boolean;
}

/** The frame the lines are clipped to and the relief covers: south, west, north, east. */
export const BASE_BOX = [${BOX.s}, ${BOX.w}, ${BOX.n}, ${BOX.e}] as const;

/** The relief, a Web Mercator image of \`BASE_BOX\`. */
export const RELIEF = { file: ${q(RELIEF_PATH)}, width: ${rel.width}, height: ${rel.height} } as const;

/** Lines, drawn in this order: county lines, canals, streams, roads, highways, then the interstate. */
export const BASE_LINES: [BaseKind, string][] = [
${lines.map(([k, s]) => `  [${q(k)}, ${q(s)}],`).join("\n")}
];

/** Lakes, reservoirs and the Sacramento River, as closed rings. */
export const BASE_WATER: string[] = [
${water.map((s) => `  ${q(s)},`).join("\n")}
];

export const BASE_LABELS: BaseLabel[] = [
${labels.map((l) => `  { ${Object.entries(l).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(", ")}]` : q(v)}`).join(", ")} },`).join("\n")}
];

/** Decodes an encoded polyline into latitude and longitude pairs. */
export function decodeLine(s: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  const next = () => {
    let shift = 0;
    let v = 0;
    let b: number;
    do {
      b = s.charCodeAt(i++) - 63;
      v |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    return v & 1 ? ~(v >> 1) : v >> 1;
  };
  while (i < s.length) {
    lat += next();
    lon += next();
    out.push([lat / 1e4, lon / 1e4]);
  }
  return out;
}
`;
}

await main();
