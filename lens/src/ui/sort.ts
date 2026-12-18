/**
 * Sorting for the inline table.
 *
 * Rows carry raw values for sorting (`EvidenceRow.sort`): a number for a measure, the
 * canonical key for a time, the plain string otherwise. A column sorts by those when its
 * rows have them. The display strings ("$15,000", "March 2026") are locale-formatted and
 * are only read as a fallback, for a table that carries no raw values: numeric columns
 * are parsed as numbers, columns whose every cell reads as a date sort chronologically,
 * and anything else sorts as text with numeric collation. Missing cells always go last,
 * and the sort is stable.
 */
import type { EvidenceRow, EvidenceTable } from '../types';

export type SortDirection = 'ascending' | 'descending';

/** Column key for the trailing "Source" column, which is not one of `table.columns`. */
export const SOURCE_COLUMN = '\u0000source';

const MISSING = /^[\s\u2014\u2013\u2012-]*$/;

/** Which of "." and "," the column uses as its decimal separator. */
function decimalSeparator(texts: readonly string[]): '.' | ',' {
  let dot = 0;
  let comma = 0;
  for (const text of texts) {
    const marks = text.replace(/[^\d.,]/g, '');
    const lastDot = marks.lastIndexOf('.');
    const lastComma = marks.lastIndexOf(',');
    if (lastDot >= 0 && lastComma >= 0) {
      if (lastDot > lastComma) dot += 1;
      else comma += 1;
      continue;
    }
    const mark = lastDot >= 0 ? '.' : lastComma >= 0 ? ',' : null;
    if (mark === null) continue;
    const position = marks.lastIndexOf(mark);
    const repeated = marks.indexOf(mark) !== position;
    const digitsAfter = marks.length - 1 - position;
    if (repeated) {
      // "1,234,567": a grouping mark, so the other one is the decimal.
      if (mark === '.') comma += 1;
      else dot += 1;
    } else if (digitsAfter !== 3) {
      if (mark === '.') dot += 1;
      else comma += 1;
    }
    // One mark followed by exactly three digits ("15,000") could be either: no vote.
  }
  return comma > dot ? ',' : '.';
}

const SCALE: Readonly<Record<string, number>> = { k: 1e3, K: 1e3, M: 1e6, B: 1e9, T: 1e12 };

