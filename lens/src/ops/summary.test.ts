import { describe, expect, it } from 'vitest';
import type { DatasetOptions, IssueResult, OperationResult, Row, SourceRef, SummaryResult } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, TICKET_ROWS, buildModel } from './__fixtures__/model';
import { runOperation } from './index';

const row = (index: number, revision = 1): SourceRef => ({ kind: 'row', revision, row: index });

function ok(result: OperationResult): SummaryResult {
  if (result.status !== 'ok' || result.tool !== 'summary') {
    throw new Error(`expected a summary, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result;
}

function failed(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected an issue, got an answer');
  return result;
}

describe('summary: counts, minimum and maximum', () => {
  it('summarizes the two ticket rows without a total', () => {
    const result = ok(runOperation(buildModel({ rows: TICKET_ROWS, revision: 2 }), { tool: 'summary', measure: 'tickets' }));
    expect(result.count).toEqual({ valid: 2, missing: 0 });
    expect(result.min).toEqual({
      key: '2026-03-02', value: '35', sources: [row(0, 2)], aggregated: false, identity: [{ field: 'date', value: '2026-03-02' }],
    });
    expect(result.max).toEqual({
      key: '2026-03-09', value: '42', sources: [row(1, 2)], aggregated: false, identity: [{ field: 'date', value: '2026-03-09' }],
    });
    // The key is a day, and the result says so: nothing has to be guessed from its shape.
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'day' } });
    // The same rows could be snapshots: nothing declares that tickets may be added.
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toBe(`Tickets is not declared additive (aggregation: 'sum'), so its values are not added.`);
    expect(result.request).toEqual({ tool: 'summary', measure: 'tickets', slice: {} });
    expect(result.claims.map((claim) => claim.id)).toEqual(['count', 'missing', 'min', 'max']);
    const shared = { metric: 'tickets', operation: 'summary', subject: null, filters: {}, revision: 2 };
    expect(result.claims).toEqual([
      { ...shared, id: 'count', kind: 'count', unit: null, value: '2', observations: [], sources: [row(0, 2), row(1, 2)] },
      { ...shared, id: 'missing', kind: 'count', unit: null, value: '0', observations: [], sources: [] },
      { ...shared, id: 'min', kind: 'value', unit: null, value: '35', observations: ['2026-03-02'], sources: [row(0, 2)] },
      { ...shared, id: 'max', kind: 'value', unit: null, value: '42', observations: ['2026-03-09'], sources: [row(1, 2)] },
    ]);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('counts missing values separately and never treats them as zero', () => {
    const rows: Row[] = [
      { date: '2026-03-01', tickets: 5 },
      { date: '2026-03-02', tickets: null },
      { date: '2026-03-03', tickets: '' },
      { date: '2026-03-04', tickets: 0 },
      { date: '2026-03-05', tickets: -3 },
    ];
    const dataset: DatasetOptions = { fields: { tickets: { role: 'measure', aggregation: 'sum' } }, rowKey: ['date'] };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'tickets' }));
    expect(result.count).toEqual({ valid: 3, missing: 2 });
    expect(result.min).toMatchObject({ key: '2026-03-05', value: '-3' });
    expect(result.max).toMatchObject({ key: '2026-03-01', value: '5' });
    expect(result.claims.find((claim) => claim.id === 'missing')).toMatchObject({ value: '2', sources: [row(1), row(2)] });
    // Additive and keyed, but two values are unknown: no total.
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toContain('2 values are missing');
  });

  it('names the first source row for a tied extreme and says how many tie', () => {
    const result = ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET }), { tool: 'summary', measure: 'revenue' }));
    expect(result.min).toEqual({
      key: '2026-02 · East', value: '50000', sources: [row(1)], aggregated: false,
      identity: [{ field: 'month', value: '2026-02' }, { field: 'region', value: 'East' }],
    });
    expect(result.max).toEqual({
      key: '2026-02 · West', value: '70000', sources: [row(0)], aggregated: false,
      identity: [{ field: 'month', value: '2026-02' }, { field: 'region', value: 'West' }],
    });
    expect(result.fields).toEqual({
      month: { label: 'Month', kind: 'time', grain: 'month' },
      region: { label: 'Region', kind: 'category' },
    });
    expect(result.notes).toContain('The minimum occurs at 2 observations; the first in source order is shown.');
  });

  it('labels an extreme with the fields the slice leaves open', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
    const result = ok(runOperation(model, { tool: 'summary', measure: 'revenue', slice: { month: '2026-03' } }));
    expect(result.filters).toEqual({ month: '2026-03' });
    expect(result.count).toEqual({ valid: 2, missing: 0 });
    expect(result.min).toMatchObject({ key: 'West', value: '50000', sources: [row(2)] });
    expect(result.max).toMatchObject({ key: 'East', value: '55000', sources: [row(3)] });
    expect(result.claims.find((claim) => claim.id === 'count')).toMatchObject({ observations: ['2026-03'], filters: { month: '2026-03' } });
  });
});

describe('summary: totals', () => {
  it('totals an additive measure with a unique row key', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, revision: 7 });
    const result = ok(runOperation(model, { tool: 'summary', measure: 'revenue', slice: { month: '2026-02' } }));
    expect(result.total).toEqual({
      key: 'total', value: '120000', sources: [row(0, 7), row(1, 7)], aggregated: true,
      addends: [{ value: '70000', source: row(0, 7) }, { value: '50000', source: row(1, 7) }],
    });
    expect(result.min.identity).toEqual([{ field: 'region', value: 'East' }]);
    expect(result.totalWithheld).toBeUndefined();
    expect(result.claims.map((claim) => claim.id)).toEqual(['count', 'missing', 'min', 'max', 'total']);
    expect(result.claims.find((claim) => claim.id === 'total')).toEqual({
      id: 'total', kind: 'value', metric: 'revenue', unit: 'USD', operation: 'summary', subject: null, value: '120000',
      observations: ['2026-02'], filters: { month: '2026-02' }, sources: [row(0, 7), row(1, 7)], revision: 7,
    });
    expect(result.notes).toContain('The total adds the 2 supplied values in this slice only.');
  });

  it('never totals a snapshot measure across dates', () => {
    const rows: Row[] = [
      { date: '2026-03-01', open: 40 },
      { date: '2026-03-08', open: 42 },
    ];
    const dataset: DatasetOptions = { fields: { open: { role: 'measure', unit: 'tickets', aggregation: 'none' } }, rowKey: ['date'] };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'open' }));
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toBe(`Open is not declared additive (aggregation: 'sum'), so its values are not added.`);
    expect(result.claims.some((claim) => claim.id === 'total')).toBe(false);
    expect(result.count).toEqual({ valid: 2, missing: 0 });
  });

  it('never totals a rate', () => {
    const rows: Row[] = [{ market: 'US', conversion: 0.02 }, { market: 'DE', conversion: 0.03 }];
    const dataset: DatasetOptions = {
      fields: { conversion: { role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'sum' } },
      rowKey: ['market'],
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'conversion' }));
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toBe('Conversion is a rate, and rates are not added.');
    expect(result.min).toMatchObject({ key: 'US', value: '2' });
    expect(result.max).toMatchObject({ key: 'DE', value: '3' });
  });

  it('needs a defined grouping: no key, a duplicated key, or a partition of another measure give no total', () => {
    const additive: DatasetOptions = { fields: { revenue: { role: 'measure', aggregation: 'sum' } } };
    const noKey = ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: additive }), { tool: 'summary', measure: 'revenue' }));
    expect(noKey.total).toBeNull();
    expect(noKey.totalWithheld).toBe('No unique row key or partition is declared, so a total could count a value twice.');

    const duplicated = buildModel({ rows: [...REVENUE_ROWS, REVENUE_ROWS[0] as Row], dataset: { ...additive, rowKey: ['month', 'region'] } });
    const result = ok(runOperation(duplicated, { tool: 'summary', measure: 'revenue' }));
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toBe('Some rows repeat the declared row key, so a total could count a value twice.');

    const { rowKey: _rowKey, ...partitioned } = REVENUE_DATASET;
    const byPartition = ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: partitioned }), { tool: 'summary', measure: 'revenue' }));
    expect(byPartition.total?.value).toBe('225000');
  });

  it('keeps source precision in a total', () => {
    const rows: Row[] = [{ id: 'a', amount: '0.10' }, { id: 'b', amount: '0.20' }, { id: 'c', amount: '1234.50' }];
    const dataset: DatasetOptions = {
      fields: { id: { role: 'dimension' }, amount: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['id'],
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'amount' }));
    expect(result.total?.value).toBe('1234.80');
    expect(result.min.value).toBe('0.10');
  });
});

describe('summary: currency, unknown fields and empty slices', () => {
  const rows: Row[] = [
    { market: 'US', sales: 100, currency: 'USD' },
    { market: 'CA', sales: 70, currency: 'USD' },
    { market: 'DE', sales: 120, currency: 'EUR' },
  ];
  const dataset: DatasetOptions = {
    fields: { sales: { role: 'measure', aggregation: 'sum', currencyField: 'currency' }, currency: { role: 'dimension' } },
    rowKey: ['market'],
  };

  it('blocks a summary across currencies, keeping the counts it established', () => {
    const result = failed(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'sales' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('mixed-currency');
    expect(result.claims.map((claim) => [claim.id, claim.value])).toEqual([['count', '3'], ['missing', '0']]);
  });

  it('totals one currency once the slice fixes it', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'summary', measure: 'sales', slice: { currency: 'USD' } }));
    expect(result.total?.value).toBe('170');
    expect(result.metric).toMatchObject({ unit: 'USD', currency: 'USD' });
    expect(result.claims.find((claim) => claim.id === 'total')?.unit).toBe('USD');
  });

  it('cannot verify a currency whose field is unusable', () => {
    const result = failed(runOperation(buildModel({ rows, dataset, unusable: ['currency'] }), { tool: 'summary', measure: 'sales' }));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
  });

  it('reports unknown fields, unknown keys and slices with no values', () => {
    const model = buildModel({ rows: [...rows, { market: 'FR', sales: null, currency: 'EUR' }], dataset });
    expect(failed(runOperation(model, { tool: 'summary', measure: 'profit' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { tool: 'summary', measure: 'market' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { tool: 'summary', measure: 'sales', slice: { market: 'JP' } })).code).toBe('unknown-key');
    expect(failed(runOperation(model, { tool: 'summary', measure: 'sales', slice: { country: 'JP' } })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { tool: 'summary', measure: 'sales', slice: { market: 'US', currency: 'EUR' } })).code).toBe('no-data');
    const empty = failed(runOperation(model, { tool: 'summary', measure: 'sales', slice: { market: 'FR' } }));
    expect(empty.code).toBe('no-data');
    expect(empty.claims.map((claim) => [claim.id, claim.value])).toEqual([['count', '0'], ['missing', '1']]);
  });
});

describe('summary: totals a declaration contradicts', () => {
  it('gives count, minimum and maximum but no total while the declared row key repeats', () => {
    // The partition would otherwise count as a defined grouping.
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
    const result = ok(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { tool: 'summary', measure: 'revenue' }));
    expect(result.count).toEqual({ valid: 5, missing: 0 });
    expect(result.min.value).toBe('50000');
    expect(result.max.value).toBe('70000');
    expect(result.total).toBeNull();
    expect(result.totalWithheld).toBe('Some rows repeat the declared row key, so a total could count a value twice.');
    expect(result.claims.map((claim) => claim.id)).toEqual(['count', 'missing', 'min', 'max']);
  });

  const withControl: DatasetOptions = {
    ...REVENUE_DATASET,
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '110000' } },
  };

  it('withholds a period total that disagrees with its control total', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: withControl });
    const march = ok(runOperation(model, { tool: 'summary', measure: 'revenue', slice: { month: '2026-03' } }));
    expect(march.total).toBeNull();
    expect(march.totalWithheld).toBe('The supplied values add up to 105000 for 2026-03, but the control total is 110000: a gap of 5000. No total is given until they agree.');
    expect(march.claims.some((claim) => claim.id === 'total')).toBe(false);
    expect(march.min.value).toBe('50000');
    // A total over both months contains the contradicted one.
    expect(ok(runOperation(model, { tool: 'summary', measure: 'revenue' })).total).toBeNull();
  });

  it('still totals what the control total is not about', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: withControl });
    // February has no control total; one region is not the whole partition.
    expect(ok(runOperation(model, { tool: 'summary', measure: 'revenue', slice: { month: '2026-02' } })).total?.value).toBe('120000');
    const west = ok(runOperation(model, { tool: 'summary', measure: 'revenue', slice: { month: '2026-03', region: 'West' } }));
    expect(west.total?.value).toBe('50000');
    const agreed: DatasetOptions = {
      ...REVENUE_DATASET,
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '105000' } },
    };
    expect(ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: agreed }), { tool: 'summary', measure: 'revenue', slice: { month: '2026-03' } })).total?.value).toBe('105000');
  });
});

describe('summary: the series of a chart nobody described', () => {
  const rows: Row[] = [
    { category: 'Feb', series: 'Revenue', value: 120000 }, { category: 'Mar', series: 'Revenue', value: 105000 },
    { category: 'Feb', series: 'Margin %', value: 31 }, { category: 'Mar', series: 'Margin %', value: 29 },
  ];

  it('does not take a minimum from one series and a maximum from another', () => {
    const model = buildModel({ rows, origin: 'chart' });
    const result = failed(runOperation(model, { tool: 'summary', measure: 'value' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('This chart has more than one Series, and nothing says they measure the same thing, so their values are not put together.');
    expect(result.claims).toEqual([]);
    const one = ok(runOperation(model, { tool: 'summary', measure: 'value', slice: { series: 'Margin %' } }));
    expect([one.min.value, one.max.value]).toEqual(['29', '31']);
    expect(one.min.sources).toEqual([{ kind: 'point', revision: 1, row: 3, seriesIndex: 0, categoryIndex: 3, series: 'Margin %', category: 'Mar' }]);
  });

  it('summarizes across series once the host says they are one metric', () => {
    for (const dataset of [
      { fields: { series: { role: 'dimension', label: 'Region' } } },
      { fields: { value: { role: 'measure', aggregation: 'sum' } }, partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true } },
    ] as DatasetOptions[]) {
      const result = ok(runOperation(buildModel({ rows, dataset, origin: 'chart' }), { tool: 'summary', measure: 'value' }));
      expect(result.count.valid).toBe(4);
    }
    // The same rows passed to explore() are not a chart, and the host supplied them as one table.
    expect(runOperation(buildModel({ rows }), { tool: 'summary', measure: 'value' }).status).toBe('ok');
  });
});

describe('summary: a declared period as the slice', () => {
  const rows: Row[] = [
    { date: '2026-02-01', region: 'West', revenue: 140, open: 4 },
    { date: '2026-02-15', region: 'West', revenue: 160, open: 6 },
    { date: '2026-02-15', region: 'East', revenue: 190, open: 2 },
    { date: '2026-03-02', region: 'West', revenue: 220, open: 5 },
  ];
  const dataset: DatasetOptions = {
    fields: {
      revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      open: { role: 'measure', aggregation: 'none' },
    },
    rowKey: ['date', 'region'],
    periods: { field: 'date', grain: 'month', complete: ['2026-02'] },
  };
  const model = () => buildModel({ rows, dataset });

  it('summarizes the days of a complete month and names each extreme by its day', () => {
    const result = ok(runOperation(model(), { tool: 'summary', measure: 'revenue', slice: { date: '2026-02' } }));
    expect(result.count).toEqual({ valid: 3, missing: 0 });
    expect(result.total?.value).toBe('490');
    expect(result.min).toMatchObject({
      key: '2026-02-01 · West', value: '140',
      identity: [{ field: 'date', value: '2026-02-01' }, { field: 'region', value: 'West' }],
    });
    expect(result.filters).toEqual({ date: '2026-02' });
    // One field, two grains: the filter is a month and the extremes are days. `fields` has one
    // entry per field, so it describes the filter; the day is carried as written.
    expect(result.fields).toEqual({
      date: { label: 'Date', kind: 'time', grain: 'month' },
      region: { label: 'Region', kind: 'category' },
    });
    expect(result.claims.find((claim) => claim.id === 'total')).toMatchObject({ observations: ['2026-02'], value: '490' });
  });

  it('refuses a month that is not complete, and a measure that cannot be added', () => {
    const march = failed(runOperation(model(), { tool: 'summary', measure: 'revenue', slice: { date: '2026-03' } }));
    expect(march.code).toBe('period-incomplete');
    expect(march.incomplete).toEqual(['2026-03']);
    const open = failed(runOperation(model(), { tool: 'summary', measure: 'open', slice: { date: '2026-02' } }));
    expect(open.code).toBe('ambiguous-selection');
    // One observed day is always available.
    expect(ok(runOperation(model(), { tool: 'summary', measure: 'open', slice: { date: '2026-02-15' } })).count.valid).toBe(2);
  });
});
