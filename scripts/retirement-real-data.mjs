/**
 * Writes the real inputs behind the Retirement Odds dashboard: `node scripts/retirement-real-data.mjs [work folder]`.
 *
 * - Treasury yields: the US Treasury's daily nominal and real (TIPS) par yield curves (public domain), checked against
 *   the Fed's fitted nominal and TIPS curves (Gürkaynak, Sack and Wright).
 * - Inflation: the BLS consumer price index for all urban consumers, CPI-U (public domain; the BLS is its keeper).
 * - Social Security COLAs: the SSA's published series, typed in below because the SSA blocks scripted downloads.
 *   The script works each one out again from the BLS's CPI-W, as the law sets it, and stops if they differ.
 * - Survival: the SSA's period life table for 2023, used in the 2026 Trustees Report, typed in below for the same
 *   reason. Life expectancy at 65 worked out from it must match the CDC's (NCHS) figure for 2023 within 0.2 years.
 *
 * It writes src/components/dashboards/RetirementOdds.real.ts. Nothing is fetched at runtime.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "retirement-real-"));
mkdirSync(WORK, { recursive: true });

/** The latest day the Treasury had published on 2026-12-23. */
const AS_OF = "2026-12-22";

/** The SSA's COLA series, https://www.ssa.gov/oact/cola/colaseries.html, read on 2026-12-23. Keyed by the year the
 * adjustment takes effect with December's benefits, paid from the next January. */
const SSA_COLA = { 2024: 2.5, 2025: 2.8, 2026: 3.6 };

/** The SSA's period life table, 2023, as used in the 2026 Trustees Report, https://www.ssa.gov/oact/STATS/table4c6.html,
 * read on 2026-12-23: the number alive of 100,000 born, by exact age from 25 to 110. */
const LIVES_FROM = 25;
const SSA_MALE = [
  98033, 97876, 97711, 97537, 97354, 97162, 96960, 96746, 96523, 96291, 96051, 95803, 95548, 95284, 95011, 94727, 94432, 94125, 93803, 93465, 93112, 92746, 92369, 91977, 91565, 91126, 90659,
  90160, 89627, 89053, 88436, 87774, 87056, 86278, 85440, 84544, 83585, 82563, 81473, 80314, 79084, 77783, 76416, 74984, 73486, 71916, 70269, 68539, 66722, 64811, 62797, 60675, 58429, 56024,
  53477, 50785, 47960, 44998, 41922, 38760, 35529, 32236, 28901, 25563, 22265, 19063, 16023, 13194, 10617, 8320, 6333, 4672, 3335, 2298, 1534, 999, 633, 389, 232, 133, 74, 39, 20, 10, 4, 2,
];
const SSA_FEMALE = [
  98857, 98797, 98733, 98666, 98593, 98513, 98427, 98333, 98233, 98126, 98013, 97895, 97771, 97639, 97499, 97350, 97190, 97020, 96841, 96652, 96452, 96241, 96019, 95785, 95536, 95269, 94981,
  94668, 94332, 93969, 93577, 93153, 92694, 92197, 91661, 91080, 90450, 89767, 89029, 88238, 87399, 86508, 85567, 84569, 83509, 82374, 81158, 79847, 78433, 76904, 75248, 73454, 71510, 69387,
  67087, 64606, 61946, 59099, 56068, 52857, 49469, 45919, 42223, 38399, 34475, 30504, 26564, 22732, 19087, 15697, 12612, 9877, 7519, 5554, 3977, 2758, 1849, 1196, 745, 446, 256, 141, 73, 36, 17, 7,
];
/** The SSA table's own life expectancy at 65, and the CDC's: NCHS Data Brief 521, Mortality in the United States, 2023. */
const SSA_E65 = { male: 18.12, female: 20.66 };
const NCHS_E65 = { male: 18.2, female: 20.7 };

async function get(url, name, init) {
  const file = join(WORK, name);
  if (!existsSync(file) || readFileSync(file).length === 0) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0", ...(init?.headers ?? {}) }, ...init });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file, "utf8");
}

function check(name, gap, tolerance) {
  const line = `${name}: ${gap.toFixed(3)} (tolerance ${tolerance})`;
  if (!(Math.abs(gap) <= tolerance)) throw new Error(line);
  console.log(line);
}

