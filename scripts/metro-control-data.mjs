/**
 * Builds src/components/dashboards/MetroControl.data.ts: real hourly subway entries for four New York City subway
 * lines on one day, from the MTA's open data on data.ny.gov.
 *
 * Usage: `node scripts/metro-control-data.mjs`. It runs a few Socrata (SoQL) queries that return small aggregated
 * JSON, so nothing large is downloaded. It stops when the two MTA datasets disagree on the day's total by more than
 * 0.5%, or when the day is no longer the busiest subway day since the pandemic, counted from April 2020.
 *
 * Sources, both published by the MTA on the New York State open data portal under the OPEN-NY Terms of Use (free to
 * use and reuse, no attribution required):
 * - MTA Subway Hourly Ridership: Beginning 2025, https://data.ny.gov/d/5wq4-mkjj (entries by station complex and hour)
 * - MTA Daily Ridership and Traffic: Beginning 2020, https://data.ny.gov/d/sayj-mze2 (subway total by day)
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../src/components/dashboards/MetroControl.data.ts", import.meta.url));
const DAY = "2026-10-29";
const NEXT = "2026-10-30";
const READ = "23 December 2026";

/** Four lines that interchange in a ring: 1 and 7 at Times Sq, 7 and G at Court Sq, G and L at Lorimer St, L and 1 at 14 St. */
const LINES = [
  {
    code: "1",
    name: "1 line",
    stations: [
      ["Van Cortlandt Park-242 St", "242", 293],
      ["238 St", "238", 294],
      ["231 St", "231", 295],
      ["Marble Hill-225 St", "225", 296],
      ["215 St", "215", 297],
      ["207 St", "207", 298],
      ["Dyckman St", "DYK", 299],
      ["191 St", "191", 300],
      ["181 St", "181", 301],
      ["168 St-Washington Hts", "168", 605],
      ["157 St", "157", 303],
      ["145 St", "145", 304],
      ["137 St-City College", "137", 305],
      ["125 St", "125", 306],
      ["116 St-Columbia University", "116", 307],
      ["Cathedral Pkwy (110 St)", "110", 308],
      ["103 St", "103", 309],
      ["96 St", "96", 310],
      ["86 St", "86", 311],
      ["79 St", "79", 312],
      ["72 St", "72", 313],
      ["66 St-Lincoln Center", "66", 314],
      ["59 St-Columbus Circle", "59", 614],
      ["50 St", "50", 316],
      ["Times Sq-42 St", "TSQ", 611],
      ["34 St-Penn Station", "34", 318],
      ["28 St", "28", 319],
      ["23 St", "23", 320],
      ["18 St", "18", 321],
      ["14 St", "14", 601],
      ["Christopher St-Stonewall", "CHR", 323],
      ["Houston St", "HOU", 324],
      ["Canal St", "CNL", 325],
      ["Franklin St", "FRK", 326],
      ["Chambers St", "CHM", 327],
      ["WTC Cortlandt", "WTC", 328],
      ["Rector St", "REC", 329],
      ["South Ferry", "SFY", 635],
    ],
  },
  {
    code: "7",
    name: "7 line",
    stations: [
      ["34 St-Hudson Yards", "HYD", 471],
      ["Times Sq-42 St", "TSQ", 611],
      ["5 Av", "5AV", 609],
      ["Grand Central-42 St", "GCT", 610],
      ["Vernon Blvd-Jackson Av", "VER", 464],
      ["Hunters Point Av", "HPA", 463],
      ["Court Sq", "CSQ", 606],
      ["Queensboro Plaza", "QBP", 461],
      ["33 St-Rawson St", "33", 460],
      ["40 St-Lowery St", "40", 459],
      ["46 St-Bliss St", "46", 458],
      ["52 St", "52", 457],
      ["61 St-Woodside", "61", 456],
      ["69 St", "69", 455],
      ["74 St-Broadway", "74", 616],
      ["82 St-Jackson Hts", "82", 453],
      ["90 St-Elmhurst Av", "90", 452],
      ["Junction Blvd", "JUN", 451],
      ["103 St-Corona Plaza", "CPZ", 450],
      ["111 St", "111", 449],
      ["Mets-Willets Point", "MWP", 448],
      ["Flushing-Main St", "FMS", 447],
    ],
  },
  {
    code: "L",
    name: "L line",
    stations: [
      ["8 Av", "8AV", 618],
      ["6 Av", "6AV", 601],
      ["Union Sq-14 St", "USQ", 602],
      ["3 Av", "3AV", 118],
      ["1 Av", "1AV", 119],
      ["Bedford Av", "BED", 120],
      ["Lorimer St", "LOR", 629],
      ["Graham Av", "GRM", 122],
      ["Grand St", "GRD", 123],
      ["Montrose Av", "MON", 124],
      ["Morgan Av", "MOR", 125],
      ["Jefferson St", "JEF", 126],
      ["DeKalb Av", "DEK", 127],
      ["Myrtle-Wyckoff Avs", "MYW", 630],
      ["Halsey St", "HAL", 129],
      ["Wilson Av", "WIL", 130],
      ["Bushwick Av-Aberdeen St", "BUS", 131],
      ["Broadway Junction", "BWJ", 621],
      ["Atlantic Av", "ATL", 133],
      ["Sutter Av", "SUT", 134],
      ["Livonia Av", "LIV", 135],
      ["New Lots Av", "NLT", 136],
      ["East 105 St", "105", 137],
      ["Canarsie-Rockaway Pkwy", "RPK", 138],
    ],
  },
  {
    code: "G",
    name: "G line",
    stations: [
      ["Court Sq", "CSQ", 606],
      ["21 St", "21", 282],
      ["Greenpoint Av", "GPT", 283],
      ["Nassau Av", "NAS", 284],
      ["Metropolitan Av", "MET", 629],
      ["Broadway", "BWY", 286],
      ["Flushing Av", "FLU", 287],
      ["Myrtle-Willoughby Avs", "MYR", 288],
      ["Bedford-Nostrand Avs", "BNA", 289],
      ["Classon Av", "CLA", 290],
      ["Clinton-Washington Avs", "CWA", 291],
      ["Fulton St", "FUL", 292],
      ["Hoyt-Schermerhorn Sts", "HOY", 175],
      ["Bergen St", "BER", 236],
      ["Carroll St", "CAR", 237],
      ["Smith-9 Sts", "SMI", 238],
      ["4 Av-9 St", "4AV", 608],
      ["7 Av", "7AV", 240],
      ["15 St-Prospect Park", "15", 241],
      ["Fort Hamilton Pkwy", "FTH", 242],
      ["Church Av", "CHU", 243],
    ],
  },
];

