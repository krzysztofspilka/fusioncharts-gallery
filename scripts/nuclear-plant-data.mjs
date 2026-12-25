#!/usr/bin/env node
/**
 * Writes src/components/dashboards/NuclearPlant.real.ts: two years of daily power at McGuire 1, a Westinghouse
 * four-loop pressurised water reactor in North Carolina, for the Reactor Control Room's unit history.
 *
 * Source: NRC Power Reactor Status Reports, public domain (a US government work),
 * https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/power-reactor-status-reports
 * Each report gives every US reactor's percent power at about 04:00 that morning.
 *
 * nrc.gov turns away scripted downloads, so save the yearly files from a browser first and pass their paths:
 *   node scripts/nuclear-plant-data.mjs ~/Downloads/2025PowerStatus.txt ~/Downloads/2026PowerStatus.txt
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const UNIT = "McGuire 1";
const FIRST = "2025-01-01";
const OUT = fileURLToPath(new URL("../src/components/dashboards/NuclearPlant.real.ts", import.meta.url));

const files = process.argv.slice(2);
if (!files.length) {
  console.error("Pass the NRC yearly power status files, such as 2025PowerStatus.txt and 2026PowerStatus.txt.");
  process.exit(1);
}

/** Stops the script before it writes anything: a file that isn't an NRC status file must never reach the dashboard. */
function fail(message) {
  console.error(`nuclear-plant-data: ${message}`);
  process.exit(1);
}

// Rows read "12/23/2026 12:00:00 AM|McGuire 1|100".
const byDay = new Map();
for (const file of files) {
  let rows = 0;
  for (const [i, line] of readFileSync(file, "utf8").split(/\r?\n/).entries()) {
    const [date, unit, power] = line.split("|");
    if (unit !== UNIT) continue;
    const [m, d, y] = (date ?? "").split(" ")[0].split("/").map(Number);
    const value = Number(power);
    const where = `${file}, line ${i + 1}: "${line}"`;
    if (!(y >= 1999 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) fail(`no date in ${where}`);
    const percent = power !== undefined && power.trim() !== "" && Number.isInteger(value) && value >= 0 && value <= 100;
    if (!percent) fail(`no percent power from 0 to 100 in ${where}`);
    byDay.set(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, value);
    rows++;
  }
  // A year of reports holds about 365 rows for the unit. A page saved in place of the file holds none.
  if (rows === 0) fail(`${file} has no row for ${UNIT}. Is it an NRC power status file, saved as text?`);
}
const days = [...byDay.keys()].filter((day) => day >= FIRST).sort();
if (days.length < 300) {
  fail(`only ${days.length} days for ${UNIT} from ${FIRST}: expected a year or more. Pass every yearly file since ${FIRST.slice(0, 4)}.`);
}
const last = days[days.length - 1];

// One value a day from FIRST. A day with no report, such as a public holiday, holds the day before.
const power = [];
const missing = [];
for (let t = Date.parse(`${FIRST}T00:00:00Z`); t <= Date.parse(`${last}T00:00:00Z`); t += 86400_000) {
  const key = new Date(t).toISOString().slice(0, 10);
  if (byDay.has(key)) power.push(byDay.get(key));
  else {
    missing.push(key);
    power.push(power[power.length - 1] ?? 100);
  }
}

const dateOf = (i) => new Date(Date.parse(`${FIRST}T00:00:00Z`) + i * 86400_000).toISOString().slice(0, 10);

// Outages: two weeks or more at 0%. Each ends on its first day back at 100%.
const outages = [];
for (let i = 0; i < power.length; i++) {
  if (power[i] !== 0) continue;
  let j = i;
  while (j < power.length && power[j] === 0) j++;
  let full = j;
  while (full < power.length && power[full] < 100) full++;
  if (j - i >= 14) outages.push({ from: dateOf(i), days: j - i, back: dateOf(j), full: dateOf(full) });
  i = j;
}

// A gap this long is a missing file, not a holiday: holding the day before across it would invent the unit's history.
if (missing.length > power.length / 10) {
  fail(`${missing.length} of ${power.length} days have no report, from ${missing[0]}. Is a yearly file missing?`);
}

const year = (y) => power.filter((_, i) => dateOf(i).startsWith(String(y)));
const mean = (xs) => xs.reduce((a, v) => a + v, 0) / xs.length;
/** Every calendar year the data covers, such as 2025 and 2026, so the text keeps up when a new year's file is added. */
const years = [];
for (let y = Number(FIRST.slice(0, 4)); y <= Number(last.slice(0, 4)); y++) years.push(y);
const yearsText = years.length > 1 ? `${years.slice(0, -1).join(", ")} and ${years[years.length - 1]}` : String(years[0]);
const lines = [
  `${power.length} days, ${FIRST} to ${last}.${missing.length ? ` No report on ${missing.join(", ")}; the day before is held.` : ""}`,
  ...outages.map((o) => `Refuelling: 0% from ${o.from} for ${o.days} days, back on line ${o.back}, 100% on ${o.full}.`),
  `Average daily power: ${years.map((y, i) => `${mean(year(y)).toFixed(1)}% in ${y}${i === years.length - 1 ? " to date" : ""}`).join(", ")}.`,
];
for (const l of lines) console.log(l);

const read = new Date().toISOString().slice(0, 10);
const body = `/**
 * McGuire 1, a Westinghouse four-loop pressurised water reactor in North Carolina: its percent power every day of
 * ${yearsText}. Generated by scripts/nuclear-plant-data.mjs on ${read}; don't edit by hand.
 *
 * Source: NRC Power Reactor Status Reports, public domain (a US government work),
 * https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/power-reactor-status-reports
 * Read ${read}.
 *
 * Confirmed elsewhere:
 * - The autumn 2026 refuelling lasted 29 days: NukeWorker's outage log, https://nukeworker.com/outages/unit/mcguire-1/
 * - McGuire 1 is a four-loop Westinghouse PWR designed for 3,411 MWt, the simulated unit's rating: NRC NUREG-1772,
 *   https://www.nrc.gov/reading-rm/doc-collections/nuregs/staff/sr1772/index, and Wikipedia,
 *   https://en.wikipedia.org/wiki/McGuire_Nuclear_Station
 *
 * Key figures:
${lines.map((l) => ` * - ${l}`).join("\n")}
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "NRC power reactor status reports", url: "https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/power-reactor-status-reports" },
  { name: "NukeWorker", url: "https://nukeworker.com/outages/unit/mcguire-1/" },
] as const;

export const REAL_UNIT = "${UNIT}";
/** The first day of POWER, as YYYY-MM-DD. */
export const POWER_FIRST = "${FIRST}";
/** Percent power each morning, one value a day. */
export const POWER: number[] = [${power.join(",")}];

/** Refuelling outages: first day at 0%, days at 0%, first day back on line and first day at 100%. */
export const OUTAGES = ${JSON.stringify(outages)} as const;
`;

writeFileSync(OUT, body);
console.log(`Wrote ${OUT}: ${(body.length / 1024).toFixed(1)} KB, ${(gzipSync(body).length / 1024).toFixed(1)} KB gzipped`);
