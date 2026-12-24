#!/usr/bin/env node
/**
 * Writes src/components/dashboards/GridControl.real.ts: Great Britain's grid on 22 April 2026, the day it set a
 * zero-carbon record, for the Grid Control Room to replay. Run with `node scripts/grid-control-data.mjs`.
 *
 * Sources, both open:
 * - Elexon Insights Solution (BMRS), BSC open data licence: system frequency every 15 s (FREQ), generation by fuel
 *   and interconnector every 5 min (FUELINST), half-hourly generation (FUELHH), demand outturn (INDO), the day-ahead
 *   demand forecast (NDF) and system prices.
 * - NESO Data Portal, NESO Open Data Licence: national demand and embedded wind and solar (historic demand data),
 *   outturn inertia, daily balancing costs and the historic generation mix.
 *
 * The window runs from 14:00 BST on 21 April to midnight on 22 April, so the dashboard has a day of history behind
 * the replay. Grid time is seconds from midnight BST on 22 April 2026; BST is UTC + 1.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ELEXON = "https://data.elexon.co.uk/bmrs/api/v1";
const NESO = "https://api.neso.energy/api/3/action/datastore_search_sql";
const OUT = new URL("../src/components/dashboards/GridControl.real.ts", import.meta.url);

const DAY = "2026-04-22";
/** Midnight BST on the replay day, in UTC milliseconds. */
const MIDNIGHT = Date.UTC(2026, 3, 21, 23, 0, 0);
const T0 = -10 * 3600;
const T1 = 24 * 3600;
const FREQ_STEP = 15;
const MIX_STEP = 300;
const HH_STEP = 1800;

const RES = {
  demand: "8a4a771c-3929-4e56-93ad-cdf13219dea5",
  mix: "f93d1835-75bc-43e5-84ad-12472b180a98",
  inertia: "3ff8b466-5c16-4713-abfe-ad332298f15f",
  cost: "1d040751-f77f-4641-9130-d49f8cbfe54f",
};

