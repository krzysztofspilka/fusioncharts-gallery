/**
 * Writes src/components/map-demos/art/geo.ts: the outlines, places and lines that the Maps overview tiles draw.
 * Run it again after changing a frame below: `pnpm gen:map-tiles`.
 *
 * Countries come from world-atlas (Natural Earth). US states come from the FusionCharts usa map, the map the
 * examples draw, turned back into latitude and longitude. d3-geo projects each frame onto the 192 by 112 tile,
 * and every line is simplified and rounded to a tenth of a unit, so the tiles stay small and load no TopoJSON.
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  geoArea,
  geoAzimuthalEqualArea,
  geoCentroid,
  geoCircle,
  geoConicEqualArea,
  geoEquirectangular,
  geoMercator,
  geoPath,
} from "d3-geo";
import { feature, merge, mesh } from "topojson-client";

const require = createRequire(import.meta.url);
const OUT = fileURLToPath(new URL("../src/components/map-demos/art/geo.ts", import.meta.url));

const world110 = require("world-atlas/countries-110m.json");
const world50 = require("world-atlas/countries-50m.json");
const world10 = require("world-atlas/countries-10m.json");

/* ---------- Drawing projected geometry as short SVG paths ---------- */

/** Projects a GeoJSON object and returns its rings as arrays of [x, y]. Closed rings carry `closed`. */
function rings(projection, object) {
  const out = [];
  let ring = null;
  const context = {
    moveTo(x, y) {
      ring = [[x, y]];
      out.push(ring);
    },
    lineTo(x, y) {
      ring.push([x, y]);
    },
    closePath() {
      ring.closed = true;
    },
    arc() {},
  };
  geoPath(projection, context)(object);
  return out;
}

/** Douglas–Peucker: drops points closer than `tol` units to the line through their neighbours. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const dx = pts[b][0] - ax;
    const dy = pts[b][1] - ay;
    const len = Math.hypot(dx, dy);
    let max = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len ? Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len : Math.hypot(pts[i][0] - ax, pts[i][1] - ay);
      if (d > max) {
        max = d;
        at = i;
      }
    }
    if (max > tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A closed ring is split at its farthest point from the start, so both halves have a real baseline. */
function simplifyRing(pts, tol) {
  let far = 0;
  let max = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > max) {
      max = d;
      far = i;
    }
  }
  const a = simplify(pts.slice(0, far + 1), tol);
  const b = simplify([...pts.slice(far), pts[0]], tol);
  return [...a, ...b.slice(1, -1)];
}

const ringArea = (r) => r.reduce((s, [x1, y1], i) => s + x1 * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y1, 0) / 2;

/** Tenths of a unit, written as short as SVG allows: "-.4" rather than "-0.4". */
const num = (tenths) => (tenths / 10).toString().replace(/^(-?)0\./, "$1.");

/** Rings to one path: an absolute move, then relative lines in tenths of a unit. Tiny islands go first. */
function encode(rs, { tol = 0.3, minArea = 0 } = {}) {
  let d = "";
  for (const raw of rs) {
    const closed = !!raw.closed;
    let r = raw;
    if (closed && r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r = r.slice(0, -1);
    if (closed && Math.abs(ringArea(r)) < minArea) continue;
    r = closed ? simplifyRing(r, tol) : simplify(r, tol);
    const pts = r.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    if (pts.length < (closed ? 3 : 2)) continue;
    const parts = [];
    for (let i = 1; i < pts.length; i++) parts.push(num(pts[i][0] - pts[i - 1][0]), num(pts[i][1] - pts[i - 1][1]));
    d += `M${num(pts[0][0])} ${num(pts[0][1])}l${parts.map((p, i) => (i === 0 || p.startsWith("-") ? p : ` ${p}`)).join("")}${closed ? "z" : ""}`;
  }
  return d;
}

const path = (projection, object, options) => encode(rings(projection, object), options);
const round = (n) => Math.round(n * 10) / 10;
const point = (projection, lonLat) => projection(lonLat).map(round);
const line = (coordinates) => ({ type: "LineString", coordinates });

/** Catmull-Rom through projected points, sampled finely, so a chain of waypoints reads as one smooth lane. */
function smoothLine(projection, waypoints, tol = 0.15) {
  const p = waypoints.map((w) => projection(w));
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let t = 0; t < 1; t += 0.05) {
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(
        [0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)),
      );
    }
  }
  out.push(p.at(-1));
  return encode([out], { tol });
}

/** Clips projected output to a box `pad` units larger than the frame, so cut edges stay out of sight. */
const clipTo = (projection, [w, h], pad = 6) => projection.clipExtent([[-pad, -pad], [w + pad, h + pad]]);

