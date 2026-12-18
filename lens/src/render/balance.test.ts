/**
 * Balance measures and ranking by change, from the product plan's receivables review:
 * two closed snapshots show $360,000 and $420,000 in 60-day-plus receivables; Customer A
 * moves from $160,000 to $240,000, B from $120,000 to $90,000 and C from $80,000 to $90,000.
 */
import { describe, expect, it } from 'vitest';
import type {
  CompareResult,
  ContributionResult,
  IssueResult,
  MetricRef,
  OperationResult,
  RankResult,
  RenderContext,
  RenderedAnswer,
  SummaryResult,
  WorkStep,
} from '../types';
import { renderAnswer } from './index';
import {
  acceptance,
  compare,
  conversion,
  customer,
  operand,
  rankByChange,
  receivables,
  receivablesAcrossDates,
  receivablesAtMarchEnd,
  receivablesBreakdown,
  receivablesBreakdownByDay,
  receivablesByChange,
  receivablesByDay,
  receivablesByMonth,
  revenue,
  revenueMonths,
  revenueSummary,
  row,
} from './__fixtures__/results';

const rows: RenderContext = { locale: 'en-US', origin: 'rows' };
const render = (result: OperationResult): RenderedAnswer => renderAnswer(result, rows);
const step = (answer: RenderedAnswer, label: string): WorkStep | undefined => answer.work.find((entry) => entry.label === label);
const scopeOf = (answer: RenderedAnswer, label: string): string | undefined =>
  answer.scope.find((line) => line.label === label)?.value;
const texts = (answer: RenderedAnswer): string[] => answer.sentences.map((sentence) => sentence.text);

const monthAxis: CompareResult['axis'] = { field: 'month', label: 'Month', kind: 'time', grain: 'month' };
const changeMonths: NonNullable<RankResult['change']>['axis'] = { field: 'month', label: 'Month', kind: 'time', grain: 'month' };

