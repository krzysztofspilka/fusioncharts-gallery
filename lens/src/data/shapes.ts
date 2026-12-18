/**
 * The shapes data arrives in, as rows.
 *
 *   rows       [{ month: "2026-03", revenue: 105000 }, …]
 *   matrix     [["month", "revenue"], ["2026-03", 105000], …]   (a header row, then values)
 *   columnar   { month: ["2026-02", "2026-03"], revenue: [120000, 105000] }
 *   SQL        { columns: [{ name, type? }], rows: [[…]] }          generic, Trino (data), ClickHouse (meta, data)
 *              { fields: [{ name }], rows: [{…}] | [[…]] }           node-postgres
 *              { schema: { fields }, rows: [{ f: [{ v }] }] }         BigQuery REST
 *              { resultSetMetaData: { rowType }, data: [[…]] }        Snowflake SQL API
 *              { manifest: { schema: { columns } }, result: { data_array } }   Databricks SQL
 *   envelope   { status: "ok", data: <one of the above> }            one property holds the data
 *
 * Typed SQL values are converted exactly: numbers stay decimal strings, epoch dates and
 * timestamps become ISO dates and instants. Nested values (records, arrays, variants) are
 * not flat, so their fields are left out and reported.
 */
import { MAX_FIELDS, MAX_ROWS } from '../core/limits';
import type { Diagnostic } from '../types';
import { tableFromGrid, tableFromRecords } from './grid';
import { DataFailure, fail } from './outcome';
import type { Outcome } from './outcome';
import {
  canonicalNumber, clockFromSeconds, dateFromEpochDays, instantFromMicroseconds, instantFromSeconds, isRecord, keysOf,
  plainValue, scaledInteger,
} from './values';

type Kind =
  | 'any' | 'number' | 'boolean' | 'nested'
  | 'epoch-days' | 'epoch-seconds' | 'epoch-micros' | 'bq-timestamp' | 'local-seconds' | 'zoned-seconds' | 'clock-seconds';

interface Column {
  name: string;
  kind: Kind;
}

const MAX_DEPTH = 3;

function text(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'bigint') return value.toString();
  return null;
}

/** "2026-03-01T10:30:00" from seconds since the epoch, for a timestamp without a time zone. */
function localFromSeconds(value: string): string | null {
  const instant = instantFromSeconds(value);
  if (instant === null) return null;
  return instant.endsWith('.000Z') ? instant.slice(0, 19) : instant.slice(0, 23);
}

function clockFrom(value: string): string | null {
  const canonical = canonicalNumber(value, { exponent: true });
  if (canonical === null || canonical.startsWith('-')) return null;
  const ms = scaledInteger(canonical, 3);
  if (ms >= 86_400_000n) return null;
  return clockFromSeconds(ms / 1000n, ms % 1000n);
}

function convert(value: unknown, kind: Kind): unknown {
  if (value === null || value === undefined) return null;
  switch (kind) {
    case 'number': {
      if (typeof value === 'number' || typeof value === 'boolean') return value;
      const written = text(value);
      return written === null ? plainValue(value) : (canonicalNumber(written, { exponent: true }) ?? written);
    }
    case 'boolean': {
      if (typeof value === 'string') {
        const lower = value.trim().toLowerCase();
        if (lower === 'true') return true;
        if (lower === 'false') return false;
      }
      return plainValue(value);
    }
    case 'epoch-days': {
      const written = text(value);
      const canonical = written === null ? null : canonicalNumber(written);
      return canonical !== null && !canonical.includes('.') ? (dateFromEpochDays(Number(canonical)) ?? written) : plainValue(value);
    }
    case 'epoch-seconds':
    case 'local-seconds':
    case 'zoned-seconds': {
      const written = text(value);
      if (written === null) return plainValue(value);
      // TIMESTAMP_TZ: "<seconds> <offset in minutes + 1440>"; the seconds are UTC.
      const seconds = kind === 'zoned-seconds' ? (written.trim().split(/\s+/)[0] ?? '') : written;
      return (kind === 'local-seconds' ? localFromSeconds(seconds) : instantFromSeconds(seconds)) ?? written;
    }
    case 'epoch-micros': {
      const written = text(value);
      return written === null ? plainValue(value) : (instantFromMicroseconds(written) ?? written);
    }
    case 'bq-timestamp': {
      const written = text(value);
      if (written === null) return plainValue(value);
      const micros = /^-?\d{15,}$/.test(written.trim());
      return (micros ? instantFromMicroseconds(written) : instantFromSeconds(written)) ?? written;
    }
    case 'clock-seconds': {
      const written = text(value);
      return written === null ? plainValue(value) : (clockFrom(written) ?? written);
    }
    default:
      return plainValue(value);
  }
}

