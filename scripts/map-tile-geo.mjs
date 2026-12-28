/**
 * Writes src/components/map-demos/art/geo.ts: the land that the pictures on the Maps overview are cut from.
 * Run it again after changing a frame below: `pnpm gen:map-tiles`.
 *
 * Countries come from world-atlas (Natural Earth). US states come from the FusionCharts usa map, the map the
 * examples draw, turned back into latitude and longitude. d3-geo projects each frame onto the 192 by 112 tile.
 * A tile is small, so the land is a plain silhouette: small islands go, and every coast is simplified and rounded.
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
import { feature, merge } from "topojson-client";

const require = createRequire(import.meta.url);
const OUT = fileURLToPath(new URL("../src/components/map-demos/art/geo.ts", import.meta.url));

const world110 = require("world-atlas/countries-110m.json");
const world50 = require("world-atlas/countries-50m.json");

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

/** Rings to one path of soft shapes: each corner of the simplified ring becomes a curve between the middles of its sides. */
function soften(rs, { tol = 0.8, minArea = 2 } = {}) {
  let d = "";
  for (const raw of rs) {
    let r = raw.length > 1 && raw[0][0] === raw.at(-1)[0] && raw[0][1] === raw.at(-1)[1] ? raw.slice(0, -1) : raw;
    if (Math.abs(ringArea(r)) < minArea) continue;
    r = simplifyRing(r, tol);
    if (r.length < 3) continue;
    const at = (x, y) => [Math.round(x * 10), Math.round(y * 10)];
    const middle = (i) => at((r[i][0] + r[(i + 1) % r.length][0]) / 2, (r[i][1] + r[(i + 1) % r.length][1]) / 2);
    let from = middle(r.length - 1);
    const parts = [];
    r.forEach((p, i) => {
      const [corner, to] = [at(...p), middle(i)];
      parts.push(num(corner[0] - from[0]), num(corner[1] - from[1]), num(to[0] - from[0]), num(to[1] - from[1]));
      from = to;
    });
    const start = middle(r.length - 1);
    d += `M${num(start[0])} ${num(start[1])}q${parts.map((p, i) => (i === 0 || p.startsWith("-") ? p : ` ${p}`)).join("")}z`;
  }
  return d;
}

const path = (projection, object, options) => encode(rings(projection, object), options);
const soft = (projection, object, options) => soften(rings(projection, object), options);
const point = (projection, lonLat) => projection(lonLat).map((n) => Math.round(n * 10) / 10);
const places = (projection, list) => Object.fromEntries(Object.entries(list).map(([k, ll]) => [k, point(projection, ll)]));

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

/** The tile. A frame may run past its edges, and is cut a little outside them, so the cut never shows. */
const TILE = [192, 112];
const cut = (projection, pad = 8) => projection.clipExtent([[-pad, -pad], [TILE[0] + pad, TILE[1] + pad]]);
const spread = (lonLats) => ({ type: "MultiPoint", coordinates: lonLats });

/* ---------- Sources ---------- */

const countries = (topology) => feature(topology, topology.objects.countries).features;
const land50 = merge(world50, world50.objects.countries.geometries);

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

/** Degrees to the tile: the world is 184 wide, and a degree of latitude is 1/cos(30°) as tall as one of longitude. */
function worldProjection() {
  const k = 184 / 360;
  const tall = 1 / Math.cos(Math.PI / 6);
  const base = geoEquirectangular().scale((k * 180) / Math.PI).translate([96, 0]).precision(0.3);
  const y = (v) => 14 + (v + 82 * k) * tall;
  const projection = (ll) => {
    const [px, py] = base(ll);
    return [px, y(py)];
  };
  projection.stream = (s) =>
    base.stream({
      point: (px, py) => s.point(px, y(py)),
      lineStart: () => s.lineStart(),
      lineEnd: () => s.lineEnd(),
      polygonStart: () => s.polygonStart(),
      polygonEnd: () => s.polygonEnd(),
      sphere: () => s.sphere?.(),
    });
  return projection;
}

