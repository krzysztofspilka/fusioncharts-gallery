/**
 * Builds the Rank Race dashboard's data: each 2024 presidential campaign's net receipts, month by month, from the
 * reports it filed with the FEC. It writes src/components/dashboards/RankRace.real.ts.
 *
 * Usage: `node scripts/rank-race-data.mjs [work folder]`. It makes four calls to the FEC's OpenFEC API and caches the
 * answers in the work folder (default: a temporary folder). Set FEC_API_KEY to use your own key; the shared DEMO_KEY
 * allows about 10 calls an hour. Nothing is fetched at runtime.
 *
 * FEC data is public domain, as a work of the US federal government. Campaign money has one legal record, the reports
 * each committee files with the FEC, so the script checks the FEC two ways: the sum of a campaign's reports must match
 * the FEC's own presidential summary. Four period totals were also checked against news coverage of the filings, read
 * on 23 December 2026: DeSantis $20.1M and Trump $17.7M in April to June 2023 (Bloomberg, CNN), and Harris $97M and
 * Trump $16M from 1 to 16 October 2024 (Politico, as reported by the Denver Gazette).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/RankRace.real.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "rank-race-"));
mkdirSync(WORK, { recursive: true });
const KEY = process.env.FEC_API_KEY ?? "DEMO_KEY";

/** The last day the race shows. Every campaign had filed its 2024 year-end report by then. */
const FIRST = "2022-12-31";
const MONTHS = 24;
/** How far a campaign's summed reports may drift from the FEC's summary, in dollars. */
const TOLERANCE = 400_000;

/*
 * Every campaign that took in more than $3 million. Name, party as the FEC lists it, and principal committee.
 * The Biden for President committee became Harris for President on 21 July 2024, so it runs under both names.
 */
const CAMPAIGNS = [
  { id: "C00836544", name: "Binkley", party: "R" },
  { id: "C00842302", name: "Burgum", party: "R" },
  { id: "C00842237", name: "Christie", party: "R" },
  { id: "C00841130", name: "DeSantis", party: "R" },
  { id: "C00833392", name: "Haley", party: "R" },
  { id: "C00703975", name: "Harris", party: "D", before: { name: "Biden", until: "2024-07-21" } },
  { id: "C00836916", name: "Kennedy", party: "I" },
  { id: "C00842039", name: "Pence", party: "R" },
  { id: "C00854778", name: "Phillips", party: "D" },
  { id: "C00833913", name: "Ramaswamy", party: "R" },
  { id: "C00540302", name: "Scott", party: "R" },
  { id: "C00856112", name: "Stein", party: "G" },
  { id: "C00828541", name: "Trump", party: "R" },
  { id: "C00834424", name: "Williamson", party: "D" },
];

