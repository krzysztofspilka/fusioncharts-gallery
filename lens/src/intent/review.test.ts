/**
 * A typed question must not be answered as a different or narrower question with no sign
 * that part of it was ignored. These tests pin what the parser reports instead of dropping:
 * qualifiers that matched nothing (`unbound`), names that fit more than one thing
 * (`ambiguous`), and operators Lens does not have (`unsupported`). They also pin what it
 * must not report: filler.
 */
import { describe, expect, it } from 'vitest';
import type { Intent, Lexicon } from '../types';
import { buildLexicon, parseQuestion, suggestQuestions } from './index';
import { dailyOrders, makeEligibility, makeModel, revenueByRegion } from './__fixtures__/models';

type OperationIntent = Extract<Intent, { kind: 'operation' }>;

/** month × region × revenue, February and March 2026. */
const revenue = buildLexicon(revenueByRegion);
/** January 2025 to March 2026 with gaps: two Januaries, two Februaries, two Marches, one December. */
const years = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2025-01', '2025-02', '2025-03', '2025-12', '2026-01', '2026-02', '2026-03'] },
  { name: 'region', role: 'dimension', values: ['West', 'East', 'West', 'East', 'West', 'East', 'North America'] },
  { name: 'revenue', role: 'measure', values: [1, 2, 3, 4, 5, 6, 7] },
]));
/** "Other" is both a region and a segment. */
const shared = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-02', '2026-03', '2026-02', '2026-03'] },
  { name: 'region', role: 'dimension', values: ['West', 'Other', 'East', 'Other'] },
  { name: 'segment', role: 'dimension', values: ['Enterprise', 'SMB', 'Other', 'Other'] },
  { name: 'revenue', role: 'measure', values: [1, 2, 3, 4] },
  { name: 'margin', role: 'measure', values: [1, 2, 3, 4] },
]));
const dayKeys: string[] = [];
for (let day = 1; day <= 31; day += 1) dayKeys.push(`2026-01-${String(day).padStart(2, '0')}`);
for (let day = 1; day <= 28; day += 1) dayKeys.push(`2026-02-${String(day).padStart(2, '0')}`);
for (let day = 1; day <= 9; day += 1) dayKeys.push(`2026-03-${String(day).padStart(2, '0')}`);
/** Daily rows with periods declared by month. */
const dailyModel = makeModel(
  [
    { name: 'date', role: 'time', format: 'YYYY-MM-DD', values: dayKeys },
    { name: 'region', role: 'dimension', values: dayKeys.map((_, index) => (index % 2 === 0 ? 'East' : 'West')) },
    { name: 'revenue', role: 'measure', values: dayKeys.map((_, index) => index) },
  ],
  { periods: { field: 'date', grain: 'month', complete: ['2026-01', '2026-02'] } },
);
const daily = buildLexicon(dailyModel);
/** Daily rows, no declared periods. */
const days = buildLexicon(dailyOrders);
/** A chart: one bar per rep. */
const quota = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Rep', values: ['Okafor', 'Lindqvist', 'Novak', 'Haddad'] },
  { name: 'value', role: 'measure', label: 'Quota attainment', values: [1, 2, 3, 4] },
]));
const requisitions = buildLexicon(makeModel([
  { name: 'team', role: 'dimension', values: ['Field operations', 'Grid engineering'] },
  { name: 'open_requisitions', role: 'measure', values: [1, 2] },
  { name: 'median_days_open', role: 'measure', values: [1, 2] },
]));
const channels = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Channel', values: ['Phone', 'Live chat', 'Email'] },
  { name: 'value', role: 'measure', label: 'First response time', values: [1, 2, 3] },
]));
const trials = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-09', '2026-10', '2026-09', '2026-10'] },
  { name: 'plan', role: 'dimension', values: ['Starter', 'Team', 'Team', 'Starter'] },
  { name: 'trials_started', role: 'measure', values: [1, 2, 3, 4] },
  { name: 'upgrades', role: 'measure', values: [1, 2, 3, 4] },
  { name: 'conversion_rate', role: 'measure', unit: '%', values: [1, 2, 3, 4] },
]));
const pipeline = buildLexicon(makeModel([
  { name: 'stage', role: 'dimension', values: ['Proposal', 'Negotiation', 'Verbal commit'] },
  { name: 'open_pipeline', role: 'measure', values: [1, 2, 3] },
]));
const signUps = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-02', '2026-03', '2026-02', '2026-03'] },
  { name: 'channel', role: 'dimension', values: ['Paid', 'Paid', 'Organic', 'Organic'] },
  { name: 'sign_ups', role: 'measure', values: [1, 2, 3, 4] },
]));
/** A chart whose series are dates written as labels. */
const snapshots = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Storage class', values: ['Ambient', 'Cold chain', 'Ambient', 'Cold chain', 'Ambient', 'Cold chain'] },
  { name: 'series', role: 'dimension', values: ['Nov 2', 'Nov 2', 'Nov 16', 'Nov 16', 'Nov 30', 'Nov 30'] },
  { name: 'value', role: 'measure', label: 'Cases on hand', values: [1, 2, 3, 4, 5, 6] },
]));