describe('a balance compared at two observations', () => {
  it('says what stood at the end of each month', () => {
    const answer = render(receivablesByMonth);
    expect(answer.headline).toBe(
      '60-day-plus receivables rose $60,000 (16.7%), from $360,000 at the end of February to $420,000 at the end of March.',
    );
    expect(answer.sentences[0]?.claims).toEqual(['net', 'relative', 'prior', 'current']);
  });

  it('says what stood on each date when the snapshots are keyed by day', () => {
    expect(render(receivablesByDay).headline).toBe(
      '60-day-plus receivables rose $60,000 (16.7%), from $360,000 on February 28 to $420,000 on March 31.',
    );
  });

  it('keeps "fell" for a decline, and the years when the snapshots are in different years', () => {
    const fell = render(
      compare({
        metric: receivables,
        axis: monthAxis,
        mode: 'periods',
        prior: operand('2025-12', '120000', [row(0)]),
        current: operand('2026-01', '90000', [row(1)]),
        absolute: '-30000',
        relative: { numerator: '-30000', denominator: '120000', fraction: '-0.25', percent: '-25', exact: true },
      }),
    );
    expect(fell.headline).toBe(
      '60-day-plus receivables fell $30,000 (25%), from $120,000 at the end of December 2025 to $90,000 at the end of January 2026.',
    );
  });

  it('names the slice, and says so when nothing moved', () => {
    const forOne: CompareResult = {
      ...receivablesByMonth,
      filters: { customer: 'Customer A' },
      fields: { customer: { label: 'Customer', kind: 'category' } },
    };
    expect(render(forOne).headline).toBe(
      '60-day-plus receivables for Customer A rose $60,000 (16.7%), from $360,000 at the end of February to $420,000 at the end of March.',
    );
    const flat = render(
      compare({
        metric: receivables,
        axis: monthAxis,
        prior: operand('2026-02', '360000', [row(0)]),
        current: operand('2026-03', '360000', [row(1)]),
        absolute: '0',
        relative: { numerator: '0', denominator: '360000', fraction: '0', percent: '0', exact: true },
      }),
    );
    expect(flat.headline).toBe('60-day-plus receivables stayed at $360,000 from the end of February to the end of March.');
  });

  it('describes the comparison as closed snapshots, as of the two observations', () => {
    const monthly = render(receivablesByMonth);
    expect(scopeOf(monthly, 'Compared')).toBe('As of the end of February 2026 and the end of March 2026 (closed snapshots)');
    expect(scopeOf(monthly, 'Operation')).toBe('Change between two closed snapshots: current minus prior');
    expect(monthly.brief).toContain('Compared: As of the end of February 2026 and the end of March 2026 (closed snapshots)');
    expect(monthly.work.slice(0, 2).map((entry) => entry.label)).toEqual(['End of February 2026', 'End of March 2026']);

    const daily = render(receivablesByDay);
    expect(scopeOf(daily, 'Compared')).toBe('As of February 28, 2026 and March 31, 2026 (closed snapshots)');
    expect(daily.work.slice(0, 2).map((entry) => entry.label)).toEqual(['February 28, 2026', 'March 31, 2026']);
    expect(JSON.stringify([monthly, daily])).not.toMatch(/complete (months|days)/);
  });

  it('says "two observations" when the host has not attested the snapshots, and names the zone when there is one', () => {
    const observed: CompareResult = { ...receivablesByMonth, mode: 'observations' };
    expect(scopeOf(render(observed), 'Compared')).toBe('As of the end of February 2026 and the end of March 2026 (two observations)');
    expect(scopeOf(render(observed), 'Operation')).toBe('Change between two observations: current minus prior');
    const zoned: CompareResult = { ...receivablesByMonth, axis: { ...receivablesByMonth.axis, timeZone: 'Europe/Berlin' } };
    expect(scopeOf(render(zoned), 'Compared')).toBe(
      'As of the end of February 2026 and the end of March 2026 (closed snapshots, Europe/Berlin time)',
    );
  });

  it('names a zero baseline as the value at the close', () => {
    const answer = render(
      compare({
        metric: receivables,
        axis: monthAxis,
        prior: operand('2026-02', '0', [row(0)]),
        current: operand('2026-03', '50000', [row(1)]),
        absolute: '50000',
        relative: null,
        relativeWithheld: 'zero-baseline',
      }),
    );
    expect(answer.headline).toBe('60-day-plus receivables rose $50,000, from $0 at the end of February to $50,000 at the end of March.');
    expect(answer.notes).toEqual(['No percentage change is given because the value at the end of February is zero.']);
    expect(step(answer, 'Relative change')?.expression).toBe('The value at the end of February is zero');
  });

  it('places a month filter at the close of that month when two categories are compared', () => {
    const answer = render(
      compare({
        metric: receivables,
        axis: { field: 'customer', label: 'Customer', kind: 'category' },
        filters: { month: '2026-03' },
        fields: { month: { label: 'Month', kind: 'time', grain: 'month' } },
        prior: operand('Customer B', '90000', [row(4)]),
        current: operand('Customer A', '240000', [row(3)]),
        absolute: '150000',
        relative: { numerator: '150000', denominator: '90000', fraction: '1.666667', percent: '166.6667', exact: false },
      }),
    );
    expect(answer.headline).toBe(
      '60-day-plus receivables at the end of March 2026: Customer A is $150,000 (166.7%) higher than Customer B ($240,000 against $90,000).',
    );
  });
});

