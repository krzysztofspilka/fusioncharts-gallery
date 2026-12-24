import { RIVALS } from "@/lib/comparisons";
import { fitDescription, numberWord } from "@/components/site/seo";
import type { Fact, Library } from "@/lib/comparisons/types";
import type { Source } from "@/lib/real-data/types";

/** Titles, descriptions, dates and sources of the Comparisons section, shared by its pages and its Markdown twins. */

/** A comparison's name, its page's heading and its link text: "FusionCharts vs Chart.js". */
export const comparisonTitle = (library: Pick<Library, "name">): string => `FusionCharts vs ${library.name}`;

export const COMPARISONS_TITLE = "Comparisons";
/** The overview's tagline, under its heading. */
export const COMPARISONS_TAGLINE = "Check how FusionCharts compares to other libraries";

/** The overview's description for search results and link previews: 120 to 160 characters. */
export function comparisonsDescription(): string {
  return fitDescription(`FusionCharts compared with ${numberWord(RIVALS.length)} popular chart libraries, commercial and open source, side by side`, [
    "Every fact links to the page that confirms it.",
    "Each library has a page of its own.",
  ]);
}

/** A comparison page's description, 120 to 160 characters where it fits: the page's intro, then what the page holds. */
export function comparisonDescription(library: Library): string {
  return fitDescription(leadSentences(library.intro, 160), ["Every fact links to the page that confirms it.", "See the two side by side, with a source for every fact."]);
}

/**
 * The opening sentences of a text, as many as fit in `max` characters, and at least the first. A sentence ends at a
 * full stop followed by a space and a capital, so a name such as "Chart.js" stays whole.
 */
function leadSentences(text: string, max: number): string {
  const [first, ...rest] = text.trim().split(/(?<=[.!?])\s+(?=[A-Z])/);
  let kept = first;
  for (const s of rest) {
    if (`${kept} ${s}`.length > max) break;
    kept = `${kept} ${s}`;
  }
  return kept;
}

/** The site a source sits on, as a short label for a link: "chartjs.org". */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The first page that confirms a fact, which the tables link to. */
export const firstSource = (fact: Fact): Source | undefined => fact.sources[0];

/** Every page a library's facts cite, each once, in the order of the rows. */
export function sourcesOf(library: Library): Source[] {
  const seen = new Map<string, Source>();
  for (const fact of Object.values(library.facts)) for (const source of fact.sources) if (!seen.has(source.url)) seen.set(source.url, source);
  return [...seen.values()];
}

/** The libraries before and after one in the section's order, for the Prev and Next links. */
export function rivalNeighbours(slug: string): { prev?: Library; next?: Library } {
  const at = RIVALS.findIndex((l) => l.slug === slug);
  return { prev: at > 0 ? RIVALS[at - 1] : undefined, next: at >= 0 && at < RIVALS.length - 1 ? RIVALS[at + 1] : undefined };
}
