// Writes src/lib/comparisons/stats.gen.ts: each compared library's GitHub stars, weekly downloads and releases.
//
// It reads the `packages` field of every file in src/lib/comparisons/libraries/, so a new library is counted once its
// file names its packages. Node strips the files' TypeScript types itself, so it needs Node 24 or later.
//
//   pnpm gen:comparison-stats
//
// GitHub allows 60 requests an hour without a token; set GITHUB_TOKEN to go past that. Counts:
//   stars       stargazers of `packages.github`
//   downloads   last week's downloads of every `packages.npm` package added up, or of `packages.pypi` from pypistats.org
//   releases    stable versions (no pre-release tag) of the first npm package, or the PyPI package, a year on average over
//               the last three years, or since the first release if that is younger
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LIBRARIES = join(ROOT, "src/lib/comparisons/libraries");
const OUT = join(ROOT, "src/lib/comparisons/stats.gen.ts");

const today = new Date().toISOString().slice(0, 10);
const YEAR = 365.25 * 864e5;
const windowStart = Date.now() - 3 * YEAR;

/** Releases a year on average over the last three years, or since the first one, and the years that window spans. */
function releaseRate(dates) {
  const times = dates.map((d) => Date.parse(d)).filter(Number.isFinite);
  const start = Math.max(windowStart, Math.min(...times));
  const count = times.filter((t) => t >= start).length;
  const years = Math.max((Date.now() - start) / YEAR, 1);
  // A window that starts in the last days of a year is named by the next one: "2024 to 2026", not "2023 to 2026".
  const from = new Date(start + 30 * 864e5).getUTCFullYear();
  return { perYear: Math.round((count / years) * 10) / 10, from, to: new Date().getUTCFullYear() };
}

async function json(url, headers = {}) {
  const res = await fetch(url, { headers: { "user-agent": "fusioncharts-gallery-stats", ...headers } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const github = (repo) =>
  json(`https://api.github.com/repos/${repo}`, process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}).then(
    (r) => r.stargazers_count,
  );

const npmWeek = (name) => json(`https://api.npmjs.org/downloads/point/last-week/${name}`).then((r) => r.downloads);

async function npmReleases(name) {
  const doc = await json(`https://registry.npmjs.org/${name.replace("/", "%2f")}`);
  const stable = Object.entries(doc.time).filter(([v]) => !["created", "modified"].includes(v) && !v.includes("-"));
  return releaseRate(stable.map(([, t]) => t));
}

async function pypi(name) {
  const [recent, doc] = await Promise.all([json(`https://pypistats.org/api/packages/${name}/recent`), json(`https://pypi.org/pypi/${name}/json`)]);
  const stable = Object.entries(doc.releases).filter(([v, files]) => files.length && !/[a-z]/i.test(v.replace(/\.post\d+$/, "")));
  return { week: recent.data.last_week, releases: releaseRate(stable.map(([, files]) => `${files[0].upload_time}Z`)) };
}

/**
 * Stops the run before anything is written when a count is not a number: a source has changed the shape of its answer,
 * or a package or repo has moved. Stars and downloads must be above zero. A release rate of zero is real: it means no
 * stable release in the window.
 */
function check(slug, entry) {
  const bad = [];
  const positive = (n) => Number.isFinite(n) && n > 0;
  if ("stars" in entry && !positive(entry.stars)) bad.push(`stars: ${entry.stars}`);
  if (entry.downloads && !positive(entry.downloads.count)) bad.push(`downloads of ${entry.downloads.packages.join(" + ")}: ${entry.downloads.count}`);
  if (entry.releases) {
    const { perYear, from, to } = entry.releases;
    if (!Number.isFinite(perYear) || perYear < 0) bad.push(`releases a year of ${entry.releases.package}: ${perYear}`);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from > to) bad.push(`release years of ${entry.releases.package}: ${from} to ${to}`);
  }
  if (bad.length) throw new Error(`${slug} has a count that is not a usable number (${bad.join("; ")}). Nothing was written.`);
}

const stats = {};
for (const file of readdirSync(LIBRARIES).filter((f) => f.endsWith(".ts")).sort()) {
  const { library } = await import(pathToFileURL(join(LIBRARIES, file)).href);
  const { npm = [], pypi: py, github: repo } = library.packages ?? {};
  const entry = {};
  if (repo) entry.stars = await github(repo);
  if (py) {
    const p = await pypi(py);
    entry.downloads = { count: p.week, registry: "pypi", packages: [py] };
    entry.releases = { ...p.releases, registry: "pypi", package: py };
  } else if (npm.length) {
    const weeks = await Promise.all(npm.map(npmWeek));
    entry.downloads = { count: weeks.reduce((a, b) => a + b, 0), registry: "npm", packages: npm };
    entry.releases = { ...(await npmReleases(npm[0])), registry: "npm", package: npm[0] };
  }
  check(library.slug, entry);
  stats[library.slug] = entry;
  console.log(library.slug.padEnd(16), JSON.stringify(entry));
}

writeFileSync(
  OUT,
  `// Generated by scripts/comparison-stats.mjs on ${today}. Don't edit by hand: run \`pnpm gen:comparison-stats\` to refresh.
import type { LibraryStats } from "@/lib/comparisons/stats";

export const STATS: Record<string, LibraryStats> = ${JSON.stringify(stats, null, 2)};
`,
);
console.log(`Wrote ${OUT}`);