function operation(text: string, lexicon: Lexicon): OperationIntent {
  const intent = parseQuestion(text, lexicon);
  expect(intent.kind, `${text} → ${JSON.stringify(intent)}`).toBe('operation');
  return intent as OperationIntent;
}

function refusal(text: string, lexicon: Lexicon): string {
  const intent = parseQuestion(text, lexicon);
  expect(intent, text).toMatchObject({ kind: 'unsupported', category: 'other' });
  return intent.kind === 'unsupported' ? intent.message : '';
}

describe('1. unbound: a qualifier that matched nothing is reported', () => {
  it.each([
    ['How much did revenue change for South?', revenue, ['South'], { tool: 'compare', measure: 'revenue' }],
    ['How much did revenue change in Germany from February to March?', revenue, ['Germany'], { prior: '2026-02', current: '2026-03' }],
    ['How much did profit change?', revenue, ['profit'], { tool: 'compare' }],
    ['Which region has the highest profit?', revenue, ['profit'], { tool: 'rank', groupBy: 'region' }],
    ['Summarize costs', revenue, ['costs'], { tool: 'summary' }],
    ['Which region contributed most to profit?', revenue, ['profit'], { tool: 'contribution' }],
    ['Which rep booked the most revenue?', quota, ['revenue'], { tool: 'rank', groupBy: 'category' }],
    ['What is the time to hire for Grid engineering?', requisitions, ['time to hire'], { slice: { team: 'Grid engineering' } }],
    ['Which channel has the most contacts?', channels, ['contacts'], { tool: 'rank' }],
    ['Which plan converts best?', trials, ['converts'], { tool: 'rank', groupBy: 'plan' }],
    ['What is the total revenue in 2025?', revenue, ['2025'], { tool: 'summary', measure: 'revenue' }],
    ['What is the total revenue for Q1?', revenue, ['Q1'], { tool: 'summary' }],
    ['Which region has the highest revenue in April?', revenue, ['April'], { tool: 'rank', measure: 'revenue' }],
    ['How much did revenue change from April to May?', revenue, ['April', 'May'], { tool: 'compare' }],
    ['How much did orders change since June?', days, ['June'], { tool: 'compare', measure: 'orders' }],
    ['How much did revenue change from September to March?', revenue, ['September'], { tool: 'compare', current: '2026-03' }],
    ['Did Germany improve?', revenue, ['Germany'], { tool: 'compare' }],
    ['West vs South', revenue, ['South'], { tool: 'compare' }],
    ['revenue compared to Germany', revenue, ['Germany'], { measure: 'revenue' }],
    ['revenue since launch', revenue, ['launch'], { measure: 'revenue' }],
    ['net revenue in March', revenue, ['net'], { measure: 'revenue', slice: { month: '2026-03' } }],
    ['Enterprise revenue', revenue, ['Enterprise'], { measure: 'revenue' }],
    ['What is the weather in West?', revenue, ['weather'], { slice: { region: 'West' } }],
    ['top 5 regions by sales', revenue, ['sales'], { tool: 'rank', groupBy: 'region', limit: 5 }],
    ['revenue on the 15th', revenue, ['15th'], { measure: 'revenue' }],
    ['How much did revenue change from 100 to 120?', revenue, ['100', '120'], { tool: 'compare' }],
  ] as const)('%s', (text, lexicon, unbound, bound) => {
    const intent = operation(text, lexicon);
    expect(intent.unbound).toEqual(unbound);
    expect(intent).toMatchObject(bound);
    // Reported as typed.
    for (const span of unbound) expect(text).toContain(span);
  });

  it('does not bind the default when the named period is absent', () => {
    const intent = operation('How much did revenue change from September to March?', revenue);
    expect(intent).not.toHaveProperty('prior');
    const absent = operation('Which region has the highest revenue in April?', revenue);
    expect(absent).not.toHaveProperty('slice');
  });

  it.each([
    'Can you tell me how much revenue changed from February to March, please?',
    'Hey Lens, which region contributed most to the decline?',
    'So, overall, how much did revenue change?',
    'What exactly is the total revenue so far?',
    'Could you quickly summarize revenue for me?',
    "I'd like to know which regions have the highest revenue in March",
    'Show me the top 5 regions by revenue right now',
    'How are we doing on revenue in West?',
    'Give me a quick overview of revenue',
    'Which region did best in March?',
    "What's driving the decline in revenue?",
    'Is revenue up or down compared to the previous month?',
    'How did revenue do in West, roughly?',
    'revenue numbers for East in February',
    'What were the revenue figures in March?',
    'How big was the change in revenue?',
    'Tell me about revenue in the East region.',
    'Do we know why revenue fell?',
    'How much revenue did we make in March?',
    'What was our revenue in March?',
    'Which region performed best?',
    'How much did revenue change, in dollars?',
    'How much did revenue change in percentage terms?',
    'What is the current revenue for West?',
    'revenue for the whole company',
    'Summarize this chart',
    'revenue in total',
    'Which agent contributed most to the backlog?',
    'Did a promotion cause the decline?',
    'Which product contributed most to the decline?',
    'Which one fell?',
    'Compare the 2 regions',
    'Summarize revenue for the 2 regions',
  ])('reports no filler: %s', (text) => {
    const intent = parseQuestion(text, revenue);
    expect(intent.kind, text).not.toBe('unrecognized');
    if (intent.kind !== 'operation') return;
    expect(intent, JSON.stringify(intent)).not.toHaveProperty('unbound');
    expect(intent).not.toHaveProperty('ambiguous');
  });

  it('never reports the causal factor or the requested breakdown as unbound', () => {
    expect(operation('Did the Spring Campaign cause the drop in revenue for West?', revenue)).toEqual({
      kind: 'operation', tool: 'compare', measure: 'revenue', slice: { region: 'West' }, causal: { factor: 'Spring Campaign' },
      matched: ['Spring Campaign', 'revenue', 'West'],
    });
    expect(operation('Which Carrier contributed most to the decline?', revenue)).toEqual({
      kind: 'operation', tool: 'contribution', requestedBreakdown: 'Carrier', matched: ['Carrier'],
    });
  });

  it('accepts any word for the metric when the only measure has no name of its own', () => {
    const unnamed = buildLexicon(makeModel([
      { name: 'category', role: 'dimension', values: ['A', 'B'] },
      { name: 'value', role: 'measure', values: [1, 2] },
    ]));
    expect(operation('Summarize revenue', unnamed)).toEqual({ kind: 'operation', tool: 'summary', matched: [] });
    expect(operation('Which category has the highest revenue?', unnamed)).not.toHaveProperty('unbound');
    // A filter that matches nothing is still reported.
    expect(operation('Summarize revenue for South', unnamed).unbound).toEqual(['South']);
  });
});

