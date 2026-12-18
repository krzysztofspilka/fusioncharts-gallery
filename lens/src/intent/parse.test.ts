import { describe, expect, it } from 'vitest';
import type { Intent, Lexicon } from '../types';
import { buildLexicon, MAX_QUESTION_LENGTH, parseQuestion } from './index';
import {
  chartRows, conversionSeries, dailyOrders, makeModel, queueSnapshot, revenueByRegion, twoYears,
} from './__fixtures__/models';

type OperationIntent = Extract<Intent, { kind: 'operation' }>;
/** An operation intent without its `kind`: what a corpus line expects, in full. */
type Expected = Omit<OperationIntent, 'kind'>;

const lexicons = {
  /** month × region × revenue, two complete months. */
  revenue: buildLexicon(revenueByRegion),
  /** month × revenue: the same view with only a total. */
  total: buildLexicon(makeModel([
    { name: 'month', role: 'time', values: ['2026-02', '2026-03'] },
    { name: 'revenue', role: 'measure', values: [120000, 105000] },
  ])),
  /** month × conversion_rate, November 2025 to April 2026. */
  conversion: buildLexicon(conversionSeries),
  /** queue × open_tickets, one snapshot. */
  queues: buildLexicon(queueSnapshot),
  /** date × orders, five days. */
  orders: buildLexicon(dailyOrders),
  /** A chart read into rows: category (Jan, Feb, Mar) × series × value. */
  chart: buildLexicon(chartRows),
  /** month × sales_region × productLine × net_revenue, gross_margin; February and March of two years. */
  twoYears: buildLexicon(twoYears),
} satisfies Record<string, Lexicon>;

type LexiconName = keyof typeof lexicons;
type Line = [view: LexiconName, text: string, expected: Expected];

const parse = (view: LexiconName, text: string): Intent => parseQuestion(text, lexicons[view]);

function expectOperation(view: LexiconName, text: string, expected: Expected): void {
  expect(parse(view, text), `${view}: ${text}`).toEqual({ kind: 'operation', ...expected });
}

const FEB = '2026-02';
const MAR = '2026-03';

// ───────── The corpus ─────────

