import { describe, expect, it } from 'vitest';
import { Decimal } from '../core/decimal';
import type { Claim, ContributionResult, DatasetOptions, IssueResult, OperationResult, Row, SourceRef } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, buildModel, revenueDataset } from './__fixtures__/model';
import { runOperation } from './index';

const row = (index: number, revision = 1): SourceRef => ({ kind: 'row', revision, row: index });

function ok(result: OperationResult): ContributionResult {
  if (result.status !== 'ok' || result.tool !== 'contribution') {
    throw new Error(`expected a contribution answer, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result;
}

function failed(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected an issue, got an answer');
  return result;
}

const claimOf = (result: OperationResult, id: string): Claim => {
  const claim = result.claims.find((item) => item.id === id);
  if (!claim) throw new Error(`no claim ${id}; have ${result.claims.map((item) => item.id).join(', ')}`);
  return claim;
};

const acceptance = () => buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, revision: 7 });
const FEB_MAR = { tool: 'contribution', prior: '2026-02', current: '2026-03' } as const;

describe('contribution: the acceptance fixture', () => {
  const result = ok(runOperation(acceptance(), FEB_MAR));

  it('reports the net change and the exact relative change', () => {
    expect(result.prior).toEqual({
      key: '2026-02', value: '120000', sources: [row(0, 7), row(1, 7)], aggregated: true,
      addends: [{ value: '70000', source: row(0, 7) }, { value: '50000', source: row(1, 7) }],
    });
    expect(result.current).toEqual({
      key: '2026-03', value: '105000', sources: [row(2, 7), row(3, 7)], aggregated: true,
      addends: [{ value: '50000', source: row(2, 7) }, { value: '55000', source: row(3, 7) }],
    });
    expect(result.net).toBe('-15000');
    expect(result.direction).toBe('down');
    expect(result.relative).toEqual({
      numerator: '-15000', denominator: '120000', fraction: '-0.125', percent: '-12.5', exact: true,
    });
    expect(result.relativeWithheld).toBeUndefined();
  });

  it('lists West as the driver and East as the offset, largest movement first', () => {
    expect(result.groups.map((group) => [group.label, group.change, group.direction, group.role])).toEqual([
      ['West', '-20000', 'down', 'driver'],
      ['East', '5000', 'up', 'offset'],
    ]);
    const [west, east] = result.groups;
    expect(west?.prior).toEqual({ key: '2026-02', value: '70000', sources: [row(0, 7)], aggregated: false });
    expect(west?.current).toEqual({ key: '2026-03', value: '50000', sources: [row(2, 7)], aggregated: false });
    expect(east?.prior).toEqual({ key: '2026-02', value: '50000', sources: [row(1, 7)], aggregated: false });
    expect(east?.current).toEqual({ key: '2026-03', value: '55000', sources: [row(3, 7)], aggregated: false });
  });

  it('reconciles the group changes with the net movement', () => {
    expect(result.reconciliation).toEqual({ sumOfChanges: '-15000', net: '-15000', residual: '0', reconciled: true });
    expect(result.control).toEqual([]);
    expect(result.population).toBe('supplied-groups');
    expect(result.notes).toContain('Totals are across the supplied Region groups only; no independent total was checked.');
  });

  it('names the metric, period, partition, filters and revision', () => {
    expect(result.version).toBe(1);
    expect(result.revision).toBe(7);
    expect(result.request).toEqual(FEB_MAR);
    expect(result.metric).toEqual({
      field: 'revenue', label: 'Revenue', unit: 'USD', currency: 'USD', isRate: false, aggregation: 'sum',
    });
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    expect(result.partition).toEqual({ field: 'region', label: 'Region' });
    expect(result.filters).toEqual({});
    expect(result.fields).toEqual({});
  });

  it('produces every documented claim with its own sources', () => {
    expect(result.claims.map((claim) => claim.id)).toEqual([
      'prior', 'current', 'net', 'relative', 'group:West', 'group:East', 'reconciliation',
    ]);
    const all = [row(0, 7), row(1, 7), row(2, 7), row(3, 7)];
    const shared = { metric: 'revenue', operation: 'contribution', filters: {}, revision: 7 };
    expect(claimOf(result, 'prior')).toEqual({
      ...shared, id: 'prior', kind: 'value', unit: 'USD', subject: null, value: '120000',
      observations: ['2026-02'], sources: [row(0, 7), row(1, 7)],
    });
    expect(claimOf(result, 'current')).toEqual({
      ...shared, id: 'current', kind: 'value', unit: 'USD', subject: null, value: '105000',
      observations: ['2026-03'], sources: [row(2, 7), row(3, 7)],
    });
    expect(claimOf(result, 'net')).toEqual({
      ...shared, id: 'net', kind: 'change', unit: 'USD', subject: null, value: '-15000',
      observations: ['2026-02', '2026-03'], sources: all,
    });
    expect(claimOf(result, 'relative')).toEqual({
      ...shared, id: 'relative', kind: 'relative-change', unit: '%', subject: null, value: '-12.5',
      observations: ['2026-02', '2026-03'], sources: all,
    });
    expect(claimOf(result, 'group:West')).toEqual({
      ...shared, id: 'group:West', kind: 'change', unit: 'USD', subject: 'West', value: '-20000',
      observations: ['2026-02', '2026-03'], sources: [row(0, 7), row(2, 7)],
    });
    expect(claimOf(result, 'group:East')).toEqual({
      ...shared, id: 'group:East', kind: 'change', unit: 'USD', subject: 'East', value: '5000',
      observations: ['2026-02', '2026-03'], sources: [row(1, 7), row(3, 7)],
    });
    expect(claimOf(result, 'reconciliation')).toEqual({
      ...shared, id: 'reconciliation', kind: 'reconciliation', unit: 'USD', subject: null, value: '-15000',
      observations: ['2026-02', '2026-03'], sources: all,
    });
  });

  it('is plain JSON', () => {
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('puts the periods in chronological order when they are given reversed', () => {
    const reversed = ok(runOperation(acceptance(), { tool: 'contribution', prior: '2026-03', current: '2026-02' }));
    expect(reversed.request).toEqual(FEB_MAR);
    expect(reversed.net).toBe('-15000');
    expect(reversed.notes[0]).toBe('The two periods were put in chronological order: 2026-02 to 2026-03.');
  });
});

describe('contribution: counterexamples for QA', () => {
  it('asks for the missing value when East is removed from March', () => {
    const model = buildModel({ rows: REVENUE_ROWS.slice(0, 3), dataset: REVENUE_DATASET });
    const result = failed(runOperation(model, FEB_MAR));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'East', period: '2026-03' }]);
    expect(result.message).toBe('East has no Revenue value at 2026-03. A missing value is unknown, not zero, so the breakdown cannot be completed.');
    expect(result.claims).toEqual([]);
    // The issue says which breakdown it was about, so it can be worded like the answer.
    expect(result).toMatchObject({
      period: { field: 'month', label: 'Month', grain: 'month' },
      partition: { field: 'region', label: 'Region' },
    });
  });

  it('says so when rows without a period are left out of both totals', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: null, region: 'West', revenue: 999 }];
    const { rowKey: _rowKey, ...dataset } = REVENUE_DATASET;
    const result = ok(runOperation(buildModel({ rows, dataset }), FEB_MAR));
    expect(result.net).toBe('-15000');
    expect(result.notes).toContain('1 row has no Month and is in neither period.');
  });

  it('treats a null as missing, and an explicit zero as a value', () => {
    const withNull: Row[] = [...REVENUE_ROWS.slice(0, 3), { month: '2026-03', region: 'East', revenue: null }];
    const missing = failed(runOperation(buildModel({ rows: withNull, dataset: REVENUE_DATASET }), FEB_MAR));
    expect(missing.code).toBe('missing-value');
    expect(missing.missing).toEqual([{ group: 'East', period: '2026-03' }]);

    const withZero: Row[] = [...REVENUE_ROWS.slice(0, 3), { month: '2026-03', region: 'East', revenue: 0 }];
    const result = ok(runOperation(buildModel({ rows: withZero, dataset: REVENUE_DATASET }), FEB_MAR));
    expect(result.net).toBe('-70000');
    expect(result.groups.map((group) => [group.label, group.change, group.role])).toEqual([
      ['East', '-50000', 'driver'],
      ['West', '-20000', 'driver'],
    ]);
  });

  it('blocks the breakdown when a control total of 110000 for March leaves a 5000 gap', () => {
    const dataset = revenueDataset({
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '110000' } },
    });
    const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), FEB_MAR));
    expect(result.status).toBe('blocked');
    expect(result.code).toBe('control-mismatch');
    expect(result.control).toEqual([
      { period: '2026-03', declared: '110000', computed: '105000', residual: '5000', matches: false },
    ]);
    expect(result.message).toContain('a gap of 5000');
    // What was established: the supplied totals and the residual. No net, no group breakdown.
    expect(result.claims.map((claim) => claim.id)).toEqual(['prior', 'current', 'control:2026-03']);
    expect(claimOf(result, 'control:2026-03')).toMatchObject({
      kind: 'control', unit: 'USD', value: '5000', observations: ['2026-03'], sources: [row(2), row(3)],
    });
    expect('groups' in result).toBe(false);
  });

  it('verifies the population when both periods match their control totals', () => {
    const dataset = revenueDataset({
      partition: {
        field: 'region', measure: 'revenue', exclusive: true, exhaustive: true,
        controlTotals: { '2026-02': '120000', '2026-03': '105000.00' },
      },
    });
    const result = ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), FEB_MAR));
    expect(result.population).toBe('control-verified');
    expect(result.control).toEqual([
      { period: '2026-02', declared: '120000', computed: '120000', residual: '0', matches: true },
      { period: '2026-03', declared: '105000.00', computed: '105000', residual: '0.00', matches: true },
    ]);
    expect(result.claims.map((claim) => claim.id).slice(-2)).toEqual(['control:2026-02', 'control:2026-03']);
  });

  it('stays at supplied-groups when only one period has a control total', () => {
    const dataset = revenueDataset({
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '105000' } },
    });
    const result = ok(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), FEB_MAR));
    expect(result.population).toBe('supplied-groups');
    expect(result.control).toHaveLength(1);
    expect(result.notes.join(' ')).toContain('Only 2026-03 was checked against a control total.');
  });

  it('warns, without blocking, when a total series is mixed into the regions', () => {
    const rows: Row[] = [
      ...REVENUE_ROWS,
      { month: '2026-02', region: 'Total', revenue: 120000 },
      { month: '2026-03', region: 'Total', revenue: 105000 },
    ];
    const result = ok(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), FEB_MAR));
    expect(result.net).toBe('-30000');
    const warnings = result.notes.filter((note) => note.includes('may be a total series'));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('"Total" equals the sum of the other Region groups in both periods');
  });

  it('does not warn about a total series for an ordinary partition', () => {
    const result = ok(runOperation(acceptance(), FEB_MAR));
    expect(result.notes.some((note) => note.includes('total series'))).toBe(false);
  });
});

describe('contribution: baselines, roles and precision', () => {
  const partitionRows = (pairs: Record<string, [number | string, number | string]>): Row[] => [
    ...Object.entries(pairs).map(([region, [before]]) => ({ month: '2026-02', region, revenue: before })),
    ...Object.entries(pairs).map(([region, [, after]]) => ({ month: '2026-03', region, revenue: after })),
  ];
  const run = (pairs: Record<string, [number | string, number | string]>) =>
    ok(runOperation(buildModel({ rows: partitionRows(pairs), dataset: REVENUE_DATASET }), FEB_MAR));

  it('withholds the relative change for a zero baseline', () => {
    const result = run({ West: [0, 300], East: [0, 200] });
    expect(result.net).toBe('500');
    expect(result.relative).toBeNull();
    expect(result.relativeWithheld).toBe('zero-baseline');
    expect(result.claims.some((claim) => claim.id === 'relative')).toBe(false);
  });

  it('withholds the relative change for a negative baseline', () => {
    const result = run({ West: [-300, 100], East: [100, 100] });
    expect(result.prior.value).toBe('-200');
    expect(result.net).toBe('400');
    expect(result.relative).toBeNull();
    expect(result.relativeWithheld).toBe('negative-baseline');
  });

  it('marks unmoved groups flat and, with no net movement, every mover an offset', () => {
    const result = run({ West: [100, 150], East: [100, 50], North: [40, 40] });
    expect(result.net).toBe('0');
    expect(result.direction).toBe('flat');
    expect(result.relative).toMatchObject({ fraction: '0', percent: '0', exact: true });
    expect(result.groups.map((group) => [group.label, group.change, group.role])).toEqual([
      ['East', '-50', 'offset'],
      ['West', '50', 'offset'],
      ['North', '0', 'flat'],
    ]);
  });

  it('orders equal movements by label', () => {
    const result = run({ Zeta: [10, 20], Alpha: [10, 20], Mid: [10, 0] });
    expect(result.groups.map((group) => group.label)).toEqual(['Alpha', 'Mid', 'Zeta']);
  });

  it('keeps source precision and reconciles cents exactly', () => {
    const result = run({ West: ['0.10', '0.30'], East: ['0.20', '0.10'], North: ['1000000.01', '1000000.02'] });
    expect(result.prior.value).toBe('1000000.31');
    expect(result.current.value).toBe('1000000.42');
    expect(result.net).toBe('0.11');
    expect(result.reconciliation).toEqual({ sumOfChanges: '0.11', net: '0.11', residual: '0.00', reconciled: true });
  });

  it('rounds a relative change that does not terminate and says it is not exact', () => {
    const result = run({ West: [1, 2], East: [2, 2] });
    expect(result.relative).toEqual({
      numerator: '1', denominator: '3', fraction: '0.333333', percent: '33.3333', exact: false,
    });
  });
});

describe('contribution: periods', () => {
  it('refuses a period the host has not attested complete', () => {
    const rows: Row[] = [
      ...REVENUE_ROWS,
      { month: '2026-04', region: 'West', revenue: 10000 },
      { month: '2026-04', region: 'East', revenue: 9000 },
    ];
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), { tool: 'contribution', prior: '2026-03', current: '2026-04' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('period-incomplete');
    expect(result.message).toContain('2026-04 is not declared complete');
    expect(result.incomplete).toEqual(['2026-04']);
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
  });

  it('names the time zone its periods were resolved in, unless it is UTC', () => {
    const rows: Row[] = [
      { at: '2026-01-31T23:30:00-05:00', region: 'West', revenue: 5 },
      { at: '2026-01-31T23:40:00-05:00', region: 'East', revenue: 1 },
      { at: '2026-02-01T00:30:00-05:00', region: 'West', revenue: 7 },
      { at: '2026-02-02T00:30:00-05:00', region: 'East', revenue: 4 },
    ];
    const dataset: DatasetOptions = {
      fields: {
        at: { role: 'time', type: 'datetime', format: 'iso-instant' },
        region: { role: 'dimension' },
        revenue: { role: 'measure', aggregation: 'sum' },
      },
      periods: { field: 'at', grain: 'month', timeZone: 'America/New_York', complete: ['2026-01', '2026-02'] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
    };
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'contribution', prior: '2026-01', current: '2026-02' }));
    expect(result.period).toEqual({ field: 'at', label: 'At', grain: 'month', timeZone: 'America/New_York' });
    expect([result.prior.value, result.current.value, result.net]).toEqual(['6', '11', '5']);
    expect(ok(runOperation(acceptance(), FEB_MAR)).period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    // In UTC all four instants are in February: there is no January to compare.
    const utc = failed(runOperation(buildModel({ rows, dataset: { ...dataset, periods: { field: 'at', grain: 'month', complete: ['2026-01', '2026-02'] } } }), { tool: 'contribution', prior: '2026-01', current: '2026-02' }));
    expect(utc.code).toBe('unknown-key');
  });

  it('reports unknown and malformed period keys', () => {
    for (const current of ['2026-05', 'March', '2026-3', '2026-03-01']) {
      const result = failed(runOperation(acceptance(), { tool: 'contribution', prior: '2026-02', current }));
      expect(result.code, current).toBe('unknown-key');
      expect(result.status, current).toBe('needs-input');
    }
    expect(failed(runOperation(acceptance(), { tool: 'contribution', prior: '2026-03', current: '2026-03' })).code).toBe('invalid-request');
  });

  it('notes periods that are not consecutive', () => {
    const rows: Row[] = [
      { month: '2026-01', region: 'West', revenue: 10 },
      { month: '2026-01', region: 'East', revenue: 20 },
      { month: '2026-03', region: 'West', revenue: 15 },
      { month: '2026-03', region: 'East', revenue: 20 },
    ];
    const dataset = revenueDataset({ periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-03'] } });
    const result = ok(runOperation(buildModel({ rows, dataset }), { tool: 'contribution', prior: '2026-01', current: '2026-03' }));
    expect(result.net).toBe('5');
    expect(result.notes).toContain('2026-01 and 2026-03 are not consecutive months.');
  });

  it('adds daily rows into complete months', () => {
    const rows: Row[] = [
      { day: '2026-02-10', region: 'West', revenue: 30000 },
      { day: '2026-02-20', region: 'West', revenue: 40000 },
      { day: '2026-02-10', region: 'East', revenue: 50000 },
      { day: '2026-03-05', region: 'West', revenue: 50000 },
      { day: '2026-03-06', region: 'East', revenue: 25000 },
      { day: '2026-03-07', region: 'East', revenue: 30000 },
    ];
    const dataset = {
      fields: {
        day: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
        region: { role: 'dimension' },
        revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      },
      periods: { field: 'day', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
    } as const;
    const result = ok(runOperation(buildModel({ rows, dataset: dataset as never }), FEB_MAR));
    expect(result.period).toEqual({ field: 'day', label: 'Day', grain: 'month' });
    expect(result.net).toBe('-15000');
    const west = result.groups.find((group) => group.label === 'West');
    expect(west?.prior).toEqual({
      key: '2026-02', value: '70000', sources: [row(0), row(1)], aggregated: true,
      addends: [{ value: '30000', source: row(0) }, { value: '40000', source: row(1) }],
    });
    expect(west?.change).toBe('-20000');
    expect(claimOf(result, 'group:East').sources).toEqual([row(2), row(4), row(5)]);
  });
});

describe('contribution: rows finer than the partition', () => {
  // Region by segment by month. West has no SMB row in March; East has no Mid row in February.
  const rows: Row[] = [
    { month: '2026-02', region: 'West', segment: 'Ent', revenue: 10 },
    { month: '2026-02', region: 'West', segment: 'SMB', revenue: 20 },
    { month: '2026-03', region: 'West', segment: 'Ent', revenue: 15 },
    { month: '2026-02', region: 'East', segment: 'Ent', revenue: 5 },
    { month: '2026-03', region: 'East', segment: 'Ent', revenue: 6 },
    { month: '2026-03', region: 'East', segment: 'Mid', revenue: 7 },
  ];
  const dataset = revenueDataset({
    fields: { ...REVENUE_DATASET.fields, segment: { role: 'dimension' } },
    rowKey: ['month', 'region', 'segment'],
  });

  it('does not treat an absent finer row as zero', () => {
    const result = failed(runOperation(buildModel({ rows, dataset }), FEB_MAR));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('missing-value');
    expect(result.missing).toEqual([{ group: 'West · SMB', period: '2026-03' }, { group: 'East · Mid', period: '2026-02' }]);
    expect(result.claims).toEqual([]);
    // The comparison of the same two months refuses for the same reason.
    const compared = failed(runOperation(buildModel({ rows, dataset }), { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' }));
    expect(compared.code).toBe('missing-value');
    expect(compared.missing).toEqual(result.missing);
  });

  it('refuses in the same way without a declared row key', () => {
    const { rowKey: _rowKey, ...undeclared } = dataset;
    const result = failed(runOperation(buildModel({ rows, dataset: undeclared }), FEB_MAR));
    expect(result.missing).toEqual([{ group: 'West · SMB', period: '2026-03' }, { group: 'East · Mid', period: '2026-02' }]);
  });

  it('adds the finer rows when every combination is present in both periods', () => {
    const complete: Row[] = [...rows, { month: '2026-03', region: 'West', segment: 'SMB', revenue: 0 }, { month: '2026-02', region: 'East', segment: 'Mid', revenue: 9 }];
    const result = ok(runOperation(buildModel({ rows: complete, dataset }), FEB_MAR));
    expect(result.groups.map((group) => [group.label, group.prior.value, group.current.value, group.change])).toEqual([
      ['West', '30', '15', '-15'],
      ['East', '14', '13', '-1'],
    ]);
    expect(result.net).toBe('-16');
    expect(result.groups[0]?.prior.addends).toEqual([{ value: '10', source: row(0) }, { value: '20', source: row(1) }]);
  });

  it('counts the missing values it could not list', () => {
    const many: Row[] = [];
    for (let store = 0; store < 70; store += 1) many.push({ month: '2026-02', region: 'West', segment: `S${store}`, revenue: 1 });
    many.push({ month: '2026-03', region: 'West', segment: 'S0', revenue: 1 });
    const result = failed(runOperation(buildModel({ rows: many, dataset }), FEB_MAR));
    expect(result.missing).toHaveLength(50);
    expect(result.missingCount).toBe(69);
  });
});

describe('contribution: eligibility at run time', () => {
  it('is not available while the declared row key repeats', () => {
    const rows: Row[] = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 55000 }];
    const result = failed(runOperation(buildModel({ rows, dataset: REVENUE_DATASET }), FEB_MAR));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
    expect(result.message).toBe('Some rows repeat the declared row key, so values cannot be matched or added without counting one twice.');
    expect(result.partition).toEqual({ field: 'region', label: 'Region' });
    expect(result.claims).toEqual([]);
  });

  it('is ineligible without a declared partition', () => {
    const { partition: _partition, ...dataset } = REVENUE_DATASET;
    const result = failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset }), FEB_MAR));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
    expect(result.message).toBe('Add a complete partition of an additive measure.');
  });

  it('is ineligible when the partition measure is not additive, is a rate, or is hidden', () => {
    const notAdditive = revenueDataset({
      fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', unit: 'USD', aggregation: 'none' } },
    });
    expect(failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: notAdditive }), FEB_MAR)).code).toBe('not-eligible');

    const rate = revenueDataset({
      fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', unit: '%', percentScale: 'percent' } },
    });
    expect(failed(runOperation(buildModel({ rows: REVENUE_ROWS, dataset: rate }), FEB_MAR)).code).toBe('not-eligible');

    const hidden = buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, hidden: ['region'] });
    expect(failed(runOperation(hidden, FEB_MAR)).code).toBe('not-eligible');
  });

  it('refuses mixed currencies across the compared rows', () => {
    const rows: Row[] = REVENUE_ROWS.map((item, index) => ({ ...item, currency: index === 3 ? 'EUR' : 'USD' }));
    const dataset = revenueDataset({
      fields: {
        ...REVENUE_DATASET.fields,
        revenue: { role: 'measure', unit: 'USD', aggregation: 'sum', currencyField: 'currency' },
        currency: { role: 'dimension' },
      },
    });
    const result = failed(runOperation(buildModel({ rows, dataset }), FEB_MAR));
    expect(result.code).toBe('mixed-currency');
    expect(result.message).toContain('EUR and USD');
  });
});

describe('contribution: property — group changes always reconcile with the net change', () => {
  /** Deterministic PRNG (mulberry32), so a failure can be replayed from its seed. */
  function prng(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  it('holds for 300 random additive partitions with mixed scales and signs', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const random = prng(seed);
      const int = (max: number) => Math.floor(random() * max);
      const amount = (): string => {
        const scale = int(5);
        const whole = int(2_000_000);
        const fraction = scale === 0 ? '' : `.${String(int(10 ** scale)).padStart(scale, '0')}`;
        const sign = random() < 0.15 && (whole > 0 || /[1-9]/.test(fraction)) ? '-' : '';
        return `${sign}${whole}${fraction}`;
      };
      const groupCount = 2 + int(7);
      const rowsPerCell = 1 + int(3);
      const rows: Row[] = [];
      for (const month of ['2026-02', '2026-03']) {
        for (let group = 0; group < groupCount; group += 1) {
          for (let part = 0; part < rowsPerCell; part += 1) rows.push({ month, region: `G${group}`, revenue: amount() });
        }
      }
      // Shuffle so nothing depends on source order.
      for (let index = rows.length - 1; index > 0; index -= 1) {
        const other = int(index + 1);
        [rows[index], rows[other]] = [rows[other] as Row, rows[index] as Row];
      }
      const { rowKey: _rowKey, ...dataset } = REVENUE_DATASET;
      const result = ok(runOperation(buildModel({ rows, dataset }), FEB_MAR));

      // Independent arithmetic straight from the generated strings.
      const total = (month: string) =>
        Decimal.sum(rows.filter((item) => item.month === month).map((item) => Decimal.parse(item.revenue) as Decimal));
      const net = total('2026-03').sub(total('2026-02'));
      const sumOfChanges = Decimal.sum(result.groups.map((group) => Decimal.parse(group.change) as Decimal));

      expect(result.groups, `seed ${seed}`).toHaveLength(groupCount);
      expect(sumOfChanges.eq(net), `seed ${seed}: ${sumOfChanges.toString()} vs ${net.toString()}`).toBe(true);
      expect((Decimal.parse(result.net) as Decimal).eq(net), `seed ${seed}`).toBe(true);
      expect((Decimal.parse(result.reconciliation.sumOfChanges) as Decimal).eq(net), `seed ${seed}`).toBe(true);
      expect((Decimal.parse(result.reconciliation.residual) as Decimal).isZero(), `seed ${seed}`).toBe(true);
      expect(result.reconciliation.reconciled, `seed ${seed}`).toBe(true);
      for (const group of result.groups) {
        const change = (Decimal.parse(group.current.value) as Decimal).sub(Decimal.parse(group.prior.value) as Decimal);
        expect(change.toString(), `seed ${seed} ${group.label}`).toBe(group.change);
        const sign = change.sign();
        const expected = sign === 0 ? 'flat' : net.sign() !== 0 && sign === net.sign() ? 'driver' : 'offset';
        expect(group.role, `seed ${seed} ${group.label}`).toBe(expected);
      }
      const magnitudes = result.groups.map((group) => (Decimal.parse(group.change) as Decimal).abs());
      for (let index = 1; index < magnitudes.length; index += 1) {
        expect((magnitudes[index - 1] as Decimal).cmp(magnitudes[index] as Decimal), `seed ${seed}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