describe('2. ambiguous: a value that exists in more than one field', () => {
  it('attributes it to the field named beside it', () => {
    expect(operation('What is the total revenue for Other segment in March?', shared)).toEqual({
      kind: 'operation', tool: 'summary', measure: 'revenue', slice: { segment: 'Other', month: '2026-03' }, wantsTotal: true,
      matched: ['revenue', 'Other', 'March'],
    });
    expect(operation('revenue for segment Other', shared).slice).toEqual({ segment: 'Other' });
    expect(operation('revenue in the Other region', shared).slice).toEqual({ region: 'Other' });
  });

  it('attributes it to the field of the value it is compared with', () => {
    expect(operation('Other vs Enterprise', shared)).toMatchObject({ tool: 'compare', axis: 'segment', prior: 'Other', current: 'Enterprise' });
    expect(operation('difference in revenue between West and Other', shared)).toMatchObject({ axis: 'region', prior: 'West', current: 'Other' });
  });

  it('attributes it to the one field that is not already filtered', () => {
    expect(operation('revenue for Other in West', shared).slice).toEqual({ segment: 'Other', region: 'West' });
  });

  it('reports it, and leaves it out of the slice, when nothing settles it', () => {
    const intent = operation('What is the total revenue for Other in March?', shared);
    expect(intent.ambiguous).toEqual([{ text: 'Other', fields: ['region', 'segment'] }]);
    expect(intent.slice).toEqual({ month: '2026-03' });
    expect(operation('How much did revenue change for Other?', shared)).toEqual({
      kind: 'operation', tool: 'compare', measure: 'revenue', matched: ['revenue'], ambiguous: [{ text: 'Other', fields: ['region', 'segment'] }],
    });
  });

  it('reports a word that names several measures', () => {
    const two = buildLexicon(makeModel([
      { name: 'net_revenue', role: 'measure', values: [1] },
      { name: 'gross_revenue', role: 'measure', values: [1] },
    ]));
    expect(operation('Summarize revenue', two)).toEqual({
      kind: 'operation', tool: 'summary', matched: [], ambiguous: [{ text: 'revenue', fields: ['net_revenue', 'gross_revenue'] }],
    });
    expect(operation('Summarize net revenue', two)).toEqual({ kind: 'operation', tool: 'summary', measure: 'net_revenue', matched: ['net revenue'] });
  });
});