const COMPARE: Line[] = [
  ['revenue', 'How much did revenue change?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'What is the change in revenue?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'difference in revenue', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Compare February and March', { tool: 'compare', axis: 'month', prior: FEB, current: MAR, matched: ['February', 'March'] }],
  ['revenue', 'Feb vs Mar', { tool: 'compare', axis: 'month', prior: FEB, current: MAR, matched: ['Feb', 'Mar'] }],
  ['revenue', 'How much did revenue change from February to March?', {
    tool: 'compare', measure: 'revenue', axis: 'month', prior: FEB, current: MAR, matched: ['revenue', 'February', 'March'],
  }],
  ['revenue', 'revenue between 2026-02 and 2026-03', {
    tool: 'compare', measure: 'revenue', axis: 'month', prior: FEB, current: MAR, matched: ['revenue', '2026-02', '2026-03'],
  }],
  ['revenue', 'Did revenue increase?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Did revenue decrease?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'did revenue grow', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Did revenue fall?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'did revenue drop', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Is revenue up?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'What happened to revenue?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'revenue month over month', {
    tool: 'compare', measure: 'revenue', relative: 'previous-period', matched: ['revenue', 'month over month'],
  }],
  ['revenue', 'Revenue versus the previous month', {
    tool: 'compare', measure: 'revenue', relative: 'previous-period', matched: ['Revenue', 'previous month'],
  }],
  ['revenue', 'March versus the previous month', {
    tool: 'compare', axis: 'month', current: MAR, relative: 'previous-period', matched: ['March', 'previous month'],
  }],
  ['revenue', 'Compare West and East', { tool: 'compare', axis: 'region', prior: 'West', current: 'East', matched: ['West', 'East'] }],
  ['revenue', 'compare regions', { tool: 'compare', axis: 'region', matched: ['regions'] }],
  ['conversion', 'Did conversion improve?', { tool: 'compare', measure: 'conversion_rate', matched: ['conversion'] }],
  ['conversion', 'Did the conversion rate improve from February to March?', {
    tool: 'compare', measure: 'conversion_rate', axis: 'month', prior: FEB, current: MAR, matched: ['conversion rate', 'February', 'March'],
  }],
  ['conversion', 'conversion MoM', {
    tool: 'compare', measure: 'conversion_rate', relative: 'previous-period', matched: ['conversion', 'MoM'],
  }],
  ['orders', 'orders vs the previous day', {
    tool: 'compare', measure: 'orders', relative: 'previous-period', matched: ['orders', 'previous day'],
  }],
  ['queues', 'What is the difference in open tickets between Billing and Returns?', {
    tool: 'compare', measure: 'open_tickets', axis: 'queue', prior: 'Billing', current: 'Returns', matched: ['open tickets', 'Billing', 'Returns'],
  }],
];

const CONTRIBUTION: Line[] = [
  ['revenue', 'Which region contributed most to the decline?', { tool: 'contribution', groupBy: 'region', matched: ['region'] }],
  ['revenue', 'Which region contributed most to the change in revenue from February to March?', {
    tool: 'contribution', measure: 'revenue', groupBy: 'region', axis: 'month', prior: FEB, current: MAR,
    matched: ['region', 'revenue', 'February', 'March'],
  }],
  ['revenue', 'What drove the decline?', { tool: 'contribution', matched: [] }],
  ['revenue', 'What drove the change in revenue?', { tool: 'contribution', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Why did revenue fall?', { tool: 'contribution', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'why did revenue change in March', {
    tool: 'contribution', measure: 'revenue', axis: 'month', current: MAR, matched: ['revenue', 'March'],
  }],
  ['revenue', 'Revenue breakdown', { tool: 'contribution', measure: 'revenue', matched: ['Revenue'] }],
  ['revenue', 'change in revenue by region', { tool: 'contribution', measure: 'revenue', groupBy: 'region', matched: ['revenue', 'region'] }],
  ['revenue', 'How did revenue change across regions?', {
    tool: 'contribution', measure: 'revenue', groupBy: 'region', matched: ['revenue', 'regions'],
  }],
  ['revenue', 'What caused the decline?', { tool: 'contribution', matched: [] }],
  ['revenue', 'what is behind the drop in revenue', { tool: 'contribution', measure: 'revenue', matched: ['revenue'] }],
  ['twoYears', 'which region contributed most', { tool: 'contribution', groupBy: 'sales_region', matched: ['region'] }],
];

const RANK: Line[] = [
  ['queues', 'Which queues have the most open tickets?', {
    tool: 'rank', measure: 'open_tickets', groupBy: 'queue', order: 'desc', matched: ['queues', 'most', 'open tickets'],
  }],
  ['queues', 'which queue has the fewest tickets', {
    tool: 'rank', measure: 'open_tickets', groupBy: 'queue', order: 'asc', matched: ['queue', 'fewest', 'tickets'],
  }],
  ['revenue', 'Which regions have the highest revenue in March?', {
    tool: 'rank', measure: 'revenue', groupBy: 'region', order: 'desc', slice: { month: MAR },
    matched: ['regions', 'highest', 'revenue', 'March'],
  }],
  ['revenue', 'Which regions have the lowest revenue?', {
    tool: 'rank', measure: 'revenue', groupBy: 'region', order: 'asc', matched: ['regions', 'lowest', 'revenue'],
  }],
  ['revenue', 'top 5 regions by revenue', {
    tool: 'rank', measure: 'revenue', groupBy: 'region', order: 'desc', limit: 5, matched: ['top 5', 'regions', 'revenue'],
  }],
  ['revenue', 'Bottom three regions', { tool: 'rank', groupBy: 'region', order: 'asc', limit: 3, matched: ['Bottom three', 'regions'] }],
  ['revenue', 'largest region', { tool: 'rank', groupBy: 'region', order: 'desc', matched: ['largest', 'region'] }],
  ['revenue', 'smallest region by revenue', {
    tool: 'rank', measure: 'revenue', groupBy: 'region', order: 'asc', matched: ['smallest', 'region', 'revenue'],
  }],
  ['revenue', 'best region', { tool: 'rank', groupBy: 'region', order: 'desc', matched: ['best', 'region'] }],
  ['revenue', 'worst region', { tool: 'rank', groupBy: 'region', order: 'asc', matched: ['worst', 'region'] }],
  ['revenue', 'Rank regions by revenue', { tool: 'rank', measure: 'revenue', groupBy: 'region', matched: ['regions', 'revenue'] }],
  ['revenue', 'revenue by region', { tool: 'rank', measure: 'revenue', groupBy: 'region', matched: ['revenue', 'region'] }],
  ['chart', 'which series has the highest value in Mar', {
    tool: 'rank', measure: 'value', groupBy: 'series', order: 'desc', slice: { category: 'Mar' }, matched: ['series', 'highest', 'value', 'Mar'],
  }],
];

const SUMMARY: Line[] = [
  ['revenue', 'Summarize revenue', { tool: 'summary', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Give me a summary', { tool: 'summary', matched: [] }],
  ['revenue', 'Overview', { tool: 'summary', matched: [] }],
  ['revenue', 'What is the range of revenue?', { tool: 'summary', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'minimum and maximum revenue', { tool: 'summary', measure: 'revenue', matched: ['revenue'] }],
  ['queues', 'How many open tickets?', { tool: 'summary', measure: 'open_tickets', matched: ['open tickets'] }],
  ['revenue', 'revenue', { tool: 'summary', measure: 'revenue', matched: ['revenue'] }],
  ['revenue', 'Which month had the highest revenue?', { tool: 'summary', measure: 'revenue', matched: ['revenue'] }],
  ['conversion', 'When was conversion highest?', { tool: 'summary', measure: 'conversion_rate', matched: ['conversion'] }],
];

const CAUSAL: Line[] = [
  ['revenue', 'Did a promotion cause the decline?', { tool: 'compare', causal: { factor: 'promotion' }, matched: ['promotion'] }],
  ['revenue', 'Did the Spring Campaign cause the revenue drop?', {
    tool: 'compare', measure: 'revenue', causal: { factor: 'Spring Campaign' }, matched: ['Spring Campaign', 'revenue'],
  }],
  ['revenue', 'Did revenue fall because of the outage?', {
    tool: 'compare', measure: 'revenue', causal: { factor: 'outage' }, matched: ['revenue', 'outage'],
  }],
  ['revenue', 'Was the decline caused by churn?', { tool: 'compare', causal: { factor: 'churn' }, matched: ['churn'] }],
  ['revenue', 'Revenue fell due to pricing', {
    tool: 'compare', measure: 'revenue', causal: { factor: 'pricing' }, matched: ['Revenue', 'pricing'],
  }],
  ['revenue', 'Is the decline due to the price increase in March?', {
    tool: 'compare', axis: 'month', current: MAR, causal: { factor: 'price increase' }, matched: ['price increase', 'March'],
  }],
  ['revenue', 'How did the promotion affect revenue?', {
    tool: 'compare', measure: 'revenue', causal: { factor: 'promotion' }, matched: ['promotion', 'revenue'],
  }],
];

/** Projections are estimates now: bound, labelled, and answered with their range (src/estimates). */
const FORECAST: [LexiconName, string][] = [
  ['revenue', 'What will revenue be next month?'],
  ['revenue', 'Forecast revenue'],
  ['revenue', 'Predict revenue for April'],
  ['revenue', 'revenue projection'],
  ['revenue', 'next quarter'],
  ['revenue', 'How much revenue next year?'],
  ['revenue', 'Will revenue grow?'],
  ['queues', 'forecast open tickets by queue'],
];
/** What-ifs stay declined: a change that has not happened is not in the data. */
const WHAT_IF: [LexiconName, string][] = [
  ['revenue', 'What if revenue doubles?'],
  ['revenue', 'What happens if West falls by 10%?'],
  ['revenue', 'Suppose revenue rose in March'],
];

const UNRECOGNIZED: string[] = [
  '', '   ', '?!', 'hello there', 'asdf qwerty', 'What is the weather?', 'thanks', 'help', 'what can you do',
  'how does this work', 'how are you', 'will you help me', 'What does this mean?', '42', '🙂🙂🙂',
];

const OPERATIONS: Line[] = [...COMPARE, ...CONTRIBUTION, ...RANK, ...SUMMARY, ...CAUSAL];

describe('parseQuestion: the corpus', () => {
  it('has at least 50 phrasings across the families', () => {
    expect(OPERATIONS.length + FORECAST.length).toBeGreaterThanOrEqual(50);
    for (const family of [COMPARE, CONTRIBUTION, RANK, SUMMARY, CAUSAL, FORECAST]) expect(family.length).toBeGreaterThanOrEqual(7);
  });

  it.each(COMPARE)('compare · %s · %s', expectOperation);
  it.each(CONTRIBUTION)('contribution · %s · %s', expectOperation);
  it.each(RANK)('rank · %s · %s', expectOperation);
  it.each(SUMMARY)('summary · %s · %s', expectOperation);
  it.each(CAUSAL)('causal · %s · %s', expectOperation);

  it.each(FORECAST)('forecast · %s · %s', (view, text) => {
    expect(parse(view, text)).toMatchObject({ kind: 'estimate', method: 'forecast' });
  });

  it.each(WHAT_IF)('what-if · %s · %s', (view, text) => {
    const intent = parse(view, text);
    expect(intent).toMatchObject({ kind: 'unsupported', category: 'forecast' });
    if (intent.kind !== 'unsupported') return;
    expect(intent.message).toMatch(/what-ifs are not available/i);
    expect(intent.message).toMatch(/observed/);
  });

  it.each(UNRECOGNIZED)('unrecognized · %j', (text) => {
    expect(parse('revenue', text)).toEqual({ kind: 'unrecognized' });
  });

  it('answers the questions from the specification', () => {
    expectOperation('revenue', 'How much did revenue change?', { tool: 'compare', measure: 'revenue', matched: ['revenue'] });
    expectOperation('revenue', 'Which region contributed most to the decline?', { tool: 'contribution', groupBy: 'region', matched: ['region'] });
    expectOperation('queues', 'Which queues have the most open tickets?', {
      tool: 'rank', measure: 'open_tickets', groupBy: 'queue', order: 'desc', matched: ['queues', 'most', 'open tickets'],
    });
    expectOperation('conversion', 'Did conversion improve?', { tool: 'compare', measure: 'conversion_rate', matched: ['conversion'] });
    expectOperation('revenue', 'Did a promotion cause the decline?', { tool: 'compare', causal: { factor: 'promotion' }, matched: ['promotion'] });
    expect(parse('revenue', 'Forecast revenue for next quarter')).toMatchObject({ kind: 'estimate', method: 'forecast', when: { span: 'quarter' } });
  });

  it('reports every bound span literally, in the order typed', () => {
    for (const [view, text, expected] of OPERATIONS) {
      let from = 0;
      for (const span of expected.matched) {
        const at = text.indexOf(span, from);
        expect(at, `${view}: "${span}" in "${text}"`).toBeGreaterThanOrEqual(from);
        from = at + span.length;
      }
    }
  });

  it('ignores case and punctuation', () => {
    const lower = (intent: Intent): Intent =>
      intent.kind === 'operation'
        ? {
            ...intent,
            matched: intent.matched.map((span) => span.toLowerCase()),
            ...(intent.causal ? { causal: { factor: intent.causal.factor.toLowerCase() } } : {}),
          }
        : intent;
    // A span is literal, so punctuation typed inside it is part of it: compare the words.
    const wordsOnly = (intent: Intent): Intent => {
      const words = (span: string): string => span.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
      return intent.kind === 'operation'
        ? { ...intent, matched: intent.matched.map(words), ...(intent.causal ? { causal: { factor: words(intent.causal.factor) } } : {}) }
        : intent;
    };
    for (const [view, text] of OPERATIONS) {
      const plain = lower(parse(view, text));
      expect(lower(parse(view, text.toUpperCase())), `upper: ${text}`).toEqual(plain);
      expect(lower(parse(view, text.toLowerCase())), `lower: ${text}`).toEqual(plain);
      const noisy = `  ¿${text.replace(/ /g, ' ,  ')}?!…  `;
      expect(wordsOnly(lower(parse(view, noisy))), `noisy: ${noisy}`).toEqual(wordsOnly(plain));
    }
  });
});

// ───────── Binding ─────────

describe('parseQuestion: keys', () => {
  it('orders two time keys chronologically whatever the order typed', () => {
    const expected = { axis: 'month', prior: FEB, current: MAR };
    for (const text of [
      'revenue from February to March', 'revenue from March to February', 'March vs February', 'February vs March',
      'between Mar 2026 and Feb 2026', 'compare 2026-03 with 2026-02', 'revenue in march compared to february',
    ]) {
      expect(parse('revenue', text), text).toMatchObject({ kind: 'operation', tool: 'compare', ...expected });
    }
    expectOperation('revenue', 'revenue from March to February', {
      tool: 'compare', measure: 'revenue', ...expected, matched: ['revenue', 'March', 'February'],
    });
  });

  it('keeps the typed order on a category axis', () => {
    expect(parse('queues', 'from Returns to Billing')).toMatchObject({ tool: 'compare', axis: 'queue', prior: 'Returns', current: 'Billing' });
    expect(parse('queues', 'from Billing to Returns')).toMatchObject({ tool: 'compare', axis: 'queue', prior: 'Billing', current: 'Returns' });
    expect(parse('queues', 'Onboarding vs Technical Support')).toMatchObject({
      tool: 'compare', axis: 'queue', prior: 'Onboarding', current: 'Technical support',
    });
    expect(parse('chart', 'net sales from Mar to Jan')).toMatchObject({
      tool: 'compare', measure: 'value', axis: 'category', prior: 'Mar', current: 'Jan',
    });
  });

  it('reads every documented form of a month key', () => {
    for (const form of ['feb', 'Feb', 'February', 'feb 2026', 'February 2026', 'February, 2026', '2026-02']) {
      expect(parse('revenue', `revenue in ${form}`), form).toMatchObject({ tool: 'summary', slice: { month: FEB } });
    }
  });

  it('reads every documented form of a day key', () => {
    for (const form of ['mar 2', 'March 2', '2 March', 'March 2 2026', 'March 2, 2026', '2026-03-02', 'March 2nd', 'Mar 02']) {
      expect(parse('orders', `orders on ${form}`), form).toMatchObject({ tool: 'summary', measure: 'orders', slice: { date: '2026-03-02' } });
    }
    expect(parse('orders', 'orders from Feb 28 to March 1')).toMatchObject({
      tool: 'compare', axis: 'date', prior: '2026-02-28', current: '2026-03-01',
    });
    expect(parse('orders', 'orders 2026-03-03 vs 2026-02-27')).toMatchObject({
      tool: 'compare', axis: 'date', prior: '2026-02-27', current: '2026-03-03',
    });
  });

  it('reads one month name without a year as the latest such month, and a year when one is given', () => {
    expect(parse('twoYears', 'net revenue in February')).toMatchObject({ tool: 'summary', slice: { month: '2026-02' } });
    expect(parse('twoYears', 'net revenue in February 2025')).toMatchObject({ tool: 'summary', slice: { month: '2025-02' } });
    expect(parse('twoYears', 'net revenue from February 2025 to March 2025')).toMatchObject({ prior: '2025-02', current: '2025-03' });
    expect(parse('twoYears', 'gross margin from March to March 2025')).toMatchObject({ prior: '2025-03', current: '2026-03' });
    expect(parse('conversion', 'conversion from April to November')).toMatchObject({ prior: '2025-11', current: '2026-04' });
  });

  it('binds one named key as the current observation, or as the start after "since"', () => {
    expectOperation('conversion', 'How did conversion change in January?', {
      tool: 'compare', measure: 'conversion_rate', axis: 'month', current: '2026-01', matched: ['conversion', 'January'],
    });
    expectOperation('conversion', 'How did conversion change since December?', {
      tool: 'compare', measure: 'conversion_rate', axis: 'month', prior: '2025-12', current: '2026-04', matched: ['conversion', 'December'],
    });
    expect(parse('conversion', 'conversion in March versus the previous month')).toMatchObject({
      tool: 'compare', axis: 'month', current: '2026-03', relative: 'previous-period',
    });
  });

  it('leaves unset whatever the question does not say', () => {
    const intent = parse('revenue', 'How much did revenue change?');
    expect(intent).toEqual({ kind: 'operation', tool: 'compare', measure: 'revenue', matched: ['revenue'] });
    for (const key of ['axis', 'prior', 'current', 'relative', 'slice', 'groupBy', 'order', 'limit', 'requestedBreakdown', 'causal']) {
      expect(intent).not.toHaveProperty(key);
    }
  });
});

describe('parseQuestion: relative periods', () => {
  it('sets previous-period for the view\'s own grain', () => {
    for (const text of [
      'revenue month over month', 'revenue month-on-month', 'revenue MoM', 'revenue vs the previous month', 'revenue vs the prior month',
      'revenue compared to the month before', 'revenue versus the previous period', 'revenue vs previous',
    ]) {
      expect(parse('revenue', text), text).toMatchObject({ tool: 'compare', measure: 'revenue', relative: 'previous-period' });
    }
    expect(parse('orders', 'orders day over day')).toMatchObject({ tool: 'compare', relative: 'previous-period' });
  });

  it('does not guess what "last month" means: that depends on today\'s date', () => {
    for (const text of ['revenue last month', 'revenue compared to last month', 'How did revenue change in March vs last month?']) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ kind: 'unsupported', category: 'other' });
      if (intent.kind === 'unsupported') expect(intent.message).toContain('"last month"');
    }
  });

  it('refuses a period the view is not kept in rather than comparing the wrong observations', () => {
    for (const [view, text, mention] of [
      ['revenue', 'Did revenue improve week over week?', /by week .* by month/],
      ['revenue', 'revenue quarter over quarter', /by quarter .* by month/],
      ['orders', 'orders month over month', /by month .* by day/],
      ['orders', 'orders vs the previous month', /by month .* by day/],
    ] as const) {
      const intent = parse(view, text);
      expect(intent, text).toMatchObject({ kind: 'unsupported', category: 'other' });
      if (intent.kind === 'unsupported') expect(intent.message).toMatch(mention);
    }
  });

  it('binds year over year to the same period one year earlier, when the view has it', () => {
    expectOperation('twoYears', 'net revenue year over year', {
      tool: 'compare', measure: 'net_revenue', axis: 'month', prior: '2025-03', current: '2026-03', matched: ['net revenue', 'year over year'],
    });
    expect(parse('twoYears', 'net revenue in February YoY')).toMatchObject({ tool: 'compare', prior: '2025-02', current: '2026-02' });
    expect(parse('revenue', 'revenue year over year')).toMatchObject({ kind: 'unsupported', category: 'other' });
    expect(parse('conversion', 'conversion vs last year')).toMatchObject({ kind: 'unsupported', category: 'other' });
  });
});

describe('parseQuestion: breakdowns', () => {
  it('names a requested breakdown that no field provides, as typed and singular', () => {
    expectOperation('total', 'Which region contributed most to the decline?', {
      tool: 'contribution', requestedBreakdown: 'region', matched: ['region'],
    });
    expectOperation('total', 'Which Regions drove the change in revenue?', {
      tool: 'contribution', measure: 'revenue', requestedBreakdown: 'Region', matched: ['Regions', 'revenue'],
    });
    expect(parse('total', 'revenue change by region')).toMatchObject({ tool: 'contribution', measure: 'revenue', requestedBreakdown: 'region' });
    expect(parse('total', 'revenue by customer')).toMatchObject({ tool: 'rank', measure: 'revenue', requestedBreakdown: 'customer' });
    expect(parse('total', 'Which categories have the highest revenue?')).toMatchObject({ tool: 'rank', requestedBreakdown: 'category' });
    expect(parse('total', 'top 5 products')).toMatchObject({ tool: 'rank', limit: 5, requestedBreakdown: 'product' });
    expect(parse('total', 'which customer segments drove the change')).toMatchObject({
      tool: 'contribution', requestedBreakdown: 'customer segment',
    });
    for (const intent of [parse('total', 'revenue change by region'), parse('total', 'top 5 products')]) {
      expect(intent).not.toHaveProperty('groupBy');
    }
  });

  it('asks for a different breakdown than the one the view has', () => {
    expectOperation('revenue', 'Which product contributed most?', { tool: 'contribution', requestedBreakdown: 'product', matched: ['product'] });
    expect(parse('queues', 'Which month had the most tickets?')).toMatchObject({ tool: 'rank', measure: 'open_tickets', requestedBreakdown: 'month' });
  });

  it('binds a known dimension as groupBy and never as a requested breakdown', () => {
    for (const text of [
      'Which region contributed most to the decline?', 'which of the regions drove the decline', 'what drove the decline by region',
      'breakdown of the change by region', 'how did revenue change across regions', 'revenue change per region',
    ]) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ tool: 'contribution', groupBy: 'region' });
      expect(intent, text).not.toHaveProperty('requestedBreakdown');
    }
  });

  it('finds a dimension from one word of its name', () => {
    expect(parse('twoYears', 'Which region contributed most to the decline?')).toMatchObject({ tool: 'contribution', groupBy: 'sales_region' });
    expect(parse('twoYears', 'net revenue by product')).toMatchObject({ tool: 'rank', measure: 'net_revenue', groupBy: 'productLine' });
    expect(parse('twoYears', 'did margin improve?')).toMatchObject({ tool: 'compare', measure: 'gross_margin' });
  });

  it('finds a measure from one word of its name, even a word that is also a verb', () => {
    const marketing = buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-02', '2026-03'] },
      { name: 'channel', role: 'dimension', values: ['Search', 'Social'] },
      { name: 'ad_spend', role: 'measure', values: [1, 2] },
      { name: 'unit_cost', role: 'measure', values: [1, 2] },
    ]));
    expect(parseQuestion('How much did spend change?', marketing)).toMatchObject({ tool: 'compare', measure: 'ad_spend' });
    expect(parseQuestion('top 3 channels by cost', marketing)).toMatchObject({ tool: 'rank', measure: 'unit_cost', groupBy: 'channel', limit: 3 });
    expect(parseQuestion('Which channel won the most spend?', marketing)).toMatchObject({ tool: 'rank', measure: 'ad_spend', groupBy: 'channel' });
    // A word shared by two fields stands for neither: the caller is told which fields it could be.
    const shared = buildLexicon(makeModel([
      { name: 'net_revenue', role: 'measure', values: [1] },
      { name: 'gross_revenue', role: 'measure', values: [1] },
    ]));
    expect(parseQuestion('How much did revenue change?', shared)).toEqual({
      kind: 'operation', tool: 'compare', matched: [], ambiguous: [{ text: 'revenue', fields: ['net_revenue', 'gross_revenue'] }],
    });
    expect(parseQuestion('How much did gross revenue change?', shared)).toMatchObject({ measure: 'gross_revenue' });
  });

  it('does not take a generic noun or a measure for a breakdown', () => {
    for (const text of ['what factors drove the decline', 'which one fell', 'What percentage did revenue change?', 'rank by revenue', 'top 5 by revenue']) {
      expect(parse('revenue', text), text).not.toHaveProperty('requestedBreakdown');
    }
  });

  it('reads "why" as a contribution request, never as a promise of a cause', () => {
    for (const text of ['Why?', 'Why did revenue fall?', 'why did revenue change', 'Why is revenue down?']) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ kind: 'operation', tool: 'contribution' });
      expect(intent, text).not.toHaveProperty('causal');
    }
  });
});

