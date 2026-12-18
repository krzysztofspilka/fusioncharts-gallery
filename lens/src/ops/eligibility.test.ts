import { describe, expect, it } from 'vitest';
import type { DatasetOptions, Eligibility, Row, ToolName } from '../types';
import { TOOL_NAMES } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, TICKET_ROWS, buildModel, revenueDataset } from './__fixtures__/model';
import { checkEligibility, runOperation } from './index';

const RANK_REASON = 'Select comparable categories at one observation.';
const CONTRIBUTION_REASON = 'Add a complete partition of an additive measure.';

const byTool = (entries: readonly Eligibility[]): Record<ToolName, Eligibility> =>
  Object.fromEntries(entries.map((entry) => [entry.tool, entry])) as Record<ToolName, Eligibility>;

const eligibleTools = (entries: readonly Eligibility[]): ToolName[] =>
  entries.filter((entry) => entry.eligible).map((entry) => entry.tool);

describe('eligibility: the two ticket rows from the installation example', () => {
  const model = buildModel({ rows: TICKET_ROWS });
  const entries = checkEligibility(model, TOOL_NAMES);
  const tools = byTool(entries);

  it('matches the inspect() excerpt in the specification', () => {
    expect(entries.map((entry) => entry.tool)).toEqual(['summary', 'rank', 'compare', 'contribution']);
    expect(eligibleTools(entries)).toEqual(['summary', 'compare']);
    expect(tools.rank.reason).toBe(RANK_REASON);
    expect(tools.contribution.reason).toBe(CONTRIBUTION_REASON);
    expect(tools.rank).toMatchObject({ eligible: false, code: 'no-categories' });
    expect(tools.contribution).toMatchObject({ eligible: false, code: 'no-partition' });
    expect(tools.rank.hint).toBeTruthy();
    expect(tools.contribution.hint).toBeTruthy();
    expect(tools.rank.defaults).toBeUndefined();
    expect(tools.rank.options).toBeUndefined();
  });

  it('defaults the comparison to the latest two observations: +7 tickets (+20%)', () => {
    expect(tools.compare.defaults).toEqual({
      tool: 'compare', measure: 'tickets', axis: 'date', prior: '2026-03-02', current: '2026-03-09', slice: {},
    });
    const result = runOperation(model, tools.compare.defaults as never);
    expect(result).toMatchObject({ status: 'ok', absolute: '7', relative: { percent: '20' } });
    expect(tools.compare.options).toEqual({
      measures: [{ field: 'tickets', label: 'Tickets' }],
      axes: [{ field: 'date', label: 'Date', kind: 'time', grain: 'day', keys: [{ key: '2026-03-02' }, { key: '2026-03-09' }] }],
      groupBy: [],
      slices: [{ field: 'date', label: 'Date', kind: 'time', grain: 'day', values: ['2026-03-02', '2026-03-09'], required: false }],
    });
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'tickets', slice: {} });
  });
});

describe('eligibility: the allowlist', () => {
  const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });

  it('marks tools outside the allowlist not-allowed, in canonical order', () => {
    const entries = checkEligibility(model, ['contribution', 'summary']);
    expect(entries.map((entry) => [entry.tool, entry.eligible, entry.code])).toEqual([
      ['summary', true, undefined],
      ['rank', false, 'not-allowed'],
      ['compare', false, 'not-allowed'],
      ['contribution', true, undefined],
    ]);
    expect(entries[1]?.reason).toBe('This question type is turned off for this view.');
    expect(entries[1]?.defaults).toBeUndefined();
  });

  it('leaves nothing eligible for an empty allowlist', () => {
    const entries = checkEligibility(model, []);
    expect(entries).toHaveLength(4);
    expect(entries.every((entry) => !entry.eligible && entry.code === 'not-allowed')).toBe(true);
  });

  it('never reports a tool as not-allowed for a data reason', () => {
    const entries = checkEligibility(buildModel({ rows: TICKET_ROWS }), ['rank']);
    expect(entries.map((entry) => entry.code)).toEqual(['not-allowed', 'no-categories', 'not-allowed', 'not-allowed']);
  });
});

