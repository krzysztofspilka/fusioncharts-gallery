/**
 * Rank by change: "which customers rose the most", "which queue has the largest rise".
 * The groups of one dimension ordered by current − prior between two observations.
 */
import { describe, expect, it } from 'vitest';
import type { DatasetOptions, IssueResult, OperationResult, RankResult, Row, SourceRef, ToolName } from '../types';
import { TOOL_NAMES } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, buildModel, revenueDataset } from './__fixtures__/model';
import { checkEligibility, runOperation } from './index';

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
const table = (result: RankResult) =>
  result.entries.map((entry) => [entry.rank, entry.operand.key, entry.operand.value, entry.prior?.value, entry.current?.value, entry.tied]);

const FEB_MAR = { axis: 'month', prior: '2026-02', current: '2026-03' } as const;

describe('rank by change: a flow', () => {
  const model = () => buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, revision: 7 });
  const request = { tool: 'rank', measure: 'revenue', by: 'region', change: FEB_MAR } as const;

  it('puts the largest increase first, and keeps the two values behind each change', () => {
    const result = ok(runOperation(model(), request));
    expect(table(result)).toEqual([
      [1, 'East', '5000', '50000', '55000', false],
      [2, 'West', '-20000', '70000', '50000', false],
    ]);
    expect(result.order).toBe('desc');
    expect(result.change).toEqual({ axis: { field: 'month', label: 'Month', kind: 'time', grain: 'month' }, prior: '2026-02', current: '2026-03' });
    expect(result.request).toEqual({ tool: 'rank', measure: 'revenue', by: 'region', slice: {}, order: 'desc', change: FEB_MAR });
    expect(result.totalGroups).toBe(2);
    expect(result.missing).toEqual([]);
    expect(result.fields).toEqual({ month: { label: 'Month', kind: 'time', grain: 'month' } });
    const [east] = result.entries;
    expect(east?.operand).toEqual({ key: 'East', value: '5000', sources: [row(1, 7), row(3, 7)], aggregated: false });
    expect(east?.prior).toEqual({ key: '2026-02', value: '50000', sources: [row(1, 7)], aggregated: false });
    expect(east?.current).toEqual({ key: '2026-03', value: '55000', sources: [row(3, 7)], aggregated: false });
  });

  it('cites a rank and a change for each entry, and no value or total', () => {
    const result = ok(runOperation(model(), request));
    const shared = { metric: 'revenue', operation: 'rank', filters: {}, revision: 7, observations: ['2026-02', '2026-03'] };
    expect(result.claims).toEqual([
      { ...shared, id: 'rank:East', kind: 'rank', unit: null, subject: 'East', value: '1', sources: [row(1, 7), row(3, 7)] },
      { ...shared, id: 'change:East', kind: 'change', unit: 'USD', subject: 'East', value: '5000', sources: [row(1, 7), row(3, 7)] },
      { ...shared, id: 'rank:West', kind: 'rank', unit: null, subject: 'West', value: '2', sources: [row(0, 7), row(2, 7)] },
      { ...shared, id: 'change:West', kind: 'change', unit: 'USD', subject: 'West', value: '-20000', sources: [row(0, 7), row(2, 7)] },
    ]);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('puts the largest decrease first when asked for the other order', () => {
    const result = ok(runOperation(model(), { ...request, order: 'asc' }));
    expect(table(result).map((entry) => [entry[0], entry[1], entry[2]])).toEqual([[1, 'West', '-20000'], [2, 'East', '5000']]);
    expect(result.order).toBe('asc');
  });

  it('puts the two observations in chronological order and says so', () => {
    const result = ok(runOperation(model(), { ...request, change: { axis: 'month', prior: '2026-03', current: '2026-02' } }));
    expect(result.change).toMatchObject({ prior: '2026-02', current: '2026-03' });
    expect(result.request).toMatchObject({ change: FEB_MAR });
    expect(table(result)[0]?.slice(0, 3)).toEqual([1, 'East', '5000']);
    expect(result.notes).toEqual(['The two sides were put in chronological order: 2026-02 to 2026-03.']);
  });

  it('needs no partition and no control totals, and is not stopped by one that disagrees', () => {
    const dataset = revenueDataset({
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '110000' } },
    });
    expect(table(ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), request)))).toHaveLength(2);
    const { partition: _partition, rowKey: _rowKey, periods: _periods, ...bare } = REVENUE_DATASET;
    expect(table(ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: bare }), request)))).toHaveLength(2);
  });

  it('refuses a declared period that is not complete, as compare does', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-04', region: 'West', revenue: 1 }, { month: '2026-04', region: 'East', revenue: 2 }];
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { ...request, change: { axis: 'month', prior: '2026-03', current: '2026-04' } }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('period-incomplete');
    expect(result.incomplete).toEqual(['2026-04']);
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    expect(result.claims).toEqual([]);
  });

  it('adds daily rows into complete months for each group', () => {
    const rows: Row[] = [
      { day: '2026-02-10', region: 'West', revenue: 30000 }, { day: '2026-02-20', region: 'West', revenue: 40000 },
      { day: '2026-02-20', region: 'East', revenue: 50000 },
      { day: '2026-03-05', region: 'West', revenue: 50000 }, { day: '2026-03-06', region: 'East', revenue: 55000 },
    ];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['day', 'region'],
      periods: { field: 'day', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'revenue', by: 'region', change: { axis: 'day', prior: '2026-02', current: '2026-03' } }));
    expect(table(result)).toEqual([
      [1, 'East', '5000', '50000', '55000', false],
      [2, 'West', '-20000', '70000', '50000', false],
    ]);
    expect(result.change?.axis).toEqual({ field: 'day', label: 'Day', kind: 'time', grain: 'month' });
    expect(result.entries[1]?.prior).toMatchObject({ aggregated: true, addends: [{ value: '30000', source: row(0) }, { value: '40000', source: row(1) }] });
    expect(result.notes).toEqual(['Each side of a Region adds the supplied rows for it in this slice.']);
  });
});

