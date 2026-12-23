/**
 * Writes the Container Terminal dashboard's real data: containers handled by the port of Rotterdam each quarter,
 * 2024 Q1 to 2026 Q3, in two independent counts.
 *
 * Usage: `node scripts/container-terminal-data.mjs [work folder]`.
 *
 * - Eurostat's count comes live from its API (MAR_QG_QM_PVH, thousand TEU). It is collected by Statistics
 *   Netherlands from ship declarations, so it does not depend on the port's own count.
 * - The Port of Rotterdam Authority publishes year-to-date totals (Q1, H1, nine months, full year) in PDF tables.
 *   They are typed below with the PDF each one comes from. When `pdftotext` is on the path, the script downloads the
 *   PDFs into the work folder and checks every typed figure against them.
 *
 * The two counts use different definitions: Eurostat's is 2% to 4% lower every quarter. The script stops when a
 * quarter falls outside that band, or when the two counts disagree on the busiest quarter of 2025 or on 2025's growth.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/ContainerTerminal.data.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "container-terminal-"));
mkdirSync(WORK, { recursive: true });
const READ_ON = "23 December 2026";

const PDF = "https://www.portofrotterdam.com/sites/default/files/";
/** Year-to-date container throughput in thousand TEU, as the Port of Rotterdam Authority prints it ("Number TEU (x1000)"). */
const PORT_YTD = [
  { year: 2024, upTo: 1, teu: 3291, pdf: `${PDF}2025-04/Throughput_Q1_Port%20of%20Rotterdam.pdf`, column: 1 },
  { year: 2024, upTo: 2, teu: 6839, pdf: `${PDF}2025-07/Throughput-H12025-port-of-Rotterdam.pdf`, column: 1 },
  { year: 2024, upTo: 3, teu: 10432, pdf: `${PDF}2025-10/throughput-figures-port-of-rotterdam-third-quarter-2025.pdf`, column: 1 },
  { year: 2024, upTo: 4, teu: 13820, pdf: `${PDF}2026-02/throughput-port-of-rotterdam-2025.pdf`, column: 1 },
  // 2025 takes the revised figures printed a year later, as the comparison column of the 2026 tables.
  { year: 2025, upTo: 1, teu: 3365, pdf: `${PDF}2026-04/throughput-q1-2026-port-of-rotterdam.pdf`, column: 1 },
  { year: 2025, upTo: 2, teu: 7025, pdf: `${PDF}2026-07/throughput-figures-H12026-port-of-rotterdam.pdf`, column: 1 },
  { year: 2025, upTo: 3, teu: 10741, pdf: `${PDF}2026-10/throughput-q3-2026-port-of-rotterdam.pdf`, column: 1 },
  { year: 2025, upTo: 4, teu: 14245, pdf: `${PDF}2026-02/throughput-port-of-rotterdam-2025.pdf`, column: 0 },
  { year: 2026, upTo: 1, teu: 3374, pdf: `${PDF}2026-04/throughput-q1-2026-port-of-rotterdam.pdf`, column: 0 },
  { year: 2026, upTo: 2, teu: 7021, pdf: `${PDF}2026-07/throughput-figures-H12026-port-of-rotterdam.pdf`, column: 0 },
  { year: 2026, upTo: 3, teu: 10751, pdf: `${PDF}2026-10/throughput-q3-2026-port-of-rotterdam.pdf`, column: 0 },
];

const EUROSTAT_API =
  "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/MAR_QG_QM_PVH?format=JSON&lang=en&unit=THS_TEU&rep_mar=NL_0NLRTM&sinceTimePeriod=2024-Q1";

const SOURCES = {
  port: { name: "Port of Rotterdam: throughput figures", url: "https://www.portofrotterdam.com/en/experience-online/facts-and-figures" },
  eurostat: { name: "Eurostat: containers in the top ports", url: "https://ec.europa.eu/eurostat/databrowser/view/mar_qg_qm_pvh/default/table?lang=en" },
};

/** The quarter the terminal replays: the busiest quarter of 2025 in both counts. */
const REPLAY = "2025-Q3";

function fail(message) {
  console.error(`container-terminal-data: ${message}`);
  process.exit(1);
}

async function eurostat() {
  const res = await fetch(EUROSTAT_API, { headers: { "User-Agent": "data-fetch/1.0" } });
  if (!res.ok) fail(`Eurostat answered ${res.status}`);
  const d = await res.json();
  const time = d.dimension.time.category.index;
  // Every other dimension is filtered to one value, so the flat index is the time index.
  const out = {};
  for (const [period, i] of Object.entries(time)) {
    const v = d.value[String(i)];
    if (typeof v === "number") out[period] = v;
  }
  return out;
}