describe('eligibility: revenue by region', () => {
  const model = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET });
  const tools = byTool(checkEligibility(model, TOOL_NAMES));

  it('enables all four tools with defaults on the latest complete periods', () => {
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'revenue', slice: {} });
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' }, order: 'desc' });
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03', slice: {} });
    expect(tools.contribution.defaults).toEqual({ tool: 'contribution', prior: '2026-02', current: '2026-03' });
    for (const tool of TOOL_NAMES) {
      expect(tools[tool].eligible, tool).toBe(true);
      expect(tools[tool].code, tool).toBeUndefined();
      expect(tools[tool].reason, tool).toBeUndefined();
      expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
    }
  });

  it('lists what the viewer may change', () => {
    expect(tools.contribution.options).toEqual({
      measures: [{ field: 'revenue', label: 'Revenue' }],
      axes: [{
        field: 'month', label: 'Month', kind: 'time', grain: 'month',
        keys: [{ key: '2026-02', complete: true }, { key: '2026-03', complete: true }],
      }],
      groupBy: [{ field: 'region', label: 'Region' }],
      slices: [],
    });
    expect(tools.compare.options?.axes).toEqual([
      { field: 'month', label: 'Month', kind: 'time', grain: 'month', keys: [{ key: '2026-02', complete: true }, { key: '2026-03', complete: true }] },
      { field: 'region', label: 'Region', kind: 'category', keys: [{ key: 'West' }, { key: 'East' }] },
    ]);
    expect(tools.rank.options?.groupBy).toEqual([{ field: 'region', label: 'Region' }]);
    expect(tools.rank.options?.slices).toEqual([
      { field: 'month', label: 'Month', kind: 'time', grain: 'month', values: ['2026-02', '2026-03'], required: false },
      { field: 'region', label: 'Region', kind: 'category', values: ['West', 'East'], required: false },
    ]);
  });

  it('prefers complete periods over a later, incomplete one', () => {
    const rows: Row[] = [
      ...REVENUE_ROWS,
      { month: '2026-04', region: 'West', revenue: 1000 },
      { month: '2026-04', region: 'East', revenue: 900 },
    ];
    const partial = byTool(checkEligibility(buildModel({ rows, dataset: REVENUE_DATASET }), TOOL_NAMES));
    expect(partial.compare.defaults).toMatchObject({ prior: '2026-02', current: '2026-03' });
    expect(partial.contribution.defaults).toEqual({ tool: 'contribution', prior: '2026-02', current: '2026-03' });
    expect(partial.rank.defaults).toMatchObject({ slice: { month: '2026-03' } });
    const keys = [{ key: '2026-02', complete: true }, { key: '2026-03', complete: true }, { key: '2026-04', complete: false }];
    expect(partial.contribution.options?.axes[0]?.keys).toEqual(keys);
    expect(partial.compare.options?.axes[0]?.keys).toEqual(keys);
  });

  it('prefers the partition measure and field over field order', () => {
    const rows: Row[] = REVENUE_ROWS.map((item, index) => ({ channel: index % 2 ? 'web' : 'store', units: index + 1, ...item }));
    const { rowKey: _rowKey, ...dataset } = REVENUE_DATASET;
    const wide = byTool(checkEligibility(buildModel({ rows, dataset }), TOOL_NAMES));
    expect(wide.summary.defaults).toMatchObject({ measure: 'revenue' });
    expect(wide.compare.defaults).toMatchObject({ measure: 'revenue', axis: 'month' });
    expect(wide.rank.defaults).toMatchObject({ measure: 'revenue', by: 'region' });
    expect(wide.rank.options?.measures).toEqual([{ field: 'revenue', label: 'Revenue' }, { field: 'units', label: 'Units' }]);
    expect(wide.rank.options?.groupBy.map((option) => option.field)).toEqual(['region', 'channel']);
  });
});

