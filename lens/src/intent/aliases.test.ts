/**
 * Names the host declared for a field (`FieldProfile.aliases`): a viewer types "overdue
 * receivables" while the field stays `ar_over60_usd`.
 */
import { describe, expect, it } from 'vitest';
import type { Lexicon } from '../types';
import { buildLexicon, parseQuestion, suggestQuestions } from './index';
import type { NamedAxis } from './lexicon';
import { makeEligibility, makeModel, revenueByRegion } from './__fixtures__/models';

const receivablesModel = makeModel([
  {
    name: 'as_of', role: 'time', format: 'YYYY-MM-DD', label: 'As of', aliases: ['Snapshot', 'balance date'],
    values: ['2026-09-30', '2026-10-31', '2026-09-30', '2026-10-31'],
  },
  { name: 'customer', role: 'dimension', aliases: ['account', 'Debtor'], values: ['Acme', 'Acme', 'Globex', 'Globex'] },
  {
    name: 'ar_over60_usd', role: 'measure', label: 'Overdue receivables',
    aliases: ['overdue receivables', 'AR over 60', '60-day-plus receivables', 'pastDueBalance (USD)'], values: [1, 2, 3, 4],
  },
  { name: 'ar_total_usd', role: 'measure', label: 'Total receivables', aliases: ['AR'], values: [1, 2, 3, 4] },
]);
const receivables = buildLexicon(receivablesModel);

const parse = (text: string, lexicon: Lexicon = receivables) => parseQuestion(text, lexicon);

describe('aliases in the lexicon', () => {
  it('adds the declared names to a measure, lower-cased and word-split like its label', () => {
    expect(receivables.measures[0]).toEqual({
      field: 'ar_over60_usd',
      label: 'Overdue receivables',
      aliases: [
        'overdue receivables', 'ar_over60_usd', 'ar over60 usd', 'ar over 60', '60-day-plus receivables', '60 day plus receivables',
        'pastduebalance (usd)', 'past due balance (usd)', 'past due balance',
      ],
    });
    expect(receivables.measures[1]?.aliases).toEqual(['total receivables', 'ar_total_usd', 'ar total usd', 'ar']);
  });

  it('adds them to a dimension', () => {
    expect(receivables.dimensions[0]).toMatchObject({ field: 'customer', label: 'Customer', aliases: ['customer', 'account', 'debtor'] });
  });

  it('adds them to a time axis, which keeps its field and label', () => {
    const axis = receivables.axes[0] as NamedAxis;
    expect(axis).toMatchObject({ field: 'as_of', label: 'As of', kind: 'time', grain: 'day' });
    expect(axis.aliases).toEqual(['as of', 'as_of', 'snapshot', 'balance date']);
  });

  it('changes nothing for a field with no declared names', () => {
    const plain = buildLexicon(revenueByRegion);
    expect(plain.measures[0]?.aliases).toEqual(['revenue']);
    for (const axis of plain.axes) expect(axis).not.toHaveProperty('aliases');
    const empty = buildLexicon(makeModel([{ name: 'revenue', role: 'measure', aliases: [], values: [1] }]));
    expect(empty.measures[0]?.aliases).toEqual(['revenue']);
  });
});