describe('rank by change: a balance', () => {
  const rows: Row[] = [
    { as_of: '2026-09-30', customer: 'A', receivables: 160000 },
    { as_of: '2026-09-30', customer: 'B', receivables: 120000 },
    { as_of: '2026-09-30', customer: 'C', receivables: 80000 },
    { as_of: '2026-10-31', customer: 'A', receivables: 240000 },
    { as_of: '2026-10-31', customer: 'B', receivables: 90000 },
    { as_of: '2026-10-31', customer: 'C', receivables: 90000 },
  ];
  const dataset: DatasetOptions = { fields: { receivables: { role: 'measure', unit: 'USD', aggregation: 'balance' } } };
  const change = { axis: 'as_of', prior: '2026-09-30', current: '2026-10-31' } as const;

  it('ranks which customers rose the most between two snapshots', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'receivables', by: 'customer', change }));
    expect(table(result)).toEqual([
      [1, 'A', '80000', '160000', '240000', false],
      [2, 'C', '10000', '80000', '90000', false],
      [3, 'B', '-30000', '120000', '90000', false],
    ]);
    expect(result.metric.aggregation).toBe('balance');
    expect(result.change?.axis).toEqual({ field: 'as_of', label: 'As of', kind: 'time', grain: 'day' });
  });

  it('adds the finer rows of a customer at each snapshot, and never across the dates of a month', () => {
    const finer: Row[] = [
      { as_of: '2026-09-30', customer: 'A', bucket: '61-90', receivables: 100000 }, { as_of: '2026-09-30', customer: 'A', bucket: '90+', receivables: 60000 },
      { as_of: '2026-09-30', customer: 'B', bucket: '61-90', receivables: 120000 },
      { as_of: '2026-10-31', customer: 'A', bucket: '61-90', receivables: 150000 }, { as_of: '2026-10-31', customer: 'A', bucket: '90+', receivables: 90000 },
      { as_of: '2026-10-31', customer: 'B', bucket: '61-90', receivables: 90000 },
    ];
    const result = ok(runOperation(buildModel({ rows: finer, dataset }), { tool: 'rank', measure: 'receivables', by: 'customer', change }));
    expect(table(result)).toEqual([
      [1, 'A', '80000', '160000', '240000', false],
      [2, 'B', '-30000', '120000', '90000', false],
    ]);
    const monthly: DatasetOptions = { ...dataset, periods: { field: 'as_of', grain: 'month', complete: ['2026-09', '2026-10'] } };
    const refused = failed(runOperation(buildModel({ rows: finer, dataset: monthly }), { tool: 'rank', measure: 'receivables', by: 'customer', change: { axis: 'as_of', prior: '2026-09', current: '2026-10' } }));
    expect(refused.code).toBe('ambiguous-selection');
    expect(refused.message).toContain('a balance is not added across the dates in a period');
  });
});

