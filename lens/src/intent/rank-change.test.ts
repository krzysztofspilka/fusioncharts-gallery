/**
 * Ranking by change: "which customers rose the most", "which stage fell the most since
 * Nov 2". A rank whose `rankBy` is "change", with the two observations when they are named.
 */
import { describe, expect, it } from 'vitest';
import type { Eligibility, Intent, Lexicon, OperationRequest, SelectionOptions } from '../types';
import { buildLexicon, parseQuestion, suggestQuestions } from './index';
import { makeModel, revenueByRegion, revenueEligibility } from './__fixtures__/models';

type OperationIntent = Extract<Intent, { kind: 'operation' }>;

const revenue = buildLexicon(revenueByRegion);
const receivables = buildLexicon(makeModel([
  { name: 'as_of', role: 'time', format: 'YYYY-MM-DD', label: 'As of', values: ['2026-09-30', '2026-10-31', '2026-09-30', '2026-10-31'] },
  { name: 'customer', role: 'dimension', values: ['Acme', 'Acme', 'Globex', 'Globex'] },
  { name: 'ar_over60_usd', role: 'measure', label: 'Overdue receivables', aliases: ['receivables'], values: [1, 2, 3, 4] },
]));
const incidents = buildLexicon(makeModel([
  { name: 'queue', role: 'dimension', values: ['Network', 'Database'] },
  { name: 'incidents_near_sla', role: 'measure', label: 'Incidents nearing SLA', aliases: ['incidents'], values: [1, 2] },
]));
const staff = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-09', '2026-10', '2026-09', '2026-10'] },
  { name: 'department', role: 'dimension', values: ['Sales', 'Sales', 'Support', 'Support'] },
  { name: 'headcount', role: 'measure', aliases: ['people'], values: [1, 2, 3, 4] },
]));
const pipeline = buildLexicon(makeModel([
  { name: 'snapshot_date', role: 'time', format: 'YYYY-MM-DD', values: ['2026-11-02', '2026-11-16', '2026-11-30', '2026-11-02', '2026-11-16', '2026-11-30'] },
  { name: 'stage', role: 'dimension', values: ['Proposal', 'Proposal', 'Proposal', 'Negotiation', 'Negotiation', 'Negotiation'] },
  { name: 'open_pipeline', role: 'measure', values: [1, 2, 3, 4, 5, 6] },
]));
const plans = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-09', '2026-10', '2026-09', '2026-10'] },
  { name: 'plan', role: 'dimension', values: ['Basic', 'Basic', 'Pro', 'Pro'] },
  { name: 'revenue', role: 'measure', values: [1, 2, 3, 4] },
]));
/** A chart: expense lines by Budget and Actual. */
const budget = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Expense line', values: ['Utilities', 'Training', 'Utilities', 'Training'] },
  { name: 'series', role: 'dimension', values: ['Budget', 'Budget', 'Actual', 'Actual'] },
  { name: 'value', role: 'measure', label: 'Expenditure', values: [1, 2, 3, 4] },
]));

function rank(text: string, lexicon: Lexicon): OperationIntent {
  const intent = parseQuestion(text, lexicon);
  expect(intent, text).toMatchObject({ kind: 'operation', tool: 'rank', rankBy: 'change' });
  expect(intent, JSON.stringify(intent)).not.toHaveProperty('unbound');
  expect(intent).not.toHaveProperty('ambiguous');
  return intent as OperationIntent;
}

describe('rank by change: the phrasings', () => {
  it.each([
    ['Which customers rose the most?', receivables, { groupBy: 'customer', order: 'desc' }],
    ['Which customers grew the most?', receivables, { groupBy: 'customer', order: 'desc' }],
    ['Which customers increased the most?', receivables, { groupBy: 'customer', order: 'desc' }],
    ['Which queues have the largest rise in incidents nearing SLA?', incidents, { groupBy: 'queue', measure: 'incidents_near_sla', order: 'desc' }],
    ['Which queues have the biggest increase?', incidents, { groupBy: 'queue', order: 'desc' }],
    ['Which queues have the largest change?', incidents, { groupBy: 'queue', order: 'desc' }],
    ['Which department lost the most people?', staff, { groupBy: 'department', measure: 'headcount', order: 'asc' }],
    ['Which stage fell the most since Nov 2?', pipeline, { groupBy: 'stage', order: 'asc', axis: 'snapshot_date', prior: '2026-11-02', current: '2026-11-30' }],
    ['Which plans are losing revenue?', plans, { groupBy: 'plan', measure: 'revenue', order: 'asc' }],
    ['top 5 customers by increase in receivables', receivables, { groupBy: 'customer', measure: 'ar_over60_usd', order: 'desc', limit: 5 }],
  ] as const)('%s', (text, lexicon, expected) => {
    expect(rank(text, lexicon)).toMatchObject(expected);
  });

  it('reads the whole intent', () => {
    expect(parseQuestion('Which stage fell the most since Nov 2?', pipeline)).toEqual({
      kind: 'operation', tool: 'rank', rankBy: 'change', groupBy: 'stage', order: 'asc',
      axis: 'snapshot_date', prior: '2026-11-02', current: '2026-11-30', matched: ['stage', 'fell', 'most', 'Nov 2'],
    });
    expect(parseQuestion('top 5 customers by increase in receivables', receivables)).toEqual({
      kind: 'operation', tool: 'rank', rankBy: 'change', groupBy: 'customer', measure: 'ar_over60_usd', order: 'desc', limit: 5,
      matched: ['top 5', 'customers', 'increase', 'receivables'],
    });
  });
});