/* ---------- Sources ---------- */

const countries = (topology) => feature(topology, topology.objects.countries).features;
const named = (topology, name) => {
  const f = countries(topology).find((c) => c.properties.name === name);
  if (!f) throw new Error(`No country named ${name}`);
  return f;
};

/** Keeps only the parts of a country whose centre passes `test`, such as the US without Alaska. */
function parts(f, test) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  return { type: "Feature", properties: f.properties, geometry: { type: "MultiPolygon", coordinates: polys.filter((p) => test(geoCentroid({ type: "Polygon", coordinates: p }))) } };
}

/** The lower 48 states and DC from the FusionCharts usa map. Its outlines are a Mercator projection, fitted to known
 * state extents to about one base unit (see DroughtMonitor.geo.ts), so they turn back into latitude and longitude. */
function usStates() {
  let dep;
  require("fusioncharts/maps/fusioncharts.usa.js")({ addDep: (d) => (dep = d) });
  const entities = dep.extension[0].entities;
  const RAD = Math.PI / 180;
  const fit = { a: 1559.65, b: 715.485, k: 12.4529 };
  const toLonLat = (x, y) => [(x / 10 - fit.a) / fit.k, (2 * Math.atan(Math.exp(((fit.b - y / 10) / fit.k) * RAD)) - Math.PI / 2) / RAD];
  const states = {};
  for (const [id, entity] of Object.entries(entities)) {
    if (id === "AK" || id === "HI") continue;
    const polygons = entity.outlines.map((outline) => {
      const ring = [];
      let cmd = "";
      let buf = [];
      let last = [0, 0];
      for (const t of outline) {
        if (typeof t === "string") {
          cmd = t;
          buf = [];
          continue;
        }
        buf.push(t);
        if ((cmd === "M" || cmd === "L") && buf.length === 2) {
          last = [buf[0], buf[1]];
          ring.push(toLonLat(...last));
          buf = [];
        } else if (cmd === "Q" && buf.length === 4) {
          const [cx, cy, x, y] = buf;
          for (const s of [0.5, 1]) {
            const u = 1 - s;
            ring.push(toLonLat(u * u * last[0] + 2 * u * s * cx + s * s * x, u * u * last[1] + 2 * u * s * cy + s * s * y));
          }
          last = [x, y];
          buf = [];
        }
      }
      ring.push(ring[0]);
      // d3-geo reads a ring that covers more than half the globe as inside-out.
      if (geoArea({ type: "Polygon", coordinates: [ring] }) > 2 * Math.PI) ring.reverse();
      return [ring];
    });
    states[id] = { type: "Feature", id, geometry: { type: "MultiPolygon", coordinates: polygons } };
  }
  return states;
}

/** The longest run of a ring's points that passes `test`, as a line, such as one state's stretch of coast. */
function stretch(projection, f, test) {
  let best = [];
  for (const poly of f.geometry.coordinates) {
    const ring = poly[0].slice(0, -1);
    const n = ring.length;
    const start = ring.findIndex((p) => !test(p));
    if (start < 0) continue;
    let run = [];
    for (let k = 1; k <= n; k++) {
      const p = ring[(start + k) % n];
      if (test(p)) run.push(p);
      else {
        if (run.length > best.length) best = run;
        run = [];
      }
    }
    if (run.length > best.length) best = run;
  }
  return encode([best.map((p) => projection(p))], { tol: 0.6 });
}

/** Which cells of a grid fall inside the shapes, as [row, first column, last column] runs. */
function mask(projection, features, cell, [w, h]) {
  const polys = features.flatMap((f) => rings(projection, f).filter((r) => r.closed));
  const inside = (x, y) => {
    let c = false;
    for (const r of polys)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++)
        if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  };
  const runs = [];
  for (let row = 0; row * cell < h; row++) {
    let from = -1;
    for (let col = 0; col * cell <= w; col++) {
      const hit = col * cell < w && inside((col + 0.5) * cell, (row + 0.5) * cell);
      if (hit && from < 0) from = col;
      if (!hit && from >= 0) {
        runs.push([row, from, col - 1]);
        from = -1;
      }
    }
  }
  return runs;
}

/** The convex hull of points, for a forecast cone drawn as the hull of its circles. */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const ring = [...half(p), ...half([...p].reverse())];
  ring.closed = true;
  return ring;
}

const places = (projection, list) => Object.fromEntries(Object.entries(list).map(([k, ll]) => [k, point(projection, ll)]));

/* ---------- World: equirectangular with a standard parallel of 30°, which keeps meridians straight ---------- */

