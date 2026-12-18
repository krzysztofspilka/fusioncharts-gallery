import { describe, expect, it } from 'vitest';
import type { OperationResult, RankResult, RenderContext, RenderedAnswer, WorkStep } from '../types';
import { renderAnswer } from './index';
import {
  ALL,
  contribution,
  row,
  acceptance,
  acceptanceAcrossYears,
  acceptanceControlVerified,
  acceptanceFromChart,
  contributionFromZero,
  controlMismatch,
  controlMismatchWithPartition,
  conversionCompare,
  eastAgainstWest,
  fourGroups,
  fromNegative,
  fromZero,
  manyGroups,
  missingEast,
  offsettingGroups,
  oneThird,
  queueRank,
  queueRankAscending,
  queueRankForSite,
  monthField,
  regionField,
  revenueAcrossYears,
  revenueMonths,
  revenueSummary,
  revenueSummaryWest,
  revenueTwoFilters,
  ticketsByQueue,
  ticketsCompare,
  ticketsSummary,
  unchanged,
  undeclaredWest,
  unknownKey,
  withCents,
} from './__fixtures__/results';

const rows: RenderContext = { locale: 'en-US', origin: 'rows' };
const chart: RenderContext = { locale: 'en-US', origin: 'chart' };
const render = (result: OperationResult, context: RenderContext = rows): RenderedAnswer => renderAnswer(result, context);
const step = (answer: RenderedAnswer, label: string): WorkStep | undefined => answer.work.find((entry) => entry.label === label);
const scopeOf = (answer: RenderedAnswer, label: string): string | undefined =>
  answer.scope.find((line) => line.label === label)?.value;

/** Every piece of text a viewer can see or copy. */
function allText(answer: RenderedAnswer): string[] {
  return [
    answer.headline,
    answer.brief,
    ...answer.sentences.map((sentence) => sentence.text),
    ...answer.scope.flatMap((line) => [line.label, line.value]),
    ...answer.work.flatMap((entry) => [entry.label, entry.expression, entry.result]),
    answer.operands.caption,
    ...answer.operands.columns.map((column) => column.label),
    ...answer.operands.rows.flatMap((row) => [...Object.values(row.cells), row.source]),
    ...answer.notes,
  ];
}

const ACCEPTANCE_HEADLINE =
  'Revenue across the supplied regions fell $15,000 (12.5%) from February to March. West fell $20,000 and East grew $5,000. Together those two changes account for the $15,000 net decline.';

describe('acceptance fixture', () => {
  const answer = render(acceptance);

  it('renders the expected answer exactly', () => {
    expect(answer.headline).toBe(ACCEPTANCE_HEADLINE);
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'Revenue across the supplied regions fell $15,000 (12.5%) from February to March.',
      'West fell $20,000 and East grew $5,000.',
      'Together those two changes account for the $15,000 net decline.',
    ]);
  });

  it('cites the claims each sentence states', () => {
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([
      ['net', 'relative'],
      ['group:West', 'group:East'],
      ['reconciliation', 'net'],
    ]);
  });

  it('shows the work in order: totals with addends, change, fraction, each group, reconciliation', () => {
    expect(answer.work).toEqual([
      { label: 'February total', expression: '$70,000 + $50,000', result: '$120,000' },
      { label: 'March total', expression: '$50,000 + $55,000', result: '$105,000' },
      { label: 'Change', expression: '$105,000 − $120,000', result: '−$15,000' },
      { label: 'Relative change', expression: '−15,000 / 120,000 = −0.125', result: '−12.5%' },
      { label: 'West', expression: '$50,000 − $70,000', result: '−$20,000' },
      { label: 'East', expression: '$55,000 − $50,000', result: '+$5,000' },
      { label: 'Reconciliation', expression: '−$20,000 + $5,000 = −$15,000', result: 'Matches the change' },
    ]);
  });

  it('names the metric, operation, comparison, slice, population and sources in the scope', () => {
    expect(answer.scope).toEqual([
      { label: 'Metric', value: 'Revenue (USD)' },
      { label: 'Operation', value: "Contribution to change by region: each region's current value minus its prior value" },
      { label: 'Compared', value: 'February 2026 to March 2026 (complete months)' },
      { label: 'Slice', value: 'All supplied rows' },
      { label: 'Population', value: 'The supplied regions only (2 regions); no control total checks coverage' },
      { label: 'Source values', value: '4 values from the supplied rows, revision 1' },
    ]);
  });

  it('produces a plain-text brief with the answer, metric and unit, dates with years, slice, population and caveats', () => {
    expect(answer.brief).toBe(
      [
        ACCEPTANCE_HEADLINE,
        'Metric: Revenue (USD)',
        'Compared: February 2026 to March 2026 (complete months)',
        'Slice: All supplied rows',
        'Population: The supplied regions only (2 regions); no control total checks coverage',
        'Note: Totals are across the supplied Region groups only; no independent total was checked.',
      ].join('\n'),
    );
    expect(answer.brief).not.toMatch(/[*_#`]/);
  });

  it('lists the four source values with stable ids, refs and row locators', () => {
    expect(answer.operands.columns).toEqual([
      { key: 'group', label: 'Region', numeric: false },
      { key: 'period', label: 'Month', numeric: false },
      { key: 'value', label: 'Revenue (USD)', numeric: true },
    ]);
    expect(answer.operands.rows).toEqual([
      { id: 'prior:West', cells: { group: 'West', period: 'February 2026', value: '$70,000' }, source: 'Row 1', ref: { kind: 'row', revision: 1, row: 0 } },
      { id: 'prior:East', cells: { group: 'East', period: 'February 2026', value: '$50,000' }, source: 'Row 2', ref: { kind: 'row', revision: 1, row: 1 } },
      { id: 'current:West', cells: { group: 'West', period: 'March 2026', value: '$50,000' }, source: 'Row 3', ref: { kind: 'row', revision: 1, row: 2 } },
      { id: 'current:East', cells: { group: 'East', period: 'March 2026', value: '$55,000' }, source: 'Row 4', ref: { kind: 'row', revision: 1, row: 3 } },
    ]);
  });

  it('passes the result notes through', () => {
    expect(answer.notes).toEqual(['Totals are across the supplied Region groups only; no independent total was checked.']);
  });
});

