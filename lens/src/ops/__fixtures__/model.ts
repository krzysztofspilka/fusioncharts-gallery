/**
 * Test-only DataModel builder. It stands in for src/profile so the operations can be
 * tested on their own: roles come from the declarations a test passes, with a small
 * fallback (numbers are measures, ISO dates are time, other text is a dimension).
 */
import { Decimal } from '../../core/decimal';
import { parseTime } from '../../core/time';
import type {
  Column, DataModel, DatasetOptions, DateFormat, FieldProfile, FieldRole, Row, SourceRef, TimeGrain,
} from '../../types';

export interface BuildOptions {
  rows: readonly Row[];
  dataset?: DatasetOptions;
  revision?: number;
  origin?: 'rows' | 'chart';
  /** Fields the profiler would hide (identifiers, likely-sensitive values). */
  hidden?: readonly string[];
  /** Fields the profiler could not validate: no column, usable false. */
  unusable?: readonly string[];
  labels?: Readonly<Record<string, string>>;
  /** What the profiler would report: the one column it recognized as currency codes. */
  inferredCurrencyField?: string;
}

const SNIFFED: readonly DateFormat[] = ['YYYY-MM-DD', 'YYYY-MM', 'iso-instant'];

const isMissing = (value: unknown): boolean =>
  value === null || value === undefined || (typeof value === 'string' && value.trim() === '');

function sentenceCase(name: string): string {
  const words = name.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function sniffFormat(values: readonly unknown[]): DateFormat | null {
  const present = values.filter((value) => !isMissing(value));
  if (present.length === 0) return null;
  return SNIFFED.find((format) => present.every((value) => parseTime(value, format) !== null)) ?? null;
}

export function buildModel(options: BuildOptions): DataModel {
  const { rows } = options;
  const dataset = options.dataset ?? {};
  const revision = options.revision ?? 1;
  const origin = options.origin ?? 'rows';
  const hidden = new Set(options.hidden ?? []);
  const unusable = new Set(options.unusable ?? []);

  const fieldOrder: string[] = [];
  for (const row of rows) for (const name of Object.keys(row)) if (!fieldOrder.includes(name)) fieldOrder.push(name);

  const fields: Record<string, FieldProfile> = {};
  const columns: Record<string, Column> = {};

  for (const name of fieldOrder) {
    const spec = dataset.fields?.[name];
    const raw = rows.map((row) => row[name]);
    const present = raw.filter((value) => !isMissing(value));
    const format = spec?.format ?? sniffFormat(raw);
    let role: FieldRole | null;
    if (spec) role = spec.role;
    else if (present.length === 0) role = null;
    else if (present.every((value) => typeof value === 'number')) role = 'measure';
    else if (format) role = 'time';
    else role = 'dimension';

    const profile: FieldProfile = {
      name,
      label: options.labels?.[name] ?? spec?.label ?? sentenceCase(name),
      type: role === 'measure' ? 'number' : role === 'time' ? 'date' : present.length === 0 ? 'empty' : 'string',
      role,
      status: spec ? 'confirmed' : 'inferred',
      source: spec ? 'host' : 'inferred',
      evidence: [],
      usable: false,
      hidden: hidden.has(name) || role === 'id',
      counts: { valid: present.length, missing: raw.length - present.length, invalid: 0, distinct: new Set(present.map(String)).size },
    };

    if (!unusable.has(name) && role !== null && present.length > 0) {
      if (role === 'measure') {
        const isRate = spec?.unit === '%';
        const fraction = isRate && spec?.percentScale === 'fraction';
        const values = raw.map((value) => {
          if (isMissing(value)) return null;
          const parsed = Decimal.parse(value);
          if (parsed === null) throw new Error(`fixture: ${name} holds a non-numeric value ${String(value)}`);
          return fraction ? parsed.shift(2) : parsed;
        });
        columns[name] = { kind: 'measure', values };
        profile.usable = true;
        profile.measure = {
          isRate,
          aggregation: isRate ? 'none' : (spec?.aggregation ?? 'none'),
          ...(spec?.unit !== undefined ? { unit: spec.unit } : {}),
          ...(spec?.unit !== undefined && /^[A-Z]{3}$/.test(spec.unit) ? { currency: spec.unit } : {}),
          ...(spec?.percentScale !== undefined ? { percentScale: spec.percentScale } : {}),
        };
      } else if (role === 'time') {
        if (!format) throw new Error(`fixture: ${name} has no recognizable date format`);
        let grain: TimeGrain = 'day';
        const keys = raw.map((value) => {
          if (isMissing(value)) return null;
          const parsed = parseTime(value, format);
          if (parsed === null) throw new Error(`fixture: ${name} holds an invalid date ${String(value)}`);
          grain = parsed.grain;
          return parsed.key;
        });
        columns[name] = { kind: 'time', keys, grain };
        profile.usable = true;
        profile.time = { format, grain };
      } else if (role === 'dimension') {
        columns[name] = { kind: 'dimension', values: raw.map((value) => (isMissing(value) ? null : String(value))) };
        profile.usable = true;
        // Host declarations only: values that are versions of the same figures.
        if (spec?.additive === false) profile.additive = false;
      }
    }
    fields[name] = profile;
  }

  // A declared currency field is exposed as a dimension column whatever its role.
  for (const spec of Object.values(dataset.fields ?? {})) {
    const name = spec.currencyField;
    if (name === undefined || columns[name] || !fieldOrder.includes(name) || unusable.has(name)) continue;
    columns[name] = { kind: 'dimension', values: rows.map((row) => (isMissing(row[name]) ? null : String(row[name]))) };
  }

  let rowKey: DataModel['rowKey'] = null;
  if (dataset.rowKey) {
    const seen = new Set(rows.map((row) => JSON.stringify(dataset.rowKey?.map((name) => row[name] ?? null))));
    rowKey = { fields: [...dataset.rowKey], unique: seen.size === rows.length };
  }

  const refs: SourceRef[] = rows.map((row, index) =>
    origin === 'chart'
      ? {
          kind: 'point', revision, row: index, seriesIndex: 0, categoryIndex: index,
          ...(typeof row.series === 'string' ? { series: row.series } : {}),
          ...(typeof row.category === 'string' ? { category: row.category } : {}),
        }
      : { kind: 'row', revision, row: index },
  );

  return {
    revision,
    origin,
    rowCount: rows.length,
    fieldOrder,
    fields,
    columns,
    refs,
    dataset,
    rowKey,
    ...(options.inferredCurrencyField !== undefined ? { inferredCurrencyField: options.inferredCurrencyField } : {}),
    view: { kind: 'table', reason: 'fixture' },
    diagnostics: [],
  };
}

// ───────── The specification's fixtures ─────────

/** "Revenue by region": the dataset declaration from the specification. */
export const REVENUE_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

/** The four acceptance rows, in the specification's order. */
export const REVENUE_ROWS: readonly Row[] = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

/** A copy of the revenue declaration with some parts replaced. */
export function revenueDataset(overrides: Partial<DatasetOptions> = {}): DatasetOptions {
  return { ...REVENUE_DATASET, ...overrides };
}

/** The two ticket rows from the installation example: no declarations at all. */
export const TICKET_ROWS: readonly Row[] = [
  { date: '2026-03-02', tickets: 35 },
  { date: '2026-03-09', tickets: 42 },
];