const CONTINENT = {
  na: "Canada,United States of America,Mexico,Greenland,Guatemala,Belize,Honduras,El Salvador,Nicaragua,Costa Rica,Panama,Cuba,Haiti,Dominican Rep.,Jamaica,Bahamas,Puerto Rico,Trinidad and Tobago",
  sa: "Colombia,Venezuela,Guyana,Suriname,Ecuador,Peru,Brazil,Bolivia,Paraguay,Chile,Argentina,Uruguay,Falkland Is.",
  eu: "Iceland,Norway,Sweden,Finland,Denmark,United Kingdom,Ireland,Netherlands,Belgium,Luxembourg,France,Germany,Switzerland,Austria,Italy,Spain,Portugal,Poland,Czechia,Slovakia,Hungary,Slovenia,Croatia,Bosnia and Herz.,Serbia,Montenegro,Kosovo,Albania,Macedonia,Greece,Bulgaria,Romania,Moldova,Ukraine,Belarus,Lithuania,Latvia,Estonia,Cyprus,N. Cyprus",
  af: "Morocco,W. Sahara,Algeria,Tunisia,Libya,Egypt,Mauritania,Mali,Niger,Chad,Sudan,S. Sudan,Eritrea,Djibouti,Ethiopia,Somalia,Somaliland,Senegal,Gambia,Guinea-Bissau,Guinea,Sierra Leone,Liberia,Côte d'Ivoire,Burkina Faso,Ghana,Togo,Benin,Nigeria,Cameroon,Central African Rep.,Eq. Guinea,Gabon,Congo,Dem. Rep. Congo,Uganda,Kenya,Rwanda,Burundi,Tanzania,Angola,Zambia,Malawi,Mozambique,Zimbabwe,Botswana,Namibia,South Africa,Lesotho,eSwatini,Madagascar",
  oc: "Australia,New Zealand,Papua New Guinea,Fiji,Vanuatu,New Caledonia,Solomon Is.,Fr. S. Antarctic Lands",
};
const continentOf = (name, [lon]) => {
  if (name === "France" && lon < -20) return "sa";
  for (const [k, list] of Object.entries(CONTINENT)) if (list.split(",").includes(name)) return k;
  return "as";
};

