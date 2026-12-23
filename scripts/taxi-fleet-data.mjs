#!/usr/bin/env node
/**
 * Builds src/components/dashboards/TaxiFleet.data.ts: one real day of New York yellow taxi trips,
 * aggregated for the Taxi Fleet dashboard.
 *
 * The day is Saturday 1 November 2025, the busiest yellow-taxi day of 2025 in the TLC trip records.
 * Every query is a SoQL aggregate on NYC Open Data, so nothing big is downloaded.
 *
 *   node scripts/taxi-fleet-data.mjs            fetch, check and write the module
 *   TAXI_RAW_DIR=/some/dir node ...             cache the query answers there between runs
 *   TAXI_ASCII=1 node ...                       also print the hexagon layout
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/components/dashboards/TaxiFleet.data.ts");
const RAW = process.env.TAXI_RAW_DIR;
const READ_ON = "23 December 2026";

const TRIPS = "https://data.cityofnewyork.us/resource/irx2-vgm4.json";
const ZONES_URL = "https://data.cityofnewyork.us/resource/8meu-9t5y.json";
const MONTHLY_URL = "https://www.nyc.gov/assets/tlc/downloads/csv/data_reports_monthly.csv";
const DAY = "2025-11-01";
const NEXT = "2025-11-02";
const ZONE_COUNT = 120;
/** JFK, where the airport rank is. */
const JFK = 132;

const inDay = `tpep_pickup_datetime >= '${DAY}T00:00:00' AND tpep_pickup_datetime < '${NEXT}T00:00:00'`;
/** Trips with a fare and a plausible distance, for fares, tips and lengths. */
const valid = "fare_amount > 0 AND trip_distance > 0 AND trip_distance < 100";

/* Fetching ----------------------------------------------------------------------------------- */