describe('parseQuestion: slices', () => {
  it('binds a dimension value with or without a preposition', () => {
    for (const text of ['revenue for West', 'revenue in West', 'West revenue', 'revenue in the West region', 'summarize revenue, west']) {
      expect(parse('revenue', text), text).toMatchObject({ tool: 'summary', measure: 'revenue', slice: { region: 'West' } });
    }
    expectOperation('revenue', 'Did revenue drop in West?', {
      tool: 'compare', measure: 'revenue', slice: { region: 'West' }, matched: ['revenue', 'West'],
    });
  });

  it('keeps a compare question about one value a compare question', () => {
    expectOperation('revenue', 'How did revenue do in the West region?', {
      tool: 'compare', measure: 'revenue', slice: { region: 'West' }, matched: ['revenue', 'West'],
    });
    expectOperation('revenue', 'What drove the change in revenue for West?', {
      tool: 'contribution', measure: 'revenue', slice: { region: 'West' }, matched: ['revenue', 'West'],
    });
  });

  it('combines slices on several fields', () => {
    expectOperation('revenue', 'revenue for West in Feb 2026', {
      tool: 'summary', measure: 'revenue', slice: { region: 'West', month: FEB }, matched: ['revenue', 'West', 'Feb 2026'],
    });
    expect(parse('twoYears', 'did margin improve for North America hardware?')).toMatchObject({
      tool: 'compare', measure: 'gross_margin', slice: { sales_region: 'North America', productLine: 'Hardware' },
    });
    expect(parse('twoYears', 'which product lines have the highest net revenue in EMEA in March 2025')).toMatchObject({
      tool: 'rank', measure: 'net_revenue', groupBy: 'productLine', order: 'desc', slice: { sales_region: 'EMEA', month: '2025-03' },
    });
    expect(parse('queues', 'open tickets for technical support')).toMatchObject({
      tool: 'summary', measure: 'open_tickets', slice: { queue: 'Technical support' },
    });
  });

  it('uses a time key as a slice beside a category comparison', () => {
    expectOperation('revenue', 'West vs East in March', {
      tool: 'compare', axis: 'region', prior: 'West', current: 'East', slice: { month: MAR }, matched: ['West', 'East', 'March'],
    });
    expect(parse('revenue', 'revenue for West from February to March')).toMatchObject({
      tool: 'compare', axis: 'month', prior: FEB, current: MAR, slice: { region: 'West' },
    });
    expect(parse('chart', 'how did hardware change from January to March')).toMatchObject({
      tool: 'compare', axis: 'category', prior: 'Jan', current: 'Mar', slice: { series: 'Hardware' },
    });
  });

  it('tells a value spelled like a grammar word from the word by its capitals', () => {
    const countries = buildLexicon(makeModel([
      { name: 'country', role: 'dimension', values: ['US', 'IT', 'DE', 'IN'] },
      { name: 'revenue', role: 'measure', values: [1, 2, 3, 4] },
    ]));
    expect(parseQuestion('Compare revenue in IT and DE', countries)).toMatchObject({
      tool: 'compare', measure: 'revenue', axis: 'country', prior: 'IT', current: 'DE',
    });
    expect(parseQuestion('revenue in US', countries)).toMatchObject({ tool: 'summary', measure: 'revenue', slice: { country: 'US' } });
    expect(parseQuestion('Summarize revenue for IN', countries)).toMatchObject({ tool: 'summary', slice: { country: 'IN' } });
    for (const text of ['Show us revenue', 'Is it up? I mean revenue in total', 'It is revenue', 'SHOW US REVENUE IN TOTAL']) {
      expect(parseQuestion(text, countries), text).not.toHaveProperty('slice');
    }
  });

  it('treats a value that is also a keyword as a value', () => {
    const plan = buildLexicon(makeModel([
      { name: 'category', role: 'dimension', label: 'Quarter', values: ['Q1', 'Q2', 'Q1', 'Q2'] },
      { name: 'series', role: 'dimension', values: ['Actual', 'Actual', 'Forecast', 'Forecast'] },
      { name: 'value', role: 'measure', values: [1, 2, 3, 4] },
    ]));
    expect(parseQuestion('Compare forecast and actual in Q2', plan)).toMatchObject({
      tool: 'compare', axis: 'series', prior: 'Forecast', current: 'Actual', slice: { category: 'Q2' },
    });
    // A value called "Forecast" is a value; "next quarter" still asks for a projection, of a whole quarter.
    expect(parseQuestion('What is the forecast for next quarter?', plan)).toMatchObject({ kind: 'estimate', method: 'forecast', when: { span: 'quarter' } });
    const deals = buildLexicon(makeModel([
      { name: 'status', role: 'dimension', values: ['Won', 'Lost', 'Open'] },
      { name: 'deals', role: 'measure', values: [1, 2, 3] },
    ]));
    expect(parseQuestion('How many deals were lost?', deals)).toMatchObject({ tool: 'summary', measure: 'deals', slice: { status: 'Lost' } });
  });
});

