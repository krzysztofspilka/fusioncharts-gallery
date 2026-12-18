/**
 * Calendar handling for FusionLens.
 *
 * Canonical time keys (plain strings, lexicographically ordered within one grain):
 *   month    "2026-02"
 *   day      "2026-02-14"
 *   instant  "2026-02-14T09:30:00.000Z"   (always UTC, millisecond precision)
 *
 * Date-only values are calendar dates and never shift with a time zone.
 * Offset-qualified timestamps preserve the instant.
 */
import type { DateFormat, TimeGrain } from '../types';

export interface ParsedTime {
  key: string;
  grain: TimeGrain;
}

const RE_MONTH = /^(\d{4})-(\d{2})$/;
const RE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const RE_SLASH = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const RE_INSTANT =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;
const RE_LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
const RE_QUARTER = /^(?:Q[1-4](?:[ -]?(?:\d{4}|\d{2}))?|(?:FY)?\d{4}[ -]?Q[1-4])$/i;

const pad = (value: number, width = 2): string => String(value).padStart(width, '0');

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  return (
    Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) &&
    year >= 1000 && year <= 9999 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
  );
}

function monthKey(year: number, month: number): string | null {
  return year >= 1000 && month >= 1 && month <= 12 ? `${pad(year, 4)}-${pad(month)}` : null;
}

function dayKey(year: number, month: number, day: number): string | null {
  return isValidCalendarDate(year, month, day) ? `${pad(year, 4)}-${pad(month)}-${pad(day)}` : null;
}

function parseInstant(text: string): string | null {
  const m = RE_INSTANT.exec(text);
  if (!m) return null;
  const [year, month, day, hour, minute] = [m[1], m[2], m[3], m[4], m[5]].map(Number) as [
    number, number, number, number, number,
  ];
  const second = m[6] === undefined ? 0 : Number(m[6]);
  const millis = m[7] === undefined ? 0 : Number(m[7].slice(0, 3).padEnd(3, '0'));
  if (!isValidCalendarDate(year, month, day) || hour > 23 || minute > 59 || second > 59) return null;
  let offsetMinutes = 0;
  const zone = m[8] as string;
  if (zone !== 'Z') {
    const offsetHours = Number(zone.slice(1, 3));
    const offsetMins = Number(zone.slice(4, 6));
    if (offsetHours > 14 || offsetMins > 59) return null;
    offsetMinutes = (zone.startsWith('-') ? -1 : 1) * (offsetHours * 60 + offsetMins);
  }
  const epoch = Date.UTC(year, month - 1, day, hour, minute, second, millis) - offsetMinutes * 60_000;
  return new Date(epoch).toISOString();
}

/**
 * Parse one value under a declared format. Strict: no trimming, no fallback to another
 * format. Returns null for anything that is not a real calendar value in that format.
 */
export function parseTime(value: unknown, format: DateFormat): ParsedTime | null {
  if (typeof value !== 'string') return null;
  let key: string | null = null;
  switch (format) {
    case 'YYYY-MM': {
      const m = RE_MONTH.exec(value);
      key = m ? monthKey(Number(m[1]), Number(m[2])) : null;
      return key ? { key, grain: 'month' } : null;
    }
    case 'YYYY-MM-DD': {
      const m = RE_DATE.exec(value);
      key = m ? dayKey(Number(m[1]), Number(m[2]), Number(m[3])) : null;
      return key ? { key, grain: 'day' } : null;
    }
    case 'DD/MM/YYYY': {
      const m = RE_SLASH.exec(value);
      key = m ? dayKey(Number(m[3]), Number(m[2]), Number(m[1])) : null;
      return key ? { key, grain: 'day' } : null;
    }
    case 'MM/DD/YYYY': {
      const m = RE_SLASH.exec(value);
      key = m ? dayKey(Number(m[3]), Number(m[1]), Number(m[2])) : null;
      return key ? { key, grain: 'day' } : null;
    }
    case 'iso-instant': {
      key = parseInstant(value);
      return key ? { key, grain: 'instant' } : null;
    }
  }
}

export type TimeSniff =
  | { kind: 'time'; format: DateFormat; parsed: ParsedTime }
  /** Looks like a date but has more than one reading, or needs a calendar we do not have. */
  | { kind: 'ambiguous'; reason: string; candidates: DateFormat[] };

/**
 * Classify one string with no declared format. Only ISO months, ISO dates and
 * offset-qualified ISO instants are unambiguous. Slash dates, quarters and local
 * date-times are reported as ambiguous so a caller can ask for a mapping. Returns null
 * when the value does not look like a date at all.
 */