describe('eligibility: contribution prerequisites', () => {
  const reasonFor = (dataset: DatasetOptions, rows: readonly Row[] = REVENUE_ROWS, extra: { hidden?: string[]; unusable?: string[] } = {}) =>
    byTool(checkEligibility(buildModel({ rows, dataset, ...extra }), TOOL_NAMES)).contribution;

  it('needs a declared partition', () => {
    const { partition: _partition, ...dataset } = REVENUE_DATASET;
    expect(reasonFor(dataset)).toMatchObject({ eligible: false, code: 'no-partition', reason: CONTRIBUTION_REASON });
  });

  it('needs declared periods', () => {
    const { periods: _periods, ...dataset } = REVENUE_DATASET;
    const entry = reasonFor(dataset);
    expect(entry).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
    expect(entry.hint).toContain('periods');
  });

  it('needs an additive measure that is not a rate', () => {
    const none = revenueDataset({ fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', unit: 'USD', aggregation: 'none' } } });
    expect(reasonFor(none)).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
    expect(reasonFor(none).hint).toContain(`aggregation: 'sum'`);
    const undeclared = revenueDataset({ fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', unit: 'USD' } } });
    expect(reasonFor(undeclared)).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
    const rate = revenueDataset({ fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', unit: '%', percentScale: 'percent', aggregation: 'sum' } } });
    expect(reasonFor(rate)).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
  });

  it('cannot be unlocked by a hidden or unusable field', () => {
    expect(reasonFor(REVENUE_DATASET, REVENUE_ROWS, { hidden: ['region'] })).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
    expect(reasonFor(REVENUE_DATASET, REVENUE_ROWS, { unusable: ['revenue'] })).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
    expect(reasonFor(REVENUE_DATASET, REVENUE_ROWS, { unusable: ['month'] })).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
  });

  it('needs two complete periods that are in the data', () => {
    const one = revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-03'] } });
    expect(reasonFor(one)).toMatchObject({
      eligible: false, code: 'no-complete-periods', reason: 'Two complete periods are needed to break down a change.',
    });
    const absent = revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-03', '2026-04'] } });
    expect(reasonFor(absent)).toMatchObject({ eligible: false, code: 'no-complete-periods' });
  });

  it('stays eligible when the answer will ask for a missing value', () => {
    const model = buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset: REVENUE_DATASET });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.contribution.eligible).toBe(true);
    expect(runOperation(model, tools.contribution.defaults as never)).toMatchObject({ status: 'needs-input', code: 'missing-value' });
    // The comparison of totals has the same gap; it stays available and explains it.
    expect(tools.compare.eligible).toBe(true);
  });
});

describe('eligibility: a declared rate', () => {
  it('compares conversion in percentage points and never offers a breakdown', () => {
    const rows: Row[] = [{ category: 'Feb', value: 0.02 }, { category: 'Mar', value: 0.025 }];
    const dataset: DatasetOptions = { fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } } };
    const model = buildModel({ rows, dataset, origin: 'chart' });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar', slice: {} });
    expect(runOperation(model, tools.compare.defaults as never)).toMatchObject({
      status: 'ok', absolute: '0.5', relative: null, relativeWithheld: 'rate',
    });
    expect(tools.contribution).toMatchObject({ eligible: false, reason: CONTRIBUTION_REASON });
  });
});

describe('eligibility: usable fields only', () => {
  it('has no measure when the only number is unusable, hidden or an identifier', () => {
    for (const extra of [{ unusable: ['tickets'] }, { hidden: ['tickets'] }]) {
      const entries = checkEligibility(buildModel({ rows: TICKET_ROWS, ...extra }), TOOL_NAMES);
      expect(eligibleTools(entries)).toEqual([]);
      expect(entries.map((entry) => entry.code)).toEqual(['no-measure', 'no-measure', 'no-measure', 'no-partition']);
    }
    const ids = checkEligibility(buildModel({ rows: [{ order_id: 1001 }, { order_id: 1002 }], dataset: { fields: { order_id: { role: 'id' } } } }), TOOL_NAMES);
    expect(eligibleTools(ids)).toEqual([]);
  });

  it('does not rank or compare along a hidden category', () => {
    const rows: Row[] = [{ account: 'A-1', open: 3 }, { account: 'A-2', open: 5 }];
    const tools = byTool(checkEligibility(buildModel({ rows, hidden: ['account'] }), TOOL_NAMES));
    expect(tools.rank).toMatchObject({ eligible: false, code: 'no-categories', reason: RANK_REASON });
    expect(tools.compare).toMatchObject({ eligible: false, code: 'no-observations' });
    expect(tools.summary.eligible).toBe(true);
    expect(tools.summary.options?.slices).toEqual([]);
  });

  it('needs two observations to compare and two categories to rank', () => {
    const tools = byTool(checkEligibility(buildModel({ rows: [{ date: '2026-03-02', team: 'A', tickets: 35 }] }), TOOL_NAMES));
    expect(eligibleTools(Object.values(tools))).toEqual(['summary']);
    expect(tools.compare).toMatchObject({ code: 'no-observations', reason: 'Select two comparable observations of one measure.' });
    expect(tools.rank.reason).toBe(RANK_REASON);
  });
});

describe('eligibility: one comparable slice', () => {
  const BACKLOG_ROWS: Row[] = [
    { date: '2026-03-01', queue: 'Billing', open: 40 },
    { date: '2026-03-01', queue: 'Returns', open: 12 },
    { date: '2026-03-08', queue: 'Returns', open: 30 },
    { date: '2026-03-08', queue: 'Billing', open: 42 },
  ];
  const BACKLOG: DatasetOptions = { fields: { open: { role: 'measure', unit: 'tickets', aggregation: 'none' } } };

  it('fixes a snapshot ranking at the latest date and marks that choice required', () => {
    const model = buildModel({ rows: BACKLOG_ROWS, dataset: BACKLOG });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'open', by: 'queue', slice: { date: '2026-03-08' }, order: 'desc' });
    expect(tools.rank.options?.slices.map((option) => [option.field, option.required])).toEqual([['date', true], ['queue', false]]);
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 2 });
  });

  it('compares a snapshot at two dates for one queue, never across queues', () => {
    const model = buildModel({ rows: BACKLOG_ROWS, dataset: BACKLOG });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({
      tool: 'compare', measure: 'open', axis: 'date', prior: '2026-03-01', current: '2026-03-08', slice: { queue: 'Billing' },
    });
    expect(tools.compare.options?.slices.map((option) => [option.field, option.required])).toEqual([['date', false], ['queue', true]]);
    expect(runOperation(model, tools.compare.defaults as never)).toMatchObject({ status: 'ok', absolute: '2' });
    expect(tools.contribution.reason).toBe(CONTRIBUTION_REASON);
  });

  it('does not offer a ranking when categories repeat with nothing to tell the rows apart', () => {
    const rows: Row[] = [
      { region: 'West', bookings: 10 },
      { region: 'West', bookings: 12 },
      { region: 'East', bookings: 7 },
    ];
    const tools = byTool(checkEligibility(buildModel({ rows }), TOOL_NAMES));
    expect(tools.rank).toMatchObject({ eligible: false, code: 'repeated-categories', reason: RANK_REASON });
    expect(tools.rank.hint).toContain('Rows repeat for the same Region');
    expect(tools.compare).toMatchObject({ eligible: false, code: 'ambiguous-selection' });
    expect(tools.summary.eligible).toBe(true);
  });

  it('ranks a one-row-per-category view and compares its last two categories', () => {
    const rows: Row[] = [{ queue: 'Billing', open: 40 }, { queue: 'Returns', open: 12 }, { queue: 'Fraud', open: 7 }];
    const model = buildModel({ rows });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(eligibleTools(Object.values(tools))).toEqual(['summary', 'rank', 'compare']);
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'open', by: 'queue', slice: {}, order: 'desc' });
    expect(tools.compare.defaults).toMatchObject({ axis: 'queue', prior: 'Returns', current: 'Fraud' });
  });

  it('fixes one series on a multi-series chart', () => {
    const rows: Row[] = [
      { category: 'Jan', series: 'West', value: 1 }, { category: 'Feb', series: 'West', value: 2 },
      { category: 'Jan', series: 'East', value: 3 }, { category: 'Feb', series: 'East', value: 4 },
    ];
    const model = buildModel({ rows, origin: 'chart' });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'value', axis: 'category', prior: 'Jan', current: 'Feb', slice: { series: 'West' } });
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'value', by: 'category', slice: { series: 'West' }, order: 'desc' });
    expect(tools.rank.options?.groupBy.map((option) => option.field)).toEqual(['category', 'series']);
  });

  it('fixes one currency when the view mixes them', () => {
    const rows: Row[] = [
      { market: 'US', sales: 100, currency: 'USD' },
      { market: 'CA', sales: 70, currency: 'USD' },
      { market: 'DE', sales: 120, currency: 'EUR' },
      { market: 'FR', sales: 90, currency: 'EUR' },
    ];
    const dataset: DatasetOptions = { fields: { sales: { role: 'measure', currencyField: 'currency' }, currency: { role: 'dimension' } } };
    const model = buildModel({ rows, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'sales', slice: { currency: 'USD' } });
    expect(tools.summary.options?.slices.find((option) => option.field === 'currency')?.required).toBe(true);
    expect(tools.rank.defaults).toMatchObject({ by: 'market', slice: { currency: 'USD' } });
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 2 });
    // The default comparison is a pair in one currency.
    expect(tools.compare.defaults).toEqual({
      tool: 'compare', measure: 'sales', axis: 'market', prior: 'US', current: 'CA', slice: { currency: 'USD' },
    });
    // The currency field can still be named as an axis: a question about USD against EUR is
    // then declined for its real reason instead of being answered about something else.
    expect(tools.compare.options?.axes.map((axis) => axis.field)).toEqual(['market', 'currency']);
    expect(runOperation(model, { tool: 'compare', measure: 'sales', axis: 'currency', prior: 'USD', current: 'EUR' })).toMatchObject({ status: 'needs-input' });
    expect(runOperation(model, tools.compare.defaults as never)).toMatchObject({ status: 'ok', absolute: '-30', metric: { unit: 'USD' } });
  });

  it('does not offer a default built on a value that only one side has', () => {
    // Each store reports on one day only, and rows repeat: no slice gives two matched observations.
    const rows: Row[] = [
      { day: '2026-03-01', store: 'A', open: 1 }, { day: '2026-03-01', store: 'A', open: 2 },
      { day: '2026-03-02', store: 'B', open: 3 }, { day: '2026-03-02', store: 'B', open: 4 },
    ];
    const tools = byTool(checkEligibility(buildModel({ rows }), TOOL_NAMES));
    expect(tools.compare).toMatchObject({ eligible: false, code: 'ambiguous-selection', reason: 'Select two comparable observations of one measure.' });
    expect(tools.compare.hint).toBeTruthy();
  });

  it('offers complete months as the keys when daily rows sit under monthly periods', () => {
    const rows: Row[] = [
      { day: '2026-02-10', revenue: 70000 },
      { day: '2026-02-20', revenue: 50000 },
      { day: '2026-03-05', revenue: 105000 },
      { day: '2026-04-01', revenue: 10 },
    ];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      periods: { field: 'day', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    const model = buildModel({ rows, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toMatchObject({ axis: 'day', prior: '2026-02', current: '2026-03' });
    expect(tools.compare.options?.axes).toEqual([{
      field: 'day', label: 'Day', kind: 'time', grain: 'month',
      keys: [{ key: '2026-02', complete: true }, { key: '2026-03', complete: true }, { key: '2026-04', complete: false }],
    }]);
    expect(runOperation(model, tools.compare.defaults as never)).toMatchObject({ status: 'ok', mode: 'periods', absolute: '-15000' });
  });
});

describe('eligibility: a declared row key that repeats', () => {
  const rows: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
  const model = buildModel({ rows, dataset: REVENUE_DATASET });
  const tools = byTool(checkEligibility(model, TOOL_NAMES));

  it('disables everything that matches or adds rows, and leaves the summary', () => {
    for (const tool of ['rank', 'compare', 'contribution'] as const) {
      expect(tools[tool]).toMatchObject({
        eligible: false,
        code: 'duplicate-row-key',
        reason: 'Some rows repeat the declared row key, so values cannot be matched or added without counting one twice.',
      });
      expect(tools[tool].hint).toContain('"month" and "region"');
      expect(tools[tool].defaults).toBeUndefined();
    }
    expect(tools.summary.eligible).toBe(true);
    const summary = runOperation(model, tools.summary.defaults as never);
    expect(summary).toMatchObject({ status: 'ok', count: { valid: 5, missing: 0 }, total: null });
  });

  it('still reports a missing partition first for contribution', () => {
    const { partition: _partition, ...dataset } = REVENUE_DATASET;
    const entry = byTool(checkEligibility(buildModel({ rows, dataset }), TOOL_NAMES)).contribution;
    expect(entry).toMatchObject({ eligible: false, code: 'no-partition', reason: CONTRIBUTION_REASON });
  });
});

describe('eligibility: defaults always run to an answer', () => {
  const okDefaults = (model: ReturnType<typeof buildModel>, tools: readonly ToolName[] = ['summary', 'rank', 'compare']): void => {
    const entries = byTool(checkEligibility(model, TOOL_NAMES));
    for (const tool of tools) {
      if (!entries[tool].eligible) continue;
      const result = runOperation(model, entries[tool].defaults as never);
      expect(result.status, `${tool}: ${'message' in result ? result.message : ''}`).toBe('ok');
    }
  };

  it('narrows the comparison to one group when a total cannot be compared', () => {
    // East has no March row: the totals cannot be compared, West on its own can.
    const model = buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset: REVENUE_DATASET });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({
      tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03', slice: { region: 'West' },
    });
    expect(tools.compare.options?.slices.find((option) => option.field === 'region')?.required).toBe(true);
    // The latest month has one region, so the ranking falls back to the month that has two.
    expect(tools.rank.defaults).toMatchObject({ by: 'region', slice: { month: '2026-02' } });
    okDefaults(model);
  });

  it('narrows the comparison to one group when the total disagrees with its control total', () => {
    const dataset = revenueDataset({
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '110000' } },
    });
    const model = buildModel({ rows: REVENUE_ROWS, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toMatchObject({ prior: '2026-02', current: '2026-03', slice: { region: 'West' } });
    okDefaults(model);
    // Contribution has no narrower request: it stays available and its answer is the mismatch.
    expect(tools.contribution.eligible).toBe(true);
    expect(runOperation(model, tools.contribution.defaults as never)).toMatchObject({ status: 'blocked', code: 'control-mismatch' });
    // The summary of everything still runs: it withholds the total and says why.
    expect(runOperation(model, tools.summary.defaults as never)).toMatchObject({ status: 'ok', total: null });
  });

  it('holds for every fixture in this file', () => {
    okDefaults(buildModel({ rows: TICKET_ROWS }));
    okDefaults(buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET }));
    okDefaults(buildModel({ rows: REVENUE_ROWS }));
    okDefaults(buildModel({ rows: [...REVENUE_ROWS, { month: '2026-04', region: 'West', revenue: 1 }], dataset: REVENUE_DATASET }));
    okDefaults(buildModel({ rows: REVENUE_ROWS, dataset: revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-02'] } }) }));
  });
});