describe('parseQuestion: order and limit', () => {
  it('reads the direction', () => {
    for (const word of ['most', 'highest', 'largest', 'biggest', 'best', 'top']) {
      expect(parse('revenue', `${word} regions`), word).toMatchObject({ tool: 'rank', groupBy: 'region', order: 'desc' });
    }
    for (const word of ['lowest', 'least', 'smallest', 'bottom', 'worst', 'fewest']) {
      expect(parse('revenue', `${word} regions`), word).toMatchObject({ tool: 'rank', groupBy: 'region', order: 'asc' });
    }
    expect(parse('revenue', 'rank regions by revenue')).not.toHaveProperty('order');
  });

  it('reads a limit', () => {
    expect(parse('revenue', 'top 5 regions')).toMatchObject({ tool: 'rank', limit: 5, order: 'desc' });
    expect(parse('revenue', 'Top five regions by revenue')).toMatchObject({ tool: 'rank', limit: 5, order: 'desc', measure: 'revenue' });
    expect(parse('revenue', 'bottom 3 regions')).toMatchObject({ tool: 'rank', limit: 3, order: 'asc' });
    expect(parse('revenue', 'the 2 highest regions')).toMatchObject({ tool: 'rank', limit: 2, order: 'desc' });
    expect(parse('queues', 'worst 3 queues')).toMatchObject({ tool: 'rank', limit: 3, order: 'asc', groupBy: 'queue' });
    expect(parse('queues', 'top 10')).toEqual({ kind: 'operation', tool: 'rank', limit: 10, order: 'desc', matched: ['top 10'] });
  });

  it('sets no limit that was not asked for, and ignores an absurd one', () => {
    expect(parse('revenue', 'Which regions have the highest revenue?')).not.toHaveProperty('limit');
    expect(parse('revenue', 'top 0 regions')).not.toHaveProperty('limit');
    expect(parse('revenue', 'top 99999999999 regions')).not.toHaveProperty('limit');
    expect(parse('orders', 'orders on March 2')).not.toHaveProperty('limit');
  });
});