describe('rank by change: a rate', () => {
  const rows: Row[] = [
    { month: '2026-09', plan: 'Starter', conversion: 0.02 }, { month: '2026-09', plan: 'Team', conversion: 0.05 },
    { month: '2026-09', plan: 'Scale', conversion: 0.08 },
    { month: '2026-10', plan: 'Starter', conversion: 0.025 }, { month: '2026-10', plan: 'Team', conversion: 0.04 },
    { month: '2026-10', plan: 'Scale', conversion: 0.08 },
  ];
  const dataset: DatasetOptions = { fields: { conversion: { role: 'measure', unit: '%', percentScale: 'fraction' } } };

  it('ranks on the change in percentage points and gives no relative percentages', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'conversion', by: 'plan', change: { axis: 'month', prior: '2026-09', current: '2026-10' } }));
    expect(table(result)).toEqual([
      [1, 'Starter', '0.5', '2', '2.5', false],
      [2, 'Scale', '0', '8', '8', false],
      [3, 'Team', '-1', '5', '4', false],
    ]);
    expect(result.claims.filter((claim) => claim.kind === 'change').map((claim) => [claim.id, claim.unit, claim.value])).toEqual([
      ['change:Starter', 'pp', '0.5'], ['change:Scale', 'pp', '0'], ['change:Team', 'pp', '-1'],
    ]);
    expect(result.claims.some((claim) => claim.kind === 'relative-change')).toBe(false);
    expect(result.metric).toMatchObject({ unit: '%', isRate: true });
  });

  it('never adds a rate across finer rows', () => {
    const finer: Row[] = rows.flatMap((item) => [{ ...item, channel: 'web' }, { ...item, channel: 'app' }]);
    const result = failed(runOperation(buildModel({ rows: finer, dataset }), { tool: 'rank', measure: 'conversion', by: 'plan', change: { axis: 'month', prior: '2026-09', current: '2026-10' } }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose one Channel (field "channel") so that each Plan has one value on each side. Conversion is a rate, and rates are not added.');
  });
});