describe('contribution', () => {
  it('drops "across the supplied regions" once control totals verify the population', () => {
    const answer = render(acceptanceControlVerified);
    expect(answer.sentences[0]?.text).toBe('Revenue fell $15,000 (12.5%) from February to March.');
    expect(scopeOf(answer, 'Population')).toBe("All regions (2 regions): each period total matches the host's control total");
    expect(answer.work.slice(-2)).toEqual([
      { label: 'February 2026 control total', expression: '$120,000 − $120,000', result: 'Matches' },
      { label: 'March 2026 control total', expression: '$105,000 − $105,000', result: 'Matches' },
    ]);
    expect(answer.operands.rows.slice(-1)).toEqual([
      { id: 'control:2026-03', cells: { group: 'Control total', period: 'March 2026', value: '$105,000' }, source: 'Declared by the host', ref: null },
    ]);
  });

  it('names the three largest movers and gives the rest as a count and their combined change', () => {
    const answer = render(manyGroups);
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'Revenue across the supplied regions fell $22,500 (10%) from February to March.',
      'West fell $20,000, North fell $8,000 and East grew $5,000.',
      'The other four regions together grew $500, partly offsetting the decline.',
      'Together, the changes in all seven regions account for the $22,500 net decline.',
    ]);
    // The combined figure is the sum of exactly the claims it cites.
    expect(answer.sentences[2]?.claims).toEqual(['group:South', 'group:Central', 'group:Islands', 'group:Export']);
    expect(step(answer, 'Export')).toEqual({ label: 'Export', expression: '$5,000 − $5,000', result: '$0' });
    expect(step(answer, 'Reconciliation')?.expression).toBe(
      '−$20,000 − $8,000 + $5,000 − $3,000 + $2,000 + $1,500 + $0 = −$22,500',
    );
  });

  it('names a single remaining group instead of counting it', () => {
    const answer = render(fourGroups);
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'Revenue across the supplied regions fell $22,000 (11.6%) from February to March.',
      'West fell $20,000, North fell $8,000 and East grew $5,000.',
      'The remaining region, South, grew $1,000, partly offsetting the decline.',
      'Together, the changes in all four regions account for the $22,000 net decline.',
    ]);
    expect(answer.sentences[2]?.claims).toEqual(['group:South']);
  });

  it('says so when the group changes cancel out', () => {
    const answer = render(offsettingGroups);
    expect(answer.headline).toBe(
      'Revenue across the supplied regions stayed at $120,000 from February to March. East grew $5,000 and West fell $5,000. Together those two changes cancel out, leaving no net change.',
    );
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([
      ['prior', 'current', 'net'],
      ['group:East', 'group:West'],
      ['reconciliation', 'net'],
    ]);
    expect(step(answer, 'Reconciliation')).toEqual({
      label: 'Reconciliation',
      expression: '$5,000 \u2212 $5,000 = $0',
      result: 'Matches the change',
    });
  });

  it('says "by" before a bare number and does not repeat a unit the metric name already says', () => {
    const answer = render(ticketsByQueue);
    expect(answer.headline).toBe(
      'Tickets across the supplied queues grew by 7 (20%) from March 2 to March 9. Billing grew by 5 and Support grew by 2. Together those two changes account for the net increase of 7.',
    );
    expect(scopeOf(answer, 'Compared')).toBe('March 2, 2026 to March 9, 2026 (complete days)');
    expect(step(answer, 'March 2 total')).toEqual({ label: 'March 2 total', expression: '20 + 15', result: '35 tickets' });
    expect(step(answer, 'Change')).toEqual({ label: 'Change', expression: '42 \u2212 35', result: '+7 tickets' });
  });

  it('counts the addends instead of listing them when there are many groups', () => {
    const labels = Array.from({ length: 13 }, (_, index) => `G${String(index + 1).padStart(2, '0')}`);
    const answer = render(
      contribution({
        priorKey: '2026-02',
        currentKey: '2026-03',
        priorTotal: '13000',
        currentTotal: '11700',
        net: '-1300',
        relative: { numerator: '-1300', denominator: '13000', fraction: '-0.1', percent: '-10', exact: true },
        groups: labels.map((label, index) => ({
          label,
          prior: '1000',
          current: '900',
          change: '-100',
          priorSource: row(index),
          currentSource: row(index + 13),
        })),
      }),
    );
    expect(answer.headline).toBe(
      'Revenue across the supplied regions fell $1,300 (10%) from February to March. G01 fell $100, G02 fell $100 and G03 fell $100. The other ten regions together fell $1,000. Together, the changes in all 13 regions account for the $1,300 net decline.',
    );
    expect(answer.work[0]).toEqual({ label: 'February total', expression: 'Sum of 13 regions', result: '$13,000' });
    expect(step(answer, 'Reconciliation')).toEqual({
      label: 'Reconciliation',
      expression: 'Sum of 13 region changes = \u2212$1,300',
      result: 'Matches the change',
    });
    expect(answer.work).toHaveLength(2 + 2 + 13 + 1);
    expect(answer.operands.rows).toHaveLength(26);
  });

  it('gives the fifty largest movers their own line of work and counts the rest', () => {
    const labels = Array.from({ length: 60 }, (_, index) => `G${String(index + 1).padStart(2, '0')}`);
    const answer = render(
      contribution({
        priorKey: '2026-02',
        currentKey: '2026-03',
        priorTotal: '60000',
        currentTotal: '54000',
        net: '-6000',
        relative: { numerator: '-6000', denominator: '60000', fraction: '-0.1', percent: '-10', exact: true },
        groups: labels.map((label, index) => ({
          label,
          prior: '1000',
          current: '900',
          change: '-100',
          priorSource: row(index),
          currentSource: row(index + 60),
        })),
      }),
    );
    expect(answer.work.map((entry) => entry.label).slice(-3)).toEqual(['G50', 'Other regions', 'Reconciliation']);
    expect(step(answer, 'Other regions')).toEqual({
      label: 'Other regions',
      expression: 'Both values of each are listed in the source values table',
      result: '10 more',
    });
    expect(answer.operands.rows).toHaveLength(120);
    expect(answer.sentences[2]?.text).toBe('The other 57 regions together fell $5,700.');
  });

  it('says so when no group moved', () => {
    const answer = render(
      contribution({
        priorKey: '2026-02',
        currentKey: '2026-03',
        priorTotal: '120000',
        currentTotal: '120000',
        net: '0',
        relative: { numerator: '0', denominator: '120000', fraction: '0', percent: '0', exact: true },
        groups: [
          { label: 'East', prior: '50000', current: '50000', change: '0', priorSource: row(1), currentSource: row(3) },
          { label: 'West', prior: '70000', current: '70000', change: '0', priorSource: row(0), currentSource: row(2) },
        ],
      }),
    );
    expect(answer.headline).toBe(
      'Revenue across the supplied regions stayed at $120,000 from February to March. Neither region changed.',
    );
  });

  it('shows every amount of one metric with the same number of fraction digits', () => {
    const answer = render(withCents);
    expect(answer.headline).toBe(
      'Revenue across the supplied regions fell $150.25 (12.5%) from February to March. West fell $200.25 and East grew $50.00. Together those two changes account for the $150.25 net decline.',
    );
    expect(step(answer, 'February total')).toEqual({ label: 'February total', expression: '$700.50 + $500.00', result: '$1,200.50' });
    expect(step(answer, 'Relative change')).toEqual({
      label: 'Relative change',
      expression: '−150.25 / 1,200.50 ≈ −0.125156',
      result: '≈ −12.5%',
    });
  });

  it('gives no percentage for a zero baseline and says why', () => {
    const answer = render(contributionFromZero);
    expect(answer.headline).toBe(
      'Revenue across the supplied regions grew $500 from February to March. West grew $300 and East grew $200. Together those two changes account for the $500 net increase.',
    );
    expect(answer.sentences[0]?.claims).toEqual(['net']);
    expect(answer.notes).toContain('No percentage change is given because the February total is zero.');
    expect(step(answer, 'Relative change')).toEqual({ label: 'Relative change', expression: 'The February total is zero', result: 'Not given' });
  });

  it('keeps the years when the periods cross a year boundary', () => {
    const answer = render(acceptanceAcrossYears);
    expect(answer.sentences[0]?.text).toBe(
      'Revenue across the supplied regions fell $15,000 (12.5%) from December 2025 to January 2026.',
    );
    expect(answer.work[0]?.label).toBe('December 2025 total');
    expect(answer.brief).toContain('Compared: December 2025 to January 2026 (complete months)');
  });
});

