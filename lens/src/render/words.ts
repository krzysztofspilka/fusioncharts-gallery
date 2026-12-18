/**
 * Small English helpers for the answer copy. UI copy is English whatever the display
 * locale is, so nothing here depends on a locale.
 */

const CARDINALS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/** "two" to "ten" as words; every other count through `digits`. */
export function countWord(count: number, digits: (count: number) => string): string {
  const word = Number.isInteger(count) && count >= 2 && count <= 10 ? CARDINALS[count] : undefined;
  return word ?? digits(count);
}

/** "first" to "tenth" as words, then "11th", "22nd", "103rd". */
export function ordinal(position: number): string {
  const word = Number.isInteger(position) && position >= 1 && position <= 10 ? ORDINALS[position] : undefined;
  if (word) return word;
  const lastTwo = Math.abs(position) % 100;
  const last = lastTwo % 10;
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? 'th' : last === 1 ? 'st' : last === 2 ? 'nd' : last === 3 ? 'rd' : 'th';
  return `${position}${suffix}`;
}

/** "a", "a and b", "a, b and c". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function capitalize(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/** A label inside a sentence: "Open tickets" → "open tickets". Acronyms keep their case. */
export function lowerPhrase(label: string): string {
  return label
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word) ? word : word.toLowerCase()))
    .join(' ');
}

/** Plural of the last word of a noun phrase. A word that already reads as plural is kept. */
export function pluralize(noun: string): string {
  if (noun.length === 0) return noun;
  if (/[^s]s$/i.test(noun) && !/(?:us|is)$/i.test(noun)) return noun; // "regions", "series", "sales"
  if (/(?:s|x|z|ch|sh)$/i.test(noun)) return `${noun}es`;
  if (/[^aeiou]y$/i.test(noun)) return `${noun.slice(0, -1)}ies`;
  return `${noun}s`;
}

/** A readable name for a raw field id: "net_revenue" → "Net revenue", "orderDate" → "Order date". */
export function sentenceCase(field: string): string {
  const words = field
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .toLowerCase();
  return capitalize(words.length > 0 ? words : field);
}
