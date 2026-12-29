import { RIVALS } from "@/lib/comparisons";
import { fitDescription, numberWord } from "@/components/site/seo";
import type { Library } from "@/lib/comparisons/types";
import type { Source } from "@/lib/real-data/types";

/** Titles, descriptions and sources of the Comparisons section, shared by its pages and its Markdown twins. */

/** A comparison's name, its page's heading and its link text: "FusionCharts vs Chart.js". */
export const comparisonTitle = (library: Pick<Library, "name">): string => `FusionCharts vs ${library.name}`;

export const COMPARISONS_TITLE = "Comparisons";
/** The overview's tagline, under its heading. */
export const COMPARISONS_TAGLINE = "Check how FusionCharts compares to other libraries";

/** The overview's description for search results and link previews: 120 to 160 characters. */
export function comparisonsDescription(): string {
  return fitDescription(`FusionCharts compared with ${numberWord(RIVALS.length)} popular chart libraries, commercial and open source, side by side`, [
    "Every fact is checked against a published source.",
    "Each library has a page of its own.",
  ]);
}

/** A comparison page's description: the last sentence of its intro, which says what each library is best known for. */
export function comparisonDescription(library: Library): string {
  const sentences = library.intro.trim().split(/(?<=[.!?])\s+(?=[A-Za-z])/);
  return fitDescription(sentences.at(-1)!, ["Every fact has a source."]);
}

/** Every page a library's facts cite, each once, in the order of the rows. */
export function sourcesOf(library: Library): Source[] {
  const seen = new Map<string, Source>();
  for (const fact of Object.values(library.facts)) for (const source of fact.sources) if (!seen.has(source.url)) seen.set(source.url, source);
  return [...seen.values()];
}