function worldFrame() {
  const topo = world110;
  const geoms = topo.objects.countries.geometries.filter((g) => g.properties.name !== "Antarctica");
  // Every part of every country, sorted into a continent by its own centre, so French Guiana is South American.
  const split = { na: [], sa: [], eu: [], af: [], as: [], oc: [] };
  for (const g of geoms) {
    const polys = g.type === "Polygon" ? [g.arcs] : g.arcs;
    for (const arcs of polys) {
      const part = { type: "Polygon", arcs, properties: g.properties };
      split[continentOf(g.properties.name, geoCentroid(feature(topo, part)))].push(part);
    }
  }
  const W = 184;
  const LAT_TOP = 84;
  const LAT_BOTTOM = -57;
  const k = W / 360;
  const tall = 1 / Math.cos(Math.PI / 6);
  const H = (LAT_TOP - LAT_BOTTOM) * k * tall;
  // An equirectangular projection, scaled so a degree of latitude is 1/cos(30°) as tall as a degree of longitude.
  const base = geoEquirectangular().scale((k * 180) / Math.PI).translate([4 + W / 2, 0]);
  const projection = (ll) => {
    const [x, y] = base(ll);
    return [x, 3 + (y + LAT_TOP * k) * tall];
  };
  const stream = (s) =>
    base.stream({
      point: (x, y) => s.point(x, 3 + (y + LAT_TOP * k) * tall),
      lineStart: () => s.lineStart(),
      lineEnd: () => s.lineEnd(),
      polygonStart: () => s.polygonStart(),
      polygonEnd: () => s.polygonEnd(),
      sphere: () => s.sphere?.(),
    });
  const proj = { stream };

  const country = (name, test = () => true) => path(proj, parts(named(topo, name), test), { tol: 0.25, minArea: 0.4 });
  // The night below is drawn for this sun: 08:00 UTC near the December solstice, over the Arabian Sea.
  const SUN = [60, -23.4];
  const LL = {
    london: [-0.13, 51.51],
    newYork: [-74.0, 40.71],
    tokyo: [139.77, 35.68],
    sydney: [151.21, -33.87],
    dubai: [55.27, 25.2],
    singapore: [103.82, 1.35],
    johannesburg: [28.05, -26.2],
    saoPaulo: [-46.63, -23.55],
    losAngeles: [-118.24, 34.05],
    hongKong: [114.16, 22.28],
    mumbai: [72.88, 19.07],
    frankfurt: [8.68, 50.11],
    paris: [2.35, 48.86],
    madrid: [-3.7, 40.42],
    shanghai: [121.47, 31.23],
    toronto: [-79.38, 43.65],
    chicago: [-87.63, 41.88],
    houston: [-95.36, 29.76],
    cairo: [31.24, 30.04],
    lagos: [3.38, 6.52],
    mexicoCity: [-99.13, 19.43],
    delhi: [77.21, 28.61],
    beijing: [116.4, 39.9],
    dhaka: [90.41, 23.81],
    karachi: [67.0, 24.86],
    buenosAires: [-58.38, -34.6],
    istanbul: [28.98, 41.01],
    manila: [120.98, 14.6],
    kinshasa: [15.27, -4.44],
    moscow: [37.62, 55.76],
    jakarta: [106.85, -6.21],
    bogota: [-74.07, 4.71],
    lima: [-77.04, -12.05],
    malacca: [100.6, 3.4],
    babElMandeb: [43.4, 12.6],
    suez: [32.55, 30.0],
    hormuz: [56.4, 26.5],
    gibraltar: [-5.6, 35.95],
    panama: [-79.7, 9.1],
    capeOfGoodHope: [18.47, -34.6],
    bosporus: [29.05, 41.1],
    /** Where the drill-down tile's leader leaves North America. */
    naCentre: [-100, 45],
    sun: SUN,
  };
  const at = places(projection, LL);
  const greatCircle = (a, b) => path(proj, line([LL[a], LL[b]]), { tol: 0.15 });

  // Asia to Europe by Suez, the same voyage round the Cape, and the Gulf and Panama lanes that feed them.
  const ASIA = [[121.9, 30.6], [117.5, 22.5], [110, 11], [104.3, 1.25], [98.5, 5.6], [88, 5.8], [80.5, 5.6]];
  const NORTH_SEA = [[-9.8, 43.5], [-5.6, 48.6], [1.4, 50.4], [4.0, 51.95]];
  const SUEZ = [...ASIA, [62, 12.5], [51, 12.4], [43.4, 12.6], [38.6, 20.5], [33.6, 27.4], [32.5, 30.5], [28, 33.4], [18, 34.6], [10.8, 37.6], [2, 37.4], [-5.6, 35.95], [-9.6, 37.6], ...NORTH_SEA];
  const CAPE = [...ASIA, [64, -8], [48, -27], [33, -35.5], [18.47, -35.2], [9, -27], [-4, -4], [-19, 13], [-17.5, 26], [-12, 35], ...NORTH_SEA];
  const GULF = [[50.16, 26.64], [53.5, 26.4], [56.4, 26.5], [58.6, 23.5], [62, 19], [72, 10], [80.5, 5.6]];
  const PANAMA = [[-74.0, 40.4], [-73, 33], [-74.2, 23.6], [-75.5, 19.8], [-79.7, 10.4], [-79.6, 7.6], [-84, 3], [-100, 4]];
  const ATLANTIC = [[-73.6, 40.3], [-60, 41.4], [-40, 45.5], [-20, 48.6], [-5.6, 49.2], [1.4, 50.4], [4.0, 51.95]];

  // A space station's ground track: 51.6° inclination, 92.7 minutes an orbit, the earth turning beneath it.
  const track = (fromMin, toMin) => {
    const pts = [];
    for (let t = fromMin; t <= toMin; t += 0.5) pts.push(trackPoint(t));
    // Split where the track leaves one edge of the map and comes back at the other.
    const runs = [[]];
    pts.forEach((p, i) => {
      if (i && Math.abs(p[0] - pts[i - 1][0]) > 180) runs.push([]);
      runs.at(-1).push(projection(p));
    });
    return encode(runs, { tol: 0.15 });
  };
  // Twelve minutes after the ascending node: over the western Mediterranean, heading for Europe.
  const STATION_MIN = 12;

  // Night for that sun, with the north in its long December night, in twilight steps of 6°.
  const night = (radius) => path(proj, geoCircle().center([SUN[0] - 180, -SUN[1]]).radius(radius)(), { tol: 0.2 });

  return {
    top: 3,
    bottom: round(3 + H),
    left: 4,
    right: 4 + W,
    /** Longitude 0 and latitude 0, so tiles can draw a graticule with straight lines. */
    origin: point(projection, [0, 0]),
    /** Units per degree of longitude and of latitude. */
    scale: [Math.round(k * 1e4) / 1e4, Math.round(k * tall * 1e4) / 1e4],
    continents: Object.fromEntries(Object.entries(split).map(([c, list]) => [c, path(proj, merge(topo, list), { tol: 0.3, minArea: 0.5 })])),
    borders: path(proj, mesh(topo, topo.objects.countries, (a, b) => a !== b), { tol: 0.5 }),
    countries: {
      us: country("United States of America", ([lon]) => lon > -130),
      br: country("Brazil"),
      in: country("India"),
      cn: country("China"),
      de: country("Germany"),
      fr: country("France", ([lon]) => lon > -10),
      it: country("Italy"),
      es: country("Spain"),
      gb: country("United Kingdom"),
      za: country("South Africa"),
      au: country("Australia"),
      ir: country("Iran"),
    },
    at,
    lines: {
      londonNewYork: greatCircle("london", "newYork"),
      londonTokyo: greatCircle("london", "tokyo"),
      tokyoSydney: greatCircle("tokyo", "sydney"),
      londonSydney: greatCircle("london", "sydney"),
      londonDubai: greatCircle("london", "dubai"),
      dubaiSingapore: greatCircle("dubai", "singapore"),
      londonJohannesburg: greatCircle("london", "johannesburg"),
      newYorkSaoPaulo: greatCircle("newYork", "saoPaulo"),
      newYorkLosAngeles: greatCircle("newYork", "losAngeles"),
      londonLosAngeles: greatCircle("london", "losAngeles"),
      hongKongTokyo: greatCircle("hongKong", "tokyo"),
      londonMumbai: greatCircle("london", "mumbai"),
      frankfurtNewYork: greatCircle("frankfurt", "newYork"),
      frankfurtDelhi: greatCircle("frankfurt", "delhi"),
      frankfurtSaoPaulo: greatCircle("frankfurt", "saoPaulo"),
      frankfurtJohannesburg: greatCircle("frankfurt", "johannesburg"),
      frankfurtTokyo: greatCircle("frankfurt", "tokyo"),
      frankfurtLagos: greatCircle("frankfurt", "lagos"),
      laneSuez: smoothLine(projection, SUEZ),
      laneCape: smoothLine(projection, CAPE),
      laneGulf: smoothLine(projection, GULF),
      lanePanama: smoothLine(projection, PANAMA),
      laneAtlantic: smoothLine(projection, ATLANTIC),
      trackLast: track(STATION_MIN - 92.7, STATION_MIN),
      trackNext: track(STATION_MIN, STATION_MIN + 92.7),
      /** An hour of the current orbit around the station, unbroken, for it to travel along. */
      trackPass: encode([Array.from({ length: 61 }, (_, i) => STATION_MIN - 30 + i).map((t) => projection(trackPoint(t)))], { tol: 0.1 }),
      /** The line between day and night, where the sun is on the horizon. */
      terminator: encode(
        [
          Array.from({ length: 121 }, (_, i) => {
            const lon = -180 + i * 3;
            const RAD = Math.PI / 180;
            return projection([lon, Math.atan(-Math.cos((lon - SUN[0]) * RAD) / Math.tan(SUN[1] * RAD)) / RAD]);
          }),
        ],
        { tol: 0.15 },
      ),
      night: night(90),
      nightCivil: night(84),
      nightNautical: night(78),
      nightDeep: night(72),
    },
  };

  function trackPoint(t) {
    const inc = (51.6 * Math.PI) / 180;
    const u = (2 * Math.PI * t) / 92.7;
    const lat = (Math.asin(Math.sin(inc) * Math.sin(u)) * 180) / Math.PI;
    const lon = -30 + (Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u)) * 180) / Math.PI - (360 / 1436) * t;
    return [((((lon + 180) % 360) + 360) % 360) - 180, lat];
  }
}

