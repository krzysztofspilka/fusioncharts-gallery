/** Small helpers shared by the profiler: safe record access and plain-English fragments. */

const hasOwn = Object.prototype.hasOwnProperty;

/** Own-property lookup, so a field called "constructor" or "toString" is just a field. */
export function own<T>(record: Readonly<Record<string, T>> | undefined | null, key: string): T | undefined {
  return record !== undefined && record !== null && hasOwn.call(record, key) ? record[key] : undefined;
}

/** Own-property assignment that also works for a field called "__proto__". */
export function put<T>(record: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
}

/** "10,000". Counts in messages are always written the same way. */
export function quantity(count: number): string {
  return count.toLocaleString('en-US');
}

/** "1 value", "3 values". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${quantity(count)} ${count === 1 ? one : many}`;
}

function list(items: readonly string[], conjunction: string): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`;
}

/** "a", "a and b", "a, b and c". */
export const listAnd = (items: readonly string[]): string => list(items, 'and');
/** "a", "a or b", "a, b or c". */
export const listOr = (items: readonly string[]): string => list(items, 'or');

/**
 * Row positions for a message, counted from 1 as a person would read a table:
 * "row 3", "rows 3 and 9", "rows 3, 9, 12 and 4 more". Structured positions
 * (`invalidSamples[].row`) stay zero-based indexes into Snapshot.rows.
 */
export function rowList(rows: readonly number[], shown = 3): string {
  const first = rows.slice(0, shown).map((row) => quantity(row + 1));
  const rest = rows.length - first.length;
  if (first.length === 0) return 'no rows';
  if (first.length === 1 && rest === 0) return `row ${first[0]}`;
  if (rest > 0) return `rows ${first.join(', ')} and ${quantity(rest)} more`;
  return `rows ${listAnd(first)}`;
}

const MAX_SAMPLE_TEXT = 80;

/** One raw value as text for `invalidSamples`. Never throws, never long. */
export function describeValue(value: unknown): string {
  let text: string;
  if (typeof value === 'string') text = value;
  else if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') text = String(value);
  else if (value instanceof Date) text = Number.isNaN(value.getTime()) ? 'Date(invalid)' : `Date(${value.toISOString()})`;
  else if (Array.isArray(value)) text = '[array]';
  else if (typeof value === 'function') text = '[function]';
  else if (typeof value === 'symbol') text = '[symbol]';
  else text = '[object]';
  return text.length > MAX_SAMPLE_TEXT ? `${text.slice(0, MAX_SAMPLE_TEXT - 1)}…` : text;
}

/** One JSON-pointer segment appended to a base path: pointer("/fields", "a/b") is "/fields/a~1b". */
export function pointer(base: string, segment: string): string {
  return `${base}/${segment.replace(/~/g, '~0').replace(/\//g, '~1')}`;
}

/** Sorted union of two ascending row lists. */
export function mergeRows(a: readonly number[], b: readonly number[]): number[] {
  if (a.length === 0) return [...b];
  if (b.length === 0) return [...a];
  return [...new Set([...a, ...b])].sort((x, y) => x - y);
}
