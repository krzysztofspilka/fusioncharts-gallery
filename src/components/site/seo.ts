/**
 * The words a page shows in search results and link previews: its title and its description, each sized to what
 * search engines display. A title of 50 to 60 characters shows whole; a description of 120 to 160 characters fills
 * the snippet without being cut. Pure functions, so tests/seo.spec.ts and unit tests can check them without a page.
 */

/** The brand every title begins with. */
const TITLE_BRAND = "FusionCharts | ";
const TITLE_MAX = 60;
const DESCRIPTION_MIN = 120;
const DESCRIPTION_MAX = 160;

/**
 * The longest title that fits: the brand, the base, then the first of `qualifiers` that keeps the whole within 60
 * characters. A base already too long for any qualifier goes without.
 */
export function fitTitle(base: string, qualifiers: readonly string[]): string {
  for (const qualifier of qualifiers) {
    const title = `${TITLE_BRAND}${base}${qualifier}`;
    if (title.length <= TITLE_MAX) return title;
  }
  return `${TITLE_BRAND}${base}`;
}

/** A sentence that ends with a full stop, as a description needs between its parts. */
const sentence = (text: string): string => {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

/** Cuts text to at most `max` characters at its last full sentence, or else its last word, with an ellipsis. */
function cut(text: string, max: number): string {
  if (text.length <= max) return text;
  // A sentence ends at a stop followed by a space and a capital or a digit, so names such as "Chart.js" stay whole.
  const sentences = text.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/);
  let kept = "";
  for (const s of sentences) {
    const next = kept ? `${kept} ${s}` : s;
    if (next.length > max) break;
    kept = next;
  }
  if (kept.length >= DESCRIPTION_MIN / 2) return kept;
  const words = text.slice(0, max - 1).replace(/\s+\S*$/, "");
  return `${words.replace(/[,;:]$/, "")}…`;
}

/**
 * A description of 120 to 160 characters where the parts allow it: the page's own line first, then the extra
 * sentences, in order, that fill the space best without passing 160. A lead longer than 160 is cut at a sentence.
 */
export function fitDescription(lead: string, extras: readonly string[]): string {
  const first = cut(sentence(lead), DESCRIPTION_MAX);
  const parts = extras.map(sentence);
  let best = first;
  // At most a handful of extras, so every ordered subset can be tried.
  for (let mask = 1; mask < 1 << parts.length; mask++) {
    const text = [first, ...parts.filter((_, i) => mask & (1 << i))].join(" ");
    if (text.length > DESCRIPTION_MAX) continue;
    const fits = (t: string) => t.length >= DESCRIPTION_MIN;
    // Prefer a description in range; between two in range, or two short ones, prefer the longer.
    if ((fits(text) && !fits(best)) || (fits(text) === fits(best) && text.length > best.length)) best = text;
  }
  return best;
}

/** The opening of a text: as many of its first sentences as a description has room for. */
export const opening = (text: string): string => cut(text.replace(/\s+/g, " "), DESCRIPTION_MAX);

/** A number as a word, for counts in copy such as "six frameworks". */
export function numberWord(n: number): string {
  const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  return words[n] ?? String(n);
}

/** A title ending in the word "chart" takes qualifiers without it, so it never says "Pie Chart: chart demo". */
export const endsWithChart = (title: string): boolean => /\bchart\)?$/i.test(title.replace(/\s*\(custom example\)$/i, ""));