describe('aliases in questions', () => {
  it.each([
    ['How much did overdue receivables change?', { tool: 'compare', measure: 'ar_over60_usd', matched: ['overdue receivables'] }],
    ['How much did AR over 60 change?', { tool: 'compare', measure: 'ar_over60_usd', matched: ['AR over 60'] }],
    ['Summarize 60-day-plus receivables', { tool: 'summary', measure: 'ar_over60_usd', matched: ['60-day-plus receivables'] }],
    ['Summarize past due balance', { tool: 'summary', measure: 'ar_over60_usd', matched: ['past due balance'] }],
    ['Summarize ar_over60_usd', { tool: 'summary', measure: 'ar_over60_usd', matched: ['ar_over60_usd'] }],
    ['Summarize AR', { tool: 'summary', measure: 'ar_total_usd', matched: ['AR'] }],
    ['Which accounts have the highest overdue receivables?', {
      tool: 'rank', measure: 'ar_over60_usd', groupBy: 'customer', order: 'desc', matched: ['accounts', 'highest', 'overdue receivables'],
    }],
    ['top 3 debtors by AR over 60', {
      tool: 'rank', measure: 'ar_over60_usd', groupBy: 'customer', order: 'desc', limit: 3, matched: ['top 3', 'debtors', 'AR over 60'],
    }],
    ['Which balance date had the highest overdue receivables?', { tool: 'summary', measure: 'ar_over60_usd', matched: ['overdue receivables'] }],
    ['Which snapshot had the highest overdue receivables?', { tool: 'summary', measure: 'ar_over60_usd', matched: ['overdue receivables'] }],
  ] as const)('%s', (text, expected) => {
    expect(parse(text)).toEqual({ kind: 'operation', ...expected });
  });

  it('binds a field from one distinctive word of a declared name', () => {
    expect(parse('How much did the overdue amount change?')).toMatchObject({ tool: 'compare', measure: 'ar_over60_usd' });
  });

  it('reads "account for" as the verb even when "account" names a field', () => {
    expect(parse('Which customers account for the rise in overdue receivables?')).toEqual({
      kind: 'operation', tool: 'contribution', measure: 'ar_over60_usd', groupBy: 'customer', matched: ['customers', 'overdue receivables'],
    });
    // In front of anything but a movement, "account" is the field.
    expect(parse('overdue receivables by account for September 30')).toMatchObject({
      tool: 'rank', measure: 'ar_over60_usd', groupBy: 'customer', slice: { as_of: '2026-09-30' },
    });
  });

  it('binds neither field when two fields answer to the same name, and says which', () => {
    const lexicon = buildLexicon(makeModel([
      { name: 'customer', role: 'dimension', values: ['Acme', 'Globex'] },
      { name: 'ar_over60_usd', role: 'measure', label: 'Overdue receivables', aliases: ['Receivables'], values: [1, 2] },
      { name: 'ar_total_usd', role: 'measure', label: 'Total receivables', aliases: ['receivables', 'balance'], values: [1, 2] },
      { name: 'credit_limit', role: 'measure', values: [1, 2] },
    ]));
    expect(parse('How much did receivables change?', lexicon)).toEqual({
      kind: 'operation', tool: 'compare', matched: [], ambiguous: [{ text: 'receivables', fields: ['ar_over60_usd', 'ar_total_usd'] }],
    });
    expect(parse('Which customers have the highest Receivables?', lexicon)).toEqual({
      kind: 'operation', tool: 'rank', groupBy: 'customer', order: 'desc', matched: ['customers', 'highest'],
      ambiguous: [{ text: 'Receivables', fields: ['ar_over60_usd', 'ar_total_usd'] }],
    });
    // The other names of each field still bind.
    expect(parse('Summarize overdue receivables', lexicon)).toMatchObject({ measure: 'ar_over60_usd' });
    expect(parse('Summarize balance', lexicon)).toMatchObject({ measure: 'ar_total_usd' });
    expect(parse('Summarize credit limit', lexicon)).not.toHaveProperty('ambiguous');
  });

  it('treats a name shared by a measure and a dimension the same way', () => {
    const lexicon = buildLexicon(makeModel([
      { name: 'plan', role: 'dimension', aliases: ['tier'], values: ['Basic', 'Pro'] },
      { name: 'seats', role: 'measure', aliases: ['Tier'], values: [1, 2] },
    ]));
    expect(parse('Summarize tier', lexicon)).toEqual({
      kind: 'operation', tool: 'summary', matched: [], ambiguous: [{ text: 'tier', fields: ['seats', 'plan'] }],
    });
    expect(parse('Summarize seats by plan', lexicon)).toMatchObject({ tool: 'rank', measure: 'seats', groupBy: 'plan' });
  });
});

describe('aliases and suggestions', () => {
  it('keeps writing the label', () => {
    const options = {
      measures: [{ field: 'ar_over60_usd', label: 'Overdue receivables' }], axes: [],
      groupBy: [{ field: 'customer', label: 'Customer' }], slices: [],
    };
    const suggestions = suggestQuestions(
      makeEligibility({
        compare: { defaults: { tool: 'compare', measure: 'ar_over60_usd', axis: 'as_of', prior: '2026-09-30', current: '2026-10-31' }, options },
        rank: { defaults: { tool: 'rank', measure: 'ar_over60_usd', by: 'customer', slice: { as_of: '2026-10-31' } }, options },
        summary: { defaults: { tool: 'summary', measure: 'ar_over60_usd' }, options },
      }),
      receivables,
    );
    expect(suggestions.map((item) => item.text)).toEqual([
      'How much did overdue receivables change from September 30 to October 31?',
      'Which customers have the most overdue receivables on October 31?',
      'Summarize overdue receivables',
    ]);
    for (const { text, request } of suggestions) {
      const intent = parse(text);
      expect(intent).toMatchObject({ kind: 'operation', tool: request.tool, measure: 'ar_over60_usd' });
      expect(intent).not.toHaveProperty('ambiguous');
      expect(intent).not.toHaveProperty('unbound');
    }
  });
});
