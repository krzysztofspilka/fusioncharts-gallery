/**
 * From parsed cells to rows: field names, missing values, limits, and numbers written as
 * text.
 *
 * Text from a CSV or TSV follows the rule Lens applies to an HTML table: a column becomes
 * numbers only as a whole, and only when every cell reads one way. "1,234" alone could be
 * one thousand two hundred thirty-four or one point two three four, so it stays text and
 * the profiler asks for a mapping, unless the host states the source's locale.
 */
import { MAX_FIELDS, MAX_ROWS } from '../core/limits';
import { conventionFor, decideColumn } from '../table/numbers';
import type { Declined, NumberConvention } from '../table/numbers';
import type { Diagnostic, FieldHint } from '../types';
import type { DataTable, Outcome } from './outcome';
import { canonicalNumber, isRecord, keysOf, plainValue, rowOf, uniqueNames } from './values';

export interface TextColumns {
  /** A BCP 47 tag whose number format the text uses ("de-DE"), when the host states one. */
  locale?: string;
}

function declinedDiagnostic(field: string, why: Declined, locale: string | undefined): Diagnostic {
  const column = `Column "${field}"`;
  const fix = locale
    ? 'Supply plain numbers such as 1234.5 to have it read as numbers.'
    : 'State the number format with the source\'s locale option (for example locale: "de-DE"), or supply plain numbers such as 1234.5.';
  switch (why) {
    case 'ambiguous':
      return {
        code: 'data-column-ambiguous',
        severity: 'warning',
        field,
        message: `${column} holds numbers that can be read two ways (a separator followed by three digits is either a decimal or a thousands separator), so it was left as text. ${fix}`,
      };
    case 'other-format':
      return {
        code: 'data-column-other-format',
        severity: 'warning',
        field,
        message: `${column} holds numbers that do not follow the number format of the stated locale${locale ? ` (${locale})` : ''}, so it was left as text. ${fix}`,
      };
    case 'inconsistent-unit':
      return {
        code: 'data-column-unit-inconsistent',
        severity: 'info',
        field,
        message: `${column} mixes values with and without a currency or percent sign, or uses more than one currency, so it was left as text.`,
      };
    default:
      return {
        code: 'data-column-mixed',
        severity: 'info',
        field,
        message: `${column} holds some values that read as numbers and some that do not, so it was left as text.`,
      };
  }
}

function unitHint(currency: string | null, percent: boolean, formatted: boolean): FieldHint {
  if (percent) return { type: 'number', unit: '%', percentScale: 'percent' };
  if (currency !== null) return { type: 'number', unit: currency };
  return formatted ? { type: 'number' } : {};
}

/** One text column, decided as a whole. */
function textColumn(
  cells: readonly string[],
  field: string,
  convention: NumberConvention | null,
  locale: string | undefined,
  diagnostics: Diagnostic[],
): { values: unknown[]; hint?: FieldHint } {
  const values: unknown[] = cells.map((cell) => (cell.trim() === '' ? null : cell));
  const present: number[] = [];
  values.forEach((value, index) => {
    if (value !== null) present.push(index);
  });
  if (present.length === 0) return { values };
  const plain = present.map((index) => canonicalNumber(cells[index] as string));
  if (plain.every((value) => value !== null)) {
    present.forEach((index, at) => {
      values[index] = plain[at];
    });
    return { values };
  }
  const decision = decideColumn(present.map((index) => cells[index] as string), convention);
  if (decision.kind === 'declined') {
    diagnostics.push(declinedDiagnostic(field, decision.why, locale));
    return { values };
  }
  if (decision.kind === 'text') return { values };
  present.forEach((index, at) => {
    values[index] = decision.canonical[at];
  });
  const hint = unitHint(decision.currency, decision.percent, decision.formatted);
  return Object.keys(hint).length > 0 ? { values, hint } : { values };
}

/**
 * A header and rows of cells as a table. `text` cells are strings from a delimited file
 * and are decided column by column; other cells are already typed (a spreadsheet's numbers,
 * dates and booleans) and are kept, with blank strings as missing.
 */
export function tableFromGrid(
  header: readonly unknown[],
  rows: readonly (readonly unknown[])[],
  count: number,
  options: { text: boolean; locale?: string; diagnostics?: Diagnostic[]; hints?: Record<string, FieldHint>; total?: number },
): Outcome {
  if (header.length > MAX_FIELDS || count > MAX_ROWS) return { kind: 'oversize', rows: count, fields: header.length };
  const fields = uniqueNames(header);
  const diagnostics = [...(options.diagnostics ?? [])];
  const hints: Record<string, FieldHint> = { ...options.hints };
  const columns: unknown[][] = fields.map((field, column) => {
    const cells = rows.map((row) => row[column]);
    if (!options.text) {
      return cells.map((cell) => (cell === undefined || (typeof cell === 'string' && cell.trim() === '') ? null : cell));
    }
    let convention: NumberConvention | null = null;
    if (options.locale !== undefined) convention = conventionFor(options.locale);
    const decided = textColumn(cells.map((cell) => (typeof cell === 'string' ? cell : '')), field, convention, options.locale, diagnostics);
    if (decided.hint) hints[field] = decided.hint;
    return decided.values;
  });
  const table: DataTable = {
    fields,
    rows: rows.map((_, index) => rowOf(fields, (column) => columns[column]?.[index] ?? null)),
    diagnostics,
  };
  if (Object.keys(hints).length > 0) table.hints = hints;
  if (options.total !== undefined) table.total = options.total;
  return { kind: 'table', table };
}

/** The value of an own property, without reaching a prototype through "__proto__". */
function own(record: object, key: string): unknown {
  if (key === '__proto__') return Object.getOwnPropertyDescriptor(record, key)?.value;
  return (record as Record<string, unknown>)[key];
}

/**
 * Records (one object per row) as a table. Fields are the keys in first-seen order. Stops
 * as soon as there are more fields than Lens analyses.
 */
export function tableFromRecords(
  records: readonly unknown[],
  options: { count?: number; order?: readonly string[]; diagnostics?: Diagnostic[]; total?: number } = {},
): Outcome {
  const count = options.count ?? records.length;
  const keys: string[] = [...(options.order ?? [])];
  const seen = new Set<string>(keys);
  for (const record of records) {
    if (!isRecord(record)) continue;
    for (const key of keysOf(record)) {
      if (seen.has(key)) continue;
      seen.add(key);
      keys.push(key);
      if (keys.length > MAX_FIELDS) return { kind: 'oversize', rows: count, fields: keys.length };
    }
  }
  if (keys.length > MAX_FIELDS || count > MAX_ROWS) return { kind: 'oversize', rows: count, fields: keys.length };
  const fields = uniqueNames(keys, { trim: false });
  let rejected = 0;
  const rows = records.map((record) => {
    if (!isRecord(record)) {
      rejected += 1;
      return rowOf(fields, () => null);
    }
    return rowOf(fields, (index) => {
      const key = keys[index] as string;
      return Object.prototype.hasOwnProperty.call(record, key) ? plainValue(own(record, key)) : null;
    });
  });
  const diagnostics = [...(options.diagnostics ?? [])];
  if (rejected > 0) {
    diagnostics.push({
      code: 'row-not-object',
      severity: 'warning',
      message: `${rejected} of ${records.length} rows are not flat objects and were treated as empty.`,
    });
  }
  const table: DataTable = { fields, rows, diagnostics };
  if (options.total !== undefined) table.total = options.total;
  return { kind: 'table', table };
}
