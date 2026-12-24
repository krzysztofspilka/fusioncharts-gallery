import { STATS } from "@/lib/comparisons/stats.gen";
import type { Fact, Library, LibraryEntry, StatKey } from "@/lib/comparisons/types";
import type { Source } from "@/lib/real-data/types";

/**
 * The counted rows of a comparison: GitHub stars, weekly downloads and releases, from `stats.gen.ts`, which
 * `scripts/comparison-stats.mjs` writes. A library's file can add a sentence under a count (`statNotes`), or answer
 * the row by hand where the count would mislead (`statFacts`).
 */

/** One library's counts, as the script writes them. */
export interface LibraryStats {
  stars?: number;
  downloads?: { count: number; registry: "npm" | "pypi"; packages: readonly string[] };
  /** Stable releases a year on average, over the years `from` to `to`. */
  releases?: { perYear: number; from: number; to: number; registry: "npm" | "pypi"; package: string };
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const packagePage = (registry: "npm" | "pypi", name: string): Source =>
  registry === "npm" ? { name: `npm: ${name}`, url: `https://www.npmjs.com/package/${name}` } : { name: `PyPI: ${name}`, url: `https://pypi.org/project/${name}/` };

const joinNotes = (...notes: (string | undefined)[]) => notes.filter(Boolean).join(" ") || undefined;

function starsFact(entry: LibraryEntry, stats: LibraryStats): Fact {
  const repo = entry.packages?.github;
  if (!repo || stats.stars === undefined) return { value: "No public source repo", sources: [{ name: entry.name, url: entry.website }] };
  return { value: `${compact.format(stats.stars)} stars`, sources: [{ name: `GitHub: ${repo}`, url: `https://github.com/${repo}` }] };
}

function downloadsFact(entry: LibraryEntry, stats: LibraryStats): Fact {
  const d = stats.downloads;
  if (!d) return { value: "Not on npm or PyPI", sources: [{ name: entry.name, url: entry.website }] };
  const [main] = d.packages;
  const trend: Source =
    d.registry === "npm"
      ? { name: "npm trends", url: `https://npmtrends.com/${d.packages.join("-vs-")}` }
      : { name: `pypistats: ${main}`, url: `https://pypistats.org/packages/${main}` };
  return {
    value: `${compact.format(d.count)} a week`,
    note: d.registry === "pypi" ? "Downloads from PyPI, where Python packages are published." : undefined,
    sources: [packagePage(d.registry, main), trend],
  };
}

function releasesFact(entry: LibraryEntry, stats: LibraryStats): Fact {
  const r = stats.releases;
  const notes: Source = { name: `${entry.name}: release notes`, url: entry.changelog };
  if (!r) return { value: "Not on npm or PyPI", sources: [notes] };
  const history: Source =
    r.registry === "npm"
      ? { name: `npm: ${r.package} versions`, url: `https://www.npmjs.com/package/${r.package}?activeTab=versions` }
      : { name: `PyPI: ${r.package} release history`, url: `https://pypi.org/project/${r.package}/#history` };
  const rate = Math.round(r.perYear);
  return {
    value: r.perYear === 0 ? "None in recent years" : rate < 1 ? "Less than one a year" : `About ${rate} a year`,
    note: r.from === r.to ? `Its release history since ${r.from}.` : `On average, from its release history for ${r.from} to ${r.to}.`,
    sources: [notes, history],
  };
}

const COUNTED: Record<StatKey, (entry: LibraryEntry, stats: LibraryStats) => Fact> = {
  stars: starsFact,
  downloads: downloadsFact,
  releases: releasesFact,
};

/** A library's file with its counted rows filled in: a hand-written answer where it has one, else the count and its note. */
export function withStats(entry: LibraryEntry): Library {
  const { facts, statFacts, statNotes, ...rest } = entry;
  const stats = STATS[entry.slug] ?? {};
  const counted = Object.fromEntries(
    (Object.keys(COUNTED) as StatKey[]).map((key) => {
      const own = statFacts?.[key];
      if (own) return [key, own];
      const fact = COUNTED[key](entry, stats);
      return [key, { ...fact, note: joinNotes(fact.note, statNotes?.[key]) }];
    }),
  ) as Record<StatKey, Fact>;
  return { ...rest, facts: { ...facts, ...counted } };
}