async function soql(id, params) {
  const url = new URL(`https://data.ny.gov/resource/${id}.json`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json();
}

const sameDay = `transit_timestamp >= '${DAY}T00:00:00' AND transit_timestamp < '${NEXT}T00:00:00' AND transit_mode = 'subway'`;

const [hourlyRows, complexRows, dailyRows, topRows] = await Promise.all([
  soql("5wq4-mkjj", {
    $select: "station_complex_id, date_extract_hh(transit_timestamp) AS h, sum(ridership) AS r",
    $where: sameDay,
    $group: "station_complex_id, h",
    $limit: "50000",
  }),
  soql("5wq4-mkjj", {
    $select: "station_complex_id, station_complex, max(latitude) AS lat, max(longitude) AS lon",
    $where: sameDay,
    $group: "station_complex_id, station_complex",
    $limit: "5000",
  }),
  soql("sayj-mze2", { $where: `mode = 'Subway' AND date = '${DAY}T00:00:00'` }),
  soql("sayj-mze2", { $where: "mode = 'Subway' AND date >= '2020-04-01T00:00:00'", $order: "count::number DESC", $limit: "3" }),
]);

/* Hourly entries by complex, and for the whole subway. */
const byComplex = new Map();
const system = new Array(24).fill(0);
for (const row of hourlyRows) {
  const id = Number(row.station_complex_id);
  const h = Number(row.h);
  const r = Number(row.r);
  if (!byComplex.has(id)) byComplex.set(id, new Array(24).fill(0));
  byComplex.get(id)[h] += r;
  system[h] += r;
}
const complexes = new Map(complexRows.map((c) => [Number(c.station_complex_id), { name: c.station_complex, lat: Number(c.lat), lon: Number(c.lon) }]));

/* Cross-checks: the two datasets agree on the day, and the day is the busiest since April 2020. */
const hourlyTotal = system.reduce((a, b) => a + b, 0);
const dailyTotal = Number(dailyRows[0]?.count);
const gap = Math.abs(hourlyTotal - dailyTotal) / dailyTotal;
console.log(`Subway entries on ${DAY}: hourly dataset ${Math.round(hourlyTotal)}, daily dataset ${dailyTotal}, gap ${(gap * 100).toFixed(3)}%`);
if (!(gap < 0.005)) throw new Error("The two MTA datasets disagree by more than 0.5%");
const top = topRows[0];
console.log(`Busiest subway day since April 2020: ${top.date.slice(0, 10)}, ${top.count}`);
if (top.date.slice(0, 10) !== DAY) throw new Error(`${DAY} is no longer the busiest day`);

/** Routes that serve a complex, read from the route lists in its name, such as "(1,2,3,7,A,C,E,N,Q,R,W,S)". */
function routesOf(name) {
  const routes = new Set();
  for (const group of name.matchAll(/\(([^)]*)\)/g))
    for (const token of group[1].split(",").map((t) => t.trim())) if (/^[0-9A-Z]{1,2}$/.test(token)) routes.add(token);
  return routes.size;
}

