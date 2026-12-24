/**
 * Writes the real market data behind the Trading Desk and Hedge Fund Monitor dashboards:
 * `node scripts/dashboard-markets-data.mjs [work folder]`.
 *
 * Every series is open and checked against a second, independent publisher; the script stops when a check fails.
 * - Exchange rates: the Federal Reserve's H.10 noon buying rates (public domain), checked against the ECB's reference
 *   rates (free to reuse with the source named), and against src/lib/real-data/markets-shared.ts where they overlap.
 * - Treasury yields: the US Treasury's daily par yield curve (public domain), checked against the Fed's fitted curve
 *   (Gürkaynak, Sack and Wright) and, for bills, the Fed's H.15 bill rates.
 * - Energy: the EIA's daily spot prices for Brent, WTI and Henry Hub gas (public domain, acknowledgment asked), with
 *   each month's average checked against the World Bank's Pink Sheet (CC BY 4.0).
 * - Fed decisions: the Board's target range changes, checked against the New York Fed's effective rate records.
 *
 * It writes src/components/dashboards/TradingDesk.real.ts and HedgeFund.real.ts. Nothing is fetched at runtime.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "dash-markets-"));
mkdirSync(WORK, { recursive: true });

/** The last day every publisher had on 2026-12-23: the EIA's spot prices end on 15 December. */
const LAST = "2026-12-15";
/** The desk's history starts here, so its 50-day average is settled by January 2025. */
const DESK_FROM = "2024-10-01";
/** The fund's history: four years, from 2023, after the yen interventions of late 2022 that put the two fixes 3.5% apart. */
const FUND_FROM = "2023-01-03";
/** The desk replays from the Fed's decision day; the fund from the first day of December. */
const DESK_REPLAY = "2026-12-09";
const FUND_REPLAY = "2026-12-01";
/** The curve's other tenors are kept for the replay and the month before it. */
const TAIL_FROM = "2026-10-30";

const CODES = ["EUR", "JPY", "GBP", "CHF", "AUD", "CAD", "CNY", "MXN"];
const PER_UNIT = new Set(["EUR", "GBP", "AUD"]);
const TENORS = ["3 Mo", "6 Mo", "1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr", "20 Yr", "30 Yr"];

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file) || readFileSync(file).length === 0) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    let body = Buffer.from(await res.arrayBuffer());
    // The Fed's download page sometimes answers fetch with an empty body; curl gets the file.
    if (body.length === 0) body = execFileSync("curl", ["-sfL", "-A", "data-fetch/1.0", url], { maxBuffer: 256 * 1024 * 1024 });
    if (body.length === 0) throw new Error(`Empty download: ${url}`);
    writeFileSync(file, body);
  }
  return file;
}
const read = (file) => readFileSync(file, "utf8");
const unzip = (file, member) => execFileSync("unzip", ["-p", file, member], { maxBuffer: 512 * 1024 * 1024 }).toString("utf8");
const plain = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

function check(name, gaps, tolerance) {
  const sizes = gaps.map(Math.abs).sort((a, b) => a - b);
  const worst = sizes.at(-1);
  const median = sizes[Math.floor(sizes.length / 2)];
  const line = `${name}: ${gaps.length} values, median gap ${median.toFixed(3)}, largest ${worst.toFixed(3)} (tolerance ${tolerance})`;
  if (!(worst <= tolerance)) throw new Error(line);
  console.log(line);
  return { median, worst, count: gaps.length };
}

/* Exchange rates ------------------------------------------------------------------------------- */