describe('compare', () => {
  it('renders the tickets example: +7, 20%, without saying the unit twice', () => {
    const answer = render(ticketsCompare);
    expect(answer.headline).toBe('Tickets grew by 7 (20%), from 35 on March 2 to 42 on March 9.');
    expect(answer.sentences[0]?.claims).toEqual(['net', 'relative', 'prior', 'current']);
    expect(answer.work).toEqual([
      { label: 'March 2, 2026', expression: 'Row 1', result: '35 tickets' },
      { label: 'March 9, 2026', expression: 'Row 2', result: '42 tickets' },
      { label: 'Change', expression: '42 − 35', result: '+7 tickets' },
      { label: 'Relative change', expression: '7 / 35 = 0.2', result: '+20%' },
    ]);
    expect(scopeOf(answer, 'Metric')).toBe('Tickets');
    expect(scopeOf(answer, 'Compared')).toBe('March 2, 2026 to March 9, 2026 (two observations)');
    expect(answer.brief).toBe(
      [
        'Tickets grew by 7 (20%), from 35 on March 2 to 42 on March 9.',
        'Metric: Tickets',
        'Compared: March 2, 2026 to March 9, 2026 (two observations)',
        'Slice: All supplied rows',
        'Population: One supplied value on each side',
      ].join('\n'),
    );
  });

  it('renders the conversion example in percentage points with both base values and no relative percent', () => {
    const answer = render(conversionCompare, chart);
    expect(answer.headline).toBe('Conversion grew by 0.5 percentage points, from 2.0% in January to 2.5% in February.');
    expect(answer.sentences[0]?.claims).toEqual(['net', 'prior', 'current']);
    expect(answer.headline).not.toMatch(/\(\d[\d.,]*%\)/);
    expect(answer.work).toEqual([
      { label: 'January 2026', expression: 'Jan', result: '2.0%' },
      { label: 'February 2026', expression: 'Feb', result: '2.5%' },
      { label: 'Change', expression: '2.5% − 2.0%', result: '+0.5 percentage points' },
      { label: 'Relative change', expression: 'Rates are compared in percentage points', result: 'Not given' },
    ]);
    expect(scopeOf(answer, 'Metric')).toBe('Conversion (%)');
    expect(scopeOf(answer, 'Operation')).toBe('Change between two observations: current minus prior, in percentage points');
    expect(answer.notes).toEqual(['A rate is compared in percentage points, so no percentage change is given.']);
  });

  it('never prints a relative percent for a rate, even if a result carries one', () => {
    const withRelative: OperationResult = {
      ...conversionCompare,
      relative: { numerator: '0.5', denominator: '2', fraction: '0.25', percent: '25', exact: true },
    };
    const answer = render(withRelative, chart);
    expect(answer.headline).toBe('Conversion grew by 0.5 percentage points, from 2.0% in January to 2.5% in February.');
    expect(allText(answer).join('\n')).not.toContain('25%');
  });

  it('names complete months and the slice when two periods of a filtered series are compared', () => {
    const answer = render(revenueMonths);
    expect(answer.headline).toBe('Revenue for West fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.');
    expect(scopeOf(answer, 'Compared')).toBe('February 2026 to March 2026 (complete months)');
    expect(scopeOf(answer, 'Slice')).toBe('Region: West');
  });

  it('gives no percentage for a zero baseline and says why', () => {
    const answer = render(fromZero);
    expect(answer.headline).toBe('Revenue grew $500, from $0 in February to $500 in March.');
    expect(answer.sentences[0]?.claims).toEqual(['net', 'prior', 'current']);
    expect(answer.notes).toEqual(['No percentage change is given because the February value is zero.']);
    expect(step(answer, 'Relative change')).toEqual({ label: 'Relative change', expression: 'The February value is zero', result: 'Not given' });
  });

  it('gives no percentage for a negative baseline and keeps its minus sign', () => {
    const answer = render(fromNegative);
    expect(answer.headline).toBe('Profit grew $30,000, from −$10,000 in February to $20,000 in March.');
    expect(answer.notes).toEqual(['No percentage change is given because the February value is negative.']);
    expect(step(answer, 'Change')).toEqual({ label: 'Change', expression: '$20,000 − (−$10,000)', result: '+$30,000' });
  });

  it('rounds a non-terminating relative change in the sentence and marks it in the work', () => {
    const answer = render(oneThird);
    expect(answer.headline).toBe('Tickets grew by 1 (33.3%), from 3 on March 2 to 4 on March 9.');
    expect(step(answer, 'Relative change')).toEqual({
      label: 'Relative change',
      expression: '1 / 3 ≈ 0.333333',
      result: '≈ +33.3%',
    });
  });

  it('keeps the years when the two sides are in different years', () => {
    const answer = render(revenueAcrossYears);
    expect(answer.headline).toBe('Revenue fell $15,000 (12.5%), from $120,000 in December 2025 to $105,000 in January 2026.');
    expect(scopeOf(answer, 'Compared')).toBe('December 2025 to January 2026 (complete months)');
    // Each side is a sum of two rows: no single point to highlight.
    expect(answer.operands.rows.map((row) => [row.source, row.ref])).toEqual([
      ['Row 1, Row 2', null],
      ['Row 3, Row 4', null],
    ]);
    expect(answer.work[0]).toEqual({ label: 'December 2025', expression: 'Sum of 2 values (Row 1, Row 2)', result: '$120,000' });
  });

  it('says so when nothing moved', () => {
    const answer = render(unchanged);
    expect(answer.headline).toBe('Tickets stayed at 35 from March 2 to March 9.');
    expect(answer.sentences[0]?.claims).toEqual(['net', 'prior', 'current']);
  });

  it('compares two categories without calling it a movement over time', () => {
    const answer = render(eastAgainstWest);
    expect(answer.headline).toBe(
      'Revenue in February 2026: West is $20,000 (40%) higher than East ($70,000 against $50,000).',
    );
    expect(scopeOf(answer, 'Slice')).toBe('Month: February 2026');
  });
});