describe('3. wantsTotal: a total asked for by name', () => {
  it.each([
    'What is the total revenue in March?', 'total revenue', 'sum of revenue', 'combined revenue for West', 'revenue altogether',
    'How much revenue in all?', 'revenue in total', 'overall revenue', 'What is the overall revenue for West?', 'total revenue by region',
  ])('%s', (text) => {
    const intent = operation(text, revenue);
    expect(intent.wantsTotal).toBe(true);
    expect(intent).not.toHaveProperty('unbound');
  });

  it.each(['Summarize revenue', 'How much revenue did we make in March?', 'So, overall, how much did revenue change?', 'Which regions have the highest revenue?'])(
    'not set for: %s',
    (text) => {
      expect(operation(text, revenue)).not.toHaveProperty('wantsTotal');
    },
  );
});

describe('4. month names over daily rows with declared monthly periods', () => {
  it('lists the declared periods as a second axis entry for the same field', () => {
    expect(daily.axes.filter((axis) => axis.field === 'date').map((axis) => [axis.grain, axis.keys.length])).toEqual([['day', 68], ['month', 3]]);
    expect(daily.axes[1]?.keys).toEqual([
      { key: '2026-01', aliases: ['jan', 'january', 'jan 2026', 'january 2026', '2026-01'] },
      { key: '2026-02', aliases: ['feb', 'february', 'feb 2026', 'february 2026', '2026-02'] },
      { key: '2026-03', aliases: ['mar', 'march', 'mar 2026', 'march 2026', '2026-03'] },
    ]);
    // Without a declaration, or when the rows are already at the declared grain, there is one entry.
    expect(days.axes.map((axis) => axis.grain)).toEqual(['day']);
    expect(revenue.axes.filter((axis) => axis.kind === 'time').map((axis) => axis.grain)).toEqual(['month']);
  });

  it('places instants in the periods of the declared time zone', () => {
    const lexicon = buildLexicon(makeModel(
      [
        { name: 'at', role: 'time', format: 'iso-instant', values: ['2026-03-01T03:00:00Z', '2026-03-01T15:00:00Z', '2026-03-02T15:00:00Z'] },
        { name: 'load', role: 'measure', values: [1, 2, 3] },
      ],
      { periods: { field: 'at', grain: 'day', timeZone: 'America/New_York', complete: ['2026-03-01'] } },
    ));
    // 03:00 UTC on March 1 is still February 28 in New York.
    expect(lexicon.axes[1]?.keys.map((item) => item.key)).toEqual(['2026-02-28', '2026-03-01', '2026-03-02']);
  });

  it.each([
    ['How much did revenue change from January to February?', { tool: 'compare', axis: 'date', prior: '2026-01', current: '2026-02' }],
    ['revenue between 2026-01 and 2026-02', { tool: 'compare', axis: 'date', prior: '2026-01', current: '2026-02' }],
    ['How much did revenue change since January?', { tool: 'compare', axis: 'date', prior: '2026-01', current: '2026-03' }],
    ['Which region contributed most to the change from January to February?', { tool: 'contribution', axis: 'date', prior: '2026-01', current: '2026-02' }],
    ['Summarize revenue in February', { tool: 'summary', slice: { date: '2026-02' } }],
    ['Which regions have the highest revenue in March?', { tool: 'rank', groupBy: 'region', slice: { date: '2026-03' } }],
    ['How much did revenue change from March 2 to March 9?', { tool: 'compare', axis: 'date', prior: '2026-03-02', current: '2026-03-09' }],
    ['Which regions have the highest revenue on March 9?', { tool: 'rank', slice: { date: '2026-03-09' } }],
  ] as const)('%s', (text, expected) => {
    const intent = operation(text, daily);
    expect(intent).toMatchObject(expected);
    expect(intent).not.toHaveProperty('unbound');
  });

  it('accepts "month over month" when the declared periods are months', () => {
    for (const text of ['revenue month over month', 'How much did revenue change versus the previous month?']) {
      expect(operation(text, daily), text).toMatchObject({ tool: 'compare', measure: 'revenue', relative: 'previous-period' });
    }
    expect(operation('How did revenue change in February versus the previous month?', daily)).toMatchObject({
      axis: 'date', current: '2026-02', relative: 'previous-period',
    });
    // Daily rows with no declared periods have no months to compare.
    expect(refusal('orders month over month', days)).toMatch(/by month .* by day/);
    expect(operation('orders from January to February', days).unbound).toEqual(['January', 'February']);
  });
});

