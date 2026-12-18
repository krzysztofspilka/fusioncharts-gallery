import { describe, expect, it } from 'vitest';
import type { DatasetOptions, IssueResult, OperationResult, RankResult, Row, SourceRef } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, buildModel } from './__fixtures__/model';
import { runOperation } from './index';

const row = (index: number, revision = 1): SourceRef => ({ kind: 'row', revision, row: index });

function ok(result: OperationResult): RankResult {
  if (result.status !== 'ok' || result.tool !== 'rank') {
    throw new Error(`expected a ranking, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result;
}

function failed(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected an issue, got an answer');
  return result;
}

const table = (result: RankResult) => result.entries.map((entry) => [entry.rank, entry.operand.key, entry.operand.value, entry.tied]);

/** One backlog snapshot per date: open tickets by queue. Not additive across dates. */
const BACKLOG_ROWS: Row[] = [
  { date: '2026-03-01', queue: 'Billing', open: 40 },
  { date: '2026-03-01', queue: 'Returns', open: 12 },
  { date: '2026-03-08', queue: 'Returns', open: 30 },
  { date: '2026-03-08', queue: 'Billing', open: 42 },
  { date: '2026-03-08', queue: 'Onboarding', open: 30 },
  { date: '2026-03-08', queue: 'Fraud', open: 7 },
  { date: '2026-03-08', queue: 'Access', open: 30 },
  { date: '2026-03-08', queue: 'Legal', open: null },
];
const BACKLOG: DatasetOptions = {
  fields: {
    date: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
    queue: { role: 'dimension' },
    open: { role: 'measure', unit: 'tickets', aggregation: 'none' },
  },
  rowKey: ['date', 'queue'],
};
const backlog = () => buildModel({ rows: BACKLOG_ROWS, dataset: BACKLOG, revision: 4 });
const LATEST = { tool: 'rank', measure: 'open', by: 'queue', slice: { date: '2026-03-08' } } as const;

describe('rank: a backlog snapshot', () => {
  it('ranks one value per queue, ties sharing a rank in label order (1, 2, 2, 2, 5)', () => {
    const result = ok(runOperation(backlog(), LATEST));
    expect(table(result)).toEqual([
      [1, 'Billing', '42', false],
      [2, 'Access', '30', true],
      [2, 'Onboarding', '30', true],
      [2, 'Returns', '30', true],
      [5, 'Fraud', '7', false],
    ]);
    expect(result.order).toBe('desc');
    expect(result.by).toEqual({ field: 'queue', label: 'Queue' });
    expect(result.totalGroups).toBe(5);
    expect(result.tiesAtCutoff).toBe(false);
    expect(result.missing).toEqual(['Legal']);
    expect(result.filters).toEqual({ date: '2026-03-08' });
    expect(result.request).toEqual({ tool: 'rank', measure: 'open', by: 'queue', slice: { date: '2026-03-08' }, order: 'desc' });
    expect(result.metric).toMatchObject({ field: 'open', unit: 'tickets', aggregation: 'none' });
    expect(result.notes).toEqual([]);
  });

  it('shows every entry tied at the cutoff', () => {
    const result = ok(runOperation(backlog(), { ...LATEST, limit: 2 }));
    expect(table(result)).toEqual([
      [1, 'Billing', '42', false],
      [2, 'Access', '30', true],
      [2, 'Onboarding', '30', true],
      [2, 'Returns', '30', true],
    ]);
    expect(result.tiesAtCutoff).toBe(true);
    expect(result.totalGroups).toBe(5);
    expect(result.request).toMatchObject({ limit: 2 });
  });

  it('cuts cleanly when the limit does not split a tie', () => {
    const one = ok(runOperation(backlog(), { ...LATEST, limit: 1 }));
    expect(table(one)).toEqual([[1, 'Billing', '42', false]]);
    expect(one.tiesAtCutoff).toBe(false);

    const four = ok(runOperation(backlog(), { ...LATEST, limit: 4 }));
    expect(four.entries).toHaveLength(4);
    expect(four.tiesAtCutoff).toBe(false);

    const all = ok(runOperation(backlog(), { ...LATEST, limit: 50 }));
    expect(all.entries).toHaveLength(5);
    expect(all.tiesAtCutoff).toBe(false);
  });

  it('ranks smallest first on request, with the same tie rule', () => {
    const result = ok(runOperation(backlog(), { ...LATEST, order: 'asc', limit: 2 }));
    expect(table(result)).toEqual([
      [1, 'Fraud', '7', false],
      [2, 'Access', '30', true],
      [2, 'Onboarding', '30', true],
      [2, 'Returns', '30', true],
    ]);
    expect(result.tiesAtCutoff).toBe(true);
  });

  it('gives a rank claim and a value claim per entry, each with its source row', () => {
    const result = ok(runOperation(backlog(), { ...LATEST, limit: 1 }));
    const shared = { metric: 'open', operation: 'rank', filters: { date: '2026-03-08' }, revision: 4, observations: ['2026-03-08'] };
    expect(result.claims).toEqual([
      { ...shared, id: 'rank:Billing', kind: 'rank', unit: null, subject: 'Billing', value: '1', sources: [row(3, 4)] },
      { ...shared, id: 'value:Billing', kind: 'value', unit: 'tickets', subject: 'Billing', value: '42', sources: [row(3, 4)] },
    ]);
    const full = ok(runOperation(backlog(), LATEST));
    expect(full.claims.map((claim) => claim.id)).toEqual([
      'rank:Billing', 'value:Billing', 'rank:Access', 'value:Access', 'rank:Onboarding', 'value:Onboarding',
      'rank:Returns', 'value:Returns', 'rank:Fraud', 'value:Fraud',
    ]);
    expect(full.claims.find((claim) => claim.id === 'rank:Returns')).toMatchObject({ value: '2', sources: [row(2, 4)] });
    expect(JSON.parse(JSON.stringify(full))).toEqual(full);
  });

  it('refuses to add open tickets across dates and names the field to fix', () => {
    const result = failed(runOperation(backlog(), { tool: 'rank', measure: 'open', by: 'queue' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toContain('Open is not declared additive');
    expect(result.hint).toContain('Choose one Date (field "date")');
    expect(result.claims).toEqual([]);
  });

  it('orders ties by label with a locale-independent comparison', () => {
    const rows: Row[] = ['b', 'a', 'Z', 'é', 'B', 'z'].map((queue) => ({ queue, open: 5 }));
    const result = ok(runOperation(buildModel({ rows }), { tool: 'rank', measure: 'open', by: 'queue' }));
    expect(result.entries.map((entry) => entry.operand.key)).toEqual(['B', 'Z', 'a', 'b', 'z', 'é']);
    expect(result.entries.every((entry) => entry.rank === 1 && entry.tied)).toBe(true);
  });
});

describe('rank: repeated groups', () => {
  it('names the field to fix when rows repeat inside one observation of a non-additive measure', () => {
    const rows: Row[] = [
      { region: 'West', product: 'A', margin: 0.2 },
      { region: 'West', product: 'B', margin: 0.3 },
      { region: 'East', product: 'A', margin: 0.1 },
    ];
    const model = buildModel({ rows });
    const result = failed(runOperation(model, { tool: 'rank', measure: 'margin', by: 'region' }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toContain('Choose one Product (field "product")');
    expect(result.hint).toBe(`Choose one Product (field "product") to rank a single observation. If these values can be added, a developer can declare aggregation: 'sum' on "margin".`);

    const fixed = ok(runOperation(model, { tool: 'rank', measure: 'margin', by: 'region', slice: { product: 'A' } }));
    expect(table(fixed)).toEqual([[1, 'West', '0.2', false], [2, 'East', '0.1', false]]);
  });

  it('never adds a rate, and does not suggest declaring it additive', () => {
    const rows: Row[] = [
      { market: 'US', channel: 'web', conversion: 2.5 },
      { market: 'US', channel: 'app', conversion: 4 },
      { market: 'DE', channel: 'web', conversion: 3 },
    ];
    const dataset: DatasetOptions = { fields: { conversion: { role: 'measure', unit: '%', percentScale: 'percent', aggregation: 'sum' } } };
    const result = failed(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'conversion', by: 'market' }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toContain('Conversion is a rate, and rates are not added');
    expect(result.hint).toBe('Choose one Channel (field "channel") to rank a single observation.');
  });

  it('adds the rows of an additive measure and marks the operands as aggregated', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
    const result = ok(runOperation(model, { tool: 'rank', measure: 'revenue', by: 'region' }));
    expect(table(result)).toEqual([[1, 'West', '120000', false], [2, 'East', '105000', false]]);
    expect(result.entries[0]?.operand).toEqual({
      key: 'West', value: '120000', sources: [row(0), row(2)], aggregated: true,
      addends: [{ value: '70000', source: row(0) }, { value: '50000', source: row(2) }],
    });
    expect(result.claims.find((claim) => claim.id === 'value:West')).toMatchObject({ observations: [], sources: [row(0), row(2)] });
    expect(result.notes).toEqual(['Each Region value adds the supplied rows for that Region in this slice.']);

    const march = ok(runOperation(model, { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } }));
    expect(table(march)).toEqual([[1, 'East', '55000', false], [2, 'West', '50000', false]]);
    expect(march.entries[0]?.operand.aggregated).toBe(false);
    expect(march.entries[0]?.operand.addends).toBeUndefined();
    expect(march.fields).toEqual({ month: { label: 'Month', kind: 'time', grain: 'month' } });
  });

  it('does not rank two months of West against one month of East, with or without a declared grid', () => {
    const undeclared: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    for (const dataset of [undeclared, REVENUE_DATASET]) {
      const model = buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset });
      const result = failed(runOperation(model, { tool: 'rank', measure: 'revenue', by: 'region' }));
      expect(result.status).toBe('needs-input');
      expect(result.code).toBe('missing-value');
      expect(result.missing).toEqual([{ group: 'East', period: '2026-03' }]);
      expect(result.message).toBe('East has no Revenue value at 2026-03. A missing value is unknown, not zero, so totals over this slice cannot be ranked against each other.');
      expect(result.claims).toEqual([]);
      // The refusal names the time field, so its keys can be shown as dates.
      expect(result.fields).toEqual({ month: { label: 'Month', kind: 'time', grain: 'month' } });
      // One month at a time is one observation per region.
      expect(table(ok(runOperation(model, { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-02' } })))).toEqual([
        [1, 'West', '70000', false], [2, 'East', '50000', false],
      ]);
    }
  });

  it('treats a null inside a total like an absent row', () => {
    const rows: Row[] = [...REVENUE_ROWS.slice(0, 3), { month: '2026-03', region: 'East', revenue: null }];
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { tool: 'rank', measure: 'revenue', by: 'region' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'East', period: '2026-03' }]);
  });

  it('needs every finer combination at every time key, not just every group', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', segment: 'Ent', revenue: 10 },
      { month: '2026-02', region: 'West', segment: 'SMB', revenue: 20 },
      { month: '2026-03', region: 'West', segment: 'Ent', revenue: 15 },
      { month: '2026-02', region: 'East', segment: 'Ent', revenue: 5 },
      { month: '2026-03', region: 'East', segment: 'Ent', revenue: 6 },
    ];
    const dataset: DatasetOptions = { fields: { revenue: { role: 'measure', aggregation: 'sum' } } };
    const result = failed(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'revenue', by: 'region' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'West · SMB', period: '2026-03' }]);
  });

  it('counts the gaps it could not list', () => {
    const rows: Row[] = [];
    for (let store = 0; store < 80; store += 1) rows.push({ month: '2026-02', region: `R${store}`, revenue: 10 });
    rows.push({ month: '2026-03', region: 'R0', revenue: 5 });
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { tool: 'rank', measure: 'revenue', by: 'region' }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toHaveLength(50);
    expect(result.missingCount).toBe(79);
    expect(result.message).toContain('R1 has no Revenue value at 2026-03, and 78 other values are missing');
  });

  it('reports a missing value when no group has one', () => {
    const rows: Row[] = [{ queue: 'A', open: null, seen: 1 }, { queue: 'B', open: null, seen: 2 }, { queue: 'C', open: 1, seen: 3 }];
    const dataset: DatasetOptions = { fields: { open: { role: 'measure' }, seen: { role: 'dimension' } } };
    const none = failed(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'open', by: 'queue', slice: { seen: '1' } }));
    expect(none.code).toBe('missing-value');
    expect(none.missing).toEqual([{ group: 'A', period: '' }]);
  });
});

describe('rank: a filter on the ranked field', () => {
  it('is not applied, and the answer says so', () => {
    const result = ok(runOperation(backlog(), { ...LATEST, slice: { date: '2026-03-08', queue: 'Fraud' } }));
    expect(result.totalGroups).toBe(5);
    expect(result.filters).toEqual({ date: '2026-03-08' });
    expect(result.request).toMatchObject({ slice: { date: '2026-03-08' } });
    expect(result.notes).toEqual(['The filter on Queue was not applied, because Queue is what is being ranked.']);
  });
});

describe('rank: bad requests', () => {
  it('reports unknown fields, keys and options', () => {
    const model = backlog();
    expect(failed(runOperation(model, { ...LATEST, measure: 'closed' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { ...LATEST, by: 'team' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { ...LATEST, by: 'date' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { ...LATEST, by: 'open' })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { ...LATEST, slice: { date: '2026-03-15' } })).code).toBe('unknown-key');
    expect(failed(runOperation(model, { ...LATEST, slice: { team: 'x' } })).code).toBe('unknown-field');
    expect(failed(runOperation(model, { ...LATEST, limit: 0 })).code).toBe('invalid-request');
    expect(failed(runOperation(model, { ...LATEST, limit: 1.5 })).code).toBe('invalid-request');
    expect(failed(runOperation(model, { ...LATEST, order: 'best' as never })).code).toBe('invalid-request');
  });

  it('does not rank by a hidden field', () => {
    const rows: Row[] = [{ customer_email: 'a@example.com', open: 1 }, { customer_email: 'b@example.com', open: 2 }];
    const model = buildModel({ rows, hidden: ['customer_email'] });
    expect(failed(runOperation(model, { tool: 'rank', measure: 'open', by: 'customer_email' })).code).toBe('unknown-field');
  });

  it('refuses a ranking across currencies', () => {
    const rows: Row[] = [
      { market: 'US', sales: 100, currency: 'USD' },
      { market: 'DE', sales: 120, currency: 'EUR' },
    ];
    const dataset: DatasetOptions = { fields: { sales: { role: 'measure', currencyField: 'currency' }, currency: { role: 'dimension' } } };
    const result = failed(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'sales', by: 'market' }));
    expect(result.code).toBe('mixed-currency');
  });
});

describe('rank: a declared period as the slice', () => {
  // Daily rows under monthly periods: "in February" names 2026-02 on the date field.
  const rows: Row[] = [];
  const days = ['2026-01-30', '2026-01-31', '2026-02-01', '2026-02-15', '2026-02-28', '2026-03-01', '2026-03-09'];
  days.forEach((date, index) => {
    rows.push({ date, region: 'West', revenue: 100 + index, open: 10 + index });
    rows.push({ date, region: 'East', revenue: 200 - index, open: 30 - index });
  });
  const dataset: DatasetOptions = {
    fields: {
      date: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
      region: { role: 'dimension' },
      revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      open: { role: 'measure', unit: 'tickets', aggregation: 'none' },
    },
    rowKey: ['date', 'region'],
    periods: { field: 'date', grain: 'month', complete: ['2026-02', '2026-03'] },
  };
  const model = () => buildModel({ rows, dataset });

  it('ranks the totals of a complete month', () => {
    const result = ok(runOperation(model(), { tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-02' } }));
    // West 102 + 103 + 104, East 198 + 197 + 196.
    expect(table(result)).toEqual([[1, 'East', '591', false], [2, 'West', '309', false]]);
    expect(result.filters).toEqual({ date: '2026-02' });
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'month' } });
    expect(result.entries[1]?.operand).toMatchObject({ aggregated: true, sources: [row(4), row(6), row(8)] });
    expect(result.entries[1]?.operand.addends?.map((item) => item.value)).toEqual(['102', '103', '104']);
    expect(result.claims[0]).toMatchObject({ id: 'rank:East', observations: ['2026-02'], filters: { date: '2026-02' } });
  });

  it('still ranks a single day', () => {
    const result = ok(runOperation(model(), { tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-03-09' } }));
    expect(table(result)).toEqual([[1, 'East', '194', false], [2, 'West', '106', false]]);
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'day' } });
  });

  it('refuses a month that is not complete', () => {
    const result = failed(runOperation(model(), { tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-01' } }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('period-incomplete');
    expect(result.incomplete).toEqual(['2026-01']);
    expect(result.filters).toEqual({ date: '2026-01' });
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'month' } });
  });

  it('refuses to add a measure that is not additive over the month', () => {
    const result = failed(runOperation(model(), { tool: 'rank', measure: 'open', by: 'region', slice: { date: '2026-02' } }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('Open is not declared additive, so its values within 2026-02 are not combined.');
    expect(result.hint).toBe('Choose one observed Date.');
  });

  it('does not accept a month that is not in the data, or a month key on monthly rows', () => {
    expect(failed(runOperation(model(), { tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-06' } })).code).toBe('unknown-key');
    const monthly = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
    expect(failed(runOperation(monthly, { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-04' } })).code).toBe('unknown-key');
  });

  it('notes a same-grain period that is not complete instead of refusing its one observation', () => {
    const partial: Row[] = [...REVENUE_ROWS, { month: '2026-04', region: 'West', revenue: 9 }, { month: '2026-04', region: 'East', revenue: 4 }];
    const result = ok(runOperation(buildModel({ rows: partial, dataset: REVENUE_DATASET }), { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-04' } }));
    expect(table(result)).toEqual([[1, 'West', '9', false], [2, 'East', '4', false]]);
    expect(result.notes).toEqual(['2026-04 is not declared complete, so its values may still change.']);
  });
});

describe('rank: declarations that disable it, and series that are not pooled', () => {
  it('is not available while the declared row key repeats', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } }));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
    expect(result.message).toBe('Some rows repeat the declared row key, so values cannot be matched or added without counting one twice.');
  });

  const chart: Row[] = [
    { category: 'Feb', series: 'Revenue', value: 120000 }, { category: 'Mar', series: 'Revenue', value: 105000 },
    { category: 'Feb', series: 'Margin %', value: 31 }, { category: 'Mar', series: 'Margin %', value: 29 },
  ];

  it('does not fold the series of an undescribed chart into each ranked category', () => {
    const additive: DatasetOptions = { fields: { value: { role: 'measure', aggregation: 'sum' } } };
    const model = buildModel({ rows: chart, dataset: additive, origin: 'chart' });
    const result = failed(runOperation(model, { tool: 'rank', measure: 'value', by: 'category' }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toContain('This chart has more than one Series');
    expect(table(ok(runOperation(model, { tool: 'rank', measure: 'value', by: 'category', slice: { series: 'Revenue' } })))).toEqual([
      [1, 'Feb', '120000', false], [2, 'Mar', '105000', false],
    ]);
  });

  it('ranks the series themselves at one category when asked to', () => {
    const model = buildModel({ rows: chart, origin: 'chart' });
    const result = ok(runOperation(model, { tool: 'rank', measure: 'value', by: 'series', slice: { category: 'Mar' } }));
    expect(table(result)).toEqual([[1, 'Revenue', '105000', false], [2, 'Margin %', '29', false]]);
  });

  it('pools nothing differently for rows: the rule is about charts nobody described', () => {
    const additive: DatasetOptions = { fields: { value: { role: 'measure', aggregation: 'sum' } } };
    const result = ok(runOperation(buildModel({ rows: chart, dataset: additive }), { tool: 'rank', measure: 'value', by: 'category' }));
    expect(table(result)).toEqual([[1, 'Feb', '120031', false], [2, 'Mar', '105029', false]]);
  });
});
