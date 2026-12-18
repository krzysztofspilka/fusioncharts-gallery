/**
 * Balance measures: a stock at a point in time (receivables, inventory on hand, open
 * pipeline, headcount). Added across groups at one observation, never across time.
 */
import { describe, expect, it } from 'vitest';
import type {
  CompareResult, ContributionResult, DatasetOptions, IssueResult, OperationResult, RankResult, Row, SourceRef,
  SummaryResult, ToolName,
} from '../types';
import { TOOL_NAMES } from '../types';
import { buildModel } from './__fixtures__/model';
import { checkEligibility, runOperation } from './index';

const row = (index: number): SourceRef => ({ kind: 'row', revision: 1, row: index });

function answered<T extends OperationResult['tool']>(result: OperationResult, tool: T): Extract<OperationResult, { tool: T; status: 'ok' }> {
  if (result.status !== 'ok' || result.tool !== tool) {
    throw new Error(`expected a ${tool} answer, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result as Extract<OperationResult, { tool: T; status: 'ok' }>;
}
const contribution = (result: OperationResult): ContributionResult => answered(result, 'contribution');
const summary = (result: OperationResult): SummaryResult => answered(result, 'summary');
const compare = (result: OperationResult): CompareResult => answered(result, 'compare');
const rank = (result: OperationResult): RankResult => answered(result, 'rank');
function failed(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected an issue, got an answer');
  return result;
}

/** 60-day-plus receivables at two closed snapshots (the product plan's receivables review). */
const RECEIVABLES_ROWS: Row[] = [
  { as_of: '2026-09-30', customer: 'A', receivables: 160000 },
  { as_of: '2026-09-30', customer: 'B', receivables: 120000 },
  { as_of: '2026-09-30', customer: 'C', receivables: 80000 },
  { as_of: '2026-10-31', customer: 'A', receivables: 240000 },
  { as_of: '2026-10-31', customer: 'B', receivables: 90000 },
  { as_of: '2026-10-31', customer: 'C', receivables: 90000 },
];
const RECEIVABLES: DatasetOptions = {
  fields: {
    as_of: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
    customer: { role: 'dimension' },
    receivables: { role: 'measure', unit: 'USD', aggregation: 'balance' },
  },
  rowKey: ['as_of', 'customer'],
  periods: { field: 'as_of', grain: 'day', complete: ['2026-09-30', '2026-10-31'] },
  partition: { field: 'customer', measure: 'receivables', exclusive: true, exhaustive: true },
};
const receivables = () => buildModel({ rows: RECEIVABLES_ROWS, dataset: RECEIVABLES });
const SNAPSHOTS = { tool: 'contribution', prior: '2026-09-30', current: '2026-10-31' } as const;

describe('balance: the receivables acceptance case', () => {
  it('breaks the rise down by customer and reconciles it', () => {
    const result = contribution(runOperation(receivables(), SNAPSHOTS));
    expect(result.metric).toEqual({
      field: 'receivables', label: 'Receivables', unit: 'USD', currency: 'USD', isRate: false, aggregation: 'balance',
    });
    expect(result.prior.value).toBe('360000');
    expect(result.current.value).toBe('420000');
    expect(result.net).toBe('60000');
    expect(result.direction).toBe('up');
    // 60,000 / 360,000 does not terminate: six fraction digits, flagged as not exact.
    expect(result.relative).toEqual({ numerator: '60000', denominator: '360000', fraction: '0.166667', percent: '16.6667', exact: false });
    expect(result.groups.map((group) => [group.label, group.prior.value, group.current.value, group.change, group.role])).toEqual([
      ['A', '160000', '240000', '80000', 'driver'],
      ['B', '120000', '90000', '-30000', 'offset'],
      ['C', '80000', '90000', '10000', 'driver'],
    ]);
    expect(result.reconciliation).toEqual({ sumOfChanges: '60000', net: '60000', residual: '0', reconciled: true });
    expect(result.period).toEqual({ field: 'as_of', label: 'As of', grain: 'day' });
    expect(result.claims.map((claim) => claim.id)).toEqual([
      'prior', 'current', 'net', 'relative', 'group:A', 'group:B', 'group:C', 'reconciliation',
    ]);
    expect(result.claims.find((claim) => claim.id === 'group:A')).toMatchObject({
      value: '80000', unit: 'USD', observations: ['2026-09-30', '2026-10-31'], sources: [row(0), row(3)],
    });
  });

  it('gives no total over both snapshots and 420000 at the later one', () => {
    const both = summary(runOperation(receivables(), { tool: 'summary', measure: 'receivables' }));
    expect(both.count).toEqual({ valid: 6, missing: 0 });
    expect(both.total).toBeNull();
    expect(both.totalWithheld).toBe('Receivables is a balance, and a balance is not added across dates: this slice holds 2 As of values. Choose one As of to see its total.');
    expect(both.claims.some((claim) => claim.id === 'total')).toBe(false);
    expect(both.min.value).toBe('80000');
    expect(both.max.value).toBe('240000');

    const october = summary(runOperation(receivables(), { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-10-31' } }));
    expect(october.total).toMatchObject({ value: '420000', aggregated: true, sources: [row(3), row(4), row(5)] });
    expect(october.claims.find((claim) => claim.id === 'total')).toMatchObject({ value: '420000', observations: ['2026-10-31'] });
    expect(summary(runOperation(receivables(), { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-09-30' } })).total?.value).toBe('360000');
  });

  it('works the same with month-end balances keyed by month', () => {
    const rows: Row[] = RECEIVABLES_ROWS.map((item) => ({ month: String(item.as_of).slice(0, 7), customer: item.customer, receivables: item.receivables }));
    const dataset: DatasetOptions = {
      fields: { receivables: { role: 'measure', unit: 'USD', aggregation: 'balance' } },
      rowKey: ['month', 'customer'],
      periods: { field: 'month', grain: 'month', complete: ['2026-09', '2026-10'] },
      partition: { field: 'customer', measure: 'receivables', exclusive: true, exhaustive: true },
    };
    const model = buildModel({ rows, dataset });
    const result = contribution(runOperation(model, { tool: 'contribution', prior: '2026-09', current: '2026-10' }));
    expect([result.net, result.relative?.percent]).toEqual(['60000', '16.6667']);
    expect(summary(runOperation(model, { tool: 'summary', measure: 'receivables' })).total).toBeNull();
    expect(summary(runOperation(model, { tool: 'summary', measure: 'receivables', slice: { month: '2026-10' } })).total?.value).toBe('420000');
  });
});

describe('balance: summary', () => {
  it('totals when the data has a single date, with nothing to choose', () => {
    const model = buildModel({ rows: RECEIVABLES_ROWS.slice(3), dataset: { fields: RECEIVABLES.fields, rowKey: ['as_of', 'customer'] } });
    expect(summary(runOperation(model, { tool: 'summary', measure: 'receivables' })).total?.value).toBe('420000');
  });

  it('still needs a defined grouping, complete values and a control total that agrees', () => {
    const ungrouped = buildModel({ rows: RECEIVABLES_ROWS, dataset: { fields: RECEIVABLES.fields } });
    expect(summary(runOperation(ungrouped, { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-10-31' } })).totalWithheld)
      .toBe('No unique row key or partition is declared, so a total could count a value twice.');

    const withNull: Row[] = [...RECEIVABLES_ROWS.slice(0, 5), { as_of: '2026-10-31', customer: 'C', receivables: null }];
    expect(summary(runOperation(buildModel({ rows: withNull, dataset: RECEIVABLES }), { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-10-31' } })).totalWithheld)
      .toContain('1 value is missing');

    const control: DatasetOptions = { ...RECEIVABLES, partition: { field: 'customer', measure: 'receivables', exclusive: true, exhaustive: true, controlTotals: { '2026-10-31': '450000' } } };
    const checked = summary(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: control }), { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-10-31' } }));
    expect(checked.total).toBeNull();
    expect(checked.totalWithheld).toContain('the control total is 450000: a gap of 30000');
  });
});

describe('balance: rank', () => {
  // Receivables by customer and aging bucket: finer rows inside one observation.
  const rows: Row[] = [
    { as_of: '2026-09-30', customer: 'A', bucket: '61-90', receivables: 100000 },
    { as_of: '2026-09-30', customer: 'A', bucket: '90+', receivables: 60000 },
    { as_of: '2026-09-30', customer: 'B', bucket: '61-90', receivables: 120000 },
    { as_of: '2026-10-31', customer: 'A', bucket: '61-90', receivables: 150000 },
    { as_of: '2026-10-31', customer: 'A', bucket: '90+', receivables: 90000 },
    { as_of: '2026-10-31', customer: 'B', bucket: '61-90', receivables: 90000 },
  ];
  const dataset: DatasetOptions = {
    fields: { receivables: { role: 'measure', unit: 'USD', aggregation: 'balance' } },
    rowKey: ['as_of', 'customer', 'bucket'],
  };
  const model = () => buildModel({ rows, dataset });

  it('adds the finer rows of each group within one observation', () => {
    const result = rank(runOperation(model(), { tool: 'rank', measure: 'receivables', by: 'customer', slice: { as_of: '2026-10-31' } }));
    expect(result.entries.map((entry) => [entry.rank, entry.operand.key, entry.operand.value, entry.operand.aggregated])).toEqual([
      [1, 'A', '240000', true], [2, 'B', '90000', false],
    ]);
    expect(result.entries[0]?.operand.addends).toEqual([{ value: '150000', source: row(3) }, { value: '90000', source: row(4) }]);
    expect(result.metric.aggregation).toBe('balance');
  });

  it('asks for one date when several are in play, like a measure that is never added', () => {
    const result = failed(runOperation(model(), { tool: 'rank', measure: 'receivables', by: 'customer' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('This slice holds Receivables at 2 As of values, so there is no single observation to rank. Receivables is a balance, and a balance is not added across dates.');
    expect(result.hint).toBe('Choose one As of (field "as_of") to rank a single observation.');
  });

  it('does not add a balance into a month, complete or not', () => {
    const monthly: DatasetOptions = { ...dataset, periods: { field: 'as_of', grain: 'month', complete: ['2026-09', '2026-10'] } };
    const result = failed(runOperation(buildModel({ rows, dataset: monthly }), { tool: 'rank', measure: 'receivables', by: 'customer', slice: { as_of: '2026-10' } }));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('Receivables is a balance, and a balance is not added across the dates in 2026-10.');
    expect(failed(runOperation(buildModel({ rows, dataset: monthly }), { tool: 'summary', measure: 'receivables', slice: { as_of: '2026-10' } })).code).toBe('ambiguous-selection');
  });
});

describe('balance: compare', () => {
  const noPeriods: DatasetOptions = { fields: RECEIVABLES.fields, rowKey: ['as_of', 'customer'] };
  const request = { tool: 'compare', measure: 'receivables', axis: 'as_of', prior: '2026-09-30', current: '2026-10-31' } as const;

  it('compares the totals of two snapshots point to point, with no periods declared', () => {
    const result = compare(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: noPeriods }), request));
    expect([result.prior.value, result.current.value, result.absolute]).toEqual(['360000', '420000', '60000']);
    expect(result.mode).toBe('observations');
    expect(result.prior.aggregated).toBe(true);
    expect(result.relative?.percent).toBe('16.6667');
    // One customer is one row a side.
    const one = compare(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: noPeriods }), { ...request, slice: { customer: 'B' } }));
    expect(one.absolute).toBe('-30000');
  });

  it('needs the same customers on both sides', () => {
    const result = failed(runOperation(buildModel({ rows: RECEIVABLES_ROWS.slice(0, 5), dataset: noPeriods }), request));
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'C', period: '2026-10-31' }]);
  });

  it('is a comparison of closed snapshots when the host attests them, and refuses one that is not', () => {
    const closed = compare(runOperation(receivables(), request));
    expect(closed.mode).toBe('periods');
    const open: DatasetOptions = { ...RECEIVABLES, periods: { field: 'as_of', grain: 'day', complete: ['2026-09-30'] } };
    const result = failed(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: open }), request));
    expect(result.code).toBe('period-incomplete');
    expect(result.incomplete).toEqual(['2026-10-31']);
  });

  it('never adds the balances of several dates into a period', () => {
    const monthly: DatasetOptions = { ...noPeriods, periods: { field: 'as_of', grain: 'month', complete: ['2026-09', '2026-10'] } };
    const rows: Row[] = [...RECEIVABLES_ROWS, { as_of: '2026-10-15', customer: 'A', receivables: 200000 }];
    const result = failed(runOperation(buildModel({ rows, dataset: monthly }), { ...request, prior: '2026-09', current: '2026-10' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('Receivables is a balance, and a balance is not added across the dates in a period, so 2026-09 and 2026-10 are not compared as month totals.');
    expect(result.hint).toBe('Choose two observed As of values to compare point to point.');
    // The observed dates themselves are still compared.
    expect(compare(runOperation(buildModel({ rows, dataset: monthly }), request)).absolute).toBe('60000');
  });

  it('adds across finer rows for two categories at one date, and asks for the date otherwise', () => {
    // Region by aging bucket: the buckets are the same on both sides.
    const rows: Row[] = [
      { as_of: '2026-09-30', region: 'West', bucket: '61-90', receivables: 10 },
      { as_of: '2026-09-30', region: 'West', bucket: '90+', receivables: 20 },
      { as_of: '2026-09-30', region: 'East', bucket: '61-90', receivables: 5 },
      { as_of: '2026-09-30', region: 'East', bucket: '90+', receivables: 1 },
      { as_of: '2026-10-31', region: 'West', bucket: '61-90', receivables: 11 },
      { as_of: '2026-10-31', region: 'West', bucket: '90+', receivables: 22 },
      { as_of: '2026-10-31', region: 'East', bucket: '61-90', receivables: 6 },
      { as_of: '2026-10-31', region: 'East', bucket: '90+', receivables: 2 },
    ];
    const dataset: DatasetOptions = {
      fields: { receivables: { role: 'measure', aggregation: 'balance' } },
      rowKey: ['as_of', 'region', 'bucket'],
    };
    const model = buildModel({ rows, dataset });
    const regions = { tool: 'compare', measure: 'receivables', axis: 'region', prior: 'East', current: 'West' } as const;
    const october = compare(runOperation(model, { ...regions, slice: { as_of: '2026-10-31' } }));
    expect([october.prior.value, october.current.value, october.absolute]).toEqual(['8', '33', '25']);
    const result = failed(runOperation(model, regions));
    expect(result.code).toBe('ambiguous-selection');
    expect(result.hint).toBe('Choose one As of (field "as_of") to compare two observations. Receivables is a balance, and a balance is not added across dates.');
    // Without a row key or partition nothing says what a total is made of.
    const undeclared = buildModel({ rows, dataset: { fields: dataset.fields } });
    const ungrouped = failed(runOperation(undeclared, { ...regions, slice: { as_of: '2026-10-31' } }));
    expect(ungrouped.code).toBe('ambiguous-selection');
    expect(ungrouped.hint).toContain('Choose one Bucket (field "bucket")');
    expect(ungrouped.hint).toContain('declare a unique rowKey, or a partition of "receivables"');
  });
});

describe('balance: contribution', () => {
  it('needs exactly one observation per group and compared period', () => {
    const rows: Row[] = [...RECEIVABLES_ROWS, { as_of: '2026-10-15', customer: 'A', receivables: 200000 }];
    const monthly: DatasetOptions = {
      ...RECEIVABLES,
      periods: { field: 'as_of', grain: 'month', complete: ['2026-09', '2026-10'] },
    };
    const result = failed(runOperation(buildModel({ rows, dataset: monthly }), { tool: 'contribution', prior: '2026-09', current: '2026-10' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('ambiguous-selection');
    expect(result.message).toBe('Receivables is a balance, and A has values on 2 As of values within 2026-10. A balance is not added across dates.');
    expect(result.partition).toEqual({ field: 'customer', label: 'Customer' });
    // One closed snapshot in each month is fine.
    const closed = contribution(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: monthly }), { tool: 'contribution', prior: '2026-09', current: '2026-10' }));
    expect(closed.net).toBe('60000');
    expect(closed.period.grain).toBe('month');
  });

  it('adds finer rows inside one observation, and still needs every combination on both sides', () => {
    const rows: Row[] = [
      { as_of: '2026-09-30', customer: 'A', bucket: '61-90', receivables: 100000 },
      { as_of: '2026-09-30', customer: 'A', bucket: '90+', receivables: 60000 },
      { as_of: '2026-09-30', customer: 'B', bucket: '61-90', receivables: 120000 },
      { as_of: '2026-10-31', customer: 'A', bucket: '61-90', receivables: 150000 },
      { as_of: '2026-10-31', customer: 'A', bucket: '90+', receivables: 90000 },
      { as_of: '2026-10-31', customer: 'B', bucket: '61-90', receivables: 90000 },
    ];
    const dataset: DatasetOptions = { ...RECEIVABLES, rowKey: ['as_of', 'customer', 'bucket'] };
    const result = contribution(runOperation(buildModel({ rows, dataset }), SNAPSHOTS));
    expect(result.groups.map((group) => [group.label, group.change])).toEqual([['A', '80000'], ['B', '-30000']]);
    expect(result.net).toBe('50000');
    const gap = failed(runOperation(buildModel({ rows: rows.slice(0, 5), dataset }), SNAPSHOTS));
    expect(gap.code).toBe('missing-value');
    expect(gap.missing).toEqual([{ group: 'B', period: '2026-10-31' }]);
  });

  it('follows the same rules as a flow for missing groups, control totals and unattested snapshots', () => {
    const missing = failed(runOperation(buildModel({ rows: RECEIVABLES_ROWS.slice(0, 5), dataset: RECEIVABLES }), SNAPSHOTS));
    expect(missing.code).toBe('missing-value');
    expect(missing.missing).toEqual([{ group: 'C', period: '2026-10-31' }]);

    const control = (totals: Record<string, string>): DatasetOptions => ({
      ...RECEIVABLES,
      partition: { field: 'customer', measure: 'receivables', exclusive: true, exhaustive: true, controlTotals: totals },
    });
    const blocked = failed(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: control({ '2026-10-31': '450000' }) }), SNAPSHOTS));
    expect(blocked.status).toBe('blocked');
    expect(blocked.control).toEqual([{ period: '2026-10-31', declared: '450000', computed: '420000', residual: '30000', matches: false }]);
    const verified = contribution(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: control({ '2026-09-30': '360000', '2026-10-31': '420000' }) }), SNAPSHOTS));
    expect(verified.population).toBe('control-verified');

    const open: DatasetOptions = { ...RECEIVABLES, periods: { field: 'as_of', grain: 'day', complete: ['2026-09-30'] } };
    const refused = failed(runOperation(buildModel({ rows: RECEIVABLES_ROWS, dataset: open }), SNAPSHOTS));
    expect(refused.code).toBe('period-incomplete');
    expect(refused.incomplete).toEqual(['2026-10-31']);
  });
});

describe('balance: eligibility', () => {
  const byTool = (model: ReturnType<typeof buildModel>) =>
    Object.fromEntries(checkEligibility(model, TOOL_NAMES).map((entry) => [entry.tool, entry])) as Record<ToolName, ReturnType<typeof checkEligibility>[number]>;

  it('offers all four tools on the receivables view, with defaults that follow the rules', () => {
    const model = receivables();
    const tools = byTool(model);
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'receivables', slice: {} });
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'receivables', by: 'customer', slice: { as_of: '2026-10-31' }, order: 'desc' });
    // The date is required for a ranking: a balance is not added across dates.
    expect(tools.rank.options?.slices.find((option) => option.field === 'as_of')?.required).toBe(true);
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'receivables', axis: 'as_of', prior: '2026-09-30', current: '2026-10-31', slice: {} });
    expect(tools.contribution.defaults).toEqual(SNAPSHOTS);
    for (const tool of TOOL_NAMES) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
  });

  it('does not offer a comparison of months for daily balances, only of observed dates', () => {
    const rows: Row[] = [...RECEIVABLES_ROWS, { as_of: '2026-10-15', customer: 'A', receivables: 1 }, { as_of: '2026-10-15', customer: 'B', receivables: 1 }, { as_of: '2026-10-15', customer: 'C', receivables: 1 }];
    const dataset: DatasetOptions = { fields: RECEIVABLES.fields, rowKey: ['as_of', 'customer'], periods: { field: 'as_of', grain: 'month', complete: ['2026-09', '2026-10'] } };
    const model = buildModel({ rows, dataset });
    const tools = byTool(model);
    expect(tools.compare.defaults).toMatchObject({ axis: 'as_of', prior: '2026-10-15', current: '2026-10-31' });
    expect(tools.rank.defaults).toMatchObject({ slice: { as_of: '2026-10-31' } });
    for (const tool of ['summary', 'rank', 'compare'] as const) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
  });

  it('keeps the contribution reason for a measure that is neither a flow nor a balance', () => {
    const dataset: DatasetOptions = { ...RECEIVABLES, fields: { ...RECEIVABLES.fields, receivables: { role: 'measure', unit: 'USD', aggregation: 'none' } } };
    const entry = byTool(buildModel({ rows: RECEIVABLES_ROWS, dataset })).contribution;
    expect(entry).toMatchObject({ eligible: false, reason: 'Add a complete partition of an additive measure.' });
    expect(entry.hint).toContain(`'balance'`);
  });
});
