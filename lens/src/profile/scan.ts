/** One pass over a field: raw values by row, which rows hold a value, and what kind of values. */
import { PROFILE_SAMPLE_SIZE } from '../core/limits';
import type { PhysicalType, Row } from '../types';

export interface Scan {
  name: string;
  /** Raw values, one per snapshot row. */
  values: readonly unknown[];
  /** Ascending indexes of the rows whose value is not missing. */
  present: readonly number[];
  missing: number;
  /** Distinct non-missing raw values. */
  distinct: number;
  /** How the non-missing values are stored. `other` covers NaN, infinities, objects, arrays and the like. */
  stored: { number: number; string: number; boolean: number; other: number };
}

/** Missing means null, undefined, or a blank or whitespace-only string. */
export function isMissing(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return typeof value === 'string' && (value.length === 0 || value.trim().length === 0);
}

const hasOwn = Object.prototype.hasOwnProperty;

export function scanField(rows: readonly Row[], name: string): Scan {
  const count = rows.length;
  const values = new Array<unknown>(count);
  const present: number[] = [];
  const seen = new Set<unknown>();
  const stored = { number: 0, string: 0, boolean: 0, other: 0 };
  // A field called "constructor" must not read Object.prototype on rows that lack it.
  const inherited = name in Object.prototype;
  for (let index = 0; index < count; index += 1) {
    const row = rows[index] as Row;
    const value: unknown = inherited && !hasOwn.call(row, name) ? undefined : row[name];
    values[index] = value;
    if (isMissing(value)) continue;
    present.push(index);
    seen.add(value);
    if (typeof value === 'string') stored.string += 1;
    else if (typeof value === 'number' && Number.isFinite(value)) stored.number += 1;
    else if (typeof value === 'boolean') stored.boolean += 1;
    else stored.other += 1;
  }
  return { name, values, present, missing: count - present.length, distinct: seen.size, stored };
}

/** How the values are stored, before any interpretation. */
export function storedType(scan: Scan): PhysicalType {
  const { number, string, boolean, other } = scan.stored;
  if (number + string + boolean + other === 0) return 'empty';
  if (other === 0) {
    if (string === 0 && boolean === 0) return 'number';
    if (number === 0 && boolean === 0) return 'string';
    if (number === 0 && string === 0) return 'boolean';
  }
  return 'mixed';
}

/** Up to `size` evenly spaced positions in 0..count-1, always including both ends. */
export function evenlySpaced(count: number, size: number = PROFILE_SAMPLE_SIZE): number[] {
  if (count <= size) return Array.from({ length: count }, (_, index) => index);
  const positions = new Array<number>(size);
  const step = (count - 1) / (size - 1);
  for (let index = 0; index < size; index += 1) positions[index] = Math.round(index * step);
  positions[size - 1] = count - 1;
  return positions;
}

/**
 * The rows a suggestion is based on: the non-missing values among the evenly spaced
 * snapshot sample. A sparse field whose sampled rows are all missing is sampled
 * across the rows that do hold a value instead.
 */
export function sampleOf(scan: Scan, snapshotSample: readonly number[]): number[] {
  const rows = snapshotSample.filter((row) => !isMissing(scan.values[row]));
  if (rows.length > 0 || scan.present.length === 0) return rows;
  return evenlySpaced(scan.present.length).map((position) => scan.present[position] as number);
}
