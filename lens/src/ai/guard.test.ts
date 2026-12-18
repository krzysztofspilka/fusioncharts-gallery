/**
 * The number guard on its own: which figures it reads out of a sentence, and which it lets
 * through against a set of claims.
 */
import { describe, expect, it } from 'vitest';
import { createFormatter } from '../render';
import type { Claim, MetricRef } from '../types';
import { allowClaim, emptyAllowed, figuresIn, guardReply, sentencesOf } from './guard';

const formatter = createFormatter('en-US');
const USD: MetricRef = { field: 'revenue', label: 'Revenue', unit: 'USD', currency: 'USD', isRate: false, aggregation: 'sum' };
const claim = (id: string, kind: Claim['kind'], value: string, unit: string | null, observations: string[] = ['2026-02', '2026-03']): Claim => ({
  id, kind, metric: 'revenue', unit, operation: 'compare', subject: null, value, observations, filters: {}, sources: [], revision: 1,
});

function allowedFor(claims: Claim[], masks: string[] = []) {
  const allowed = emptyAllowed();
  for (const item of claims) allowClaim(allowed, item, USD, formatter, masks);
  return allowed;
}

const COMPARE = [
  claim('prior', 'value', '120000', 'USD', ['2026-02']),
  claim('current', 'value', '105000', 'USD', ['2026-03']),
  claim('net', 'change', '-15000', 'USD'),
  claim('relative', 'relative-change', '-12.5', '%'),
];
const ENGINE = ['Revenue fell by $15,000 (−12.5%) from February 2026 to March 2026.'];

describe('reading figures', () => {
  it('reads money, percentages, plain numbers, multipliers and dates', () => {
    const tokens = figuresIn('Revenue fell $15,000 (−12.5%) to $1.2 million between 2 March 2026 and 2026-03-31, or 3 percentage points.', 'en-US');
    expect(tokens.map((token) => [token.kind, token.value ?? token.dates])).toEqual([
      ['date', [{ year: 2026, month: 3, day: 31 }]],
      ['date', [{ day: 2, month: 3, year: 2026 }]],
      ['number', '15000'],
      ['percent', '12.5'],
      ['number', '1200000'],
      ['percent', '3'],
    ]);
  });

  it('does not read digits inside names as figures', () => {
    expect(figuresIn('Store 12 and Q1 led; AR over 60 held.', 'en-US', ['Store 12', 'AR over 60'])).toEqual([]);
  });

  it('does not take "may" or "march" in lower case for months', () => {
    expect(figuresIn('Revenue may march on.', 'en-US')).toEqual([]);
  });

  it('splits sentences without breaking decimals or "e.g."', () => {
    expect(sentencesOf('Revenue fell 12.5%. It was e.g. lower in East.\n- Done!')).toEqual(['Revenue fell 12.5%.', 'It was e.g. lower in East.', 'Done!']);
  });
});

describe('guarding a reply', () => {
  const allowed = allowedFor(COMPARE);

  it('keeps a reply whose every figure is a claim, in any form Lens writes it', () => {
    const reply = 'Revenue fell by $15,000, or 12.5%, from February 2026 to March 2026. March closed at $105,000 against 120,000 in February.';
    const guarded = guardReply(reply, allowed, ENGINE, 'en-US');
    expect(guarded.corrected).toBe(false);
    expect(guarded.sentences.map((sentence) => sentence.source)).toEqual(['ai', 'ai']);
  });

  it('replaces an invented figure with the engine sentence (example from the README)', () => {
    const guarded = guardReply('Revenue fell by $16,000 in March. Spending was steady.', allowed, ENGINE, 'en-US');
    expect(guarded).toEqual({
      sentences: [{ text: ENGINE[0], source: 'lens' }, { text: 'Spending was steady.', source: 'ai' }],
      corrected: true,
      rejected: ['Revenue fell by $16,000 in March.'],
    });
  });

  it('rejects a wrong percentage, a rounded one, a sum the engine never computed, and a wrong date', () => {
    for (const bad of ['Revenue fell 15%.', 'Revenue fell 13%.', 'Together that is $225,000.', 'Revenue fell in January 2026.', 'Revenue fell on 3 March 2026.']) {
      expect(guardReply(bad, allowed, ENGINE, 'en-US').corrected, bad).toBe(true);
    }
  });

  it('rejects a change stated against its sign', () => {
    expect(guardReply('Revenue rose by $15,000.', allowed, ENGINE, 'en-US').corrected).toBe(true);
    expect(guardReply('Revenue dropped by $15,000.', allowed, ENGINE, 'en-US').corrected).toBe(false);
  });

  it('removes a failing sentence when no engine sentence is left, and keeps sentences without figures', () => {
    const guarded = guardReply('Revenue fell $1. Revenue fell $2. Ask me more.', allowed, ENGINE, 'en-US');
    expect(guarded.sentences).toEqual([{ text: ENGINE[0], source: 'lens' }, { text: 'Ask me more.', source: 'ai' }]);
    expect(guarded.rejected).toHaveLength(2);
  });

  it('lets nothing numeric through when nothing was computed', () => {
    const guarded = guardReply('Revenue was $105,000.', emptyAllowed(), [], 'en-US');
    expect(guarded.sentences).toEqual([]);
    expect(guarded.corrected).toBe(true);
  });

  it('reads the locale’s own separators', () => {
    const german = createFormatter('de-DE');
    const local = emptyAllowed();
    for (const item of COMPARE) allowClaim(local, item, USD, german, []);
    expect(guardReply('Der Umsatz fiel um 15.000 $ (−12,5 %).', local, [], 'de-DE').corrected).toBe(false);
    expect(guardReply('Der Umsatz fiel um 16.000 $.', local, [], 'de-DE').corrected).toBe(true);
  });
});
