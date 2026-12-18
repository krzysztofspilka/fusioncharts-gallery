/**
 * What one raw value looks like, before any role is chosen. Shapes drive suggestions
 * only: a column becomes usable after its chosen reading validates against every row.
 */
import { Decimal, isCanonicalNumericString } from '../core/decimal';
import { sniffTime } from '../core/time';
import { isCurrencyCode } from './currency';

export type Shape =
  /** A finite number primitive. */
  | 'number'
  /** A canonical numeric string: "1234.50". */
  | 'numstr'
  /** A digit string with a leading zero: "02134". */
  | 'zerostr'
  /** A canonical number with a percent suffix: "2.5%". */
  | 'percent'
  /** A formatted amount or a non-canonical number: "$1,234", "1.234,56 €", "1e3", " 42 ". */
  | 'formatted'
  | 'bool'
  | 'iso-day'
  | 'iso-month'
  | 'iso-instant'
  /** DD/MM/YYYY or MM/DD/YYYY, possibly both. */
  | 'slash'
  /** A date-time without a UTC offset. */
  | 'localdt'
  | 'quarter'
  | 'uuid'
  | 'email'
  | 'text'
  /** NaN, an infinity, an object, an array, a Date, a bigint: not a flat value. */
  | 'bad';

export const SHAPES: readonly Shape[] = [
  'number', 'numstr', 'zerostr', 'percent', 'formatted', 'bool', 'iso-day', 'iso-month', 'iso-instant',
  'slash', 'localdt', 'quarter', 'uuid', 'email', 'text', 'bad',
];

/** [singular, plural] for evidence sentences. */
export const SHAPE_NOUNS: Readonly<Record<Shape, readonly [string, string]>> = {
  number: ['number', 'numbers'],
  numstr: ['numeric string', 'numeric strings'],
  zerostr: ['digit string with a leading zero', 'digit strings with leading zeros'],
  percent: ['percent string', 'percent strings'],
  formatted: ['formatted amount', 'formatted amounts'],
  bool: ['boolean', 'booleans'],
  'iso-day': ['ISO date', 'ISO dates'],
  'iso-month': ['ISO month', 'ISO months'],
  'iso-instant': ['ISO timestamp', 'ISO timestamps'],
  slash: ['slash date', 'slash dates'],
  localdt: ['date-time without an offset', 'date-times without an offset'],
  quarter: ['quarter label', 'quarter labels'],
  uuid: ['UUID', 'UUIDs'],
  email: ['email-shaped value', 'email-shaped values'],
  text: ['text value', 'text values'],
  bad: ['value that is not text, a number or a boolean', 'values that are not text, numbers or booleans'],
};

/** The longest string that is still examined as a number, date, identifier or email address. */
const MAX_STRUCTURED_LENGTH = 320;

const RE_ZERO_DIGITS = /^0\d+$/;
const RE_DIGITS = /^\d+$/;
const RE_UUID = /^\{?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}?$/i;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RE_LOCAL_DATETIME_HEAD = /^\d{4}-\d{2}-\d{2}[T ]/;

const SYMBOLS = '$€£¥₹₩₽₺₪₫฿₴₦₱';
/** "$", "US$" or a three-letter code. */
const CURRENCY_TOKEN = `(?:[A-Z]{1,3}[${SYMBOLS}]|[${SYMBOLS}]|[A-Z]{3})`;
const GROUPED_NUMBER = "(?:\\d{1,3}(?:[,. \\u00a0\\u202f'\\u2019]\\d{3})+|\\d+)(?:[.,]\\d+)?";
const RE_FORMATTED = new RegExp(
  `^\\(?[-+\\u2212]?\\s?(?:(${CURRENCY_TOKEN})\\s?)?[-+\\u2212]?${GROUPED_NUMBER}(?:\\s?(${CURRENCY_TOKEN}|%))?\\)?$`,
);
const RE_EXPONENT = /^[-+]?(?:\d+\.?\d*|\.\d+)[eE][-+]?\d+$/;
const RE_LOOSE_DOT = /^[-+]?(?:\d+\.|\.\d+)$/;

/** The canonical number in front of a percent suffix, or null: "2.5%" → 2.5. */
export function parsePercentString(value: string): Decimal | null {
  if (value.length < 2 || value.charCodeAt(value.length - 1) !== 37) return null;
  return Decimal.fromCanonical(value.slice(0, -1));
}

const RE_LETTER_CODE = /^[A-Z]{3}$/;

/** A three-letter word next to a number is a currency only when it is a real ISO 4217 code. */
function plausibleToken(token: string | undefined): boolean {
  return token === undefined || token === '%' || !RE_LETTER_CODE.test(token) || isCurrencyCode(token);
}

function looksFormatted(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed !== value && isCanonicalNumericString(trimmed)) return true;
  const match = RE_FORMATTED.exec(trimmed);
  if (match) return plausibleToken(match[1]) && plausibleToken(match[2]);
  return RE_EXPONENT.test(trimmed) || RE_LOOSE_DOT.test(trimmed);
}

/** The currency symbol or code written next to a formatted amount: "$", "US$", "EUR". null when there is none. */
export function currencyToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = RE_FORMATTED.exec(value.trim());
  if (!match) return null;
  const token = match[1] ?? match[2];
  return token !== undefined && token !== '%' ? token : null;
}

/** A non-negative whole number, as a number primitive or a digit string. */
export function isDigitLike(value: unknown): boolean {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0;
  return typeof value === 'string' && RE_DIGITS.test(value);
}

/** Classify one non-missing value. */
export function classify(value: unknown): Shape {
  if (typeof value === 'number') return Number.isFinite(value) ? 'number' : 'bad';
  if (typeof value === 'boolean') return 'bool';
  if (typeof value !== 'string') return 'bad';
  // Nothing structured is this long, and long input is not worth running patterns over.
  if (value.length > MAX_STRUCTURED_LENGTH) return 'text';
  if (isCanonicalNumericString(value)) return 'numstr';
  if (RE_ZERO_DIGITS.test(value)) return 'zerostr';
  if (parsePercentString(value) !== null) return 'percent';
  const sniffed = sniffTime(value);
  if (sniffed !== null) {
    if (sniffed.kind === 'time') {
      return sniffed.format === 'YYYY-MM-DD' ? 'iso-day' : sniffed.format === 'YYYY-MM' ? 'iso-month' : 'iso-instant';
    }
    if (sniffed.candidates.length > 0) return 'slash';
    return RE_LOCAL_DATETIME_HEAD.test(value) ? 'localdt' : 'quarter';
  }
  if (RE_UUID.test(value)) return 'uuid';
  if (RE_EMAIL.test(value)) return 'email';
  if (looksFormatted(value)) return 'formatted';
  return 'text';
}
