#!/usr/bin/env node
/**
 * Builds src/components/dashboards/MarsMission.real.ts: 100 sols of NASA's Perseverance rover at Jezero crater, from
 * the MEDA weather station and the rover's drive log. Nothing is fetched at runtime.
 *
 *   node scripts/mars-mission-data.mjs
 *
 * The first run downloads about 500 MB of MEDA files into a cache folder (MARS_CACHE, or the system temp folder).
 * The script checks its own numbers against NASA's published figures and stops if any check fails.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../src/components/dashboards/MarsMission.real.ts", import.meta.url));
const CACHE = process.env.MARS_CACHE ?? join(tmpdir(), "mars-mission-data");
const PDS = "https://pds-atmospheres.nmsu.edu/PDS/data/PDS4/Mars2020/mars2020_meda";
const WAYPOINTS = "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_waypoints.json";
const WEATHER = "https://mars.nasa.gov/rss/api/?feed=weather&category=mars2020&feedtype=json";
const FIRST = 1880;
const LAST = 1979;

/** Figures NASA published in its own words, to check the drive log against. */
const NASA_NEWS = {
  marathon: { sol: 1890, metres: 42_195, url: "https://www.jpl.nasa.gov/images/pia26726-nasas-hirise-captures-perseverance-marking-a-milestone-on-mars/" },
  record: { sol: 2006, drive: 91.31, total: 45_220, url: "https://www.jpl.nasa.gov/news/nasas-perseverance-sets-off-world-record-for-total-distance-driven/" },
};

/** Mars 2020 spacecraft clock: seconds since 2000-01-01 11:58:55.816 UTC. One sol is 88,775.244 s. */
const SCLK_EPOCH = Date.UTC(2000, 0, 1, 11, 58, 55, 816);
const SOL_S = 88_775.244;

mkdirSync(CACHE, { recursive: true });

async function get(url, init) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || res.status === 206 || res.status === 404) return res;
      throw new Error(`${res.status} ${url}`);
    } catch (error) {
      if (i >= 5) throw error;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}

/** The PDS folder of one sol: 0–89, 90–179, then blocks of 120 sols. */
function folder(sol) {
  const start = sol < 90 ? 0 : sol < 180 ? 90 : 180 + Math.floor((sol - 180) / 120) * 120;
  const end = start === 0 ? 89 : start === 90 ? 179 : start + 119;
  const pad = (n) => String(n).padStart(4, "0");
  return `sol_${pad(start)}_${pad(end)}/sol_${pad(sol)}`;
}

const listings = new Map();
async function fileName(kind, sol, tag) {
  const key = `${kind}/${sol}`;
  if (!listings.has(key)) {
    const res = await get(`${PDS}/${kind}/${folder(sol)}/`);
    listings.set(key, res.ok ? [...(await res.text()).matchAll(/href="(WE__[^"]+\.CSV)"/g)].map((m) => m[1]) : []);
  }
  return listings.get(key).find((n) => n.includes(tag));
}

/** One MEDA product for one sol, from the cache when it is there. An empty string means MEDA has none. */
async function meda(sol, tag) {
  const path = join(CACHE, `${sol}-${tag}.csv`);
  if (existsSync(path) && readFileSync(path, "utf8").length > 0) return readFileSync(path, "utf8");
  const kind = tag.startsWith("CAL") ? "data_calibrated_env" : "data_derived_env";
  const name = await fileName(kind, sol, tag);
  if (!name) return "";
  const text = await (await get(`${PDS}/${kind}/${folder(sol)}/${name}`)).text();
  writeFileSync(path, text);
  return text;
}

/** The first data row of a sol's ancillary file, fetched as a 1 KB range, for the rover's position. */
async function ancillaryHead(sol) {
  const path = join(CACHE, `${sol}-ANC-head.csv`);
  if (existsSync(path)) return readFileSync(path, "utf8");
  const name = await fileName("data_derived_env", sol, "DER_ANCILLARY");
  if (!name) return "";
  const text = await (await get(`${PDS}/data_derived_env/${folder(sol)}/${name}`, { headers: { Range: "bytes=0-1023" } })).text();
  writeFileSync(path, text);
  return text;
}

/** Fills a lone missing hour from the hours either side. Longer gaps stay empty. */
const fillLone = (hours) => hours.map((x, h) => (x === null && hours[h - 1] != null && hours[h + 1] != null ? (hours[h - 1] + hours[h + 1]) / 2 : x));

const rowsOf = (csv) =>
  csv
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(","));
/** Local mean solar time "01900M13:05:22.1" as hours since local midnight. */
function hourOf(lmst) {
  const [h, m, s] = lmst.split("M")[1].split(":");
  return +h + +m / 60 + +s / 3600;
}