describe('eligibility: declared periods', () => {
  it('compares two categories when fewer than two periods are complete, and flags the incomplete one', () => {
    const dataset = revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-02'] } });
    const model = buildModel({ rows: REVENUE_ROWS, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    // March is not complete, so February to March is not a comparison Lens will make.
    expect(tools.compare.defaults).toEqual({
      tool: 'compare', measure: 'revenue', axis: 'region', prior: 'West', current: 'East', slice: { month: '2026-02' },
    });
    expect(tools.compare.options?.axes[0]).toEqual({
      field: 'month', label: 'Month', kind: 'time', grain: 'month',
      keys: [{ key: '2026-02', complete: true }, { key: '2026-03', complete: false }],
    });
    expect(runOperation(model, { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' })).toMatchObject({
      status: 'needs-input', code: 'period-incomplete', incomplete: ['2026-03'],
    });
    expect(tools.rank.defaults).toMatchObject({ slice: { month: '2026-02' } });
    expect(tools.contribution).toMatchObject({ eligible: false, code: 'no-complete-periods' });
  });

  it('is not offered along time at all when there is nothing else to compare', () => {
    const rows: Row[] = [{ month: '2026-02', revenue: 120000 }, { month: '2026-03', revenue: 40000 }];
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['month'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02'] },
    };
    const tools = byTool(checkEligibility(buildModel({ rows, dataset }), TOOL_NAMES));
    expect(tools.compare).toMatchObject({
      eligible: false, code: 'no-complete-periods', reason: 'Two complete periods are needed to compare a change.',
    });
    expect(tools.summary.eligible).toBe(true);
  });

  it('defaults a ranking over daily rows to the latest complete month and offers months as slice values', () => {
    const rows: Row[] = [];
    for (const date of ['2026-01-30', '2026-02-01', '2026-02-15', '2026-03-01', '2026-03-09', '2026-04-02']) {
      rows.push({ date, region: 'West', revenue: 100 }, { date, region: 'East', revenue: 90 });
    }
    const dataset: DatasetOptions = {
      fields: { revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } },
      rowKey: ['date', 'region'],
      periods: { field: 'date', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
    };
    const model = buildModel({ rows, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-03' }, order: 'desc' });
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 2, filters: { date: '2026-03' } });
    // Months first (every one present, so a question about an incomplete one is declined, not dropped), then days.
    expect(tools.rank.options?.slices.find((option) => option.field === 'date')).toEqual({
      field: 'date', label: 'Date', kind: 'time', grain: 'day', required: false,
      values: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-01-30', '2026-02-01', '2026-02-15', '2026-03-01', '2026-03-09', '2026-04-02'],
    });
    expect(tools.summary.options?.slices.find((option) => option.field === 'date')?.values.slice(0, 4)).toEqual(['2026-01', '2026-02', '2026-03', '2026-04']);
    expect(tools.compare.defaults).toMatchObject({ axis: 'date', prior: '2026-02', current: '2026-03' });
    expect(tools.compare.options?.axes[0]?.keys).toEqual([
      { key: '2026-01', complete: false }, { key: '2026-02', complete: true }, { key: '2026-03', complete: true }, { key: '2026-04', complete: false },
    ]);
    for (const tool of TOOL_NAMES) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
  });

  it('keeps a snapshot over daily rows on its latest day', () => {
    const rows: Row[] = [];
    for (const date of ['2026-02-27', '2026-02-28', '2026-03-02', '2026-03-09']) {
      rows.push({ date, queue: 'Billing', open: 30 }, { date, queue: 'Onboarding', open: 40 });
    }
    const dataset: DatasetOptions = {
      fields: { open: { role: 'measure', unit: 'tickets', aggregation: 'none' } },
      rowKey: ['date', 'queue'],
      periods: { field: 'date', grain: 'month', complete: ['2026-02'] },
    };
    const model = buildModel({ rows, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.rank.defaults).toMatchObject({ slice: { date: '2026-03-09' } });
    expect(tools.compare.defaults).toMatchObject({ axis: 'date', prior: '2026-03-02', current: '2026-03-09', slice: { queue: 'Billing' } });
    for (const tool of ['summary', 'rank', 'compare'] as const) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
  });
});

describe('eligibility: an inferred currency column', () => {
  const rows: Row[] = [
    { country: 'US', currency: 'USD', sales: 100, tickets: 9 },
    { country: 'DE', currency: 'EUR', sales: 80, tickets: 7 },
    { country: 'JP', currency: 'JPY', sales: 9000, tickets: 5 },
  ];

  it('offers nothing that would mix currencies, and says why', () => {
    const model = buildModel({ rows: rows.map(({ tickets: _tickets, ...rest }) => rest), inferredCurrencyField: 'currency' });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'sales', slice: { currency: 'USD' } });
    expect(tools.rank).toMatchObject({ eligible: false, code: 'mixed-currency', reason: RANK_REASON });
    expect(tools.rank.hint).toContain('Filter "currency" to one currency');
    expect(tools.compare).toMatchObject({ eligible: false, code: 'mixed-currency' });
    expect(tools.compare.hint).toContain('more than one currency');
  });

  it('leaves a measure that is not money alone', () => {
    const dataset: DatasetOptions = { fields: { tickets: { role: 'measure', unit: 'tickets' } } };
    const model = buildModel({ rows: rows.map(({ sales: _sales, ...rest }) => rest), dataset, inferredCurrencyField: 'currency' });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(eligibleTools(Object.values(tools))).toEqual(['summary', 'rank', 'compare']);
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'tickets', slice: {} });
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'tickets', by: 'country', slice: {}, order: 'desc' });
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 3 });
  });
});