function worldFrame() {
  const topo = world110;
  // Every part of every country, sorted into a continent by its own centre, so French Guiana is South American.
  const split = { na: [], sa: [], eu: [], af: [], as: [], oc: [] };
  for (const g of topo.objects.countries.geometries) {
    if (g.properties.name === "Antarctica") continue;
    for (const arcs of g.type === "Polygon" ? [g.arcs] : g.arcs) {
      const part = { type: "Polygon", arcs, properties: g.properties };
      split[continentOf(g.properties.name, geoCentroid(feature(topo, part)))].push(part);
    }
  }
  const projection = worldProjection();
  // The sun at 08:00 UTC near the December solstice, over the Indian Ocean.
  const SUN = [60, -23.4];
  // A space station's ground track over one orbit: 51.6° of inclination, 92.7 minutes, the earth turning beneath it.
  const track = Array.from({ length: 106 }, (_, t) => {
    const u = (2 * Math.PI * t) / 92.7;
    const inclination = (51.6 * Math.PI) / 180;
    const turns = Math.floor((u + Math.PI) / (2 * Math.PI)) * 360;
    const lon = -184 + turns + (Math.atan2(Math.cos(inclination) * Math.sin(u), Math.cos(u)) * 180) / Math.PI - (360 / 1436) * t;
    const lat = (Math.asin(Math.sin(inclination) * Math.sin(u)) * 180) / Math.PI;
    // Past the edge of the map the projection would fold the longitude back, so it is worked out here.
    const [x0, y] = projection([0, lat]);
    return [x0 + (lon * 184) / 360, y];
  });
  return {
    continents: Object.fromEntries(Object.entries(split).map(([c, list]) => [c, soft(projection, merge(topo, list), { tol: 0.9, minArea: 4 })])),
    at: places(projection, {
      newYork: [-74, 40.7], london: [-0.1, 51.5], tokyo: [139.8, 35.7], mumbai: [72.9, 19.1], losAngeles: [-118.2, 34.1], mexicoCity: [-99.1, 19.4],
      saoPaulo: [-46.6, -23.6], cairo: [31.2, 30], lagos: [3.4, 6.5], delhi: [77.2, 28.6], dhaka: [90.4, 23.8], shanghai: [121.5, 31.2], jakarta: [106.9, -6.2],
      buenosAires: [-58.4, -34.6], johannesburg: [28, -26.2], atacama: [-68, -23], arizona: [-110, 34], australia: [134, -25], congo: [22, 0], china: [104, 34], europe: [12, 50],
      sun: SUN,
    }),
    /** Where the sun is under the horizon. */
    night: path(projection, geoCircle().center([SUN[0] - 180, -SUN[1]]).radius(90)(), { tol: 0.2 }),
    track: encode([track], { tol: 0.1 }),
  };
}

/* ---------- Europe: Lambert azimuthal equal-area, from edge to edge of the tile ---------- */

/** The countries that the picture of the power grid colors. */
const GRID = {
  "United Kingdom": "gb", Ireland: "ie", Norway: "no", Sweden: "se", Finland: "fi", Denmark: "dk", Estonia: "ee", Latvia: "lv", Lithuania: "lt",
  Poland: "pl", Germany: "de", Netherlands: "nl", Belgium: "be", France: "fr", Spain: "es", Portugal: "pt", Switzerland: "ch", Austria: "at", Italy: "it",
  Czechia: "cz", Slovakia: "sk", Hungary: "hu", Slovenia: "si", Croatia: "hr", "Bosnia and Herz.": "ba", Serbia: "rs", Greece: "gr", Bulgaria: "bg", Romania: "ro",
};

function europeFrame() {
  const projection = geoAzimuthalEqualArea().rotate([-14, -52]);
  projection.fitExtent([[0, 5], [TILE[0], 108]], spread([[14, 71.2], [14, 35.6]]));
  cut(projection);
  return {
    land: soft(projection, land50, { tol: 0.7, minArea: 5 }),
    countries: Object.fromEntries(
      countries(world50)
        .filter((f) => GRID[f.properties.name])
        .map((f) => [GRID[f.properties.name], path(projection, f.properties.name === "France" ? parts(f, ([lon]) => lon > -10) : f, { tol: 0.5, minArea: 1.5 })]),
    ),
    at: places(projection, { frankfurt: [8.6, 50], madrid: [-3.7, 40.4], helsinki: [25, 60.4], athens: [23.7, 38.2], istanbul: [29, 41], dublin: [-6.3, 53.4], stockholm: [17, 60.5], lisbon: [-8.6, 39.2], rome: [12.5, 42], london: [-0.5, 51.8], kyiv: [30.5, 50.4] }),
  };
}