describe('a balance broken down by group', () => {
  it('keeps the structure of the breakdown and says "rose"', () => {
    const answer = render(receivablesBreakdown);
    expect(texts(answer)).toEqual([
      '60-day-plus receivables across the supplied customers rose $60,000 (16.7%) from the end of February to the end of March.',
      'Customer A rose $80,000, Customer B fell $30,000 and Customer C rose $10,000.',
      'Together those three changes account for the $60,000 net increase.',
    ]);
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([
      ['net', 'relative'],
      ['group:Customer A', 'group:Customer B', 'group:Customer C'],
      ['reconciliation', 'net'],
    ]);
  });

  it('names the two dates when the snapshots are keyed by day', () => {
    expect(render(receivablesBreakdownByDay).sentences[0]?.text).toBe(
      '60-day-plus receivables across the supplied customers rose $60,000 (16.7%) from February 28 to March 31.',
    );
  });

  it('shows the closing totals in the work and "closed snapshots" in the scope', () => {
    const answer = render(receivablesBreakdown);
    expect(answer.work.slice(0, 4)).toEqual([
      { label: 'End of February total', expression: '$160,000 + $120,000 + $80,000', result: '$360,000' },
      { label: 'End of March total', expression: '$240,000 + $90,000 + $90,000', result: '$420,000' },
      { label: 'Change', expression: '$420,000 − $360,000', result: '+$60,000' },
      { label: 'Relative change', expression: '60,000 / 360,000 ≈ 0.166667', result: '≈ +16.7%' },
    ]);
    expect(step(answer, 'Reconciliation')).toEqual({
      label: 'Reconciliation',
      expression: '$80,000 − $30,000 + $10,000 = $60,000',
      result: 'Matches the change',
    });
    expect(scopeOf(answer, 'Compared')).toBe('As of the end of February 2026 and the end of March 2026 (closed snapshots)');
    expect(scopeOf(render(receivablesBreakdownByDay), 'Compared')).toBe(
      'As of February 28, 2026 and March 31, 2026 (closed snapshots)',
    );
  });

  it('names a zero baseline as the total at the close', () => {
    const fromNothing: ContributionResult = { ...receivablesBreakdown, relative: null, relativeWithheld: 'zero-baseline' };
    expect(render(fromNothing).notes).toEqual([
      'No percentage change is given because the total at the end of February is zero.',
    ]);
  });
});

describe('a balance whose snapshot is not closed', () => {
  const open: IssueResult = {
    version: 1,
    revision: 1,
    tool: 'contribution',
    status: 'needs-input',
    code: 'period-incomplete',
    request: { tool: 'contribution', prior: '2026-02', current: '2026-03' },
    metric: receivables,
    filters: {},
    claims: [],
    notes: [],
    message: '2026-03 is not declared complete, so a breakdown of the change could be misleading.',
    period: { field: 'month', label: 'Month', grain: 'month' },
    partition: customer,
    incomplete: ['2026-03'],
  };

  it('is described as a snapshot, not as an incomplete month', () => {
    expect(render(open).headline).toBe(
      'March 2026 is not marked as a closed snapshot, so it is not compared as one. Compare two closed snapshots, or choose observed dates.',
    );
    expect(render({ ...open, incomplete: ['2026-02', '2026-03'] }).sentences[0]?.text).toBe(
      'February 2026 and March 2026 are not marked as closed snapshots, so they are not compared as such.',
    );
  });

  it('keeps the wording for a flow', () => {
    expect(render({ ...open, metric: revenue }).headline).toBe(
      'March 2026 is not marked complete, so it is not compared as a full month. Compare two complete months, or choose observed dates.',
    );
  });
});

describe('a flow is worded as before', () => {
  it('keeps the acceptance headline byte-identical', () => {
    expect(render(acceptance).headline).toBe(
      'Revenue across the supplied regions fell $15,000 (12.5%) from February to March. West fell $20,000 and East grew $5,000. Together those two changes account for the $15,000 net decline.',
    );
    expect(scopeOf(render(acceptance), 'Compared')).toBe('February 2026 to March 2026 (complete months)');
  });

  it('keeps "grew", "in February" and "complete months" for a compare', () => {
    const grew = render(
      compare({
        metric: revenue,
        axis: monthAxis,
        mode: 'periods',
        prior: operand('2026-02', '360000', [row(0)]),
        current: operand('2026-03', '420000', [row(1)]),
        absolute: '60000',
        relative: { numerator: '60000', denominator: '360000', fraction: '0.166667', percent: '16.6667', exact: false },
      }),
    );
    expect(grew.headline).toBe('Revenue grew $60,000 (16.7%), from $360,000 in February to $420,000 in March.');
    expect(scopeOf(grew, 'Compared')).toBe('February 2026 to March 2026 (complete months)');
    expect(scopeOf(render(revenueMonths), 'Operation')).toBe('Change between two complete periods: current minus prior');
  });

  it('is decided by the aggregation alone: "none" and "sum" both read as today', () => {
    const snapshot: MetricRef = { ...receivables, aggregation: 'none' };
    expect(render({ ...receivablesByMonth, metric: snapshot }).headline).toBe(
      '60-day-plus receivables grew $60,000 (16.7%), from $360,000 in February to $420,000 in March.',
    );
  });
});