async function fedRates() {
  const file = await get(
    "https://www.federalreserve.gov/datadownload/Output.aspx?rel=H10&series=60f32914ab61dfab590e0e470153e3ae&lastobs=&from=10/01/2022&to=12/31/2026&filetype=csv&label=include&layout=seriescolumn",
    "h10.csv",
  );
  const lines = read(file).split(/\r?\n/);
  const codes = lines.find((l) => l.startsWith('"Currency:"')).replace(/"/g, "").split(",").slice(1);
  const rates = {};
  for (const line of lines.filter((l) => /^\d{4}-/.test(l))) {
    const [date, ...cells] = line.split(",");
    cells.forEach((cell, i) => {
      if (cell !== "ND" && cell !== "") (rates[codes[i]] ??= {})[date] = Number(cell);
    });
  }
  return rates;
}

async function ecbRates() {
  const file = await get(`https://data-api.ecb.europa.eu/service/data/EXR/D.USD+JPY+GBP+CHF+AUD+CAD+CNY+MXN.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=2022-10-01`, "ecb.csv");
  const [head, ...rows] = read(file).trim().split(/\r?\n/);
  const col = head.split(",");
  const [ci, ti, vi] = ["CURRENCY", "TIME_PERIOD", "OBS_VALUE"].map((k) => col.indexOf(k));
  const rates = {};
  for (const row of rows) {
    const c = row.split(",");
    if (c[vi]) (rates[c[ci]] ??= {})[c[ti]] = Number(c[vi]);
  }
  return rates;
}

/** The ECB's rate for a day in the H.10's quote, crossed through the dollar. */
function ecbAsFed(ecb, code, date) {
  const usd = ecb.USD?.[date];
  if (!usd) return null;
  if (code === "EUR") return usd;
  const perEuro = ecb[code]?.[date];
  if (!perEuro) return null;
  return PER_UNIT.has(code) ? usd / perEuro : perEuro / usd;
}

/** The site's own H.10 module, written by scripts/stock-real-data.mjs: the same rates must match exactly. */
function sharedFx() {
  const source = read(join(ROOT, "src/lib/real-data/markets-shared.ts"));
  const dates = JSON.parse(/dates: (\[[^\]]*\])/.exec(source)[1]);
  const out = {};
  for (const code of CODES) {
    const m = new RegExp(`\\n    ${code}: (\\[[^\\]]*\\])`).exec(source);
    if (!m) continue;
    const values = JSON.parse(m[1]);
    const own = dates.slice(dates.length - values.length);
    out[code] = Object.fromEntries(own.map((d, i) => [d, values[i]]));
  }
  return out;
}

/* Treasury yields ------------------------------------------------------------------------------- */

async function treasury(type, name) {
  const out = {};
  for (let year = 2022; year <= 2026; year++) {
    const file = await get(
      `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=${type}&field_tdr_date_value=${year}&page&_format=csv`,
      `${name}-${year}.csv`,
    );
    const [head, ...rows] = read(file).trim().split(/\r?\n/);
    const col = head.replace(/"/g, "").split(",");
    for (const row of rows) {
      const cells = row.split(",");
      const [m, d, y] = cells[0].split("/");
      out[`${y}-${m}-${d}`] = Object.fromEntries(col.slice(1).map((k, i) => [k, cells[i + 1] ? Number(cells[i + 1]) : null]));
    }
  }
  return out;
}

async function fitted() {
  const file = await get("https://www.federalreserve.gov/data/yield-curve-tables/feds200628.csv", "feds200628.csv");
  const lines = read(file).split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith("Date,"));
  const col = lines[at].split(",");
  const out = {};
  for (const line of lines.slice(at + 1)) {
    const cells = line.split(",");
    if (cells[0] < "2022-10-01") continue;
    out[cells[0]] = Object.fromEntries([1, 2, 3, 5, 7, 10, 20, 30].map((y) => [`${y} Yr`, Number(cells[col.indexOf(`SVENPY${String(y).padStart(2, "0")}`)])]));
  }
  return out;
}

async function bills() {
  const file = await get("https://www.federalreserve.gov/datadownload/Output.aspx?rel=H15&filetype=zip", "h15.zip");
  const xml = unzip(file, "H15_data.xml");
  const series = (id) => {
    const start = xml.indexOf(`SERIES_NAME="${id}"`);
    const block = xml.slice(start, xml.indexOf("</kf:Series>", start));
    return Object.fromEntries([...block.matchAll(/OBS_VALUE="([^"]+)"[^>]*TIME_PERIOD="([^"]+)"/g)].map(([, v, t]) => [t, Number(v)]));
  };
  /* Bills trade on a discount basis; the Treasury's curve gives bond-equivalent yields. */
  const equivalent = (d, days) => (365 * d) / (360 - (d * days) / 100);
  const raw = { "3 Mo": [series("RIFSGFSM03_N.B"), 91], "6 Mo": [series("RIFSGFSM06_N.B"), 182] };
  return Object.fromEntries(Object.entries(raw).map(([k, [s, days]]) => [k, Object.fromEntries(Object.entries(s).map(([t, d]) => [t, equivalent(d, days)]))]));
}

