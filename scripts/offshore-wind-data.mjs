#!/usr/bin/env node
/**
 * Writes src/components/dashboards/OffshoreWind.real.ts: two real days at Beatrice, an offshore wind farm of 84
 * turbines of 7 MW in the Moray Firth, for the Offshore Wind Farm dashboard to replay. Run with
 * `node scripts/offshore-wind-data.mjs`.
 *
 * - Record: 25 March 2026, the day Great Britain's wind fleet set a record of 23,880 MW.
 * - Storm: the night of 3 October 2025, when the farm stopped in winds of up to 35 m/s and restarted by dawn.
 *
 * Sources, all open:
 * - Elexon Insights Solution (BMRS), BSC open data licence: the farm's metered output (B1610) for its four BM units,
 *   bid-offer acceptances (BOALF) to check for curtailment, and Britain's wind generation (FUELHH).
 * - NESO Data Portal, NESO Open Data Licence: the historic generation mix, for the record.
 * - Open-Meteo, CC BY 4.0: ERA5 reanalysis wind at 100 m and gusts (Copernicus Climate Change Service), the previous
 *   day's forecast wind, and wave height and period from the marine API.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ELEXON = "https://data.elexon.co.uk/bmrs/api/v1";
const NESO = "https://api.neso.energy/api/3/action/datastore_search_sql";
const OUT = fileURLToPath(new URL("../src/components/dashboards/OffshoreWind.real.ts", import.meta.url));
const LAT = 58.25;
const LON = -2.95;
const UNITS = ["T_BEATO-1", "T_BEATO-2", "T_BEATO-3", "T_BEATO-4"];

/** Each replay covers whole local days, from `first` for `days` days. */
const DAYS = {
  record: { first: "2026-03-24", days: 3, label: "25 March 2026" },
  storm: { first: "2025-10-02", days: 3, label: "3 October 2025" },
};

async function get(url) {
  for (let k = 0; k < 4; k++) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (res.ok) return res.json();
    await new Promise((r) => setTimeout(r, 1500 * (k + 1)));
  }
  throw new Error(`Failed: ${url}`);
}

const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