describe('a balance summarized', () => {
  it('says as of when a total at one observation stands', () => {
    const answer = render(receivablesAtMarchEnd);
    expect(texts(answer)).toEqual([
      'On March 31, 2026, there are 3 values for 60-day-plus receivables; none are missing.',
      'The lowest is $90,000 (Customer B) and the highest is $240,000 (Customer A).',
      'The total as of March 31, 2026 is $420,000.',
    ]);
    expect(answer.sentences[2]?.claims).toEqual(['total']);
  });

  it('reads a month as the close of that month', () => {
    const byMonth: SummaryResult = {
      ...receivablesAtMarchEnd,
      filters: { month: '2026-03' },
      fields: { month: { label: 'Month', kind: 'time', grain: 'month' }, customer: { label: 'Customer', kind: 'category' } },
    };
    const answer = render(byMonth);
    expect(answer.sentences[0]?.text).toBe(
      'At the end of March 2026, there are 3 values for 60-day-plus receivables; none are missing.',
    );
    expect(answer.sentences[2]?.text).toBe('The total as of the end of March 2026 is $420,000.');
    expect(scopeOf(answer, 'Slice')).toBe('Month: March 2026');
  });

  it('says a balance is not added across dates when several dates are in view', () => {
    const answer = render(receivablesAcrossDates);
    expect(texts(answer)).toEqual([
      'There are 6 values for 60-day-plus receivables; none are missing.',
      'The lowest is $80,000 (February 28, 2026 · Customer C) and the highest is $240,000 (March 31, 2026 · Customer A).',
    ]);
    expect(answer.notes).toEqual([
      'A balance such as 60-day-plus receivables is not added across dates. Choose one date to see its total.',
    ]);
    expect(step(answer, 'Total')).toEqual({ label: 'Total', expression: 'A balance is not added across dates', result: 'Not shown' });
    expect(answer.brief.split('\n').slice(-1)).toEqual([
      'Note: A balance such as 60-day-plus receivables is not added across dates. Choose one date to see its total.',
    ]);
  });

  it('gives the result\'s own reason when one date is in view and the total is still withheld', () => {
    const withheld: SummaryResult = {
      ...receivablesAtMarchEnd,
      claims: receivablesAtMarchEnd.claims.filter((claim) => claim.id !== 'total'),
      total: null,
      totalWithheld: '1 value is missing, and a missing value is unknown, not zero, so the total is unknown.',
    };
    expect(render(withheld).notes).toEqual([
      '1 value is missing, and a missing value is unknown, not zero, so the total is unknown.',
    ]);
  });

  it('leaves the total of a flow as it was', () => {
    expect(render(revenueSummary).sentences[2]?.text).toBe('The total is $465,000.');
    const sliced: SummaryResult = {
      ...revenueSummary,
      filters: { month: '2026-03' },
    };
    expect(render(sliced).sentences[2]?.text).toBe('The total is $465,000.');
    expect(render(sliced).sentences[0]?.text).toBe('In March 2026, there are 4 values for revenue; none are missing.');
  });
});

