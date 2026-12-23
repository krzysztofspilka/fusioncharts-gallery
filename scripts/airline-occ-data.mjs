/**
 * Builds src/components/dashboards/AirlineOcc.data.ts: real flights at eight US hubs on Sunday 22 June 2025,
 * the busiest day at TSA checkpoints up to then, in 10-minute buckets of Eastern time.
 *
 * Usage: `node scripts/airline-occ-data.mjs [work folder]`. It downloads the BTS on-time file for June 2025
 * (about 31 MB, needs `unzip` on the path) and two TSA pages into the work folder (default: a temporary folder).
 * Every carrier is added together: no airline is named in the output.
 *
 * Checks, which stop the script when they fail:
 * - TSA's count for the day matches the figure ABC's Good Morning America reported, and beats every earlier day.
 * - The BTS file's own Flights column agrees with the row count, and the day's network totals are what BTS rows say.
 */
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "airline-occ-"));
mkdirSync(WORK, { recursive: true });
const OUT = join(ROOT, "src/components/dashboards/AirlineOcc.data.ts");

const DAY = "2025-06-22";
const MONTH = "2025_6";
const BTS_ZIP = `https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_${MONTH}.zip`;
const TSA = (year) => `https://www.tsa.gov/travel/passenger-volumes/${year}`;
/** What ABC's Good Morning America reported on 30 June 2025: "nearly 3.1 million". */
const REPORTED = { low: 3_050_000, high: 3_100_000 };

/** The dashboard's hubs, in its order, with minutes to add to local time to get Eastern time in June. */
const HUBS = [
  ["ATL", 0],
  ["ORD", 60],
  ["DFW", 60],
  ["DEN", 120],
  ["JFK", 0],
  ["LAX", 180],
  ["SEA", 180],
  ["MIA", 0],
];
/** The operating day runs from 04:00 to 04:00 Eastern time, in 144 buckets of 10 minutes. */
const FROM = 4 * 60;
const BUCKETS = 144;
const METRICS = ["depSched", "dep", "d15", "delay", "cnx", "arrSched", "arr", "a14", "div", "carrier", "weather", "nas", "security", "late"];

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (data-fetch)" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

/** TSA's daily checkpoint counts from one year's page, as a map of ISO date to travellers. */
async function tsaYear(year) {
  const html = await (await import("node:fs/promises")).readFile(await get(TSA(year), `tsa-${year}.html`), "utf8");
  const out = new Map();
  for (const m of html.matchAll(/<td[^>]*>\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*<\/td>\s*<td[^>]*>\s*([\d,]+)\s*<\/td>/g)) {
    out.set(`${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`, Number(m[4].replace(/,/g, "")));
  }
  if (out.size < 300) throw new Error(`TSA ${year}: only ${out.size} days found`);
  return out;
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out;
}