async function api(path, params, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const url = new URL(`https://api.open.fec.gov/v1/${path}`);
    url.searchParams.set("api_key", KEY);
    for (const [k, v] of params) url.searchParams.append(k, v);
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${path}`);
    writeFileSync(file, await res.text());
  }
  return JSON.parse(readFileSync(file, "utf8"));
}

const committees = CAMPAIGNS.map((c) => ["committee_id", c.id]);
const reportParams = (cycle, page) => [["cycle", String(cycle)], ["per_page", "100"], ["page", String(page)], ["is_amended", "false"], ["sort", "coverage_end_date"], ...committees];

/* The latest version of every report each campaign filed for 2023–24, plus the Trump campaign's from late 2022. */
const reports = [
  ...(await api("reports/presidential/", reportParams(2024, 1), "reports-2024-p1.json")).results,
  ...(await api("reports/presidential/", reportParams(2024, 2), "reports-2024-p2.json")).results,
  ...(await api("reports/presidential/", reportParams(2022, 1), "reports-2022-p1.json")).results.filter((r) => r.committee_id === "C00828541"),
];
const summary = (await api("presidential/financial_summary/", [["election_year", "2024"], ["per_page", "40"], ["sort", "-net_receipts"]], "summary-2024.json")).results;

/** Net receipts as the FEC counts them: receipts less refunds, loan repayments and offsets to spending. */
const net = (r) =>
  r.total_receipts_period - r.total_contribution_refunds_period - r.total_loan_repayments_made_period - r.total_offsets_to_operating_expenditures_period;

const day = (iso) => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const monthEnds = Array.from({ length: MONTHS + 1 }, (_, k) => {
  const d = new Date(Date.UTC(2023, k, 0));
  return day(d.toISOString());
});
if (monthEnds[0] !== day(FIRST)) throw new Error("Month ends are off");

const series = CAMPAIGNS.map((c) => {
  const own = reports.filter((r) => r.committee_id === c.id).sort((a, b) => a.coverage_end_date.localeCompare(b.coverage_end_date));
  if (!own.length) throw new Error(`${c.name}: no reports`);
  for (let i = 1; i < own.length; i += 1) {
    if (day(own[i].coverage_start_date) !== day(own[i - 1].coverage_end_date) + 1) throw new Error(`${c.name}: a gap or overlap before ${own[i].coverage_start_date}`);
  }
  // Cumulative net receipts at each report's last day, from zero on the first report's first day.
  const points = [[day(own[0].coverage_start_date) - 1, 0]];
  let sum = 0;
  for (const r of own) {
    sum += net(r);
    points.push([day(r.coverage_end_date), sum]);
  }
  const fec = summary.find((s) => s.committee_id === c.id);
  if (!fec) throw new Error(`${c.name}: not in the FEC summary`);
  const gap = sum - fec.net_receipts;
  if (Math.abs(gap) > TOLERANCE) throw new Error(`${c.name}: reports sum to ${sum.toFixed(0)}, the FEC summary says ${fec.net_receipts}`);
  console.log(`${c.name.padEnd(10)} ${(sum / 1e6).toFixed(2).padStart(8)}M, FEC summary ${(fec.net_receipts / 1e6).toFixed(2).padStart(8)}M, gap $${gap.toFixed(0)}`);
  // Between two filings the total moves in a straight line; after the last one it holds.
  const at = (d) => {
    if (d <= points[0][0]) return 0;
    for (let i = 1; i < points.length; i += 1) {
      const [d1, v1] = points[i];
      if (d <= d1) {
        const [d0, v0] = points[i - 1];
        return v0 + ((v1 - v0) * (d - d0)) / (d1 - d0);
      }
    }
    return points[points.length - 1][1];
  };
  return { ...c, thousands: monthEnds.map((d) => Math.max(0, Math.round(at(d) / 1000))) };
});

const all = summary.find((s) => s.candidate_id === "P00000001").net_receipts;
const tracked = series.reduce((s, c) => s + c.thousands[MONTHS], 0) * 1000;
const coverage = Math.floor((tracked / all) * 1000) / 10;
console.log(`These campaigns hold ${coverage}% of the $${(all / 1e6).toFixed(0)}M all 2024 presidential campaigns took in.`);

const row = (c) => {
  const before = c.before ? `, before: { name: "${c.before.name}", until: ${(day(c.before.until) - monthEnds[0]) / 1} }` : "";
  return `  { id: "${c.id}", name: "${c.name}", party: "${c.party}"${before}, thousands: [${c.thousands.join(", ")}] },`;
};

writeFileSync(
  OUT,
  `/**
 * Generated by scripts/rank-race-data.mjs, do not edit. Net receipts of the 2024 US presidential campaigns, in
 * thousands of dollars, at the end of each month from December 2022 to December 2024.
 *
 * Source: the reports each principal campaign committee filed with the FEC, through the OpenFEC API
 * (https://api.open.fec.gov/developers/). Public domain, as a work of the US federal government.
 * Check: each campaign's reports add up, within $${TOLERANCE.toLocaleString("en-US")}, to the FEC's presidential summary.
 * Four period totals were also checked against news coverage of the filings.
 * OpenSecrets, which compiles the same filings on its own, agrees for the two largest campaigns, read 2026-12-24:
 * Harris $1,151M raised against $1,139M net and Trump $463.7M against $463.3M. Its "raised" is a wider measure,
 * so smaller campaigns differ more. https://www.opensecrets.org/2024-presidential-race
 * Net receipts are receipts less refunds, loan repayments and offsets, as the FEC counts them. Between two filings
 * a total moves in a straight line, so month ends inside a quarter are estimates.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "FEC filings", url: "https://www.fec.gov/data/" },
  { name: "OpenSecrets", url: "https://www.opensecrets.org/2024-presidential-race" },
] as const;

/** Days from 31 December 2022 for each month end. */
export const MONTH_DAYS = [${monthEnds.map((d) => d - monthEnds[0]).join(", ")}];

/** These campaigns took in ${coverage}% of all 2024 presidential campaign net receipts. */
export const COVERAGE = ${coverage};

/** Campaigns in alphabetical order of surname. \`before\` names the candidate until that day, counted from 31 December 2022. */
export const CAMPAIGNS: { id: string; name: string; party: string; before?: { name: string; until: number }; thousands: number[] }[] = [
${series.map(row).join("\n")}
];
`,
);
console.log(`Wrote ${OUT}`);