describe('rank by change: a snapshot that is never added', () => {
  const rows: Row[] = [
    { date: '2026-03-01', queue: 'Billing', site: 'Leeds', open: 40 },
    { date: '2026-03-01', queue: 'Returns', site: 'Leeds', open: 12 },
    { date: '2026-03-01', queue: 'Access', site: 'Leeds', open: 20 },
    { date: '2026-03-01', queue: 'Fraud', site: 'Leeds', open: 7 },
    { date: '2026-03-01', queue: 'Legal', site: 'Leeds', open: 3 },
    { date: '2026-03-08', queue: 'Billing', site: 'Leeds', open: 52 },
    { date: '2026-03-08', queue: 'Returns', site: 'Leeds', open: 24 },
    { date: '2026-03-08', queue: 'Access', site: 'Leeds', open: 20 },
    { date: '2026-03-08', queue: 'Fraud', site: 'Leeds', open: null },
    { date: '2026-03-08', queue: 'Onboarding', site: 'Leeds', open: 9 },
    { date: '2026-03-08', queue: 'Billing', site: 'York', open: 5 },
    { date: '2026-03-01', queue: 'Billing', site: 'York', open: 1 },
  ];
  const dataset: DatasetOptions = { fields: { open: { role: 'measure', unit: 'tickets', aggregation: 'none' } } };
  const model = () => buildModel({ rows, dataset });
  const change = { axis: 'date', prior: '2026-03-01', current: '2026-03-08' } as const;
  const request = { tool: 'rank', measure: 'open', by: 'queue', change, slice: { site: 'Leeds' } } as const;

  it('ranks the queues with the largest rise within a slice, ties sharing a rank', () => {
    const result = ok(runOperation(model(), request));
    expect(table(result)).toEqual([
      [1, 'Billing', '12', '40', '52', true],
      [1, 'Returns', '12', '12', '24', true],
      [3, 'Access', '0', '20', '20', false],
    ]);
    expect(result.filters).toEqual({ site: 'Leeds' });
    expect(result.fields).toEqual({ date: { label: 'Date', kind: 'time', grain: 'day' }, site: { label: 'Site', kind: 'category' } });
    expect(result.totalGroups).toBe(3);
  });

  it('lists a queue missing either side as missing, never as a change from or to zero', () => {
    const result = ok(runOperation(model(), request));
    // Fraud has a null on the later date, Legal no later row, Onboarding no earlier row.
    expect(result.missing).toEqual(['Fraud', 'Legal', 'Onboarding']);
    expect(result.claims.some((claim) => claim.subject === 'Onboarding')).toBe(false);
  });

  it('shows every entry tied at the cutoff', () => {
    const top = ok(runOperation(model(), { ...request, limit: 1 }));
    expect(table(top).map((entry) => entry[1])).toEqual(['Billing', 'Returns']);
    expect(top.tiesAtCutoff).toBe(true);
    expect(top.totalGroups).toBe(3);
    const bottom = ok(runOperation(model(), { ...request, order: 'asc', limit: 1 }));
    expect(table(bottom).map((entry) => [entry[0], entry[1], entry[2]])).toEqual([[1, 'Access', '0']]);
    expect(bottom.tiesAtCutoff).toBe(false);
  });

  it('asks for a selection when a queue has several values on one side', () => {
    const result = failed(runOperation(model(), { tool: 'rank', measure: 'open', by: 'queue', change }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toContain('Choose one Site (field "site")');
  });

  it('says when no group has a value on both sides', () => {
    const lonely: Row[] = [{ date: '2026-03-01', queue: 'Billing', open: 4 }, { date: '2026-03-08', queue: 'Returns', open: 6 }];
    const result = failed(runOperation(buildModel({ rows: lonely }), { tool: 'rank', measure: 'open', by: 'queue', change }));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'Billing', period: '2026-03-08' }, { group: 'Returns', period: '2026-03-01' }]);
  });
});