/* ---------- Europe: Lambert azimuthal equal-area, as European agencies map the continent ---------- */

const EUROPE_CODES = {
  "United Kingdom": "gb", Ireland: "ie", Iceland: "is", Norway: "no", Sweden: "se", Finland: "fi", Denmark: "dk", Estonia: "ee", Latvia: "lv",
  Lithuania: "lt", Poland: "pl", Germany: "de", Netherlands: "nl", Belgium: "be", Luxembourg: "lu", France: "fr", Spain: "es", Portugal: "pt",
  Switzerland: "ch", Austria: "at", Italy: "it", Czechia: "cz", Slovakia: "sk", Hungary: "hu", Slovenia: "si", Croatia: "hr", "Bosnia and Herz.": "ba",
  Serbia: "rs", Montenegro: "me", Kosovo: "xk", Albania: "al", Macedonia: "mk", Greece: "gr", Bulgaria: "bg", Romania: "ro", Moldova: "md",
  Ukraine: "ua", Belarus: "by", Russia: "ru", Turkey: "tr", Morocco: "ma", Algeria: "dz", Tunisia: "tn", Libya: "ly", Cyprus: "cy",
  "N. Cyprus": "cyn", Malta: "mt", Andorra: "ad", Liechtenstein: "li", "Isle of Man": "im", "Faeroe Is.": "fo", Åland: "ax", Jersey: "je", Guernsey: "gg",
};

