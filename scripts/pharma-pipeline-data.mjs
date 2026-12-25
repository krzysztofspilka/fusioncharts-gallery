/**
 * Fetches the real figures behind the Pharma R&D Pipeline dashboard, checks them against a second source, and writes
 * src/components/dashboards/PharmaPipeline.real.ts.
 *
 * Usage: `node scripts/pharma-pipeline-data.mjs [work folder]`. It downloads about 3 MB into the work folder (default:
 * a temporary folder), and nothing is fetched at runtime. The sources:
 * - ClinicalTrials.gov API v2, for the size and length of company trials. Its terms ask for its name, the date the
 *   registry processed the data, and a note of any change. Rerun this script to keep the figures current.
 * - The FDA's compilation of new medicines and its yearly lists, for approvals by year. Public domain.
 * - Wong, Siah and Lo, Biostatistics 2019, for success rates by phase, 2005 to 2015. CC BY 4.0, through Europe PMC.
 * - BIO, Informa Pharma Intelligence and QLS Advisors, 2021, for success rates and phase lengths, 2011 to 2020. The
 *   report is copyrighted and comes as a PDF, so its plain figures are typed in below, with how many programs each
 *   one rests on.
 * - Zhou et al., Nature Communications 2025, table 1, to confirm the approval counts only.
 * Each check prints its result and stops the script when it fails.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/PharmaPipeline.real.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "pharma-real-"));
mkdirSync(WORK, { recursive: true });

/** Read on this date. */
const READ = new Date().toISOString().slice(0, 10);
const FIRST_YEAR = 2010;
const THIS_YEAR = 2026;
/** Trials whose main results came in between these days count towards the sizes and lengths. */
const DONE_FROM = "2021-01-01";
const DONE_TO = "2025-12-31";

const FDA_LIST = (year) => `https://www.fda.gov/drugs/novel-drug-approvals-fda/novel-drug-approvals-${year}`;
const FDA_COMPILATION_PAGE = "https://www.fda.gov/drugs/drug-approvals-and-databases/compilation-cder-new-molecular-entity-nme-drug-and-new-biologic-approvals";
const FDA_COMPILATION = "https://www.fda.gov/media/177921/download?attachment";
const WONG_PAGE = "https://academic.oup.com/biostatistics/article/20/2/273/4817524";
const WONG = "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6409418/fullTextXML";
const BIO_PAGE = "https://www.bio.org/clinical-development-success-rates-and-contributing-factors-2011-2020";
const ZHOU = "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC12572394/fullTextXML";
const REGISTRY = "https://clinicaltrials.gov/api/v2";

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file);
}

const notes = [];
function check(name, ok, detail) {
  const line = `${name}: ${detail}`;
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
  if (!ok) throw new Error(`check failed: ${line}`);
  notes.push(line);
}

const text = (html) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
/** The rows of a table in HTML or JATS, as lists of cell texts. */
const tableRows = (html) => [...html.matchAll(/<tr[\s>].*?<\/tr>/gs)].map((r) => [...r[0].matchAll(/<t[dh][^>]*?(?:\/>|>(.*?)<\/t[dh]>)/gs)].map((c) => text(c[1] ?? "")));

// ---------------------------------------------------------------- approvals by year

/** One file out of a zip, found through the zip's own directory. */
function unzip(zip, name) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let at = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    const [method, size, nameLength, extra, comment, start] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)];
    if (zip.toString("utf8", at + 46, at + 46 + nameLength) === name) {
      const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
      const raw = zip.subarray(from, from + size);
      return (method === 0 ? raw : inflateRawSync(raw)).toString("utf8");
    }
    at += 46 + nameLength + extra + comment;
  }
  throw new Error(`${name} is not in the workbook`);
}