describe('5. causal questions', () => {
  it.each([
    ['Did the redesign improve conversion?', trials, 'redesign', { measure: 'conversion_rate' }],
    ['Did the redesign increase conversion rate for Team?', trials, 'redesign', { measure: 'conversion_rate', slice: { plan: 'Team' } }],
    ['Did the new onboarding raise upgrades?', trials, 'new onboarding', { measure: 'upgrades' }],
    ['Did the price change reduce revenue in West?', revenue, 'price change', { measure: 'revenue', slice: { region: 'West' } }],
    ['Has the campaign lifted revenue?', revenue, 'campaign', { measure: 'revenue' }],
    ['How much did the redesign lower revenue?', revenue, 'redesign', { measure: 'revenue' }],
    ['Did the outage hurt revenue?', revenue, 'outage', { measure: 'revenue' }],
    ['Did the promotion boost revenue?', revenue, 'promotion', { measure: 'revenue' }],
    ['Did the reorganization drive revenue?', revenue, 'reorganization', { measure: 'revenue' }],
    ['Did the rebrand affect revenue?', revenue, 'rebrand', { measure: 'revenue' }],
  ] as const)('%s', (text, lexicon, factor, bound) => {
    const intent = operation(text, lexicon);
    expect(intent).toMatchObject({ tool: 'compare', causal: { factor }, ...bound });
    expect(intent).not.toHaveProperty('unbound');
  });

  it('keeps a value of the view named as a cause causal', () => {
    expect(operation('Did Paid cause the drop in Organic sign-ups?', signUps)).toEqual({
      kind: 'operation', tool: 'compare', measure: 'sign_ups', slice: { channel: 'Organic' }, causal: { factor: 'Paid' },
      matched: ['Paid', 'Organic', 'sign-ups'],
    });
    expect(operation('Did West cause the decline?', revenue)).toEqual({
      kind: 'operation', tool: 'compare', causal: { factor: 'West' }, matched: ['West'],
    });
  });

  it('leaves plain questions about the measure alone', () => {
    for (const [text, lexicon] of [
      ['Did conversion improve?', trials], ['Did conversion rate improve from September to October?', trials],
      ['Did conversion improve for Team?', trials], ['Did revenue increase in March?', revenue], ['Did West increase revenue?', revenue],
      ['Did we improve revenue?', revenue], ['Has revenue grown?', revenue],
    ] as const) {
      const intent = operation(text, lexicon);
      expect(intent.tool, text).toBe('compare');
      expect(intent, text).not.toHaveProperty('causal');
      expect(intent, text).not.toHaveProperty('unbound');
    }
  });
});

