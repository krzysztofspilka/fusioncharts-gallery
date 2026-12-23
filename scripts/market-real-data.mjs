/**
 * Fetches the Market & Economy demos' real data, checks it against a second publisher, and rewrites the generated
 * blocks in src/lib/real-data/market-breadth.ts and market-economy.ts.
 *
 * Usage: `node scripts/market-real-data.mjs [work folder]`. It downloads about 25 MB into the work folder (default: a
 * temporary folder) and needs `unzip` on the path. Every source is open: the Federal Reserve, the US Treasury, the
 * ECB, the BIS, the World Bank and the EIA. NBER's recession dates are typed into market-economy.ts by hand, as NBER
 * blocks scripted downloads. The checks print the largest gap between the two publishers of each series and stop the
 * script when a gap exceeds its tolerance, which docs/real-world-data/market.md states.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "market-real-"));
mkdirSync(WORK, { recursive: true });

/** The last day of data the demos show. Later days are dropped, so a rerun reproduces the same charts. */
const LAST_DAY = "2026-12-22";
/** The first day the daily demos show, and the base of the basket index. */
const FIRST_DAY = "2025-01-02";

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}
const text = (file) => readFileSync(file, "utf8");
const unzip = (file, member) => execFileSync("unzip", ["-p", file, member], { maxBuffer: 512 * 1024 * 1024 }).toString("utf8");
const round = (v, d = 2) => Number(v.toFixed(d));

function check(name, gaps, tolerance) {
  const sizes = gaps.map(Math.abs).sort((a, b) => a - b);
  const worst = sizes.at(-1);
  const line = `${name}: ${gaps.length} values, largest gap ${round(worst, 3)} (tolerance ${tolerance}), 99% within ${round(sizes[Math.floor(sizes.length * 0.99)], 3)}`;
  if (!(worst <= tolerance)) throw new Error(line);
  console.log(line);
}

/* Exchange rates: the Fed's H.10 noon buying rates in New York, and the ECB's reference rates at 14:15 CET. */

const BASKET = ["AUD", "BRL", "CAD", "CHF", "CNY", "EUR", "GBP", "INR", "JPY", "KRW", "MXN", "MYR", "NOK", "NZD", "SEK", "SGD", "THB", "ZAR"];
/** H.10 quotes these four in US dollars per unit, the rest in units per US dollar. */
const DOLLARS_PER_UNIT = new Set(["AUD", "EUR", "GBP", "NZD"]);