function europeFrame() {
  const size = [110, 104];
  const projection = geoAzimuthalEqualArea().rotate([-10, -52]);
  projection.fitExtent([[0, 0], size], { type: "MultiPoint", coordinates: [[-10.6, 51.5], [31.5, 60], [-9.5, 36.2], [26, 35], [24, 71.1], [-24, 65]] });
  clipTo(projection, size);
  const list = countries(world50).filter((f) => EUROPE_CODES[f.properties.name]);
  return {
    w: size[0],
    h: size[1],
    countries: Object.fromEntries(
      list
        .map((f) => [EUROPE_CODES[f.properties.name], path(projection, EUROPE_CODES[f.properties.name] === "fr" ? parts(f, ([lon]) => lon > -10) : f, { tol: 0.45, minArea: 0.5 })])
        .filter(([, d]) => d),
    ),
    at: places(projection, {
      lhr: [-0.45, 51.47], cdg: [2.55, 49.0], fra: [8.57, 50.03], ams: [4.76, 52.31], mad: [-3.56, 40.47], fco: [12.25, 41.8], muc: [11.78, 48.35],
      zrh: [8.55, 47.46], cph: [12.65, 55.62], arn: [17.92, 59.65], hel: [24.96, 60.32], dub: [-6.25, 53.43], lis: [-9.13, 38.77],
      bcn: [2.08, 41.3], vie: [16.57, 48.11], waw: [20.97, 52.17], ath: [23.94, 37.94],
      // Interior points for flows between countries.
      FR: [2.6, 46.8], DE: [10.3, 51.0], ES: [-3.7, 40.0], IT: [12.2, 43.2], GB: [-1.6, 52.8], NO: [9.0, 61.2], SE: [15.0, 61.5], DK: [9.3, 56.0],
      PL: [19.3, 52.1], CH: [8.2, 46.8], BE: [4.6, 50.6], NL: [5.6, 52.3], PT: [-8.1, 39.8], FI: [26.0, 62.8],
      // Capitals for the contest.
      stockholm: [18.07, 59.33], helsinki: [24.94, 60.17], paris: [2.35, 48.86], london: [-0.13, 51.51], rome: [12.5, 41.9],
      madrid: [-3.7, 40.42], zagreb: [15.98, 45.81], athens: [23.73, 37.98],
    }),
  };
}

/* ---------- The lower 48: an Albers-style equal-area conic, the usual US map ---------- */

function usFrame(states) {
  const size = [160, 100];
  const projection = geoConicEqualArea().parallels([29.5, 45.5]).rotate([96, 0]).center([0, 38.5]);
  const all = { type: "FeatureCollection", features: Object.values(states) };
  projection.fitExtent([[0, 0], size], all);
  return {
    states: Object.fromEntries(Object.entries(states).map(([id, f]) => [id, path(projection, f, { tol: 0.25, minArea: 0.15 })])),
    /** Which 3.2-unit cells fall inside the states, for rasters such as drought. */
    cell: 3.2,
    mask: mask(projection, Object.values(states), 3.2, size),
    at: places(projection, {
      seattle: [-122.33, 47.61], sanFrancisco: [-122.42, 37.77], losAngeles: [-118.24, 34.05], phoenix: [-112.07, 33.45], denver: [-104.99, 39.74],
      saltLakeCity: [-111.89, 40.76], dallas: [-96.8, 32.78], houston: [-95.37, 29.76], chicago: [-87.63, 41.88], minneapolis: [-93.27, 44.98],
      kansasCity: [-94.58, 39.1], atlanta: [-84.39, 33.75], miami: [-80.19, 25.76], newYork: [-74.0, 40.71], boston: [-71.06, 42.36],
      washington: [-77.04, 38.91], nashville: [-86.78, 36.16], detroit: [-83.05, 42.33], charlotte: [-80.84, 35.23], omaha: [-95.94, 41.26],
      lakeMead: [-114.4, 36.15], lakePowell: [-111.0, 37.25], lakeTravis: [-97.9, 30.42], lakeTexoma: [-96.57, 33.82], lakeOroville: [-121.45, 39.6],
      elephantButte: [-107.18, 33.2],
    }),
  };
}