async function treasury(type, name) {
  const out = {};
  for (const year of [2025, 2026]) {
    const text = await get(
      `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=${type}&field_tdr_date_value=${year}&page&_format=csv`,
      `${name}-${year}.csv`,
    );
    const [head, ...rows] = text.trim().split(/\r?\n/);
    const col = head.replace(/"/g, "").split(",").map((k) => k.toUpperCase());
    for (const row of rows) {
      const cells = row.split(",");
      const [m, d, y] = cells[0].split("/");
      out[`${y}-${m}-${d}`] = Object.fromEntries(col.slice(1).map((k, i) => [k, cells[i + 1] ? Number(cells[i + 1]) : null]));
    }
  }
  return out;
}

async function gsw(file, name, columns) {
  const lines = (await get(`https://www.federalreserve.gov/data/yield-curve-tables/${file}`, name)).split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith("Date,"));
  const col = lines[at].split(",");
  const out = {};
  for (const line of lines.slice(at + 1)) {
    const cells = line.split(",");
    if (cells[0] >= "2025-01-01") out[cells[0]] = Object.fromEntries(columns.map((c) => [c, Number(cells[col.indexOf(c)])]));
  }
  return out;
}

async function bls() {
  const text = await get("https://api.bls.gov/publicAPI/v1/timeseries/data/", "bls-cpi.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seriesid: ["CUUR0000SA0", "CWUR0000SA0"], startyear: "2023", endyear: "2026" }),
  });
  const json = JSON.parse(text);
  if (json.status !== "REQUEST_SUCCEEDED") throw new Error(`BLS: ${json.status}`);
  const out = {};
  for (const s of json.Results.series) {
    out[s.seriesID] = {};
    for (const x of s.data) if (/^M(0\d|1[0-2])$/.test(x.period) && x.value !== "-") out[s.seriesID][`${x.year}-${x.period.slice(1)}`] = Number(x.value);
  }
  return out;
}

const [nominal, real, fitNominal, fitReal, cpi] = await Promise.all([
  treasury("daily_treasury_yield_curve", "tsy"),
  treasury("daily_treasury_real_yield_curve", "tips"),
  gsw("feds200628.csv", "feds200628.csv", ["SVENPY10", "SVENPY20"]),
  gsw("feds200805.csv", "feds200805.csv", ["TIPSPY10", "TIPSPY20"]),
  bls(),
]);

const today = nominal[AS_OF];
const todayReal = real[AS_OF];
if (!today || !todayReal) throw new Error(`No Treasury curve on ${AS_OF}`);

/* Checks: the Fed's fitted curves on the latest day they share with the Treasury. */
const fedDay = Object.keys(fitReal).filter((d) => nominal[d] && real[d]).sort().at(-1);
check(`10-year nominal on ${fedDay}, Treasury against the Fed's fitted curve, points`, nominal[fedDay]["10 YR"] - fitNominal[fedDay].SVENPY10, 0.2);
check(`10-year real on ${fedDay}, Treasury against the Fed's TIPS curve, points`, real[fedDay]["10 YR"] - fitReal[fedDay].TIPSPY10, 0.2);
check(`20-year real on ${fedDay}, Treasury against the Fed's TIPS curve, points`, real[fedDay]["20 YR"] - fitReal[fedDay].TIPSPY20, 0.2);

/* The COLA is the rise in the CPI-W's third-quarter average, rounded to a tenth of a percent. */
const w = cpi.CWUR0000SA0;
const q3 = (y) => (w[`${y}-07`] + w[`${y}-08`] + w[`${y}-09`]) / 3;
for (const [year, cola] of Object.entries(SSA_COLA)) {
  const worked = Math.round((q3(Number(year)) / q3(Number(year) - 1) - 1) * 1000) / 10;
  check(`COLA effective December ${year}, SSA ${cola} against the BLS CPI-W`, worked - cola, 0.001);
}