describe('parseQuestion: causal questions', () => {
  it('keeps the factor as typed and still binds the movement', () => {
    expectOperation('revenue', 'Did the Black Friday promotion cause revenue to fall from February to March?', {
      tool: 'compare', measure: 'revenue', axis: 'month', prior: FEB, current: MAR, causal: { factor: 'Black Friday promotion' },
      matched: ['Black Friday promotion', 'revenue', 'February', 'March'],
    });
    expect(parse('revenue', 'revenue dropped because of the price change')).toMatchObject({
      tool: 'compare', measure: 'revenue', causal: { factor: 'price change' },
    });
    expect(parse('revenue', 'Is the drop in West caused by the new pricing?')).toMatchObject({
      tool: 'compare', slice: { region: 'West' }, causal: { factor: 'new pricing' },
    });
  });

  it('reads the factor in the other ways a cause is asked about', () => {
    for (const [text, factor] of [
      ['Is pricing the main cause of the decline?', 'pricing'],
      ['Is the promotion the cause of the decline?', 'promotion'],
      ['The promotion caused the drop', 'promotion'],
      ['Did the decline result from the promotion?', 'promotion'],
      ['Did the outage hurt revenue?', 'outage'],
      ['Did the price change lead to the drop?', 'price change'],
      ['Is the fall in revenue attributable to seasonality?', 'seasonality'],
      ['Did revenue fall because we raised prices?', 'we raised prices'],
    ] as const) {
      expect(parse('revenue', text), text).toMatchObject({ kind: 'operation', tool: 'compare', causal: { factor } });
    }
  });

  it('does not invent a factor where none is named', () => {
    for (const text of ['What is the root cause of the decline?', 'what are the causes of the decline', 'Who caused this?', 'Can you explain the drop in revenue?']) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ kind: 'operation', tool: 'contribution' });
      expect(intent, text).not.toHaveProperty('causal');
    }
    expectOperation('revenue', 'Could you help me understand revenue?', { tool: 'summary', measure: 'revenue', matched: ['revenue'] });
    expect(parse('revenue', 'Does this help?')).toEqual({ kind: 'unrecognized' });
    expectOperation('total', 'Which promotion caused the spike?', { tool: 'contribution', requestedBreakdown: 'promotion', matched: ['promotion'] });
  });

  it('turns a question about the groups themselves into a contribution request', () => {
    expectOperation('revenue', 'Which region caused the drop?', { tool: 'contribution', groupBy: 'region', matched: ['region'] });
    expect(parse('revenue', 'Is the decline driven by region?')).toMatchObject({ tool: 'contribution', groupBy: 'region' });
    for (const text of ['What caused the decline?', 'what is causing the drop', 'Did anything cause the drop?']) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ tool: 'contribution' });
      expect(intent, text).not.toHaveProperty('causal');
    }
  });
});

