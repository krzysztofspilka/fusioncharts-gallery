/**
 * Formatted numbers in table cells.
 *
 * A formatted amount is a hint, not a number, unless it is unambiguous. A column is
 * converted only as a whole: every non-empty cell has to parse under ONE number format,
 * with one consistent currency or one consistent "%" suffix. The format comes from the
 * `lang` of the table or page; its separators are learned from Intl.NumberFormat, never
 * hard-coded per language. Anything else stays text, and the reason is reported.
 *
 * Converted values are canonical numeric strings ("-1234.50"), so the digits the page
 * shows reach the arithmetic unchanged.
 */
import { isCanonicalNumericString } from '../core/decimal';

export interface NumberConvention {
  /** The thousands separator; a space stands for every kind of space. */
  group: string;
  decimal: string;
  /** Lakh/crore grouping (12,34,567) is accepted as well as groups of three. */
  indian: boolean;
  /** Locale digits to ASCII digits, when the locale does not use ASCII digits. */
  digits: ReadonlyMap<string, string> | null;
  minus: readonly string[];
}

const SPACES = new Set([' ', '\u00a0', '\u202f', '\u2009']);
const BIDI_MARKS = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;
const DEFAULT_MINUS = ['-', '\u2212'];

const conventions = new Map<string, NumberConvention | null>();

/** The number format of a BCP 47 language tag, or null when the runtime does not know it. */
export function conventionFor(locale: string): NumberConvention | null {
  const cached = conventions.get(locale);
  if (cached !== undefined) return cached;
  let convention: NumberConvention | null = null;
  try {
    // An unknown language would silently fall back to the runtime's default locale.
    if (Intl.NumberFormat.supportedLocalesOf(locale).length > 0) {
      const parts = new Intl.NumberFormat(locale).formatToParts(-1234567.891);
      const group = parts.find((part) => part.type === 'group')?.value;
      const decimal = parts.find((part) => part.type === 'decimal')?.value;
      const minus = parts.find((part) => part.type === 'minusSign')?.value;
      const sizes = parts.filter((part) => part.type === 'integer').map((part) => [...part.value].length);
      const plain = new Intl.NumberFormat(locale, { useGrouping: false });
      const digits = new Map<string, string>();
      for (let digit = 0; digit <= 9; digit += 1) {
        const written = plain.format(digit);
        if (written !== String(digit)) digits.set(written, String(digit));
      }
      if (group !== undefined && decimal !== undefined) {
        const normalizedGroup = SPACES.has(group) ? ' ' : group;
        if (normalizedGroup !== decimal) {
          convention = {
            group: normalizedGroup,
            decimal,
            indian: sizes.length === 3 && sizes[0] === 2 && sizes[1] === 2 && sizes[2] === 3,
            digits: digits.size === 10 ? digits : null,
            minus: minus !== undefined && !DEFAULT_MINUS.includes(minus) ? [...DEFAULT_MINUS, minus] : DEFAULT_MINUS,
          };
        }
      }
    }
  } catch {
    convention = null;
  }
  conventions.set(locale, convention);
  return convention;
}

function simple(group: string, decimal: string): NumberConvention {
  return { group, decimal, indian: false, digits: null, minus: DEFAULT_MINUS };
}

const DOT_DECIMAL = simple(',', '.');
const COMMA_DECIMAL = simple('.', ',');

/** With no language stated, a column must read the same way under every one of these that fits. */
const UNSTATED: readonly NumberConvention[] = [DOT_DECIMAL, COMMA_DECIMAL, simple(' ', ','), simple(' ', '.'), simple("'", '.')];

/**
 * The other common ways of writing the same digits, for recognising numbers that are in
 * a different format than the stated one. Space grouping is left out on purpose: digit
 * groups separated by spaces are more often phone or card numbers than amounts.
 */
function otherReadings(convention: NumberConvention): NumberConvention[] {
  return [DOT_DECIMAL, COMMA_DECIMAL].filter(
    (candidate) => candidate.group !== convention.group || candidate.decimal !== convention.decimal,
  );
}

// ─── Currency tokens ─────────────────────────────────────────────────────────

const MAJOR_CODES =
  'AED AUD BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR JPY KRW MXN MYR NOK NZD PHP PLN RON SAR SEK SGD THB TRY TWD USD ZAR';
let currencyCodes: ReadonlySet<string> | null = null;