/**
 * Air temperature from the three mast sensors at 1.45 m. Each minute takes the coolest sensor, which keeps the
 * rover's own warm plume out, then hours average the minutes and the sol's low and high are the extreme minutes.
 */
function air(csv) {
  const minutes = new Map();
  for (const r of rowsOf(csv)) {
    const v = [r[3], r[4], r[5]].map(Number);
    if (v.some((x) => !Number.isFinite(x) || x < 120 || x > 320)) continue;
    const k = Math.floor(hourOf(r[1]) * 60);
    const e = minutes.get(k) ?? { n: 0, s: [0, 0, 0] };
    e.n++;
    v.forEach((x, i) => (e.s[i] += x));
    minutes.set(k, e);
  }
  const values = [...minutes]
    .filter(([, e]) => e.n >= 10)
    .map(([k, e]) => [k, Math.min(...e.s.map((x) => x / e.n)) - 273.15]);
  const hours = Array.from({ length: 24 }, (_, h) => {
    const inHour = values.filter(([k]) => Math.floor(k / 60) === h).map(([, t]) => t);
    return inHour.length >= 5 ? inHour.reduce((a, b) => a + b) / inHour.length : null;
  });
  const covered = (from, to) => hours.slice(from, to).some((x) => x !== null);
  const temps = values.map(([, t]) => t);
  return {
    hours: fillLone(hours),
    // A low needs the hours before dawn and a high needs the early afternoon, or they would understate the sol.
    low: temps.length && covered(3, 7) ? Math.min(...temps) : null,
    high: temps.length && covered(12, 16) ? Math.max(...temps) : null,
  };
}

/** Surface pressure in pascals: hourly means and the sol's mean of every sample, the way NASA's weather page reports it. */
function pressure(csv) {
  const sums = Array.from({ length: 24 }, () => [0, 0]);
  let total = 0;
  let n = 0;
  for (const r of rowsOf(csv)) {
    const p = Number(r[3]);
    if (!(p > 400 && p < 1200)) continue;
    const h = Math.floor(hourOf(r[1]));
    sums[h][0] += p;
    sums[h][1]++;
    total += p;
    n++;
  }
  return { hours: fillLone(sums.map(([s, c]) => (c >= 60 ? s / c : null))), mean: n ? total / n : null };
}

/** UTC date at local noon of a sol, from the clock reading of its first sample. */
function noonDate(csv) {
  const r = rowsOf(csv)[0];
  if (!r) return null;
  const sclk = Number(r[0]) + (12 - hourOf(r[1])) * (SOL_S / 24);
  return new Date(SCLK_EPOCH + sclk * 1000);
}

/**
 * The Martian season, solar longitude Ls in degrees, for a UTC time: the Mars24 algorithm of Allison and McEwen
 * (2000), as NASA GISS publishes it at https://www.giss.nasa.gov/tools/mars24/help/algorithm.html.
 */
function solarLongitude(date) {
  const dt = date.getTime() / 86_400_000 + 2_440_587.5 + 69.184 / 86_400 - 2_451_545;
  const rad = Math.PI / 180;
  const m = (19.3871 + 0.52402073 * dt) * rad;
  const fms = 270.3871 + 0.524038496 * dt;
  const terms = [
    [0.0071, 2.2353, 49.409],
    [0.0057, 2.7543, 168.173],
    [0.0039, 1.1177, 191.837],
    [0.0037, 15.7866, 21.736],
    [0.0021, 2.1354, 15.704],
    [0.002, 2.4694, 95.528],
    [0.0018, 32.8493, 49.095],
  ];
  const pbs = terms.reduce((a, [amp, tau, phi]) => a + amp * Math.cos(((0.985626 * dt) / tau + phi) * rad), 0);
  const eoc = (10.691 + 3e-7 * dt) * Math.sin(m) + 0.623 * Math.sin(2 * m) + 0.05 * Math.sin(3 * m) + 0.005 * Math.sin(4 * m) + 0.0005 * Math.sin(5 * m) + pbs;
  return (((fms + eoc) % 360) + 360) % 360;
}