/** The FDA's compilation: new medicines by approval year, split into small molecules (NDA) and biologics (BLA). */
function compilation(workbook) {
  const strings = [...unzip(workbook, "xl/sharedStrings.xml").matchAll(/<si>(.*?)<\/si>/gs)].map((s) => text([...s[1].matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join("")));
  const rows = [...unzip(workbook, "xl/worksheets/sheet1.xml").matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map((row) => {
    const cells = {};
    for (const [, attrs, body] of row[1].matchAll(/<c ([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const value = body?.match(/<v>(.*?)<\/v>/s)?.[1];
      if (value !== undefined) cells[attrs.match(/r="([A-Z]+)/)[1]] = attrs.includes('t="s"') ? strings[Number(value)] : value;
    }
    return cells;
  });
  const column = (title) => Object.entries(rows[0]).find(([, v]) => v.trim() === title)[0];
  const [kind, year] = [column("NDA/BLA"), column("Approval Year")];
  const out = new Map();
  for (const row of rows.slice(1)) {
    const y = Number(row[year]);
    const now = out.get(y) ?? { small: 0, biologic: 0 };
    if (row[kind] === "BLA") now.biologic += 1;
    else now.small += 1;
    out.set(y, now);
  }
  return out;
}

/**
 * One of the FDA's yearly lists. Since 2017 a biologic's name ends in a hyphen and four letters, such as "-ldrm". The
 * list leaves them out now and then, so the usual endings of biologic names count too.
 */
function yearlyList(html) {
  const rows = tableRows(html).filter((r) => r.length >= 4 && /^\d+\.?$/.test(r[0]));
  const biologic = rows.filter((r) => /-(?!type\b)[a-z]{4}\b|(mab|grastim|cept)\b|\balfa\b/i.test(r[2])).length;
  const asOf = html.match(/Content current as of:.*?datetime="(\d{4}-\d\d-\d\d)/s)?.[1];
  return { total: rows.length, small: rows.length - biologic, biologic, asOf };
}

const compiled = compilation(await get(FDA_COMPILATION, "fda-compilation.xlsx"));
const lists = {};
for (let y = 2021; y <= THIS_YEAR; y++) lists[y] = yearlyList((await get(FDA_LIST(y), `fda-${y}.html`)).toString("utf8"));
const totalOf = (y) => compiled.get(y).small + compiled.get(y).biologic;

for (let y = 2021; y < THIS_YEAR; y++) {
  check(`FDA ${y}`, totalOf(y) === lists[y].total && compiled.get(y).biologic === lists[y].biologic, `${totalOf(y)} in the compilation and ${lists[y].total} on the yearly list, ${compiled.get(y).biologic} of them biologics`);
}
const zhouXml = (await get(ZHOU, "zhou-2025.xml")).toString("utf8");
const zhouTable = zhouXml.slice(zhouXml.indexOf("explicit numbers of annually"));
const zhou = new Map(
  tableRows(zhouTable.slice(0, zhouTable.indexOf("</table>")))
    .filter((r) => /^20\d\d$/.test(r[0]))
    .map((r) => [Number(r[0]), Number(r[1]) + Number(r[2])]),
);
const checked = [];
for (let y = FIRST_YEAR; y <= 2023; y++) if (zhou.get(y) === totalOf(y)) checked.push(y);
check("FDA counts against Zhou et al. 2025", checked.length === 14, `the same total in ${checked.length} of 14 years, 2010 to 2023`);
const newest = lists[THIS_YEAR];
const best = Math.max(...[...compiled.keys()].filter((y) => y >= 1985).map(totalOf));
check(`Record year ${THIS_YEAR}`, newest.total > best, `${newest.total} approvals to ${newest.asOf}, against a high of ${best} in any year since 1985`);

const approvals = [];
for (let y = FIRST_YEAR; y < THIS_YEAR; y++) approvals.push([y, compiled.get(y).small, compiled.get(y).biologic]);
approvals.push([THIS_YEAR, newest.small, newest.biologic]);

// ---------------------------------------------------------------- success rates and phase lengths

/** The six disease areas, with the MeSH terms the registry files their trials under and their names in each study. */
const AREAS = {
  onc: { mesh: ["Neoplasms"], wong: "Oncology", bio: ["Oncology"] },
  metab: { mesh: ["Metabolic Diseases", "Endocrine System Diseases"], wong: "endocrinology", bio: ["Metabolic", "Endocrine"] },
  inf: { mesh: ["Infections"], wong: "Infectious disease", bio: ["Infectious disease"] },
  imm: { mesh: ["Autoimmune Diseases"], wong: "inflammation", bio: ["Autoimmune"] },
  neuro: { mesh: ["Nervous System Diseases", "Mental Disorders"], wong: "CNS", bio: ["Neurology", "Psychiatry"] },
  cv: { mesh: ["Cardiovascular Diseases"], wong: "Cardiovascular", bio: ["Cardiovascular"] },
};
const IDS = Object.keys(AREAS);

/** BIO report, figure 2: programs that left each phase, and the percent that moved on. Read 2026-12-25. */
const BIO_ODDS = {
  Oncology: [[1628, 48.8], [1732, 24.6], [495, 47.7], [324, 92.0]],
  Metabolic: [[136, 61.8], [149, 45.0], [66, 63.6], [48, 87.5]],
  Endocrine: [[319, 43.3], [293, 26.6], [151, 66.2], [124, 86.3]],
  "Infectious disease": [[403, 57.8], [414, 38.4], [197, 64.0], [156, 92.9]],
  Autoimmune: [[413, 55.2], [471, 31.4], [219, 65.3], [202, 94.1]],
  Neurology: [[516, 47.7], [504, 26.8], [226, 53.1], [165, 86.7]],
  Psychiatry: [[150, 52.7], [164, 26.8], [71, 56.3], [57, 91.2]],
  Cardiovascular: [[214, 50.0], [252, 21.0], [105, 55.2], [80, 82.5]],
};
/** BIO report, figure 17b: programs that moved on, and the years each phase took them. Read 2026-12-25. */
const BIO_YEARS = {
  Oncology: [[795, 2.7], [426, 3.7], [236, 3.1], [298, 0.8]],
  Metabolic: [[84, 2.0], [67, 3.2], [42, 3.1], [42, 1.2]],
  Endocrine: [[138, 1.8], [78, 3.4], [100, 3.7], [107, 1.8]],
  "Infectious disease": [[233, 2.0], [159, 3.5], [126, 3.1], [145, 1.2]],
  Autoimmune: [[228, 2.1], [148, 3.6], [143, 3.2], [190, 1.1]],
  Neurology: [[246, 2.1], [135, 3.7], [120, 3.7], [143, 1.6]],
  Psychiatry: [[79, 2.3], [44, 3.4], [40, 2.8], [52, 1.8]],
  Cardiovascular: [[107, 2.4], [53, 3.8], [58, 4.2], [66, 1.2]],
};
/** Areas the report splits in two are joined, each weighted by its number of programs. */
const pooled = (table, names, digits) =>
  [0, 1, 2, 3].map((k) => {
    const parts = names.map((n) => table[n][k]);
    return Number((parts.reduce((s, [n, v]) => s + n * v, 0) / parts.reduce((s, [n]) => s + n, 0)).toFixed(digits));
  });
const recent = Object.fromEntries(IDS.map((a) => [a, pooled(BIO_ODDS, AREAS[a].bio, 1)]));
const years = Object.fromEntries(IDS.map((a) => [a, pooled(BIO_YEARS, AREAS[a].bio, 2)]));

/** Wong et al., table 3: the "All" row of each group, phase by phase. Its last step runs from phase 3 to approval. */
const wongXml = (await get(WONG, "wong-2019.xml")).toString("utf8");
const wongTable = tableRows([...wongXml.matchAll(/<table-wrap.*?<\/table-wrap>/gs)][2][0]);
const earlier = {};
let group = "";
for (const row of wongTable) {
  if (row[0]) group = row[0];
  const area = IDS.find((a) => AREAS[a].wong === group);
  if (area && row[1] === "All") earlier[area] = [row[3], row[6], row[9]].map(Number);
}
for (const a of IDS) if (earlier[a]?.some((v) => !(v > 0 && v < 100)) !== false) throw new Error(`Wong et al. has no rates for ${a}`);

const toApproval = (a) => (recent[a][2] * recent[a][3]) / 100;
check("Phase 2 is the hardest step", IDS.every((a) => earlier[a][1] === Math.min(...earlier[a]) && recent[a][1] === Math.min(...recent[a])), "in both studies, in all six areas");
check(
  "Cancer is the least likely to get from phase 3 to approval",
  IDS.every((a) => a === "onc" || (earlier[a][2] > earlier.onc[2] && toApproval(a) > toApproval("onc"))),
  `in both studies, ${earlier.onc[2]}% and ${toApproval("onc").toFixed(1)}%`,
);
const gap = Math.max(...IDS.map((a) => Math.abs(earlier[a][2] - toApproval(a))));
check("Phase 3 to approval, one study against the other", gap <= 17, `at most ${gap.toFixed(1)} points apart in any area, tolerance 17. The dashboard shows both`);

// ---------------------------------------------------------------- the registry's trials

const processed = JSON.parse((await get(`${REGISTRY}/version`, "registry-version.json")).toString("utf8")).dataTimestamp.slice(0, 10);
const PHASES = ["AREA[Phase]PHASE1 AND NOT AREA[Phase]PHASE2", "AREA[Phase]PHASE2 AND NOT AREA[Phase]PHASE3", "AREA[Phase]PHASE3"];
const COMPANY_TRIALS = `AREA[StudyType]INTERVENTIONAL AND AREA[LeadSponsorClass]INDUSTRY AND (AREA[InterventionType]DRUG OR AREA[InterventionType]BIOLOGICAL) AND AREA[OverallStatus]COMPLETED AND AREA[PrimaryCompletionDate]RANGE[${DONE_FROM},${DONE_TO}]`;
/** A registry date, taking the middle of the month when only the month is given. */
const day = (s) => Date.parse(s.length === 7 ? `${s}-15` : s) / 86_400_000;

async function trials(area, phase) {
  const topic = AREAS[area].mesh.map((m) => `AREA[ConditionMeshTerm]"${m}" OR AREA[ConditionAncestorTerm]"${m}"`).join(" OR ");
  const rows = [];
  for (let token = "", page = 0; page === 0 || token; page++) {
    const query = new URLSearchParams({ "query.term": `${COMPANY_TRIALS} AND ${PHASES[phase]} AND (${topic})`, pageSize: "1000", fields: "EnrollmentCount,StartDate,PrimaryCompletionDate" });
    if (token) query.set("pageToken", token);
    const reply = JSON.parse((await get(`${REGISTRY}/studies?${query}`, `trials-${area}-${phase + 1}-${page}.json`)).toString("utf8"));
    for (const { protocolSection: p } of reply.studies) {
      const patients = p.designModule?.enrollmentInfo?.count ?? 0;
      const [from, to] = [p.statusModule?.startDateStruct?.date, p.statusModule?.primaryCompletionDateStruct?.date];
      if (patients > 0 && from && to && day(to) > day(from)) rows.push({ patients, months: (day(to) - day(from)) / 30.4375 });
    }
    token = reply.nextPageToken ?? "";
  }
  return rows;
}
const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * q;
  return sorted[Math.floor(at)] + (sorted[Math.ceil(at)] - sorted[Math.floor(at)]) * (at % 1);
};
const typical = {};
const pool = { onc: [], rest: [] };
let counted = 0;
for (const a of IDS) {
  typical[a] = [];
  for (let k = 0; k < 3; k++) {
    const rows = await trials(a, k);
    if (rows.length < 100) throw new Error(`only ${rows.length} trials for ${a}, phase ${k + 1}`);
    counted += rows.length;
    pool[a === "onc" ? "onc" : "rest"].push(...rows.map((r) => r.months));
    const of = (key, digits) => [0.25, 0.5, 0.75].map((q) => Number(quantile(rows.map((r) => r[key]), q).toFixed(digits)));
    typical[a].push({ trials: rows.length, patients: of("patients", 0), months: of("months", 1) });
  }
}
const ratio = quantile(pool.onc, 0.5) / quantile(pool.rest, 0.5);
check("Cancer trials take about twice as long", ratio >= 1.6 && ratio <= 2.6, `${ratio.toFixed(1)} times the median of the other areas in the registry. Wong et al. report twice as long, from another database`);
console.log(`${counted} trial entries, registry data of ${processed}`);

// ---------------------------------------------------------------- write

const list = (record, cell) => IDS.map((a) => `  ${a}: ${cell(record[a])},`).join("\n");
const module = `/**
 * Real figures behind the Pharma R&D Pipeline dashboard. Written by scripts/pharma-pipeline-data.mjs on ${READ}; do
 * not edit by hand. The company, its candidates and their trials are simulated on top of them.
 *
 * Sources, all read ${READ}:
 * - ClinicalTrials.gov, from the National Library of Medicine, data processed by the registry on ${processed}.
 *   ${REGISTRY}/studies
 *   Changes made to the data: completed company trials of a medicine whose main results came in from ${DONE_FROM} to
 *   ${DONE_TO} are grouped by phase and disease area, and only their medians and quartiles are kept. A phase 1 and 2
 *   trial counts as phase 2, and a phase 2 and 3 trial as phase 3.
 * - The FDA's compilation of new medicines since 1985, and its yearly lists. US Government work, public domain.
 *   ${FDA_COMPILATION_PAGE}
 *   Vaccines, gene therapies and blood products are approved by another FDA center and are not in it.
 * - Wong, Siah and Lo, "Estimation of clinical trial success rates and related parameters", Biostatistics 20 (2019),
 *   table 3, all indications, 2005 to 2015. CC BY 4.0. ${WONG_PAGE}
 * - BIO, Informa Pharma Intelligence and QLS Advisors, "Clinical Development Success Rates and Contributing Factors
 *   2011–2020" (2021), figures 2 and 17b. Plain figures only. ${BIO_PAGE}
 *   Its metabolic and endocrine rates are joined here, and its neurology and psychiatry rates, by number of programs.
 * - Check only: Zhou et al., "Dynamic clinical trial success rates for drugs in the 21st century", Nature
 *   Communications 16 (2025), table 1. https://doi.org/10.1038/s41467-025-64552-2
 *
 * Checks:
${notes.map((n) => ` * - ${n}.`).join("\n")}
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/data-api/api" },
  { name: "FDA approvals", url: "${FDA_COMPILATION_PAGE}" },
  { name: "2005–2015 study", url: "${WONG_PAGE}" },
  { name: "2011–2020 study", url: "${BIO_PAGE}" },
] as const;

/** The day ClinicalTrials.gov processed the data, which its terms ask to show. */
export const REGISTRY_DATE = "${processed}";
/** The day the FDA's ${THIS_YEAR} list was current. */
export const APPROVALS_TO = "${newest.asOf}";

/** 2011 to 2020: percent of programs that moved on from phase 1, phase 2, phase 3 and review. */
export const ODDS_RECENT = {
${list(recent, (v) => `[${v.join(", ")}]`)}
} as const;

/** 2005 to 2015: percent that moved on from phase 1 and phase 2, and from phase 3 all the way to approval. */
export const ODDS_EARLIER = {
${list(earlier, (v) => `[${v.join(", ")}]`)}
} as const;

/** 2011 to 2020: years a program that moved on spent in phase 1, phase 2, phase 3 and review. */
export const PHASE_YEARS = {
${list(years, (v) => `[${v.join(", ")}]`)}
} as const;

/** Completed company trials in phases 1, 2 and 3: how many, and the quartiles of patients and months to main results. */
export const TYPICAL = {
${list(typical, (v) => `[${v.map((t) => `{ trials: ${t.trials}, patients: [${t.patients.join(", ")}], months: [${t.months.join(", ")}] }`).join(", ")}]`)}
} as const;

/** New medicines the FDA approved: the year, small molecules, biologics. ${THIS_YEAR} runs to \`APPROVALS_TO\`. */
export const APPROVALS = [
${approvals.map((r) => `  [${r.join(", ")}],`).join("\n")}
] as const;
`;
writeFileSync(OUT, module);
console.log(`wrote ${OUT}`);