async function soql(name, params) {
  const file = RAW && join(RAW, `${name}.json`);
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const url = new URL(params.url ?? TRIPS);
  for (const [k, v] of Object.entries(params)) if (k !== "url") url.searchParams.set(`$${k}`, v);
  url.searchParams.set("$limit", "50000");
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (res.ok) {
      const rows = await res.json();
      if (file) {
        mkdirSync(RAW, { recursive: true });
        writeFileSync(file, JSON.stringify(rows));
      }
      return rows;
    }
    if (attempt >= 3) throw new Error(`${name}: HTTP ${res.status} ${await res.text()}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
}

async function monthlyReport() {
  const file = RAW && join(RAW, "data_reports_monthly.csv");
  if (file && existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(MONTHLY_URL, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`monthly report: HTTP ${res.status}`);
  const text = await res.text();
  if (file) {
    mkdirSync(RAW, { recursive: true });
    writeFileSync(file, text);
  }
  return text;
}

const num = (v) => Number(v ?? 0);

/* Queries ------------------------------------------------------------------------------------ */

console.log("Querying NYC Open Data…");
const daily = await soql("daily-2025", {
  select: "date_trunc_ymd(tpep_pickup_datetime) as d, count(*) as n",
  where: "tpep_pickup_datetime >= '2025-01-01T00:00:00' AND tpep_pickup_datetime < '2026-01-01T00:00:00'",
  group: "d",
  order: "d",
});
const zoneHour = await soql("zone-hour", {
  select: "pulocationid as z, date_extract_hh(tpep_pickup_datetime) as h, count(*) as n",
  where: inDay,
  group: "z, h",
});
const zoneMoney = await soql("zone-money", {
  select: "pulocationid as z, count(*) as n, sum(fare_amount) as fare, sum(trip_distance) as miles",
  where: `${inDay} AND ${valid}`,
  group: "z",
});
const zoneTips = await soql("zone-tips", {
  select: "pulocationid as z, sum(fare_amount) as fare, sum(tip_amount) as tip",
  where: `${inDay} AND ${valid} AND payment_type = '1'`,
  group: "z",
});
const hourMoney = await soql("hour-money", {
  select: "date_extract_hh(tpep_pickup_datetime) as h, count(*) as n, sum(fare_amount) as fare, sum(trip_distance) as miles",
  where: `${inDay} AND ${valid}`,
  group: "h",
});
const hourTips = await soql("hour-tips", {
  select: "date_extract_hh(tpep_pickup_datetime) as h, sum(fare_amount) as fare, sum(tip_amount) as tip",
  where: `${inDay} AND ${valid} AND payment_type = '1'`,
  group: "h",
});
const minutes = await soql("minutes", {
  select: "date_extract_hh(tpep_pickup_datetime) as h, date_extract_mm(tpep_pickup_datetime) as m, count(*) as n, sum(case(fare_amount > 0, fare_amount, true, 0)) as fare",
  where: inDay,
  group: "h, m",
});
const jfkMinutes = await soql("jfk-minutes", {
  select: "date_extract_hh(tpep_pickup_datetime) as h, date_extract_mm(tpep_pickup_datetime) as m, count(*) as n",
  where: `${inDay} AND pulocationid = '${JFK}'`,
  group: "h, m",
});
// A usual Saturday: the other eight Saturdays from 4 October to 29 November 2025.
const saturdays = await soql("saturdays", {
  select: "date_extract_hh(tpep_pickup_datetime) as h, date_extract_mm(tpep_pickup_datetime) as m, count(*) as n",
  where: `tpep_pickup_datetime >= '2025-10-04T00:00:00' AND tpep_pickup_datetime < '2025-11-30T00:00:00' AND date_extract_dow(tpep_pickup_datetime) = 6 AND NOT (${inDay})`,
  group: "h, m",
});
const od = await soql("od", {
  select: "pulocationid as a, dolocationid as b, count(*) as n, sum(trip_distance) as miles",
  where: `${inDay} AND ${valid}`,
  group: "a, b",
});
const zoneRows = await soql("zones", { url: ZONES_URL, select: "locationid, zone, borough, the_geom" });
const monthly = await monthlyReport();

/* Checks ------------------------------------------------------------------------------------- */

const dayRows = daily.map((r) => ({ d: r.d.slice(0, 10), n: num(r.n) })).sort((a, b) => b.n - a.n);
if (dayRows[0].d !== DAY) throw new Error(`The busiest day of 2025 is ${dayRows[0].d}, not ${DAY}`);
const dayTrips = dayRows[0].n;
const second = dayRows[1];
const nov = dayRows.filter((r) => r.d.startsWith("2025-11"));
const novAvg = nov.reduce((a, r) => a + r.n, 0) / nov.length;

const reportRow = monthly
  .split("\n")
  .map((l) => l.match(/("[^"]*"|[^,]+)/g)?.map((c) => c.replace(/"/g, "")) ?? [])
  .find((c) => c[0] === "2025-11" && c[1] === "Yellow");
if (!reportRow) throw new Error("No November 2025 yellow row in the TLC monthly report");
const report = {
  tripsPerDay: Number(reportRow[2].replace(/,/g, "")),
  vehiclesPerDay: Number(reportRow[6].replace(/,/g, "")),
  hoursPerVehicle: Number(reportRow[8]),
  minutesPerTrip: Number(reportRow[11]),
};
const gap = Math.abs(novAvg - report.tripsPerDay) / report.tripsPerDay;
if (gap > 0.01) throw new Error(`Trip records and the monthly report disagree on November by ${(gap * 100).toFixed(1)}%`);

const sumBy = (rows, key) => rows.reduce((a, r) => a + num(r[key]), 0);
const minuteTotal = sumBy(minutes, "n");
const zoneHourTotal = sumBy(zoneHour, "n");
if (minuteTotal !== dayTrips || zoneHourTotal !== dayTrips) throw new Error(`Day totals differ: ${dayTrips}, ${minuteTotal}, ${zoneHourTotal}`);

console.log(`Busiest day ${DAY}: ${dayTrips} trips (next ${second.d}: ${second.n}).`);
console.log(`November average ${Math.round(novAvg)} a day, TLC monthly report ${report.tripsPerDay} (${(gap * 100).toFixed(2)}% apart).`);

/* Zones -------------------------------------------------------------------------------------- */

const LAT0 = 40.758;
const LON0 = -73.9855;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180);
const KY = 110.57;

function centroid(geom) {
  // Area-weighted centroid of the largest ring set, in km from Times Square.
  let A = 0;
  let cx = 0;
  let cy = 0;
  for (const poly of geom.coordinates) {
    const ring = poly[0];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = (ring[i][0] - LON0) * KX;
      const yi = (ring[i][1] - LAT0) * KY;
      const xj = (ring[j][0] - LON0) * KX;
      const yj = (ring[j][1] - LAT0) * KY;
      const f = xj * yi - xi * yj;
      A += f;
      cx += (xi + xj) * f;
      cy += (yi + yj) * f;
    }
  }
  return { x: cx / (3 * A), y: cy / (3 * A) };
}

const info = new Map();
for (const r of zoneRows) {
  const id = num(r.locationid);
  if (info.has(id)) continue;
  info.set(id, { id, name: r.zone, borough: r.borough, ...centroid(r.the_geom) });
}

const pickups = new Map();
for (const r of zoneHour) pickups.set(num(r.z), (pickups.get(num(r.z)) ?? 0) + num(r.n));
const kept = [...pickups.entries()]
  .filter(([id]) => info.has(id) && id < 264)
  .sort((a, b) => b[1] - a[1])
  .slice(0, ZONE_COUNT)
  .map(([id]) => info.get(id));
const keptTrips = kept.reduce((a, z) => a + pickups.get(z.id), 0);
console.log(`The ${ZONE_COUNT} busiest zones hold ${((keptTrips / dayTrips) * 100).toFixed(1)}% of pickups.`);

// Every other zone folds into the nearest kept zone, so city totals stay whole.
const keptIndex = new Map(kept.map((z, i) => [z.id, i]));
function foldOf(id) {
  if (keptIndex.has(id)) return keptIndex.get(id);
  const z = info.get(id);
  if (!z) return -1;
  let best = -1;
  let bd = Infinity;
  kept.forEach((k, i) => {
    const d = (k.x - z.x) ** 2 + (k.y - z.y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

// Districts: Manhattan in three bands up the island, then the other boroughs and the airports.
const DISTRICTS = [
  { name: "Lower Manhattan", code: "LM" },
  { name: "Midtown", code: "MT" },
  { name: "Uptown", code: "UP" },
  { name: "Harlem and Bronx", code: "HB" },
  { name: "Brooklyn", code: "BK" },
  { name: "Queens", code: "QN" },
  { name: "Airports", code: "AP" },
];
// Manhattan runs about 29° east of north: measure position along the island instead of latitude.
const TILT = (29 * Math.PI) / 180;
const along = (z) => z.x * Math.sin(TILT) + z.y * Math.cos(TILT);
function districtOf(z) {
  if (/Airport/.test(z.name)) return 6;
  if (z.borough === "Manhattan") {
    const a = along(z);
    // Times Square is 0 km. 14th Street is about 2.6 km south, 59th Street 1.4 km north, 110th Street 5.4 km north.
    if (a < -2.6) return 0;
    if (a < 1.4) return 1;
    if (a < 5.4) return 2;
    return 3;
  }
  if (z.borough === "Bronx") return 3;
  if (z.borough === "Brooklyn") return 4;
  return 5;
}

/* Hexagon layout: a cartogram that keeps neighbours together ---------------------------------- */

// North stays up. Pull the outer boroughs in, so the dense core gets room.
function warp(z) {
  const r = Math.hypot(z.x, z.y);
  const k = r > 0 ? Math.sqrt(r / 1.2) * 1.2 / r : 1;
  return { x: z.x * k, y: z.y * k };
}
const SPACING = Number(process.env.TAXI_SPACING ?? 0.62);
const SQ3 = Math.sqrt(3);
const cellXY = (row, col) => ({ x: SQ3 * (col + 0.5 * (row & 1)), y: -1.5 * row });
const order = kept.map((z, i) => ({ i, w: warp(z) })).sort((a, b) => Math.hypot(a.w.x, a.w.y) - Math.hypot(b.w.x, b.w.y));
const taken = new Set();
const place = new Array(kept.length);
for (const { i, w } of order) {
  const tx = w.x / SPACING;
  const ty = w.y / SPACING;
  const row0 = Math.round(-ty / 1.5);
  let best = null;
  for (let row = row0 - 8; row <= row0 + 8; row++)
    for (let col = Math.round(tx / SQ3) - 9; col <= Math.round(tx / SQ3) + 9; col++) {
      if (taken.has(`${row},${col}`)) continue;
      const c = cellXY(row, col);
      const d = (c.x - tx) ** 2 + (c.y - ty) ** 2;
      if (!best || d < best.d) best = { row, col, d };
    }
  taken.add(`${best.row},${best.col}`);
  place[i] = { row: best.row, col: best.col };
}
// Shift rows by an even number so odd rows stay odd, and start both at zero.
const minRow = Math.min(...place.map((p) => p.row));
const rowShift = minRow % 2 === 0 ? -minRow : -minRow + 1;
const minCol = Math.min(...place.map((p) => p.col));
for (const p of place) {
  p.row += rowShift;
  p.col -= minCol;
}

if (process.env.TAXI_ASCII) {
  const rows = Math.max(...place.map((p) => p.row)) + 1;
  const cols = Math.max(...place.map((p) => p.col)) + 1;
  for (let r = 0; r < rows; r++) {
    let line = r & 1 ? " " : "";
    for (let c = 0; c < cols; c++) {
      const i = place.findIndex((p) => p.row === r && p.col === c);
      line += i < 0 ? " ." : ` ${DISTRICTS[districtOf(kept[i])].code[0]}`;
    }
    console.log(line);
  }
}

/* Demand by zone and hour, folded ------------------------------------------------------------ */

const N = kept.length;
const zh = Array.from({ length: N }, () => new Array(24).fill(0));
for (const r of zoneHour) {
  const k = foldOf(num(r.z));
  if (k < 0) continue;
  zh[k][num(r.h)] += num(r.n);
}
// Pickups with an unknown zone are spread like the rest of their hour.
const unknown = new Array(24).fill(0);
for (const r of zoneHour) if (foldOf(num(r.z)) < 0) unknown[num(r.h)] += num(r.n);
for (let h = 0; h < 24; h++) {
  if (!unknown[h]) continue;
  const tot = zh.reduce((a, row) => a + row[h], 0);
  // Largest remainder, so the hour's total stays exact.
  const share = zh.map((row) => (row[h] / tot) * unknown[h]);
  const floor = share.map(Math.floor);
  let left = unknown[h] - floor.reduce((a, b) => a + b, 0);
  const rest = share.map((s, i) => ({ i, f: s - Math.floor(s) })).sort((a, b) => b.f - a.f);
  for (const { i } of rest) {
    if (left <= 0) break;
    floor[i] += 1;
    left -= 1;
  }
  floor.forEach((v, i) => (zh[i][h] += v));
}
const zhTotal = zh.reduce((a, row) => a + row.reduce((b, v) => b + v, 0), 0);
if (zhTotal !== dayTrips) throw new Error(`Folded zone-hour total ${zhTotal} is not ${dayTrips}`);

/* Quarter hours ------------------------------------------------------------------------------ */

const quarters = new Array(96).fill(0);
const quarterFares = new Array(96).fill(0);
for (const r of minutes) {
  const q = num(r.h) * 4 + Math.floor(num(r.m) / 15);
  quarters[q] += num(r.n);
  quarterFares[q] += num(r.fare);
}
const jfkQuarters = new Array(96).fill(0);
for (const r of jfkMinutes) jfkQuarters[num(r.h) * 4 + Math.floor(num(r.m) / 15)] += num(r.n);
const usual = new Array(96).fill(0);
for (const r of saturdays) usual[num(r.h) * 4 + Math.floor(num(r.m) / 15)] += num(r.n) / 8;

/* Fares, tips and lengths -------------------------------------------------------------------- */

const zoneFare = new Array(N).fill(0);
const zoneMiles = new Array(N).fill(0);
const zoneValid = new Array(N).fill(0);
for (const r of zoneMoney) {
  const k = foldOf(num(r.z));
  if (k < 0) continue;
  zoneFare[k] += num(r.fare);
  zoneMiles[k] += num(r.miles);
  zoneValid[k] += num(r.n);
}
const tipFare = new Array(N).fill(0);
const tipSum = new Array(N).fill(0);
for (const r of zoneTips) {
  const k = foldOf(num(r.z));
  if (k < 0) continue;
  tipFare[k] += num(r.fare);
  tipSum[k] += num(r.tip);
}
const validTrips = sumBy(hourMoney, "n");
const dayFare = sumBy(hourMoney, "fare") / validTrips;
const dayMiles = sumBy(hourMoney, "miles") / validTrips;
const dayTip = (sumBy(hourTips, "tip") / sumBy(hourTips, "fare")) * 100;

/* Where trips go: the top destinations from each zone ------------------------------------------ */

const TOP = 8;
const flows = Array.from({ length: N }, () => new Map());
const dropoffs = new Array(N).fill(0);
for (const r of od) {
  const a = foldOf(num(r.a));
  const b = foldOf(num(r.b));
  if (a < 0 || b < 0) continue;
  const m = flows[a];
  const cur = m.get(b) ?? { n: 0, miles: 0 };
  cur.n += num(r.n);
  cur.miles += num(r.miles);
  m.set(b, cur);
  dropoffs[b] += num(r.n);
}
const top = flows.map((m) =>
  [...m.entries()]
    .sort((x, y) => y[1].n - x[1].n)
    .slice(0, TOP)
    .map(([b, v]) => [b, v.n, Math.round((v.miles / v.n) * 10)]),
);
const covered = top.reduce((a, list) => a + list.reduce((b, e) => b + e[1], 0), 0);
const odTotal = flows.reduce((a, m) => a + [...m.values()].reduce((b, v) => b + v.n, 0), 0);

// Miles per hexagon step, from the real distances of the top flows, for trips outside them.
let sx = 0;
let sxy = 0;
const hex = (a, b) => {
  const qa = place[a].col - (place[a].row - (place[a].row & 1)) / 2;
  const qb = place[b].col - (place[b].row - (place[b].row & 1)) / 2;
  const dq = qa - qb;
  const dr = place[a].row - place[b].row;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
};
top.forEach((list, a) =>
  list.forEach(([b, n, tenths]) => {
    const d = Math.max(1, hex(a, b));
    sx += n * d * d;
    sxy += n * d * (tenths / 10);
  }),
);
const milesPerHex = sxy / sx;

/* Writing ------------------------------------------------------------------------------------ */

const zones = kept.map((z, i) => ({
  id: z.id,
  name: z.name,
  district: districtOf(z),
  row: place[i].row,
  col: place[i].col,
}));
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const zoneStats = kept.map((_, i) => [r2(zoneFare[i] / Math.max(1, zoneValid[i])), r1((tipSum[i] / Math.max(1, tipFare[i])) * 100), r1(zoneMiles[i] / Math.max(1, zoneValid[i]))]);

const list = (a) => `[${a.join(",")}]`;
const fmt = (n) => n.toLocaleString("en-US");
const header = `/**
 * One real day of New York yellow taxis: Saturday 1 November 2025, the busiest yellow-taxi day of 2025.
 * ${fmt(dayTrips)} trips started that day; the next busiest was ${second.d} with ${fmt(second.n)}.
 *
 * What it holds:
 * - The ${ZONE_COUNT} busiest TLC taxi zones, laid out as a hexagon cartogram from their real centroids.
 *   They hold ${((keptTrips / dayTrips) * 100).toFixed(1)}% of pickups; every other zone is folded into the nearest one,
 *   so city totals stay whole.
 * - Pickups by zone and hour, citywide pickups and fares by quarter hour, JFK pickups by quarter hour,
 *   and a usual Saturday: the mean of the other eight Saturdays from 4 October to 29 November 2025.
 * - Average fare, card tip share and trip length by zone and by hour, from trips with a fare and a
 *   distance under 100 miles. Tips are recorded for card trips only, so the tip share counts those.
 * - The ${TOP} most common destinations from each zone, with their trip counts and average miles.
 *   They cover ${((covered / odTotal) * 100).toFixed(0)}% of trips.
 *
 * Sources, read on ${READ_ON}:
 * - NYC Taxi and Limousine Commission, 2025 Yellow Taxi Trip Data, NYC Open Data
 *   https://data.cityofnewyork.us/Transportation/2025-Yellow-Taxi-Trip-Data/irx2-vgm4
 *   and NYC Taxi Zones https://data.cityofnewyork.us/Transportation/NYC-Taxi-Zones/8meu-9t5y
 *   Terms: NYC Open Data Law, NYC Administrative Code 23-502(d) (Local Law 11 of 2012): available without
 *   registration, licence or restrictions on use, provided a re-publisher names the source and version
 *   and describes any changes. Here: aggregated by zone, hour and quarter hour, as listed above.
 *   The TLC notes the trip data comes from technology providers
 *   and makes no representation as to its accuracy.
 * - NYC Taxi and Limousine Commission, monthly data reports (data_reports_monthly.csv)
 *   ${MONTHLY_URL}
 *   A separate TLC aggregate. For November 2025 it gives ${fmt(report.tripsPerDay)} yellow trips a day; the trip
 *   records above give ${fmt(Math.round(novAvg))}, ${(gap * 100).toFixed(1)}% apart. It also gives ${fmt(report.vehiclesPerDay)} cabs on the road a day,
 *   ${report.hoursPerVehicle} hours each, and ${report.minutesPerTrip} minutes a trip, which size the simulated fleet.
 *
 * Generated by scripts/taxi-fleet-data.mjs, do not edit by hand.
 */
`;

const body = `
export const TAXI_DAY = {
  date: "${DAY}",
  label: "1 November 2025",
  weekday: "Sat",
  trips: ${dayTrips},
  validTrips: ${validTrips},
  /** Average fare, card tip share and miles over the day. */
  fare: ${r2(dayFare)},
  tip: ${r1(dayTip)},
  miles: ${r2(dayMiles)},
  /** The TLC monthly report for November 2025. */
  vehiclesPerDay: ${report.vehiclesPerDay},
  hoursPerVehicle: ${report.hoursPerVehicle},
  minutesPerTrip: ${report.minutesPerTrip},
  monthTripsPerDay: ${report.tripsPerDay},
  /** Miles per hexagon step, fitted to the real top flows. */
  milesPerHex: ${r2(milesPerHex)},
} as const;

export const TAXI_DISTRICTS: { name: string; code: string }[] = ${JSON.stringify(DISTRICTS)};

/** TLC zone id, name, district, then the hexagon row and column. */
export const TAXI_ZONES: [id: number, name: string, district: number, row: number, col: number][] = [
${zones.map((z) => `  [${z.id}, ${JSON.stringify(z.name)}, ${z.district}, ${z.row}, ${z.col}],`).join("\n")}
];

/** Pickups by zone, then hour 0 to 23. */
export const TAXI_ZONE_HOURS: number[][] = [
${zh.map((row) => `  ${list(row)},`).join("\n")}
];

/** Citywide pickups by quarter hour, 96 of them from midnight. */
export const TAXI_QUARTERS: number[] = ${list(quarters)};
/** Citywide fares in whole dollars by quarter hour, by pickup time. */
export const TAXI_QUARTER_FARES: number[] = ${list(quarterFares.map(Math.round))};
/** JFK pickups by quarter hour. */
export const TAXI_JFK_QUARTERS: number[] = ${list(jfkQuarters)};
/** A usual Saturday's pickups by quarter hour. */
export const TAXI_USUAL: number[] = ${list(usual.map(Math.round))};

/** Average fare, card tip share in percent and average miles by pickup zone. */
export const TAXI_ZONE_STATS: [fare: number, tip: number, miles: number][] = ${JSON.stringify(zoneStats)};

/** Each zone's top destinations: zone index, trips and average miles in tenths. */
export const TAXI_FLOWS: [to: number, trips: number, tenths: number][][] = [
${top.map((l) => `  ${JSON.stringify(l)},`).join("\n")}
];
/** Drop-offs by zone over the day, for trips beyond the top destinations. */
export const TAXI_DROPOFFS: number[] = ${list(dropoffs)};
`;

writeFileSync(OUT, header + body);
console.log(`Wrote ${OUT}`);
console.log(`JFK pickups ${jfkQuarters.reduce((a, b) => a + b, 0)}, usual Saturday ${Math.round(usual.reduce((a, b) => a + b, 0))}, miles per hex ${milesPerHex.toFixed(2)}`);
console.log(`Day fare $${dayFare.toFixed(2)}, tip ${dayTip.toFixed(1)}%, ${dayMiles.toFixed(2)} mi; top flows cover ${((covered / odTotal) * 100).toFixed(1)}%`);
