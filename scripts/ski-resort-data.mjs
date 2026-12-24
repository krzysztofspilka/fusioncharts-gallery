/**
 * Fetches the Ski Resort Operations dashboard's real weather, checks it against a second source, and writes
 * src/components/dashboards/SkiResort.real.ts.
 *
 * Usage: `node scripts/ski-resort-data.mjs [work folder]`. It downloads about 9 MB into the work folder (default: a
 * temporary folder). Every source is open:
 * - NRCS SNOTEL site 485, Fremont Pass, Colorado, through NOAA NCEI's GHCN-Daily archive. Public domain.
 * - The NWS cooperative observer at Climax, 1.5 km away, through GHCN-Daily. Public domain.
 * - NOAA's HRRR model and ECMWF's ERA5 reanalysis, through Open-Meteo. CC BY 4.0.
 * The checks print how far the two sources of each figure are apart, and stop the script when a gap is over its
 * tolerance. Nothing is fetched at runtime.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/SkiResort.real.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "ski-real-"));
mkdirSync(WORK, { recursive: true });

/** The season the dashboard replays, both days included. */
const FIRST_DAY = "2025-12-01";
const LAST_DAY = "2026-04-12";
/** The hourly record starts a day early, so the first day has a day of history behind it. */
const HOURLY_FROM = "2025-11-30";
const HOURLY_TO = "2026-04-13";
const LAT = 39.38;
const LON = -106.2;
/** Read on this date. */
const READ = "2026-12-23";
/** The depth check stops in mid-March, when the observer's open site at Climax starts to melt out weeks earlier. */
const DEPTH_CHECK_TO = "2026-03-15";

const NCEI = "https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access";
const SOURCES = {
  snotel: `${NCEI}/USS0006K08S.csv`,
  coop: `${NCEI}/USC00051660.csv`,
  hrrr: `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&start_date=${HOURLY_FROM}&end_date=${HOURLY_TO}&hourly=temperature_2m,wind_speed_80m,wind_direction_80m&wind_speed_unit=ms&timezone=America%2FDenver&models=gfs_hrrr`,
  era5: `https://archive-api.open-meteo.com/v1/archive?latitude=${LAT}&longitude=${LON}&start_date=${HOURLY_FROM}&end_date=${HOURLY_TO}&hourly=temperature_2m,wind_speed_100m&wind_speed_unit=ms&timezone=America%2FDenver&models=era5`,
};

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file, "utf8");
}

// ---------------------------------------------------------------- dates

const DAY_MS = 86_400_000;
const dayIndex = (date) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / DAY_MS);
const dateOf = (i) => new Date(Date.parse(`${FIRST_DAY}T00:00:00Z`) + i * DAY_MS).toISOString().slice(0, 10);
const DAYS = dayIndex(LAST_DAY) + 1;
const HOURLY_DAYS = Math.round((Date.parse(`${HOURLY_TO}T00:00:00Z`) - Date.parse(`${HOURLY_FROM}T00:00:00Z`)) / DAY_MS) + 1;

// ---------------------------------------------------------------- GHCN-Daily