/* Energy --------------------------------------------------------------------------------------- */

/** An EIA daily history page: one row per week, "2026 Dec- 7 to Dec-11" then five prices, Monday to Friday. */
async function eiaDaily(url, name) {
  const text = plain(read(await get(url, name)));
  const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const out = {};
  for (const m of text.matchAll(/(\d{4}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)- ?(\d{1,2}) to (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)- ?\d{1,2}((?: (?:\d+\.\d+|NA|-+)?){0,5})/g)) {
    const monday = Date.UTC(Number(m[1]), months[m[2]], Number(m[3]));
    const cells = m[4].trim().split(" ").filter(Boolean);
    // Short weeks leave out the cells, not the days, so read the week from its stated dates instead.
    cells.forEach((v, k) => {
      if (/^\d/.test(v)) out[new Date(monday + k * 86400000).toISOString().slice(0, 10)] = Number(v);
    });
  }
  return out;
}

async function pinkSheet() {
  const page = read(await get("https://www.worldbank.org/en/research/commodity-markets", "wb.html"));
  const url = page.match(/https:\/\/thedocs\.worldbank\.org[^"]*CMO-Historical-Data-Monthly\.xlsx/)[0];
  const xlsx = await get(url, "cmo-monthly.xlsx");
  const shared = [...unzip(xlsx, "xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, si]) => [...si.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(""));
  const sheet = unzip(xlsx, "xl/worksheets/sheet2.xml");
  const rows = [...sheet.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map(([, r]) => {
    const cells = {};
    for (const c of r.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = /<v>([^<]*)<\/v>/.exec(c[3] ?? "")?.[1];
      if (v !== undefined) cells[c[1]] = /t="s"/.test(c[2]) ? shared[Number(v)] : v;
    }
    return cells;
  });
  const header = rows.find((r) => Object.values(r).includes("Crude oil, Brent"));
  const column = (label) => Object.keys(header).find((k) => header[k] === label);
  const cols = { BRENT: column("Crude oil, Brent"), WTI: column("Crude oil, WTI"), NATGAS: column("Natural gas, US") };
  const out = { BRENT: {}, WTI: {}, NATGAS: {} };
  for (const r of rows) {
    if (!/^\d{4}M\d{2}$/.test(r.A ?? "")) continue;
    for (const [k, c] of Object.entries(cols)) if (/^\d/.test(r[c] ?? "")) out[k][`${r.A.slice(0, 4)}-${r.A.slice(5)}`] = Number(r[c]);
  }
  return { url, prices: out };
}

/* Fed decisions ----------------------------------------------------------------------------------- */

async function decisions() {
  const text = plain(read(await get("https://www.federalreserve.gov/monetarypolicy/openmarket.htm", "openmarket.htm")));
  const out = [];
  for (const year of [2026, 2025]) {
    const block = new RegExp(`${year} Date Increase Decrease Level \\(%\\) (.*?) Back to year navigation`).exec(text)[1];
    for (const m of block.matchAll(/([A-Z][a-z]+) (\d{1,2}) (\d+|\.\.\.) (\d+|\.\.\.) ([\d.]+)-([\d.]+)/g)) {
      const effective = new Date(`${m[1]} ${m[2]}, ${year} 12:00 UTC`);
      // The table gives the day a change took effect, the day after the announcement.
      const announced = new Date(effective.getTime() - 86400000).toISOString().slice(0, 10);
      const change = (Number(m[3]) || 0) - (Number(m[4]) || 0);
      out.push({ date: announced, effective: effective.toISOString().slice(0, 10), change, low: Number(m[5]), high: Number(m[6]) });
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : 1));
  const effr = JSON.parse(read(await get("https://markets.newyorkfed.org/api/rates/unsecured/effr/search.json?startDate=2024-12-01&endDate=2026-12-22", "effr.json"))).refRates.sort((a, b) =>
    a.effectiveDate < b.effectiveDate ? -1 : 1,
  );
  const changes = [];
  for (let i = 1; i < effr.length; i++)
    if (effr[i].targetRateFrom !== effr[i - 1].targetRateFrom && effr[i].effectiveDate >= "2025-01-01") changes.push({ effective: effr[i].effectiveDate, low: effr[i].targetRateFrom, high: effr[i].targetRateTo });
  const board = out.filter((d) => d.effective >= "2025-01-01");
  if (JSON.stringify(board.map((d) => [d.effective, d.low, d.high])) !== JSON.stringify(changes.map((d) => [d.effective, d.low, d.high])))
    throw new Error(`Fed decisions differ: Board ${JSON.stringify(board)} against New York Fed ${JSON.stringify(changes)}`);
  console.log(`Fed decisions 2025 to 2026: ${board.length} changes, the same dates and ranges at the Board and the New York Fed`);

  /* The year's meetings, from the Board's calendar: each decision comes on the last day of its meeting. */
  const calendar = plain(read(await get("https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm", "fomccalendars.htm")));
  const year = /2026 FOMC Meetings (.*?) 2025 FOMC Meetings/.exec(calendar)[1];
  const meetings = [...year.matchAll(/(January|February|March|April|May|June|July|August|September|October|November|December)(?:\/[A-Za-z]+)? (?:\d{1,2}-)?(\d{1,2})\*? Statement/g)].map(([, month, day]) =>
    new Date(`${month} ${day}, 2026 12:00 UTC`).toISOString().slice(0, 10),
  );
  const missing = board.filter((d) => d.date >= "2026-01-01" && !meetings.includes(d.date));
  if (meetings.length !== 8 || missing.length) throw new Error(`2026 meetings ${meetings.join(", ")} miss ${missing.map((d) => d.date).join(", ")}`);
  console.log(`2026 meetings: ${meetings.join(", ")}`);
  return { board, meetings };
}

/* Build ----------------------------------------------------------------------------------------- */

const [fed, ecb, tsy, fit, bill, brent, wti, gas, wb, fomc] = await Promise.all([
  fedRates(),
  ecbRates(),
  treasury("daily_treasury_yield_curve", "tsy"),
  fitted(),
  bills(),
  eiaDaily("https://www.eia.gov/dnav/pet/hist/rbrted.htm", "eia-brent.htm"),
  eiaDaily("https://www.eia.gov/dnav/pet/hist/rwtcd.htm", "eia-wti.htm"),
  eiaDaily("https://www.eia.gov/dnav/ng/hist/rngwhhdd.htm", "eia-gas.htm"),
  pinkSheet(),
  decisions(),
]);
const energy = { BRENT: brent, WTI: wti, NATGAS: gas };

/** Days on which every publisher has every value the dashboards use. */
function commonDays(from) {
  const out = [];
  for (const d of Object.keys(tsy).sort()) {
    if (d < from || d > LAST) continue;
    if (TENORS.some((k) => tsy[d][k] === null || tsy[d][k] === undefined)) continue;
    if (CODES.some((c) => fed[c]?.[d] === undefined)) continue;
    if (Object.values(energy).some((s) => s[d] === undefined)) continue;
    out.push(d);
  }
  return out;
}
const fundDays = commonDays(FUND_FROM);
const deskDays = fundDays.filter((d) => d >= DESK_FROM);
console.log(`Common days: desk ${deskDays[0]} to ${deskDays.at(-1)} (${deskDays.length}), fund ${fundDays[0]} to ${fundDays.at(-1)} (${fundDays.length})`);
if (deskDays.at(-1) !== LAST) throw new Error(`The data ends on ${deskDays.at(-1)}, not ${LAST}`);

/* Checks */
const fxChecks = {};
for (const code of CODES) {
  const gaps = fundDays.flatMap((d) => {
    const e = ecbAsFed(ecb, code, d);
    return e === null ? [] : [(fed[code][d] / e - 1) * 100];
  });
  fxChecks[code] = check(`${code}, H.10 against the ECB, % gap`, gaps, 3);
}
const shared = sharedFx();
let matched = 0;
for (const [code, days] of Object.entries(shared))
  for (const [d, v] of Object.entries(days)) {
    if (d > LAST || fed[code]?.[d] === undefined) continue;
    if (fed[code][d] !== v) throw new Error(`${code} on ${d}: H.10 ${fed[code][d]}, markets-shared.ts ${v}`);
    matched += 1;
  }
console.log(`markets-shared.ts: ${matched} rates match the H.10 exactly`);

const tsyChecks = {};
for (const k of ["1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr", "20 Yr", "30 Yr"]) {
  const gaps = fundDays.filter((d) => Number.isFinite(fit[d]?.[k])).map((d) => tsy[d][k] - fit[d][k]);
  tsyChecks[k] = check(`${k} Treasury against the Fed's fitted curve, points`, gaps, 0.25);
}
for (const k of ["3 Mo", "6 Mo"]) {
  const gaps = fundDays.filter((d) => Number.isFinite(bill[k][d])).map((d) => tsy[d][k] - bill[k][d]);
  tsyChecks[k] = check(`${k} Treasury against H.15 bills, points`, gaps, 0.15);
}

const energyChecks = {};
for (const [key, daily] of Object.entries(energy)) {
  const months = {};
  for (const [d, v] of Object.entries(daily)) if (d >= "2023-01-01" && d <= LAST) (months[d.slice(0, 7)] ??= []).push(v);
  const gaps = Object.entries(months)
    .filter(([m, list]) => wb.prices[key][m] && list.length >= 15)
    .map(([m, list]) => (list.reduce((a, b) => a + b, 0) / list.length / wb.prices[key][m] - 1) * 100);
  energyChecks[key] = check(`${key} monthly average, EIA against the World Bank, %`, gaps, key === "NATGAS" ? 8 : 5);
}

/* Output helpers */
const gapsOf = (days) => days.slice(1).map((d, i) => String(Math.round((Date.parse(d) - Date.parse(days[i])) / 86400000))).join("");
const scaled = (values, digits) => `[${values.map((v) => Math.round(v * 10 ** digits)).join(",")}]`;
const today = new Date().toISOString().slice(0, 10);

const INSTRUMENTS = [
  ["EURUSD", (d) => fed.EUR[d], 4],
  ["USDJPY", (d) => fed.JPY[d], 2],
  ["GBPUSD", (d) => fed.GBP[d], 4],
  ["USDCHF", (d) => fed.CHF[d], 4],
  ["AUDUSD", (d) => fed.AUD[d], 4],
  ["USDCAD", (d) => fed.CAD[d], 4],
  ["USDCNY", (d) => fed.CNY[d], 4],
  ["USDMXN", (d) => fed.MXN[d], 4],
  ["UST2Y", (d) => tsy[d]["2 Yr"], 2],
  ["UST5Y", (d) => tsy[d]["5 Yr"], 2],
  ["UST10Y", (d) => tsy[d]["10 Yr"], 2],
  ["UST30Y", (d) => tsy[d]["30 Yr"], 2],
  ["BRENT", (d) => brent[d], 2],
  ["WTI", (d) => wti[d], 2],
  ["NATGAS", (d) => gas[d], 2],
];
const tailDays = deskDays.filter((d) => d >= TAIL_FROM);
const TAIL = [
  ["3M", "3 Mo"],
  ["6M", "6 Mo"],
  ["1Y", "1 Yr"],
  ["3Y", "3 Yr"],
  ["7Y", "7 Yr"],
  ["20Y", "20 Yr"],
];
const range = (x) => `${x.median.toFixed(2)} points apart at the median and ${x.worst.toFixed(2)} at most`;

writeFileSync(
  join(ROOT, "src/components/dashboards/TradingDesk.real.ts"),
  `/**
 * Real daily closes behind the Trading Desk. Written by scripts/dashboard-markets-data.mjs on ${today}; run it again
 * to refresh. Nothing is fetched at runtime.
 *
 * - Currencies: the Federal Reserve's H.10 noon buying rates in New York. Public domain; cite the Board. EUR, GBP and
 *   AUD are dollars per unit, the rest units per dollar. Every day was checked against the ECB's reference rate,
 *   crossed through the dollar: the two fix hours apart and differ by ${Math.max(...Object.values(fxChecks).map((c) => c.median)).toFixed(2)}% at the median, ${Math.max(...Object.values(fxChecks).map((c) => c.worst)).toFixed(2)}% at most.
 *   The rates also match src/lib/real-data/markets-shared.ts exactly where the two overlap.
 * - Treasury yields: the US Treasury's daily par yield curve, in percent. Public domain. Checked against the Fed's
 *   fitted curve for notes and bonds, ${range(tsyChecks["10 Yr"])} at 10 years, and the Fed's H.15 bill rates.
 * - Energy: the EIA's daily spot prices, Brent and WTI in dollars a barrel, Henry Hub gas in dollars per million Btu.
 *   Public domain; the EIA asks to be named. Each month's average is within ${Math.max(energyChecks.BRENT.worst, energyChecks.WTI.worst).toFixed(1)}% of the World Bank's
 *   Pink Sheet for oil and ${energyChecks.NATGAS.worst.toFixed(1)}% for gas (CC BY 4.0, used only to confirm).
 * - Fed decisions: the Board's target range changes, the same dates and ranges as the New York Fed's records.
 *
 * Only days on which every publisher has a value are kept, ${deskDays[0]} to ${deskDays.at(-1)}. Values are scaled
 * integers: divide by 10 to the power of \`digits\`. \`DAYS.gaps\` holds the calendar days between kept days.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "Federal Reserve H.10", url: "https://www.federalreserve.gov/releases/h10/" },
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve" },
  { name: "EIA spot prices", url: "https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm" },
  { name: "Fed decisions", url: "https://www.federalreserve.gov/monetarypolicy/openmarket.htm" },
] as const;

export const DAYS = { first: "${deskDays[0]}", gaps: "${gapsOf(deskDays)}" };

/** The desk replays the closes from this day on. */
export const REPLAY_FROM = "${DESK_REPLAY}";

export const CLOSES = {
${INSTRUMENTS.map(([key, at, digits]) => `  ${key}: { digits: ${digits}, values: ${scaled(deskDays.map(at), digits)} },`).join("\n")}
} as const;

/** The curve's other tenors, in hundredths of a percent, for the last ${tailDays.length} days. */
export const CURVE_TAIL = {
  from: ${deskDays.length - tailDays.length},
${TAIL.map(([key, k]) => `  "${key}": ${scaled(tailDays.map((d) => tsy[d][k]), 2)},`).join("\n")}
} as const;

/** Fed rate changes: the day announced, the change in basis points and the new target range. */
export const FED_MOVES = ${JSON.stringify(fomc.board.map((d) => ({ date: d.date, change: d.change, low: d.low, high: d.high })))} as const;

/** The days the Fed announced a decision in 2026, from the Board's meeting calendar. */
export const FED_MEETINGS = ${JSON.stringify(fomc.meetings)} as const;
`,
);

const fundAt = (d) => [tsy[d]["10 Yr"], tsy[d]["2 Yr"], fed.EUR[d], brent[d]];
writeFileSync(
  join(ROOT, "src/components/dashboards/HedgeFund.real.ts"),
  `/**
 * Real daily closes behind the Hedge Fund Monitor's rates and dollar moves. Written by
 * scripts/dashboard-markets-data.mjs on ${today}; run it again to refresh. Nothing is fetched at runtime.
 *
 * - US 10-year and 2-year yields: the US Treasury's daily par yield curve. Public domain. Checked against the Fed's
 *   fitted curve: ${range(tsyChecks["10 Yr"])} at 10 years, ${range(tsyChecks["2 Yr"])} at 2 years.
 * - The euro in dollars: the Federal Reserve's H.10 noon buying rate. Public domain. Checked against the ECB's
 *   reference rate every day: ${fxChecks.EUR.median.toFixed(2)}% apart at the median, ${fxChecks.EUR.worst.toFixed(2)}% at most.
 * - Brent crude: the EIA's daily spot price. Public domain. Monthly averages within ${energyChecks.BRENT.worst.toFixed(1)}% of the World Bank's.
 *
 * Days on which all four have a value, ${fundDays[0]} to ${fundDays.at(-1)}. Yields are in hundredths of a percent,
 * the euro in ten-thousandths of a dollar and Brent in cents.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve" },
  { name: "Federal Reserve H.10", url: "https://www.federalreserve.gov/releases/h10/" },
  { name: "EIA spot prices", url: "https://www.eia.gov/dnav/pet/hist/rbrted.htm" },
] as const;

export const FUND_DAYS = { first: "${fundDays[0]}", gaps: "${gapsOf(fundDays)}" };

/** The fund replays the closes from this day on. */
export const FUND_REPLAY = "${FUND_REPLAY}";

export const FUND_CLOSES = {
  ust10: ${scaled(fundDays.map((d) => fundAt(d)[0]), 2)},
  ust2: ${scaled(fundDays.map((d) => fundAt(d)[1]), 2)},
  eur: ${scaled(fundDays.map((d) => fundAt(d)[2]), 4)},
  brent: ${scaled(fundDays.map((d) => fundAt(d)[3]), 2)},
} as const;
`,
);
console.log("Wrote TradingDesk.real.ts and HedgeFund.real.ts");
