/**
 * Reading FusionCharts JSON the way FusionCharts itself reads it.
 *
 * Nothing here writes: `getJSONData()` returns the chart's own live data object
 * (checked in 4.2.3), so every helper only reads from what it is given.
 */
import { isCanonicalNumericString } from '../core/decimal';
import { isRecord } from './fc-types';

/**
 * An attribute by its lower-case name. FusionCharts lower-cases attribute names when
 * data is set, so the exact lookup is the normal path; the scan covers a build that
 * does not.
 */
export function attr(source: unknown, name: string): unknown {
  if (!isRecord(source)) return undefined;
  const exact = source[name];
  if (exact !== undefined) return exact;
  for (const key of Object.keys(source)) {
    if (key !== name && key.toLowerCase() === name) return source[key];
  }
  return undefined;
}

/** FusionCharts' `pluckNumber`: the first argument that is set and numeric. */
export function pluckNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (!value && value !== false && value !== 0) continue;
    const numeric = Number(value);
    if (Number.isNaN(numeric)) continue;
    return numeric;
  }
  return undefined;
}

/** FusionCharts' "is this attribute set": anything truthy, plus `false` and `0`. */
function isSet(value: unknown): boolean {
  return Boolean(value) || value === false || value === 0;
}

const LINE_BREAK = /\s*(?:\{br\}|<br\s*\/?>)\s*/gi;

/**
 * Display text for a label, caption or axis name: a string, with FusionCharts line
 * breaks turned into spaces. Null when there is nothing to show.
 */
export function cleanText(value: unknown): string | null {
  let text: string;
  if (typeof value === 'string') text = value;
  else if (typeof value === 'number' && Number.isFinite(value)) text = String(value);
  else if (typeof value === 'boolean') text = String(value);
  else return null;
  text = text.replace(LINE_BREAK, ' ').trim();
  return text === '' ? null : text;
}

/**
 * yes        every part of FusionCharts treats the entry as a vertical line
 * no         every part treats it as a data point or category
 * ambiguous  the category axis drops it (it tests for any truthy value) while the
 *            single-series data reader keeps it (it tests for true, 1, "1", "true")
 */
export type VlineVerdict = 'yes' | 'no' | 'ambiguous';

export function vlineVerdict(entry: unknown): VlineVerdict {
  const flag = attr(entry, 'vline');
  if (flag === true || flag === 1 || flag === '1' || flag === 'true') return 'yes';
  return flag ? 'ambiguous' : 'no';
}

/** The chart-level separators FusionCharts strips from input values before parsing them. */
export interface InputSeparators {
  thousand: string | null;
  decimal: string | null;
}

export function inputSeparators(chartAttributes: unknown): InputSeparators {
  const pick = (name: string): string | null => {
    const value = attr(chartAttributes, name);
    return isSet(value) ? String(value) : null;
  };
  return { thousand: pick('inthousandseparator'), decimal: pick('indecimalseparator') };
}

export type ValueNote =
  /** Read exactly as written. */
  | 'exact'
  /** No value: absent, null or an empty string. */
  | 'missing'
  /** Something that FusionCharts cannot plot (text, a boolean, NaN): drawn as a gap. */
  | 'not-numeric'
  /** Text such as "12px" or "1,234": FusionCharts plots the leading number only. */
  | 'leading-number';

export interface ReadValue {
  value: number | string | null;
  note: ValueNote;
}

/**
 * One plotted value. FusionCharts plots `parseFloat(String(value))` after removing the
 * chart's input separators, and draws a gap when that is not finite. This returns what
 * is plotted:
 *   - a finite number stays a number;
 *   - a canonical numeric string stays a string, so the profiler keeps its exact digits;
 *   - other text that parses becomes the number FusionCharts plots;
 *   - everything else is null.
 */
export function readValue(raw: unknown, separators: InputSeparators): ReadValue {
  if (raw === undefined || raw === null || raw === '') return { value: null, note: 'missing' };
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? { value: raw, note: 'exact' } : { value: null, note: 'not-numeric' };
  }
  if (typeof raw !== 'string') return { value: null, note: 'not-numeric' };

  let text = raw;
  if (separators.thousand !== null) text = text.split(separators.thousand).join('');
  if (separators.decimal !== null) {
    const at = text.indexOf(separators.decimal);
    if (at >= 0) text = `${text.slice(0, at)}.${text.slice(at + separators.decimal.length)}`;
  }
  if (isCanonicalNumericString(text)) return { value: text, note: 'exact' };

  const plotted = Number.parseFloat(text);
  if (!Number.isFinite(plotted)) {
    return { value: null, note: text.trim() === '' ? 'missing' : 'not-numeric' };
  }
  // "1e3", " 7 " or "+5" are whole numbers in another spelling; "12px" is not.
  const whole = text.trim() === '' ? Number.NaN : Number(text);
  return { value: plotted, note: whole === plotted ? 'exact' : 'leading-number' };
}