/* ---------- The lower 48: an Albers-style equal-area conic, the usual US map ---------- */

function usFrame(states) {
  const projection = geoConicEqualArea().parallels([29.5, 45.5]).rotate([96, 0]).center([0, 38.5]);
  projection.fitExtent([[18, 9], [174, 103]], { type: "FeatureCollection", features: Object.values(states) });
  const country = countries(world50).find((f) => f.properties.name === "United States of America");
  return {
    land: soft(projection, parts(country, ([lon, lat]) => lon > -130 && lat > 24), { tol: 0.7, minArea: 5 }),
    states: Object.fromEntries(Object.entries(states).map(([id, f]) => [id, path(projection, f, { tol: 0.35, minArea: 0.4 })])),
    at: places(projection, { west: [-116, 38.5], south: [-99, 32], north: [-101, 44.5], lakes: [-86.5, 41], east: [-80.5, 35], drought: [-111, 38], drier: [-98, 34] }),
  };
}

/* ---------- The Gulf of Mexico: Mercator, from edge to edge of the tile ---------- */

function gulfFrame() {
  const projection = geoMercator().fitExtent([[0, 0], TILE], spread([[-101, 19.5], [-76, 33.4]]));
  cut(projection);
  // A fictional storm: where it is now, and where it is forecast to come ashore.
  return { land: soft(projection, land50, { tol: 0.7, minArea: 3 }), at: places(projection, { storm: [-86.4, 23.6], landfall: [-91.2, 30.6] }) };
}

/* ---------- Africa and the Indian Ocean, for the sea lanes from Asia to Europe ---------- */

function lanesFrame() {
  const projection = geoMercator().fitExtent([[0, 0], TILE], spread([[-46, -41], [112, 50]]));
  cut(projection);
  const EAST = [[116, 6], [104, 2], [95, 5.5], [80.5, 4.6]];
  const NORTH = [[-11.5, 38], [-11, 44], [-6, 49]];
  return {
    land: soft(projection, land50, { tol: 0.8, minArea: 6 }),
    suez: smoothLine(projection, [[80.5, 4.6], [62, 11.5], [51.5, 13], [43.4, 12.4], [38.4, 20.5], [33.4, 27.6], [31.5, 32.4], [19, 34.8], [10.5, 38], [1, 37.2], [-6, 35.8], [-11.5, 38]]),
    cape: smoothLine(projection, [...EAST, [66, -10], [50, -30], [33, -38], [17, -37.5], [6, -26], [-6, -6], [-21, 12], [-19, 27], ...NORTH]),
    at: places(projection, { gate: [43.4, 12.4], ship: [6, -26] }),
  };
}

/* ---------- California, for the wildfire ---------- */

function westFrame(states) {
  const projection = geoMercator().fitExtent([[40, 6], [140, 106]], states.CA);
  return { california: soft(projection, states.CA, { tol: 0.7, minArea: 5 }), at: places(projection, { fire: [-121.4, 38.6] }) };
}

/* ---------- Write the module ---------- */

const states = usStates();
const frames = { WORLD: worldFrame(), EUROPE: europeFrame(), US: usFrame(states), GULF: gulfFrame(), LANES: lanesFrame(), WEST: westFrame(states) };

const DOCS = {
  WORLD: "The world without Antarctica and small islands, equirectangular with a 30° standard parallel.",
  EUROPE: "Europe in a Lambert azimuthal equal-area projection, from edge to edge of the tile.",
  US: "The lower 48 states as an equal-area conic: the whole country, and each state.",
  GULF: "The Gulf of Mexico in Mercator, from edge to edge, with a fictional storm.",
  LANES: "Africa and the Indian Ocean in Mercator, from edge to edge, with the sea lanes by Suez and round the Cape.",
  WEST: "California in Mercator, with a fictional wildfire.",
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