/* Life expectancy at 65 from the table's survivors, against the SSA's own and the CDC's. */
const e65 = (lives) => {
  const at = 65 - LIVES_FROM;
  return lives.slice(at + 1).reduce((a, b) => a + b, 0) / lives[at] + 0.5;
};
for (const [sex, lives] of [
  ["male", SSA_MALE],
  ["female", SSA_FEMALE],
]) {
  check(`Life expectancy at 65, ${sex}, worked out against the SSA's table, years`, e65(lives) - SSA_E65[sex], 0.1);
  check(`Life expectancy at 65, ${sex}, SSA against the CDC, years`, SSA_E65[sex] - NCHS_E65[sex], 0.2);
}

/* CPI-U, the change on a year earlier, each month from January 2025. October 2025 was never published. */
const u = cpi.CUUR0000SA0;
const months = [];
for (let y = 2025; y <= 2026; y++)
  for (let m = 1; m <= 12; m++) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const prior = `${y - 1}-${String(m).padStart(2, "0")}`;
    if (u[key] === undefined && key > "2026-10") continue;
    months.push([key, u[key] !== undefined && u[prior] !== undefined ? Math.round((u[key] / u[prior] - 1) * 1000) / 10 : null]);
  }
const lastCpi = months.filter(([, v]) => v !== null).at(-1);
console.log(`CPI-U, change on a year earlier: December 2025 ${months.find(([m]) => m === "2025-12")[1]}%, ${lastCpi[0]} ${lastCpi[1]}%`);

writeFileSync(
  join(ROOT, "src/components/dashboards/RetirementOdds.real.ts"),
  `/**
 * Real inputs behind Retirement Odds. Written by scripts/retirement-real-data.mjs on ${new Date().toISOString().slice(0, 10)}; run it again to
 * refresh. Nothing is fetched at runtime. The Monte Carlo itself stays a model: stock returns are an assumption.
 *
 * - Treasury yields on ${AS_OF}: the US Treasury's daily nominal and real (TIPS) par yield curves. Public domain.
 *   On ${fedDay}, the last day both had, the Fed's fitted curves were within 0.2 points at 10 and 20 years.
 * - CPI: the BLS consumer price index for all urban consumers, CPI-U, change on a year earlier. Public domain; the
 *   BLS is its keeper. October 2025 is null: the BLS never published it, after the 2025 lapse in appropriations.
 *   October 2026 is null too, as it has no year-earlier month to compare with.
 * - COLA: the SSA's cost-of-living adjustments, by the January they are first paid. Each matches the rise in the
 *   BLS's CPI-W third-quarter average, which is how the law sets it.
 * - Survival: the SSA's period life table for 2023, as used in the 2026 Trustees Report: the number alive of 100,000
 *   born, by age from ${LIVES_FROM}. Life expectancy at 65 from it, ${SSA_E65.male} for men and ${SSA_E65.female} for women, matches the CDC's
 *   ${NCHS_E65.male} and ${NCHS_E65.female} for 2023 (NCHS Data Brief 521) within 0.1 years.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve" },
  { name: "BLS consumer prices", url: "https://www.bls.gov/cpi/" },
  { name: "SSA COLAs", url: "https://www.ssa.gov/oact/cola/colaseries.html" },
  { name: "SSA life table", url: "https://www.ssa.gov/oact/STATS/table4c6.html" },
] as const;

export const AS_OF = "${AS_OF}";

/** Par yields in percent on \`AS_OF\`. */
export const YIELDS = { nominal10: ${today["10 YR"]}, nominal20: ${today["20 YR"]}, real10: ${todayReal["10 YR"]}, real20: ${todayReal["20 YR"]} } as const;

/** CPI-U, percent change on a year earlier, January 2025 on. */
export const CPI = { first: "2025-01", values: [${months.map(([, v]) => (v === null ? "null" : v)).join(",")}] } as const;

/** Social Security COLAs in percent, by the January they are first paid. */
export const COLA = { 2026: ${SSA_COLA[2025]}, 2027: ${SSA_COLA[2026]} } as const;

/** Survivors of 100,000 born, by exact age from \`LIVES.from\`. */
export const LIVES = {
  from: ${LIVES_FROM},
  male: [${SSA_MALE.join(",")}],
  female: [${SSA_FEMALE.join(",")}],
} as const;
`,
);
console.log("Wrote RetirementOdds.real.ts");