describe('rank', () => {
  it('shares a rank between equal values and explains the tie at the cutoff', () => {
    const answer = render(queueRank);
    expect(answer.headline).toBe(
      'On March 9, 2026, Billing ranks highest on open tickets, at 42. Sales and Support tie for second highest, at 35 each.',
    );
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([
      ['rank:Billing', 'value:Billing'],
      ['rank:Sales', 'value:Sales', 'rank:Support', 'value:Support'],
    ]);
    expect(answer.notes).toEqual([
      'The top 2 were requested; 3 of 5 queues are shown because of a tie at the cutoff.',
      'Escalations has no value and is not ranked.',
    ]);
    expect(answer.work).toEqual([
      { label: 'Compared', expression: 'Queues with a value for open tickets', result: '5' },
      { label: 'Left out', expression: 'No value: Escalations', result: '1' },
      { label: 'Order', expression: 'By open tickets, highest first; equal values share a rank', result: '3 shown' },
      { label: 'Rank 1', expression: 'Billing', result: '42 tickets' },
      { label: 'Rank 2 (tied)', expression: 'Sales', result: '35 tickets' },
      { label: 'Rank 2 (tied)', expression: 'Support', result: '35 tickets' },
    ]);
    expect(answer.scope).toEqual([
      { label: 'Metric', value: 'Open tickets' },
      { label: 'Operation', value: 'Ranking of queues by open tickets, highest first; equal values share a rank' },
      { label: 'Compared', value: 'Top 2 requested; 3 of 5 queues shown' },
      { label: 'Slice', value: 'Date: March 9, 2026' },
      { label: 'Population', value: '5 queues with a value; 1 left out with no value' },
      { label: 'Source values', value: '3 values from the supplied rows, revision 2' },
    ]);
    expect(answer.operands.rows.map((row) => [row.id, row.cells.rank, row.cells.group, row.cells.value, row.source])).toEqual([
      ['value:Billing', '1', 'Billing', '42', 'Row 1'],
      ['value:Sales', '2', 'Sales', '35', 'Row 4'],
      ['value:Support', '2', 'Support', '35', 'Row 2'],
    ]);
  });

  /** A ranking of the given [label, value, rank] entries, with the claims the contract requires. */
  const ranking = (items: [string, string, number][]): RankResult => {
    const [rankClaim, valueClaim] = queueRankAscending.claims;
    if (!rankClaim || !valueClaim) throw new Error('fixture has no claims');
    return {
      ...queueRankAscending,
      order: 'desc',
      request: { tool: 'rank', measure: 'open_tickets', by: 'queue', order: 'desc' },
      totalGroups: items.length,
      entries: items.map(([key, value, rank], index) => ({
        rank,
        tied: items.filter((item) => item[2] === rank).length > 1,
        operand: { key, value, sources: [row(index, 2)], aggregated: false },
      })),
      claims: items.flatMap(([key, value, rank], index) => [
        { ...rankClaim, id: `rank:${key}`, subject: key, value: String(rank), sources: [row(index, 2)] },
        { ...valueClaim, id: `value:${key}`, subject: key, value, sources: [row(index, 2)] },
      ]),
    };
  };

  it('names the first five ranks of a long list and points to the rest', () => {
    const answer = render(
      ranking([
        ['A', '70', 1],
        ['B', '60', 2],
        ['C', '50', 3],
        ['D', '40', 4],
        ['E', '30', 5],
        ['F', '20', 6],
        ['G', '10', 7],
      ]),
    );
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'A ranks highest on open tickets, at 70.',
      'B ranks second highest, at 60.',
      'C ranks third highest, at 50.',
      'D ranks fourth highest, at 40.',
      'E ranks fifth highest, at 30.',
    ]);
    expect(answer.notes).toEqual(['The answer names the first five ranks; all 7 shown entries are listed under Show work.']);
    expect(answer.work.filter((entry) => entry.label.startsWith('Rank '))).toHaveLength(7);
    expect(answer.operands.rows).toHaveLength(7);
  });

  it('counts a large tie instead of listing every name', () => {
    const answer = render(
      ranking([
        ['A', '9', 1],
        ['B', '9', 1],
        ['C', '9', 1],
        ['D', '9', 1],
        ['E', '9', 1],
        ['F', '9', 1],
        ['G', '4', 7],
      ]),
    );
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'Six queues tie for highest on open tickets, at 9 each, including A, B and C.',
      'G ranks seventh highest, at 4.',
    ]);
    expect(answer.sentences[0]?.claims).toHaveLength(12);
  });

  it('counts from the lowest when the order is ascending', () => {
    const answer = render(queueRankAscending);
    expect(answer.headline).toBe(
      'Other ranks lowest on open tickets, at 5. Returns ranks second lowest, at 20. Billing ranks third lowest, at 42.',
    );
    expect(answer.notes).toEqual([]);
  });
});