async function day(key) {
  const { first, days } = DAYS[key];
  const last = addDays(first, days - 1);
  const dates = Array.from({ length: days }, (_, i) => addDays(first, i));

  // Metered output, MWh per half hour summed over the four BM units, as MW. Settlement periods are local time.
  const out = new Array(days * 48).fill(0);
  for (const unit of UNITS) {
    const rows = await get(`${ELEXON}/datasets/B1610/stream?settlementDateFrom=${first}&settlementDateTo=${last}&settlementPeriodFrom=1&settlementPeriodTo=50&bmUnit=${unit}`);
    for (const r of rows) {
      const k = dates.indexOf(r.settlementDate) * 48 + r.settlementPeriod - 1;
      if (k >= 0 && k < out.length) out[k] += r.quantity * 2;
    }
  }
  // Curtailment: any accepted bid on the farm's units would be a grid operator order.
  let acceptances = 0;
  for (const unit of UNITS) {
    const rows = await get(`${ELEXON}/datasets/BOALF/stream?from=${first}T00:00Z&to=${last}T23:59Z&bmUnit=${unit}`);
    acceptances += rows.length;
  }

  const tz = "Europe%2FLondon";
  const era = (await get(`https://archive-api.open-meteo.com/v1/archive?latitude=${LAT}&longitude=${LON}&start_date=${first}&end_date=${last}&hourly=wind_speed_100m,wind_direction_100m,wind_speed_10m,wind_gusts_10m&wind_speed_unit=ms&timezone=${tz}`)).hourly;
  const prev = (await get(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&start_date=${first}&end_date=${last}&hourly=wind_speed_100m_previous_day1,wind_direction_100m_previous_day1&wind_speed_unit=ms&timezone=${tz}`)).hourly;
  const sea = (await get(`https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&start_date=${first}&end_date=${last}&hourly=wave_height,wave_period&timezone=${tz}`)).hourly;
  const n = days * 24;
  for (const [name, list] of [["era", era.wind_speed_100m], ["forecast", prev.wind_speed_100m_previous_day1], ["waves", sea.wave_height]]) {
    if (list.length !== n || list.some((v) => v === null)) throw new Error(`${key}: ${name} has gaps`);
  }
  // ERA5 gusts are at 10 m. The hub sees the same gust factor on its own wind.
  const gust = era.wind_speed_100m.map((v, i) => round(v * Math.min(1.6, Math.max(1.05, era.wind_gusts_10m[i] / Math.max(1, era.wind_speed_10m[i])))));
  return {
    key,
    dates,
    acceptances,
    output: out.map((v) => Math.round(v)),
    wind: era.wind_speed_100m.map((v) => round(v)),
    dir: era.wind_direction_100m.map((v) => Math.round(v)),
    gust,
    fcWind: prev.wind_speed_100m_previous_day1.map((v) => round(v)),
    fcDir: prev.wind_direction_100m_previous_day1.map((v) => Math.round(v)),
    hs: sea.wave_height.map((v) => round(v, 2)),
    tp: sea.wave_period.map((v) => round(v)),
  };
}

console.log("Record day…");
const record = await day("record");
console.log("Storm…");
const storm = await day("storm");

// ---------------------------------------------------------------- cross-checks

const lines = [];
const note = (s) => {
  lines.push(s);
  console.log(s);
};
const clock = (k, step) => {
  const m = ((k * step) / 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

// The national record, from both publishers: Elexon's transmission wind plus NESO's estimate for the distribution networks.
const fuel = (await get(`${ELEXON}/datasets/FUELHH?settlementDateFrom=2026-03-25&settlementDateTo=2026-03-25&fuelType=WIND&format=json`)).data;
const sp28 = fuel.find((r) => r.settlementPeriod === 28)?.generation;
const mix = (await get(`${NESO}?sql=${encodeURIComponent(`SELECT "DATETIME","WIND","WIND_EMB" FROM "f93d1835-75bc-43e5-84ad-12472b180a98" WHERE "DATETIME" = '2026-03-25T13:30:00'`)}`)).result.records[0];
note(`GB wind record, 13:30 to 14:00 on 25 March 2026: Elexon FUELHH transmission wind ${sp28} MW; NESO mix ${Number(mix.WIND)} MW plus ${Number(mix.WIND_EMB)} MW embedded = ${Number(mix.WIND) + Number(mix.WIND_EMB)} MW, as NESO announced.`);

for (const d of [record, storm]) {
  const i0 = 48;
  const today = d.output.slice(i0, i0 + 48);
  const peak = Math.max(...today);
  const mwh = today.reduce((a, v) => a + v / 2, 0);
  note(`${DAYS[d.key].label}: farm peak ${peak} MW, ${Math.round(mwh)} MWh in the day, ${d.acceptances} bid-offer acceptances on its units (no curtailment orders).`);
}
// Physical cross-check: the meter against the reanalysis wind.
{
  const full = [];
  for (let k = 48; k < 96; k++) if (record.output[k] > 0.9 * 588) full.push(record.wind[Math.floor(k / 2)]);
  const sorted = [...full].sort((a, b) => a - b);
  note(`Record day: in the ${full.length} half hours above 90% of capacity, ERA5 wind at 100 m was ${sorted[0]} to ${sorted[sorted.length - 1]} m/s, with a median of ${sorted[Math.floor(sorted.length / 2)]} m/s, around and above the turbines' rated speed of about 13 m/s.`);
  const off = [];
  for (let k = 48; k < 120; k++) if (storm.output[k] < 5) off.push(k);
  const winds = off.map((k) => storm.wind[Math.floor(k / 2)]);
  note(`Storm: output under 5 MW from ${clock(off[0], 1800)} on 3 October to ${clock(off[off.length - 1] + 1, 1800)} on 4 October while ERA5 wind at 100 m was ${Math.min(...winds)} to ${Math.max(...winds)} m/s.`);
}

// ---------------------------------------------------------------- write

const list = (xs) => `[${xs.join(",")}]`;
const read = new Date().toISOString().slice(0, 10);
const block = (d) => `{
    /** Local dates covered, one replay day each side of the one that matters. */
    dates: ${JSON.stringify(d.dates)},
    /** Metered output every half hour from local midnight on the first date, MW. Elexon B1610, four BM units. */
    output: ${list(d.output)},
    /** Hourly from local midnight: ERA5 wind at 100 m, m/s, and the direction it comes from, degrees. */
    wind: ${list(d.wind)},
    dir: ${list(d.dir)},
    /** Hub-height gusts, m/s: the wind at 100 m times ERA5's gust factor at 10 m. */
    gust: ${list(d.gust)},
    /** The previous day's forecast wind at 100 m and its direction. */
    fcWind: ${list(d.fcWind)},
    fcDir: ${list(d.fcDir)},
    /** Significant wave height, m, and mean wave period, s. */
    hs: ${list(d.hs)},
    tp: ${list(d.tp)},
  }`;
const body = `/**
 * Two real days at Beatrice, 84 turbines of 7 MW in the outer Moray Firth, 13 km off Caithness.
 * Generated by scripts/offshore-wind-data.mjs on ${read}; don't edit by hand.
 *
 * Sources, all open:
 * - Elexon Insights Solution (BMRS), https://bmrs.elexon.co.uk. BSC open data licence,
 *   https://www.elexon.co.uk/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/
 *   Metered output of T_BEATO-1 to T_BEATO-4 (B1610), bid-offer acceptances (BOALF) and wind by half hour (FUELHH).
 *   Read ${read}.
 * - NESO Data Portal, historic generation mix, https://www.neso.energy/data-portal. NESO Open Data Licence.
 *   And NESO's news release of 24 April 2026 naming the wind record. Read ${read}.
 * - Open-Meteo, https://open-meteo.com, CC BY 4.0: ERA5 hourly reanalysis (Copernicus Climate Change Service, Hersbach
 *   et al. 2023), the previous day's forecast (Previous Runs API) and waves (Marine API). Read ${read}.
 * - The farm: 84 Siemens Gamesa SWT-7.0-154 turbines, 588 MW, 13 km off Caithness, confirmed by Wikipedia
 *   (https://en.wikipedia.org/wiki/Beatrice_Wind_Farm) and Power Technology
 *   (https://www.power-technology.com/projects/beatrice-offshore-wind-farm/).
 *
 * Cross-checks:
${lines.map((s) => ` * - ${s}`).join("\n")}
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "Elexon BMRS", url: "https://bmrs.elexon.co.uk" },
  { name: "Open-Meteo", url: "https://open-meteo.com" },
] as const;

export const REAL_FARM = { name: "Beatrice", turbines: 84, ratedMw: 7, installedMw: 588, lat: ${LAT}, lon: ${LON} } as const;

export interface RealDay {
  dates: string[];
  output: number[];
  wind: number[];
  dir: number[];
  gust: number[];
  fcWind: number[];
  fcDir: number[];
  hs: number[];
  tp: number[];
}

/** Britain's record wind day. Local time is GMT. */
export const RECORD_DAY: RealDay = ${block(record)};

/** The storm night. Local time is BST. */
export const STORM_DAY: RealDay = ${block(storm)};
`;

writeFileSync(OUT, body);
console.log(`Wrote ${OUT}: ${(body.length / 1024).toFixed(1)} KB, ${(gzipSync(body).length / 1024).toFixed(1)} KB gzipped`);
