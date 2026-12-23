/**
 * Builds the Election Night dashboard's data: the certified result of the 5 November 2024 US presidential election,
 * state by state, with each state's poll closing time. It writes src/components/dashboards/ElectionNight.data.ts.
 *
 * Usage: `node scripts/election-night-data.mjs [work folder]`. It downloads about 20 MB into the work folder (default: a
 * temporary folder) and needs `unzip` and `pdftotext` (poppler) on the path. Nothing is fetched at runtime.
 *
 * Two independent official sources confirm every vote count:
 * - the FEC's "2024 Presidential General Election Results" (public domain, US federal government);
 * - the Clerk of the House's "Statistics of the Presidential and Congressional Election of November 5, 2024"
 *   (public domain, US federal government).
 * Where the two differ, the state's certificate of ascertainment at the National Archives (public domain) settles it,
 * and its figure must match one of the two. The script stops when a state can't be confirmed this way.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/ElectionNight.data.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "election-night-"));
mkdirSync(WORK, { recursive: true });

const FEC_XLSX = "https://www.fec.gov/documents/5645/2024presgeresults.xlsx";
const CLERK_PDF = "https://clerk.house.gov/member_info/electionInfo/2024/statistics2024.pdf";
const certificate = (slug) => `https://www.archives.gov/files/electoral-college/2024/ascertainment-${slug}.pdf`;
/** The American Presidency Project's sheet of Nebraska's district results, an independent academic compilation. */
const UCSB_NE_CD = "https://www.presidency.ucsb.edu/sites/default/files/election-maps/2024/2024_ne_cd.pdf";

async function get(url, name) {
  const file = join(WORK, name);
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "data-fetch/1.0" } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}
const pdfText = (file) => execFileSync("pdftotext", ["-layout", file, "-"], { maxBuffer: 64 * 1024 * 1024 }).toString("utf8");
const num = (s) => (s === undefined || s === "-" ? 0 : Number(String(s).replace(/,/g, "")));
const commas = (n) => n.toLocaleString("en-US");

const NAMES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/*
 * When all polls close in each state, in minutes after 7:00 PM Eastern on 5 November 2024. Closing hours are set by
 * state law. Two newsroom guides published that day, read on 23 December 2026, list the same times: PBS NewsHour's
 * "Here's when polls are closing in your state" and CBS News's "When do polls close on Election Day 2024?".
 */
const PBS = {
  0: "GA IN KY SC VA VT",
  30: "NC OH WV",
  60: "AL CT DE FL IL ME MD MA MS MO NH NJ OK PA RI TN DC",
  90: "AR",
  120: "AZ CO IA KS LA MI MN NE NM NY ND SD TX WI WY",
  180: "MT NV UT",
  240: "CA ID WA OR",
  300: "HI",
  360: "AK",
};
const CBS = {
  AL: 60, AK: 360, AZ: 120, AR: 90, CA: 240, CO: 120, CT: 60, DE: 60, DC: 60, FL: 60, GA: 0, HI: 300, ID: 240, IL: 60,
  IN: 0, IA: 120, KS: 120, KY: 0, LA: 120, ME: 60, MD: 60, MA: 60, MI: 120, MN: 120, MS: 60, MO: 60, MT: 180, NE: 120,
  NV: 180, NH: 60, NJ: 60, NM: 120, NY: 120, NC: 30, ND: 120, OH: 30, OK: 60, OR: 240, PA: 60, RI: 60, SC: 0, SD: 120,
  TN: 60, TX: 120, UT: 180, VT: 0, VA: 0, WA: 240, WV: 30, WI: 120, WY: 120,
};

/*
 * Maine and Nebraska give one electoral vote to the winner of each congressional district. In 2024 one district in
 * each went the other way from the state. The votes come from each state's certificate of ascertainment. The Nebraska
 * figures are checked against the American Presidency Project below. The Maine figures match Inside Elections' ME-02
 * page, read on 23 December 2026. Both districts must also add up with the other districts to the confirmed state total.
 */
const DISTRICTS = [
  { id: "ME2", state: "ME", slug: "maine", name: "Maine 2nd district", harris: 176789, trump: 212763, others: { harris: [258863], trump: [165214] } },
  { id: "NE2", state: "NE", slug: "nebraska", name: "Nebraska 2nd district", harris: 163541, trump: 148905, others: { harris: [136153, 70301], trump: [177666, 238245] } },
];

/* ---------- FEC ---------- */

