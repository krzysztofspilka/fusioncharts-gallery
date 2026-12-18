/**
 * One block per item of the independent review: dates only where the result says so,
 * prototype-named fields, addends, caveats in the brief, one format per figure,
 * incomplete periods, verb agreement and the time zone of a comparison.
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
  ResultField,
  SourceRef,
  SummaryResult,
  WorkStep,
} from '../types';
import { createFormatter, renderAnswer } from './index';
import {
  acceptance,
  compare,
  contribution,
  controlMismatchWithPartition,
  dateField,
  fromZero,
  monthField,
  operand,
  queueRank,
  queueRankAscending,
  regionField,
  revenue,
  revenueAcrossYears,
  revenueMonths,
  revenueSummary,
  row,
  unknownKey,
} from './__fixtures__/results';

const rows: RenderContext = { locale: 'en-US', origin: 'rows' };
const render = (result: OperationResult): RenderedAnswer => renderAnswer(result, rows);
const step = (answer: RenderedAnswer, label: string): WorkStep | undefined => answer.work.find((entry) => entry.label === label);
const scopeOf = (answer: RenderedAnswer, label: string): string | undefined =>
  answer.scope.find((line) => line.label === label)?.value;
const everything = (answer: RenderedAnswer): string => JSON.stringify(answer);

const monthAxis: CompareResult['axis'] = { field: 'month', label: 'Month', kind: 'time', grain: 'month' };
const minutes: MetricRef = {
  field: 'first_response',
  label: 'First response time',
  unit: 'minutes',
  currency: null,
  isRate: false,
  aggregation: 'none',
};
const winRate: MetricRef = { field: 'win_rate', label: 'Win rate', unit: '%', currency: null, isRate: true, aggregation: 'none' };
const hours: MetricRef = {
  field: 'overtime',
  label: 'Overtime hours',
  unit: 'hours',
  currency: null,
  isRate: false,
  aggregation: 'sum',
};

describe('1. a value is a date only when the result says its field holds dates', () => {
  const release = { label: 'Release', kind: 'category' } as const;

  it('shows a category value that looks like a month as written, with its field', () => {
    const answer = render({ ...revenueMonths, filters: { release: '2024-06' }, fields: { release } });
    expect(answer.headline).toBe(
      'Revenue where Release is 2024-06 fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
    expect(scopeOf(answer, 'Slice')).toBe('Release: 2024-06');
    expect(everything(answer)).not.toContain('June 2024');
  });

  it('does the same in a ranking and in a summary', () => {
    const ranked = render({ ...queueRankAscending, filters: { release: '2024-06' }, fields: { release } });
    expect(ranked.sentences[0]?.text).toBe('Where Release is 2024-06, Other ranks lowest on open tickets, at 5.');
    expect(scopeOf(ranked, 'Slice')).toBe('Release: 2024-06');

    const summarized = render({
      ...revenueSummary,
      fields: { release },
      min: { ...revenueSummary.min, key: '2024-05', identity: [{ field: 'release', value: '2024-05' }] },
      max: { ...revenueSummary.max, key: '2024-06', identity: [{ field: 'release', value: '2024-06' }] },
    });
    expect(summarized.sentences[1]?.text).toBe('The lowest is $105,000 (2024-05) and the highest is $130,000 (2024-06).');
    expect(step(summarized, 'Lowest')?.expression).toBe('2024-05');
    expect(everything(summarized)).not.toMatch(/May 2024|June 2024/);
  });

  it('formats a filter of a time field with that field\'s grain and label', () => {
    const answer = render({
      ...queueRankAscending,
      filters: { category: '2026-03' },
      fields: { category: { label: 'Reporting month', kind: 'time', grain: 'month' } },
    });
    expect(answer.sentences[0]?.text).toBe('In March 2026, Other ranks lowest on open tickets, at 5.');
    expect(scopeOf(answer, 'Slice')).toBe('Reporting month: March 2026');
  });

  it('reads the grain of a time field from its keys when the field does not state one', () => {
    const answer = render({
      ...queueRankAscending,
      filters: { as_of: '2026-03-09' },
      fields: { as_of: { label: 'As of', kind: 'time' } },
    });
    expect(answer.sentences[0]?.text).toBe('On March 9, 2026, Other ranks lowest on open tickets, at 5.');
  });

  it('shows filter and identity values as written when the result does not describe its fields', () => {
    const ranked = render({ ...queueRankAscending, filters: { month: '2026-03' } });
    expect(ranked.sentences[0]?.text).toBe('Where Month is 2026-03, Other ranks lowest on open tickets, at 5.');
    expect(scopeOf(ranked, 'Slice')).toBe('Month: 2026-03');

    const { fields: _fields, ...bare } = revenueSummary;
    const summarized = render({
      ...bare,
      min: { ...revenueSummary.min, identity: undefined },
      max: { ...revenueSummary.max, identity: undefined },
    } as SummaryResult);
    expect(summarized.sentences[1]?.text).toBe('The lowest is $105,000 (2026-03) and the highest is $130,000 (2026-04).');
  });

  it('still shows the result\'s own axis and period as dates without any field descriptions', () => {
    const { fields: _fields, ...bare } = revenueMonths;
    expect(render(bare as CompareResult).headline).toBe(
      'Revenue for West fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
    expect(render(acceptance).sentences[0]?.text).toContain('from February to March');
  });

  it('does not turn the keys of a category axis into dates', () => {
    const answer = render(
      compare({
        metric: revenue,
        axis: { field: 'release', label: 'Release', kind: 'category' },
        prior: operand('2024-05', '50000', [row(0)]),
        current: operand('2024-06', '70000', [row(1)]),
        absolute: '20000',
        relative: { numerator: '20000', denominator: '50000', fraction: '0.4', percent: '40', exact: true },
      }),
    );
    expect(answer.headline).toBe('Revenue: 2024-06 is $20,000 (40%) higher than 2024-05 ($70,000 against $50,000).');
    expect(scopeOf(answer, 'Compared')).toBe('2024-05 (prior) and 2024-06 (current), two observations of release');
  });

  it('shows the keys of a compare issue as written until the result says its axis is a time field', () => {
    expect(scopeOf(render(unknownKey), 'Compared')).toBe('2026-02 to 2026-05');
    expect(scopeOf(render({ ...unknownKey, fields: { month: monthField } }), 'Compared')).toBe('February 2026 to May 2026');
  });
});

describe('2. a field may be called anything', () => {
  it('labels fields named like object members by their own name', () => {
    const filters = { constructor: 'West', toString: 'Enterprise', hasOwnProperty: 'Gold', ['__proto__']: 'North' };
    const answer = render({ ...revenueMonths, filters, fields: undefined });
    expect(scopeOf(answer, 'Slice')).toBe('Constructor: West; To string: Enterprise; Has own property: Gold; Proto: North');
    expect(answer.sentences[0]?.text).toBe(
      'Revenue where Constructor is West, To string is Enterprise, Has own property is Gold and Proto is North fell $20,000 (28.6%), from $70,000 in February to $50,000 in March.',
    );
    expect(everything(answer)).not.toMatch(/native code|function /);
  });

  it('uses the label and kind the result gives such a field', () => {
    const builder: ResultField = { label: 'Builder', kind: 'category' };
    const closeMonth: ResultField = { label: 'Close month', kind: 'time', grain: 'month' };
    const fields: Record<string, ResultField> = { constructor: builder, valueOf: closeMonth };
    const answer = render({ ...revenueMonths, filters: { constructor: 'West', valueOf: '2026-03' }, fields });
    expect(scopeOf(answer, 'Slice')).toBe('Builder: West; Close month: March 2026');
    expect(answer.sentences[0]?.text).toContain('Revenue for West in March 2026 fell $20,000');
  });

  it('does not look a tool name up on an object either', () => {
    const odd = { ...unknownKey, tool: 'constructor', code: 'missing-value', missing: [{ group: 'East', period: '' }] };
    const answer = render(odd as unknown as IssueResult);
    expect(answer.headline).toBe('East has no value, so the answer cannot be completed. Supply it, or an explicit zero.');
    expect(everything(answer)).not.toMatch(/native code|function /);
  });
});

describe('3. each value that was added is shown', () => {
  const summed: CompareResult = {
    ...revenueAcrossYears,
    prior: {
      ...revenueAcrossYears.prior,
      addends: [
        { value: '70000', source: row(0) },
        { value: '50000', source: row(1) },
      ],
    },
    current: {
      ...revenueAcrossYears.current,
      addends: [
        { value: '50000', source: row(2) },
        { value: '55000', source: row(3) },
      ],
    },
  };

  it('writes a compared total as its addends and gives each addend its own evidence row', () => {
    const answer = render(summed);
    expect(answer.work.slice(0, 2)).toEqual([
      { label: 'December 2025', expression: '$70,000 + $50,000', result: '$120,000' },
      { label: 'January 2026', expression: '$50,000 + $55,000', result: '$105,000' },
    ]);
    expect(answer.operands.rows).toEqual([
      { id: 'prior:1', cells: { observation: 'December 2025', value: '$70,000' }, source: 'Row 1', ref: row(0) },
      { id: 'prior:2', cells: { observation: 'December 2025', value: '$50,000' }, source: 'Row 2', ref: row(1) },
      { id: 'current:1', cells: { observation: 'January 2026', value: '$50,000' }, source: 'Row 3', ref: row(2) },
      { id: 'current:2', cells: { observation: 'January 2026', value: '$55,000' }, source: 'Row 4', ref: row(3) },
    ]);
    // The answer itself does not change.
    expect(answer.headline).toBe(render(revenueAcrossYears).headline);
  });

  it('says how many values are not listed when the addends were cut short', () => {
    const capped: CompareResult = {
      ...summed,
      prior: { ...summed.prior, sources: [row(0), row(1), row(4)] },
    };
    const answer = render(capped);
    expect(answer.work[0]).toEqual({
      label: 'December 2025',
      expression: 'Sum of 3 values (Row 1, Row 2, Row 5)',
      result: '$120,000',
    });
    expect(answer.operands.rows.slice(0, 3)).toEqual([
      { id: 'prior:1', cells: { observation: 'December 2025', value: '$70,000' }, source: 'Row 1', ref: row(0) },
      { id: 'prior:2', cells: { observation: 'December 2025', value: '$50,000' }, source: 'Row 2', ref: row(1) },
      { id: 'prior:more', cells: { observation: 'December 2025', value: '—' }, source: '1 more value not listed', ref: null },
    ]);
  });

  it('keeps one combined row when the result does not list the addends', () => {
    const answer = render(revenueAcrossYears);
    expect(answer.work[0]?.expression).toBe('Sum of 2 values (Row 1, Row 2)');
    expect(answer.operands.rows.map((entry) => [entry.id, entry.source, entry.ref])).toEqual([
      ['prior', 'Row 1, Row 2', null],
      ['current', 'Row 3, Row 4', null],
    ]);
  });

  it('shows a group value made of several rows as a sum before the group\'s difference', () => {
    const [west, east] = acceptance.groups;
    if (!west || !east) throw new Error('fixture has no groups');
    const split: ContributionResult = {
      ...acceptance,
      groups: [
        {
          ...west,
          prior: {
            ...west.prior,
            sources: [row(0), row(4)],
            aggregated: true,
            addends: [
              { value: '40000', source: row(0) },
              { value: '30000', source: row(4) },
            ],
          },
        },
        east,
      ],
    };
    const answer = render(split);
    expect(answer.headline).toBe(render(acceptance).headline);
    expect(answer.work.map((entry) => entry.label)).toEqual([
      'February total',
      'March total',
      'Change',
      'Relative change',
      'West, February',
      'West',
      'East',
      'Reconciliation',
    ]);
    expect(step(answer, 'West, February')).toEqual({ label: 'West, February', expression: '$40,000 + $30,000', result: '$70,000' });
    expect(answer.operands.rows.map((entry) => [entry.id, entry.cells.value, entry.source])).toEqual([
      ['prior:West:1', '$40,000', 'Row 1'],
      ['prior:West:2', '$30,000', 'Row 5'],
      ['prior:East', '$50,000', 'Row 2'],
      ['current:West', '$50,000', 'Row 3'],
      ['current:East', '$55,000', 'Row 4'],
    ]);
    expect(scopeOf(answer, 'Source values')).toBe('5 values from the supplied rows, revision 1');
  });

  it('shows a ranked value made of several rows as a sum', () => {
    const [billing, ...others] = queueRank.entries;
    if (!billing) throw new Error('fixture has no entries');
    const added: RankResult = {
      ...queueRank,
      entries: [
        {
          ...billing,
          operand: {
            ...billing.operand,
            sources: [row(0, 2), row(5, 2)],
            aggregated: true,
            addends: [
              { value: '20', source: row(0, 2) },
              { value: '22', source: row(5, 2) },
            ],
          },
        },
        ...others,
      ],
    };
    const answer = render(added);
    expect(step(answer, 'Rank 1')).toEqual({ label: 'Rank 1', expression: 'Billing: 20 + 22', result: '42 tickets' });
    expect(answer.operands.rows.map((entry) => [entry.id, entry.cells.rank, entry.cells.value, entry.source])).toEqual([
      ['value:Billing:1', '1', '20', 'Row 1'],
      ['value:Billing:2', '1', '22', 'Row 6'],
      ['value:Sales', '2', '35', 'Row 4'],
      ['value:Support', '2', '35', 'Row 2'],
    ]);
  });

  it('writes a summary total as its addends', () => {
    if (!revenueSummary.total) throw new Error('fixture has no total');
    const listed: SummaryResult = {
      ...revenueSummary,
      total: {
        ...revenueSummary.total,
        addends: ['110000', '120000', '105000', '130000'].map((value, index) => ({ value, source: row(index) })),
      },
    };
    const answer = render(listed);
    expect(step(answer, 'Total')).toEqual({
      label: 'Total',
      expression: '$110,000 + $120,000 + $105,000 + $130,000',
      result: '$465,000',
    });
    expect(answer.operands.rows.map((entry) => [entry.id, entry.cells.role, entry.cells.value, entry.source, entry.ref])).toEqual([
      ['min', 'Lowest', '$105,000', 'Row 3', row(2)],
      ['max', 'Highest', '$130,000', 'Row 4', row(3)],
      ['total:1', 'Added to the total', '$110,000', 'Row 1', row(0)],
      ['total:2', 'Added to the total', '$120,000', 'Row 2', row(1)],
      ['total:3', 'Added to the total', '$105,000', 'Row 3', row(2)],
      ['total:4', 'Added to the total', '$130,000', 'Row 4', row(3)],
    ]);
  });

  it('counts the addends on one line when there are too many to read', () => {
    if (!revenueSummary.total) throw new Error('fixture has no total');
    const sources = Array.from({ length: 13 }, (_, index) => row(index));
    const many: SummaryResult = {
      ...revenueSummary,
      total: { ...revenueSummary.total, sources, addends: sources.map((source) => ({ value: '35769.23', source })) },
    };
    const answer = render(many);
    expect(step(answer, 'Total')?.expression).toBe('Sum of 13 values (Row 1 and 12 more)');
    expect(answer.operands.rows.filter((entry) => entry.id.startsWith('total:'))).toHaveLength(13);
    // An addend with cents is a value of this answer, so every amount shows cents.
    expect(answer.sentences[2]?.text).toBe('The total is $465,000.00.');
  });
});

describe('4. the brief carries the caveats', () => {
  it('appends every note, the renderer\'s own and the result\'s', () => {
    const answer = render({ ...fromZero, notes: ['Each side adds the supplied rows in this slice.'] });
    expect(answer.brief.split('\n')).toEqual([
      'Revenue grew $500, from $0 in February to $500 in March.',
      'Metric: Revenue (USD)',
      'Compared: February 2026 to March 2026 (two observations)',
      'Slice: All supplied rows',
      'Population: One supplied value on each side',
      'Note: Each side adds the supplied rows in this slice.',
      'Note: No percentage change is given because the February value is zero.',
    ]);
  });

  it('shows a period named in a caveat the way the answer shows it', () => {
    const answer = render(
      compare({
        metric: revenue,
        axis: monthAxis,
        prior: operand('2026-10', '612500', [row(0)]),
        current: operand('2026-11', '671300', [row(1)]),
        absolute: '58800',
        relative: { numerator: '58800', denominator: '612500', fraction: '0.096', percent: '9.6', exact: true },
        notes: ['2026-11 is not declared complete, so this compares two observations, not complete months.'],
      }),
    );
    expect(answer.brief.split('\n').slice(-1)).toEqual([
      'Note: November 2026 is not declared complete, so this compares two observations, not complete months.',
    ]);
    expect(answer.notes).toEqual([
      'November 2026 is not declared complete, so this compares two observations, not complete months.',
    ]);
  });

  it('adds nothing when there are no notes', () => {
    expect(render(revenueMonths).brief.split('\n')).toHaveLength(5);
  });
});

describe('5. one figure, one format', () => {
  const formatter = createFormatter('en-US');

  it('does not let zeros written in the source ask for digits', () => {
    const answer = render(
      compare({
        metric: revenue,
        axis: monthAxis,
        prior: operand('2026-10', '612500.00', [row(0)]),
        current: operand('2026-11', '671300.00', [row(1)]),
        absolute: '58800.00',
        relative: { numerator: '58800.00', denominator: '612500.00', fraction: '0.096', percent: '9.6', exact: true },
      }),
    );
    expect(answer.headline).toBe('Revenue grew $58,800 (9.6%), from $612,500 in October to $671,300 in November.');
    expect(step(answer, 'Relative change')?.expression).toBe('58,800 / 612,500 = 0.096');
    expect(everything(answer)).not.toContain('.00');
  });

  it('applies the same rule to a quantity and to a rate', () => {
    const quantity = render(
      compare({
        metric: minutes,
        axis: { field: 'channel', label: 'Channel', kind: 'category' },
        prior: operand('Branch callback', '264.0', [row(0)]),
        current: operand('Email', '396.0', [row(1)]),
        absolute: '132.0',
        relative: { numerator: '132.0', denominator: '264.0', fraction: '0.5', percent: '50', exact: true },
      }),
    );
    expect(quantity.headline).toBe(
      'First response time: Email is 132 minutes (50%) higher than Branch callback (396 minutes against 264 minutes).',
    );
    const rate = render(
      compare({
        metric: winRate,
        axis: monthAxis,
        prior: operand('2026-09', '35.0', [row(0)]),
        current: operand('2026-10', '25.0', [row(1)]),
        absolute: '-10.0',
        relative: null,
        relativeWithheld: 'rate',
      }),
    );
    expect(rate.headline).toBe('Win rate fell by 10 percentage points, from 35% in September to 25% in October.');
    expect(step(rate, 'Change')).toEqual({ label: 'Change', expression: '25% − 35%', result: '−10 percentage points' });
  });

  it('gives every value of an answer the digits its most precise value needs', () => {
    const rate = render(
      compare({
        metric: winRate,
        axis: monthAxis,
        prior: operand('2026-10', '0.85', [row(0)]),
        current: operand('2026-11', '2.35', [row(1)]),
        absolute: '1.50',
        relative: null,
        relativeWithheld: 'rate',
      }),
    );
    expect(rate.headline).toBe('Win rate grew by 1.50 percentage points, from 0.85% in October to 2.35% in November.');
    const quantity = render(
      compare({
        metric: minutes,
        axis: { field: 'channel', label: 'Channel', kind: 'category' },
        prior: operand('Live chat', '1.6', [row(0)]),
        current: operand('Email', '396', [row(1)]),
        absolute: '394.4',
        relative: { numerator: '394.4', denominator: '1.6', fraction: '246.5', percent: '24650', exact: true },
      }),
    );
    expect(quantity.headline).toBe(
      'First response time: Email is 394.4 minutes (24,650%) higher than Live chat (396.0 minutes against 1.6 minutes).',
    );
  });

  it('shows cents in a breakdown only when one of its values has cents', () => {
    const whole = render(
      contribution({
        priorKey: '2026-02',
        currentKey: '2026-03',
        priorTotal: '120000.00',
        currentTotal: '105000.00',
        net: '-15000.00',
        relative: { numerator: '-15000.00', denominator: '120000.00', fraction: '-0.125', percent: '-12.5', exact: true },
        groups: [
          { label: 'West', prior: '70000.00', current: '50000.00', change: '-20000.00', priorSource: row(0), currentSource: row(2) },
          { label: 'East', prior: '50000.0', current: '55000', change: '5000.0', priorSource: row(1), currentSource: row(3) },
        ],
      }),
    );
    expect(whole.headline).toBe(render(acceptance).headline);
    expect(whole.work).toEqual(render(acceptance).work);

    const withCents = render(
      contribution({
        priorKey: '2026-02',
        currentKey: '2026-03',
        priorTotal: '120000.00',
        currentTotal: '105000.50',
        net: '-14999.50',
        relative: { numerator: '-14999.50', denominator: '120000.00', fraction: '-0.124996', percent: '-12.4996', exact: false },
        groups: [
          { label: 'West', prior: '70000', current: '50000', change: '-20000', priorSource: row(0), currentSource: row(2) },
          { label: 'East', prior: '50000', current: '55000.5', change: '5000.5', priorSource: row(1), currentSource: row(3) },
        ],
      }),
    );
    expect(withCents.sentences[1]?.text).toBe('West fell $20,000.00 and East grew $5,000.50.');
  });

  it('formats a single value by what it needs, not by how it was written', () => {
    expect(formatter.measure('2.0', winRate)).toBe('2%');
    expect(formatter.measure('2.50', winRate)).toBe('2.5%');
    expect(formatter.measure('396.0', minutes)).toBe('396 minutes');
    expect(formatter.change('1.50', winRate)).toBe('1.5 percentage points');
    expect(formatter.measure('612500.00', revenue)).toBe('$612,500');
    expect(formatter.measure('612500.50', revenue)).toBe('$612,500.50');
    expect(formatter.number('612500.00')).toBe('612,500.00'); // a bare number is printed as given
  });
});

describe('6. a period that is not marked complete', () => {
  const incomplete: IssueResult = {
    version: 1,
    revision: 1,
    tool: 'contribution',
    status: 'needs-input',
    code: 'period-incomplete',
    request: { tool: 'contribution', prior: '2026-10', current: '2026-11' },
    metric: revenue,
    filters: {},
    claims: [],
    notes: [],
    message: '2026-11 is not declared complete, so a breakdown of the change could be misleading.',
    hint: 'Choose periods the host has declared complete.',
    period: { field: 'month', label: 'Month', grain: 'month' },
    incomplete: ['2026-11'],
  };

  it('names the period and what to do instead, with no figures', () => {
    const answer = render(incomplete);
    expect(answer.sentences).toEqual([
      { text: 'November 2026 is not marked complete, so it is not compared as a full month.', claims: [] },
      { text: 'Compare two complete months, or choose observed dates.', claims: [] },
    ]);
    expect(answer.work).toEqual([]);
    expect(scopeOf(answer, 'Compared')).toBe('October 2026 to November 2026');
  });

  it('agrees with two periods', () => {
    expect(render({ ...incomplete, incomplete: ['2026-10', '2026-11', '2026-11'] }).headline).toBe(
      'October 2026 and November 2026 are not marked complete, so they are not compared as full months. Compare two complete months, or choose observed dates.',
    );
  });

  it('takes the grain from the axis of a comparison, or from the period key itself', () => {
    const compared: IssueResult = {
      ...incomplete,
      tool: 'compare',
      request: { tool: 'compare', measure: 'revenue', axis: 'day', prior: '2026-11-13', current: '2026-11-14' },
      period: undefined,
      incomplete: ['2026-11-14'],
    };
    const expected =
      'November 14, 2026 is not marked complete, so it is not compared as a full day. Compare two complete days, or choose observed dates.';
    expect(render({ ...compared, fields: { day: dateField } }).headline).toBe(expected);
    // A period key is a month or a day by definition, so its own shape says which.
    expect(render(compared).headline).toBe(expected);
  });

  it('falls back to the message when the result does not list the periods', () => {
    expect(render({ ...incomplete, incomplete: undefined }).headline).toBe(
      '2026-11 is not declared complete, so a breakdown of the change could be misleading. Choose periods the host has declared complete.',
    );
  });
});

describe('7. verbs agree with what is counted', () => {
  const mismatch = (residual: string, declared: string): IssueResult => ({
    ...controlMismatchWithPartition,
    metric: hours,
    partition: { field: 'plant', label: 'Plant' },
    claims: [],
    control: [{ period: '2026-03', declared, computed: '5711', residual, matches: false }],
  });

  it('says a count of things "are" unaccounted for, and one of them "is"', () => {
    expect(render(mismatch('312', '6023')).headline).toBe(
      'March: the supplied plants add up to 5,711 hours but the control total is 6,023 hours. 312 hours are unaccounted for, so the breakdown is not shown.',
    );
    expect(render(mismatch('1', '5712')).sentences[1]?.text).toBe('1 hours is unaccounted for, so the breakdown is not shown.');
  });

  it('keeps "is" for a sum of money', () => {
    expect(render(controlMismatchWithPartition).sentences[1]?.text).toBe(
      '$5,000 is unaccounted for, so the breakdown is not shown.',
    );
  });

  it('agrees in the notes of a ranking', () => {
    const [first, second] = queueRank.entries;
    if (!first || !second) throw new Error('fixture has no entries');
    const top: RankResult = {
      ...queueRank,
      request: { tool: 'rank', measure: 'open_tickets', by: 'queue', order: 'desc', limit: 1 },
      entries: [first],
      claims: queueRank.claims.filter((claim) => claim.subject === first.operand.key),
      tiesAtCutoff: false,
      missing: [],
    };
    expect(render(top).notes).toEqual(['1 of 5 queues is shown.']);

    const tiedTop: RankResult = {
      ...queueRank,
      request: { tool: 'rank', measure: 'open_tickets', by: 'queue', order: 'desc', limit: 1 },
      entries: [
        { ...second, rank: 1 },
        { ...first, rank: 1, tied: true, operand: { ...first.operand, value: second.operand.value } },
      ],
      claims: queueRank.claims.filter(
        (claim) => claim.subject === first.operand.key || claim.subject === second.operand.key,
      ),
      tiesAtCutoff: true,
      missing: ['Escalations', 'Returns'],
    };
    expect(render(tiedTop).notes).toEqual([
      'The top 1 was requested; 2 of 5 queues are shown because of a tie at the cutoff.',
      'Escalations and Returns have no value and are not ranked.',
    ]);
  });

  it('agrees when one or two periods were checked against a control total', () => {
    const control = { declared: '120000', computed: '120000', residual: '0', matches: true };
    const one: ContributionResult = { ...acceptance, control: [{ period: '2026-02', ...control }] };
    expect(scopeOf(render(one), 'Population')).toBe(
      'The supplied regions only (2 regions); only February 2026 was checked against a control total',
    );
    const two: ContributionResult = {
      ...acceptance,
      control: [
        { period: '2026-02', ...control },
        { period: '2026-03', ...control, declared: '105000', computed: '105000' },
      ],
    };
    expect(scopeOf(render(two), 'Population')).toBe(
      'The supplied regions only (2 regions); only February 2026 and March 2026 were checked against a control total',
    );
  });
});

describe('8. the time zone of a comparison', () => {
  // The contract does not carry the zone yet. These results put it where the renderer
  // looks for it: on the period of a breakdown and on the axis of a comparison.
  const zoned = <T extends object>(field: T, timeZone: string): T => ({ ...field, timeZone });

  it('says so when complete periods were resolved in a zone other than UTC', () => {
    const breakdown: ContributionResult = { ...acceptance, period: zoned(acceptance.period, 'America/New_York') };
    expect(scopeOf(render(breakdown), 'Compared')).toBe(
      'February 2026 to March 2026 (complete months, America/New_York time)',
    );
    expect(render(breakdown).brief).toContain('Compared: February 2026 to March 2026 (complete months, America/New_York time)');

    const compared: CompareResult = { ...revenueMonths, axis: zoned(revenueMonths.axis, 'Asia/Tokyo') };
    expect(scopeOf(render(compared), 'Compared')).toBe('February 2026 to March 2026 (complete months, Asia/Tokyo time)');
  });

  it('says nothing for UTC, for a result without a zone, and for two observations', () => {
    const plain = 'February 2026 to March 2026 (complete months)';
    expect(scopeOf(render({ ...acceptance, period: zoned(acceptance.period, 'UTC') }), 'Compared')).toBe(plain);
    expect(scopeOf(render({ ...acceptance, period: zoned(acceptance.period, 'Etc/UTC') }), 'Compared')).toBe(plain);
    expect(scopeOf(render(acceptance), 'Compared')).toBe(plain);
    const observed: CompareResult = { ...revenueMonths, mode: 'observations', axis: zoned(revenueMonths.axis, 'Asia/Tokyo') };
    expect(scopeOf(render(observed), 'Compared')).toBe('February 2026 to March 2026 (two observations)');
  });

  it('does not change the answer itself', () => {
    const breakdown: ContributionResult = { ...acceptance, period: zoned(acceptance.period, 'America/New_York') };
    expect(render(breakdown).headline).toBe(render(acceptance).headline);
  });
});

describe('row locators follow the table the viewer sees', () => {
  // Rows 2, 4, 5 and 9 of a table were selected: the snapshot numbers them 0 to 3.
  const seen = (index: number, position: number): SourceRef => ({ kind: 'row', revision: 1, row: index, position });
  const [r2, r4, r5, r9] = [seen(0, 2), seen(1, 4), seen(2, 5), seen(3, 9)];
  const selected: CompareResult = {
    ...revenueAcrossYears,
    prior: { ...revenueAcrossYears.prior, sources: [r2, r4] },
    current: { ...revenueAcrossYears.current, sources: [r5, r9] },
  };

  it('uses the positions in a combined locator', () => {
    const answer = render(selected);
    expect(answer.work[0]).toEqual({
      label: 'December 2025',
      expression: 'Sum of 2 values (Row 2, Row 4)',
      result: '$120,000',
    });
    expect(answer.operands.rows.map((entry) => [entry.id, entry.source, entry.ref])).toEqual([
      ['prior', 'Row 2, Row 4', null],
      ['current', 'Row 5, Row 9', null],
    ]);
  });

  it('uses the positions in the addend rows of an aggregated operand, and keeps them on the ref', () => {
    const listed: CompareResult = {
      ...selected,
      prior: {
        ...selected.prior,
        addends: [
          { value: '70000', source: r2 },
          { value: '50000', source: r4 },
        ],
      },
      current: {
        ...selected.current,
        addends: [
          { value: '50000', source: r5 },
          { value: '55000', source: r9 },
        ],
      },
    };
    const answer = render(listed);
    expect(answer.operands.rows).toEqual([
      { id: 'prior:1', cells: { observation: 'December 2025', value: '$70,000' }, source: 'Row 2', ref: r2 },
      { id: 'prior:2', cells: { observation: 'December 2025', value: '$50,000' }, source: 'Row 4', ref: r4 },
      { id: 'current:1', cells: { observation: 'January 2026', value: '$50,000' }, source: 'Row 5', ref: r5 },
      { id: 'current:2', cells: { observation: 'January 2026', value: '$55,000' }, source: 'Row 9', ref: r9 },
    ]);
    expect(answer.operands.rows[1]?.ref).toEqual({ kind: 'row', revision: 1, row: 1, position: 4 });
    expect(scopeOf(answer, 'Source values')).toBe('4 values from the supplied rows, revision 1');
  });

  it('uses the position for a single source value, in the work and in its evidence row', () => {
    const single: CompareResult = {
      ...revenueMonths,
      prior: { ...revenueMonths.prior, sources: [r4] },
      current: { ...revenueMonths.current, sources: [r9] },
    };
    const answer = render(single);
    expect(answer.work.slice(0, 2).map((entry) => entry.expression)).toEqual(['Row 4', 'Row 9']);
    expect(answer.operands.rows.map((entry) => [entry.source, entry.ref])).toEqual([
      ['Row 4', r4],
      ['Row 9', r9],
    ]);
  });

  it('counts a long list from its first position', () => {
    if (!revenueSummary.total) throw new Error('fixture has no total');
    const sources = [seen(0, 3), seen(1, 7), seen(2, 8), seen(3, 12)];
    const answer = render({ ...revenueSummary, total: { ...revenueSummary.total, sources } });
    expect(step(answer, 'Total')?.expression).toBe('Sum of 4 values (Row 3 and 3 more)');
  });

  it('numbers rows from the snapshot when no position is given', () => {
    expect(render(revenueAcrossYears).operands.rows.map((entry) => entry.source)).toEqual(['Row 1, Row 2', 'Row 3, Row 4']);
  });
});

describe('the acceptance headline', () => {
  it('is still byte-identical', () => {
    expect(render(acceptance).headline).toBe(
      'Revenue across the supplied regions fell $15,000 (12.5%) from February to March. West fell $20,000 and East grew $5,000. Together those two changes account for the $15,000 net decline.',
    );
  });

  it('does not depend on which field descriptions the result carries', () => {
    const described: ContributionResult = { ...acceptance, fields: { month: monthField, region: regionField } };
    expect(render(described)).toEqual(render(acceptance));
  });
});
