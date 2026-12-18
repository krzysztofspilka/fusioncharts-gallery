import { describe, expect, it } from 'vitest';
import type { Claim, CompareResult, DatasetOptions, IssueResult, OperationResult, Row, SourceRef } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, TICKET_ROWS, buildModel } from './__fixtures__/model';
import { TOOL_NAMES } from '../types';
import { checkEligibility, runOperation } from './index';

const row = (index: number, revision = 1): SourceRef => ({ kind: 'row', revision, row: index });

function ok(result: OperationResult): CompareResult {
  if (result.status !== 'ok' || result.tool !== 'compare') {
    throw new Error(`expected a comparison, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result;
}

function failed(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected an issue, got an answer');
  return result;
}

const claimOf = (result: OperationResult, id: string): Claim => {
  const claim = result.claims.find((item) => item.id === id);
  if (!claim) throw new Error(`no claim ${id}`);
  return claim;
};

describe('compare: two observations', () => {
  it('tickets 35 → 42 is +7 and +20%', () => {
    const model = buildModel({ rows: TICKET_ROWS, revision: 3 });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09' }));
    expect(result.mode).toBe('observations');
    expect(result.axis).toEqual({ field: 'date', label: 'Date', kind: 'time', grain: 'day' });
    expect(result.prior).toEqual({ key: '2026-03-02', value: '35', sources: [row(0, 3)], aggregated: false });
    expect(result.current).toEqual({ key: '2026-03-09', value: '42', sources: [row(1, 3)], aggregated: false });
    expect(result.absolute).toBe('7');
    expect(result.direction).toBe('up');
    expect(result.relative).toEqual({ numerator: '7', denominator: '35', fraction: '0.2', percent: '20', exact: true });
    expect(result.relativeWithheld).toBeUndefined();
    expect(result.metric).toEqual({ field: 'tickets', label: 'Tickets', unit: null, currency: null, isRate: false, aggregation: 'none' });
    expect(result.request).toEqual({ tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09', slice: {} });
    expect(result.filters).toEqual({});
    expect(result.notes).toEqual([]);

    expect(result.claims.map((claim) => claim.id)).toEqual(['prior', 'current', 'net', 'relative']);
    const shared = { metric: 'tickets', operation: 'compare', subject: null, filters: {}, revision: 3 };
    expect(claimOf(result, 'prior')).toEqual({
      ...shared, id: 'prior', kind: 'value', unit: null, value: '35', observations: ['2026-03-02'], sources: [row(0, 3)],
    });
    expect(claimOf(result, 'current')).toEqual({
      ...shared, id: 'current', kind: 'value', unit: null, value: '42', observations: ['2026-03-09'], sources: [row(1, 3)],
    });
    expect(claimOf(result, 'net')).toEqual({
      ...shared, id: 'net', kind: 'change', unit: null, value: '7',
      observations: ['2026-03-02', '2026-03-09'], sources: [row(0, 3), row(1, 3)],
    });
    expect(claimOf(result, 'relative')).toEqual({
      ...shared, id: 'relative', kind: 'relative-change', unit: '%', value: '20',
      observations: ['2026-03-02', '2026-03-09'], sources: [row(0, 3), row(1, 3)],
    });
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('conversion 2.0% → 2.5% stored as fractions is +0.5 percentage points with no relative change', () => {
    const rows: Row[] = [
      { category: 'Feb', value: 0.02 },
      { category: 'Mar', value: 0.025 },
    ];
    const dataset: DatasetOptions = { fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } } };
    const model = buildModel({ rows, dataset, origin: 'chart', labels: { value: 'Conversion' } });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar' }));
    expect(result.prior.value).toBe('2');
    expect(result.current.value).toBe('2.5');
    expect(result.absolute).toBe('0.5');
    expect(result.direction).toBe('up');
    expect(result.relative).toBeNull();
    expect(result.relativeWithheld).toBe('rate');
    expect(result.metric).toMatchObject({ unit: '%', isRate: true, aggregation: 'none' });
    expect(result.axis).toEqual({ field: 'category', label: 'Category', kind: 'category' });
    expect(result.mode).toBe('observations');

    expect(result.claims.map((claim) => claim.id)).toEqual(['prior', 'current', 'net']);
    expect(claimOf(result, 'net')).toMatchObject({ kind: 'change', unit: 'pp', value: '0.5', observations: ['Feb', 'Mar'] });
    expect(claimOf(result, 'prior')).toMatchObject({ unit: '%', value: '2', subject: 'Feb' });
    expect(claimOf(result, 'current')).toMatchObject({ unit: '%', value: '2.5', subject: 'Mar' });
    // Chart sources are series/category locators.
    expect(result.current.sources).toEqual([{ kind: 'point', revision: 1, row: 1, seriesIndex: 0, categoryIndex: 1, category: 'Mar' }]);
  });

  it('gives the same percentage-point change whether a rate is stored as a fraction or as percent', () => {
    const asPercent = buildModel({
      rows: [{ date: '2026-02-01', rate: '2.0' }, { date: '2026-03-01', rate: '2.5' }],
      dataset: { fields: { rate: { role: 'measure', unit: '%', percentScale: 'percent' } } },
    });
    const result = ok(runOperation(asPercent, { tool: 'compare', measure: 'rate', axis: 'date', prior: '2026-02-01', current: '2026-03-01' }));
    expect(result.absolute).toBe('0.5');
    expect(result.relativeWithheld).toBe('rate');
  });

  it('uses the absolute change alone for a zero baseline', () => {
    const model = buildModel({ rows: [{ date: '2026-03-02', tickets: 0 }, { date: '2026-03-09', tickets: 12 }] });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09' }));
    expect(result.absolute).toBe('12');
    expect(result.relative).toBeNull();
    expect(result.relativeWithheld).toBe('zero-baseline');
    expect(result.claims.map((claim) => claim.id)).toEqual(['prior', 'current', 'net']);
  });

  it('uses the absolute change alone for a negative baseline', () => {
    const model = buildModel({ rows: [{ date: '2026-03-02', profit: -40 }, { date: '2026-03-09', profit: 10 }] });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'profit', axis: 'date', prior: '2026-03-02', current: '2026-03-09' }));
    expect(result.absolute).toBe('50');
    expect(result.direction).toBe('up');
    expect(result.relative).toBeNull();
    expect(result.relativeWithheld).toBe('negative-baseline');
  });

  it('reports a flat change and a decline with the right sign', () => {
    const model = buildModel({ rows: [{ date: '2026-03-01', n: 8 }, { date: '2026-03-02', n: 8 }, { date: '2026-03-03', n: 6 }] });
    const flat = ok(runOperation(model, { tool: 'compare', measure: 'n', axis: 'date', prior: '2026-03-01', current: '2026-03-02' }));
    expect([flat.absolute, flat.direction, flat.relative?.percent]).toEqual(['0', 'flat', '0']);
    const down = ok(runOperation(model, { tool: 'compare', measure: 'n', axis: 'date', prior: '2026-03-02', current: '2026-03-03' }));
    expect([down.absolute, down.direction, down.relative?.fraction, down.relative?.percent]).toEqual(['-2', 'down', '-0.25', '-25']);
  });

  it('puts a time comparison in chronological order and says so', () => {
    const model = buildModel({ rows: TICKET_ROWS });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-09', current: '2026-03-02' }));
    expect(result.request).toMatchObject({ prior: '2026-03-02', current: '2026-03-09' });
    expect(result.absolute).toBe('7');
    expect(result.notes).toEqual(['The two sides were put in chronological order: 2026-03-02 to 2026-03-09.']);
  });

  it('keeps the order given for two categories', () => {
    const model = buildModel({ rows: [{ queue: 'Billing', open: 12 }, { queue: 'Returns', open: 30 }] });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'open', axis: 'queue', prior: 'Returns', current: 'Billing' }));
    expect(result.prior.key).toBe('Returns');
    expect(result.absolute).toBe('-18');
    expect(result.relative).toMatchObject({ fraction: '-0.6', percent: '-60', exact: true });
    expect(result.notes).toEqual([]);
  });
});

describe('compare: complete periods', () => {
  const model = () => buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, revision: 7 });
  const request = { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } as const;

  it('adds the regions of two complete months: 120000 → 105000, −15000, −12.5%', () => {
    const result = ok(runOperation(model(), request));
    expect(result.mode).toBe('periods');
    expect(result.axis).toEqual({ field: 'month', label: 'Month', kind: 'time', grain: 'month' });
    expect(result.prior).toEqual({
      key: '2026-02', value: '120000', sources: [row(0, 7), row(1, 7)], aggregated: true,
      addends: [{ value: '70000', source: row(0, 7) }, { value: '50000', source: row(1, 7) }],
    });
    expect(result.current).toEqual({
      key: '2026-03', value: '105000', sources: [row(2, 7), row(3, 7)], aggregated: true,
      addends: [{ value: '50000', source: row(2, 7) }, { value: '55000', source: row(3, 7) }],
    });
    expect(result.absolute).toBe('-15000');
    expect(result.direction).toBe('down');
    expect(result.relative).toEqual({ numerator: '-15000', denominator: '120000', fraction: '-0.125', percent: '-12.5', exact: true });
    expect(claimOf(result, 'net')).toMatchObject({ unit: 'USD', value: '-15000', sources: [row(0, 7), row(1, 7), row(2, 7), row(3, 7)] });
    expect(result.notes).toEqual(['Each side adds the supplied rows in this slice (2 and 2); groups that were not supplied are not included.']);
  });

  it('compares one region as two observations of complete periods', () => {
    const result = ok(runOperation(model(), { ...request, slice: { region: 'West' } }));
    expect(result.mode).toBe('periods');
    expect(result.filters).toEqual({ region: 'West' });
    expect(result.prior).toEqual({ key: '2026-02', value: '70000', sources: [row(0, 7)], aggregated: false });
    expect(result.absolute).toBe('-20000');
    expect(claimOf(result, 'net').filters).toEqual({ region: 'West' });
    expect(result.notes).toEqual([]);
  });

  it('answers on a chart with only the total series', () => {
    const totals = buildModel({
      rows: [{ month: '2026-02', revenue: 120000 }, { month: '2026-03', revenue: 105000 }],
      dataset: { fields: { revenue: { role: 'measure', unit: 'USD' } } },
    });
    const result = ok(runOperation(totals, request));
    expect(result.mode).toBe('observations');
    expect(result.absolute).toBe('-15000');
    expect(result.relative?.percent).toBe('-12.5');
  });

  it('asks for the missing value when a region is absent on one side', () => {
    const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset: REVENUE_DATASET }), request));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'East', period: '2026-03' }]);
  });

  it('matches groups on every other field of the row key before adding', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', product: 'A', revenue: 10 },
      { month: '2026-02', region: 'East', product: 'A', revenue: 20 },
      { month: '2026-03', region: 'West', product: 'A', revenue: 12 },
      { month: '2026-03', region: 'East', product: 'A', revenue: 20 },
      { month: '2026-03', region: 'East', product: 'B', revenue: 5 },
    ];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['month', 'region', 'product'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const model = buildModel({ rows, dataset });
    const result = failed(runOperation(model, request));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'East · B', period: '2026-02' }]);
    // Product A is matched in both months, so it can be compared.
    const productA = ok(runOperation(model, { ...request, slice: { product: 'A' } }));
    expect([productA.prior.value, productA.current.value, productA.absolute]).toEqual(['30', '32', '2']);
  });

  it('does not compare West and East against West alone, with or without a declared grid', () => {
    // Only fields and periods are declared: no row key, no partition.
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    for (const declared of [dataset, REVENUE_DATASET]) {
      const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset: declared }), request));
      expect(result.status).toBe('needs-input');
      expect(result.code).toBe('missing-value');
      expect(result.missing).toEqual([{ group: 'East', period: '2026-03' }]);
      expect(result.message).toContain('East has no Revenue value at 2026-03');
      expect(result.claims).toEqual([]);
    }
  });

  it('refuses a period the host has not listed as complete, before anything else', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-04', region: 'West', revenue: 100 }, { month: '2026-04', region: 'East', revenue: 90 }];
    const partial = buildModel({ rows, dataset: REVENUE_DATASET });
    // Several rows per side: the reason is the incomplete period, not "choose one Region".
    const result = failed(runOperation(partial, { ...request, prior: '2026-03', current: '2026-04' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('period-incomplete');
    expect(result.incomplete).toEqual(['2026-04']);
    expect(result.message).toBe('2026-04 is not declared complete, so it cannot be compared as a whole month.');
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    expect(result.claims).toEqual([]);

    // One region does not make the month complete.
    const west = failed(runOperation(partial, { ...request, prior: '2026-03', current: '2026-04', slice: { region: 'West' } }));
    expect(west.code).toBe('period-incomplete');
    expect(west.incomplete).toEqual(['2026-04']);
  });

  it('treats every period missing from periods.complete as incomplete, even one row a side', () => {
    const rows: Row[] = [{ month: '2026-02', revenue: 120000 }, { month: '2026-03', revenue: 40000 }];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['month'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02'] },
    };
    const result = failed(runOperation(buildModel({ rows, dataset }), request));
    expect(result.code).toBe('period-incomplete');
    expect(result.incomplete).toEqual(['2026-03']);
    const neither = failed(runOperation(buildModel({ rows, dataset: { ...dataset, periods: { field: 'month', grain: 'month', complete: [] } } }), request));
    expect(neither.incomplete).toEqual(['2026-02', '2026-03']);
    expect(neither.message).toBe('2026-02 and 2026-03 are not declared complete, so they cannot be compared as whole months.');
  });

  it('asks for a selection when no periods are declared, even for an additive measure', () => {
    const { periods: _periods, ...dataset } = REVENUE_DATASET;
    const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), request));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toContain('Revenue has 2 values at 2026-02');
    expect(result.hint).toContain('Choose one Region (field "region")');
    expect(result.hint).toContain('declare complete periods on "month"');
  });

  it('notes complete periods that are not consecutive', () => {
    const rows: Row[] = [{ month: '2026-01', revenue: 10 }, { month: '2026-03', revenue: 15 }];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-03'] },
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { ...request, prior: '2026-01' }));
    expect(result.mode).toBe('periods');
    expect(result.notes).toEqual(['2026-01 and 2026-03 are not consecutive months.']);
  });
});

describe('compare: daily rows under monthly periods', () => {
  const rows: Row[] = [
    { day: '2026-02-10', region: 'West', revenue: 30000 },
    { day: '2026-02-20', region: 'West', revenue: 40000 },
    { day: '2026-02-20', region: 'East', revenue: 50000 },
    { day: '2026-03-05', region: 'West', revenue: 50000 },
    { day: '2026-03-06', region: 'East', revenue: 55000 },
    { day: '2026-04-01', region: 'East', revenue: 1 },
  ];
  const dataset: DatasetOptions = {
    fields: {
      day: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
      region: { role: 'dimension' },
      revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['day', 'region'],
    periods: { field: 'day', grain: 'month', complete: ['2026-02', '2026-03'] },
  };
  const model = () => buildModel({ rows, dataset });

  it('accepts period keys and adds the rows of each complete month', () => {
    const result = ok(runOperation(model(), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-02', current: '2026-03' }));
    expect(result.mode).toBe('periods');
    expect(result.axis).toEqual({ field: 'day', label: 'Day', kind: 'time', grain: 'month' });
    expect(result.prior).toEqual({
      key: '2026-02', value: '120000', sources: [row(0), row(1), row(2)], aggregated: true,
      addends: [{ value: '30000', source: row(0) }, { value: '40000', source: row(1) }, { value: '50000', source: row(2) }],
    });
    expect(result.current.value).toBe('105000');
    expect(result.absolute).toBe('-15000');
    // The key is a month over daily rows, and the result says so.
    expect(result.fields).toEqual({ day: { label: 'Day', kind: 'time', grain: 'month' } });
  });

  it('refuses a month that is not declared complete', () => {
    const result = failed(runOperation(model(), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-03', current: '2026-04' }));
    expect(result.code).toBe('period-incomplete');
    expect(result.message).toContain('2026-04 is not declared complete');
  });

  it('still compares two observed days point to point', () => {
    const result = ok(runOperation(model(), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-02-10', current: '2026-03-05', slice: { region: 'West' } }));
    expect(result.mode).toBe('observations');
    expect(result.axis.grain).toBe('day');
    expect(result.absolute).toBe('20000');
  });

  it('does not mix a period with a single observation, or add a non-additive measure into months', () => {
    const mixed = failed(runOperation(model(), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-02', current: '2026-03-05' }));
    expect(mixed.code).toBe('invalid-request');

    const snapshot: DatasetOptions = { ...dataset, fields: { ...dataset.fields, revenue: { role: 'measure', aggregation: 'none' } } };
    const result = failed(runOperation(buildModel({ rows, dataset: snapshot }), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-02', current: '2026-03' }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose two observed Day values to compare point to point.');
  });
});

describe('compare: a backlog snapshot', () => {
  const rows: Row[] = [
    { date: '2026-03-01', queue: 'Billing', open: 12 },
    { date: '2026-03-01', queue: 'Returns', open: 30 },
    { date: '2026-03-08', queue: 'Billing', open: 9 },
    { date: '2026-03-08', queue: 'Returns', open: 30 },
  ];
  const dataset: DatasetOptions = { fields: { open: { role: 'measure', unit: 'tickets', aggregation: 'none' } } };
  const model = () => buildModel({ rows, dataset });
  const request = { tool: 'compare', measure: 'open', axis: 'date', prior: '2026-03-01', current: '2026-03-08' } as const;

  it('is compared at two dates for one matching queue', () => {
    const result = ok(runOperation(model(), { ...request, slice: { queue: 'Billing' } }));
    expect(result.prior.value).toBe('12');
    expect(result.current.value).toBe('9');
    expect(result.absolute).toBe('-3');
    expect(result.relative?.percent).toBe('-25');
    expect(result.metric.unit).toBe('tickets');
    expect(claimOf(result, 'net').unit).toBe('tickets');
  });

  it('is never added across queues: the viewer is asked to choose one', () => {
    const result = failed(runOperation(model(), request));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toContain('Choose one Queue (field "queue")');
    expect(result.claims).toEqual([]);
  });

  it('is never added across dates when two queues are compared', () => {
    const result = failed(runOperation(model(), { tool: 'compare', measure: 'open', axis: 'queue', prior: 'Billing', current: 'Returns' }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toContain('Choose one Date (field "date")');
    const fixed = ok(runOperation(model(), { tool: 'compare', measure: 'open', axis: 'queue', prior: 'Billing', current: 'Returns', slice: { date: '2026-03-08' } }));
    expect(fixed.absolute).toBe('21');
    expect(fixed.filters).toEqual({ date: '2026-03-08' });
  });
});

describe('compare: missing values, unknown keys and fields', () => {
  const model = () => buildModel({
    rows: [
      { date: '2026-03-01', region: 'West', tickets: 5, note: 'a', order_id: '0001' },
      { date: '2026-03-02', region: 'West', tickets: null, note: 'b', order_id: '0002' },
      { date: '2026-03-03', region: 'East', tickets: 7, note: 'c', order_id: '0003' },
    ],
    dataset: { fields: { order_id: { role: 'id' } } },
    unusable: ['note'],
  });
  const base = { tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-01', current: '2026-03-03' } as const;

  it('treats a null as unknown, never as zero', () => {
    const result = failed(runOperation(model(), { ...base, current: '2026-03-02' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'West', period: '2026-03-02' }]);
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'day' } });
  });

  it('reports a key with no row in the slice as a missing value', () => {
    const result = failed(runOperation(model(), { ...base, slice: { region: 'West' } }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'West', period: '2026-03-03' }]);
  });

  it('reports unknown keys', () => {
    for (const current of ['2026-03-09', '2026-03', 'yesterday']) {
      const result = failed(runOperation(model(), { ...base, current }));
      expect(result.code, current).toBe('unknown-key');
      expect(result.status, current).toBe('needs-input');
    }
    expect(failed(runOperation(model(), { ...base, slice: { region: 'North' } })).code).toBe('unknown-key');
    expect(failed(runOperation(model(), { ...base, current: base.prior })).code).toBe('invalid-request');
  });

  it('reports unknown, hidden and unusable fields without reading them', () => {
    expect(failed(runOperation(model(), { ...base, measure: 'revenue' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, measure: 'order_id' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, measure: 'region' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, axis: 'week' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, axis: 'order_id' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, axis: 'note' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, axis: 'tickets' })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, slice: { order_id: '0001' } })).code).toBe('unknown-field');
    expect(failed(runOperation(model(), { ...base, slice: { note: 'a' } })).code).toBe('unknown-field');
  });

  it('lets the axis win over a filter on the same field, and says so', () => {
    const tickets = buildModel({ rows: TICKET_ROWS });
    const result = ok(runOperation(tickets, { tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09', slice: { date: '2026-03-02' } }));
    expect(result.absolute).toBe('7');
    expect(result.filters).toEqual({});
    expect(result.request).toMatchObject({ slice: {} });
    expect(result.notes).toEqual(['The filter on Date was not applied, because Date is what is being compared.']);
  });
});

describe('compare: currency', () => {
  const rows: Row[] = [
    { month: '2026-02', market: 'US', sales: 100, currency: 'USD' },
    { month: '2026-02', market: 'DE', sales: 80, currency: 'EUR' },
    { month: '2026-03', market: 'US', sales: 110, currency: 'USD' },
    { month: '2026-03', market: 'DE', sales: 60, currency: 'EUR' },
  ];
  const dataset: DatasetOptions = {
    fields: {
      sales: { role: 'measure', aggregation: 'sum', currencyField: 'currency' },
      currency: { role: 'dimension' },
    },
    rowKey: ['month', 'market'],
    periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
  };
  const request = { tool: 'compare', measure: 'sales', axis: 'month', prior: '2026-02', current: '2026-03' } as const;

  it('blocks a total across two currencies', () => {
    const result = failed(runOperation(buildModel({ rows, dataset }), request));
    expect(result.code).toBe('mixed-currency');
    expect(result.status).toBe('needs-input');
    expect(result.message).toContain('more than one currency (EUR and USD)');
    expect(result.hint).toContain('Filter "currency" to one currency');
  });

  it('compares a common currency and labels the answer with the verified code', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), { ...request, slice: { currency: 'EUR' } }));
    expect(result.absolute).toBe('-20');
    expect(result.metric).toMatchObject({ unit: 'EUR', currency: 'EUR' });
    expect(claimOf(result, 'net').unit).toBe('EUR');
  });

  it('does not let a currency switch between the two sides pass as a change', () => {
    const switched: Row[] = [
      { month: '2026-02', sales: 100, currency: 'USD' },
      { month: '2026-03', sales: 92, currency: 'EUR' },
    ];
    const result = failed(runOperation(buildModel({ rows: switched, dataset: { fields: dataset.fields } }), request));
    expect(result.code).toBe('mixed-currency');
  });

  it('blocks when the rows contradict the declared currency, or carry no code', () => {
    const declared: DatasetOptions = { fields: { ...dataset.fields, sales: { role: 'measure', unit: 'USD', currencyField: 'currency' } } };
    const contradicted = failed(runOperation(buildModel({ rows, dataset: declared }), { ...request, slice: { market: 'DE' } }));
    expect(contradicted.code).toBe('mixed-currency');
    expect(contradicted.status).toBe('blocked');
    expect(contradicted.message).toBe('Sales is declared in USD, but its rows carry the currency code EUR.');

    const uncoded: Row[] = [{ month: '2026-02', sales: 100, currency: 'USD' }, { month: '2026-03', sales: 92, currency: null }];
    const result = failed(runOperation(buildModel({ rows: uncoded, dataset: { fields: dataset.fields } }), request));
    expect(result.code).toBe('mixed-currency');
    expect(result.message).toContain('no currency code');
  });
});

describe('compare: both sides must be the same thing', () => {
  it('does not set West in February against East in March', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', revenue: 70000 },
      { month: '2026-03', region: 'East', revenue: 55000 },
    ];
    const request = { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } as const;
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), request));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'West', period: '2026-03' }, { group: 'East', period: '2026-02' }]);
    expect(result.message).toBe('West has no Revenue value at 2026-03, and 1 other value is missing. A missing value is unknown, not zero, so the two sides are not about the same Region and are not compared.');
    expect(result.claims).toEqual([]);
    expect(result.fields).toEqual({ month: { label: 'Month', kind: 'time', grain: 'month' } });
  });

  it('does not set one queue against another across dates, with no declaration at all', () => {
    const rows: Row[] = [
      { date: '2026-03-02', queue: 'Billing', open_tickets: 42 },
      { date: '2026-03-09', queue: 'Onboarding', open_tickets: 35 },
    ];
    const model = buildModel({ rows });
    const result = failed(runOperation(model, { tool: 'compare', measure: 'open_tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'Billing', period: '2026-03-09' }, { group: 'Onboarding', period: '2026-03-02' }]);
    expect(result.hint).toBe('Choose two Date values that have a value for the same Queue, or filter to one.');
    // Nothing in this view can be compared, so the tool is not offered.
    expect(checkEligibility(model, TOOL_NAMES).find((entry) => entry.tool === 'compare')).toMatchObject({
      eligible: false, code: 'missing-value', reason: 'Select two comparable observations of one measure.',
    });
  });

  it('reads two categories at one time, never one at each', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', revenue: 70000 },
      { month: '2026-03', region: 'East', revenue: 55000 },
    ];
    const result = failed(runOperation(buildModel({ rows }), { tool: 'compare', measure: 'revenue', axis: 'region', prior: 'West', current: 'East' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: '2026-02', period: 'East' }, { group: '2026-03', period: 'West' }]);
  });

  it('accepts matched observations when every other dimension agrees', () => {
    const rows: Row[] = [
      { date: '2026-03-02', queue: 'Billing', site: 'Leeds', open_tickets: 42 },
      { date: '2026-03-09', queue: 'Billing', site: 'Leeds', open_tickets: 35 },
      { date: '2026-03-09', queue: 'Billing', site: 'York', open_tickets: 4 },
    ];
    const model = buildModel({ rows });
    const request = { tool: 'compare', measure: 'open_tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09' } as const;
    const leeds = ok(runOperation(model, { ...request, slice: { site: 'Leeds' } }));
    expect(leeds.absolute).toBe('-7');
    expect(leeds.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'day' }, site: { label: 'Site', kind: 'category' } });
  });

  it('uses the rest of a unique row key as the entity, not a label that merely changed', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', manager: 'Ann', revenue: 70000 },
      { month: '2026-03', region: 'West', manager: 'Bo', revenue: 50000 },
    ];
    const dataset: DatasetOptions = { fields: { revenue: { role: 'measure', unit: 'USD' } }, rowKey: ['month', 'region'] };
    const request = { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } as const;
    expect(ok(runOperation(buildModel({ rows, dataset }), request)).absolute).toBe('-20000');
    // Without the key every visible dimension counts, and the manager differs.
    const result = failed(runOperation(buildModel({ rows, dataset: { fields: dataset.fields } }), request));
    expect(result.missing).toEqual([{ group: 'West · Ann', period: '2026-03' }, { group: 'West · Bo', period: '2026-02' }]);
  });

  it('is not available while the declared row key repeats', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
    const model = buildModel({ rows, dataset: REVENUE_DATASET });
    const result = failed(runOperation(model, { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' }));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
    expect(result.message).toBe('Some rows repeat the declared row key, so values cannot be matched or added without counting one twice.');
    expect(result.hint).toContain('"month" and "region"');
    // Even one region on its own: the key is what says which rows are one observation.
    expect(failed(runOperation(model, { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03', slice: { region: 'West' } })).code).toBe('not-eligible');
  });
});

describe('compare: control totals', () => {
  const withControl = (controlTotals: Record<string, string>): DatasetOptions => ({
    ...REVENUE_DATASET,
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals },
  });
  const request = { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } as const;

  it('blocks the change in a total that disagrees with its control total', () => {
    const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: withControl({ '2026-03': '110000' }) }), request));
    expect(result.status).toBe('blocked');
    expect(result.code).toBe('control-mismatch');
    expect(result.control).toEqual([{ period: '2026-03', declared: '110000', computed: '105000', residual: '5000', matches: false }]);
    expect(result.message).toContain('a gap of 5000');
    // What was established: the two supplied totals and the residual. No net, no percentage.
    expect(result.claims.map((claim) => [claim.id, claim.kind, claim.value])).toEqual([
      ['prior', 'value', '120000'], ['current', 'value', '105000'], ['control:2026-03', 'control', '5000'],
    ]);
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
  });

  it('leaves one region alone: a sliced value is not the total the control is about', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: withControl({ '2026-03': '110000' }) });
    const west = ok(runOperation(model, { ...request, slice: { region: 'West' } }));
    expect(west.absolute).toBe('-20000');
  });

  it('answers when the totals agree with their control totals', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: withControl({ '2026-02': '120000', '2026-03': '105000.00' }) });
    const result = ok(runOperation(model, request));
    expect(result.absolute).toBe('-15000');
    expect(result.claims.map((claim) => claim.id)).toEqual(['prior', 'current', 'net', 'relative']);
    expect(result.notes).toEqual(["Each side adds the supplied rows in this slice (2 and 2); both totals match the host's control totals."]);
  });
});

describe('compare: an inferred currency column', () => {
  const rows: Row[] = [
    { country: 'US', currency: 'USD', sales: 100, tickets: 9, conversion: 2 },
    { country: 'DE', currency: 'EUR', sales: 80, tickets: 7, conversion: 3 },
    { country: 'JP', currency: 'JPY', sales: 9000, tickets: 5, conversion: 4 },
  ];
  const dataset: DatasetOptions = {
    fields: {
      tickets: { role: 'measure', unit: 'tickets' },
      conversion: { role: 'measure', unit: '%', percentScale: 'percent' },
    },
  };
  const model = () => buildModel({ rows, dataset, inferredCurrencyField: 'currency' });

  it('keeps money in different currencies apart, like a declared currency field', () => {
    const result = failed(runOperation(model(), { tool: 'compare', measure: 'sales', axis: 'country', prior: 'US', current: 'JP' }));
    expect(result.code).toBe('mixed-currency');
    expect(result.message).toContain('more than one currency (JPY and USD)');
    expect(failed(runOperation(model(), { tool: 'rank', measure: 'sales', by: 'country' })).code).toBe('mixed-currency');
    expect(failed(runOperation(model(), { tool: 'summary', measure: 'sales' })).code).toBe('mixed-currency');
    // Without the profiler's finding there is nothing to go on.
    expect(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'sales', by: 'country' }).status).toBe('ok');
  });

  it('does not treat a count or a rate as money', () => {
    const tickets = ok(runOperation(model(), { tool: 'compare', measure: 'tickets', axis: 'country', prior: 'US', current: 'JP' }));
    expect(tickets.absolute).toBe('-4');
    expect(tickets.metric.unit).toBe('tickets');
    expect(runOperation(model(), { tool: 'rank', measure: 'conversion', by: 'country' }).status).toBe('ok');
  });

  it('does not label the answer with a currency it only inferred', () => {
    const result = runOperation(model(), { tool: 'summary', measure: 'sales', slice: { currency: 'USD' } });
    expect(result.status).toBe('ok');
    expect(result.metric).toMatchObject({ unit: null, currency: null });
  });
});

describe('compare: the series of a chart nobody described', () => {
  const rows: Row[] = [
    { category: 'Feb', series: 'Revenue', value: 120000 }, { category: 'Mar', series: 'Revenue', value: 105000 },
    { category: 'Feb', series: 'Margin %', value: 31 }, { category: 'Mar', series: 'Margin %', value: 29 },
  ];
  const additive: DatasetOptions = { fields: { value: { role: 'measure', aggregation: 'sum' } } };

  it('never folds two series into one side, even for a measure declared additive', () => {
    const model = buildModel({ rows, dataset: additive, origin: 'chart' });
    const result = failed(runOperation(model, { tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('This chart has more than one Series, and nothing says they measure the same thing, so their values are not put together.');
    expect(result.hint).toContain('Choose one Series (field "series")');
    const one = ok(runOperation(model, { tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar', slice: { series: 'Margin %' } }));
    expect(one.absolute).toBe('-2');
  });

  it('still compares two named series at one category: that pair is the viewer\'s choice', () => {
    const model = buildModel({ rows, origin: 'chart' });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'value', axis: 'series', prior: 'Margin %', current: 'Revenue', slice: { category: 'Mar' } }));
    expect(result.absolute).toBe('104971');
  });

  it('adds series the host has declared to be groups of one metric', () => {
    const dataset: DatasetOptions = {
      fields: {
        category: { role: 'time', type: 'date', format: 'YYYY-MM' },
        series: { role: 'dimension', label: 'Region' },
        value: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['category', 'series'],
      periods: { field: 'category', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const mapped: Row[] = REVENUE_ROWS.map((item) => ({ category: item.month, series: item.region, value: item.revenue }));
    const result = ok(runOperation(buildModel({ rows: mapped, dataset, origin: 'chart' }), { tool: 'compare', measure: 'value', axis: 'category', prior: '2026-02', current: '2026-03' }));
    expect(result.absolute).toBe('-15000');
    const sliced = ok(runOperation(buildModel({ rows: mapped, dataset, origin: 'chart' }), { tool: 'compare', measure: 'value', axis: 'category', prior: '2026-02', current: '2026-03', slice: { series: 'West' } }));
    expect(sliced.fields?.series).toEqual({ label: 'Region', kind: 'category' });
  });
});

describe('compare: relative change, time zone and work', () => {
  it('never reports a real change as zero', () => {
    const model = buildModel({ rows: [{ month: '2026-02', profit: 1e21 }, { month: '2026-03', profit: 1e21 + 1e6 }] });
    const result = ok(runOperation(model, { tool: 'compare', measure: 'profit', axis: 'month', prior: '2026-02', current: '2026-03' }));
    expect(result.absolute).not.toBe('0');
    // 1,000,000 / 10^21 = 10^-15: fourteen zeros, then the first significant digit.
    expect(result.relative).toMatchObject({ fraction: `0.${'0'.repeat(14)}1`, exact: false });
    expect(result.relative?.percent).toBe(`0.${'0'.repeat(12)}1`);
    expect(result.claims.find((claim) => claim.id === 'relative')?.value).toBe(`0.${'0'.repeat(12)}1`);

    const cents = buildModel({
      rows: [{ month: '2026-02', profit: '99999999999999999999.99' }, { month: '2026-03', profit: '100000000000000000000.01' }],
      dataset: { fields: { profit: { role: 'measure', unit: 'USD' } } },
    });
    const tiny = ok(runOperation(cents, { tool: 'compare', measure: 'profit', axis: 'month', prior: '2026-02', current: '2026-03' }));
    expect(tiny.absolute).toBe('0.02');
    // 0.02 / 10^20 = 2 × 10^-22.
    expect(tiny.relative).toMatchObject({ fraction: `0.${'0'.repeat(21)}2`, percent: `0.${'0'.repeat(19)}2`, exact: false });

    const down = buildModel({ rows: [{ month: '2026-02', profit: 30000000 }, { month: '2026-03', profit: 29999999 }] });
    expect(ok(runOperation(down, { tool: 'compare', measure: 'profit', axis: 'month', prior: '2026-02', current: '2026-03' })).relative)
      .toMatchObject({ fraction: '-0.00000003', percent: '-0.000003', exact: false });
  });

  it('keeps six digits and the exact flag for ordinary changes', () => {
    const model = buildModel({ rows: [{ month: '2026-02', n: 3 }, { month: '2026-03', n: 4 }, { month: '2026-04', n: 5 }] });
    expect(ok(runOperation(model, { tool: 'compare', measure: 'n', axis: 'month', prior: '2026-02', current: '2026-03' })).relative)
      .toEqual({ numerator: '1', denominator: '3', fraction: '0.333333', percent: '33.3333', exact: false });
    expect(ok(runOperation(model, { tool: 'compare', measure: 'n', axis: 'month', prior: '2026-03', current: '2026-04' })).relative)
      .toEqual({ numerator: '1', denominator: '4', fraction: '0.25', percent: '25', exact: true });
  });

  it('says in which time zone periods were resolved, unless it is UTC', () => {
    const rows: Row[] = [
      { at: '2026-01-31T23:30:00-05:00', orders: 5 },
      { at: '2026-02-01T00:30:00-05:00', orders: 7 },
      { at: '2026-02-28T23:30:00-05:00', orders: 2 },
    ];
    const dataset = (timeZone?: string): DatasetOptions => ({
      fields: { at: { role: 'time', type: 'datetime', format: 'iso-instant' }, orders: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'at', grain: 'month', complete: ['2026-01', '2026-02'], ...(timeZone ? { timeZone } : {}) },
    });
    const request = { tool: 'compare', measure: 'orders', axis: 'at', prior: '2026-01', current: '2026-02' } as const;
    const newYork = ok(runOperation(buildModel({ rows, dataset: dataset('America/New_York') }), request));
    expect(newYork.axis).toEqual({ field: 'at', label: 'At', kind: 'time', grain: 'month', timeZone: 'America/New_York' });
    expect([newYork.prior.value, newYork.current.value]).toEqual(['5', '9']);
    // In UTC the first two of those instants fall in February and the last in March.
    const utc = ok(runOperation(buildModel({ rows: [{ at: '2026-01-15T00:00:00Z', orders: 1 }, ...rows], dataset: dataset('UTC') }), request));
    expect(utc.axis).toEqual({ field: 'at', label: 'At', kind: 'time', grain: 'month' });
    expect([utc.prior.value, utc.current.value]).toEqual(['1', '12']);
    const unset = ok(runOperation(buildModel({ rows: [{ at: '2026-01-15T00:00:00Z', orders: 1 }, ...rows], dataset: dataset() }), request));
    expect(unset.axis.timeZone).toBeUndefined();
    const refused = failed(runOperation(buildModel({ rows, dataset: { ...dataset('America/New_York'), periods: { field: 'at', grain: 'month', timeZone: 'America/New_York', complete: ['2026-01'] } } }), request));
    expect(refused.period).toEqual({ field: 'at', label: 'At', grain: 'month', timeZone: 'America/New_York' });
  });

  it('lists at most fifty addends and still every source', () => {
    const rows: Row[] = [];
    for (let day = 1; day <= 28; day += 1) {
      for (const region of ['West', 'East', 'North']) rows.push({ day: `2026-02-${String(day).padStart(2, '0')}`, region, revenue: day });
    }
    for (const region of ['West', 'East', 'North']) rows.push({ day: '2026-03-01', region, revenue: 10 });
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'day', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-02', current: '2026-03' }));
    expect(result.prior.sources).toHaveLength(84);
    expect(result.prior.addends).toHaveLength(50);
    expect(result.prior.addends?.[0]).toEqual({ value: '1', source: row(0) });
    expect(result.current.addends).toHaveLength(3);
    expect(result.prior.value).toBe('1218');
  });

  it('counts the missing values it could not list', () => {
    const rows: Row[] = [];
    for (let store = 0; store < 60; store += 1) rows.push({ month: '2026-02', store: `S${store}`, revenue: 1 });
    rows.push({ month: '2026-03', store: 'S0', revenue: 1 }, { month: '2026-03', store: 'S1', revenue: 1 });
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const result = failed(runOperation(buildModel({ rows, dataset }), { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toHaveLength(50);
    expect(result.missingCount).toBe(58);
    expect(result.message).toContain('S2 has no Revenue value at 2026-03, and 57 other values are missing');
  });
});

describe('compare: a declared period as the slice', () => {
  const rows: Row[] = [];
  for (const date of ['2026-01-31', '2026-02-01', '2026-02-15', '2026-02-28', '2026-03-01']) {
    rows.push({ date, region: 'West', revenue: 100, open: 7 }, { date, region: 'East', revenue: 90, open: 9 });
  }
  const dataset: DatasetOptions = {
    fields: {
      revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      open: { role: 'measure', aggregation: 'none' },
    },
    rowKey: ['date', 'region'],
    periods: { field: 'date', grain: 'month', complete: ['2026-02'] },
  };
  const model = () => buildModel({ rows, dataset });
  const request = { tool: 'compare', measure: 'revenue', axis: 'region', prior: 'West', current: 'East' } as const;

  it('compares two categories over one complete month', () => {
    const result = ok(runOperation(model(), { ...request, slice: { date: '2026-02' } }));
    expect([result.prior.value, result.current.value, result.absolute]).toEqual(['300', '270', '-30']);
    expect(result.mode).toBe('observations');
    expect(result.filters).toEqual({ date: '2026-02' });
    expect(result.fields).toEqual({
      region: { label: 'Region', kind: 'category' },
      date: { label: 'Date', kind: 'time', grain: 'month' },
    });
    expect(result.prior.addends).toHaveLength(3);
  });

  it('refuses the month that is not complete and the measure that cannot be added', () => {
    const march = failed(runOperation(model(), { ...request, slice: { date: '2026-03' } }));
    expect(march.code).toBe('period-incomplete');
    expect(march.incomplete).toEqual(['2026-03']);
    const open = failed(runOperation(model(), { ...request, measure: 'open', slice: { date: '2026-02' } }));
    expect(open.code).toBe('ambiguous-selection');
    // Without a period, the days are separate observations and one has to be chosen.
    const days = failed(runOperation(model(), request));
    expect(days.code).toBe('ambiguous-selection');
    expect(days.hint).toContain('Choose one Date (field "date")');
    expect(ok(runOperation(model(), { ...request, slice: { date: '2026-02-15' } })).absolute).toBe('-10');
  });
});

describe('compare: two categories inside one complete month of monthly rows', () => {
  const rows: Row[] = [
    { month: '2026-03', region: 'West', segment: 'Ent', revenue: 45000 },
    { month: '2026-03', region: 'West', segment: 'SMB', revenue: 5000 },
    { month: '2026-03', region: 'East', segment: 'Ent', revenue: 15000 },
    { month: '2026-03', region: 'East', segment: 'SMB', revenue: 40000 },
    { month: '2026-04', region: 'West', segment: 'Ent', revenue: 1 },
    { month: '2026-04', region: 'West', segment: 'SMB', revenue: 1 },
    { month: '2026-04', region: 'East', segment: 'Ent', revenue: 1 },
  ];
  const dataset: DatasetOptions = {
    fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
    rowKey: ['month', 'region', 'segment'],
    periods: { field: 'month', grain: 'month', complete: ['2026-03'] },
  };
  const request = { tool: 'compare', measure: 'revenue', axis: 'region', prior: 'West', current: 'East' } as const;

  it('adds the finer rows of each category when the month is complete', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), { ...request, slice: { month: '2026-03' } }));
    expect([result.prior.value, result.current.value, result.absolute]).toEqual(['50000', '55000', '5000']);
    expect(result.relative?.percent).toBe('10');
  });

  it('needs the same segments on both sides, whether or not the month is complete', () => {
    // April is one observation fixed by the slice; the unique row key says what a total is made of.
    const partial = failed(runOperation(buildModel({ rows, dataset }), { ...request, slice: { month: '2026-04' } }));
    expect(partial.code).toBe('missing-value');
    expect(partial.missing).toEqual([{ group: 'SMB', period: 'East' }]);
    expect(partial.notes).toContain('2026-04 is not declared complete, so its values may still change.');
    const declared: DatasetOptions = { ...dataset, periods: { field: 'month', grain: 'month', complete: ['2026-03', '2026-04'] } };
    const unmatched = failed(runOperation(buildModel({ rows, dataset: declared }), { ...request, slice: { month: '2026-04' } }));
    expect(unmatched.code).toBe('missing-value');
    expect(unmatched.missing).toEqual([{ group: 'SMB', period: 'East' }]);
  });

  it('asks for one segment when nothing says what a total is made of', () => {
    // No row key, no partition, and April is not a complete period: the rows are not added.
    const { rowKey: _rowKey, ...undeclared } = dataset;
    const result = failed(runOperation(buildModel({ rows, dataset: undeclared }), { ...request, slice: { month: '2026-04' } }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose one Segment (field "segment") to compare two observations. To compare totals instead, a developer can declare a unique rowKey, or a partition of "revenue", so that no value is counted twice.');
    // The complete month needs no grouping: the host attested it.
    expect(ok(runOperation(buildModel({ rows, dataset: undeclared }), { ...request, slice: { month: '2026-03' } })).absolute).toBe('5000');
  });

  it('asks for one month when several are in play', () => {
    const result = failed(runOperation(buildModel({ rows, dataset }), request));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose one Month (field "month") to compare two observations.');
  });
});

describe('compare: two categories of an additive measure with no time in play', () => {
  // Spend by department and scenario: no date at all. A unique row key says what a total is made of.
  const rows: Row[] = [
    { department: 'Operations', scenario: 'Budget', spend: 1284000 },
    { department: 'Operations', scenario: 'Actual', spend: 1350000 },
    { department: 'Facilities', scenario: 'Budget', spend: 962500 },
    { department: 'Facilities', scenario: 'Actual', spend: 1005500 },
    { department: 'Grants', scenario: 'Budget', spend: 0 },
    { department: 'Grants', scenario: 'Actual', spend: 46000 },
  ];
  const dataset: DatasetOptions = {
    fields: { spend: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
    rowKey: ['department', 'scenario'],
  };
  const request = { tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual' } as const;

  it('compares the two scenario totals, with every addend', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), request));
    expect([result.prior.value, result.current.value, result.absolute]).toEqual(['2246500', '2401500', '155000']);
    expect(result.direction).toBe('up');
    expect(result.mode).toBe('observations');
    expect(result.prior).toEqual({
      key: 'Budget', value: '2246500', sources: [row(0), row(2), row(4)], aggregated: true,
      addends: [{ value: '1284000', source: row(0) }, { value: '962500', source: row(2) }, { value: '0', source: row(4) }],
    });
    expect(result.current.addends?.map((item) => item.value)).toEqual(['1350000', '1005500', '46000']);
    expect(result.claims.map((claim) => [claim.id, claim.value])).toEqual([
      ['prior', '2246500'], ['current', '2401500'], ['net', '155000'], ['relative', '6.8996']],
    );
    expect(result.notes).toEqual(['Each side adds the supplied rows in this slice (3 and 3); groups that were not supplied are not included.']);
  });

  it('needs the same departments on both sides', () => {
    const result = failed(runOperation(buildModel({ rows: rows.slice(0, 5), dataset }), request));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'Grants', period: 'Actual' }]);
  });

  it('accepts a partition of the measure as the grouping, and still matches the finer combinations', () => {
    const partitioned: DatasetOptions = {
      fields: dataset.fields,
      partition: { field: 'department', measure: 'spend', exclusive: true, exhaustive: true },
    };
    expect(ok(runOperation(buildModel({ rows, dataset: partitioned }), request)).absolute).toBe('155000');
    const gap = failed(runOperation(buildModel({ rows: rows.slice(0, 5), dataset: partitioned }), request));
    expect(gap.code).toBe('missing-value');
    expect(gap.missing).toEqual([{ group: 'Grants', period: 'Actual' }]);
  });

  it('does not add when nothing defines the grouping, or the measure is not additive', () => {
    const ungrouped = failed(runOperation(buildModel({ rows, dataset: { fields: dataset.fields } }), request));
    expect(ungrouped.code).toBe('ambiguous-selection');
    expect(ungrouped.hint).toBe('Choose one Department (field "department") to compare two observations. To compare totals instead, a developer can declare a unique rowKey, or a partition of "spend", so that no value is counted twice.');
    const notAdditive: DatasetOptions = { fields: { spend: { role: 'measure', unit: 'USD' } }, rowKey: ['department', 'scenario'] };
    const result = failed(runOperation(buildModel({ rows, dataset: notAdditive }), request));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose one Department (field "department") to compare two observations.');
    // One department is one row a side either way.
    expect(ok(runOperation(buildModel({ rows, dataset: notAdditive }), { ...request, slice: { department: 'Grants' } })).absolute).toBe('46000');
  });

  it('adds with every time field fixed by the slice, and asks for the date when it is not', () => {
    const dated: Row[] = [
      ...rows.map((item) => ({ month: '2026-10', ...item })),
      ...rows.map((item) => ({ month: '2026-09', ...item, spend: 1 })),
    ];
    const keyed: DatasetOptions = { fields: dataset.fields, rowKey: ['month', 'department', 'scenario'] };
    const october = ok(runOperation(buildModel({ rows: dated, dataset: keyed }), { ...request, slice: { month: '2026-10' } }));
    expect(october.absolute).toBe('155000');
    expect(october.filters).toEqual({ month: '2026-10' });
    const open = failed(runOperation(buildModel({ rows: dated, dataset: keyed }), request));
    expect(open.code).toBe('ambiguous-selection');
    expect(open.hint).toBe('Choose one Month (field "month") to compare two observations.');
  });
});