function readXlsx(file) {
  const part = (m) => execFileSync("unzip", ["-p", file, m], { maxBuffer: 64 * 1024 * 1024 }).toString("utf8");
  const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  const shared = [...part("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => decode([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")));
  return [...part("xl/worksheets/sheet1.xml").matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
    const row = {};
    for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      row[c[1]] = /t="s"/.test(c[2]) ? shared[Number(v)] : v;
    }
    return row;
  });
}

function fecResults(rows) {
  const head = rows[0];
  const col = (name) => Object.keys(head).find((k) => head[k] === name);
  const [harris, trump, evT, evH] = [col("HARRIS"), col("TRUMP"), col("ELECTORAL VOTE: TRUMP (R)"), col("ELECTORAL VOTE: HARRIS (D)")];
  const out = {};
  for (const row of rows.slice(1)) {
    if (!(row.A in NAMES)) continue;
    out[row.A] = { ev: num(row.B), ev0: num(row[evH]), ev1: num(row[evT]), harris: num(row[harris]), trump: num(row[trump]) };
  }
  if (Object.keys(out).length !== 51) throw new Error(`FEC sheet has ${Object.keys(out).length} states, expected 51`);
  return out;
}

/* ---------- Clerk of the House ---------- */

function clerkResults(text) {
  const start = text.indexOf("Electoral Votes for President and Vice President, Popular Votes");
  const end = text.indexOf("Recapitulation of Votes Cast for United States Senators");
  const byName = {};
  for (const line of text.slice(start, end).split("\n")) {
    const m = line.match(/^\s*([A-Z][A-Za-z .]+?)\s*\.{3,}(.*)$/);
    if (!m) continue;
    // Columns: Trump EV, Harris EV, Republican, Democratic, then the other parties. Dotted runs are empty cells.
    const cells = m[2].replace(/\.{3,}/g, " - ").trim().split(/\s+/);
    byName[m[1].trim()] = { ev1: num(cells[0]), ev0: num(cells[1]), trump: num(cells[2]), harris: num(cells[3]) };
  }
  const out = {};
  for (const [id, name] of Object.entries(NAMES)) {
    if (!byName[name]) throw new Error(`Clerk table has no row for ${name}`);
    out[id] = byName[name];
  }
  return out;
}

/* ---------- Confirm ---------- */

async function confirm(fec, clerk) {
  const result = {};
  for (const id of Object.keys(NAMES)) {
    const a = fec[id];
    const b = clerk[id];
    if (a.ev0 !== b.ev0 || a.ev1 !== b.ev1 || a.ev0 + a.ev1 !== a.ev) throw new Error(`${id}: electoral votes differ between the FEC and the Clerk`);
    if (a.harris === b.harris && a.trump === b.trump) {
      result[id] = { ...a, check: "FEC and Clerk" };
      continue;
    }
    // The two differ: the state's certificate decides, and must match one of them.
    const slug = NAMES[id].toLowerCase().replace(/ /g, "-");
    const text = pdfText(await get(certificate(slug), `ascertainment-${slug}.pdf`));
    const pick = [a, b].find((s) => text.includes(commas(s.harris)) && text.includes(commas(s.trump)));
    if (!pick) throw new Error(`${id}: the certificate matches neither the FEC nor the Clerk`);
    const which = pick === a ? "FEC" : "Clerk";
    console.log(`${id}: FEC and Clerk differ, the certificate matches the ${which} (Harris ${commas(pick.harris)}, Trump ${commas(pick.trump)})`);
    result[id] = { ...a, harris: pick.harris, trump: pick.trump, check: `${which} and certificate` };
  }
  return result;
}

async function confirmDistricts(states) {
  const ucsb = pdfText(await get(UCSB_NE_CD, "ucsb-2024-ne-cd.pdf"));
  for (const d of DISTRICTS) {
    const text = pdfText(await get(certificate(d.slug), `ascertainment-${d.slug}.pdf`));
    for (const n of [d.harris, d.trump, ...d.others.harris, ...d.others.trump]) {
      if (!text.includes(commas(n))) throw new Error(`${d.id}: ${commas(n)} is not on the certificate`);
    }
    const state = states[d.state];
    const sum = (k) => d[k] + d.others[k].reduce((s, v) => s + v, 0);
    if (sum("harris") !== state.harris || sum("trump") !== state.trump) throw new Error(`${d.id}: districts do not add up to the state total`);
    if (d.state === "NE" && !(ucsb.includes(commas(d.harris)) && ucsb.includes(commas(d.trump)))) throw new Error(`${d.id}: not in the American Presidency Project sheet`);
  }
}

/* ---------- Build ---------- */

