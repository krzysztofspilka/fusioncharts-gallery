/**
 * Builds the real known-exploited-vulnerability feed that the Security Operations Centre dashboard replays.
 *
 * Usage: `node scripts/security-ops-data.mjs [work folder]`. It downloads about 6 MB into the work folder (default: a
 * temporary folder) and writes src/components/dashboards/SecurityOps.real.ts. Nothing is fetched at runtime.
 *
 * Sources, both public domain as works of the US government:
 * - CISA's Known Exploited Vulnerabilities catalog: the CVE, product, date added, due date, ransomware use and CWE.
 * - NIST's National Vulnerability Database, API 2.0: the CVSS base score, plus its own copy of CISA's date added and
 *   due date, which the script checks against the catalog.
 * Every score is checked against the CVE Program's record (cveawg.mitre.org), which carries the scores that the CVE's
 * numbering authority and CISA's ADP publish. The score kept is one that both list, NIST's own when it is among them.
 * The script stops when a check falls below its threshold.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "soc-real-"));
mkdirSync(WORK, { recursive: true });
const OUT = join(ROOT, "src/components/dashboards/SecurityOps.real.ts");

/** The first and last days the dashboard replays. Later additions are dropped, so a rerun gives the same module. */
const FIRST_DAY = "2025-01-01";
const LAST_DAY = "2026-12-22";
const READ_ON = new Date().toISOString().slice(0, 10);

const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const NVD_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0";
const CVE_URL = "https://cveawg.mitre.org/api/cve";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, name, wait = 0) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
      if (res.ok) {
        writeFileSync(file, Buffer.from(await res.arrayBuffer()));
        break;
      }
      if (attempt >= 3 || (res.status !== 403 && res.status !== 429 && res.status < 500)) throw new Error(`${res.status} for ${url}`);
      await sleep(10_000 * (attempt + 1));
    }
    if (wait) await sleep(wait);
  }
  return JSON.parse(readFileSync(file, "utf8"));
}

const DAY_MS = 86_400_000;
const dayOf = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / DAY_MS);
const isoOf = (day) => new Date(Date.parse(`${FIRST_DAY}T00:00:00Z`) + day * DAY_MS).toISOString().slice(0, 10);

/* CISA KEV */

const kev = await get(KEV_URL, "kev.json");
const entries = kev.vulnerabilities
  .filter((v) => v.dateAdded >= FIRST_DAY && v.dateAdded <= LAST_DAY)
  .sort((a, b) => a.dateAdded.localeCompare(b.dateAdded) || a.cveID.localeCompare(b.cveID));
console.log(`CISA KEV catalog ${kev.catalogVersion}: ${entries.length} additions from ${FIRST_DAY} to ${LAST_DAY}`);

/* NVD, in windows of up to 120 days on the KEV date added */

const nvd = new Map();
const windows = [];
for (let start = Date.parse(`${FIRST_DAY}T00:00:00Z`); start <= Date.parse(`${LAST_DAY}T00:00:00Z`); start += 110 * DAY_MS) {
  const end = Math.min(start + 109 * DAY_MS, Date.parse(`${LAST_DAY}T00:00:00Z`));
  windows.push([new Date(start).toISOString().slice(0, 10), new Date(end).toISOString().slice(0, 10)]);
}
for (const [from, to] of windows) {
  const url = `${NVD_URL}?hasKev&kevStartDate=${from}T00:00:00.000&kevEndDate=${to}T23:59:59.999&resultsPerPage=2000`;
  const page = await get(url, `nvd-${from}.json`, 7000);
  if (page.totalResults > page.resultsPerPage) throw new Error(`NVD window ${from} has more than one page`);
  for (const { cve } of page.vulnerabilities) nvd.set(cve.id, cve);
}

/** Every CVSS base score NVD lists, NIST's own v3.1 first, then the other v3.1, v4.0 and v3.0 scores. */
function nvdScores(cve) {
  const m = cve?.metrics ?? {};
  const out = [];
  for (const key of ["cvssMetricV31", "cvssMetricV40", "cvssMetricV30"]) {
    const list = [...(m[key] ?? [])].sort((a, b) => (a.type === "Primary" ? 0 : 1) - (b.type === "Primary" ? 0 : 1));
    for (const x of list) out.push({ score: x.cvssData.baseScore, version: x.cvssData.version, nist: x.source === "nvd@nist.gov" });
  }
  return out;
}

