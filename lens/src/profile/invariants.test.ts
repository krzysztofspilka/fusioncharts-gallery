/**
 * Properties that hold for any input: the profiler never throws, never loses a row,
 * never calls a column usable unless every value validated, and never keeps a declaration
 * the data contradicts.
 */
import { describe, expect, it } from 'vitest';
import { BAR_MAX_CATEGORIES, BAR_MIN_CATEGORIES } from '../core/limits';
import type { DataModel, DatasetOptions, FieldHint, FieldSpec } from '../types';
import { chartSnapshot, rowsSnapshot } from './__fixtures__/helpers';
import { profile } from './index';
import { isMissing } from './scan';

/** A small deterministic generator, so a failure can be reproduced from its seed. */
function generator(seed: number): () => number {
  // Spread neighbouring seeds apart, so the first draws of seed 1 and seed 2 are unrelated.
  let state = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

const VALUE_KINDS: ((next: () => number) => unknown)[] = [
  (next) => Math.round(next() * 1000) / 10,
  (next) => Math.floor(next() * 5),
  (next) => String(Math.floor(next() * 500)),
  (next) => `${Math.floor(next() * 28) + 1}`.padStart(2, '0'),
  (next) => `2026-${String(Math.floor(next() * 12) + 1).padStart(2, '0')}`,
  (next) => `2026-03-${String(Math.floor(next() * 28) + 1).padStart(2, '0')}`,
  (next) => `2026-03-02T${String(Math.floor(next() * 24)).padStart(2, '0')}:00:00Z`,
  (next) => `${String(Math.floor(next() * 28) + 1).padStart(2, '0')}/${String(Math.floor(next() * 12) + 1).padStart(2, '0')}/2026`,
  (next) => ['West', 'East', 'North', 'South'][Math.floor(next() * 4)],
  (next) => ['USD', 'EUR'][Math.floor(next() * 2)],
  (next) => next() < 0.5,
  (next) => `${Math.floor(next() * 100) / 10}%`,
  (next) => `$${Math.floor(next() * 5000).toLocaleString('en-US')}`,
  (next) => `Q${Math.floor(next() * 4) + 1}`,
  (next) => `user${Math.floor(next() * 50)}@example.com`,
  () => null,
  () => '  ',
  () => undefined,
  () => Number.NaN,
  () => ({ nested: true }),
  () => 'n/a',
];

const FIELD_NAMES = ['month', 'region', 'revenue', 'order_id', 'email', 'zip', 'rate', 'flag', 'ccy', 'created_at', 'note', 'units'];
const SPECS: FieldSpec[] = [
  { role: 'time', type: 'date', format: 'YYYY-MM' },
  { role: 'time', type: 'date' },
  { role: 'time', type: 'datetime', format: 'iso-instant' },
  { role: 'dimension', type: 'string' },
  { role: 'dimension' },
  { role: 'measure', type: 'number' },
  { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum', currencyField: 'ccy' },
  { role: 'measure', type: 'number', unit: 'cases', aggregation: 'balance', aliases: ['stock', 'cases on hand'] },
  { role: 'dimension', label: 'Declared label', aliases: ['other name'] },
  { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' },
  { role: 'id' },
  { role: 'ignore' },
];
const HINTS: FieldHint[] = [
  { role: 'measure' }, { role: 'dimension' }, { role: 'time' }, { role: 'ignore' }, { role: 'id' },
  { type: 'string' }, { unit: '%' }, { format: 'DD/MM/YYYY' }, { label: 'Label only' }, { role: 'measure', aggregation: 'sum' },
];

interface Case {
  rows: Record<string, unknown>[];
  dataset: DatasetOptions;
  hints: Record<string, FieldHint>;
  session: Record<string, FieldHint>;
}

/** A tidy row set of the kind the first-view table describes: one axis, one measure, a few extras. */
function buildTidyCase(next: () => number): Case {
  const rowCount = 1 + Math.floor(next() * 26);
  const axis = next() < 0.5 ? 'month' : 'region';
  const withId = next() < 0.4;
  const withFlag = next() < 0.3;
  const currency = next() < 0.3 ? (next() < 0.5 ? 'one' : 'mixed') : 'none';
  const gaps = next() < 0.3;
  const rows = Array.from({ length: rowCount }, (_, index) => {
    const row: Record<string, unknown> = {};
    if (withId) row.order_id = 1000 + index;
    row[axis] = axis === 'month'
      ? `20${String(10 + Math.floor(index / 12)).padStart(2, '0')}-${String((index % 12) + 1).padStart(2, '0')}`
      : `Region ${index + 1}`;
    row.revenue = gaps && next() < 0.2 ? null : Math.round(next() * 100000) / 100;
    if (withFlag) row.flag = next() < 0.5;
    if (currency !== 'none') row.ccy = currency === 'one' ? 'USD' : ['USD', 'EUR'][Math.floor(next() * 2)];
    return row;
  });
  const dataset: DatasetOptions = next() < 0.3 ? { fields: { revenue: { role: 'measure', type: 'number', unit: 'USD' } } } : {};
  return { rows, dataset, hints: {}, session: {} };
}

function buildCase(seed: number): Case {
  const next = generator(seed);
  if (next() < 0.35) return buildTidyCase(next);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
  const names = FIELD_NAMES.filter(() => next() < 0.5);
  if (names.length === 0) names.push('revenue');
  // Most columns are one kind of value, sometimes polluted by a second kind.
  const makers = names.map(() => ({ main: pick(VALUE_KINDS), other: pick(VALUE_KINDS), noise: next() < 0.3 ? next() * 0.2 : 0 }));
  const rowCount = Math.floor(next() * 40);
  const rows = Array.from({ length: rowCount }, () => {
    const row: Record<string, unknown> = {};
    names.forEach((name, index) => {
      const maker = makers[index]!;
      if (next() < 0.05) return; // the row simply lacks the field
      row[name] = (next() < maker.noise ? maker.other : maker.main)(next);
    });
    return row;
  });

  const dataset: DatasetOptions = {};
  const fields: Record<string, FieldSpec> = {};
  for (const name of [...names, 'absent']) if (next() < 0.35) fields[name] = pick(SPECS);
  if (Object.keys(fields).length > 0) dataset.fields = fields;
  if (next() < 0.4) dataset.rowKey = [pick(names), ...(next() < 0.5 ? [pick([...names, 'absent'])] : [])].filter((name, index, all) => all.indexOf(name) === index);
  if (next() < 0.5) {
    dataset.periods = {
      field: pick([...names, 'absent']),
      grain: pick(['day', 'month'] as const),
      complete: next() < 0.5 ? ['2026-02', '2026-03'] : ['2026-03-02', '2026-02-31'],
      ...(next() < 0.2 ? { timeZone: pick(['UTC', 'Europe/Warsaw', 'Nowhere/None']) } : {}),
    };
    if (next() < 0.6) {
      dataset.partition = {
        field: pick(names), measure: pick(names), exclusive: true, exhaustive: true,
        ...(next() < 0.5 ? { controlTotals: { '2026-02': '10', '2026-03-02': '5', '2026-13': '1' } } : {}),
      };
    }
  }
  const hints: Record<string, FieldHint> = {};
  const session: Record<string, FieldHint> = {};
  for (const name of names) {
    if (next() < 0.15) hints[name] = pick(HINTS);
    if (next() < 0.15) session[name] = pick(HINTS);
  }
  return { rows, dataset, hints, session };
}

function checkInvariants(model: DataModel, rows: readonly Record<string, unknown>[], dataset: DatasetOptions, seed: number): void {
  const at = `seed ${seed}`;
  expect(model.rowCount, at).toBe(rows.length);
  expect(model.refs, at).toHaveLength(rows.length);
  expect(Object.keys(model.fields).sort(), at).toEqual([...model.fieldOrder].sort());

  for (const name of model.fieldOrder) {
    const field = model.fields[name]!;
    const where = `${at}, field ${name}`;
    const column = model.columns[name];
    const { valid, missing, invalid, distinct } = field.counts;
    expect(valid + missing + invalid, where).toBe(rows.length);
    expect(distinct, where).toBeLessThanOrEqual(valid + invalid);
    expect(missing, where).toBe(rows.filter((row) => isMissing(row[name])).length);
    expect(field.evidence.length, where).toBeGreaterThan(0);
    expect(field.label.length, where).toBeGreaterThan(0);

    if (field.usable) {
      expect(['time', 'measure', 'dimension'], where).toContain(field.role);
      expect(field.status, where).not.toBe('needs-mapping');
      expect(field.hidden, where).toBe(false);
      expect(invalid, where).toBe(0);
      expect(column?.kind, where).toBe(field.role);
      const values = column!.kind === 'time' ? column!.keys : column!.values;
      expect(values, where).toHaveLength(rows.length);
      // Missing stays missing, in position; everything else has a normalized value.
      rows.forEach((row, index) => expect(values[index] === null, `${where}, row ${index}`).toBe(isMissing(row[name])));
      if (field.role === 'measure') expect(field.measure, where).toBeDefined();
      if (field.role === 'time') expect(field.time?.grain, where).toBe(column!.kind === 'time' ? column!.grain : undefined);
      // Only a host declaration makes a measure additive (a flow or a balance), and never a rate.
      if (field.measure !== undefined && field.measure.aggregation !== 'none') {
        expect(field.source, where).toBe('host');
        expect(dataset.fields?.[name]?.aggregation, where).toBe(field.measure.aggregation);
        expect(field.measure.isRate, where).toBe(false);
      }
    } else if (column !== undefined) {
      // The only column without a usable field: a currency field exposed for verification.
      expect(column.kind, where).toBe('dimension');
      expect(Object.values(model.dataset.fields ?? {}).some((spec) => spec.currencyField === name), where).toBe(true);
    }
    if (field.status === 'needs-mapping') {
      expect(field.role, where).toBeNull();
      expect(field.usable, where).toBe(false);
      // A contradicted host declaration is not in force.
      expect(model.dataset.fields?.[name], where).toBeUndefined();
    }
    if (field.type === 'empty') expect([field.role, field.usable, valid], where).toEqual([null, false, 0]);
    if (field.role === 'id') expect([field.hidden, field.usable], where).toEqual([true, false]);
    if (field.invalidSamples) {
      expect(field.invalidSamples.length, where).toBeLessThanOrEqual(5);
      expect(field.invalidSamples.length, where).toBe(Math.min(5, invalid));
    }
    // A session mapping never changes a host-declared field.
    if (dataset.fields?.[name]) expect(field.source, where).toBe('host');
    // Aliases come from the host declaration and from nowhere else.
    const declaredAliases = dataset.fields?.[name]?.aliases;
    if (declaredAliases && declaredAliases.length > 0) expect(field.aliases, where).toEqual(declaredAliases);
    else expect(field.aliases, where).toBeUndefined();
  }

  // The declaration in force only names fields that can carry it.
  const { periods, partition, rowKey } = model.dataset;
  if (periods) {
    const column = model.columns[periods.field];
    expect(column?.kind, at).toBe('time');
    if (column?.kind === 'time' && column.grain === 'month') expect(periods.grain, at).toBe('month');
  }
  if (partition) {
    expect(periods, at).toBeDefined();
    expect(model.columns[partition.field]?.kind, at).toBe('dimension');
    expect(model.fields[partition.measure]?.measure?.isRate, at).toBe(false);
    expect(['sum', 'balance'], at).toContain(model.fields[partition.measure]?.measure?.aggregation);
  }
  if (rowKey) for (const name of rowKey) expect(model.fieldOrder, at).toContain(name);
  expect(model.rowKey === null, at).toBe(dataset.rowKey === undefined);
  for (const diagnostic of model.diagnostics) {
    expect(diagnostic.code, at).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(diagnostic.message.length, at).toBeGreaterThan(10);
  }
  if ((dataset.periods && !periods) || (dataset.partition && !partition)) {
    expect(model.diagnostics.some((diagnostic) => diagnostic.severity === 'error' && diagnostic.tool !== undefined), at).toBe(rows.length > 0);
  }

  // An inferred currency field is an inferred category of valid codes that no measure names.
  if (model.inferredCurrencyField !== undefined) {
    const name = model.inferredCurrencyField;
    expect(model.fields[name], at).toMatchObject({ role: 'dimension', source: 'inferred', usable: true, hidden: false });
    expect(model.columns[name]?.kind, at).toBe('dimension');
    expect(dataset.fields?.[name], at).toBeUndefined();
    expect(Object.values(dataset.fields ?? {}).some((spec) => spec.currencyField === name), at).toBe(false);
    expect(model.diagnostics.some((diagnostic) => diagnostic.code === 'inferred-currency-field' && diagnostic.field === name), at).toBe(true);
    expect([model.view.time, model.view.category], at).not.toContain(name);
  }

  // The first view only promises what the columns can deliver.
  const { view } = model;
  expect(view.reason.length, at).toBeGreaterThan(0);
  const distinctOf = (name: string): { distinct: number; missing: number } => {
    const column = model.columns[name]!;
    const values = column.kind === 'time' ? column.keys : (column.values as readonly unknown[]);
    return { distinct: new Set(values.filter((value) => value !== null)).size, missing: values.filter((value) => value === null).length };
  };
  if (view.kind === 'picker' || view.kind === 'table') expect(view.unlock?.length ?? 0, at).toBeGreaterThan(0);
  if (view.kind === 'line') {
    expect(model.fields[view.time!]?.role, at).toBe('time');
    expect(distinctOf(view.time!), at).toEqual({ distinct: rows.length, missing: 0 });
  }
  if (view.kind === 'bar') {
    expect(model.fields[view.category!]?.role, at).toBe('dimension');
    expect(distinctOf(view.category!), at).toEqual({ distinct: rows.length, missing: 0 });
    expect(rows.length, at).toBeGreaterThanOrEqual(BAR_MIN_CATEGORIES);
    expect(rows.length, at).toBeLessThanOrEqual(BAR_MAX_CATEGORIES);
  }
  if (view.kind === 'value') expect(rows.length, at).toBe(1);
  if (view.kind === 'line' || view.kind === 'bar' || view.kind === 'value' || view.kind === 'grouped-table') {
    expect(model.fields[view.measure!], at).toMatchObject({ role: 'measure', usable: true });
    expect(Object.values(model.fields).some((field) => field.status === 'needs-mapping'), at).toBe(false);
  }
  if (view.kind === 'grouped-table') expect(model.dataset.partition, at).toBeDefined();

  // The model is plain data apart from exact decimals, which serialize as strings.
  expect(() => JSON.stringify(model), at).not.toThrow();
}

describe('invariants over generated inputs', () => {
  it('holds for 600 generated row sets with declarations, hints and session mappings', () => {
    const kinds = new Map<string, number>();
    for (let seed = 1; seed <= 600; seed += 1) {
      const { rows, dataset, hints, session } = buildCase(seed);
      let model: DataModel;
      try {
        model = profile({ snapshot: rowsSnapshot(rows, seed), dataset, adapterHints: hints, sessionMapping: session });
      } catch (error) {
        throw new Error(`profile() threw for seed ${seed}: ${String(error)}`);
      }
      expect(model.revision).toBe(seed);
      expect(model.origin).toBe('rows');
      checkInvariants(model, rows, dataset, seed);
      kinds.set(model.view.kind, (kinds.get(model.view.kind) ?? 0) + 1);
    }
    // The generator reaches the different outcomes, not just the picker.
    for (const kind of ['picker', 'table', 'line', 'bar', 'value']) expect(kinds.get(kind) ?? 0, kind).toBeGreaterThan(0);
  });

  it('always keeps the host presentation for generated chart snapshots', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const next = generator(seed);
      const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
      const label = pick(VALUE_KINDS);
      const value = pick(VALUE_KINDS);
      const multi = next() < 0.5;
      const rows = Array.from({ length: Math.floor(next() * 30) }, (_, index) => ({
        category: label(next) ?? `c${index}`,
        ...(multi ? { series: pick(['West', 'East']) } : {}),
        value: next() < 0.9 ? value(next) : null,
      }));
      const model = profile({
        snapshot: chartSnapshot(rows, seed),
        dataset: {},
        adapterHints: { category: { label: 'Category' }, series: { role: 'dimension', label: 'Series' }, value: { role: 'measure', type: 'number', label: 'Value' } },
      });
      expect(model.view.kind, `seed ${seed}`).toBe('host');
      expect(model.origin).toBe('chart');
      const category = model.fields.category;
      // A chart's labels are a time axis or a category, never a quantity or a hidden field.
      if (category && category.type !== 'empty' && category.status !== 'needs-mapping') {
        expect(['time', 'dimension'], `seed ${seed}`).toContain(category.role);
        expect(category.hidden, `seed ${seed}`).toBe(false);
      }
      expect(() => JSON.stringify(model)).not.toThrow();
    }
  });
});