async function fedRates() {
  const file = await get(
    "https://www.federalreserve.gov/datadownload/Output.aspx?rel=H10&series=60f32914ab61dfab590e0e470153e3ae&lastobs=&from=01/01/1999&to=12/31/2026&filetype=csv&label=include&layout=seriescolumn",
    "h10.csv",
  );
  const lines = text(file).split(/\r?\n/);
  const codes = lines.find((l) => l.startsWith('"Currency:"')).replace(/"/g, "").split(",").slice(1);
  const rates = {};
  for (const line of lines.filter((l) => /^\d{4}-/.test(l))) {
    const [date, ...cells] = line.split(",");
    if (date > LAST_DAY) continue;
    cells.forEach((cell, i) => {
      if (cell !== "ND" && cell !== "") (rates[codes[i]] ??= {})[date] = Number(cell);
    });
  }
  return rates;
}

async function ecbRates() {
  const codes = [...new Set([...BASKET.filter((c) => c !== "EUR"), "USD"])];
  const file = await get(`https://data-api.ecb.europa.eu/service/data/EXR/D.${codes.join("+")}.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=1999-01-01`, "ecb-daily.csv");
  const rates = {};
  const [head, ...rows] = text(file).trim().split(/\r?\n/);
  const col = head.split(",");
  const [ci, ti, vi] = ["CURRENCY", "TIME_PERIOD", "OBS_VALUE"].map((k) => col.indexOf(k));
  for (const row of rows) {
    const cells = row.split(",");
    if (cells[ti] <= LAST_DAY && cells[vi]) (rates[cells[ci]] ??= {})[cells[ti]] = Number(cells[vi]);
  }
  return rates;
}

/** Dollars per unit of a currency on a day, from H.10. */
const fedValue = (fed, code, day) => (DOLLARS_PER_UNIT.has(code) ? fed[code][day] : 1 / fed[code][day]);
/** The same from the ECB: its US dollar rate over its rate for the currency. */
const ecbValue = (ecb, code, day) => (code === "EUR" ? ecb.USD[day] : ecb.USD[day] / ecb[code][day]);

/* Breadth: the 18 currencies against the US dollar, every day all 18 have an H.10 rate. */

function breadth(fed, ecb) {
  const days = Object.keys(fed.EUR)
    .filter((d) => d >= "2023-06-01" && BASKET.every((c) => fed[c][d] !== undefined))
    .sort();
  const value = Object.fromEntries(BASKET.map((c) => [c, days.map((d) => fedValue(fed, c, d))]));
  const base = days.indexOf(FIRST_DAY);
  const rows = [];
  for (let t = 0; t < days.length; t++) {
    const day = days[t];
    if (day < "2024-10-01") continue;
    let rising = 0;
    let falling = 0;
    let above50 = 0;
    let above200 = 0;
    let highs = 0;
    let lows = 0;
    let log = 0;
    const yearAgo = new Date(Date.parse(day) - 364 * 86400000).toISOString().slice(0, 10);
    for (const c of BASKET) {
      const v = value[c];
      if (v[t] > v[t - 1]) rising++;
      if (v[t] < v[t - 1]) falling++;
      const mean = (n) => v.slice(t - n + 1, t + 1).reduce((a, x) => a + x, 0) / n;
      if (v[t] > mean(50)) above50++;
      if (v[t] > mean(200)) above200++;
      const year = v.slice(days.findIndex((d) => d >= yearAgo), t);
      if (v[t] > Math.max(...year)) highs++;
      if (v[t] < Math.min(...year)) lows++;
      log += Math.log(v[t] / v[base]);
    }
    rows.push([day, round(100 * Math.exp(log / BASKET.length)), rising, falling, above50, above200, highs, lows]);
  }
  const gaps = [];
  for (const c of BASKET) for (const d of days.filter((x) => x >= "2024-01-01" && ecb.USD[x] && ecb[c === "EUR" ? "USD" : c][x])) gaps.push((ecbValue(ecb, c, d) / fedValue(fed, c, d) - 1) * 100);
  check("Basket rates, Fed against ECB, % gap", gaps, 3);
  return rows;
}

/* Euro volatility: the ECB's daily rate, with H.10 as the check. */

function euro(fed, ecb) {
  const days = Object.keys(ecb.USD).sort();
  const start = days.indexOf(FIRST_DAY) - 21;
  const rows = days.slice(start).map((d) => [d, ecb.USD[d]]);
  const all = days.map((d) => ecb.USD[d]);
  const returns = all.slice(1).map((v, i) => Math.log(v / all[i]));
  const vols = returns.slice(20).map((_, i) => {
    const w = returns.slice(i, i + 21);
    const m = w.reduce((a, x) => a + x, 0) / 21;
    return Math.sqrt(w.reduce((a, x) => a + (x - m) ** 2, 0) / 20) * Math.sqrt(252) * 100;
  });
  const sorted = [...vols].sort((a, b) => a - b);
  const tenth = (p) => round(sorted[Math.floor(p * sorted.length)], 1);
  console.log(`Euro volatility since ${days[0]}: lowest tenth below ${tenth(0.1)}%, highest tenth above ${tenth(0.9)}%`);
  check("Euro, ECB against Fed, % gap", rows.filter(([d]) => fed.EUR[d]).map(([d, v]) => (v / fed.EUR[d] - 1) * 100), 1.5);
  return { rows, calm: tenth(0.1), busy: tenth(0.9) };
}

/* Peso and yen: H.10's units per dollar, with the ECB's cross rates as the check. */

function pesoYen(fed, ecb) {
  const days = Object.keys(fed.MXN).filter((d) => fed.JPY[d] && d >= "2024-11-01").sort();
  const start = days.indexOf(FIRST_DAY) - 20;
  const rows = days.slice(start).map((d) => [d, fed.MXN[d], fed.JPY[d]]);
  for (const c of ["MXN", "JPY"]) {
    const gaps = rows.filter(([d]) => ecb.USD[d]).map(([d]) => (ecb[c][d] / ecb.USD[d] / fed[c][d] - 1) * 100);
    check(`${c} per dollar, Fed against ECB, % gap`, gaps, 3);
  }
  return rows;
}

/* Treasury yields: the Treasury's daily par yield curve, with the Fed's fitted curve and bill rates as the check. */

const MATURITIES = ["1 Mo", "3 Mo", "6 Mo", "1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr", "20 Yr", "30 Yr"];

async function treasury() {
  const out = {};
  for (let year = 1990; year <= 2026; year++) {
    const file = await get(
      `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${year}&page&_format=csv`,
      `treasury-${year}.csv`,
    );
    const [head, ...rows] = text(file).trim().split(/\r?\n/);
    const col = head.replace(/"/g, "").split(",");
    for (const row of rows) {
      const cells = row.split(",");
      const [m, d, y] = cells[0].split("/");
      const day = `${y}-${m}-${d}`;
      if (day > LAST_DAY) continue;
      out[day] = Object.fromEntries(MATURITIES.map((k) => [k, cells[col.indexOf(k)] ? Number(cells[col.indexOf(k)]) : null]));
    }
  }
  return out;
}

async function fitted() {
  const file = await get("https://www.federalreserve.gov/data/yield-curve-tables/feds200628.csv", "feds200628.csv");
  const lines = text(file).split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith("Date,"));
  const col = lines[at].split(",");
  const out = {};
  for (const line of lines.slice(at + 1)) {
    const cells = line.split(",");
    if (cells[0] < "1990-01-01") continue;
    out[cells[0]] = Object.fromEntries([1, 2, 3, 5, 7, 10, 20, 30].map((y) => [`${y} Yr`, Number(cells[col.indexOf(`SVENPY${String(y).padStart(2, "0")}`)])]));
  }
  return out;
}

async function bills() {
  const file = await get("https://www.federalreserve.gov/datadownload/Output.aspx?rel=H15&filetype=zip", "h15.zip");
  const xml = unzip(file, "H15_data.xml");
  const series = (id) => {
    const block = xml.slice(xml.indexOf(`SERIES_NAME="${id}"`), xml.indexOf("</kf:Series>", xml.indexOf(`SERIES_NAME="${id}"`)));
    return Object.fromEntries([...block.matchAll(/OBS_VALUE="([^"]+)"[^>]*TIME_PERIOD="([^"]+)"/g)].map(([, v, t]) => [t, Number(v)]));
  };
  /* Bills trade on a discount basis; the Treasury's curve gives bond-equivalent yields. */
  const equivalent = (d, days) => (365 * d) / (360 - (d * days) / 100);
  const raw = { "1 Mo": [series("RIFSGFSW04_N.B"), 28], "3 Mo": [series("RIFSGFSM03_N.B"), 91], "6 Mo": [series("RIFSGFSM06_N.B"), 182] };
  return Object.fromEntries(Object.entries(raw).map(([k, [s, days]]) => [k, Object.fromEntries(Object.entries(s).map(([t, d]) => [t, equivalent(d, days)]))]));
}

function curves(tsy, fit, bill) {
  const dates = ["2025-01-02", "2025-12-31", "2026-12-18"];
  const out = dates.map((d) => ({ date: d, rates: MATURITIES.map((k) => tsy[d][k]) }));
  const gaps = [];
  for (const d of dates) for (const k of MATURITIES) gaps.push(tsy[d][k] - (k in bill ? bill[k][d] : fit[d][k]));
  check("Curve dates, Treasury against Fed bills and fitted curve, points", gaps, 0.15);
  return out;
}

function spread(tsy, fit) {
  const months = {};
  for (const [d, r] of Object.entries(tsy)) if (r["10 Yr"] !== null && r["2 Yr"] !== null) (months[d.slice(0, 7)] ??= []).push([d, r["10 Yr"] - r["2 Yr"]]);
  const rows = Object.keys(months)
    .sort()
    .map((m) => [m, round(months[m].reduce((a, [, v]) => a + v, 0) / months[m].length)]);
  /* The fitted curve leaves out the newest bonds, so it sits lower than the Treasury's in stressed months before 2010. */
  const gaps = rows.map(([m, v]) => {
    const days = months[m].filter(([d]) => Number.isFinite(fit[d]?.["10 Yr"]) && Number.isFinite(fit[d]?.["2 Yr"]));
    return [m, v - days.reduce((a, [d]) => a + fit[d]["10 Yr"] - fit[d]["2 Yr"], 0) / days.length];
  });
  check("Monthly 10-year minus 2-year, Treasury against Fed fitted curve, points", gaps.map(([, g]) => g), 0.8);
  check("The same from 2010, points", gaps.filter(([m]) => m >= "2010").map(([, g]) => g), 0.2);
  return rows;
}

/* The euro's real effective exchange rate: the ECB's EER-40, with the BIS broad index as the check. */

async function realEuro() {
  const file = await get("https://data-api.ecb.europa.eu/service/data/EXR/M.E03.EUR.ERC0.A?format=csvdata&detail=dataonly&startPeriod=1999-01", "ecb-reer.csv");
  const [head, ...rows] = text(file).trim().split(/\r?\n/);
  const col = head.split(",");
  const ecb = rows.map((r) => r.split(",")).map((c) => [c[col.indexOf("TIME_PERIOD")], Number(c[col.indexOf("OBS_VALUE")])]).filter(([m]) => m <= LAST_DAY.slice(0, 7));
  const zip = await get("https://data.bis.org/static/bulk/WS_EER_csv_flat.zip", "bis-eer.zip");
  const member = execFileSync("unzip", ["-Z1", zip]).toString().trim().split("\n")[0];
  const bis = {};
  const lines = execFileSync("sh", ["-c", `unzip -p "$1" "$2" | grep "M: Monthly,R: Real,B: Broad[^,]*,XM: "`, "sh", zip, member], { maxBuffer: 64 * 1024 * 1024 }).toString().trim().split("\n");
  for (const line of lines) {
    const cells = line.split(",");
    const at = cells.findIndex((c) => /^\d{4}-\d{2}$/.test(c));
    if (at > 0 && cells[at + 1]) bis[cells[at]] = Number(cells[at + 1]);
  }
  const both = ecb.filter(([m]) => bis[m]);
  const mean = (list) => list.reduce((a, x) => a + x, 0) / list.length;
  const [ecbMean, bisMean] = [mean(both.map(([, v]) => v)), mean(both.map(([m]) => bis[m]))];
  check("Euro real exchange rate, ECB against BIS, each over its own average, %", both.map(([m, v]) => (v / ecbMean - bis[m] / bisMean) * 100), 2.5);
  return ecb.map(([m, v]) => [m, round(v)]);
}

/* US natural gas at Henry Hub: the World Bank's monthly average, with the EIA's as the check. */

async function gas() {
  const page = text(await get("https://www.worldbank.org/en/research/commodity-markets", "wb-commodity.html"));
  const url = page.match(/https:\/\/thedocs\.worldbank\.org[^"]*CMO-Historical-Data-Monthly\.xlsx/)[0];
  const xlsx = await get(url, "cmo-monthly.xlsx");
  const shared = [...unzip(xlsx, "xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, si]) => [...si.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(""));
  const sheet = unzip(xlsx, "xl/worksheets/sheet2.xml");
  const cell = (row, col) => {
    const m = row.match(new RegExp(`<c r="${col}\\d+"([^>]*)>(?:<f>[^<]*</f>)?<v>([^<]*)</v>`));
    if (!m) return null;
    return m[1].includes('t="s"') ? shared[Number(m[2])] : m[2];
  };
  const rows = [...sheet.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map(([, r]) => r);
  const header = rows.find((r) => cell(r, "H") === "Natural gas, US");
  if (!header) throw new Error("Pink Sheet: column H is no longer US natural gas");
  const wb = {};
  for (const r of rows) {
    const month = cell(r, "A");
    if (month && /^\d{4}M\d{2}$/.test(month)) wb[`${month.slice(0, 4)}-${month.slice(5)}`] = Number(cell(r, "H"));
  }
  const eia = {};
  const html = text(await get("https://www.eia.gov/dnav/ng/hist/rngwhhdm.htm", "eia-henry-hub.htm"));
  for (const [, year, cells] of html.matchAll(/<td class='B4'>&nbsp;&nbsp;(\d{4})<\/td>([\s\S]*?)<\/tr>/g)) {
    [...cells.matchAll(/<td class='B3'>([^<]*)<\/td>/g)].forEach(([, v], i) => {
      if (v) eia[`${year}-${String(i + 1).padStart(2, "0")}`] = Number(v);
    });
  }
  const months = Object.keys(wb).filter((m) => m >= "2006-11" && m <= "2026-11").sort();
  check("Henry Hub monthly, World Bank against EIA, % gap", months.map((m) => (wb[m] / eia[m] - 1) * 100), 6);
  /* What the demo shows: for each calendar month, how often the price rose and its average change. */
  const season = (prices) =>
    Array.from({ length: 12 }, (_, k) => {
      const changes = months.slice(1).flatMap((m, i) => (Number(m.slice(5)) === k + 1 ? [(prices[m] / prices[months[i]] - 1) * 100] : []));
      return [changes.filter((c) => c > 0).length, changes.reduce((a, c) => a + c, 0) / changes.length];
    });
  const [a, b] = [season(wb), season(eia)];
  check("Months that rose, of 20, World Bank against EIA", a.map(([n], k) => n - b[k][0]), 2);
  check("Average change by month, World Bank against EIA, points", a.map(([, v], k) => v - b[k][1]), 1);
  return months.map((m) => round(wb[m]));
}

/* Rewrites the block between `/* market-real-data:<name> *\/` and `/* end *\/` in a data module. */
function write(file, blocks) {
  const path = join(ROOT, "src/lib/real-data", file);
  let source = text(path);
  for (const [name, value] of Object.entries(blocks)) {
    const re = new RegExp(`(/\\* market-real-data:${name} \\*/)[\\s\\S]*?(/\\* end \\*/)`);
    if (!re.test(source)) throw new Error(`${file} has no block "${name}"`);
    source = source.replace(re, `$1 ${value} $2`);
  }
  writeFileSync(path, source);
  console.log(`Wrote ${file}`);
}
const rowsText = (rows) => `[\n${rows.map((r) => `  ${JSON.stringify(r)},`).join("\n")}\n]`;

const fed = await fedRates();
const ecb = await ecbRates();
const tsy = await treasury();
const fit = await fitted();
const bill = await bills();
const vol = euro(fed, ecb);

write("market-breadth.ts", {
  days: rowsText(breadth(fed, ecb)),
  euro: rowsText(vol.rows),
  levels: JSON.stringify({ calm: vol.calm, busy: vol.busy }),
  pair: rowsText(pesoYen(fed, ecb)),
});
write("market-economy.ts", {
  curves: JSON.stringify(curves(tsy, fit, bill)),
  spread: rowsText(spread(tsy, fit)),
  reer: rowsText(await realEuro()),
  gas: JSON.stringify(await gas()),
});
console.log(`Downloads kept in ${WORK}`);