describe('parseQuestion: outside the four tools', () => {
  it('reads statistics and estimates as their methods', () => {
    const cases: [string, Record<string, unknown>][] = [
      ['What is the average revenue?', { method: 'statistics', focus: 'mean', measure: 'revenue' }],
      ['median revenue', { method: 'statistics', focus: 'median', measure: 'revenue' }],
      ['What is the trend?', { method: 'trend' }],
      ['any outliers?', { method: 'anomalies' }],
      ['the mean of revenue', { method: 'statistics', focus: 'mean', measure: 'revenue' }],
      ['correlation between revenue and region', { method: 'correlation', measure: 'revenue' }],
      ['How is revenue distributed?', { method: 'distribution', measure: 'revenue' }],
      ['What is the standard deviation of revenue?', { method: 'spread', focus: 'sd', measure: 'revenue' }],
      ['Is revenue within its control limits?', { method: 'control-limits', measure: 'revenue' }],
    ];
    for (const [text, expected] of cases) expect(parse('revenue', text), text).toMatchObject({ kind: 'estimate', ...expected });
  });

  it('still names what it does not do', () => {
    for (const [text, pattern] of [
      ['Is there seasonality in revenue?', /^Seasonal patterns are not modelled/],
      ['What is the 90th percentile of revenue?', /^Percentiles are not available/],
    ] as const) {
      const intent = parse('revenue', text);
      expect(intent, text).toMatchObject({ kind: 'unsupported', category: 'other' });
      if (intent.kind === 'unsupported') expect(intent.message).toMatch(pattern);
    }
  });

  it('does not let a field name that contains a keyword trip a family', () => {
    const lexicon = buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-02', '2026-03'] },
      { name: 'forecast_accuracy', role: 'measure', values: [1, 2] },
      { name: 'average_order_value', role: 'measure', values: [1, 2] },
      { name: 'top_line_growth', role: 'measure', values: [1, 2] },
    ]));
    expect(parseQuestion('How much did forecast accuracy change?', lexicon)).toMatchObject({ tool: 'compare', measure: 'forecast_accuracy' });
    expect(parseQuestion('Summarize average order value', lexicon)).toMatchObject({ tool: 'summary', measure: 'average_order_value' });
    expect(parseQuestion('top line growth in March', lexicon)).toMatchObject({ tool: 'summary', measure: 'top_line_growth', slice: { month: MAR } });
  });
});