/** Fields that are not flat are left out, with one note naming them. */
function dropNested(columns: Column[], source: string, diagnostics: Diagnostic[]): number[] {
  const nested = columns.filter((column) => column.kind === 'nested').map((column) => `"${column.name}"`);
  if (nested.length > 0) {
    diagnostics.push({
      code: 'data-nested-field',
      severity: 'info',
      message: `${nested.length === 1 ? 'Field' : 'Fields'} ${nested.join(', ')} in the ${source} ${nested.length === 1 ? 'holds' : 'hold'} nested values (records or arrays), so ${nested.length === 1 ? 'it was' : 'they were'} left out.`,
    });
  }
  return columns.flatMap((column, index) => (column.kind === 'nested' ? [] : [index]));
}

function partial(source: string, shown: number, total: number, diagnostics: Diagnostic[]): number | undefined {
  if (!(total > shown)) return undefined;
  diagnostics.push({
    code: 'data-partial-result',
    severity: 'warning',
    message: `The ${source} holds ${total.toLocaleString('en-US')} rows and this response carries ${shown.toLocaleString('en-US')} of them. Lens analyses only the rows it was given; fetch every page and pass them together for the full result.`,
  });
  return total;
}

/** Positional rows under a list of columns. */
function positional(
  columns: Column[],
  rows: readonly unknown[],
  source: string,
  cell: (row: unknown, index: number) => unknown,
  extra: { diagnostics?: Diagnostic[]; total?: number } = {},
): Outcome {
  const diagnostics = [...(extra.diagnostics ?? [])];
  const kept = dropNested(columns, source, diagnostics);
  if (kept.length > MAX_FIELDS || rows.length > MAX_ROWS) return { kind: 'oversize', rows: rows.length, fields: kept.length };
  const grid = rows.map((row, rowIndex) =>
    kept.map((index) => {
      const column = columns[index] as Column;
      try {
        return convert(cell(row, index), column.kind);
      } catch (error) {
        if (error instanceof DataFailure) throw error;
        return fail('unsupported', `Row ${rowIndex + 1} of the ${source} could not be read.`);
      }
    }),
  );
  return tableFromGrid(
    kept.map((index) => (columns[index] as Column).name),
    grid,
    grid.length,
    { text: false, diagnostics, ...(extra.total !== undefined ? { total: extra.total } : {}) },
  );
}

function arrayCell(source: string, width: number) {
  return (row: unknown, index: number): unknown => {
    if (!Array.isArray(row)) fail('unsupported', `The ${source} has a row that is not a list of values.`);
    if (row.length !== width) fail('unsupported', `The ${source} has a row with ${row.length} values for ${width} columns.`);
    return row[index];
  };
}

const nameOf = (entry: unknown): string | null => {
  if (typeof entry === 'string') return entry;
  if (isRecord(entry) && typeof entry.name === 'string') return entry.name;
  return null;
};

function genericKind(type: unknown): Kind {
  if (typeof type !== 'string') return 'any';
  if (/^(array|map|struct|record|row|object|variant|tuple|nested)\b/i.test(type.trim())) return 'nested';
  if (/bool/i.test(type)) return 'boolean';
  if (/(int|num|dec|float|double|real|money|serial)/i.test(type)) return 'number';
  return 'any';
}

// ───────── The SQL results ─────────

function bigQuery(value: Record<string, unknown>): Outcome | null {
  const schema = value.schema;
  if (!isRecord(schema) || !Array.isArray(schema.fields)) return null;
  const columns: Column[] = schema.fields.map((field: unknown) => {
    const name = nameOf(field);
    if (name === null) fail('unsupported', 'The BigQuery result has a field without a name.');
    const record = field as Record<string, unknown>;
    const type = String(record.type ?? '').toUpperCase();
    const mode = String(record.mode ?? '').toUpperCase();
    let kind: Kind = 'any';
    if (mode === 'REPEATED' || type === 'RECORD' || type === 'STRUCT' || type === 'RANGE') kind = 'nested';
    else if (['INTEGER', 'INT64', 'NUMERIC', 'BIGNUMERIC', 'FLOAT', 'FLOAT64'].includes(type)) kind = 'number';
    else if (type === 'BOOLEAN' || type === 'BOOL') kind = 'boolean';
    else if (type === 'TIMESTAMP') kind = 'bq-timestamp';
    return { name: name as string, kind };
  });
  const rows = value.rows === undefined ? [] : value.rows;
  if (!Array.isArray(rows)) fail('unsupported', 'The BigQuery result has rows that are not a list.');
  const diagnostics: Diagnostic[] = [];
  const total = partial('BigQuery result', rows.length, Number(value.totalRows), diagnostics);
  return positional(columns, rows, 'BigQuery result', (row, index) => {
    const cells = isRecord(row) ? row.f : undefined;
    if (!Array.isArray(cells) || cells.length !== columns.length) fail('unsupported', 'The BigQuery result has a row that does not match its schema.');
    const cell = cells[index];
    return isRecord(cell) ? cell.v : null;
  }, { diagnostics, total });
}

