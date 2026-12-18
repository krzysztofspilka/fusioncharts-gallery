/**
 * Cell values from text and from typed sources, exactly.
 *
 * Numbers written as text stay text until they are read as exact decimal strings: never
 * through floating point. Dates from serial numbers and epoch counts are converted with
 * integer arithmetic.
 */
import { isCanonicalNumericString } from '../core/decimal';

const NUMBER = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d{1,4}))?$/;
const MAX_EXPONENT = 60;

/**
 * Text as a canonical decimal string ("1234.50", "-0.25"), or null when it is not a plain
 * number. A sign, a missing leading or trailing digit (".5", "5.") and surrounding spaces
 * are accepted; leading zeros are not ("007" is an identifier), nor any separator.
 * `exponent` accepts scientific notation, for values a source types as numbers (a JSON
 * number, a spreadsheet cell); text in a CSV can be a code such as "2E5", so it is not.
 */
export function canonicalNumber(text: string, options: { exponent?: boolean } = {}): string | null {
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > 80) return null;
  const match = NUMBER.exec(trimmed);
  if (!match) return null;
  const [, sign = '', whole = '', fraction = '', exponent] = match;
  if (whole === '' && fraction === '') return null;
  if (whole.length > 1 && whole.startsWith('0')) return null;
  let integer: string;
  let decimals: string;
  if (exponent === undefined) {
    integer = whole === '' ? '0' : whole;
    decimals = fraction;
  } else {
    if (!options.exponent) return null;
    const shift = Number(exponent);
    if (!Number.isInteger(shift) || Math.abs(shift) > MAX_EXPONENT) return null;
    const digits = whole + fraction;
    const point = whole.length + shift;
    if (point <= 0) {
      integer = '0';
      decimals = '0'.repeat(-point) + digits;
    } else if (point >= digits.length) {
      integer = digits + '0'.repeat(point - digits.length);
      decimals = '';
    } else {
      integer = digits.slice(0, point);
      decimals = digits.slice(point);
    }
    integer = integer.replace(/^0+(?=\d)/, '');
  }
  const zero = /^0*$/.test(integer) && /^0*$/.test(decimals);
  const result = `${sign === '-' && !zero ? '-' : ''}${integer}${decimals === '' ? '' : `.${decimals}`}`;
  return isCanonicalNumericString(result) ? result : null;
}

/** value × 10^scale, rounded half away from zero, from a canonical decimal string. */
export function scaledInteger(canonical: string, scale: number): bigint {
  const negative = canonical.startsWith('-');
  const body = negative ? canonical.slice(1) : canonical;
  const [whole = '0', fraction = ''] = body.split('.');
  const kept = fraction.slice(0, scale).padEnd(scale, '0');
  let value = BigInt(whole + kept);
  const next = fraction.charCodeAt(scale);
  if (next >= 53 /* '5' */ && next <= 57) value += 1n;
  return negative ? -value : value;
}

const MAX_MS = 8_640_000_000_000_000n;

/** Milliseconds since the Unix epoch as an ISO instant, or null outside the Date range. */
export function instantFromMilliseconds(ms: bigint): string | null {
  if (ms > MAX_MS || ms < -MAX_MS) return null;
  const date = new Date(Number(ms));
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  if (year < 1 || year > 9999) return null;
  return date.toISOString();
}

/** Seconds since the epoch, written as a decimal (possibly in scientific notation), as an ISO instant. */
export function instantFromSeconds(text: string): string | null {
  const canonical = canonicalNumber(text, { exponent: true });
  return canonical === null ? null : instantFromMilliseconds(scaledInteger(canonical, 3));
}

/** Microseconds since the epoch, as an integer string, as an ISO instant. */
export function instantFromMicroseconds(text: string): string | null {
  const canonical = canonicalNumber(text);
  if (canonical === null || canonical.includes('.')) return null;
  const micros = BigInt(canonical);
  const ms = micros >= 0n ? (micros + 500n) / 1000n : -((-micros + 500n) / 1000n);
  return instantFromMilliseconds(ms);
}

const pad = (value: number, width = 2): string => String(value).padStart(width, '0');

/** Days since 1970-01-01 as "YYYY-MM-DD" (proleptic Gregorian), or null outside years 1 to 9999. */
export function dateFromEpochDays(days: number): string | null {
  if (!Number.isSafeInteger(days)) return null;
  // Howard Hinnant's civil_from_days.
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  if (year < 1 || year > 9999) return null;
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** Seconds into a day as "HH:MM:SS", with the fraction kept to milliseconds when there is one. */
export function clockFromSeconds(seconds: bigint, millis: bigint): string {
  const h = Number(seconds / 3600n);
  const m = Number((seconds % 3600n) / 60n);
  const s = Number(seconds % 60n);
  const fraction = millis === 0n ? '' : `.${String(millis).padStart(3, '0')}`;
  return `${pad(h)}:${pad(m)}:${pad(s)}${fraction}`;
}

/**
 * A value a host handed over as an object, ready for a row: a Date becomes an ISO date
 * (midnight UTC) or instant, a bigint its digits. Everything else is kept as it is.
 */
export function plainValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) {
    const time = value.getTime();
    if (Number.isNaN(time)) return null;
    const iso = value.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
  }
  return value;
}

/** Field names that are safe and unique: a blank name becomes "Column 3", a repeated one "Amount 2". */
export function uniqueNames(raw: readonly unknown[], options: { trim?: boolean } = {}): string[] {
  const used = new Set<string>();
  const trim = options.trim !== false;
  return raw.map((value, index) => {
    const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
    let base = trim ? text.trim() : text;
    // A header must never be able to reach an object's prototype through a field name.
    if (base === '' || base === '__proto__') base = `Column ${index + 1}`;
    let name = base;
    for (let suffix = 2; used.has(name); suffix += 1) name = `${base} ${suffix}`;
    used.add(name);
    return name;
  });
}

/** Key order of objects this module parsed, which may differ from Object.keys for keys such as "2024". */
const KEY_ORDER = new WeakMap<object, string[]>();

export function rememberKeys(object: object, keys: string[]): void {
  KEY_ORDER.set(object, keys);
}

export function keysOf(object: object): string[] {
  return KEY_ORDER.get(object) ?? Object.keys(object);
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);

/** A row object built from names and values; "__proto__" can never become a prototype. */
export function rowOf(fields: readonly string[], values: (index: number, field: string) => unknown): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  fields.forEach((field, index) => {
    Object.defineProperty(row, field, { value: values(index, field), enumerable: true, writable: true, configurable: true });
  });
  return row;
}