describe('rank by change: matching, requests and other axes', () => {
  it('leaves out a group whose two sides are not the same finer combinations', () => {
    const rows: Row[] = [
      { month: '2026-02', region: 'West', segment: 'Ent', revenue: 10 }, { month: '2026-02', region: 'West', segment: 'SMB', revenue: 20 },
      { month: '2026-03', region: 'West', segment: 'Ent', revenue: 15 },
      { month: '2026-02', region: 'East', segment: 'Ent', revenue: 5 }, { month: '2026-03', region: 'East', segment: 'Ent', revenue: 6 },
    ];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'revenue', by: 'region', change: FEB_MAR }));
    expect(table(result)).toEqual([[1, 'East', '1', '5', '6', false]]);
    expect(result.missing).toEqual(['West']);
    expect(result.notes).toEqual(['West is left out: SMB has no Revenue value at 2026-03, so its two sides are not the same thing.']);
  });

  it('ranks along a category axis: actual against budget by department', () => {
    const rows: Row[] = [
      { scenario: 'Budget', department: 'Sales', spend: 100 }, { scenario: 'Actual', department: 'Sales', spend: 130 },
      { scenario: 'Budget', department: 'Support', spend: 80 }, { scenario: 'Actual', department: 'Support', spend: 70 },
      { scenario: 'Budget', department: 'R&D', spend: 200 }, { scenario: 'Actual', department: 'R&D', spend: 215 },
    ];
    const result = ok(runOperation(buildModel({ rows }), { tool: 'rank', measure: 'spend', by: 'department', change: { axis: 'scenario', prior: 'Budget', current: 'Actual' } }));
    expect(table(result).map((entry) => [entry[0], entry[1], entry[2]])).toEqual([[1, 'Sales', '30'], [2, 'R&D', '15'], [3, 'Support', '-10']]);
    expect(result.change?.axis).toEqual({ field: 'scenario', label: 'Scenario', kind: 'category' });
    // The order given is kept for categories.
    const reversed = ok(runOperation(buildModel({ rows }), { tool: 'rank', measure: 'spend', by: 'department', change: { axis: 'scenario', prior: 'Actual', current: 'Budget' } }));
    expect(table(reversed)[0]?.slice(0, 3)).toEqual([1, 'Support', '10']);
  });

  it('reports bad change requests without ranking anything', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
    const base = { tool: 'rank', measure: 'revenue', by: 'region' } as const;
    const code = (change: unknown) => failed(runOperation(model, { ...base, change } as never)).code;
    expect(code({})).toBe('invalid-request');
    expect(code('month')).toBe('invalid-request');
    expect(code({ axis: 'month' })).toBe('invalid-request');
    expect(code({ axis: 'month', prior: '2026-02', current: '2026-02' })).toBe('invalid-request');
    expect(code({ axis: 'region', prior: 'West', current: 'East' })).toBe('invalid-request');
    expect(code({ axis: 'week', prior: 'a', current: 'b' })).toBe('unknown-field');
    expect(code({ axis: 'revenue', prior: 'a', current: 'b' })).toBe('unknown-field');
    expect(code({ axis: 'month', prior: '2026-02', current: '2026-07' })).toBe('unknown-key');
    // A filter on the axis is dropped, with a note.
    const result = ok(runOperation(model, { ...base, change: FEB_MAR, slice: { month: '2026-03' } }));
    expect(result.filters).toEqual({});
    expect(result.notes).toEqual(['The filter on Month was not applied, because the change is measured along Month.']);
  });

  it('is not available while the declared row key repeats, and keeps currencies apart', () => {
    const duplicated: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
    expect(failed(runOperation(buildModel({ rows: duplicated, dataset: REVENUE_DATASET }), { tool: 'rank', measure: 'revenue', by: 'region', change: FEB_MAR })).code).toBe('not-eligible');
    const rows: Row[] = [
      { month: '2026-02', market: 'US', sales: 100, currency: 'USD' }, { month: '2026-03', market: 'US', sales: 110, currency: 'USD' },
      { month: '2026-02', market: 'DE', sales: 80, currency: 'EUR' }, { month: '2026-03', market: 'DE', sales: 60, currency: 'EUR' },
    ];
    const dataset: DatasetOptions = { fields: { sales: { role: 'measure', currencyField: 'currency' } } };
    expect(failed(runOperation(buildModel({ rows, dataset }), { tool: 'rank', measure: 'sales', by: 'market', change: FEB_MAR })).code).toBe('mixed-currency');
  });
});