const toRad = (d) => (d * Math.PI) / 180;
function kmBetween(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

let lineTotal = 0;
const lines = LINES.map((line) => {
  let km = 0;
  let prev = null;
  const stations = line.stations.map(([name, code, id]) => {
    const c = complexes.get(id);
    const hours = byComplex.get(id);
    if (!c || !hours) throw new Error(`No data for complex ${id}, ${name}`);
    const routes = routesOf(c.name);
    if (!routes) throw new Error(`No routes in "${c.name}"`);
    // Track runs a little longer than the straight line between stations.
    if (prev) km += Math.max(0.35, kmBetween(prev, c) * 1.1);
    prev = c;
    const hourly = hours.map((v) => Math.round(v / routes));
    lineTotal += hourly.reduce((a, b) => a + b, 0);
    return { name, code, complex: id, routes, km: Number(km.toFixed(2)), hourly };
  });
  return { code: line.code, name: line.name, stations };
});
console.log(`Entries attributed to the four lines: ${lineTotal}, ${lines.reduce((a, l) => a + l.stations.length, 0)} stations`);

const label = new Date(`${DAY}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const weekday = new Date(`${DAY}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

const row = (a) => `[${a.join(", ")}]`;
const ts = `/**
 * Real subway entries on ${weekday} ${label}, the busiest New York City subway day since the pandemic, for four
 * lines: the 1, 7, L and G, which interchange in a ring. Each station has its entries for every hour of the day.
 *
 * A station complex that serves several routes, such as Times Sq-42 St, has its entries split evenly between the
 * routes listed in its name, so a station here carries its line's share only. Entries are taps and swipes at the
 * gates: riders who change lines inside the system are not counted again.
 *
 * Sources, read on ${READ}, both published by the MTA on the New York State open data portal under the
 * OPEN-NY Terms of Use (free to use and reuse, no attribution required):
 * - MTA Subway Hourly Ridership: Beginning 2025, https://data.ny.gov/d/5wq4-mkjj
 *   Hourly entries by station complex. The whole subway adds up to ${Math.round(hourlyTotal).toLocaleString("en-US")} that day.
 * - MTA Daily Ridership and Traffic: Beginning 2020, https://data.ny.gov/d/sayj-mze2
 *   The subway's daily total, ${dailyTotal.toLocaleString("en-US")}, the highest in the dataset since April 2020.
 * The record is confirmed by the Governor of New York's release of 2 November 2026 and by Time Out New York on
 * 3 November 2026, which both give 4.72 million riders as the highest post-pandemic day.
 *
 * Station distances come from each complex's coordinates in the hourly dataset, 10% longer than a straight line.
 *
 * Generated by scripts/metro-control-data.mjs, do not edit by hand.
 */

export interface RealStation {
  name: string;
  /** Short label for the diagram. Interchanges share a code where they are one station. */
  code: string;
  /** MTA station complex id. */
  complex: number;
  /** Routes that serve the complex; its entries are split evenly between them. */
  routes: number;
  /** Track km from the line's first station. */
  km: number;
  /** Entries in each hour, from 00:00. */
  hourly: number[];
}

export interface RealLine {
  code: string;
  name: string;
  stations: RealStation[];
}

export const REAL_DAY = { iso: "${DAY}", label: "${label}", weekday: "${weekday}" };

/** The subway's total on the day, from the daily dataset. */
export const SUBWAY_DAY_TOTAL = ${dailyTotal};

/** Entries across the whole subway in each hour, from the hourly dataset. */
export const SUBWAY_HOURLY = ${row(system.map(Math.round))};

export const REAL_SOURCES = [
  { name: "MTA hourly ridership", url: "https://data.ny.gov/d/5wq4-mkjj" },
  { name: "MTA daily ridership", url: "https://data.ny.gov/d/sayj-mze2" },
  { name: "Governor of New York", url: "https://governor.ny.gov/news/governor-hochul-announces-subway-ridership-reaches-historic-high-marathon-sunday" },
  { name: "Time Out New York", url: "https://www.timeout.com/newyork/news/the-mta-just-had-its-busiest-sunday-ever-thanks-to-the-nyc-marathon-and-halloween-hangovers-110326" },
];

export const REAL_LINES: RealLine[] = [
${lines
  .map(
    (l) => `  {
    code: "${l.code}",
    name: "${l.name}",
    stations: [
${l.stations.map((s) => `      { name: ${JSON.stringify(s.name)}, code: "${s.code}", complex: ${s.complex}, routes: ${s.routes}, km: ${s.km}, hourly: ${row(s.hourly)} },`).join("\n")}
    ],
  },`,
  )
  .join("\n")}
];
`;
writeFileSync(OUT, ts);
console.log(`Wrote ${OUT}`);