describe('ranking by change', () => {
  it('names the two observations once and says who moved the most', () => {
    const answer = render(receivablesByChange);
    expect(answer.headline).toBe(
      'From the end of February to the end of March, Customer A rose the most on 60-day-plus receivables, by $80,000 (from $160,000 to $240,000). Customer C rose second most, by $10,000. Customer B fell, by $30,000.',
    );
    expect(texts(answer)).toEqual([
      'From the end of February to the end of March, Customer A rose the most on 60-day-plus receivables, by $80,000 (from $160,000 to $240,000).',
      'Customer C rose second most, by $10,000.',
      'Customer B fell, by $30,000.',
    ]);
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([
      ['rank:Customer A', 'change:Customer A'],
      ['rank:Customer C', 'change:Customer C'],
      ['rank:Customer B', 'change:Customer B'],
    ]);
  });

  it('names the dates for day keys, and reads a flow as a flow', () => {
    const byDay = render(
      rankByChange({
        metric: receivables,
        by: customer,
        axis: { field: 'as_of', label: 'As of', kind: 'time', grain: 'day' },
        prior: '2026-02-28',
        current: '2026-03-31',
        entries: [
          ['Customer A', '160000', '240000', '80000', 1],
          ['Customer C', '80000', '90000', '10000', 2],
          ['Customer B', '120000', '90000', '-30000', 3],
        ],
      }),
    );
    expect(byDay.headline).toBe(
      'From February 28 to March 31, Customer A rose the most on 60-day-plus receivables, by $80,000 (from $160,000 to $240,000). Customer C rose second most, by $10,000. Customer B fell, by $30,000.',
    );
    const flow = render(
      rankByChange({
        metric: revenue,
        by: { field: 'region', label: 'Region' },
        axis: changeMonths,
        prior: '2026-02',
        current: '2026-03',
        entries: [
          ['East', '50000', '55000', '5000', 1],
          ['West', '70000', '50000', '-20000', 2],
        ],
      }),
    );
    expect(flow.headline).toBe(
      'From February to March, East grew the most on revenue, by $5,000 (from $50,000 to $55,000). West fell, by $20,000.',
    );
  });

  it('frames the answer by the largest fall when the order is ascending', () => {
    const answer = render(
      rankByChange({
        metric: receivables,
        by: customer,
        axis: changeMonths,
        prior: '2026-02',
        current: '2026-03',
        order: 'asc',
        entries: [
          ['Customer B', '120000', '90000', '-30000', 1],
          ['Customer D', '50000', '40000', '-10000', 2],
          ['Customer C', '80000', '90000', '10000', 3],
          ['Customer A', '160000', '240000', '80000', 4],
        ],
      }),
    );
    expect(texts(answer)).toEqual([
      'From the end of February to the end of March, Customer B fell the most on 60-day-plus receivables, by $30,000 (from $120,000 to $90,000).',
      'Customer D fell second most, by $10,000.',
      'Customer C rose, by $10,000.',
      'Customer A rose, by $80,000.',
    ]);
    expect(step(answer, 'Order')?.expression).toBe(
      'By change in 60-day-plus receivables, largest fall first; equal changes share a rank',
    );
  });

  it('says an entry that did not move was unchanged, and gives a tie its amount once', () => {
    const answer = render(
      rankByChange({
        metric: receivables,
        by: customer,
        axis: changeMonths,
        prior: '2026-02',
        current: '2026-03',
        entries: [
          ['Customer A', '160000', '240000', '80000', 1],
          ['Customer E', '20000', '100000', '80000', 1],
          ['Customer D', '50000', '50000', '0', 3],
          ['Customer B', '120000', '90000', '-30000', 4],
        ],
      }),
    );
    expect(texts(answer)).toEqual([
      'From the end of February to the end of March, Customer A and Customer E rose the most on 60-day-plus receivables, by $80,000 each.',
      'Customer D was unchanged.',
      'Customer B fell, by $30,000.',
    ]);
    expect(answer.sentences[0]?.claims).toEqual([
      'rank:Customer A',
      'change:Customer A',
      'rank:Customer E',
      'change:Customer E',
    ]);
    expect(answer.work.filter((entry) => entry.label.startsWith('Rank ')).map((entry) => entry.label)).toEqual([
      'Rank 1 (tied)',
      'Rank 1 (tied)',
      'Rank 3',
      'Rank 4',
    ]);
  });

  it('gives no superlative to a ranking in which nothing moved the ranked way', () => {
    const answer = render(
      rankByChange({
        metric: receivables,
        by: customer,
        axis: changeMonths,
        prior: '2026-02',
        current: '2026-03',
        entries: [
          ['Customer D', '50000', '40000', '-10000', 1],
          ['Customer B', '120000', '90000', '-30000', 2],
        ],
      }),
    );
    expect(answer.headline).toBe(
      'From the end of February to the end of March, Customer D fell on 60-day-plus receivables, by $10,000 (from $50,000 to $40,000). Customer B fell, by $30,000.',
    );
  });

  it('ranks a rate in percentage points, with no relative percent', () => {
    const answer = render(
      rankByChange({
        metric: { ...conversion, label: 'Conversion rate' },
        by: { field: 'plan', label: 'Plan' },
        axis: changeMonths,
        prior: '2026-09',
        current: '2026-10',
        entries: [
          ['Team', '12', '14.4', '2.4', 1],
          ['Business', '21.3', '22.4', '1.1', 2],
          ['Starter', '8.5', '8', '-0.5', 3],
        ],
      }),
    );
    expect(texts(answer)).toEqual([
      'From September to October, Team grew the most on conversion rate, by 2.4 percentage points (from 12.0% to 14.4%).',
      'Business grew second most, by 1.1 percentage points.',
      'Starter fell, by 0.5 percentage points.',
    ]);
    expect(step(answer, 'Rank 3')).toEqual({ label: 'Rank 3', expression: 'Starter: 8.0% − 8.5%', result: '−0.5 percentage points' });
    expect(scopeOf(answer, 'Operation')).toBe(
      'Ranking by change: plans by current minus prior, in percentage points, largest rise first; equal changes share a rank',
    );
    expect(answer.headline).not.toMatch(/\(\d[\d.,]*%\)/);
  });

  it('does not call a difference between two categories a movement', () => {
    const answer = render(
      rankByChange({
        metric: { ...revenue, field: 'expenditure', label: 'Expenditure' },
        by: { field: 'line', label: 'Expense line' },
        axis: { field: 'scenario', label: 'Scenario', kind: 'category' },
        prior: 'Budget',
        current: 'Actual',
        entries: [
          ['Seasonal staff', '284000', '351900', '67900', 1],
          ['Utilities', '198500', '236215', '37715', 2],
          ['Grounds contract', '615000', '615000', '0', 3],
          ['Training', '24000', '9360', '-14640', 4],
        ],
      }),
    );
    expect(texts(answer)).toEqual([
      'Comparing Actual with Budget, Seasonal staff is up the most on expenditure, by $67,900 ($351,900 against $284,000).',
      'Utilities is up second most, by $37,715.',
      'Grounds contract is unchanged.',
      'Training is down, by $14,640.',
    ]);
    expect(scopeOf(answer, 'Compared')).toBe('Budget (prior) and Actual (current); 4 of 4 expense lines shown');
  });

  it('names the slice before the two observations', () => {
    const sliced: RankResult = {
      ...receivablesByChange,
      filters: { company: 'Northwind' },
      fields: { company: { label: 'Company', kind: 'category' } },
    };
    const answer = render(sliced);
    expect(answer.sentences[0]?.text).toBe(
      'For Northwind, from the end of February to the end of March, Customer A rose the most on 60-day-plus receivables, by $80,000 (from $160,000 to $240,000).',
    );
    expect(scopeOf(answer, 'Slice')).toBe('Company: Northwind');
  });

  it('makes no claim that the changes add up', () => {
    const answer = render(receivablesByChange);
    expect(answer.headline).not.toMatch(/together|account for|net |total/i);
    expect(answer.work.map((entry) => entry.label)).not.toContain('Reconciliation');
    expect(answer.sentences.flatMap((sentence) => sentence.claims).filter((id) => !/^(rank|change):/.test(id))).toEqual([]);
  });

  it('shows one line of work per entry, current minus prior, and both values of each group', () => {
    const answer = render(receivablesByChange);
    expect(answer.work).toEqual([
      { label: 'Compared', expression: 'Customers with a value for 60-day-plus receivables on both sides', result: '3' },
      {
        label: 'Order',
        expression: 'By change in 60-day-plus receivables, largest rise first; equal changes share a rank',
        result: '3 shown',
      },
      { label: 'Rank 1', expression: 'Customer A: $240,000 − $160,000', result: '+$80,000' },
      { label: 'Rank 2', expression: 'Customer C: $90,000 − $80,000', result: '+$10,000' },
      { label: 'Rank 3', expression: 'Customer B: $90,000 − $120,000', result: '−$30,000' },
    ]);
    expect(answer.operands.columns.map((column) => column.label)).toEqual([
      'Rank',
      'Customer',
      'Month',
      '60-day-plus receivables (USD)',
    ]);
    expect(
      answer.operands.rows.map((entry) => [entry.id, entry.cells.rank, entry.cells.group, entry.cells.observation, entry.cells.value, entry.source]),
    ).toEqual([
      ['prior:Customer A', '1', 'Customer A', 'February 2026', '$160,000', 'Row 1'],
      ['current:Customer A', '1', 'Customer A', 'March 2026', '$240,000', 'Row 4'],
      ['prior:Customer C', '2', 'Customer C', 'February 2026', '$80,000', 'Row 2'],
      ['current:Customer C', '2', 'Customer C', 'March 2026', '$90,000', 'Row 5'],
      ['prior:Customer B', '3', 'Customer B', 'February 2026', '$120,000', 'Row 3'],
      ['current:Customer B', '3', 'Customer B', 'March 2026', '$90,000', 'Row 6'],
    ]);
    expect(answer.operands.rows.every((entry) => entry.ref !== null)).toBe(true);
  });

  it('names the operation, what was compared and the population in the scope and the brief', () => {
    const answer = render(receivablesByChange);
    expect(answer.scope).toEqual([
      { label: 'Metric', value: '60-day-plus receivables (USD)' },
      {
        label: 'Operation',
        value: 'Ranking by change: customers by current minus prior, largest rise first; equal changes share a rank',
      },
      { label: 'Compared', value: 'As of the end of February 2026 and the end of March 2026; 3 of 3 customers shown' },
      { label: 'Slice', value: 'All supplied rows' },
      { label: 'Population', value: '3 customers with a value on both sides' },
      { label: 'Source values', value: '6 values from the supplied rows, revision 1' },
    ]);
    expect(answer.brief.split('\n').slice(1)).toEqual([
      'Metric: 60-day-plus receivables (USD)',
      'Compared: As of the end of February 2026 and the end of March 2026; 3 of 3 customers shown',
      'Slice: All supplied rows',
      'Population: 3 customers with a value on both sides',
    ]);
  });

  it('puts groups that could not be ranked, and a cutoff, in notes', () => {
    const answer = render(
      rankByChange({
        metric: receivables,
        by: customer,
        axis: changeMonths,
        prior: '2026-02',
        current: '2026-03',
        limit: 1,
        totalGroups: 3,
        missing: ['Customer D'],
        entries: [['Customer A', '160000', '240000', '80000', 1]],
      }),
    );
    expect(answer.notes).toEqual([
      '1 of 3 customers is shown.',
      'Customer D has no value on one or both sides and is not ranked.',
    ]);
    expect(scopeOf(answer, 'Compared')).toBe(
      'As of the end of February 2026 and the end of March 2026; top 1 requested; 1 of 3 customers shown',
    );
    expect(scopeOf(answer, 'Population')).toBe('3 customers with a value on both sides; 1 left out');
    expect(step(answer, 'Left out')).toEqual({
      label: 'Left out',
      expression: 'No value on one or both sides: Customer D',
      result: '1',
    });
  });

  it('is not rendered without a claim for every change it would state', () => {
    const unclaimed: RankResult = {
      ...receivablesByChange,
      claims: receivablesByChange.claims.filter((claim) => claim.id !== 'change:Customer C'),
    };
    const answer = render(unclaimed);
    expect(answer.headline).toBe('This answer could not be checked against its source values, so it is not shown.');
    expect(answer.notes).toContain('The result has no claim for: change:Customer C.');
  });

  it('leaves a ranking by value as it was', () => {
    const { change: _change, ...byValue } = receivablesByChange;
    const valued: RankResult = {
      ...byValue,
      claims: receivablesByChange.claims.map((claim) =>
        claim.kind === 'change' ? { ...claim, id: claim.id.replace('change:', 'value:'), kind: 'value' as const } : claim,
      ),
    };
    expect(render(valued).sentences[0]?.text).toBe('Customer A ranks highest on 60-day-plus receivables, at $80,000.');
  });
});