describe('eligibility: a multi-series chart nobody described', () => {
  const rows: Row[] = [
    { category: 'Feb', series: 'Revenue', value: 120000 }, { category: 'Mar', series: 'Revenue', value: 105000 },
    { category: 'Feb', series: 'Margin %', value: 31 }, { category: 'Mar', series: 'Margin %', value: 29 },
  ];
  const model = buildModel({ rows, origin: 'chart' });
  const tools = byTool(checkEligibility(model, TOOL_NAMES));

  it('fixes one series in every default, the summary included', () => {
    expect(tools.summary.defaults).toEqual({ tool: 'summary', measure: 'value', slice: { series: 'Revenue' } });
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'value', by: 'category', slice: { series: 'Revenue' }, order: 'desc' });
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar', slice: { series: 'Revenue' } });
    for (const tool of ['summary', 'rank', 'compare'] as const) {
      expect(tools[tool].options?.slices.find((option) => option.field === 'series')?.required, tool).toBe(true);
      expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
    }
  });

  it('still lets a question name the series as what is ranked or compared', () => {
    expect(tools.rank.options?.groupBy.map((option) => option.field)).toEqual(['category', 'series']);
    expect(tools.compare.options?.axes.map((axis) => axis.field)).toEqual(['category', 'series']);
  });

  it('needs no series once the host declares them one metric', () => {
    const dataset: DatasetOptions = { fields: { series: { role: 'dimension', label: 'Region' }, value: { role: 'measure', unit: 'USD' } } };
    const declared = byTool(checkEligibility(buildModel({ rows, dataset, origin: 'chart' }), TOOL_NAMES));
    expect(declared.summary.defaults).toEqual({ tool: 'summary', measure: 'value', slice: {} });
    expect(declared.rank.options?.groupBy).toEqual([{ field: 'category', label: 'Category' }, { field: 'series', label: 'Region' }]);
  });
});