function parseNumber(text: string, decimal: '.' | ','): number | null {
  const normalized = text.replace(/[\u2212\u2012\u2013]/g, '-');
  const match = /\d(?:[\d.,'\s\u00a0\u202f\u2009]*\d)?/.exec(normalized);
  if (!match) return null;
  const before = normalized.slice(0, match.index);
  const after = normalized.slice(match.index + match[0].length);
  const negative = before.includes('-') || (before.includes('(') && after.includes(')'));
  const digits = match[0]
    .split('')
    .filter((char) => (char >= '0' && char <= '9') || char === decimal)
    .join('')
    .replace(decimal, '.');
  let value = Number.parseFloat(digits);
  if (!Number.isFinite(value)) return null;
  const scale = /^([kKMBT])(?![A-Za-z])/.exec(after);
  if (scale) value *= SCALE[scale[1] as string] ?? 1;
  return negative ? -value : value;
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function monthIndex(word: string): number {
  const lower = word.toLowerCase();
  if (lower.length < 3) return -1;
  return MONTHS.findIndex((month) => month.startsWith(lower) || (lower === 'sept' && month === 'september'));
}

/** Milliseconds for the date-like strings the SDK produces (ISO keys and English long/short dates). */
function parseDate(text: string): number | null {
  const value = text.trim().replace(/\s+UTC$/, '');
  const iso = /^(\d{4})-(\d{2})(?:-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?)?/.exec(value);
  if (iso) {
    return Date.UTC(
      Number(iso[1]),
      Number(iso[2]) - 1,
      Number(iso[3] ?? 1),
      Number(iso[4] ?? 0),
      Number(iso[5] ?? 0),
      Number(iso[6] ?? 0),
    );
  }
  const time = /(?:,|\s+at)?\s+(\d{1,2}):(\d{2})$/.exec(value);
  const date = time ? value.slice(0, time.index) : value;
  const hours = time ? Number(time[1]) : 0;
  const minutes = time ? Number(time[2]) : 0;
  let year = 2000;
  let month = -1;
  let day = 1;
  let parts: RegExpExecArray | null;
  if ((parts = /^([A-Za-z]{3,9})\.?\s+(\d{4})$/.exec(date))) {
    month = monthIndex(parts[1] as string);
    year = Number(parts[2]);
  } else if ((parts = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(date))) {
    month = monthIndex(parts[1] as string);
    day = Number(parts[2]);
    year = Number(parts[3]);
  } else if ((parts = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(date))) {
    day = Number(parts[1]);
    month = monthIndex(parts[2] as string);
    year = Number(parts[3]);
  } else if ((parts = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})$/.exec(date))) {
    month = monthIndex(parts[1] as string);
    day = Number(parts[2]);
  } else if ((parts = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?$/.exec(date))) {
    day = Number(parts[1]);
    month = monthIndex(parts[2] as string);
  } else if ((parts = /^([A-Za-z]{3,9})\.?$/.exec(date))) {
    month = monthIndex(parts[1] as string);
  }
  if (month < 0) return null;
  return Date.UTC(year, month, day, hours, minutes);
}

function cellText(row: EvidenceRow, columnKey: string): string {
  return columnKey === SOURCE_COLUMN ? row.source : (row.cells[columnKey] ?? '');
}

function parseAll(texts: readonly string[], parse: (text: string) => number | null): (number | null)[] | null {
  const values: (number | null)[] = [];
  let found = false;
  for (const text of texts) {
    if (MISSING.test(text)) {
      values.push(null);
      continue;
    }
    const value = parse(text);
    if (value === null) return null;
    values.push(value);
    found = true;
  }
  return found ? values : null;
}

type Raw = number | string | null;

/** The raw sort values of a column, or null when its rows do not all carry one. */
function rawValues(rows: readonly EvidenceRow[], columnKey: string): Raw[] | null {
  if (columnKey === SOURCE_COLUMN || rows.length === 0) return null;
  const values: Raw[] = [];
  for (const row of rows) {
    const sort = row.sort;
    if (!sort || !Object.hasOwn(sort, columnKey)) return null;
    const value = sort[columnKey];
    values.push(typeof value === 'number' ? (Number.isFinite(value) ? value : null) : typeof value === 'string' ? value : null);
  }
  return values;
}

function sortByRaw(rows: readonly EvidenceRow[], values: readonly Raw[], direction: SortDirection): EvidenceRow[] {
  const sign = direction === 'ascending' ? 1 : -1;
  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  const order = rows.map((_, index) => index);
  order.sort((a, b) => {
    const left = values[a] ?? null;
    const right = values[b] ?? null;
    if (left === null || right === null) return left === right ? a - b : left === null ? 1 : -1;
    let compared: number;
    if (typeof left === 'number' && typeof right === 'number') compared = left - right;
    // A column that mixes numbers and text keeps the numbers together, first.
    else if (typeof left === 'number') compared = -1;
    else if (typeof right === 'number') compared = 1;
    else compared = collator.compare(left, right);
    return compared === 0 ? a - b : compared * sign;
  });
  return order.map((index) => rows[index] as EvidenceRow);
}

/** The table's rows ordered by one column. The input is not changed. */
export function sortRows(table: EvidenceTable, columnKey: string, direction: SortDirection): EvidenceRow[] {
  const rows = table.rows;
  const raw = rawValues(rows, columnKey);
  if (raw) return sortByRaw(rows, raw, direction);
  const texts = rows.map((row) => cellText(row, columnKey));
  const numeric = table.columns.find((column) => column.key === columnKey)?.numeric === true;

  let values: (number | null)[] | null = null;
  if (numeric) {
    const decimal = decimalSeparator(texts);
    values = parseAll(texts, (text) => parseNumber(text, decimal));
  } else {
    values = parseAll(texts, parseDate);
  }

  const sign = direction === 'ascending' ? 1 : -1;
  const order = rows.map((_, index) => index);
  if (values) {
    const numbers = values;
    order.sort((a, b) => {
      const left = numbers[a] ?? null;
      const right = numbers[b] ?? null;
      if (left === null || right === null) return left === right ? a - b : left === null ? 1 : -1;
      return left === right ? a - b : (left - right) * sign;
    });
  } else {
    const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
    order.sort((a, b) => {
      const left = texts[a] as string;
      const right = texts[b] as string;
      const leftMissing = MISSING.test(left);
      const rightMissing = MISSING.test(right);
      if (leftMissing || rightMissing) return leftMissing === rightMissing ? a - b : leftMissing ? 1 : -1;
      return collator.compare(left, right) * sign || a - b;
    });
  }
  return order.map((index) => rows[index] as EvidenceRow);
}