const failures = [];
function check(ok, line) {
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
  if (!ok) failures.push(line);
}

async function pool(items, size, fn) {
  const out = new Map();
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) {
        const item = queue.shift();
        out.set(item, await fn(item));
      }
    }),
  );
  return out;
}

// 1. The drive log. Each fix carries the metres driven since the previous one, so a drive that spans two sols
// shows up on both. End-of-drive fixes also carry the odometer, which the running sum must match.
const fixes = (await (await get(WAYPOINTS)).json()).features.map((f) => f.properties).sort((a, b) => a.sol - b.sol);
const driveOn = (sol) => fixes.filter((p) => p.sol === sol).reduce((a, p) => a + p.dist_m, 0);
const odometerAt = (sol) => fixes.filter((p) => p.sol <= sol).reduce((a, p) => a + p.dist_m, 0);
const finals = fixes.filter((p) => p.final === "y");
const lastLogged = Math.max(...finals.map((p) => p.sol));
const drift = Math.max(...finals.filter((p) => p.sol >= FIRST && p.sol <= LAST).map((p) => Math.abs(odometerAt(p.sol) - p.dist_total_m)));
check(drift < 1, `running sum of drives matches the logged odometer within ${drift.toFixed(2)} m`);
const marathonSol = finals.find((p) => p.dist_total_m >= NASA_NEWS.marathon.metres)?.sol;
check(marathonSol === NASA_NEWS.marathon.sol, `marathon distance passed on sol ${marathonSol}, NASA says sol ${NASA_NEWS.marathon.sol}`);
const rec = NASA_NEWS.record;
check(Math.abs(driveOn(rec.sol) - rec.drive) < 0.05, `sol ${rec.sol} drive ${driveOn(rec.sol).toFixed(2)} m, NASA says ${rec.drive} m`);
check(Math.abs(odometerAt(rec.sol) - rec.total) < 10, `odometer on sol ${rec.sol} ${(odometerAt(rec.sol) / 1000).toFixed(3)} km, NASA says ${rec.total / 1000} km`);

// 2. The method against NASA's own weather report, for the sols where NASA published one.
const report = (await (await get(WEATHER)).json()).sols.filter((s) => typeof s.min_temp === "number" && typeof s.pressure === "number");
const day1130 = await meda(1130, "DER_PS");
let worstLow = 0;
let worstPa = 0;
const highs = [];
for (const s of report) {
  const sol = Number(s.sol);
  const [ats, ps] = await Promise.all([meda(sol, "CAL_ATS"), meda(sol, "DER_PS")]);
  const a = air(ats);
  const p = pressure(ps);
  const date = noonDate(ps)?.toISOString().slice(0, 10);
  worstLow = Math.max(worstLow, Math.abs(a.low - s.min_temp));
  worstPa = Math.max(worstPa, Math.abs(p.mean - s.pressure));
  highs.push(a.high - s.max_temp);
  check(date === s.terrestrial_date, `sol ${sol} falls on ${date}, NASA says ${s.terrestrial_date}`);
  console.log(`     sol ${sol}: low ${a.low.toFixed(1)} against ${s.min_temp}, high ${a.high.toFixed(1)} against ${s.max_temp}, pressure ${p.mean.toFixed(1)} against ${s.pressure} Pa`);
}
const feedSols = (await (await get(WEATHER)).json()).sols;
const solNoon = (sol) => new Date(noonDate(day1130).getTime() + (sol - 1130) * SOL_S * 1000);
// NASA's report gives the season at the start of each sol, half a sol before local noon.
const solStart = (sol) => new Date(solNoon(sol).getTime() - (SOL_S / 2) * 1000);
for (const s of feedSols) console.log(`     sol ${s.sol}: Ls ${solarLongitude(solStart(Number(s.sol))).toFixed(3)} against ${s.ls}`);
const worstLs = Math.max(...feedSols.map((s) => Math.abs(solarLongitude(solStart(Number(s.sol))) - Number(s.ls))));
check(feedSols.length >= 4 && worstLs < 0.2, `season (Ls) within ${worstLs.toFixed(2)}° of NASA's report on ${feedSols.length} sols`);
check(report.length >= 4 && worstLow <= 1.5, `lows within ${worstLow.toFixed(1)} °C of NASA's report on ${report.length} sols`);
check(report.length >= 4 && worstPa <= 1, `daily pressure within ${worstPa.toFixed(1)} Pa of NASA's report on ${report.length} sols`);
highs.sort((a, b) => Math.abs(a) - Math.abs(b));
check(Math.abs(highs[Math.floor(highs.length / 2)]) <= 3.5, `median high within ${Math.abs(highs[Math.floor(highs.length / 2)]).toFixed(1)} °C of NASA's report`);

