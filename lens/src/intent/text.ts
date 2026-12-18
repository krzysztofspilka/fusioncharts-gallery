/**
 * Text handling shared by the lexicon, the parser and the suggestions.
 *
 * Every expression here is linear in its input: character classes that cannot overlap
 * with their separators, no nested quantifiers. Hostile text cannot make it backtrack.
 */

/** Longest question that is read. The rest is ignored. */
export const MAX_QUESTION_LENGTH = 500;
/** Longest alias (in characters and in words) that can be matched in a question. */
export const MAX_ALIAS_LENGTH = 120;
export const MAX_PHRASE_TOKENS = 8;

export interface Token {
  /** Lower-case form used for matching: apostrophes dropped, "2nd" → "2", "02" → "2". */
  text: string;
  /** `text` reduced so that singular and plural forms compare equal. */
  stem: string;
  /** Offsets of the literal token in the source string. */
  start: number;
  end: number;
  /** Set for a token made only of digits (up to nine of them). */
  number?: number;
}

/** A run of letters, digits and marks, optionally joined by apostrophes ("didn't", "O'Brien"). */
const WORD = /[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*/gu;
const APOSTROPHES = /['’]/g;
const ORDINAL = /^(\d+)(?:st|nd|rd|th)$/;
const DIGITS = /^\d+$/;
const ASCII_WORD = /^[a-z]+$/;

function normalizeWord(literal: string): { text: string; number?: number } {
  let text = literal.normalize('NFKC').toLowerCase().replace(APOSTROPHES, '');
  const ordinal = ORDINAL.exec(text);
  if (ordinal) text = ordinal[1] as string;
  if (DIGITS.test(text)) {
    let first = 0;
    while (first < text.length - 1 && text[first] === '0') first += 1;
    text = text.slice(first);
    return text.length <= 9 ? { text, number: Number(text) } : { text };
  }
  return { text };
}

/**
 * Reduce a word so that "region" / "regions", "category" / "categories" and
 * "expense" / "expenses" compare equal. Not a linguistic stem: the same rule is applied
 * to both sides of every comparison, which is all that matters.
 */
export function stem(word: string): string {
  if (!ASCII_WORD.test(word)) return word;
  let out = word;
  if (out.length > 3 && out.endsWith('s') && !out.endsWith('ss') && !out.endsWith('us') && !out.endsWith('is')) {
    out = out.slice(0, -1);
  }
  if (out.length > 3 && out.endsWith('e')) out = out.slice(0, -1);
  if (out.length > 3 && out.endsWith('y')) out = `${out.slice(0, -1)}i`;
  return out;
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  WORD.lastIndex = 0;
  for (let match = WORD.exec(source); match !== null; match = WORD.exec(source)) {
    const literal = match[0];
    const { text, number } = normalizeWord(literal);
    if (text.length === 0) continue;
    const token: Token = { text, stem: stem(text), start: match.index, end: match.index + literal.length };
    if (number !== undefined) token.number = number;
    tokens.push(token);
  }
  return tokens;
}

const CAMEL_BOUNDARY = /([\p{Ll}\p{N}])(\p{Lu})/gu;
const SEPARATORS = /[_\-./\\:|]+/g;
const SPACES = /\s+/g;
const PARENTHESIZED = /\([^()]*\)/g;

/** "open_tickets" → "open tickets", "netRevenue" → "net revenue". */
export function splitWords(name: string): string {
  return name
    .replace(CAMEL_BOUNDARY, '$1 $2')
    .replace(SEPARATORS, ' ')
    .replace(SPACES, ' ')
    .trim()
    .toLowerCase();
}

/** The forms of one name: as written in lower case, split into words, and without a parenthesized unit. */
function nameForms(name: string): string[] {
  const forms = [name.trim().toLowerCase(), splitWords(name)];
  if (name.includes('(')) forms.push(splitWords(name.replace(PARENTHESIZED, ' ')));
  return forms;
}

/**
 * The forms a viewer might type for a field: its label, its name, and both split into
 * lower-case words. A label with a parenthesized unit ("Revenue (USD)") also yields the
 * part outside the parentheses. Names the host declared for the field ("overdue
 * receivables" for `ar_over60_usd`) follow, in the same forms.
 */
export function fieldAliases(field: string, label: string, declared: readonly string[] = []): string[] {
  const [labelText, labelWords, ...labelRest] = nameForms(label);
  const [fieldText, fieldWords] = nameForms(field);
  const forms = [labelText, fieldText, labelWords, fieldWords, ...labelRest];
  for (const alias of declared) if (typeof alias === 'string') forms.push(...nameForms(alias));
  return unique(forms.filter((form): form is string => form !== undefined && form.length > 0));
}

export function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

/** Plurals of words in "-us": "statuses" → "status" (but "warehouses" → "warehouse"). */
const US_PLURAL = /(?:stat|bon|camp|vir|cens|foc|surpl)uses$/;

/** "regions" → "region", "Categories" → "Category". Only the ending changes; case is kept. */
export function singularize(word: string): string {
  const lower = word.toLowerCase();
  if (lower.length <= 3 || !ASCII_WORD.test(lower)) return word;
  if (lower.endsWith('ies')) return `${word.slice(0, -3)}${word.endsWith('IES') ? 'Y' : 'y'}`;
  if (
    lower.endsWith('sses') || lower.endsWith('ches') || lower.endsWith('shes') || lower.endsWith('xes') ||
    lower.endsWith('zes') || US_PLURAL.test(lower)
  ) {
    return word.slice(0, -2);
  }
  if (lower.endsWith('s') && !lower.endsWith('ss') && !lower.endsWith('us') && !lower.endsWith('is')) {
    return word.slice(0, -1);
  }
  return word;
}

/** "region" → "regions", "category" → "categories". A word already ending in "s" is left alone. */
export function pluralize(word: string): string {
  const lower = word.toLowerCase();
  if (lower.length < 2 || !ASCII_WORD.test(lower)) return word;
  if (lower.endsWith('ss') || lower.endsWith('us') || lower.endsWith('ch') || lower.endsWith('sh') || lower.endsWith('x') || lower.endsWith('z')) {
    return `${word}es`;
  }
  if (lower.endsWith('s')) return word;
  if (lower.endsWith('y') && !'aeiou'.includes(lower[lower.length - 2] as string)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

/** "expense line" → "expense lines": the last word of a label takes the plural. */
export function pluralPhrase(label: string): string {
  const cut = label.lastIndexOf(' ') + 1;
  return `${label.slice(0, cut)}${pluralize(label.slice(cut))}`;
}