describe('summary', () => {
  it('reports count, lowest, highest and the total when the result has one', () => {
    const answer = render(revenueSummary);
    expect(answer.headline).toBe(
      'There are 4 values for revenue; none are missing. The lowest is $105,000 (March 2026) and the highest is $130,000 (April 2026). The total is $465,000.',
    );
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([['count', 'missing'], ['min', 'max'], ['total']]);
    expect(answer.work).toEqual([
      { label: 'Valid values', expression: 'Observations with a value for revenue', result: '4' },
      { label: 'Missing values', expression: 'Observations with no value; left out, not treated as zero', result: '0' },
      { label: 'Lowest', expression: 'March 2026', result: '$105,000' },
      { label: 'Highest', expression: 'April 2026', result: '$130,000' },
      { label: 'Total', expression: 'Sum of 4 values (Row 1 and 3 more)', result: '$465,000' },
    ]);
    expect(answer.brief).toBe(
      [
        answer.headline,
        'Metric: Revenue (USD)',
        'Slice: All supplied rows',
        'Population: 4 valid values; 0 missing',
        'Note: The total adds the 4 supplied values in this slice only.',
      ].join('\n'),
    );
  });

  it('gives no total when the result has none, and says why in a note', () => {
    const answer = render(ticketsSummary);
    expect(answer.headline).toBe(
      'There are 3 values for tickets; 1 is missing. The lowest is 35 (March 2, 2026) and the highest is 42 (March 9, 2026).',
    );
    expect(answer.headline).not.toMatch(/total/i);
    expect(answer.sentences.flatMap((sentence) => sentence.claims)).not.toContain('total');
    expect(answer.notes).toEqual(['Tickets is not declared additive, so no total is shown.']);
    expect(step(answer, 'Total')).toEqual({
      label: 'Total',
      expression: 'Tickets is not declared additive, so no total is shown.',
      result: 'Not shown',
    });
    expect(answer.operands.rows.map((row) => row.id)).toEqual(['min', 'max']);
  });

  it('reads an observation made of several field values', () => {
    const composite: OperationResult = {
      ...revenueSummary,
      fields: { month: monthField, region: regionField },
      min: {
        ...revenueSummary.min,
        key: '2026-03 · West',
        identity: [
          { field: 'month', value: '2026-03' },
          { field: 'region', value: 'West' },
        ],
      },
    };
    expect(render(composite).sentences[1]?.text).toBe(
      'The lowest is $105,000 (March 2026 · West) and the highest is $130,000 (April 2026).',
    );
  });
});