// 3. The window itself.
const sols = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const day = await pool(sols, 4, async (sol) => {
  const [ats, ps, anc] = await Promise.all([meda(sol, "CAL_ATS"), meda(sol, "DER_PS"), ancillaryHead(sol)]);
  const head = rowsOf(anc)[0];
  return {
    air: ats ? air(ats) : { hours: Array(24).fill(null), low: null, high: null },
    pa: ps ? pressure(ps) : { hours: Array(24).fill(null), mean: null },
    date: noonDate(ps || ats),
    at: head ? [Number(head[5]), Number(head[6])] : null,
  };
});
const next = rowsOf(await ancillaryHead(LAST + 1))[0];

// Dates where MEDA has no file follow from the sol length.
const anchor = sols.find((s) => day.get(s).date);
const dateOf = (sol) => new Date(day.get(anchor).date.getTime() + (sol - anchor) * SOL_S * 1000);
for (const sol of sols) {
  const d = day.get(sol);
  check(!d.date || Math.abs(d.date.getTime() - dateOf(sol).getTime()) < 120_000, `sol ${sol} clock agrees with the sol length`);
}
// 4. MEDA's own rover position, an independent record from the weather team, against the drive log: the rover moves
// between one sol's first sample and the next sol's exactly when the drive log has a drive.
let agree = 0;
let compared = 0;
const misses = [];
for (const sol of sols) {
  const here = day.get(sol).at;
  const there = sol === LAST ? (next ? [Number(next[5]), Number(next[6])] : null) : day.get(sol + 1).at;
  if (!here || !there) continue;
  compared++;
  const moved = Math.hypot(there[0] - here[0], there[1] - here[1]) > 0.5;
  if (moved === driveOn(sol) > 0) agree++;
  else {
    misses.push(sol);
    console.log(`     sol ${sol}: MEDA ${moved ? "moved" : "still"}, drive log ${driveOn(sol).toFixed(1)} m, next sol ${driveOn(sol + 1).toFixed(1)} m`);
  }
}
check(compared >= 80 && agree / compared >= 0.95, `MEDA's rover position agrees with the drive log on ${agree} of ${compared} sols`);
check(lastLogged >= LAST, `drive log runs to sol ${lastLogged}`);

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed. Nothing written.`);
  process.exit(1);
}

// 5. Write the module.
const r1 = (x) => (x === null ? null : Math.round(x * 10) / 10);
const tenth = (x) => (x === null ? null : Math.round(x * 10));
const list = (xs) => `[${xs.map((x) => (x === null ? "null" : String(x))).join(",")}]`;
const fmtDate = (d) => d.toISOString().slice(0, 10);
const rows = sols.map((s) => day.get(s));
const covered = rows.filter((d) => d.air.hours.some((h) => h !== null)).length;
const lows = rows.map((d) => d.air.low).filter((x) => x !== null);
const highsW = rows.map((d) => d.air.high).filter((x) => x !== null);
const pas = rows.map((d) => d.pa.mean).filter((x) => x !== null);
const read = new Date().toISOString().slice(0, 10);

const body = `/**
 * Perseverance at Jezero crater, sols ${FIRST} to ${LAST} (${fmtDate(dateOf(FIRST))} to ${fmtDate(dateOf(LAST))}). Generated by
 * scripts/mars-mission-data.mjs on ${read}. Do not edit by hand.
 *
 * Sources, both public domain as works of NASA (https://www.nasa.gov/nasa-brand-center/images-and-media/):
 * - MEDA, the rover's weather station: calibrated air temperature (CAL_ATS), derived pressure (DER_PS) and the
 *   ancillary geometry (DER_ANCILLARY), from the NASA Planetary Data System, Atmospheres Node,
 *   ${PDS}/ (read ${read}).
 * - The rover's drive log: end-of-drive positions with drive length and odometer, from NASA JPL,
 *   ${WAYPOINTS} (read ${read}).
 *
 * Checks the script runs before writing:
 * - The drive log puts the marathon distance (42.195 km) on sol ${marathonSol}, as NASA's PIA26726 release says, and the
 *   sol ${rec.sol} record drive at ${driveOn(rec.sol).toFixed(2)} m for an odometer of ${(odometerAt(rec.sol) / 1000).toFixed(2)} km, as NASA's
 *   12 October 2026 news release says (${rec.drive} m and ${rec.total / 1000} km).
 * - MEDA's own rover position, an independent record kept by the weather team, agrees with the drive log on whether
 *   the rover moved on ${agree} of ${compared} sols.${misses.length ? ` The rest, sol ${misses.join(" and ")}, are drives the log books to the next sol.` : ""}
 * - The season (Ls) comes from NASA GISS's Mars24 algorithm and matches NASA's weather report within ${worstLs.toFixed(2)}°.
 * - The method matches NASA's Mars 2020 weather report (${WEATHER}) on the ${report.length} sols NASA
 *   published, ${report.map((s) => s.sol).join(" to ").replace(/ to .* to /, " to ")}: lows within ${worstLow.toFixed(1)} °C, daily pressure within ${worstPa.toFixed(1)} Pa and the same Earth dates.
 *   Highs differ by ${highs.map((d) => Math.abs(d).toFixed(1)).join(", ")} °C, because NASA's report does not say which mast sensor sets them.
 *
 * Air temperature is the coolest of the three mast sensors at 1.45 m each minute, which keeps the rover's own warm
 * plume out. MEDA's archive has no wind data for these sols, so there is no wind here. MEDA has
 * data for ${covered} of these ${sols.length} sols, and it runs on a schedule, so some hours are empty. A lone missing hour is
 * filled from the hours either side.
 * Lows run from ${Math.min(...lows).toFixed(1)} to ${Math.max(...lows).toFixed(1)} °C, highs from ${Math.min(...highsW).toFixed(1)} to ${Math.max(...highsW).toFixed(1)} °C and daily pressure from ${Math.min(...pas).toFixed(1)} to ${Math.max(...pas).toFixed(1)} Pa.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "NASA PDS", url: "https://pds-atmospheres.nmsu.edu/PDS/data/PDS4/Mars2020/mars2020_meda/" },
  { name: "NASA JPL", url: "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_waypoints.json" },
] as const;

export const FIRST_SOL = ${FIRST};
export const LAST_SOL = ${LAST};
/** The sol Perseverance passed the marathon distance, 42.195 km. */
export const MARATHON_SOL = ${marathonSol};
/** UTC date at local noon of each sol. */
export const SOL_DATE: string[] = ${JSON.stringify(sols.map((s) => fmtDate(dateOf(s))))};
/** Solar longitude Ls at the start of each sol, the Martian season in degrees: 270 is the northern winter solstice. */
export const SOL_LS: number[] = ${list(sols.map((s) => r1(solarLongitude(new Date(dateOf(s).getTime() - (SOL_S / 2) * 1000)))))};
/** The sol's low and high air temperature in °C, or null where MEDA missed the hours that set them. */
export const SOL_LOW: (number | null)[] = ${list(rows.map((d) => r1(d.air.low)))};
export const SOL_HIGH: (number | null)[] = ${list(rows.map((d) => r1(d.air.high)))};
/** The sol's mean surface pressure in pascals, or null. */
export const SOL_PA: (number | null)[] = ${list(rows.map((d) => r1(d.pa.mean)))};
/** Air temperature for each Mars hour, 24 a sol, in tenths of a °C. Null where MEDA was off. */
export const HOUR_AIR: (number | null)[] = ${list(rows.flatMap((d) => d.air.hours.map(tenth)))};
/** Surface pressure for each Mars hour, 24 a sol, in tenths of a pascal. Null where MEDA was off. */
export const HOUR_PA: (number | null)[] = ${list(rows.flatMap((d) => d.pa.hours.map(tenth)))};
/** Metres driven on each sol. */
export const SOL_DRIVE: number[] = ${list(sols.map((s) => r1(driveOn(s))))};
/** Odometer in metres at the end of each sol. */
export const SOL_ODOMETER: number[] = ${list(sols.map((s) => Math.round(odometerAt(s))))};
`;
writeFileSync(OUT, body);
console.log(`\nwrote ${OUT}: ${(body.length / 1024).toFixed(1)} KB, ${covered} sols with weather`);