const SNOWFLAKE_KINDS: Readonly<Record<string, Kind>> = {
  fixed: 'number', real: 'number', number: 'number', decimal: 'number', float: 'number', boolean: 'boolean',
  date: 'epoch-days', time: 'clock-seconds', timestamp_ltz: 'epoch-seconds', timestamp_tz: 'zoned-seconds',
  timestamp_ntz: 'local-seconds', variant: 'nested', object: 'nested', array: 'nested', map: 'nested',
};

function snowflake(value: Record<string, unknown>): Outcome | null {
  const meta = value.resultSetMetaData;
  if (!isRecord(meta) || !Array.isArray(meta.rowType)) return null;
  const columns: Column[] = meta.rowType.map((entry: unknown) => {
    const name = nameOf(entry);
    if (name === null) fail('unsupported', 'The Snowflake result has a column without a name.');
    const type = String((entry as Record<string, unknown>).type ?? '').toLowerCase();
    return { name: name as string, kind: SNOWFLAKE_KINDS[type] ?? 'any' };
  });
  const data = value.data;
  if (!Array.isArray(data)) {
    fail('unsupported', 'The Snowflake result carries no data array. Request the jsonv2 result format.');
  }
  const diagnostics: Diagnostic[] = [];
  const total = partial('Snowflake result', data.length, Number(meta.numRows), diagnostics);
  return positional(columns, data, 'Snowflake result', arrayCell('Snowflake result', columns.length), { diagnostics, total });
}

function databricks(value: Record<string, unknown>): Outcome | null {
  const manifest = value.manifest;
  const schema = isRecord(manifest) ? manifest.schema : undefined;
  if (!isRecord(schema) || !Array.isArray(schema.columns)) return null;
  const columns: Column[] = schema.columns.map((entry: unknown) => {
    const name = nameOf(entry);
    if (name === null) fail('unsupported', 'The Databricks result has a column without a name.');
    const record = entry as Record<string, unknown>;
    return { name: name as string, kind: genericKind(record.type_name ?? record.type_text) };
  });
  const result = value.result;
  const data = isRecord(result) && Array.isArray(result.data_array) ? result.data_array : [];
  const diagnostics: Diagnostic[] = [];
  const total = partial('Databricks result', data.length, Number(isRecord(manifest) ? manifest.total_row_count : NaN), diagnostics);
  return positional(columns, data, 'Databricks result', arrayCell('Databricks result', columns.length), { diagnostics, total });
}

function postgres(value: Record<string, unknown>): Outcome | null {
  const { fields, rows } = value;
  if (!Array.isArray(fields) || !Array.isArray(rows) || fields.length === 0) return null;
  if (!fields.every((field) => isRecord(field) && typeof field.name === 'string')) return null;
  const columns: Column[] = fields.map((field) => ({ name: (field as { name: string }).name, kind: 'any' }));
  if (rows.every((row) => Array.isArray(row))) {
    return positional(columns, rows, 'query result', arrayCell('query result', columns.length));
  }
  return tableFromRecords(rows, { order: columns.map((column) => column.name) });
}

function generic(value: Record<string, unknown>): Outcome | null {
  const list = Array.isArray(value.columns) ? value.columns : Array.isArray(value.meta) ? value.meta : null;
  const rows = Array.isArray(value.rows) ? value.rows : Array.isArray(value.data) ? value.data : null;
  if (!list || !rows || list.length === 0) return null;
  const names = list.map(nameOf);
  if (names.some((name) => name === null)) return null;
  // A columnar object whose fields happen to be called "columns" and "rows" is not a query result.
  if (!rows.every((row) => Array.isArray(row) || isRecord(row))) return null;
  const columns: Column[] = list.map((entry, index) => ({
    name: names[index] as string,
    kind: isRecord(entry) ? genericKind(entry.type ?? entry.dataType ?? entry.data_type) : 'any',
  }));
  if (rows.every((row) => Array.isArray(row))) {
    return positional(columns, rows, 'query result', arrayCell('query result', columns.length));
  }
  return tableFromRecords(rows, { order: columns.map((column) => column.name) });
}