/** Checks the typed Port figures against the PDFs, when pdftotext is available. */
async function checkPdfs() {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
  } catch {
    console.warn("pdftotext not found: the Port figures were not checked against the PDFs");
    return;
  }
  for (const row of PORT_YTD) {
    const file = join(WORK, decodeURIComponent(row.pdf.split("/").pop()));
    if (!existsSync(file)) {
      const res = await fetch(row.pdf, { headers: { "User-Agent": "Mozilla/5.0 data-fetch/1.0" } });
      if (!res.ok) fail(`${res.status} for ${row.pdf}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    const text = execFileSync("pdftotext", ["-layout", file, "-"]).toString("utf8");
    const line = text.split("\n").find((l) => l.includes("Number TEU (x1000)"));
    if (!line) fail(`no TEU row in ${row.pdf}`);
    const cols = line.replace("Number TEU (x1000)", "").trim().split(/\s+/).map((v) => Number(v.replace(/\./g, "").replace(",", ".")));
    if (cols[row.column] !== row.teu) fail(`${row.year} up to Q${row.upTo}: typed ${row.teu}, the PDF says ${cols[row.column]}`);
  }
  console.log(`Port figures match ${PORT_YTD.length} PDF tables`);
}

/** Days in a quarter, and the Thursday nearest its middle, the day the terminal replays. */
function calendar(year, q) {
  const from = Date.UTC(year, (q - 1) * 3, 1);
  const to = Date.UTC(year, q * 3, 1);
  const days = Math.round((to - from) / 86400000);
  const mid = new Date(from + Math.floor(days / 2) * 86400000);
  const shift = ((4 - mid.getUTCDay() + 7) % 7 + 3) % 7 - 3;
  const thu = new Date(mid.getTime() + shift * 86400000);
  return { days, day: [thu.getUTCFullYear(), thu.getUTCMonth() + 1, thu.getUTCDate()] };
}

const euro = await eurostat();
await checkPdfs();

const quarters = [];
for (const year of [2024, 2025, 2026]) {
  const ytd = PORT_YTD.filter((r) => r.year === year).sort((a, b) => a.upTo - b.upTo);
  ytd.forEach((r, k) => {
    const q = r.upTo;
    const id = `${year}-Q${q}`;
    const port = r.teu - (k ? ytd[k - 1].teu : 0);
    quarters.push({ id, label: `Q${q} ${year}`, port, eurostat: euro[id] ?? null, ...calendar(year, q) });
  });
}

// Cross-checks.
for (const q of quarters) {
  if (q.eurostat === null) continue;
  const ratio = q.eurostat / q.port;
  if (ratio < 0.95 || ratio > 1) fail(`${q.id}: Eurostat ${q.eurostat} against the port's ${q.port}, a ratio of ${ratio.toFixed(3)}`);
}
const y2025 = quarters.filter((q) => q.id.startsWith("2025"));
const busiest = (key) => y2025.reduce((a, b) => (b[key] > a[key] ? b : a)).id;
if (busiest("port") !== REPLAY || busiest("eurostat") !== REPLAY) fail(`busiest 2025 quarter: port ${busiest("port")}, Eurostat ${busiest("eurostat")}`);
const sum = (year, key) => quarters.filter((q) => q.id.startsWith(year)).reduce((a, q) => a + q[key], 0);
const growth = (key) => (sum("2025", key) / sum("2024", key) - 1) * 100;
if (Math.abs(growth("port") - growth("eurostat")) > 1) fail(`2025 growth: port ${growth("port").toFixed(1)}%, Eurostat ${growth("eurostat").toFixed(1)}%`);
const ratios = quarters.filter((q) => q.eurostat !== null).map((q) => q.eurostat / q.port);
console.log(
  `${quarters.length} quarters. Eurostat runs ${((1 - Math.max(...ratios)) * 100).toFixed(1)}% to ${((1 - Math.min(...ratios)) * 100).toFixed(1)}% below the port. ` +
    `2025 growth: port ${growth("port").toFixed(1)}%, Eurostat ${growth("eurostat").toFixed(1)}%. Busiest 2025 quarter: ${REPLAY} in both.`,
);

const rows = quarters
  .map((q) => `  { id: "${q.id}", label: "${q.label}", port: ${q.port}, eurostat: ${q.eurostat}, days: ${q.days}, day: [${q.day.join(", ")}] },`)
  .join("\n");

writeFileSync(
  OUT,
  `/**
 * Real container volumes for the Container Terminal dashboard: thousand TEU handled by the port of Rotterdam in each
 * quarter from 2024 Q1 to 2026 Q3, in two independent counts. The terminal itself is fictional and simulated; this is
 * the real port around it.
 *
 * Sources, read on ${READ_ON}:
 * - Port of Rotterdam Authority, throughput figures (year-to-date PDF tables, "Number TEU (x1000)"), for example
 *   ${PORT_YTD[PORT_YTD.length - 1].pdf}
 *   Terms: plain facts, cited with attribution. The site's copyright notice bars reproducing its content, so only the
 *   figures are used. 2025 takes the revised figures printed a year later.
 * - Eurostat, MAR_QG_QM_PVH, "Top 5 ports for volume of containers", Rotterdam (NL_0NLRTM), thousand TEU.
 *   ${SOURCES.eurostat.url}
 *   Terms: reuse authorised with the source acknowledged (Commission Decision 2011/833/EU, CC BY 4.0). The figures are
 *   selected, not changed. Eurostat bears no responsibility for this use. Null where Eurostat has not yet published.
 *
 * Eurostat counts 2% to 4% fewer TEU than the port in every quarter, on its own definition. Both agree on the shape:
 * Q3 2025 was the busiest quarter of 2025, and 2025 grew about 3% on 2024.
 *
 * Generated by scripts/container-terminal-data.mjs, do not edit by hand.
 */

export interface PortQuarter {
  /** Such as "2025-Q3". */
  id: string;
  /** Such as "Q3 2025". */
  label: string;
  /** Thousand TEU, the Port of Rotterdam Authority's count. */
  port: number;
  /** Thousand TEU, Eurostat's count, or null where not yet published. */
  eurostat: number | null;
  /** Days in the quarter. */
  days: number;
  /** The Thursday nearest the middle of the quarter, the day the terminal replays: year, month (1 to 12), day. */
  day: [number, number, number];
}

export const PORT_QUARTERS: PortQuarter[] = [
${rows}
];

/** The quarter the dashboard opens on: the busiest of 2025 in both counts. */
export const REPLAY_QUARTER = "${REPLAY}";

export const PORT_SOURCES = {
  port: { name: "Port of Rotterdam", url: "${SOURCES.port.url}" },
  eurostat: { name: "Eurostat", url: "${SOURCES.eurostat.url}" },
};
`,
);
console.log(`Wrote ${OUT}`);