describe('6. operators Lens does not have are refused, each in its own words', () => {
  it.each([
    ['What share of revenue comes from West?', /Shares of a total are not available/],
    ['What percentage of revenue is West?', /Shares of a total/],
    ['What proportion of the increase came from East?', /Shares of a total/],
    ['Which regions are above 60000?', /threshold or a target/],
    ['Which regions are over 60 minutes?', /threshold or a target/],
    ['Is revenue below 100%?', /threshold or a target/],
    ['Is revenue within the 3% tolerance?', /threshold or a target/],
    ['Which regions are over budget?', /threshold or a target/],
    ['Did West hit quota?', /threshold or a target/],
    ['Is the change statistically significant?', /Statistical significance is not available/],
    ['revenue per shipment', /Ratios and blended rates are not available/],
    ['What is the overall rate?', /Ratios and blended rates/],
    ['What is the blended revenue?', /Ratios and blended rates/],
    ['weighted revenue by region', /Ratios and blended rates/],
    ['revenue in the last 3 months', /range of dates/],
    ['revenue for the past two months', /range of dates/],
    ['revenue before and after March', /range of dates/],
    ['revenue year to date', /range of dates/],
    ['How did revenue change after February?', /range of dates/],
    ['Summarize revenue from February to March', /range of dates/],
    ['Which regions have the highest revenue from February to March?', /range of dates/],
    ['What is the total revenue between February and March?', /range of dates/],
    ['total revenue since February', /range of dates/],
    ['Which region has the lowest revenue excluding West?', /leave groups out/],
    ['How much did revenue change for all regions except West?', /leave groups out/],
    ['revenue without East', /leave groups out/],
    ['Which regions did not grow?', /leave groups out/],
    ['total revenue for West and East', /one region at a time.*compare West with East/],
    ['How much revenue did West and East have in March?', /one region at a time/],
    ['Which month had the biggest drop?', /rank groups by how much each one changed, but not periods/],
    ['When did revenue drop the most?', /but not periods/],
    ['What was the worst month for growth?', /but not periods/],
    ['revenue yesterday', /does not read the clock.*"yesterday"/],
    ['revenue on Tuesday', /does not read the clock.*"Tuesday"/],
    ['revenue last week', /does not read the clock.*"last week"/],
    ['revenue this month', /does not read the clock.*"this month"/],
    ['revenue a month ago', /does not read the clock.*"a month ago"/],
    ['How many regions are there?', /does not count how many regions/],
    ['How many months of data do we have?', /does not count how many months/],
    ['Which region is ahead of West?', /cannot rank regions against one of them/],
    ['revenue and margin for West', /one measure at a time/],
  ] as const)('%s', (text, message) => {
    expect(refusal(text, text.includes('margin') ? shared : revenue)).toMatch(message);
  });

  it('says what Lens can do instead', () => {
    for (const text of ['What share of revenue comes from West?', 'revenue above 60000', 'revenue per shipment', 'revenue in the last 3 months', 'revenue excluding West', 'revenue yesterday', 'Which month had the biggest drop?']) {
      expect(refusal(text, revenue), text).toMatch(/can |You can|Name the|ask /);
    }
  });

  it('keeps the earlier refusals first', () => {
    // A projection asked against a line that is not in the data: the projection, and no verdict.
    expect(parseQuestion('Will revenue be over budget next month?', revenue)).toMatchObject({ kind: 'estimate', method: 'forecast', line: 'over budget' });
    expect(refusal('What is the average revenue excluding West?', revenue)).toMatch(/cannot leave groups out/);
    expect(refusal('Is the drop in West unusual for a Wednesday?', revenue)).toMatch(/does not read the clock/);
  });

  it('does not mistake a field or a value for an operator', () => {
    const named = buildLexicon(makeModel([
      { name: 'status', role: 'dimension', values: ['Not started', 'Over budget', 'On target'] },
      { name: 'market_share', role: 'measure', values: [1, 2, 3] },
      { name: 'quota', role: 'measure', values: [1, 2, 3] },
    ]));
    expect(operation('Summarize market share for Not started', named)).toMatchObject({ measure: 'market_share', slice: { status: 'Not started' } });
    expect(operation('Summarize share for Over budget', named)).toMatchObject({ measure: 'market_share', slice: { status: 'Over budget' } });
    expect(operation('Which status has the highest quota?', named)).toMatchObject({ tool: 'rank', measure: 'quota', groupBy: 'status' });
    // The causal factor is free text and is never read for operators.
    expect(operation('Did the 3% price increase cause the decline?', revenue)).toMatchObject({ causal: { factor: '3% price increase' } });
    // "from A through B" names two periods; it is not a window.
    expect(operation('How much did revenue change from February through March?', revenue)).toMatchObject({ prior: '2026-02', current: '2026-03' });
  });
});

describe('7. time-axis nouns', () => {
  it('answers at the grain of the rows as a summary', () => {
    for (const text of ['Which month had the highest revenue?', 'What was the best month?', 'What was the worst month for West?', 'Which period was lowest?']) {
      expect(operation(text, revenue).tool, text).toBe('summary');
    }
    expect(operation('Which day had the most orders?', days)).toEqual({ kind: 'operation', tool: 'summary', measure: 'orders', matched: ['orders'] });
    expect(operation('Which date had the most orders?', days).tool).toBe('summary');
  });

  it('refuses a grain the rows are not kept in, with the grain in the message', () => {
    expect(refusal('Which quarter had the highest revenue?', revenue)).toMatch(/one value per month.*by quarter.*which month was highest or lowest/);
    expect(refusal('Which week had the highest revenue?', revenue)).toMatch(/one value per month.*by week/);
    expect(refusal('Which year was best?', revenue)).toMatch(/by year/);
    expect(refusal('What was the best quarter?', revenue)).toMatch(/by quarter/);
    expect(refusal('revenue by week', revenue)).toMatch(/by week/);
    expect(refusal('Which week had the most orders?', days)).toMatch(/one value per day.*by week/);
    // Daily rows with monthly periods: a summary would name a day, not a month.
    expect(refusal('Which month had the highest revenue?', daily)).toMatch(/one value per day.*which month.*compare two months/);
  });

  it('treats the same noun as a missing field when the view has no time axis at all', () => {
    expect(operation('Which month had the most tickets?', channels)).toMatchObject({ tool: 'rank', requestedBreakdown: 'month' });
  });

  it('answers to the axis by its own name', () => {
    const weekly = buildLexicon(makeModel([
      { name: 'week', role: 'time', format: 'YYYY-MM-DD', values: ['2026-09-20', '2026-09-27'] },
      { name: 'users', role: 'measure', values: [1, 2] },
    ]));
    expect(operation('Which week had the most users?', weekly)).toMatchObject({ tool: 'summary', measure: 'users' });
  });
});

