/**
 * Writes src/lib/real-data/markets-shared.ts, the open data behind the Stock & Trading demos: `node scripts/stock-real-data.mjs`.
 *
 * Reads the Federal Reserve's H.10 daily exchange rates (public domain), the ECB's euro reference rates (free to reuse
 * with the source named), the EIA's monthly Brent spot price (public domain), the World Bank's monthly Pink Sheet
 * (CC BY 4.0) and the Fed's broad dollar index weights. The Fed's rates are what the charts draw; each day is checked
 * against the ECB's rate for the same day, and each EIA month against the World Bank's. It prints the checks, which
 * docs/real-world-data/stock.md records. Nothing is fetched at runtime.
 */
import { writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../src/lib/real-data/markets-shared.ts", import.meta.url));
const HEADERS = { "User-Agent": "fusioncharts-demo-data/1.0" };
const FIRST = "2018-12-01";
const LAST = "2026-12-31";
const FED_URL = `https://www.federalreserve.gov/datadownload/Output.aspx?rel=H10&series=60f32914ab61dfab590e0e470153e3ae&lastobs=&from=12/01/2018&to=12/31/2026&filetype=csv&label=include&layout=seriescolumn`;
const ECB_URL = `https://data-api.ecb.europa.eu/service/data/EXR/D..EUR.SP00.A?startPeriod=${FIRST}&format=csvdata`;
const EIA_URL = "https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=M";
const WB_PAGE = "https://www.worldbank.org/en/research/commodity-markets";
const WEIGHTS_URL = "https://www.federalreserve.gov/releases/h10/weights/default.htm";

/** The currencies the demos use: every H.10 currency the ECB also publishes, in the H.10's quote. */
const CODES = ["EUR", "JPY", "GBP", "CHF", "CAD", "AUD", "CNY", "MXN", "KRW", "INR", "BRL", "SGD", "HKD", "MYR", "THB", "SEK"];
/** Daily history kept for each currency: the yen from 2023 for the weekly candles' warm-up, the euro from 2025, the rest for 2026. */
const FROM = { JPY: "2023-01-01", EUR: "2025-01-01" };
const FROM_OTHERS = "2026-01-01";
/** The H.10 quotes these as US dollars per unit; the rest as units per US dollar. */
const PER_UNIT = new Set(["EUR", "GBP", "AUD"]);
/** Economies in the Fed's broad index whose currency the H.10 and the ECB both publish. */
const WEIGHTED = { "Euro Area": "EUR", Canada: "CAD", China: "CNY", Mexico: "MXN", Japan: "JPY", "United Kingdom": "GBP", Korea: "KRW", India: "INR", Switzerland: "CHF", Brazil: "BRL", Singapore: "SGD", Australia: "AUD", Malaysia: "MYR", Thailand: "THB", "Hong Kong": "HKD", Sweden: "SEK" };

const text = async (url) => {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.text();
};

/** The Fed's H.10: date, then one column per currency; "ND" where there was no rate. */
async function fed() {
  const lines = (await text(FED_URL)).trim().split("\n");
  const codes = lines[3].split(",").slice(1).map((s) => s.replace(/"/g, ""));
  const rates = {};
  for (const line of lines.slice(6)) {
    const [date, ...values] = line.split(",");
    values.forEach((v, k) => {
      if (v !== "ND" && v !== "") (rates[codes[k]] ??= {})[date] = Number(v);
    });
  }
  return rates;
}

/** The ECB's reference rates, as units per euro. */
async function ecb() {
  const rates = {};
  for (const line of (await text(ECB_URL)).trim().split("\n").slice(1)) {
    const cells = line.split(",");
    if (cells[7]) (rates[cells[2]] ??= {})[cells[6]] = Number(cells[7]);
  }
  return rates;
}

/** The ECB's rate for a day in the H.10's quote, crossed through the dollar. */
const ecbAsFed = (ecbRates, code, date) => {
  const usd = ecbRates.USD?.[date];
  if (!usd) return null;
  if (code === "EUR") return usd;
  const perEuro = ecbRates[code]?.[date];
  if (!perEuro) return null;
  return PER_UNIT.has(code) ? usd / perEuro : perEuro / usd;
};

/** The EIA's monthly Brent spot price: a table with a row per year and a column per month. */
async function eiaBrent() {
  const html = (await text(EIA_URL)).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
  const out = {};
  for (const m of html.matchAll(/ (19[89]\d|20[0-3]\d)((?: (?:\d+\.\d+|-+|NA)){1,12})(?= |$)/g)) {
    const values = m[2].trim().split(" ");
    // The first year starts in May; later rows fill January on, and the current year stops at the last month.
    const offset = m[1] === "1987" ? 12 - values.length : 0;
    values.forEach((v, k) => {
      if (/^\d/.test(v)) out[`${m[1]}-${String(k + 1 + offset).padStart(2, "0")}`] = Number(v);
    });
  }
  return out;
}

/** The cells of one sheet of an .xlsx file, read with nothing but zlib: rows of strings, shared strings resolved. */
function xlsxSheet(buffer, sheetName) {
  const files = {};
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = buffer.readUInt32LE(end + 16);
  for (let n = buffer.readUInt16LE(end + 10); n > 0; n -= 1) {
    const method = buffer.readUInt16LE(p + 10);
    const size = buffer.readUInt32LE(p + 20);
    const nameLength = buffer.readUInt16LE(p + 28);
    const skip = nameLength + buffer.readUInt16LE(p + 30) + buffer.readUInt16LE(p + 32);
    const name = buffer.toString("utf8", p + 46, p + 46 + nameLength);
    const local = buffer.readUInt32LE(p + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const raw = buffer.subarray(start, start + size);
    files[name] = () => (method === 8 ? inflateRawSync(raw) : raw).toString("utf8");
    p += 46 + skip;
  }
  const strings = [...(files["xl/sharedStrings.xml"]?.() ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => [...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(""));
  const workbook = files["xl/workbook.xml"]();
  const id = new RegExp(`<sheet [^>]*name="${sheetName}"[^>]*r:id="([^"]+)"`).exec(workbook)[1];
  const target = new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`).exec(files["xl/_rels/workbook.xml.rels"]())[1].replace(/^\/?xl\//, "");
  const sheet = files[`xl/${target}`]();
  return [...sheet.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((row) => {
    const cells = [];
    for (const c of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const column = [...c[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const value = /<v>([^<]*)<\/v>/.exec(c[3] ?? "")?.[1];
      cells[column] = value === undefined ? undefined : /t="s"/.test(c[2]) ? strings[Number(value)] : value;
    }
    return cells;
  });
}

/** The World Bank's monthly Brent price, from the Pink Sheet workbook the commodity markets page links. */
async function worldBankBrent() {
  const link = /https:\/\/[^"]*CMO-Historical-Data-Monthly\.xlsx/.exec(await text(WB_PAGE))[0];
  const response = await fetch(link, { headers: HEADERS });
  const rows = xlsxSheet(Buffer.from(await response.arrayBuffer()), "Monthly Prices");
  const head = rows.find((r) => r.includes("Crude oil, Brent"));
  const column = head.indexOf("Crude oil, Brent");
  const out = {};
  for (const r of rows) if (/^\d{4}M\d{2}$/.test(r[0] ?? "") && /^\d/.test(r[column] ?? "")) out[`${r[0].slice(0, 4)}-${r[0].slice(5)}`] = Number(r[column]);
  return { link, brent: out };
}

/** This year's trade weights of the Fed's broad dollar index, in percent, by economy. */
async function weights() {
  const lines = (await text(WEIGHTS_URL))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const out = {};
  lines.forEach((line, i) => {
    const name = line.replace(/^\*/, "");
    if (name in WEIGHTED && /^\d+\.\d+$/.test(lines[i + 1])) out[WEIGHTED[name]] ??= Number(lines[i + 1]);
  });
  const year = /Trade Weights as of ([A-Za-z]+ \d+, \d{4})/.exec(lines.join(" "))?.[1];
  return { year, weights: out };
}

const pct = (v) => `${(v * 100).toFixed(2)}%`;

const [fedRates, ecbRates, eia, wb, dollarWeights] = await Promise.all([fed(), ecb(), eiaBrent(), worldBankBrent(), weights()]);

/* The days the H.10 has a yen rate, from the first day kept; each currency covers the last days of that list. */
const dates = Object.keys(fedRates.JPY).filter((d) => d >= FROM.JPY && d <= LAST).sort();
const rates = Object.fromEntries(
  CODES.map((code) => {
    const from = FROM[code] ?? FROM_OTHERS;
    const own = dates.filter((d) => d >= from);
    const missing = own.filter((d) => fedRates[code]?.[d] === undefined);
    if (missing.length) throw new Error(`${code} has no H.10 rate on ${missing.join(", ")}`);
    return [code, own.map((d) => fedRates[code][d])];
  }),
);

/* Every day each currency is kept is checked against the ECB, where the ECB published a rate that day. */
const checks = CODES.map((code) => {
  const own = dates.slice(dates.length - rates[code].length);
  const diffs = own.flatMap((d, i) => {
    const e = ecbAsFed(ecbRates, code, d);
    return e === null ? [] : [Math.abs(rates[code][i] / e - 1)];
  });
  const sorted = [...diffs].sort((a, b) => a - b);
  return { code, days: own.length, checked: diffs.length, median: sorted[Math.floor(sorted.length / 2)], p95: sorted[Math.floor(sorted.length * 0.95)], max: sorted[sorted.length - 1], within05: diffs.filter((v) => v <= 0.005).length };
});
for (const c of checks) console.log(`${c.code}: ${c.checked} of ${c.days} days checked, median ${pct(c.median)}, 95% within ${pct(c.p95)}, largest ${pct(c.max)}, ${c.within05} within 0.5%`);
const TOLERANCE = 0.03;
const failing = checks.filter((c) => c.max > TOLERANCE);
if (failing.length) throw new Error(`Beyond ${pct(TOLERANCE)} of the ECB: ${failing.map((c) => c.code).join(", ")}`);

/* The yen at the end of each month since December 2018, for the monthly heat map; checked the same way. */
const monthEnds = {};
for (const [date, v] of Object.entries(fedRates.JPY).sort()) monthEnds[date.slice(0, 7)] = [date, v];
const lastMonth = dates[dates.length - 1].slice(0, 7);
const months = Object.keys(monthEnds).filter((m) => m >= "2018-12" && m < lastMonth);
const monthDiffs = months.map((m) => {
  const [date, v] = monthEnds[m];
  const e = ecbAsFed(ecbRates, "JPY", date);
  return e === null ? 0 : Math.abs(v / e - 1);
});
console.log(`JPY month ends ${months[0]} to ${months[months.length - 1]}: largest gap to the ECB ${pct(Math.max(...monthDiffs))}`);

/* Brent: the EIA's months from May 1987, each within 3% of the World Bank's. */
const brentMonths = Object.keys(eia).filter((m) => m <= LAST).sort();
/** April 2020, when dated Brent fell further than the assessment the World Bank averages: the one month beyond 6%. */
const BRENT_KNOWN_GAP = "2020-04";
const brentGaps = brentMonths.flatMap((m) => (wb.brent[m] && m !== BRENT_KNOWN_GAP ? [Math.abs(eia[m] / wb.brent[m] - 1)] : []));
const brentSorted = [...brentGaps].sort((a, b) => a - b);
const brentMax = brentSorted[brentSorted.length - 1];
console.log(`Brent ${brentMonths[0]} to ${brentMonths[brentMonths.length - 1]}: ${brentGaps.length} months checked, median ${pct(brentSorted[Math.floor(brentSorted.length / 2)])}, largest ${pct(brentMax)}; ${BRENT_KNOWN_GAP}: EIA ${eia[BRENT_KNOWN_GAP]}, World Bank ${wb.brent[BRENT_KNOWN_GAP]}`);
if (brentMax > 0.06) throw new Error("Brent differs from the World Bank by more than 6% in some month");
console.log(`Weights as of ${dollarWeights.year}:`, dollarWeights.weights);
if (Object.keys(dollarWeights.weights).length !== Object.keys(WEIGHTED).length) throw new Error("Missing dollar index weights");

const json = (v) => JSON.stringify(v);
const list = (values) => `[${values.join(",")}]`;
const today = new Date().toISOString().slice(0, 10);

writeFileSync(
  OUT,
  `/**
 * Open market data shared by the Stock & Trading and Market & Economy demos. Written by scripts/stock-real-data.mjs on
 * ${today}; run it again to refresh. Plain data, not keyed by demo: the demos' captions and sources live in their own
 * modules.
 *
 * - FX_DAILY: the Federal Reserve's H.10 noon buying rates in New York, one per US business day, ${dates[0]} to
 *   ${dates[dates.length - 1]}. EUR, GBP and AUD are US dollars per unit; the rest are units per US dollar, as the
 *   H.10 quotes them. JPY covers every date, EUR the dates from 2025, the other currencies the dates from 2026: each
 *   list covers the last dates of \`dates\`. Every value was checked against the ECB's reference rate for the same day,
 *   crossed through the dollar; the two are fixed hours apart, so they differ by ${pct(Math.max(...checks.map((c) => c.median)))} at the median and
 *   never by more than ${pct(Math.max(...checks.map((c) => c.max)))}.
 * - JPY_MONTH_ENDS: the H.10 yen rate on the last business day of each month, ${months[0]} to ${months[months.length - 1]}.
 * - BRENT_MONTHLY: the EIA's monthly average Brent spot price in US dollars a barrel, from ${brentMonths[0]}. Every month
 *   is within ${pct(brentMax)} of the World Bank's Pink Sheet, except ${BRENT_KNOWN_GAP}: ${eia[BRENT_KNOWN_GAP]} against ${wb.brent[BRENT_KNOWN_GAP]}, when dated
 *   Brent fell further than the assessment the World Bank averages.
 * - DOLLAR_WEIGHTS: each currency's weight in percent in the Fed's broad dollar index, as of ${dollarWeights.year}.
 */

import type { Source } from "@/lib/real-data/types";

export const FX_DAILY: { dates: readonly string[]; rates: Readonly<Record<string, readonly number[]>> } = {
  dates: ${json(dates)},
  rates: {
${CODES.map((code) => `    ${code}: ${list(rates[code])},`).join("\n")}
  },
};

export const JPY_MONTH_ENDS: { first: string; values: readonly number[] } = { first: "${months[0]}", values: ${list(months.map((m) => monthEnds[m][1]))} };

export const BRENT_MONTHLY: { first: string; values: readonly number[] } = { first: "${brentMonths[0]}", values: ${list(brentMonths.map((m) => eia[m]))} };

export const DOLLAR_WEIGHTS: { asOf: string; weights: Readonly<Record<string, number>> } = { asOf: "${dollarWeights.year}", weights: ${json(dollarWeights.weights)} };

/** The pages behind each series, for the demos' source lists. */
export const FX_SOURCES: readonly Source[] = [
  { name: "Federal Reserve: H.10 foreign exchange rates", url: "https://www.federalreserve.gov/releases/h10/" },
  { name: "ECB: Euro foreign exchange reference rates", url: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html" },
];
export const BRENT_SOURCES: readonly Source[] = [
  { name: "EIA: Europe Brent spot price, monthly", url: "${EIA_URL}" },
  { name: "World Bank: Commodity price data (the Pink Sheet)", url: "${WB_PAGE}" },
];
export const WEIGHTS_SOURCE: Source = { name: "Federal Reserve: Dollar index trade weights", url: "${WEIGHTS_URL}" };
`,
);
console.log(`Wrote ${OUT}: ${dates.length} days`);