describe('rank by change: eligibility', () => {
  const byTool = (model: ReturnType<typeof buildModel>) =>
    Object.fromEntries(checkEligibility(model, TOOL_NAMES).map((entry) => [entry.tool, entry])) as Record<ToolName, ReturnType<typeof checkEligibility>[number]>;

  it('keeps the default a value ranking and lists the axes a change ranking can use', () => {
    const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
    const { rank } = byTool(model);
    expect(rank.defaults).toEqual({ tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' }, order: 'desc' });
    expect(rank.options?.axes).toEqual([{
      field: 'month', label: 'Month', kind: 'time', grain: 'month',
      keys: [{ key: '2026-02', complete: true }, { key: '2026-03', complete: true }],
    }]);
    const [axis] = rank.options?.axes ?? [];
    const keys = axis?.keys ?? [];
    const result = runOperation(model, {
      tool: 'rank', measure: 'revenue', by: 'region',
      change: { axis: axis?.field ?? '', prior: keys[keys.length - 2]?.key ?? '', current: keys[keys.length - 1]?.key ?? '' },
    });
    expect(result).toMatchObject({ status: 'ok', totalGroups: 2 });
  });

  it('offers no change axis when there is one observation, or one complete period', () => {
    expect(byTool(buildModel({ rows: [{ queue: 'Billing', open: 40 }, { queue: 'Returns', open: 12 }] })).rank.options?.axes).toEqual([]);
    const dataset = revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-03'] } });
    expect(byTool(buildModel({ rows: REVENUE_ROWS, dataset })).rank.options?.axes).toEqual([]);
  });

  it('offers a category axis too: budget against actual', () => {
    const rows: Row[] = [
      { scenario: 'Budget', department: 'Sales', spend: 100 }, { scenario: 'Actual', department: 'Sales', spend: 130 },
      { scenario: 'Budget', department: 'Support', spend: 80 }, { scenario: 'Actual', department: 'Support', spend: 70 },
    ];
    const { rank } = byTool(buildModel({ rows }));
    expect(rank.defaults).toMatchObject({ by: 'scenario' });
    expect(rank.options?.axes.map((axis) => axis.field)).toEqual(['department']);
  });
});

describe('rankings over a partition whose control total disagrees', () => {
  // Completed orders by device. October's rows are 312 short of the host's control total.
  const rows: Row[] = [
    { month: '2026-09', device: 'Mobile web', orders: 8610 }, { month: '2026-09', device: 'Desktop', orders: 7530 },
    { month: '2026-09', device: 'App', orders: 3655 }, { month: '2026-09', device: 'Tablet', orders: 1105 },
    { month: '2026-10', device: 'Mobile web', orders: 7860 }, { month: '2026-10', device: 'Desktop', orders: 7590 },
    { month: '2026-10', device: 'App', orders: 4120 }, { month: '2026-10', device: 'Tablet', orders: 1098 },
  ];
  const dataset = (controlTotals: Record<string, string>, extra: DatasetOptions = {}): DatasetOptions => ({
    fields: { orders: { role: 'measure', unit: 'orders', aggregation: 'sum' } },
    rowKey: ['month', 'device'],
    periods: { field: 'month', grain: 'month', complete: ['2026-09', '2026-10'] },
    partition: { field: 'device', measure: 'orders', exclusive: true, exhaustive: true, controlTotals },
    ...extra,
  });
  const short = { '2026-09': '20900', '2026-10': '20980' };
  const NOTE = 'The supplied Device groups add up to 20668 for 2026-10, but the control total is 20980: a gap of 312. One or more groups may be incomplete, so this ranking may not show the whole picture.';
  const change = { axis: 'month', prior: '2026-09', current: '2026-10' } as const;

  it('still ranks by change, and says the groups do not reconcile', () => {
    const result = ok(runOperation(buildModel({ rows, dataset: dataset(short) }), { tool: 'rank', measure: 'orders', by: 'device', order: 'asc', change }));
    expect(table(result).map((entry) => [entry[0], entry[1], entry[2]])).toEqual([
      [1, 'Mobile web', '-750'], [2, 'Tablet', '-7'], [3, 'Desktop', '60'], [4, 'App', '465'],
    ]);
    // September matches its control total; only October is named.
    expect(result.notes).toEqual([NOTE]);
    // The failed check travels with the result, so the answer can state it with formatted figures.
    expect(result.control).toEqual([{ period: '2026-10', declared: '20980', computed: '20668', residual: '312', matches: false }]);
    // No claim is made about the total: the ranking's claims are its ranks and changes only.
    expect(result.claims.every((claim) => claim.kind === 'rank' || claim.kind === 'change')).toBe(true);
  });

  it('says the same on a ranking by value at that period, and nothing at a period that reconciles', () => {
    const model = buildModel({ rows, dataset: dataset(short) });
    const october = ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'device', slice: { month: '2026-10' } }));
    expect(october.entries[0]?.operand).toMatchObject({ key: 'Mobile web', value: '7860' });
    expect(october.notes).toEqual([NOTE]);
    expect(october.control).toEqual([{ period: '2026-10', declared: '20980', computed: '20668', residual: '312', matches: false }]);
    const september = ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'device', slice: { month: '2026-09' } }));
    expect(september.notes).toEqual([]);
    expect('control' in september).toBe(false);
    // Over both months the totals of each device are ranked, and October is still short.
    const both = ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'device' }));
    expect(both.notes).toContain(NOTE);
  });

  it('names every period that fails', () => {
    const result = ok(runOperation(buildModel({ rows, dataset: dataset({ '2026-09': '21000', '2026-10': '20980' }) }), { tool: 'rank', measure: 'orders', by: 'device', change }));
    expect(result.notes).toEqual([
      'The supplied Device groups add up to 20900 for 2026-09, but the control total is 21000: a gap of 100. One or more groups may be incomplete, so this ranking may not show the whole picture.',
      NOTE,
    ]);
    // Both observations of a ranking by change are checked.
    expect(result.control?.map((check) => [check.period, check.residual, check.matches])).toEqual([
      ['2026-09', '100', false], ['2026-10', '312', false],
    ]);
  });

  it('adds no note when the totals agree, or when the ranking is not of the whole partition', () => {
    const agreed = buildModel({ rows, dataset: dataset({ '2026-09': '20900', '2026-10': '20668' }) });
    const matched = ok(runOperation(agreed, { tool: 'rank', measure: 'orders', by: 'device', change }));
    expect(matched.notes).toEqual([]);
    expect(matched.control).toBeUndefined();

    // A second dimension: one channel is not the total the control is about, and a
    // ranking of channels is not a ranking of the partition.
    const finer: Row[] = rows.flatMap((item) => [
      { ...item, channel: 'Direct', orders: Number(item.orders) - 100 },
      { ...item, channel: 'Partner', orders: 100 },
    ]);
    const keyed = dataset(short, { rowKey: ['month', 'device', 'channel'] });
    const model = buildModel({ rows: finer, dataset: keyed });
    const direct = ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'device', slice: { channel: 'Direct' }, change }));
    expect(direct.notes).toEqual([]);
    expect(direct.control).toBeUndefined();
    expect(ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'channel', slice: { month: '2026-10' } })).notes)
      .toEqual(['Each Channel value adds the supplied rows for that Channel in this slice.']);
    // Unsliced, each device is the sum of its channels and the period is read whole again.
    const whole = ok(runOperation(model, { tool: 'rank', measure: 'orders', by: 'device', change }));
    expect(whole.notes).toEqual(['Each side of a Device adds the supplied rows for it in this slice.', NOTE]);
  });
});