const iso = (t) => new Date(MIDNIGHT + t * 1000).toISOString().replace(".000Z", "Z");
const gridT = (utc) => (Date.parse(utc) - MIDNIGHT) / 1000;
/** Grid time of the start of settlement period `sp` on local date `date`. April has 48 periods a day. */
const spT = (date, sp) => (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAY}T00:00:00Z`)) / 1000 + (sp - 1) * 1800;

async function get(url) {
  for (let k = 0; k < 4; k++) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (res.ok) return res.json();
    await new Promise((r) => setTimeout(r, 1500 * (k + 1)));
  }
  throw new Error(`Failed: ${url}`);
}

const neso = async (sql) => (await get(`${NESO}?sql=${encodeURIComponent(sql)}`)).result.records;

function grid(step) {
  const n = (T1 - T0) / step;
  return Array.from({ length: n }, (_, i) => T0 + i * step);
}

/** Fills each slot from a map of grid time to value, holding the last known value over a gap. */
function fill(times, map, label) {
  let last = null;
  let gaps = 0;
  const out = times.map((t) => {
    if (map.has(t)) last = map.get(t);
    else gaps += 1;
    if (last === null) throw new Error(`${label}: no value at ${t}`);
    return last;
  });
  if (gaps) console.warn(`${label}: ${gaps} gaps held`);
  return out;
}

// ---------------------------------------------------------------- Elexon

console.log("Elexon frequency…");
const freqRows = await get(`${ELEXON}/datasets/FREQ/stream?measurementDateTimeFrom=${iso(T0)}&measurementDateTimeTo=${iso(T1)}`);
const freqMap = new Map(freqRows.map((r) => [gridT(r.measurementTime), Math.round((r.frequency - 50) * 1000)]));
const freqTimes = grid(FREQ_STEP);
const freq = fill(freqTimes, freqMap, "FREQ");

console.log("Elexon generation by fuel…");
const fuelRows = await get(`${ELEXON}/datasets/FUELINST/stream?publishDateTimeFrom=${iso(T0)}&publishDateTimeTo=${iso(T1 + 300)}`);
const fuel = new Map();
for (const r of fuelRows) {
  const t = gridT(r.startTime);
  if (t < T0 || t >= T1) continue;
  if (!fuel.has(r.fuelType)) fuel.set(r.fuelType, new Map());
  fuel.get(r.fuelType).set(t, r.generation);
}
const mixTimes = grid(MIX_STEP);
const series = (type) => fill(mixTimes, fuel.get(type) ?? new Map(mixTimes.map((t) => [t, 0])), type);
const sum = (...lists) => lists[0].map((_, i) => lists.reduce((a, l) => a + l[i], 0));

const mix = {
  wind: series("WIND"),
  gas: sum(series("CCGT"), series("OCGT")),
  nuclear: series("NUCLEAR"),
  biomass: series("BIOMASS"),
  hydro: series("NPSHYD"),
  pumped: series("PS"),
  other: sum(series("OTHER"), series("OIL"), series("COAL")),
};

/** Interconnectors in Elexon's fuel types, with their names and capacities in MW. */
const LINKS = [
  ["INTNSL", "NSL", "North Sea Link, Norway", 1400],
  ["INTIRL", "MOY", "Moyle, Northern Ireland", 500],
  ["INTVKL", "VKL", "Viking Link, Denmark", 1400],
  ["INTFR", "IFA", "IFA, France", 2000],
  ["INTELEC", "ELC", "ElecLink, France", 1000],
  ["INTIFA2", "IF2", "IFA2, France", 1000],
  ["INTGRNL", "GRN", "Greenlink, Ireland", 504],
  ["INTEW", "EWC", "East West, Ireland", 500],
  ["INTNED", "BRN", "BritNed, Netherlands", 1000],
  ["INTNEM", "NEM", "Nemo Link, Belgium", 1000],
];
const links = LINKS.map(([type]) => series(type));

// Half-hourly data from Elexon: day-ahead demand forecast, demand outturn, system price, fuel by half hour.
console.log("Elexon forecast, outturn and prices…");
const hhTimes = grid(HH_STEP);
const dates = ["2026-04-21", "2026-04-22"];

const forecastMap = new Map();
for (const date of dates) {
  // The day-ahead forecast is the last one published before noon BST the day before.
  const d = Date.parse(`${date}T00:00:00Z`);
  const from = new Date(d - 36 * 3600_000).toISOString();
  const to = new Date(d - 13 * 3600_000).toISOString();
  const rows = (await get(`${ELEXON}/datasets/NDF?publishDateTimeFrom=${from}&publishDateTimeTo=${to}&format=json`)).data;
  const best = new Map();
  for (const r of rows) {
    if (r.settlementDate !== date) continue;
    const prev = best.get(r.settlementPeriod);
    if (!prev || r.publishTime > prev.publishTime) best.set(r.settlementPeriod, r);
  }
  for (const [sp, r] of best) forecastMap.set(spT(date, sp), r.demand);
}

const priceMap = new Map();
for (const date of dates) {
  const rows = (await get(`${ELEXON}/balancing/settlement/system-prices/${date}?format=json`)).data;
  for (const r of rows) priceMap.set(spT(date, r.settlementPeriod), Math.round(r.systemSellPrice * 100) / 100);
}

const indoRows = (await get(`${ELEXON}/datasets/INDO?publishDateTimeFrom=${iso(T0)}&publishDateTimeTo=${iso(T1 + 1800)}&format=json`)).data;
const indo = new Map(indoRows.map((r) => [spT(r.settlementDate, r.settlementPeriod), r.demand]));

const fuelHH = (await get(`${ELEXON}/datasets/FUELHH?settlementDateFrom=${DAY}&settlementDateTo=${DAY}&format=json`)).data;
const gasHH = new Map();
for (const r of fuelHH) if (r.fuelType === "CCGT" || r.fuelType === "OCGT") gasHH.set(r.settlementPeriod, (gasHH.get(r.settlementPeriod) ?? 0) + r.generation);

// ---------------------------------------------------------------- NESO

console.log("NESO demand, inertia, costs and mix…");
const inDates = `('${dates.join("','")}')`;
const demandRows = await neso(`SELECT * FROM "${RES.demand}" WHERE "SETTLEMENT_DATE" IN ${inDates}`);
const nd = new Map();
const embWind = new Map();
const embSolar = new Map();
for (const r of demandRows) {
  const t = spT(r.SETTLEMENT_DATE.slice(0, 10), r.SETTLEMENT_PERIOD);
  nd.set(t, r.ND);
  embWind.set(t, r.EMBEDDED_WIND_GENERATION);
  embSolar.set(t, r.EMBEDDED_SOLAR_GENERATION);
}

const inertiaRows = await neso(`SELECT * FROM "${RES.inertia}" WHERE "Settlement Date" IN ${inDates}`);
const inertia = new Map(inertiaRows.map((r) => [spT(r["Settlement Date"].slice(0, 10), r["Settlement Period"]), r["Outturn Inertia"]]));

const costRows = await neso(`SELECT * FROM "${RES.cost}" WHERE "SETT_DATE" IN ${inDates}`);
const cost = { energy: new Map(), constraints: new Map(), reserve: new Map(), other: new Map() };
for (const r of costRows) {
  const t = spT(r.SETT_DATE.slice(0, 10), r.SETT_PERIOD);
  cost.energy.set(t, Math.round(Number(r["Energy Imbalance"])));
  cost.constraints.set(t, Math.round(Number(r.Constraints)));
  cost.reserve.set(t, Math.round(Number(r["Positive Reserve"]) + Number(r["Negative Reserve"]) + Number(r["Frequency Control"])));
  cost.other.set(t, Math.round(Number(r.Other)));
}

const mixRows = await neso(`SELECT "DATETIME","GAS","GAS_perc","WIND","WIND_EMB","SOLAR","GENERATION","RENEWABLE_perc" FROM "${RES.mix}" WHERE "DATETIME" >= '2026-04-21T13:00:00' AND "DATETIME" < '2026-04-22T23:00:00' ORDER BY "DATETIME"`);
const nesoMix = new Map(mixRows.map((r) => [gridT(`${r.DATETIME}Z`), r]));

const hh = {
  demand: fill(hhTimes, nd, "ND"),
  forecast: fill(hhTimes, forecastMap, "NDF"),
  embWind: fill(hhTimes, embWind, "embedded wind"),
  embSolar: fill(hhTimes, embSolar, "embedded solar"),
  inertia: fill(hhTimes, inertia, "inertia"),
  price: fill(hhTimes, priceMap, "price"),
  costEnergy: fill(hhTimes, cost.energy, "cost energy"),
  costConstraints: fill(hhTimes, cost.constraints, "cost constraints"),
  costReserve: fill(hhTimes, cost.reserve, "cost reserve"),
  costOther: fill(hhTimes, cost.other, "cost other"),
};

// ---------------------------------------------------------------- cross-checks

const lines = [];
const note = (s) => {
  lines.push(s);
  console.log(s);
};

// The lowest gas half hour of the day, in both publishers.
let lowSp = 1;
for (const [sp, v] of gasHH) if (sp >= 1 && sp <= 48 && v < gasHH.get(lowSp)) lowSp = sp;
const lowT = spT(DAY, lowSp);
const nesoLow = nesoMix.get(lowT);
const clockOf = (t) => `${String(Math.floor((((t % 86400) + 86400) % 86400) / 3600)).padStart(2, "0")}:${String(Math.floor((((t % 3600) + 3600) % 3600) / 60)).padStart(2, "0")}`;
note(`Gas low, ${clockOf(lowT)} to ${clockOf(lowT + 1800)} BST: Elexon FUELHH ${gasHH.get(lowSp)} MW, NESO mix ${nesoLow?.GAS} MW (${nesoLow?.GAS_perc}% of generation).`);
const recT = spT(DAY, 32);
const rec = nesoMix.get(recT);
note(`Record half hour, 15:30 to 16:00 BST: Elexon FUELHH gas ${gasHH.get(32)} MW, NESO mix gas ${rec?.GAS} MW, ${rec?.GAS_perc}% of ${rec?.GENERATION} MW.`);

// National demand in both publishers.
const ndDiff = hhTimes.filter((t) => t >= 0 && indo.has(t)).map((t) => Math.abs(indo.get(t) - nd.get(t)) / nd.get(t));
note(`National demand: NESO ND against Elexon INDO over ${ndDiff.length} half hours, mean gap ${(100 * ndDiff.reduce((a, v) => a + v, 0) / ndDiff.length).toFixed(1)}%.`);

// Transmission wind in both publishers.
const windDiff = [...nesoMix.entries()].filter(([t]) => t >= 0).map(([t, r]) => {
  const k = mixTimes.indexOf(t);
  const elexon = mix.wind.slice(k, k + 6).reduce((a, v) => a + v, 0) / 6;
  return Math.abs(elexon - Number(r.WIND)) / Number(r.WIND);
});
note(`Transmission wind: Elexon FUELINST half-hour means against NESO mix over ${windDiff.length} half hours, mean gap ${(100 * windDiff.reduce((a, v) => a + v, 0) / windDiff.length).toFixed(1)}%.`);

const today = (list, times) => list.filter((_, i) => times[i] >= 0);
const solarToday = today(hh.embSolar, hhTimes);
const solarPeak = Math.max(...solarToday);
note(`Solar peak today: ${solarPeak} MW (NESO embedded estimate), at ${clockOf(hhTimes[hhTimes.indexOf(0) + solarToday.indexOf(solarPeak)])} BST.`);
const priceToday = today(hh.price, hhTimes);
note(`System price today: ${Math.min(...priceToday)} to ${Math.max(...priceToday)} £/MWh.`);
const fToday = today(freq, freqTimes).map((v) => 50 + v / 1000);
note(`Frequency today: ${Math.min(...fToday).toFixed(3)} to ${Math.max(...fToday).toFixed(3)} Hz.`);
const inertiaToday = today(hh.inertia, hhTimes);
note(`Outturn inertia today: ${Math.min(...inertiaToday)} to ${Math.max(...inertiaToday)} GVA.s.`);

// ---------------------------------------------------------------- write

const list = (xs) => `[${xs.join(",")}]`;
const read = new Date().toISOString().slice(0, 10);
const body = `/**
 * Great Britain's grid on 22 April 2026, the day it ran on 98.8% zero-carbon power for half an hour, a record.
 * Generated by scripts/grid-control-data.mjs on ${read}; don't edit by hand.
 *
 * Sources, both open:
 * - Elexon Insights Solution (BMRS), https://bmrs.elexon.co.uk. BSC open data licence,
 *   https://www.elexon.co.uk/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/
 *   System frequency every 15 s (FREQ), generation by fuel and interconnector every 5 min (FUELINST),
 *   day-ahead demand forecast (NDF) and system sell price. Read ${read}.
 * - NESO Data Portal, https://www.neso.energy/data-portal. NESO Open Data Licence,
 *   https://www.neso.energy/data-portal/neso-open-licence
 *   National demand and embedded wind and solar (historic demand data), outturn inertia and daily balancing
 *   costs. Read ${read}.
 * - The record: NESO, "Britain's electricity system breaks zero-carbon record", 24 April 2026,
 *   https://www.neso.energy/britains-electricity-system-breaks-zero-carbon-record-gas-reaches-historic-low-and-solar-hits-historic-high
 *
 * Cross-checks, Elexon against NESO:
${lines.map((s) => ` * - ${s}`).join("\n")}
 *
 * Grid time is seconds from midnight BST on 22 April 2026. Every series starts at REAL_T0, 14:00 BST on 21 April.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "Elexon BMRS", url: "https://bmrs.elexon.co.uk" },
  { name: "NESO Data Portal", url: "https://www.neso.energy/data-portal" },
] as const;

export const REAL_DATE = "22 April 2026";
export const REAL_T0 = ${T0};
export const REAL_T1 = ${T1};

export const FREQ_STEP = ${FREQ_STEP};
/** System frequency every 15 s, in mHz away from 50 Hz. Elexon FREQ. */
export const FREQ_MHZ = ${list(freq)};