/* ---------- The Gulf of Mexico: Mercator, as hurricane advisories are drawn ---------- */

function gulfFrame(states) {
  const size = [192, 112];
  const projection = geoMercator().fitExtent([[0, 0], size], { type: "MultiPoint", coordinates: [[-98.6, 21.2], [-79.2, 33.6]] });
  clipTo(projection, size, 4);
  const gulfStates = ["TX", "LA", "MS", "AL", "FL", "GA", "SC", "AR", "OK", "TN", "NM", "NC"];
  const others = world50.objects.countries.geometries.filter((g) => g.properties.name !== "United States of America");
  const advisories = [
    [-80.6, 17.6], [-81.4, 18.4], [-82.4, 19.3], [-83.5, 20.4], [-84.7, 21.6], [-85.9, 22.8], [-87.0, 24.0],
  ];
  const forecast = [
    [-87.0, 24.0], [-88.1, 25.5], [-89.1, 27.0], [-90.0, 28.5], [-90.7, 29.9], [-91.1, 31.4],
  ];
  // Cone radii in degrees, growing with lead time like the official cone.
  const radii = [0.25, 0.55, 0.85, 1.15, 1.5, 1.9];
  const conePoints = forecast.flatMap(([lon, lat], i) =>
    Array.from({ length: 48 }, (_, k) => {
      const a = (k / 48) * 2 * Math.PI;
      return projection([lon + (radii[i] * Math.cos(a)) / Math.cos((lat * Math.PI) / 180), lat + radii[i] * Math.sin(a)]);
    }),
  );
  return {
    states: Object.fromEntries(gulfStates.map((id) => [id, path(projection, states[id], { tol: 0.3, minArea: 0.3 })])),
    land: path(projection, merge(world50, others), { tol: 0.3, minArea: 0.4 }),
    coast: {
      hurricaneWarning: stretch(projection, states.LA, ([lon, lat]) => lat < 30.25 && lon > -92.5),
      hurricaneWatch: stretch(projection, states.TX, ([lon, lat]) => lat < 30.1 && lon > -95.3),
      stormWarning: stretch(projection, states.MS, ([, lat]) => lat < 30.45),
      stormWatch: stretch(projection, states.AL, ([, lat]) => lat < 30.5),
    },
    cone: encode([hull(conePoints)], { tol: 0.2 }),
    past: advisories.map((p) => point(projection, p)),
    forecast: forecast.map((p) => point(projection, p)),
    pastLine: path(projection, line(advisories), { tol: 0.1 }),
    forecastLine: path(projection, line(forecast), { tol: 0.1 }),
  };
}

/* ---------- California and Nevada, for the wildfire ---------- */

function westFrame(states) {
  const size = [96, 104];
  const projection = geoMercator().fitExtent([[0, 0], size], { type: "MultiPoint", coordinates: [[-124.5, 32.4], [-113.8, 42.1]] });
  clipTo(projection, size, 4);
  const ids = ["CA", "NV", "OR", "ID", "UT", "AZ"];
  return {
    w: size[0],
    h: size[1],
    states: Object.fromEntries(ids.map((id) => [id, path(projection, states[id], { tol: 0.25, minArea: 0.2 })])),
    at: places(projection, {
      fire: [-122.55, 39.33],
      sacramento: [-121.49, 38.58],
      sanFrancisco: [-122.42, 37.77],
      reno: [-119.81, 39.53],
      redding: [-122.39, 40.59],
      fresno: [-119.79, 36.74],
      losAngeles: [-118.24, 34.05],
      lasVegas: [-115.14, 36.17],
    }),
  };
}

/* ---------- The Pyrenees, for the cycling stage: Mercator from 1:10m outlines ---------- */