describe('rank by change: two scenarios with no time in play', () => {
  // Spend by department, cost centre and scenario. A unique row key says what a total is made of.
  const rows: Row[] = [
    { department: 'Operations', centre: 'North', scenario: 'Budget', spend: 700 }, { department: 'Operations', centre: 'South', scenario: 'Budget', spend: 500 },
    { department: 'Operations', centre: 'North', scenario: 'Actual', spend: 760 }, { department: 'Operations', centre: 'South', scenario: 'Actual', spend: 520 },
    { department: 'Facilities', centre: 'North', scenario: 'Budget', spend: 300 }, { department: 'Facilities', centre: 'North', scenario: 'Actual', spend: 280 },
  ];
  const dataset: DatasetOptions = {
    fields: { spend: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
    rowKey: ['department', 'centre', 'scenario'],
  };
  const request = { tool: 'rank', measure: 'spend', by: 'department', change: { axis: 'scenario', prior: 'Budget', current: 'Actual' } } as const;

  it('adds the finer rows of each department on each side', () => {
    const result = ok(runOperation(buildModel({ rows, dataset }), request));
    expect(table(result)).toEqual([
      [1, 'Operations', '80', '1200', '1280', false],
      [2, 'Facilities', '-20', '300', '280', false],
    ]);
    expect(result.entries[0]?.prior?.addends).toEqual([{ value: '700', source: row(0) }, { value: '500', source: row(1) }]);
  });

  it('does not add them when nothing defines the grouping', () => {
    const result = failed(runOperation(buildModel({ rows, dataset: { fields: dataset.fields } }), request));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toContain('Choose one Centre (field "centre")');
    expect(result.hint).toContain('declare a unique rowKey, or a partition of "spend"');
  });

  it('leaves out a department whose cost centres differ between the two scenarios', () => {
    const result = ok(runOperation(buildModel({ rows: rows.slice(0, 5), dataset }), request));
    expect(table(result).map((entry) => entry[1])).toEqual(['Operations']);
    expect(result.missing).toEqual(['Facilities']);
  });
});