export const MIX_STEP = ${MIX_STEP};
/** Transmission-metered generation every 5 min, MW. Elexon FUELINST. Pumped storage is negative while it pumps. */
export const MIX_MW = {
${Object.entries(mix).map(([k, v]) => `  ${k}: ${list(v)},`).join("\n")}
};

/** Interconnectors: Elexon fuel type, short id, name and capacity in MW. */
export const REAL_LINKS = ${JSON.stringify(LINKS.map(([, id, name, cap]) => ({ id, name, cap })))} as const;
/** Flow on each interconnector every 5 min, MW, import positive. Elexon FUELINST. */
export const LINK_MW = [
${links.map((v) => `  ${list(v)},`).join("\n")}
];

export const HH_STEP = ${HH_STEP};
/** Half-hourly series. Demand, embedded generation, inertia and costs from NESO; forecast and price from Elexon. */
export const HH = {
  /** National demand outturn, MW. */
  demand: ${list(hh.demand)},
  /** Day-ahead national demand forecast, MW. */
  forecast: ${list(hh.forecast)},
  /** Wind and solar on the distribution networks, estimated, MW. */
  embWind: ${list(hh.embWind)},
  embSolar: ${list(hh.embSolar)},
  /** Outturn inertia, GVA.s. */
  inertia: ${list(hh.inertia)},
  /** System sell price, £/MWh. */
  price: ${list(hh.price)},
  /** Balancing costs in each half hour, £. */
  costEnergy: ${list(hh.costEnergy)},
  costConstraints: ${list(hh.costConstraints)},
  costReserve: ${list(hh.costReserve)},
  costOther: ${list(hh.costOther)},
};
`;

writeFileSync(OUT, body);
console.log(`Wrote ${fileURLToPath(OUT)}: ${(body.length / 1024).toFixed(1)} KB, ${(gzipSync(body).length / 1024).toFixed(1)} KB gzipped`);