// ───────── Rows, matrices, columns, envelopes ─────────

/** An array of arrays whose first array is all text: a header row, then values. */
export function isMatrix(value: readonly unknown[]): boolean {
  if (value.length === 0) return false;
  const [head] = value;
  return (
    Array.isArray(head) && head.length > 0 && head.every((cell) => typeof cell === 'string') &&
    value.every((row) => Array.isArray(row))
  );
}

function matrix(value: readonly unknown[]): Outcome {
  const [head, ...rows] = value as unknown[][];
  const width = (head as unknown[]).length;
  if (width > MAX_FIELDS || rows.length > MAX_ROWS) return { kind: 'oversize', rows: rows.length, fields: width };
  rows.forEach((row) => {
    if (row.length > width && row.slice(width).some((cell) => cell !== null && cell !== undefined && cell !== '')) {
      fail('unsupported', `A row has ${row.length} values but the header row names ${width} fields.`);
    }
  });
  return tableFromGrid(head as unknown[], rows.map((row) => row.map(plainValue)), rows.length, { text: false });
}

function columnar(value: Record<string, unknown>): Outcome | null {
  const keys = keysOf(value);
  if (keys.length === 0) return null;
  const arrays = keys.map((key) => value[key]);
  if (!arrays.every((entry) => Array.isArray(entry))) return null;
  const lists = arrays as unknown[][];
  if (lists.some((list) => list.some((cell) => isRecord(cell) || Array.isArray(cell)))) return null;
  const length = (lists[0] as unknown[]).length;
  if (keys.length > MAX_FIELDS || lists.some((list) => list.length > MAX_ROWS)) {
    return { kind: 'oversize', rows: Math.max(...lists.map((list) => list.length)), fields: keys.length };
  }
  const uneven = lists.findIndex((list) => list.length !== length);
  if (uneven >= 0) {
    fail('unsupported', `The columns have different lengths: "${keys[0]}" has ${length} values and "${keys[uneven]}" has ${(lists[uneven] as unknown[]).length}.`, {
      hint: 'Every column of a columnar source needs one value per row.',
    });
  }
  const rows = Array.from({ length }, (_, index) => lists.map((list) => plainValue(list[index])));
  return tableFromGrid(keys, rows, length, { text: false });
}

function envelope(value: Record<string, unknown>, depth: number): Outcome | null {
  const keys = keysOf(value);
  const nested = keys.filter((key) => Array.isArray(value[key]) || isRecord(value[key]));
  let chosen = nested.length === 1 ? nested[0] : undefined;
  if (chosen === undefined) {
    const withRecords = nested.filter((key) => {
      const entry = value[key];
      return Array.isArray(entry) && entry.length > 0 && entry.every((row) => isRecord(row));
    });
    if (withRecords.length === 1) chosen = withRecords[0];
  }
  if (chosen === undefined) return null;
  const inner = normalizeData(value[chosen], depth + 1);
  if (inner.kind === 'table') {
    inner.table.diagnostics.push({ code: 'data-envelope', severity: 'info', message: `The rows were read from the "${chosen}" property of the data.` });
  }
  return inner;
}

const UNSUPPORTED_SHAPE =
  'Lens reads rows (an array of objects), columns ({ field: [values] }), a header row followed by rows of values, or a SQL query result. This data is none of those.';

/**
 * Data that is already in memory (a value the host passed, or parsed JSON) as rows.
 * Throws a DataFailure for a shape Lens does not read.
 */
export function normalizeData(value: unknown, depth = 0): Outcome {
  if (depth > MAX_DEPTH) fail('unsupported', UNSUPPORTED_SHAPE);
  if (Array.isArray(value)) {
    if (value.length === 0) return { kind: 'table', table: { fields: [], rows: [], diagnostics: [] } };
    if (isMatrix(value)) return matrix(value);
    if (value.some((row) => isRecord(row))) return tableFromRecords(value);
    return fail('unsupported', 'The data is a list of single values, not of rows. Lens needs one object per row, or a header row followed by rows of values.');
  }
  if (!isRecord(value)) return fail('unsupported', UNSUPPORTED_SHAPE);
  return (
    snowflake(value) ?? bigQuery(value) ?? databricks(value) ?? postgres(value) ?? generic(value) ?? columnar(value) ??
    envelope(value, depth) ?? fail('unsupported', UNSUPPORTED_SHAPE)
  );
}