let addedSame = 0;
let dueSame = 0;
let missing = 0;
const dateMisses = [];
for (const v of entries) {
  const c = nvd.get(v.cveID);
  if (!c) {
    missing++;
    continue;
  }
  if (c.cisaExploitAdd === v.dateAdded) addedSame++;
  else dateMisses.push(`${v.cveID} added ${v.dateAdded} vs ${c.cisaExploitAdd}`);
  if (c.cisaActionDue === v.dueDate) dueSame++;
  else dateMisses.push(`${v.cveID} due ${v.dueDate} vs ${c.cisaActionDue}`);
}
const found = entries.length - missing;
console.log(`NVD has ${found} of ${entries.length}. Date added matches ${addedSame}, due date matches ${dueSame}`);
if (dateMisses.length) console.log(`  differences: ${dateMisses.slice(0, 8).join("; ")}`);
if (found / entries.length < 0.97 || addedSame / found < 0.97 || dueSame / found < 0.95) throw new Error("NVD does not confirm the KEV dates");

/* The CVE Program's record of every addition: the scores its numbering authority and CISA's ADP publish */

const chosen = new Map();
let nistSame = 0;
let bothList = 0;
let nvdOnly = 0;
let unscored = 0;
const scoreMisses = [];
for (const v of entries) {
  const list = nvdScores(nvd.get(v.cveID));
  const rec = await get(`${CVE_URL}/${v.cveID}`, `cve-${v.cveID}.json`, 120).catch(() => null);
  const containers = [rec?.containers?.cna, ...(rec?.containers?.adp ?? [])].filter(Boolean);
  const theirs = containers.flatMap((c) => (c.metrics ?? []).flatMap((m) => Object.values(m).map((x) => x?.baseScore).filter((n) => typeof n === "number")));
  if (!list.length && !theirs.length) {
    unscored++;
    continue;
  }
  const nist = list.find((x) => x.nist);
  if (nist && theirs.includes(nist.score)) nistSame++;
  const shared = list.find((x) => theirs.includes(x.score));
  if (shared) {
    bothList++;
    chosen.set(v.cveID, shared);
  } else if (list.length) {
    nvdOnly++;
    chosen.set(v.cveID, list[0]);
    scoreMisses.push(`${v.cveID} ${list[0].score} vs ${theirs.join("/") || "none"}`);
  } else unscored++;
}
const scoredRows = bothList + nvdOnly;
console.log(`Scores: ${bothList} listed by both NVD and the CVE Program, ${nvdOnly} by NVD only, ${unscored} by neither. NIST's own score matches the CVE record for ${nistSame}`);
if (scoreMisses.length) console.log(`  NVD only: ${scoreMisses.slice(0, 8).join("; ")}`);
if (bothList / scoredRows < 0.95) throw new Error("The CVE Program does not confirm enough scores");

/* CWE groups */

const GROUPS = ["Injection", "Memory safety", "Access control", "File handling", "Deserialization", "Forgery", "Other", "No CWE given"];
const CWE = {
  0: [74, 77, 78, 88, 89, 91, 94, 95, 96, 98, 116, 470, 611, 917, 1336],
  1: [119, 120, 121, 122, 124, 125, 126, 129, 131, 134, 190, 191, 401, 415, 416, 457, 476, 680, 704, 763, 787, 822, 824, 843, 908],
  2: [250, 266, 269, 276, 281, 284, 285, 287, 288, 290, 305, 306, 345, 347, 425, 521, 552, 639, 640, 693, 732, 798, 862, 863, 1390],
  3: [22, 23, 24, 35, 36, 59, 61, 73, 426, 427, 434],
  4: [502],
  5: [352, 601, 918],
};
const groupOf = new Map(Object.entries(CWE).flatMap(([g, ids]) => ids.map((id) => [id, Number(g)])));
function group(cwes) {
  const ids = (cwes ?? []).map((c) => Number(String(c).replace("CWE-", ""))).filter(Number.isFinite);
  if (!ids.length) return 7;
  for (const id of ids) if (groupOf.has(id)) return groupOf.get(id);
  return 6;
}

/* Module */