describe('8. comparatives between two categories', () => {
  it.each([
    ['How much longer does Email take than Phone?', channels, { axis: 'category', prior: 'Phone', current: 'Email' }],
    ['How much more open pipeline is in Negotiation than in Verbal commit?', pipeline, { measure: 'open_pipeline', axis: 'stage', prior: 'Verbal commit', current: 'Negotiation' }],
    ['How far is Haddad behind Novak?', quota, { axis: 'category', prior: 'Novak', current: 'Haddad' }],
    ['How far is Lindqvist ahead of Okafor?', quota, { axis: 'category', prior: 'Okafor', current: 'Lindqvist' }],
    ['Is West bigger than East?', revenue, { axis: 'region', prior: 'East', current: 'West' }],
    ['Does Phone take less time than Email?', channels, { axis: 'category', prior: 'Email', current: 'Phone' }],
  ] as const)('%s', (text, lexicon, expected) => {
    const intent = operation(text, lexicon);
    expect(intent).toMatchObject({ tool: 'compare', ...expected });
    expect(intent).not.toHaveProperty('unbound');
    expect(intent).not.toHaveProperty('slice');
  });

  it('keeps the typed order where no baseline is named', () => {
    expect(operation('West vs East', revenue)).toMatchObject({ prior: 'West', current: 'East' });
    expect(operation('difference between East and West', revenue)).toMatchObject({ prior: 'East', current: 'West' });
  });

  it('still reads "behind" as a contribution question when no two values are named', () => {
    expect(operation('What is behind the drop in revenue?', revenue)).toMatchObject({ tool: 'contribution', measure: 'revenue' });
  });
});

describe('9. direction words', () => {
  it.each([
    ['shortest', 'asc'], ['cheapest', 'asc'], ['fewest', 'asc'], ['least', 'asc'], ['longest', 'desc'], ['most expensive', 'desc'], ['least expensive', 'asc'],
  ] as const)('%s → %s', (word, order) => {
    const intent = operation(`Which channel has the ${word} first response time?`, channels);
    expect(intent).toMatchObject({ tool: 'rank', measure: 'value', groupBy: 'category', order });
    expect(intent).not.toHaveProperty('unbound');
  });

  it.each([
    ['Which channel is fastest?', 'fastest'], ['Which channel is the slowest?', 'slowest'], ['Which channel is most efficient?', 'most efficient'],
    ['Which region is the least productive?', 'least productive'],
  ] as const)('%s has no direction of its own', (text, word) => {
    const intent = operation(text, text.includes('region') ? revenue : channels);
    expect(intent.tool).toBe('rank');
    expect(intent.unbound).toEqual([word]);
    expect(intent).not.toHaveProperty('order');
  });
});