export function sniffTime(value: unknown): TimeSniff | null {
  if (typeof value !== 'string') return null;
  for (const format of ['YYYY-MM-DD', 'YYYY-MM', 'iso-instant'] as const) {
    const parsed = parseTime(value, format);
    if (parsed) return { kind: 'time', format, parsed };
  }
  if (RE_SLASH.test(value)) {
    const candidates = (['DD/MM/YYYY', 'MM/DD/YYYY'] as const).filter((format) => parseTime(value, format));
    if (candidates.length === 0) return null;
    return {
      kind: 'ambiguous',
      candidates: [...candidates],
      reason:
        candidates.length === 2
          ? 'Could be day/month/year or month/day/year.'
          : `Slash date that only reads as ${candidates[0]}; declare the format to use it.`,
    };
  }
  if (RE_LOCAL_DATETIME.test(value)) {
    return { kind: 'ambiguous', candidates: [], reason: 'Date-time without a UTC offset.' };
  }
  if (RE_QUARTER.test(value)) {
    return { kind: 'ambiguous', candidates: [], reason: 'Quarter label; fiscal calendars need upstream normalization.' };
  }
  return null;
}

/** A bare integer in the plausible range of Unix seconds or milliseconds (2001–2033). */
export function looksLikeEpoch(value: unknown): boolean {
  if (typeof value !== 'number' || !Number.isInteger(value)) return false;
  return (value >= 1e9 && value < 2e9) || (value >= 1e12 && value < 2e12);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** True when `key` is a real calendar period at `grain` ("2026-02", "2026-02-14"). */
export function isValidPeriodKey(key: string, grain: 'day' | 'month'): boolean {
  return parseTime(key, grain === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD') !== null;
}

/**
 * The period a time key falls in. A month key cannot be refined to a day (null).
 * An instant is placed on the calendar of `timeZone`.
 */
export function periodKey(
  key: string,
  keyGrain: TimeGrain,
  grain: 'day' | 'month',
  timeZone = 'UTC',
): string | null {
  let day: string;
  if (keyGrain === 'month') return grain === 'month' ? key : null;
  if (keyGrain === 'day') {
    day = key;
  } else {
    const epoch = Date.parse(key);
    if (Number.isNaN(epoch)) return null;
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(new Date(epoch));
      const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
      day = `${pick('year')}-${pick('month')}-${pick('day')}`;
    } catch {
      return null;
    }
  }
  return grain === 'day' ? day : day.slice(0, 7);
}

/** Move a period key by whole periods: shiftPeriod("2026-01", "month", -1) is "2025-12". */
export function shiftPeriod(key: string, grain: 'day' | 'month', delta: number): string | null {
  if (!isValidPeriodKey(key, grain)) return null;
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7));
  if (grain === 'month') {
    const index = year * 12 + (month - 1) + delta;
    return monthKey(Math.floor(index / 12), (((index % 12) + 12) % 12) + 1);
  }
  const date = new Date(Date.UTC(year, month - 1, Number(key.slice(8, 10)) + delta));
  return dayKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export const previousPeriod = (key: string, grain: 'day' | 'month') => shiftPeriod(key, grain, -1);
export const nextPeriod = (key: string, grain: 'day' | 'month') => shiftPeriod(key, grain, 1);

/** True when `current` is the calendar period immediately after `prior`. */
export function isAdjacentPeriod(prior: string, current: string, grain: 'day' | 'month'): boolean {
  return nextPeriod(prior, grain) === current;
}

/** Chronological order for canonical keys of one grain. */
export function compareTimeKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Display a canonical key.
 *   bare   "February"         "March 2"        (no year; use when both sides share a year)
 *   long   "February 2026"    "March 2, 2026"
 *   short  "Feb 2026"         "Mar 2, 2026"
 * Instants are shown in UTC and say so.
 */
export function formatTimeKey(
  key: string,
  grain: TimeGrain,
  locale: string,
  style: 'bare' | 'long' | 'short' = 'long',
): string {
  const month = style === 'short' ? 'short' : 'long';
  const format = (epoch: number, options: Intl.DateTimeFormatOptions): string => {
    try {
      return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(new Date(epoch));
    } catch {
      return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(epoch));
    }
  };
  if (grain === 'month') {
    const parsed = parseTime(key, 'YYYY-MM');
    if (!parsed) return key;
    const epoch = Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1);
    return format(epoch, style === 'bare' ? { month } : { month, year: 'numeric' });
  }
  if (grain === 'day') {
    const parsed = parseTime(key, 'YYYY-MM-DD');
    if (!parsed) return key;
    const epoch = Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)));
    return format(epoch, style === 'bare' ? { month, day: 'numeric' } : { month, day: 'numeric', year: 'numeric' });
  }
  const epoch = Date.parse(key);
  if (Number.isNaN(epoch)) return key;
  const date = new Date(epoch);
  const precise: Intl.DateTimeFormatOptions =
    date.getUTCMilliseconds() !== 0
      ? { second: '2-digit', fractionalSecondDigits: 3 }
      : date.getUTCSeconds() !== 0
        ? { second: '2-digit' }
        : {};
  return `${format(epoch, { month, day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, ...precise })} UTC`;
}

/** Year of a canonical key, for deciding whether two labels can drop it. */
export function yearOf(key: string): string {
  return key.slice(0, 4);
}
