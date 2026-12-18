import { describe, expect, it } from 'vitest';
import { MAX_SUGGESTIONS } from '../core/limits';
import type { DataModel, Eligibility, Lexicon, OperationRequest, SelectionOptions, Suggestion } from '../types';
import { buildLexicon, parseQuestion, suggestQuestions } from './index';
import {
  chartEligibility, chartRows, conversionEligibility, conversionSeries, dailyOrders, makeEligibility, makeModel,
  orderEligibility, queueEligibility, queueSnapshot, revenueByRegion, revenueEligibility, twoYearEligibility, twoYears,
} from './__fixtures__/models';

const NO_OPTIONS: SelectionOptions = { measures: [], axes: [], groupBy: [], slices: [] };

/**
 * The round-trip property, checked independently of the module: typing a suggestion's
 * text gives the tool and the measure, keys, slice and grouping of its request.
 */
function expectRoundTrip(suggestion: Suggestion, lexicon: Lexicon): void {
  const intent = parseQuestion(suggestion.text, lexicon);
  const { request, text } = suggestion;
  expect(intent.kind, text).toBe('operation');
  if (intent.kind !== 'operation') return;
  expect(intent.tool, text).toBe(request.tool);
  const slice = Object.entries(intent.slice ?? {}).sort();
  const expectSlice = (expected: Record<string, string> | undefined): void => {
    expect(slice, text).toEqual(Object.entries(expected ?? {}).sort());
  };
  switch (request.tool) {
    case 'summary':
      expect(intent.measure, text).toBe(request.measure);
      expectSlice(request.slice);
      break;
    case 'rank':
      expect(intent.measure, text).toBe(request.measure);
      expect(intent.groupBy, text).toBe(request.by);
      expect(intent.order ?? 'desc', text).toBe(request.order ?? 'desc');
      expect(intent.limit, text).toBe(request.limit);
      expectSlice(request.slice);
      break;
    case 'compare':
      expect(intent.measure, text).toBe(request.measure);
      expect(intent.axis, text).toBe(request.axis);
      expect(intent.prior, text).toBe(request.prior);
      expect(intent.current, text).toBe(request.current);
      expectSlice(request.slice);
      break;
    case 'contribution':
      expect(intent.prior, text).toBe(request.prior);
      expect(intent.current, text).toBe(request.current);
      expectSlice(undefined);
      break;
  }
}

const views: [name: string, model: DataModel, eligibility: Eligibility[]][] = [
  ['revenue by region with periods', revenueByRegion, revenueEligibility],
  ['a single time series', conversionSeries, conversionEligibility],
  ['a category snapshot', queueSnapshot, queueEligibility],
  ['a daily series', dailyOrders, orderEligibility],
  ['a chart read into rows', chartRows, chartEligibility],
  ['two years, two measures, two dimensions', twoYears, twoYearEligibility],
];