describe('rank by change: direction', () => {
  it.each([
    'rose', 'grew', 'increased', 'gained', 'improved', 'jumped',
  ])('"%s the most" puts the largest rise first', (verb) => {
    expect(rank(`Which regions ${verb} the most?`, revenue).order).toBe('desc');
  });

  it.each([
    'fell', 'lost', 'dropped', 'declined', 'decreased', 'shrank',
  ])('"%s the most" puts the largest fall first', (verb) => {
    expect(rank(`Which regions ${verb} the most?`, revenue).order).toBe('asc');
  });

  it.each([
    ['Which regions have the largest rise in revenue?', 'desc'], ['Which regions have the biggest increase?', 'desc'],
    ['Which regions have the largest decrease?', 'asc'], ['Which regions had the biggest drop in revenue?', 'asc'],
    ['Which regions are losing revenue?', 'asc'], ['Which region is losing?', 'asc'], ['Which regions are up?', 'desc'],
    ['Which regions are down the most?', 'asc'], ['Which regions have the largest change?', 'desc'], ['rank regions by change in revenue', 'desc'],
    ['top 5 regions by growth', 'desc'], ['top 5 regions by decline in revenue', 'asc'],
  ] as const)('%s → %s', (text, order) => {
    expect(rank(text, revenue)).toMatchObject({ groupBy: 'region', order });
  });

  it('turns the list over for "smallest" and "bottom"', () => {
    expect(rank('Which regions had the smallest rise?', revenue).order).toBe('asc');
    expect(rank('bottom 2 regions by growth', revenue)).toMatchObject({ order: 'asc', limit: 2 });
  });
});

describe('rank by change: the two observations', () => {
  it('binds named keys as a comparison does: the earlier is prior', () => {
    for (const text of ['Which regions grew the most from February to March?', 'Which regions grew the most from March to February?', 'Which regions grew the most, March vs February?']) {
      expect(rank(text, revenue), text).toMatchObject({ axis: 'month', prior: '2026-02', current: '2026-03' });
    }
    expect(rank('Which stages grew the most from Nov 2 to Nov 16?', pipeline)).toMatchObject({
      axis: 'snapshot_date', prior: '2026-11-02', current: '2026-11-16',
    });
  });

  it('reads "since X" as prior X', () => {
    expect(rank('Which regions fell the most since February?', revenue)).toMatchObject({ axis: 'month', prior: '2026-02', current: '2026-03' });
  });

  it('leaves the keys unset when none are named', () => {
    const intent = rank('Which regions grew the most?', revenue);
    for (const key of ['axis', 'prior', 'current', 'relative', 'slice']) expect(intent).not.toHaveProperty(key);
    expect(intent).toEqual({ kind: 'operation', tool: 'rank', rankBy: 'change', groupBy: 'region', order: 'desc', matched: ['regions', 'grew', 'most'] });
  });

  it('keeps one named key and "the previous month" as a comparison does', () => {
    expect(rank('Which region had the biggest drop in revenue in March?', revenue)).toMatchObject({ axis: 'month', current: '2026-03' });
    expect(rank('Which regions grew the most versus the previous month?', revenue)).toMatchObject({ relative: 'previous-period' });
  });

  it('binds a slice on another field, and two values of another field as the two sides', () => {
    expect(rank('Which expense lines rose the most for Actual?', budget)).toMatchObject({ groupBy: 'category', slice: { series: 'Actual' } });
    expect(rank('Which expense lines rose the most from Budget to Actual?', budget)).toMatchObject({
      groupBy: 'category', axis: 'series', prior: 'Budget', current: 'Actual', order: 'desc',
    });
  });

  it('names a group the view does not have', () => {
    expect(rank('Which products rose the most?', revenue)).toMatchObject({ requestedBreakdown: 'product' });
    expect(rank('Which products rose the most?', revenue)).not.toHaveProperty('groupBy');
  });
});