const hhmm = (s) => {
  const n = Number(s);
  return Math.floor(n / 100) * 60 + (n % 100);
};
const dayOffset = (date) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAY}T00:00:00Z`)) / 60000);

async function main() {
  // 1. The story: TSA's busiest day up to then, confirmed by a second, independent report.
  const [y24, y25] = await Promise.all([tsaYear(2024), tsaYear(2025)]);
  const travellers = y25.get(DAY);
  if (!travellers || travellers < REPORTED.low || travellers > REPORTED.high) throw new Error(`TSA ${DAY}: ${travellers}, not "nearly 3.1 million"`);
  const earlier = [...y24.values(), ...[...y25].filter(([d]) => d < DAY).map(([, v]) => v)];
  if (Math.max(...earlier) >= travellers) throw new Error(`TSA ${DAY} was not a record`);
  console.log(`TSA ${DAY}: ${travellers.toLocaleString("en-US")} travellers, a record over ${earlier.length} earlier days`);

  // 2. The flights.
  const zip = await get(BTS_ZIP, `ontime-${MONTH}.zip`);
  let csv = readdirSync(WORK).find((f) => f.endsWith(`${MONTH}.csv`));
  if (!csv) {
    execFileSync("unzip", ["-o", "-q", zip, "-d", WORK]);
    csv = readdirSync(WORK).find((f) => f.endsWith(`${MONTH}.csv`));
  }
  if (!csv) throw new Error("No CSV in the BTS zip");

  const hubIndex = new Map(HUBS.map(([code], i) => [code, i]));
  const data = HUBS.map(() => Object.fromEntries(METRICS.map((m) => [m, new Array(BUCKETS).fill(0)])));
  const bucket = (et) => {
    const b = Math.floor((et - FROM) / 10);
    return b >= 0 && b < BUCKETS ? b : -1;
  };
  const put = (h, metric, et, v = 1) => {
    const b = bucket(et);
    if (b >= 0) data[h][metric][b] += v;
  };
  const network = { flights: 0, cancelled: 0, arrived: 0, a14: 0 };
  let rows = 0;
  let flightsColumn = 0;
  let col = null;

  const lines = createInterface({ input: createReadStream(join(WORK, csv)), crlfDelay: Infinity });
  for await (const line of lines) {
    const f = parseCsvLine(line);
    if (!col) {
      col = Object.fromEntries(f.map((name, i) => [name, i]));
      continue;
    }
    const date = f[col.FlightDate];
    const offset = dayOffset(date);
    if (offset < -1440 || offset > 1440) continue;
    const cancelled = f[col.Cancelled] === "1.00";
    const diverted = f[col.Diverted] === "1.00";
    if (offset === 0) {
      rows += 1;
      flightsColumn += Number(f[col.Flights]);
      network.flights += 1;
      if (cancelled) network.cancelled += 1;
      else if (!diverted && f[col.ArrDel15] !== "") {
        network.arrived += 1;
        if (f[col.ArrDel15] === "0.00") network.a14 += 1;
      }
    }
    const crsDep = hhmm(f[col.CRSDepTime]);
    const o = hubIndex.get(f[col.Origin]);
    if (o !== undefined) {
      const sched = offset + crsDep + HUBS[o][1];
      put(o, "depSched", sched);
      if (cancelled) put(o, "cnx", sched);
      else if (f[col.DepDelay] !== "") {
        const late = Number(f[col.DepDelay]);
        const at = sched + late;
        put(o, "dep", at);
        if (late < 15) put(o, "d15", at);
        put(o, "delay", at, Math.max(0, late));
      }
    }
    const d = hubIndex.get(f[col.Dest]);
    if (d !== undefined) {
      let arr = hhmm(f[col.CRSArrTime]);
      // BTS gives no arrival date. An arrival clock more than 6 h before the departure clock is the next day.
      if (arr + 360 < crsDep) arr += 1440;
      const sched = offset + arr + HUBS[d][1];
      put(d, "arrSched", sched);
      if (diverted) put(d, "div", sched);
      else if (!cancelled && f[col.ArrDelay] !== "") {
        const late = Number(f[col.ArrDelay]);
        const at = sched + late;
        put(d, "arr", at);
        if (late < 15) put(d, "a14", at);
        for (const [metric, name] of [
          ["carrier", "CarrierDelay"],
          ["weather", "WeatherDelay"],
          ["nas", "NASDelay"],
          ["security", "SecurityDelay"],
          ["late", "LateAircraftDelay"],
        ]) {
          const v = Number(f[col[name]] || 0);
          if (v > 0) put(d, metric, at, v);
        }
      }
    }
  }

  // 3. Checks on the file itself.
  if (rows === 0 || flightsColumn !== rows) throw new Error(`BTS ${DAY}: ${rows} rows but Flights adds to ${flightsColumn}`);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const totals = HUBS.map(([code], h) => ({ code, depSched: sum(data[h].depSched), dep: sum(data[h].dep), d15: sum(data[h].d15), cnx: sum(data[h].cnx), arr: sum(data[h].arr), a14: sum(data[h].a14), div: sum(data[h].div) }));
  for (const t of totals) {
    if (t.dep + t.cnx > t.depSched + 2) throw new Error(`${t.code}: more departures than scheduled`);
    console.log(`${t.code}: ${t.depSched} scheduled, ${t.dep} left (D15 ${((100 * t.d15) / t.dep).toFixed(1)}%), ${t.cnx} cancelled, ${t.arr} landed (A14 ${((100 * t.a14) / t.arr).toFixed(1)}%), ${t.div} diverted`);
  }
  const share = (100 * network.a14) / network.arrived;
  console.log(`Network ${DAY}: ${network.flights} flights, ${network.cancelled} cancelled, A14 ${share.toFixed(1)}%`);

  // 4. The module.
  const lines2 = HUBS.map(([code], h) => `  ${code}: {\n${METRICS.map((m) => `    ${m}: [${data[h][m].map((v) => Math.round(v)).join(",")}],`).join("\n")}\n  },`);
  const read = "23 December 2026";
  const text = `/**
 * Real flights at the dashboard's eight hubs on Sunday 22 June 2025, the busiest day at US airport
 * checkpoints up to then, with ${travellers.toLocaleString("en-US")} travellers screened. Every reporting carrier is added together.
 *
 * Each array has ${BUCKETS} buckets of 10 minutes, Eastern time, from 04:00 on 22 June to 04:00 on 23 June.
 * Departures count at the time they left and arrivals at the time they landed. Scheduled counts, cancellations and
 * diversions count at the scheduled time. Delay causes are minutes on arrivals 15 or more minutes late, as BTS records them.
 *
 * Sources, read ${read}:
 * - Bureau of Transportation Statistics, Reporting Carrier On-Time Performance, June 2025.
 *   ${BTS_ZIP}
 *   US government work, public domain. BTS is the official keeper of these figures.
 * - Transportation Security Administration, TSA checkpoint travel numbers, 2025.
 *   ${TSA(2025)}
 *   US government work, public domain.
 * - ABC News, Good Morning America, 30 June 2025: "nearly 3.1 million travelers on Sunday, June 22".
 *   https://www.goodmorningamerica.com/news/story/air-travel-hits-new-milestone-6-record-days-123347880
 *   Confirms the record independently. A plain fact, quoted only.
 *
 * Generated by scripts/airline-occ-data.mjs, do not edit by hand.
 */

export const REAL_DAY = { date: "${DAY}", label: "22 June 2025", short: "Sun 22 June 2025", day: 22, month: "Jun", travellers: ${travellers} };


export const REAL_BUCKETS = ${BUCKETS};
/** Minutes after midnight, Eastern time, where the first bucket starts. */
export const REAL_FROM = ${FROM};

export type RealMetric = ${METRICS.map((m) => `"${m}"`).join(" | ")};

/** Per hub, in the dashboard's hub order. */
export const REAL_HUBS: Record<string, Record<RealMetric, number[]>> = {
${lines2.join("\n")}
};

export const REAL_SOURCES = [
  { name: "BTS on-time data", url: "https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr" },
  { name: "TSA checkpoint numbers", url: "${TSA(2025)}" },
] as const;
`;
  writeFileSync(OUT, text);
  console.log(`Wrote ${OUT}`);
}

await main();