function pyreneesFrame() {
  const size = [184, 60];
  const route = [
    [-0.3708, 43.2951], [-0.318, 43.262], [-0.2522, 43.1797], [-0.2106, 43.1253], [-0.1553, 43.1031], [-0.08, 43.099], [-0.0459, 43.0947],
    [-0.075, 43.035], [-0.0989, 43.0031], [-0.0758, 42.9575], [-0.03, 42.9], [-0.0028, 42.8728], [0.045, 42.89], [0.0656, 42.8961],
    [0.105, 42.905], [0.1453, 42.9086], [0.1806, 42.9106], [0.217, 42.937], [0.2233, 42.9853], [0.255, 42.965], [0.2933, 42.9375],
    [0.3283, 42.9428], [0.355, 42.92], [0.3578, 42.9058], [0.4, 42.87], [0.425, 42.83], [0.4745, 42.7972], [0.511, 42.808],
    [0.559, 42.804], [0.5939, 42.7906], [0.598, 42.776], [0.562, 42.769], [0.5303, 42.7578],
  ];
  const projection = geoMercator().fitExtent([[4, 3], [size[0] - 4, size[1] - 3]], { type: "MultiPoint", coordinates: [[-0.5, 43.36], [0.7, 42.7]] });
  clipTo(projection, size, 4);
  const pick = (name) => named(world10, name);
  // The raced part ends at Peyresourde, where the tile's riders are; the rest of the road is still to come.
  const split = route.findIndex(([lon, lat]) => lon === 0.4745 && lat === 42.7972);
  return {
    w: size[0],
    h: size[1],
    france: path(projection, pick("France"), { tol: 0.25 }),
    spain: path(projection, pick("Spain"), { tol: 0.25 }),
    andorra: path(projection, pick("Andorra"), { tol: 0.2 }),
    raced: path(projection, line(route.slice(0, split + 1)), { tol: 0.15 }),
    toCome: path(projection, line(route.slice(split)), { tol: 0.15 }),
    at: places(projection, {
      pau: [-0.3708, 43.2951],
      tourmalet: [0.1453, 42.9086],
      aspin: [0.3283, 42.9428],
      peyresourde: [0.4745, 42.7972],
      finish: [0.5303, 42.7578],
      breakaway: [0.425, 42.83],
      chasers: [0.3578, 42.9058],
    }),
  };
}

/* ---------- Country silhouettes for the Map explorer tile, each fitted to its own cell ---------- */

function browseFrame() {
  const cell = [22, 17];
  const pick = {
    us: ["United States of America", ([lon, lat]) => lon > -128 && lat < 50 && lat > 24],
    br: ["Brazil"],
    gb: ["United Kingdom"],
    fr: ["France", ([lon, lat]) => lon > -10 && lon < 20 && lat > 40],
    it: ["Italy"],
    in: ["India"],
    jp: ["Japan"],
    au: ["Australia"],
    za: ["South Africa"],
    mx: ["Mexico"],
    no: ["Norway", ([, lat]) => lat < 72],
    cn: ["China"],
    de: ["Germany"],
    eg: ["Egypt"],
    nz: ["New Zealand", ([lon]) => lon > 160],
    es: ["Spain", ([, lat]) => lat > 35],
    is: ["Iceland"],
    tr: ["Turkey"],
  };
  return {
    cell,
    shapes: Object.fromEntries(
      Object.entries(pick).map(([id, [name, test]]) => {
        const f = test ? parts(named(world50, name), test) : named(world50, name);
        const projection = geoAzimuthalEqualArea().rotate(geoCentroid(f).map((v) => -v));
        projection.fitExtent([[0, 0], cell], f);
        return [id, path(projection, f, { tol: 0.25, minArea: 0.3 })];
      }),
    ),
  };
}

/* ---------- Write the module ---------- */

const states = usStates();
const frames = {
  WORLD: worldFrame(),
  EUROPE: europeFrame(),
  US: usFrame(states),
  GULF: gulfFrame(states),
  WEST: westFrame(states),
  PYRENEES: pyreneesFrame(),
  BROWSE: browseFrame(),
};

const DOCS = {
  WORLD: "The world without Antarctica, equirectangular with a 30° standard parallel, on the whole tile.",
  EUROPE: "Europe from 1:50m outlines, Lambert azimuthal equal-area, in its own box. Tiles move it into place.",
  US: "The lower 48 states from the FusionCharts usa map, as an equal-area conic, in its own box.",
  GULF: "The Gulf of Mexico in Mercator, filling the tile, with a fictional storm's track and cone.",
  WEST: "California and Nevada in Mercator, in its own box, around a fictional wildfire.",
  PYRENEES: "The French and Spanish Pyrenees from 1:10m outlines, Mercator, with the stage route from Pau.",
  BROWSE: "Country silhouettes for the Map explorer tile, each fitted to one cell.",
};

const body = Object.entries(frames)
  .map(([name, data]) => `/** ${DOCS[name]} */\nexport const ${name} = ${JSON.stringify(data)} as const;\n`)
  .join("\n");
writeFileSync(
  OUT,
  `// Generated by scripts/map-tile-geo.mjs from world-atlas and the FusionCharts usa map. Do not edit by hand:
// change the script and run \`pnpm gen:map-tiles\`.\n\n${body}`,
);
const sizes = Object.entries(frames).map(([name, data]) => `${name} ${(JSON.stringify(data).length / 1024).toFixed(1)} KB`);
console.log(`Wrote ${OUT}\n${sizes.join("\n")}`);