describe('rank by change: what it is not', () => {
  it('leaves "account for", "explain" and "contributed to" as contribution', () => {
    for (const text of [
      'Which customers account for the rise in receivables?', 'Which customers explain the rise?', 'Which customers contributed to the rise?',
      'Which customers contributed most to the increase in receivables?', 'What drove the rise in receivables?',
    ]) {
      const intent = parseQuestion(text, receivables);
      expect(intent, text).toMatchObject({ kind: 'operation', tool: 'contribution' });
      expect(intent, text).not.toHaveProperty('rankBy');
    }
  });

  it('leaves a ranking by value alone', () => {
    for (const text of ['Which customers have the highest receivables?', 'top 5 customers by receivables', 'Which department has the most people?']) {
      const intent = parseQuestion(text, text.includes('department') ? staff : receivables);
      expect(intent, text).toMatchObject({ kind: 'operation', tool: 'rank' });
      expect(intent, text).not.toHaveProperty('rankBy');
    }
  });

  it('leaves a change broken down by a dimension as contribution, and a plain change as compare', () => {
    expect(parseQuestion('How did revenue change across regions?', revenue)).toMatchObject({ tool: 'contribution', groupBy: 'region' });
    expect(parseQuestion('How much did revenue change?', revenue)).toMatchObject({ tool: 'compare' });
    expect(parseQuestion('Did revenue grow?', revenue)).toMatchObject({ tool: 'compare' });
  });

  it('does not rank periods by change', () => {
    for (const text of ['Which month had the biggest drop?', 'When did revenue drop the most?', 'What was the best month for growth?']) {
      const intent = parseQuestion(text, revenue);
      expect(intent, text).toMatchObject({ kind: 'unsupported', category: 'other' });
      if (intent.kind === 'unsupported') expect(intent.message).toMatch(/but not periods/);
    }
  });

  it('still reports a measure the view does not have', () => {
    const intent = parseQuestion('Which regions lost the most customers?', revenue);
    expect(intent).toMatchObject({ tool: 'rank', rankBy: 'change', order: 'asc', unbound: ['customers'] });
  });

  it('reads a movement word that is the measure\'s own name as the measure', () => {
    const growth = buildLexicon(makeModel([
      { name: 'region', role: 'dimension', values: ['West', 'East'] },
      { name: 'growth_rate', role: 'measure', unit: '%', values: [1, 2] },
    ]));
    const intent = parseQuestion('Which regions have the highest growth?', growth);
    expect(intent).toEqual({ kind: 'operation', tool: 'rank', measure: 'growth_rate', groupBy: 'region', order: 'desc', matched: ['regions', 'highest', 'growth'] });
  });
});

describe('rank by change: describing a request', () => {
  const entry = revenueEligibility.find((item) => item.tool === 'rank') as Eligibility;
  const describeRequest = (request: OperationRequest): string | undefined =>
    suggestQuestions([{ ...entry, defaults: request }], revenue)[0]?.text;
  const change = { axis: 'month', prior: '2026-02', current: '2026-03' };

  it.each([
    [{ tool: 'rank', measure: 'revenue', by: 'region', change }, 'Which regions had the largest rise in revenue from February to March?', 'desc'],
    [{ tool: 'rank', measure: 'revenue', by: 'region', order: 'asc', change }, 'Which regions had the largest fall in revenue from February to March?', 'asc'],
    [{ tool: 'rank', measure: 'revenue', by: 'region', limit: 5, change }, 'What are the top 5 regions by increase in revenue from February to March?', 'desc'],
    [{ tool: 'rank', measure: 'revenue', by: 'region', limit: 2, order: 'asc', change }, 'What are the top 2 regions by decrease in revenue from February to March?', 'asc'],
  ] as const)('%j', (request, text, order) => {
    expect(describeRequest(request as OperationRequest)).toBe(text);
    expect(parseQuestion(text, revenue)).toMatchObject({
      tool: 'rank', rankBy: 'change', measure: 'revenue', groupBy: 'region', order, axis: 'month', prior: '2026-02', current: '2026-03',
    });
  });

  it('does not offer a change ranking among the suggestions', () => {
    const options: SelectionOptions = entry.options as SelectionOptions;
    expect(options).toBeDefined();
    for (const suggestion of suggestQuestions(revenueEligibility, revenue)) {
      expect(parseQuestion(suggestion.text, revenue)).not.toHaveProperty('rankBy');
    }
  });
});