describe('10. key matching', () => {
  it('reads "from A to B" as the pair in which A comes before B', () => {
    expect(operation('How much did revenue change from January to December?', years)).toMatchObject({ axis: 'month', prior: '2025-01', current: '2025-12' });
    expect(operation('How much did revenue change from December to January?', years)).toMatchObject({ prior: '2025-12', current: '2026-01' });
    expect(operation('revenue from March 2025 to March', years)).toMatchObject({ prior: '2025-03', current: '2026-03' });
  });

  it('reports the names when more than one such pair exists', () => {
    const intent = operation('How much did revenue change from January to March?', years);
    expect(intent.ambiguous).toEqual([{ text: 'January', fields: ['month'] }, { text: 'March', fields: ['month'] }]);
    for (const key of ['axis', 'prior', 'current']) expect(intent).not.toHaveProperty(key);
    expect(operation('February vs March', years).ambiguous).toEqual([{ text: 'February', fields: ['month'] }, { text: 'March', fields: ['month'] }]);
    // Only the name with more than one reading is reported.
    expect(operation('revenue between December and January', years).ambiguous).toEqual([{ text: 'January', fields: ['month'] }]);
    // A year settles it.
    expect(operation('How much did revenue change from January 2025 to March 2025?', years)).toMatchObject({ prior: '2025-01', current: '2025-03' });
    expect(operation('How much did revenue change from January 2026 to March 2026?', years)).not.toHaveProperty('ambiguous');
  });

  it('reads one name alone as the latest period it fits', () => {
    expect(operation('Which region has the highest revenue in January?', years)).toMatchObject({ slice: { month: '2026-01' } });
    expect(operation('How did revenue change in February year over year?', years)).toMatchObject({ prior: '2025-02', current: '2026-02' });
  });

  it('answers chart labels that are dates in either spelling and either word order', () => {
    const labels = Object.fromEntries((snapshots.axes.find((axis) => axis.field === 'series')?.keys ?? []).map((item) => [item.key, item.aliases]));
    expect(labels['Nov 2']).toEqual(['nov 2', '2 nov', 'november 2', '2 november']);
    expect(labels['Nov 30']).toEqual(['nov 30', '30 nov', 'november 30', '30 november']);
    expect(operation('How much did cases on hand change for Cold chain from November 2 to November 30?', snapshots)).toMatchObject({
      tool: 'compare', measure: 'value', axis: 'series', prior: 'Nov 2', current: 'Nov 30', slice: { category: 'Cold chain' },
    });
    expect(operation('cases on hand on 16 November', snapshots)).toMatchObject({ slice: { series: 'Nov 16' } });
    expect(operation('cases on hand on Nov 2', snapshots)).toMatchObject({ slice: { series: 'Nov 2' } });
  });

  it('names a missing field made of a generic word and a qualifier', () => {
    expect(operation('Which ad group has the highest revenue?', revenue)).toMatchObject({ tool: 'rank', requestedBreakdown: 'ad group' });
    expect(operation('Which age groups contributed most to the decline?', revenue)).toMatchObject({ tool: 'contribution', requestedBreakdown: 'age group' });
    expect(operation('Which group has the highest revenue?', revenue)).not.toHaveProperty('requestedBreakdown');
  });
});

describe('11. suggestion text for period keys', () => {
  const options = { measures: [], axes: [], groupBy: [], slices: [] };

  it('writes declared periods over daily rows as month names', () => {
    const suggestions = suggestQuestions(
      makeEligibility({
        compare: { defaults: { tool: 'compare', measure: 'revenue', axis: 'date', prior: '2026-01', current: '2026-02' }, options },
        rank: { defaults: { tool: 'rank', measure: 'revenue', by: 'region', slice: { date: '2026-02' } }, options },
        summary: { defaults: { tool: 'summary', measure: 'revenue', slice: { date: '2026-03-09' } }, options },
      }),
      daily,
    );
    expect(suggestions.map((item) => item.text)).toEqual([
      'How much did revenue change from January to February?',
      'Which regions have the highest revenue in February?',
      'Summarize revenue on March 9',
    ]);
    for (const { text, request } of suggestions) {
      const intent = operation(text, daily);
      expect(intent.tool).toBe(request.tool);
      expect(intent).not.toHaveProperty('unbound');
      if (request.tool === 'compare') expect(intent).toMatchObject({ axis: 'date', prior: request.prior, current: request.current });
      else if (request.tool !== 'contribution') expect(intent.slice).toEqual(request.slice);
    }
  });

  it('writes day periods over instants as days, not as midnight UTC', () => {
    const lexicon = buildLexicon(makeModel(
      [
        { name: 'at', role: 'time', format: 'iso-instant', values: ['2026-03-01T15:00:00Z', '2026-03-02T15:00:00Z'] },
        { name: 'load', role: 'measure', values: [1, 2] },
      ],
      { periods: { field: 'at', grain: 'day', timeZone: 'America/New_York', complete: ['2026-03-01', '2026-03-02'] } },
    ));
    const [suggestion] = suggestQuestions(
      makeEligibility({ compare: { defaults: { tool: 'compare', measure: 'load', axis: 'at', prior: '2026-03-01', current: '2026-03-02' }, options } }),
      lexicon,
    );
    expect(suggestion?.text).toBe('How much did load change from March 1 to March 2?');
    expect(operation(suggestion?.text ?? '', lexicon)).toMatchObject({ axis: 'at', prior: '2026-03-01', current: '2026-03-02' });
  });
});