const products = [];
const productIndex = new Map();
const rows = entries.map((v) => {
  const s = chosen.get(v.cveID);
  if (!productIndex.has(v.product)) {
    productIndex.set(v.product, products.length);
    products.push(v.product);
  }
  return [v.cveID, dayOf(v.dateAdded), dayOf(v.dueDate) - dayOf(v.dateAdded), productIndex.get(v.product), s ? Math.round(s.score * 10) : 0, group(v.cwes), v.knownRansomwareCampaignUse === "Known" ? 1 : 0];
});

const byYear = (y) => entries.filter((v) => v.dateAdded.startsWith(y)).length;
const withScore = rows.filter((r) => r[4] > 0);
const critical = withScore.filter((r) => r[4] >= 90).length;
const ransom = rows.filter((r) => r[6]).length;
const medianScore = [...withScore.map((r) => r[4])].sort((a, b) => a - b)[Math.floor(withScore.length / 2)] / 10;
const versions = [...chosen.values()].reduce((acc, x) => ((acc[x.version] = (acc[x.version] ?? 0) + 1), acc), {});

const header = `/**
 * Known exploited vulnerabilities as CISA added them, ${FIRST_DAY} to ${LAST_DAY}, for the Security Operations Centre
 * dashboard's replay. Generated by scripts/security-ops-data.mjs on ${READ_ON}. Don't edit by hand; rerun the script.
 *
 * Sources, read on ${READ_ON}:
 * - CISA Known Exploited Vulnerabilities catalog, version ${kev.catalogVersion}.
 *   ${KEV_URL}
 *   Public domain, a work of the US government (CISA). Gives each CVE, its product, date added, due date, known
 *   ransomware use and CWE.
 * - NIST National Vulnerability Database, CVE API 2.0, queried with hasKev by date added.
 *   ${NVD_URL}
 *   Public domain, a work of the US government (NIST). Gives the CVSS base scores, and its own copy of CISA's dates.
 * - CVE Program records, one per CVE.
 *   ${CVE_URL}/<id>
 *   The scores the numbering authority and CISA's ADP publish. The CVE terms of use allow reuse with attribution.
 * The score kept is one that NVD and the CVE record both list, preferring NIST's own, then v3.1 over v4.0 and v3.0.
 * CWE groups are the script's own, from the first CWE in CISA's entry that the script maps; see CWE in the script.
 * Versions kept: ${Object.entries(versions).map(([k, n]) => `v${k} ${n}`).join(", ")}.
 *
 * Checks:
 * - NVD lists ${found} of the ${entries.length} additions. Its copy of CISA's date added matches ${addedSame}, and its due date
 *   matches ${dueSame}.
 * - ${bothList} scores are listed by both NVD and the CVE record, ${nvdOnly} by NVD alone and ${unscored} by neither. NIST's own
 *   score equals one in the CVE record for ${nistSame}. Elsewhere the authority's score is kept.
 *
 * Key figures: ${byYear("2025")} additions in 2025 and ${byYear("2026")} in 2026 to ${LAST_DAY}. ${withScore.length} have a CVSS score,
 * ${critical} of them critical (9.0 or more), and the median is ${medianScore}. CISA marks ransomware use as known for ${ransom}.
 */`;

const body = `${header}

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "CISA KEV catalog", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog" },
  { name: "NIST NVD", url: "https://nvd.nist.gov/vuln" },
] as const;

/** Day 0 of the replay. Every day below counts from it. */
export const KEV_FIRST_DAY = "${FIRST_DAY}";
/** The last day with data. */
export const KEV_LAST = ${dayOf(LAST_DAY)};
/** The CWE groups that {@link KEV} rows point into. */
export const KEV_GROUPS = ${JSON.stringify(GROUPS)} as const;
/** Product names, which {@link KEV} rows point into. */
export const KEV_PRODUCTS: readonly string[] = ${JSON.stringify(products)};
/**
 * One row per addition, oldest first: CVE ID, day added, days from added to due, product index, CVSS base score
 * times ten (0 when NVD has none), CWE group index, and 1 when ransomware use is known.
 */
export const KEV: readonly (readonly [string, number, number, number, number, number, 0 | 1])[] = [
${rows.map((r) => `  ${JSON.stringify(r)},`).join("\n")}
];
`;

writeFileSync(OUT, body);
console.log(`Wrote ${OUT}: ${rows.length} rows, ${products.length} products, last day ${isoOf(dayOf(LAST_DAY))}`);