// ───────── Robustness ─────────

describe('parseQuestion: hostile input', () => {
  const hostile: [string, string][] = [
    ['a megabyte of one letter', 'a'.repeat(1_000_000)],
    ['a megabyte of words', 'revenue '.repeat(125_000)],
    ['repeated keywords', 'top '.repeat(50_000)],
    ['repeated triggers', 'which by per what why because of due to caused by '.repeat(5_000)],
    ['repeated numbers', '5 highest 3 lowest top 9 '.repeat(5_000)],
    ['repeated keys', 'february march from to between and vs '.repeat(5_000)],
    ['a classic backtracking bait', `${'a'.repeat(50_000)}!`],
    ['nested quantifier bait', `${'(a+)+'.repeat(10_000)}$`],
    ['regex metacharacters', '.*+?^${}()|[]\\ /(?:x)*/ \\d+ [a-z]{1,} (?<n>.) \\1 $& $1'],
    ['unbalanced brackets', '(((((((((([[[[[[[[[[{{{{{{{{{{'.repeat(1_000)],
    ['apostrophes', "'".repeat(10_000) + "a'".repeat(10_000) + "'a".repeat(10_000)],
    ['hyphens and digits', '2026-02-'.repeat(10_000)],
    ['unicode letters', 'Wie hoch war der Umsatz im März? 売上はどう変わりましたか？ كم بلغت الإيرادات؟'],
    ['emoji and joiners', '👩‍👩‍👧‍👦🏳️‍🌈🙂'.repeat(2_000)],
    ['combining marks', `re${'́'.repeat(5_000)}venue`],
    ['lone surrogates and controls', '𐀀\ud800 \udfff\u0000\u0001​‍﻿ revenue ‮'],
    ['whitespace only', ' \t\n\r  '.repeat(10_000)],
    ['prototype names', '__proto__ constructor toString hasOwnProperty valueOf'],
  ];

  it.each(hostile)('finishes fast on %s', (_name, text) => {
    const started = performance.now();
    for (const lexicon of Object.values(lexicons)) {
      const intent = parseQuestion(text, lexicon);
      expect(['operation', 'estimate', 'unsupported', 'unrecognized']).toContain(intent.kind);
    }
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it(`reads at most ${MAX_QUESTION_LENGTH} characters`, () => {
    const filler = 'x'.repeat(MAX_QUESTION_LENGTH);
    expect(parse('revenue', `${filler} how much did revenue change`)).toEqual({ kind: 'unrecognized' });
    const early = `How much did revenue change? ${filler} forecast top 5 because of West`;
    expectOperation('revenue', early, { tool: 'compare', measure: 'revenue', matched: ['revenue'] });
  });

  it('survives values that look like code or grammar', () => {
    const odd = buildLexicon(makeModel([
      { name: '__proto__', role: 'dimension', values: ['constructor', '.*', 'the', 'a+', '', '$&', 'Up', 'x'.repeat(5_000)] },
      { name: 'toString', role: 'measure', values: [1, 2, 3, 4, 5, 6, 7, 8] },
    ]));
    const first = parseQuestion('to string for constructor', odd);
    expect(first).toMatchObject({ tool: 'summary', measure: 'toString' });
    expect(first.kind === 'operation' ? Object.entries(first.slice ?? {}) : []).toEqual([['__proto__', 'constructor']]);
    // A value that is only a grammar word never captures the question's own grammar.
    const second = parseQuestion('Is to string up for the constructor?', odd);
    expect(second).toMatchObject({ tool: 'compare', measure: 'toString' });
    expect(second.kind === 'operation' ? Object.entries(second.slice ?? {}) : []).toEqual([['__proto__', 'constructor']]);
  });

  it('returns unrecognized for anything that is not a string', () => {
    for (const value of [undefined, null, 42, {}, [], Symbol('q')]) {
      expect(parseQuestion(value as unknown as string, lexicons.revenue)).toEqual({ kind: 'unrecognized' });
    }
  });

  it('answers against an empty lexicon', () => {
    const empty: Lexicon = { measures: [], dimensions: [], axes: [] };
    expect(parseQuestion('How much did revenue change?', empty)).toEqual({ kind: 'operation', tool: 'compare', matched: [], unbound: ['revenue'] });
    expect(parseQuestion('How much did it change?', empty)).toEqual({ kind: 'operation', tool: 'compare', matched: [] });
    expect(parseQuestion('Which region contributed most?', empty)).toMatchObject({ tool: 'contribution', requestedBreakdown: 'region' });
    expect(parseQuestion('hello', empty)).toEqual({ kind: 'unrecognized' });
  });
});

describe('parseQuestion: any mix of words', () => {
  const POOL = [
    'how', 'much', 'many', 'did', 'does', 'is', 'was', 'the', 'a', 'of', 'in', 'for', 'from', 'to', 'and', 'or', 'by', 'per', 'vs',
    'between', 'since', 'which', 'what', 'why', 'when', 'who', 'top', 'bottom', 'most', 'least', 'highest', 'lowest', 'best', 'worst',
    'rank', 'compare', 'difference', 'change', 'changed', 'grow', 'fall', 'drop', 'improve', 'decline', 'up', 'down', 'contributed',
    'drove', 'breakdown', 'cause', 'caused', 'because', 'due', 'summarize', 'summary', 'overview', 'range', 'minimum', 'maximum',
    'total', 'previous', 'last', 'month', 'day', 'year', 'quarter', 'over', 'ago', 'before', 'mom', 'yoy', 'each', 'every', 'across',
    'revenue', 'region', 'regions', 'West', 'East', 'February', 'march', 'feb', '2026-02', '2026', 'conversion', 'rate', 'queue',
    'queues', 'open', 'tickets', 'Billing', 'Returns', 'technical', 'support', 'orders', 'March 2', '2 march', 'Hardware', 'Services',
    'series', 'value', 'Jan', 'net', 'sales', 'margin', 'EMEA', 'north', 'america', 'product', 'line', 'promotion', 'pricing',
    'customer', 'segment', 'planet', '5', '3', 'five', '0', '99999999999', '2nd', '?', ',', '!', '-', "'", '’s', '(', ')', '%', '🙂',
  ];

  it('never throws, always returns a well-formed intent, and reports only literal spans', () => {
    let seed = 20261203;
    const next = (limit: number): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % limit;
    };
    const all = Object.values(lexicons);
    const started = performance.now();
    for (let round = 0; round < 4000; round += 1) {
      const words: string[] = [];
      for (let count = 1 + next(14); count > 0; count -= 1) words.push(POOL[next(POOL.length)] as string);
      const text = words.join(next(5) === 0 ? '' : ' ');
      const intent = parseQuestion(text, all[round % all.length] as Lexicon);
      expect(JSON.parse(JSON.stringify(intent)), text).toEqual(intent);
      if (intent.kind === 'unsupported') {
        expect(intent.message.length, text).toBeGreaterThan(0);
      } else if (intent.kind === 'operation') {
        let from = 0;
        for (const span of intent.matched) {
          const at = text.indexOf(span, from);
          expect(at, `"${span}" in "${text}"`).toBeGreaterThanOrEqual(0);
          from = at;
        }
        if (intent.prior !== undefined || intent.current !== undefined) expect(intent.axis, text).toBeDefined();
        if (intent.limit !== undefined) expect(Number.isInteger(intent.limit) && intent.limit >= 1 && intent.limit <= 1000, text).toBe(true);
        if (intent.order !== undefined || intent.limit !== undefined) expect(intent.tool, text).toBe('rank');
        if (intent.causal) expect(text, text).toContain(intent.causal.factor);
        if (intent.requestedBreakdown !== undefined) expect(intent.requestedBreakdown.length, text).toBeGreaterThan(0);
        for (const span of intent.unbound ?? []) expect(text, text).toContain(span);
        for (const item of intent.ambiguous ?? []) {
          expect(text, text).toContain(item.text);
          expect(item.fields.length, text).toBeGreaterThan(0);
        }
        expect(intent.unbound?.length, text).not.toBe(0);
        expect(intent.ambiguous?.length, text).not.toBe(0);
      }
    }
    expect(performance.now() - started).toBeLessThan(5_000);
  });
});

describe('parseQuestion: purity', () => {
  function deepFreeze<T>(value: T): T {
    if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
    return value;
  }

  it('never changes the lexicon and gives the same answer every time', () => {
    const lexicon = deepFreeze(buildLexicon(twoYears));
    const before = JSON.stringify(lexicon);
    const texts = [
      'Which region contributed most to the change in net revenue from February to March?',
      'top 5 product lines by gross margin in EMEA', 'Did a promotion cause the decline?', 'net revenue year over year',
    ];
    const first = texts.map((text) => parseQuestion(text, lexicon));
    const second = texts.map((text) => parseQuestion(text, lexicon));
    expect(second).toEqual(first);
    expect(JSON.stringify(lexicon)).toBe(before);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });
});