describe('the slice in the headline', () => {
  it('names a category filter in a compare, so the answer is not read as the whole metric', () => {
    expect(render(revenueMonths).headline).toBe(
      'Revenue for West fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
    // The same request on rows with no dataset declaration: no unit, so bare numbers and "by".
    expect(render(undeclaredWest).headline).toBe(
      'Revenue for West fell by 20,000 (28.6%), from 70,000 in February to 50,000 in March.',
    );
  });

  it('names both filters of a compare, each with its field so two values are not read as a sum', () => {
    const answer = render(revenueTwoFilters);
    expect(answer.headline).toBe(
      'Revenue where Region is West and Segment is Enterprise fell $10,000 (25%), from $40,000 in February to $30,000 in March.',
    );
    expect(scopeOf(answer, 'Slice')).toBe('Region: West; Segment: Enterprise');
    expect(answer.brief.split('\n')).toContain('Slice: Region: West; Segment: Enterprise');
  });

  it('gives a value that is ambiguous on its own with its field label', () => {
    const active: OperationResult = { ...revenueMonths, filters: { active: 'true' } };
    expect(render(active).headline).toBe(
      'Revenue where Active is true fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
    const numbered: OperationResult = { ...revenueMonths, filters: { store_id: '12', region: 'West' } };
    expect(render(numbered).sentences[0]?.text).toBe(
      'Revenue where Store id is 12 and Region is West fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
  });

  it('names the slice when nothing moved and when two categories are compared', () => {
    const flat: OperationResult = { ...unchanged, filters: { queue: 'Billing' } };
    expect(render(flat).headline).toBe('Tickets for Billing stayed at 35 from March 2 to March 9.');
    const both: OperationResult = { ...eastAgainstWest, filters: { month: '2026-02', segment: 'Enterprise' } };
    expect(render(both).headline).toBe(
      'Revenue for Enterprise in February 2026: West is $20,000 (40%) higher than East ($70,000 against $50,000).',
    );
  });

  it('opens a sliced summary with the slice', () => {
    const answer = render(revenueSummaryWest);
    expect(answer.headline).toBe(
      'For West, there are 2 values for revenue; none are missing. The lowest is $50,000 (March 2026) and the highest is $70,000 (February 2026). The total is $120,000.',
    );
    expect(answer.sentences[0]?.claims).toEqual(['count', 'missing']);
    expect(scopeOf(answer, 'Slice')).toBe('Region: West');
  });

  it('names two filters of a summary and does not repeat a bare row position as a place', () => {
    // Every identifying field is fixed by the slice, so the operand has nothing left to name but its row.
    const one = { ...revenueSummaryWest.min, key: 'row 3', identity: [] };
    const single: OperationResult = {
      ...revenueSummaryWest,
      filters: { region: 'West', month: '2026-03' },
      count: { valid: 1, missing: 0 },
      min: one,
      max: one,
      total: { ...revenueSummaryWest.total!, value: '50000', sources: one.sources },
    };
    const answer = render(single);
    expect(answer.headline).toBe(
      'For West in March 2026, there is 1 value for revenue; none are missing. The only value is $50,000. The total is $50,000.',
    );
    expect(step(answer, 'Lowest')).toEqual({ label: 'Lowest', expression: 'Row 3', result: '$50,000' });
  });

  it('opens a ranking with its date and its category filter, each named once', () => {
    const answer = render(queueRankForSite);
    expect(answer.sentences.map((sentence) => sentence.text)).toEqual([
      'For Berlin on March 9, 2026, Billing ranks highest on open tickets, at 42.',
      'Sales and Support tie for second highest, at 35 each.',
    ]);
    expect(scopeOf(answer, 'Slice')).toBe('Date: March 9, 2026; Site: Berlin');
  });

  it('reads a month filter on a ranking as a date', () => {
    const monthly: OperationResult = { ...queueRankAscending, filters: { month: '2026-03' }, fields: { month: monthField } };
    expect(render(monthly).sentences[0]?.text).toBe('In March 2026, Other ranks lowest on open tickets, at 5.');
  });

  it('leaves an unsliced answer exactly as it was', () => {
    expect(render(acceptance).headline).toBe(ACCEPTANCE_HEADLINE);
    expect(render(ticketsCompare).headline).toBe('Tickets grew by 7 (20%), from 35 on March 2 to 42 on March 9.');
    expect(render(queueRankAscending).sentences[0]?.text).toBe('Other ranks lowest on open tickets, at 5.');
    expect(render(revenueSummary).sentences[0]?.text).toBe('There are 4 values for revenue; none are missing.');
    // Taking the filter away from a sliced result removes the phrase and nothing else.
    const unsliced: OperationResult = { ...revenueMonths, filters: {} };
    expect(render(unsliced).headline).toBe('Revenue fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.');
    const unslicedSummary: OperationResult = { ...revenueSummaryWest, filters: {} };
    expect(render(unslicedSummary).sentences[0]?.text).toBe('There are 2 values for revenue; none are missing.');
    const unslicedRank: OperationResult = { ...queueRank, filters: {} };
    expect(render(unslicedRank).sentences[0]?.text).toBe('Billing ranks highest on open tickets, at 42.');
  });

  for (const { name, result, origin } of ALL) {
    if (result.status !== 'ok' || Object.keys(result.filters).length === 0) continue;
    it(`${name}: names every filter exactly once in the first sentence, and nowhere later`, () => {
      const answer = renderAnswer(result, { locale: 'en-US', origin });
      const [first, ...rest] = answer.sentences.map((sentence) => sentence.text);
      for (const value of Object.values(result.filters)) {
        const shown = /^\d{4}-\d{2}-\d{2}$/.test(value)
          ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(
              new Date(`${value}T00:00:00Z`),
            )
          : /^\d{4}-\d{2}$/.test(value)
            ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(
                new Date(`${value}-01T00:00:00Z`),
              )
            : value;
        expect(first?.split(shown).length, `${shown} in "${first}"`).toBe(2);
        // One sentence may say the date again on purpose: the total of a balance says as of when.
        const restated = result.metric.aggregation === 'balance' ? /^The total as of /u : null;
        for (const later of rest) {
          if (restated?.test(later)) continue;
          expect(later).not.toContain(shown);
        }
      }
    });
  }
});

describe('issue results', () => {
  it('explains a missing value from the structured fields', () => {
    const answer = render(missingEast);
    expect(answer.headline).toBe('East has no March value, so the breakdown cannot be completed. Supply it, or an explicit zero.');
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([[], []]);
    expect(answer.work).toEqual([]);
    expect(scopeOf(answer, 'Operation')).toBe('Contribution to change (waiting for input)');
    expect(scopeOf(answer, 'Compared')).toBe('February 2026 to March 2026');
  });

  it('lists a few missing values and gives examples of many', () => {
    const two: OperationResult = {
      ...missingEast,
      missing: [
        { group: 'East', period: '2026-03' },
        { group: 'North', period: '2026-02' },
      ],
    };
    expect(render(two).headline).toBe(
      'East has no March value and North has no February value, so the breakdown cannot be completed. Supply them, or explicit zeros.',
    );
    const many: OperationResult = {
      ...missingEast,
      missing: ['East', 'North', 'South', 'West'].map((group) => ({ group, period: '2026-03' })),
    };
    expect(render(many).headline).toBe(
      'Values are missing for East in March, North in March and others, so the breakdown cannot be completed. Supply them, or explicit zeros.',
    );
  });

  it('names each missing value once, and words the remedy for the tool', () => {
    const repeated: OperationResult = {
      ...missingEast,
      tool: 'rank',
      request: { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } },
      missing: [
        { group: 'East', period: '2026-03' },
        { group: 'East', period: '2026-03' },
        { group: 'North', period: '' },
      ],
    };
    // A ranking's issue does not say what kind of field the period belongs to: it is shown as written.
    expect(render(repeated).headline).toBe(
      'East has no 2026-03 value and North has no value, so the ranking cannot be completed. Supply them, or explicit zeros.',
    );
    // Once the result names its period field, the same key is a date.
    const dated: OperationResult = { ...repeated, period: { field: 'month', label: 'Month', grain: 'month' } };
    expect(render(dated).headline).toBe(
      'East has no March 2026 value and North has no value, so the ranking cannot be completed. Supply them, or explicit zeros.',
    );
  });

  it('counts the missing values only when the result says how many there are in all', () => {
    const counted: OperationResult = {
      ...missingEast,
      missing: ['East', 'North', 'South', 'West'].map((group) => ({ group, period: '2026-03' })),
      missingCount: 60,
    };
    expect(render(counted).headline).toBe(
      '60 values are missing, including East in March and North in March, so the breakdown cannot be completed. Supply them, or explicit zeros.',
    );
  });

  it('explains a control mismatch with the residual and the control arithmetic', () => {
    const answer = render(controlMismatchWithPartition);
    expect(answer.headline).toBe(
      'March: the supplied regions add up to $105,000 but the control total is $110,000. $5,000 is unaccounted for, so the breakdown is not shown.',
    );
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([['control:2026-03', 'current'], ['control:2026-03']]);
    expect(answer.work).toEqual([
      { label: 'March 2026 control total', expression: '$110,000 − $105,000', result: '$5,000 unaccounted for' },
    ]);
    expect(scopeOf(answer, 'Operation')).toBe('Contribution to change (blocked)');
    expect(answer.operands.rows.map((row) => [row.id, row.cells.group, row.cells.observation, row.cells.value, row.source])).toEqual([
      ['claim:prior', 'All regions', 'February 2026', '$120,000', 'Row 1, Row 2'],
      ['claim:current', 'All regions', 'March 2026', '$105,000', 'Row 3, Row 4'],
      ['control:2026-03', 'Control total', 'March 2026', '$110,000', 'Declared by the host'],
    ]);
  });

  it('says "groups" when the result does not name the partition', () => {
    expect(render(controlMismatch).headline).toBe(
      'March: the supplied groups add up to $105,000 but the control total is $110,000. $5,000 is unaccounted for, so the breakdown is not shown.',
    );
  });

  it('describes supplied groups that exceed the control total', () => {
    const over: OperationResult = {
      ...controlMismatch,
      control: [{ period: '2026-03', declared: '100000', computed: '105000', residual: '-5000', matches: false }],
    };
    const answer = render(over);
    expect(answer.sentences[1]?.text).toBe('That is $5,000 more than the control total, so the breakdown is not shown.');
    expect(answer.work[0]?.result).toBe('$5,000 over the control total');
  });

  it('falls back to the message and hint for a code with no template', () => {
    const answer = render(unknownKey);
    expect(answer.sentences).toEqual([
      { text: '"2026-05" is not a Month value in this view.', claims: [] },
      { text: 'Use one of the Month keys in this view, written like 2026-02.', claims: [] },
    ]);
    expect(answer.headline).toBe(
      '"2026-05" is not a Month value in this view. Use one of the Month keys in this view, written like 2026-02.',
    );
  });
});

describe('locale', () => {
  it('changes number grouping and date names, not the copy', () => {
    const answer = render(acceptance, { locale: 'de-DE', origin: 'rows' });
    expect(answer.headline).toBe(
      'Revenue across the supplied regions fell 15.000 $ (12,5%) from Februar to März. West fell 20.000 $ and East grew 5.000 $. Together those two changes account for the 15.000 $ net decline.',
    );
    expect(step(answer, 'Relative change')).toEqual({
      label: 'Relative change',
      expression: '−15.000 / 120.000 = −0,125',
      result: '−12,5%',
    });
    expect(answer.scope.map((line) => line.label)).toEqual(['Metric', 'Operation', 'Compared', 'Slice', 'Population', 'Source values']);
  });

  it('keeps English month names and regroups digits in another English locale', () => {
    const answer = render(acceptance, { locale: 'en-IN', origin: 'rows' });
    expect(answer.sentences[0]?.text).toBe('Revenue across the supplied regions fell $15,000 (12.5%) from February to March.');
    expect(step(answer, 'February total')?.result).toBe('$1,20,000');
  });

  it('renders as en-US when the locale is rejected', () => {
    expect(render(acceptance, { locale: 'auto', origin: 'rows' })).toEqual(render(acceptance));
  });
});

describe('chart origin', () => {
  it('locates operands by series and category', () => {
    const answer = render(acceptanceFromChart, chart);
    expect(answer.headline).toBe(ACCEPTANCE_HEADLINE);
    expect(answer.operands.rows.map((row) => row.source)).toEqual(['West · Feb', 'East · Feb', 'West · Mar', 'East · Mar']);
    expect(answer.operands.rows[2]?.ref).toEqual({
      kind: 'point',
      revision: 4,
      row: 2,
      seriesIndex: 0,
      categoryIndex: 1,
      series: 'West',
      category: 'Mar',
    });
    expect(scopeOf(answer, 'Slice')).toBe('All plotted values');
    expect(scopeOf(answer, 'Source values')).toBe('4 values from the chart, revision 4');
  });

  it('locates a single-series point by its category', () => {
    const answer = render(conversionCompare, chart);
    expect(answer.operands.rows.map((row) => row.source)).toEqual(['Jan', 'Feb']);
  });
});

describe('every fixture', () => {
  for (const { name, result, origin } of ALL) {
    const context: RenderContext = { locale: 'en-US', origin };

    it(`${name}: is deterministic and plain JSON`, () => {
      const first = renderAnswer(result, context);
      const second = renderAnswer(result, context);
      expect(second).toEqual(first);
      expect(JSON.parse(JSON.stringify(first))).toEqual(first);
      // A structurally equal copy of the input renders the same way.
      expect(renderAnswer(JSON.parse(JSON.stringify(result)) as OperationResult, context)).toEqual(first);
    });

    it(`${name}: cites only claims that exist, and cites one wherever it states a figure`, () => {
      const answer = renderAnswer(result, context);
      const ids = new Set(result.claims.map((claim) => claim.id));
      for (const sentence of answer.sentences) {
        for (const id of sentence.claims) expect(ids.has(id), `${id} in "${sentence.text}"`).toBe(true);
        expect(new Set(sentence.claims).size).toBe(sentence.claims.length);
        if (result.status === 'ok' && /\d/.test(sentence.text)) {
          expect(sentence.claims.length, sentence.text).toBeGreaterThan(0);
        }
      }
    });

    it(`${name}: joins the sentences into the headline and opens the brief with it`, () => {
      const answer = renderAnswer(result, context);
      expect(answer.headline).toBe(answer.sentences.map((sentence) => sentence.text).join(' '));
      expect(answer.brief.split('\n')[0]).toBe(answer.headline);
      expect(answer.headline.length).toBeGreaterThan(0);
    });

    it(`${name}: gives evidence rows unique ids and a cell for every column`, () => {
      const { operands } = renderAnswer(result, context);
      const rowIds = operands.rows.map((row) => row.id);
      expect(new Set(rowIds).size).toBe(rowIds.length);
      for (const row of operands.rows) {
        for (const column of operands.columns) expect(typeof row.cells[column.key], `${row.id}.${column.key}`).toBe('string');
        expect(row.source.length).toBeGreaterThan(0);
      }
    });

    it(`${name}: never shows a hyphen as a minus sign or a raw period key`, () => {
      // The fallback issue repeats the result's own message, which is not the renderer's copy.
      if (result.status !== 'ok' && result.code === 'unknown-key') return;
      const answer = renderAnswer(result, context);
      const shown = allText(answer).filter((text) => !result.notes.includes(text));
      for (const text of shown) {
        expect(text, text).not.toMatch(/-\d/);
        expect(text, text).not.toMatch(/\b\d{4}-\d{2}\b/);
      }
    });
  }
});

describe('notes', () => {
  it('shows a period the answer is about as a date in result notes, and nothing that only looks like one', () => {
    const noted: OperationResult = {
      ...acceptance,
      notes: [
        'The two periods were put in chronological order: 2026-02 to 2026-03.',
        '2026-02 and 2026-03 are not consecutive months.',
        'Release 2024-06 shipped during 2026-03.',
        '"2026-03" equals the sum of the other Region groups in both periods.',
        'Ranges such as 2020-21 and codes such as A-2026-03 or 2026-03-x are not dates.',
      ],
    };
    const answer = render(noted);
    expect(answer.notes).toEqual([
      'The two periods were put in chronological order: February 2026 to March 2026.',
      'February 2026 and March 2026 are not consecutive months.',
      // 2024-06 is not a period of this answer, so it stays as written.
      'Release 2024-06 shipped during March 2026.',
      '"2026-03" equals the sum of the other Region groups in both periods.',
      'Ranges such as 2020-21 and codes such as A-2026-03 or 2026-03-x are not dates.',
    ]);
  });

  it('does not repeat a note', () => {
    const repeated: OperationResult = {
      ...fromZero,
      notes: ['No percentage change is given because the February value is zero.', '  ', 'One more caveat.'],
    };
    expect(render(repeated).notes).toEqual([
      'No percentage change is given because the February value is zero.',
      'One more caveat.',
    ]);
  });
});

describe('claims', () => {
  it('does not state figures a result has no claim for', () => {
    const withoutGroupClaim: OperationResult = {
      ...acceptance,
      claims: acceptance.claims.filter((claim) => claim.id !== 'group:East'),
    };
    const answer = render(withoutGroupClaim);
    expect(answer.headline).toBe('This answer could not be checked against its source values, so it is not shown.');
    expect(answer.sentences).toEqual([{ text: answer.headline, claims: [] }]);
    expect(answer.work).toEqual([]);
    expect(answer.operands.rows).toEqual([]);
    expect(answer.notes).toContain('The result has no claim for: group:East.');
  });

  it('leaves out the missing count when a summary has no claim for it', () => {
    const withoutMissing: OperationResult = {
      ...revenueSummary,
      claims: revenueSummary.claims.filter((claim) => claim.id !== 'missing'),
    };
    const answer = render(withoutMissing);
    expect(answer.sentences[0]).toEqual({ text: 'There are 4 values for revenue.', claims: ['count'] });
  });

  it('does not throw on a result with the wrong shape', () => {
    const broken = { ...acceptance, groups: undefined } as unknown as OperationResult;
    const answer = render(broken);
    expect(answer.headline).toBe('This answer could not be checked against its source values, so it is not shown.');
    expect(answer.notes).toContain('The result does not have the expected shape.');
  });
});