describe('suggestQuestions', () => {
  it('writes the acceptance fixture\'s questions', () => {
    const suggestions = suggestQuestions(revenueEligibility, buildLexicon(revenueByRegion));
    expect(suggestions).toEqual([
      {
        id: 'contribution', tool: 'contribution',
        text: 'Which region contributed most to the change in revenue from February to March?',
        request: { tool: 'contribution', prior: '2026-02', current: '2026-03' },
      },
      {
        id: 'compare', tool: 'compare',
        text: 'How much did revenue change from February to March?',
        request: { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' },
      },
      {
        id: 'rank', tool: 'rank',
        text: 'Which regions have the highest revenue in March?',
        request: { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } },
      },
    ]);
  });

  it('offers at most three, most useful first, whatever order the tools arrive in', () => {
    expect(MAX_SUGGESTIONS).toBe(3);
    const lexicon = buildLexicon(revenueByRegion);
    const expected = ['contribution', 'compare', 'rank'];
    expect(suggestQuestions(revenueEligibility, lexicon).map((item) => item.id)).toEqual(expected);
    expect(suggestQuestions([...revenueEligibility].reverse(), lexicon).map((item) => item.id)).toEqual(expected);
    for (const [, model, eligibility] of views) {
      const suggestions = suggestQuestions(eligibility, buildLexicon(model));
      expect(suggestions.length).toBeLessThanOrEqual(MAX_SUGGESTIONS);
      const rank = (id: string): number => ['contribution', 'compare', 'rank', 'summary'].indexOf(id);
      expect(suggestions.map((item) => rank(item.id))).toEqual([...suggestions.map((item) => rank(item.id))].sort((a, b) => a - b));
    }
  });

  it('falls through to the summary when fewer tools are eligible', () => {
    expect(suggestQuestions(conversionEligibility, buildLexicon(conversionSeries))).toEqual([
      {
        id: 'compare', tool: 'compare', text: 'How much did conversion rate change from March to April?',
        request: { tool: 'compare', measure: 'conversion_rate', axis: 'month', prior: '2026-03', current: '2026-04' },
      },
      { id: 'summary', tool: 'summary', text: 'Summarize conversion rate', request: { tool: 'summary', measure: 'conversion_rate' } },
    ]);
    expect(suggestQuestions(queueEligibility, buildLexicon(queueSnapshot)).map((item) => item.text)).toEqual([
      'What is the difference in open tickets between Billing and Technical support?',
      'Which queues have the most open tickets?',
      'Summarize open tickets',
    ]);
    const summaryOnly = revenueEligibility.map((entry) => (entry.tool === 'summary' ? entry : { tool: entry.tool, eligible: false }));
    expect(suggestQuestions(summaryOnly, buildLexicon(revenueByRegion)).map((item) => item.text)).toEqual(['Summarize revenue']);
  });

  it('suggests only eligible tools, with stable ids that match the tool', () => {
    const lexicon = buildLexicon(revenueByRegion);
    const mixed: Eligibility[] = revenueEligibility.map((entry) =>
      entry.tool === 'contribution' || entry.tool === 'rank'
        ? { ...entry, eligible: false, code: 'no-partition', reason: 'No declared partition.' }
        : entry,
    );
    const suggestions = suggestQuestions(mixed, lexicon);
    expect(suggestions.map((item) => item.id)).toEqual(['compare', 'summary']);
    for (const item of suggestions) expect(item.id).toBe(item.tool);
    expect(suggestQuestions([], lexicon)).toEqual([]);
    expect(suggestQuestions([{ tool: 'summary', eligible: true }], lexicon)).toEqual([]);
    expect(suggestQuestions(revenueEligibility.map((entry) => ({ ...entry, eligible: false })), lexicon)).toEqual([]);
  });

  it.each(views)('round-trips every suggestion: %s', (_name, model, eligibility) => {
    const lexicon = buildLexicon(model);
    const suggestions = suggestQuestions(eligibility, lexicon);
    expect(suggestions.length).toBeGreaterThan(0);
    for (const suggestion of suggestions) expectRoundTrip(suggestion, lexicon);
    // Every eligible tool on its own, so the ones past the cap are covered too.
    for (const entry of eligibility.filter((item) => item.eligible)) {
      const [suggestion] = suggestQuestions([entry], lexicon);
      expect(suggestion?.tool).toBe(entry.tool);
      expect(suggestion?.request).toEqual(entry.defaults);
      if (suggestion) expectRoundTrip(suggestion, lexicon);
    }
  });

  it('writes month names without the year only when that is unambiguous', () => {
    const lexicon = buildLexicon(twoYears);
    expect(suggestQuestions(twoYearEligibility, lexicon).map((item) => item.text)).toEqual([
      'Which sales region contributed most to the change in net revenue from February 2025 to March 2025?',
      'How much did gross margin change from March 2025 to March 2026 for EMEA?',
      'Which product lines have the highest net revenue in March 2025 for EMEA?',
    ]);
    const latest = makeEligibility({
      compare: {
        defaults: { tool: 'compare', measure: 'net_revenue', axis: 'month', prior: '2026-02', current: '2026-03' },
        options: NO_OPTIONS,
      },
    });
    // Two Februaries and two Marches: without the years the question would have more than one reading.
    expect(suggestQuestions(latest, lexicon)[0]?.text).toBe('How much did net revenue change from February 2026 to March 2026?');
    const acrossYears = makeEligibility({
      compare: {
        defaults: { tool: 'compare', measure: 'conversion_rate', axis: 'month', prior: '2025-12', current: '2026-01' },
        options: NO_OPTIONS,
      },
    });
    expect(suggestQuestions(acrossYears, buildLexicon(conversionSeries))[0]?.text).toBe(
      'How much did conversion rate change from December 2025 to January 2026?',
    );
  });

  it('asks about a change along category labels that name periods', () => {
    const lexicon = buildLexicon(chartRows);
    expect(suggestQuestions(chartEligibility, lexicon).map((item) => item.text)).toEqual([
      'How much did net sales (USD) change from Feb to Mar for Services?',
      'What are the bottom 2 series by net sales (USD) in Mar?',
      'Summarize net sales (USD) for Hardware',
    ]);
    const quarters = makeModel([
      { name: 'category', role: 'dimension', label: 'Quarter', values: ['Q3 2025', 'Q4 2025', 'Q1 2026'] },
      { name: 'value', role: 'measure', label: 'Bookings', values: [1, 2, 3] },
    ]);
    const quarterLexicon = buildLexicon(quarters);
    const [suggestion] = suggestQuestions(
      makeEligibility({
        compare: { defaults: { tool: 'compare', measure: 'value', axis: 'category', prior: 'Q4 2025', current: 'Q1 2026' }, options: NO_OPTIONS },
      }),
      quarterLexicon,
    );
    expect(suggestion?.text).toBe('How much did bookings change from Q4 2025 to Q1 2026?');
    if (suggestion) expectRoundTrip(suggestion, quarterLexicon);
  });

  it('writes days and instants so that they read back', () => {
    const days = buildLexicon(dailyOrders);
    const [compare] = suggestQuestions(orderEligibility, days);
    expect(compare?.text).toBe('How much did orders change from March 2 to March 3?');
    const instantModel = makeModel([
      { name: 'at', role: 'time', format: 'iso-instant', values: ['2026-02-14T09:30:00Z', '2026-02-14T10:30:00Z'] },
      { name: 'load', role: 'measure', values: [1, 2] },
    ]);
    const instants = buildLexicon(instantModel);
    const [suggestion] = suggestQuestions(
      makeEligibility({
        compare: {
          defaults: { tool: 'compare', measure: 'load', axis: 'at', prior: '2026-02-14T09:30:00.000Z', current: '2026-02-14T10:30:00.000Z' },
          options: NO_OPTIONS,
        },
      }),
      instants,
    );
    expect(suggestion?.text).toContain('February 14, 2026');
    if (suggestion) expectRoundTrip(suggestion, instants);
  });

  describe('describing a changed request (one entry, any request)', () => {
    const lexicon = buildLexicon(revenueByRegion);
    const describeRequest = (request: OperationRequest): Suggestion => {
      const entry = revenueEligibility.find((item) => item.tool === request.tool) as Eligibility;
      const [suggestion] = suggestQuestions([{ ...entry, defaults: request }], lexicon);
      expect(suggestion).toBeDefined();
      return suggestion as Suggestion;
    };
    const cases: [string, OperationRequest][] = [
      ['Summarize revenue for West', { tool: 'summary', measure: 'revenue', slice: { region: 'West' } }],
      ['Summarize revenue for East in February', { tool: 'summary', measure: 'revenue', slice: { region: 'East', month: '2026-02' } }],
      ['Which regions have the lowest revenue in February?', { tool: 'rank', measure: 'revenue', by: 'region', order: 'asc', slice: { month: '2026-02' } }],
      ['Which regions have the highest revenue?', { tool: 'rank', measure: 'revenue', by: 'region', order: 'desc' }],
      ['What are the top 5 regions by revenue in March?', { tool: 'rank', measure: 'revenue', by: 'region', limit: 5, slice: { month: '2026-03' } }],
      ['What are the bottom 2 regions by revenue?', { tool: 'rank', measure: 'revenue', by: 'region', limit: 2, order: 'asc' }],
      ['How much did revenue change from February to March for West?', {
        tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03', slice: { region: 'West' },
      }],
      ['What is the difference in revenue between East and West in March?', {
        tool: 'compare', measure: 'revenue', axis: 'region', prior: 'East', current: 'West', slice: { month: '2026-03' },
      }],
      ['Which region contributed most to the change in revenue from February to March?', { tool: 'contribution', prior: '2026-02', current: '2026-03' }],
    ];

    it.each(cases)('%s', (text, request) => {
      const suggestion = describeRequest(request);
      expect(suggestion.text).toBe(text);
      expect(suggestion.request).toEqual(request);
      expectRoundTrip(suggestion, lexicon);
    });

    it('still describes a comparison the viewer set up backwards', () => {
      const backwards: OperationRequest = { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-03', current: '2026-02' };
      expect(describeRequest(backwards).text).toBe('How much did revenue change from March to February?');
    });
  });

  it('names the partition and its measure only when there is no doubt about them', () => {
    const lexicon = buildLexicon(twoYears);
    const request: OperationRequest = { tool: 'contribution', prior: '2026-02', current: '2026-03' };
    const withOptions = (options: SelectionOptions): string | undefined =>
      suggestQuestions(makeEligibility({ contribution: { defaults: request, options } }), lexicon)[0]?.text;
    const regions = [{ field: 'sales_region', label: 'Sales region' }];
    const revenue = [{ field: 'net_revenue', label: 'Net revenue' }];
    expect(withOptions({ ...NO_OPTIONS, measures: revenue, groupBy: regions })).toBe(
      'Which sales region contributed most to the change in net revenue from February 2026 to March 2026?',
    );
    expect(withOptions({ ...NO_OPTIONS, measures: revenue })).toBe('What drove the change in net revenue from February 2026 to March 2026?');
    expect(withOptions({ ...NO_OPTIONS, groupBy: regions })).toBe('Which sales region contributed most to the change from February 2026 to March 2026?');
    expect(withOptions(NO_OPTIONS)).toBe('What drove the change from February 2026 to March 2026?');
    for (const options of [NO_OPTIONS, { ...NO_OPTIONS, measures: revenue }, { ...NO_OPTIONS, groupBy: regions }]) {
      const [suggestion] = suggestQuestions(makeEligibility({ contribution: { defaults: request, options } }), lexicon);
      if (suggestion) expectRoundTrip(suggestion, lexicon);
    }
  });

  it('writes labels the way they read inside a sentence', () => {
    const model = makeModel([
      { name: 'month', role: 'time', values: ['2026-02', '2026-03'] },
      { name: 'status', role: 'dimension', label: 'Ticket Status', values: ['Open', 'Closed'] },
      { name: 'mrr', role: 'measure', label: 'MRR', values: [1, 2] },
    ]);
    const lexicon = buildLexicon(model);
    const suggestions = suggestQuestions(
      makeEligibility({
        summary: { defaults: { tool: 'summary', measure: 'mrr' }, options: NO_OPTIONS },
        rank: { defaults: { tool: 'rank', measure: 'mrr', by: 'status', slice: { month: '2026-03' } }, options: NO_OPTIONS },
      }),
      lexicon,
    );
    expect(suggestions.map((item) => item.text)).toEqual(['Which ticket statuses have the highest MRR in March?', 'Summarize MRR']);
    for (const suggestion of suggestions) expectRoundTrip(suggestion, lexicon);
  });

  it('returns copies: changing a suggestion does not change the defaults', () => {
    const lexicon = buildLexicon(revenueByRegion);
    const before = JSON.stringify(revenueEligibility);
    const suggestions = suggestQuestions(revenueEligibility, lexicon);
    const rank = suggestions.find((item) => item.tool === 'rank');
    if (rank?.request.tool === 'rank' && rank.request.slice) rank.request.slice.month = '1999-01';
    expect(JSON.stringify(revenueEligibility)).toBe(before);
    expect(suggestQuestions(revenueEligibility, lexicon)).toEqual(suggestQuestions(revenueEligibility, lexicon));
  });

  it('still offers a question when a label cannot be read back', () => {
    // A measure called "The" is pure grammar to the parser; the request is what runs when chosen.
    const model = makeModel([
      { name: 'the', role: 'measure', values: [1, 2] },
      { name: 'x', role: 'dimension', label: '!!!', values: ['?', '…'] },
    ]);
    const lexicon = buildLexicon(model);
    const suggestions = suggestQuestions(
      makeEligibility({
        summary: { defaults: { tool: 'summary', measure: 'the' }, options: NO_OPTIONS },
        rank: { defaults: { tool: 'rank', measure: 'the', by: 'x' }, options: NO_OPTIONS },
        compare: { defaults: { tool: 'compare', measure: 'missing', axis: 'nowhere', prior: 'a', current: 'b', slice: { ghost: 'z' } }, options: NO_OPTIONS },
      }),
      lexicon,
    );
    expect(suggestions.map((item) => item.id)).toEqual(['compare', 'rank', 'summary']);
    for (const suggestion of suggestions) expect(suggestion.text.length).toBeGreaterThan(0);
    expect(suggestions[2]?.text).toBe('Summarize the');
  });
});
