// Builds src/components/dashboards/HospitalCapacity.real.ts from open CDC data: one state's 2025–26 respiratory season,
// week by week. Run with `node scripts/hospital-capacity-data.mjs`. Nothing is fetched at runtime.
//
// - Hospitals: CDC NHSN Weekly Hospital Respiratory Data (HRD) Metrics by Jurisdiction, data.cdc.gov ua7e-t2fy.
// - Cross-check: CDC NSSP emergency department visits by state, data.cdc.gov rdmq-nq56. A separate data system
//   (syndromic feeds from emergency departments, not hospital capacity reports), so its peaks confirm the NHSN ones.
// - Extra check, printed only: CDC ILINet outpatient flu-like illness for the state, through the Delphi Epidata API.
// - Second site, checked by hand and noted in the header: Massachusetts DPH's archived 2025-2026 respiratory data.
// Both data.cdc.gov datasets are "Public Domain U.S. Government".

import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const STATE = { code: "MA", name: "Massachusetts", ili: "ma" };
const FIRST = "2025-10-04";
const LAST = "2026-05-30";
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "src/components/dashboards/HospitalCapacity.real.ts");
const CACHE = process.env.HOSPITAL_DATA_DIR ?? join(tmpdir(), "hospital-capacity-data");

const NHSN = `https://data.cdc.gov/resource/ua7e-t2fy.json?jurisdiction=${STATE.code}&$limit=1000&$order=weekendingdate`;
const NSSP = `https://data.cdc.gov/resource/rdmq-nq56.json?geography=${encodeURIComponent(STATE.name)}&county=All&$limit=1000&$order=week_end`;
const ILI = `https://api.delphi.cmu.edu/epidata/fluview/?regions=${STATE.ili}&epiweeks=202540-202622`;

async function getJson(url, file) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const text = await res.text();
  await writeFile(join(CACHE, file), text);
  return JSON.parse(text);
}

const day = (iso) => iso.slice(0, 10);
const n = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));
const argMax = (list) => list.reduce((best, v, i) => (v > list[best] ? i : best), 0);