/** The cells of one CSV line, quoted or empty. */
const cellsOf = (line) => [...line.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map((m) => m[1] ?? m[2] ?? "");

/** One station's days in the season, with GHCN-Daily units turned into cm and °C. */
function ghcn(csv) {
  const lines = csv.trim().split("\n");
  const head = cellsOf(lines[0]);
  const col = (name) => head.indexOf(name);
  const out = new Map();
  for (const line of lines.slice(1)) {
    const date = line.slice(15, 25);
    if (date < FIRST_DAY || date > HOURLY_TO) continue;
    const cells = cellsOf(line);
    const num = (name, scale) => {
      const i = col(name);
      const raw = i >= 0 ? String(cells[i] ?? "").trim() : "";
      return raw === "" ? null : Number(raw) * scale;
    };
    out.set(date, {
      depth: num("SNWD", 0.1),
      snow: num("SNOW", 0.1),
      water: num("PRCP", 0.01),
      tmax: num("TMAX", 0.1),
      tmin: num("TMIN", 0.1),
    });
  }
  return out;
}

/** A daily series over the season, with short gaps filled from the days either side. `lag` reads a later day. */
function series(map, key, lag = 0) {
  const raw = Array.from({ length: DAYS }, (_, i) => map.get(dateOf(i + lag))?.[key] ?? null);
  return raw.map((v, i) => {
    if (v !== null) return v;
    const before = raw.slice(0, i).findLast((x) => x !== null);
    const after = raw.slice(i + 1).find((x) => x !== null);
    if (before === undefined && after === undefined) throw new Error(`no ${key} near ${dateOf(i)}`);
    return ((before ?? after) + (after ?? before)) / 2;
  });
}

// ---------------------------------------------------------------- Open-Meteo hourly

/** Hourly values keyed by local time, with the hour the clocks skip in March filled from its neighbours. */
function hourly(json, key) {
  const h = JSON.parse(json).hourly;
  const byTime = new Map();
  h.time.forEach((t, i) => {
    if (!byTime.has(t) && h[key][i] !== null) byTime.set(t, h[key][i]);
  });
  const out = [];
  for (let d = 0; d < HOURLY_DAYS; d++) {
    const date = new Date(Date.parse(`${HOURLY_FROM}T00:00:00Z`) + d * DAY_MS).toISOString().slice(0, 10);
    for (let hr = 0; hr < 24; hr++) out.push(byTime.get(`${date}T${String(hr).padStart(2, "0")}:00`) ?? null);
  }
  return out.map((v, i) => {
    if (v !== null) return v;
    const before = out.slice(0, i).findLast((x) => x !== null);
    const after = out.slice(i + 1).find((x) => x !== null);
    return key.includes("direction") ? (before ?? after) : ((before ?? after) + (after ?? before)) / 2;
  });
}

// ---------------------------------------------------------------- checks

const notes = [];
function check(name, value, ok, detail) {
  const line = `${name}: ${detail}`;
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
  if (!ok) throw new Error(`check failed: ${line}`);
  notes.push(line);
  return value;
}
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const mae = (a, b) => mean(a.map((v, i) => Math.abs(v - b[i])));
const argmin = (a) => a.reduce((best, v, i) => (v < a[best] ? i : best), 0);
const argmax = (a) => a.reduce((best, v, i) => (v > a[best] ? i : best), 0);

function spearman(a, b) {
  const rank = (x) => {
    const order = x.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    const r = new Array(x.length);
    order.forEach(([, i], k) => (r[i] = k));
    return r;
  };
  const ra = rank(a);
  const rb = rank(b);
  const ma = mean(ra);
  const mb = mean(rb);
  const cov = ra.reduce((s, v, i) => s + (v - ma) * (rb[i] - mb), 0);
  return cov / Math.sqrt(ra.reduce((s, v) => s + (v - ma) ** 2, 0) * rb.reduce((s, v) => s + (v - mb) ** 2, 0));
}

// ---------------------------------------------------------------- run

const [snotelCsv, coopCsv, hrrrJson, era5Json] = await Promise.all([
  get(SOURCES.snotel, "USS0006K08S.csv"),
  get(SOURCES.coop, "USC00051660.csv"),
  get(SOURCES.hrrr, "hrrr.json"),
  get(SOURCES.era5, "era5.json"),
]);
const snotel = ghcn(snotelCsv);
const coop = ghcn(coopCsv);
const depth = series(snotel, "depth");
const depthCoop = series(coop, "depth");
const newSnow = series(coop, "snow");
const water = series(snotel, "water");
const tmax = series(snotel, "tmax");
const tmin = series(snotel, "tmin");
// The observer reads at 08:00, so a day's high is on the next morning's record.
const tmaxCoop = series(coop, "tmax", 1);
const tminCoop = series(coop, "tmin");
const wind = hourly(hrrrJson, "wind_speed_80m");
const dir = hourly(hrrrJson, "wind_direction_80m");
const temp = hourly(hrrrJson, "temperature_2m");
const windEra = hourly(era5Json, "wind_speed_100m");
const tempEra = hourly(era5Json, "temperature_2m");

console.log(`${DAYS} days from ${FIRST_DAY} to ${LAST_DAY}, ${wind.length} hours of model weather`);

// Snow depth: SNOTEL against the observer at Climax, while both sites hold their snow.
const checkTo = dayIndex(DEPTH_CHECK_TO) + 1;
const depthGap = mae(depth.slice(0, checkTo), depthCoop.slice(0, checkTo));
check("Snow depth, Fremont Pass against Climax", depthGap, depthGap <= 6, `mean gap ${depthGap.toFixed(1)} cm, 1 Dec to 15 Mar, tolerance 6 cm`);
const peak = argmax(depth.slice(0, checkTo));
const peakCoop = argmax(depthCoop.slice(0, checkTo));
check(
  "Deepest snow by mid-March",
  peak,
  Math.abs(depth[peak] - depthCoop[peakCoop]) <= 8,
  `${depth[peak].toFixed(0)} cm at Fremont Pass on ${dateOf(peak)}, ${depthCoop[peakCoop].toFixed(0)} cm at Climax on ${dateOf(peakCoop)}, tolerance 8 cm`,
);

// Snowfall: Climax's measured new snow against the water SNOTEL weighed in the same days.
const snowTotal = newSnow.reduce((a, v) => a + v, 0);
const waterTotal = water.reduce((a, v) => a + v, 0);
const ratio = snowTotal / waterTotal;
check("Season snowfall", ratio, ratio >= 7 && ratio <= 20, `${snowTotal.toFixed(0)} cm of snow at Climax, ${(waterTotal * 10).toFixed(0)} mm of water at Fremont Pass, ${ratio.toFixed(1)} to 1, tolerance 7 to 20`);

// Daily temperatures at the two stations.
const tGap = Math.max(mae(tmax, tmaxCoop), mae(tmin, tminCoop));
check(
  "Daily highs and lows, Fremont Pass against Climax",
  tGap,
  tGap <= 3,
  `mean gap ${mae(tmax, tmaxCoop).toFixed(1)} °C for highs, read the next morning at Climax, and ${mae(tmin, tminCoop).toFixed(1)} °C for lows, tolerance 3 °C`,
);
const coldest = argmin(tmin);
const coldestCoop = argmin(tminCoop);
check(
  "Coldest morning",
  coldest,
  Math.abs(coldest - coldestCoop) <= 1 && Math.abs(tmin[coldest] - tminCoop[coldestCoop]) <= 3,
  `${tmin[coldest].toFixed(1)} °C at Fremont Pass on ${dateOf(coldest)}, ${tminCoop[coldestCoop].toFixed(1)} °C at Climax on ${dateOf(coldestCoop)}`,
);

// The model's hourly air temperature against the station's daily highs and lows.
const dayHours = (a, i) => a.slice((i + 1) * 24, (i + 2) * 24);
const modelMax = Array.from({ length: DAYS }, (_, i) => Math.max(...dayHours(temp, i)));
const modelMin = Array.from({ length: DAYS }, (_, i) => Math.min(...dayHours(temp, i)));
const mGap = Math.max(mae(modelMax, tmax), mae(modelMin, tmin));
check("HRRR air against SNOTEL", mGap, mGap <= 3.5, `mean gap ${mae(modelMax, tmax).toFixed(1)} °C for highs, ${mae(modelMin, tmin).toFixed(1)} °C for lows, tolerance 3.5 °C`);
const eraGap = mae(temp, tempEra);
check("HRRR air against ERA5, hourly", eraGap, eraGap <= 3.5, `mean gap ${eraGap.toFixed(1)} °C, tolerance 3.5 °C`);

// Wind: the two models must agree on which days were windy while the lifts ran, 09:00 to 16:00.
const opMax = (a) => Array.from({ length: DAYS }, (_, i) => Math.max(...dayHours(a, i).slice(9, 17)));
const windDay = opMax(wind);
const windDayEra = opMax(windEra);
const rho = spearman(windDay, windDayEra);
check("Windy days, HRRR against ERA5", rho, rho >= 0.6, `rank correlation ${rho.toFixed(2)} of the daily highest wind from 09:00 to 16:00, tolerance 0.6`);
const rankOf = (a) => {
  const order = a.map((v, i) => [v, i]).sort((p, q) => q[0] - p[0]).map(([, i]) => i);
  return a.map((_, i) => order.indexOf(i) + 1);
};
const rankHrrr = rankOf(windDay);
const rankEra = rankOf(windDayEra);
const storm = windDay.map((_, i) => i).sort((a, b) => Math.max(rankHrrr[a], rankEra[a]) - Math.max(rankHrrr[b], rankEra[b]) || rankHrrr[a] - rankHrrr[b])[0];
const stormHours = dayHours(wind, storm).slice(9, 17);
const stormPeak = 9 + argmax(stormHours);
check(
  "Storm day",
  storm,
  rankHrrr[storm] <= 3 && rankEra[storm] <= 3,
  `${dateOf(storm)}, number ${rankHrrr[storm]} in HRRR (${windDay[storm].toFixed(1)} m/s) and number ${rankEra[storm]} in ERA5 (${windDayEra[storm].toFixed(1)} m/s), peak at ${stormPeak}:00`,
);

// ---------------------------------------------------------------- write

const ints = (a, scale = 1) => a.map((v) => Math.round(v * scale)).join(",");
const tenths = (a) => a.map((v) => Number(v.toFixed(1))).join(",");

const module = `/**
 * Real weather for the Ski Resort Operations dashboard: the 2025–26 winter at Fremont Pass, Colorado, 3,475 m, which
 * the fictional Mont Selvane replays. Written by scripts/ski-resort-data.mjs; do not edit by hand.
 *
 * Sources, all read ${READ}:
 * - Snow depth and daily highs and lows: NRCS SNOTEL site 485, Fremont Pass, through NOAA NCEI GHCN-Daily station
 *   USS0006K08S. ${SOURCES.snotel}
 *   US Government work, public domain.
 * - New snow, and a second depth and temperature record: the NWS cooperative observer at Climax, 1.5 km away at
 *   3,458 m, GHCN-Daily station USC00051660. ${SOURCES.coop}
 *   US Government work, public domain.
 * - Hourly wind at 80 m and air at 2 m: NOAA HRRR, 3 km grid, through the Open-Meteo Historical Forecast API.
 *   https://open-meteo.com/en/docs/historical-forecast-api Open-Meteo data is CC BY 4.0; HRRR is public domain.
 * - Check only: ECMWF ERA5 hourly wind at 100 m and air, through the Open-Meteo Historical Weather API.
 *   https://open-meteo.com/en/docs/historical-weather-api CC BY 4.0.
 *
 * Checks, with the tolerance the script stops at:
${notes.map((n) => ` * - ${n}.`).join("\n")}
 *
 * The lifts, their queues and the skiers on them are simulated, and follow this weather.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "NRCS SNOTEL", url: "https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/USS0006K08S.csv" },
  { name: "NWS observer at Climax", url: "https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/USC00051660.csv" },
  { name: "NOAA HRRR via Open-Meteo", url: "https://open-meteo.com/en/docs/historical-forecast-api" },
] as const;

/** The first day of the replayed season, local time. */
export const SEASON_START = "${FIRST_DAY}";
export const SEASON_DAYS = ${DAYS};

/** Snow depth at Fremont Pass at the start of each day, cm. */
export const DEPTH = [${ints(depth)}];
/** Snow depth at Climax each morning, cm, the second record. */
export const DEPTH_CLIMAX = [${ints(depthCoop)}];
/** New snow at Climax in the 24 hours to 08:00, cm. */
export const NEW_SNOW = [${tenths(newSnow)}];
/** Daily high at Fremont Pass, °C. */
export const T_MAX = [${tenths(tmax)}];

/** Hourly from 00:00 local time the day before the season, HRRR at Fremont Pass: wind at 80 m in tenths of m/s. */
export const WIND = [${ints(wind, 10)}];
/** Where that wind blows from, degrees. */
export const DIR = [${ints(dir)}];
/** Air at 2 m, tenths of °C. */
export const AIR = [${ints(temp, 10)}];

/** The windiest lift hours of the season, which HRRR and ERA5 both rank in their top three days. */
export const STORM = { day: ${storm}, peakHour: ${stormPeak} };
`;
writeFileSync(OUT, module);
console.log(`wrote ${OUT}, ${module.length} bytes`);