function isCurrencyCode(code: string): boolean {
  if (currencyCodes === null) {
    let codes: string[] = [];
    try {
      const supported = (Intl as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
      if (typeof supported === 'function') codes = supported('currency');
    } catch {
      codes = [];
    }
    currencyCodes = new Set(codes.length > 0 ? codes : MAJOR_CODES.split(' '));
  }
  return currencyCodes.has(code);
}

/** "$", "€", or a symbol with a short letter prefix such as "US$" or "R$". */
const SYMBOL_PREFIX = /^((?:[A-Za-z]{1,3})?\p{Sc}) ?/u;
const SYMBOL_SUFFIX = /^(.*?) ?((?:[A-Za-z]{1,3})?\p{Sc})$/u;
const CODE_PREFIX = /^([A-Z]{3}) ?(?=[\d+\-\u2212])/;
const CODE_SUFFIX = /^(.*\d) ?([A-Z]{3})$/;

// ─── One cell ────────────────────────────────────────────────────────────────

export interface ParsedNumber {
  /** "-1234.50": optional minus, no group separators, "." as the decimal point. */
  canonical: string;
  /** The currency symbol or code as written, or null. */
  currency: string | null;
  percent: boolean;
  grouped: boolean;
  integerDigits: number;
  fractionDigits: number;
  /** False when the cell text already was the canonical string. */
  formatted: boolean;
}

function escapeForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const grammars = new Map<string, RegExp>();

function grammarFor(convention: NumberConvention): RegExp {
  const key = `${convention.group}|${convention.decimal}|${convention.indian ? 'i' : ''}`;
  let grammar = grammars.get(key);
  if (!grammar) {
    const group = escapeForPattern(convention.group);
    const decimal = escapeForPattern(convention.decimal);
    const grouped = `[1-9]\\d{0,2}(?:${group}\\d{3})+`;
    const indian = convention.indian ? `|[1-9]\\d?(?:${group}\\d{2})+${group}\\d{3}` : '';
    // No leading zeros: "007" is an identifier, not seven.
    grammar = new RegExp(`^(0|[1-9]\\d*|${grouped}${indian})(?:${decimal}(\\d+))?$`);
    grammars.set(key, grammar);
  }
  return grammar;
}

/**
 * A cell's text as a number under one convention, or null when it is not one. Accepted
 * around the digits: a leading minus or plus, parentheses for a negative, one currency
 * symbol or ISO code before or after, or a "%" suffix.
 */
export function parseFormatted(text: string, convention: NumberConvention): ParsedNumber | null {
  const original = text.replace(BIDI_MARKS, '').trim();
  let rest = original;
  if (rest === '' || rest.length > 80) return null;

  let negative = false;
  let signed = false;
  if (rest.startsWith('(') && rest.endsWith(')')) {
    negative = true;
    signed = true;
    rest = rest.slice(1, -1).trim();
  }
  const takeSign = (): boolean => {
    const first = rest[0];
    if (first === undefined) return true;
    const isMinus = convention.minus.includes(first);
    if (!isMinus && first !== '+') return true;
    if (signed) return false;
    signed = true;
    negative = isMinus;
    rest = rest.slice(1).trimStart();
    return true;
  };

  let currency: string | null = null;
  if (!takeSign()) return null;
  const symbolBefore = SYMBOL_PREFIX.exec(rest);
  if (symbolBefore) {
    currency = symbolBefore[1];
    rest = rest.slice(symbolBefore[0].length);
  } else {
    const codeBefore = CODE_PREFIX.exec(rest);
    if (codeBefore && isCurrencyCode(codeBefore[1])) {
      currency = codeBefore[1];
      rest = rest.slice(codeBefore[0].length);
    }
  }
  if (!takeSign()) return null;

  let percent = false;
  if (rest.endsWith('%')) {
    percent = true;
    rest = rest.slice(0, -1).trimEnd();
  } else {
    const symbolAfter = SYMBOL_SUFFIX.exec(rest);
    const codeAfter = symbolAfter ? null : CODE_SUFFIX.exec(rest);
    const after = symbolAfter ?? (codeAfter && isCurrencyCode(codeAfter[2]) ? codeAfter : null);
    if (after) {
      if (currency !== null) return null;
      currency = after[2];
      rest = after[1];
    }
  }
  if (percent && currency !== null) return null;

  if (convention.digits) {
    const digits = convention.digits;
    rest = [...rest].map((character) => digits.get(character) ?? character).join('');
  }
  const match = grammarFor(convention).exec(rest);
  if (!match) return null;
  const integerPart = match[1];
  const grouped = integerPart.includes(convention.group);
  const integer = grouped ? integerPart.split(convention.group).join('') : integerPart;
  const fraction = match[2] ?? '';
  const canonical = `${negative ? '-' : ''}${integer}${fraction === '' ? '' : `.${fraction}`}`;
  if (!isCanonicalNumericString(canonical)) return null;
  return {
    canonical,
    currency,
    percent,
    grouped,
    integerDigits: integer.length,
    fractionDigits: fraction.length,
    formatted: canonical !== original,
  };
}

// ─── A whole column ──────────────────────────────────────────────────────────

export type Declined =
  /** Some cells are numbers and some are not. */
  | 'mixed'
  /** Every cell is a number, but under two readings that differ. */
  | 'ambiguous'
  /** The cells are numbers in a format other than the one the page language states. */
  | 'other-format'
  /** Some cells carry a currency or percent sign and some do not, or the currencies differ. */
  | 'inconsistent-unit';

export type ColumnDecision =
  /** Not numbers at all: nothing to do and nothing to report. */
  | { kind: 'text' }
  | { kind: 'declined'; why: Declined }
  | {
      kind: 'number';
      /** Parallel to the texts given. */
      canonical: string[];
      /** The numeric value each cell shows, with its precision, for comparing against a machine value. */
      parsed: ParsedNumber[];
      currency: string | null;
      percent: boolean;
      /** True when at least one cell needed converting (separators, a sign, a unit). */
      formatted: boolean;
    };

type Attempt = { ok: true; decision: Extract<ColumnDecision, { kind: 'number' }> } | { ok: false; why: 'no-parse' | 'inconsistent-unit' };

function attempt(texts: readonly string[], convention: NumberConvention): Attempt {
  const parsed: ParsedNumber[] = [];
  for (const text of texts) {
    const cell = parseFormatted(text, convention);
    if (!cell) return { ok: false, why: 'no-parse' };
    parsed.push(cell);
  }
  const currency = parsed[0]?.currency ?? null;
  const percent = parsed[0]?.percent ?? false;
  if (parsed.some((cell) => cell.currency !== currency || cell.percent !== percent)) {
    return { ok: false, why: 'inconsistent-unit' };
  }
  return {
    ok: true,
    decision: {
      kind: 'number',
      canonical: parsed.map((cell) => cell.canonical),
      parsed,
      currency,
      percent,
      formatted: parsed.some((cell) => cell.formatted),
    },
  };
}

/**
 * Under a stated format, the one shape that still reads two ways: every fraction in the
 * column is exactly three digits after one to three ungrouped digits ("1.234" on an
 * English page). That is what a thousands separator of the other convention looks like,
 * which is how a mislabelled page shows up.
 */
function looksLikeOtherGrouping(parsed: readonly ParsedNumber[]): boolean {
  const fractional = parsed.filter((cell) => cell.fractionDigits > 0);
  return (
    fractional.length > 0 &&
    fractional.every((cell) => cell.fractionDigits === 3 && !cell.grouped && cell.integerDigits <= 3)
  );
}

function isNumberLike(texts: readonly string[], candidates: readonly NumberConvention[]): boolean {
  return texts.some(
    (text) => isCanonicalNumericString(text) || candidates.some((candidate) => parseFormatted(text, candidate) !== null),
  );
}

/**
 * Decides one column from the visible text of its non-empty cells. `convention` is the
 * format of the table's language, or null when no language is stated or known.
 */
export function decideColumn(texts: readonly string[], convention: NumberConvention | null): ColumnDecision {
  if (texts.length === 0) return { kind: 'text' };

  if (convention) {
    const stated = attempt(texts, convention);
    if (stated.ok) {
      return looksLikeOtherGrouping(stated.decision.parsed) ? { kind: 'declined', why: 'ambiguous' } : stated.decision;
    }
    if (stated.why === 'inconsistent-unit') return { kind: 'declined', why: 'inconsistent-unit' };
    const others = otherReadings(convention);
    if (!isNumberLike(texts, [convention, ...others])) return { kind: 'text' };
    const fitsAnother = others.some((candidate) => attempt(texts, candidate).ok);
    return { kind: 'declined', why: fitsAnother ? 'other-format' : 'mixed' };
  }

  const readings = new Map<string, Extract<ColumnDecision, { kind: 'number' }>>();
  let inconsistentUnit = false;
  for (const candidate of UNSTATED) {
    const result = attempt(texts, candidate);
    if (result.ok) readings.set(result.decision.canonical.join('\n'), result.decision);
    else if (result.why === 'inconsistent-unit') inconsistentUnit = true;
  }
  if (readings.size === 1) return [...readings.values()][0];
  if (readings.size > 1) return { kind: 'declined', why: 'ambiguous' };
  if (inconsistentUnit) return { kind: 'declined', why: 'inconsistent-unit' };
  return isNumberLike(texts, UNSTATED) ? { kind: 'declined', why: 'mixed' } : { kind: 'text' };
}

/**
 * Whether a machine-readable value is the number its cell displays, to the precision
 * displayed. `scale` 100 asks whether the display is the value as a percentage.
 */
export function showsValue(machine: string, shown: ParsedNumber, scale = 1): boolean {
  if (!isCanonicalNumericString(machine)) return false;
  const value = Number(machine) * scale;
  const displayed = Number(shown.canonical);
  if (!Number.isFinite(value) || !Number.isFinite(displayed)) return false;
  const tolerance = 0.5 * 10 ** -shown.fractionDigits;
  return Math.abs(value - displayed) <= tolerance * (1 + 1e-9) + Math.abs(displayed) * 1e-12;
}