function closeTimes() {
  const pbs = {};
  for (const [minute, ids] of Object.entries(PBS)) for (const id of ids.split(" ")) pbs[id] = Number(minute);
  for (const id of Object.keys(NAMES)) {
    if (pbs[id] === undefined || pbs[id] !== CBS[id]) throw new Error(`${id}: poll closing times differ (PBS ${pbs[id]}, CBS ${CBS[id]})`);
  }
  return pbs;
}

const fec = fecResults(readXlsx(await get(FEC_XLSX, "2024presgeresults.xlsx")));
const clerk = clerkResults(pdfText(await get(CLERK_PDF, "statistics2024.pdf")));
const states = await confirm(fec, clerk);
await confirmDistricts(states);
const close = closeTimes();

const rows = [];
for (const id of Object.keys(NAMES)) {
  const s = states[id];
  const district = DISTRICTS.find((d) => d.state === id);
  const winner = s.harris > s.trump ? 0 : 1;
  // A split state keeps the electoral votes its statewide winner took; the district that went the other way is its own row.
  const ev = district ? (winner === 0 ? s.ev0 : s.ev1) : s.ev;
  if (!district && (winner === 0 ? s.ev0 : s.ev1) !== s.ev) throw new Error(`${id}: the vote winner did not take every electoral vote`);
  rows.push([id, ev, close[id], s.harris, s.trump]);
  if (district) {
    const dWinner = district.harris > district.trump ? 0 : 1;
    if (dWinner === winner || (dWinner === 0 ? s.ev0 : s.ev1) !== 1) throw new Error(`${district.id}: the district split does not match the certified electoral votes`);
    rows.push([district.id, 1, close[id], district.harris, district.trump]);
  }
}

const total = (k) => Object.values(states).reduce((sum, s) => sum + s[k], 0);
const ev = [0, 1].map((p) => rows.reduce((sum, r) => sum + ((r[3] > r[4] ? 0 : 1) === p ? r[1] : 0), 0));
if (ev[0] + ev[1] !== 538 || ev[0] !== total("ev0") || ev[1] !== total("ev1")) throw new Error(`Electoral votes ${ev.join(" to ")} do not match the certified count`);
console.log(`Electoral votes: Harris ${ev[0]}, Trump ${ev[1]}. Popular vote: Harris ${commas(total("harris"))}, Trump ${commas(total("trump"))}.`);
const checks = Object.entries(states).filter(([, s]) => s.check !== "FEC and Clerk").map(([id, s]) => `${id}: ${s.check}`);

const body = rows.map((r) => `  [${r.map((v) => (typeof v === "string" ? `"${v}"` : v)).join(", ")}],`).join("\n");
const file = `/**
 * Generated by scripts/election-night-data.mjs, do not edit. The certified result of the 5 November 2024 US
 * presidential election, with each state's poll closing time.
 *
 * Sources, all public domain as works of the US federal government:
 * - FEC, "2024 Presidential General Election Results": https://www.fec.gov/documents/5645/2024presgeresults.xlsx
 * - Clerk of the House, "Statistics of the Presidential and Congressional Election of November 5, 2024":
 *   https://clerk.house.gov/member_info/electionInfo/2024/statistics2024.pdf
 * - National Archives, certificates of ascertainment: https://www.archives.gov/electoral-college/2024
 * The FEC and the Clerk agree on 48 states and DC. The certificates settle the other three:
${checks.map((c) => ` *   ${c}.`).join("\n")}
 * The Clerk counts New York by party line, so it gives the Republican and Democratic lines only.
 *
 * Poll closing times are set by state law. PBS NewsHour and CBS News list the same times for 5 November 2024.
 * District rows: Maine's and Nebraska's certificates, checked against the American Presidency Project (Nebraska)
 * and Inside Elections (Maine).
 */

/** Harris first, then Trump: candidates in alphabetical order of surname. */
export const CANDIDATES = [
  { name: "Kamala Harris", short: "Harris", party: "Democratic" },
  { name: "Donald Trump", short: "Trump", party: "Republican" },
] as const;

/** The district contests that split from their state: id, the state's map id and a name. */
export const DISTRICTS: Record<string, { state: string; name: string }> = {
${DISTRICTS.map((d) => `  ${d.id}: { state: "${d.state}", name: "${d.name}" },`).join("\n")}
};

/**
 * One row per contest: id, electoral votes, minutes after 7:00 PM Eastern when the last polls closed, then Harris's
 * and Trump's certified votes. A split state's row holds the electoral votes its statewide winner took.
 */
export const RESULTS: [id: string, ev: number, close: number, harris: number, trump: number][] = [
${body}
];
`;
writeFileSync(OUT, file);
console.log(`Wrote ${OUT}, ${rows.length} contests`);