function pearson(a, b) {
  const m = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const ma = m(a);
  const mb = m(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
}

await mkdir(CACHE, { recursive: true });
const [nhsn, nssp] = await Promise.all([getJson(NHSN, "nhsn.json"), getJson(NSSP, "nssp.json")]);

const rows = nhsn.filter((r) => day(r.weekendingdate) >= FIRST && day(r.weekendingdate) <= LAST);
const weeks = rows.map((r) => day(r.weekendingdate));
const pick = (key) => rows.map((r) => n(r[key]));
const series = {
  beds: pick("numinptbeds"),
  occupied: pick("numinptbedsocc"),
  icuBeds: pick("numicubeds"),
  icuOccupied: pick("numicubedsocc"),
  covid: pick("totalconfc19newadm"),
  flu: pick("totalconfflunewadm"),
  rsv: pick("totalconfrsvnewadm"),
};
for (const [key, list] of Object.entries(series)) {
  if (list.some((v) => !Number.isFinite(v))) throw new Error(`NHSN ${key} has a gap`);
}
for (let i = 1; i < weeks.length; i++) {
  if ((Date.parse(weeks[i]) - Date.parse(weeks[i - 1])) / 86_400_000 !== 7) throw new Error(`NHSN week gap after ${weeks[i - 1]}`);
}

const ed = new Map(nssp.map((r) => [day(r.week_end), r]));
const edPct = (key) => weeks.map((w) => n(ed.get(w)?.[key]));
const edFlu = edPct("percent_visits_influenza");
const edCovid = edPct("percent_visits_covid");
const edRsv = edPct("percent_visits_rsv");
for (const list of [edFlu, edCovid, edRsv]) if (list.some((v) => !Number.isFinite(v))) throw new Error("NSSP week missing");

/* Cross-checks: the peaks of the two data systems, and how closely the flu curves move together. */
const checks = [];
const peak = (name, adm, pct) => {
  const a = argMax(adm);
  const b = argMax(pct);
  const lag = b - a;
  checks.push(`${name}: NHSN admissions peak ${weeks[a]} (${adm[a]}), NSSP ED visits peak ${weeks[b]} (${pct[b]}%), ${lag === 0 ? "same week" : `${Math.abs(lag)} week${Math.abs(lag) > 1 ? "s" : ""} ${lag < 0 ? "earlier" : "later"} in the ED`}`);
  if (Math.abs(lag) > 1) throw new Error(`${name} peaks disagree by ${lag} weeks`);
};
peak("Flu", series.flu, edFlu);
peak("COVID-19", series.covid, edCovid);
peak("RSV", series.rsv, edRsv);
// ED visits lead admissions by about a week, so compare this week's ED share with next week's admissions too.
const r0 = pearson(series.flu, edFlu);
const r1 = pearson(series.flu.slice(1), edFlu.slice(0, -1));
checks.push(`Flu correlation, NHSN admissions against NSSP ED share: r = ${r0.toFixed(3)} same week, ${r1.toFixed(3)} with ED one week ahead`);
if (Math.max(r0, r1) < 0.9) throw new Error("Flu curves disagree");

try {
  const ili = await getJson(ILI, "ilinet.json");
  const list = ili.epidata ?? [];
  const top = list.reduce((best, r) => (r.wili > (best?.wili ?? -1) ? r : best), null);
  if (top) checks.push(`ILINet (extra check): outpatient flu-like illness peaks in epiweek ${top.epiweek} at ${top.wili.toFixed(2)}%`);
} catch (error) {
  checks.push(`ILINet (extra check) skipped: ${error.message}`);
}

const pct = (a, b) => Math.round((a / b) * 1000) / 10;
const fluTop = argMax(series.flu);
const resp = weeks.map((_, i) => series.covid[i] + series.flu[i] + series.rsv[i]);
const respTop = argMax(resp);
const occ = weeks.map((_, i) => pct(series.occupied[i], series.beds[i]));
const icu = weeks.map((_, i) => pct(series.icuOccupied[i], series.icuBeds[i]));
const facts = [
  `${weeks.length} weeks, ${weeks[0]} to ${weeks[weeks.length - 1]}`,
  `Flu admissions peak ${series.flu[fluTop].toLocaleString("en-US")} in the week to ${weeks[fluTop]}`,
  `Respiratory admissions peak ${resp[respTop].toLocaleString("en-US")} in the week to ${weeks[respTop]}`,
  `Inpatient occupancy ${Math.min(...occ)}% to ${Math.max(...occ)}%, ICU ${Math.min(...icu)}% to ${Math.max(...icu)}%`,
];
for (const line of [...facts, ...checks]) console.log(line);

const read = new Date().toISOString().slice(0, 10);
const arr = (list, digits = 0) => `[${list.map((v) => (digits ? v.toFixed(digits) : String(Math.round(v)))).join(",")}]`;
const source = `/**
 * The 2025–26 respiratory season in ${STATE.name}, one entry per week ending Saturday. Generated by
 * scripts/hospital-capacity-data.mjs on ${read}; don't edit by hand.
 *
 * Sources, both "Public Domain U.S. Government" (https://www.usa.gov/government-works):
 * - CDC National Healthcare Safety Network (NHSN), Weekly Hospital Respiratory Data (HRD) Metrics by Jurisdiction,
 *   https://data.cdc.gov/Public-Health-Surveillance/Weekly-Hospital-Respiratory-Data-HRD-Metrics-by-Ju/ua7e-t2fy
 *   Inpatient and ICU beds and occupancy, and new COVID-19, flu and RSV admissions. Read ${read}.
 * - CDC National Syndromic Surveillance Program (NSSP), Emergency Department Visit Trajectories by State,
 *   https://data.cdc.gov/Public-Health-Surveillance/NSSP-Emergency-Department-Visit-Trajectories-by-St/rdmq-nq56
 *   Share of all ED visits for each virus, from emergency department feeds rather than hospital reports. Read ${read}.
 *
 * Key figures:
${facts.map((f) => ` * - ${f}.`).join("\n")}
 *
 * Cross-check, NHSN against NSSP:
${checks.map((c) => ` * - ${c}.`).join("\n")}
 *
 * Cross-check, NHSN against the state's own figures, read 2026-12-24:
 * - Massachusetts DPH, viral respiratory illness reporting, archived 2025-2026 data,
 *   https://www.mass.gov/info-details/viral-respiratory-illness-reporting
 *   Its share of hospital admissions peaks in the same weeks as NHSN: flu and COVID-19 to 2026-01-03, RSV to
 *   2026-02-21. Its flu share of ED visits peaks to 2025-12-27, as NSSP does.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "CDC NHSN", url: "https://data.cdc.gov/Public-Health-Surveillance/Weekly-Hospital-Respiratory-Data-HRD-Metrics-by-Ju/ua7e-t2fy" },
  { name: "CDC NSSP", url: "https://data.cdc.gov/Public-Health-Surveillance/NSSP-Emergency-Department-Visit-Trajectories-by-St/rdmq-nq56" },
  { name: "Massachusetts DPH", url: "https://www.mass.gov/info-details/viral-respiratory-illness-reporting" },
] as const;

export const SEASON_STATE = ${JSON.stringify(STATE.name)};

/** Week-ending dates, Saturdays, as YYYY-MM-DD. */
export const SEASON_WEEKS: string[] = ${JSON.stringify(weeks)};

/** NHSN, all reporting hospitals in the state. Beds are weekly averages. */
export const SEASON_NHSN = {
  beds: ${arr(series.beds)},
  occupied: ${arr(series.occupied)},
  icuBeds: ${arr(series.icuBeds)},
  icuOccupied: ${arr(series.icuOccupied)},
  covid: ${arr(series.covid)},
  flu: ${arr(series.flu)},
  rsv: ${arr(series.rsv)},
};

/** NSSP, percent of all emergency department visits in the state. */
export const SEASON_ED = {
  covid: ${arr(edCovid, 2)},
  flu: ${arr(edFlu, 2)},
  rsv: ${arr(edRsv, 2)},
};
`;
await writeFile(OUT, source);
console.log(`Wrote ${OUT}`);
