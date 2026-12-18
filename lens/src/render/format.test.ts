import { describe, expect, it } from 'vitest';
import type { FieldProfile, MetricRef } from '../types';
import { createFormatter } from './index';

const metric = (overrides: Partial<MetricRef>): MetricRef => ({
  field: 'm',
  label: 'Metric',
  unit: null,
  currency: null,
  isRate: false,
  aggregation: 'none',
  ...overrides,
});

const usd = metric({ label: 'Revenue', unit: 'USD', currency: 'USD', aggregation: 'sum' });
const tickets = metric({ label: 'Tickets', unit: 'tickets' });
const rate = metric({ label: 'Conversion', unit: '%', isRate: true });

const field = (overrides: Partial<FieldProfile>): FieldProfile => ({
  name: 'f',
  label: 'F',
  type: 'string',
  role: 'dimension',
  status: 'inferred',
  source: 'inferred',
  evidence: [],
  usable: true,
  hidden: false,
  counts: { valid: 1, missing: 0, invalid: 0, distinct: 1 },
  ...overrides,
});

const en = createFormatter('en-US');

describe('createFormatter: locale', () => {
  it('keeps a supported locale and canonicalizes it', () => {
    expect(createFormatter('de-de').locale).toBe('de-DE');
    expect(en.locale).toBe('en-US');
  });

  it('falls back to en-US when the locale is rejected or unsupported', () => {
    for (const locale of ['auto', 'not a locale', '', 'xx-YY']) {
      const formatter = createFormatter(locale);
      expect(formatter.locale, locale).toBe('en-US');
      expect(formatter.number('15000'), locale).toBe('15,000');
    }
  });
});

describe('Formatter.number', () => {
  it('groups digits and keeps the source precision', () => {
    expect(en.number('15000')).toBe('15,000');
    expect(en.number('1234.50')).toBe('1,234.50');
    expect(en.number('0')).toBe('0');
  });

  it('uses the real minus sign, and a plus only when asked', () => {
    expect(en.number('-0.125')).toBe('−0.125');
    expect(en.number('7', { signed: true })).toBe('+7');
    expect(en.number('7')).toBe('7');
    expect(en.number('-7', { signed: true })).toBe('−7');
    expect(en.number('0', { signed: true })).toBe('0');
    expect(en.number('-0.00')).toBe('0.00');
  });

  it('pads or rounds half-up to a fixed number of fraction digits', () => {
    expect(en.number('2', { fractionDigits: 1 })).toBe('2.0');
    expect(en.number('2.25', { fractionDigits: 1 })).toBe('2.3');
    expect(en.number('-2.25', { fractionDigits: 1 })).toBe('−2.3');
    expect(en.number('-0.04', { fractionDigits: 1 })).toBe('0.0');
    expect(en.number('999.5', { fractionDigits: 0 })).toBe('1,000');
  });

  it('prints every digit of a value no float could hold', () => {
    expect(en.number('12345678901234567890.123456789012345678')).toBe(
      '12,345,678,901,234,567,890.123456789012345678',
    );
  });

  it('follows the locale for grouping and the decimal separator', () => {
    const de = createFormatter('de-DE');
    expect(de.number('15000')).toBe('15.000');
    expect(de.number('-0.125')).toBe('−0,125');
    expect(createFormatter('en-IN').number('12000000')).toBe('1,20,00,000');
  });

  it('returns text that is not a decimal string unchanged', () => {
    expect(en.number('n/a')).toBe('n/a');
  });
});

describe('Formatter.measure', () => {
  it('formats a currency with Intl: no cents when whole, standard digits otherwise', () => {
    expect(en.measure('15000', usd)).toBe('$15,000');
    expect(en.measure('1234.5', usd)).toBe('$1,234.50');
    expect(en.measure('1234.00', usd)).toBe('$1,234');
    expect(en.measure('-20000', usd)).toBe('−$20,000');
    expect(en.measure('5000', usd, { signed: true })).toBe('+$5,000');
    expect(en.measure('1500', metric({ unit: 'JPY', currency: 'JPY' }))).toBe('¥1,500');
    expect(en.measure('12.5', metric({ unit: 'EUR', currency: 'EUR' }))).toBe('€12.50');
  });

  it('keeps more precision than the currency standard rather than rounding a source value', () => {
    expect(en.measure('0.125', usd)).toBe('$0.125');
  });

  it('places the currency the way the locale does', () => {
    expect(createFormatter('de-DE').measure('15000', usd)).toBe('15.000 $');
    expect(createFormatter('de-DE').measure('-1234.5', usd)).toBe('−1.234,50 $');
  });

  it('treats a currency symbol unit as a prefix', () => {
    for (const symbol of ['$', '€', '£', '¥']) {
      expect(en.measure('15000', metric({ unit: symbol }))).toBe(`${symbol}15,000`);
    }
    expect(en.measure('1234.5', metric({ unit: '$' }))).toBe('$1,234.50');
    expect(en.measure('-5', metric({ unit: '£' }))).toBe('−£5');
  });

  it('writes any other unit as a word after a space, and no unit as a bare number', () => {
    expect(en.measure('7', tickets)).toBe('7 tickets');
    expect(en.measure('1500', metric({ unit: 'kWh' }))).toBe('1,500 kWh');
    expect(en.measure('15000', metric({}))).toBe('15,000');
    expect(en.measure('7', metric({ unit: 'XYZ', currency: 'not-a-code' }))).toBe('7 XYZ');
  });

  it('shows a rate as a percentage with no space', () => {
    expect(en.measure('2.5', rate)).toBe('2.5%');
    expect(en.measure('2.25', rate)).toBe('2.25%');
    expect(createFormatter('de-DE').measure('2.5', rate)).toBe('2,5%');
  });

  it('does not print zeros only because the source wrote them', () => {
    expect(en.measure('2.0', rate)).toBe('2%');
    expect(en.measure('7.00', tickets)).toBe('7 tickets');
    expect(en.measure('7.50', tickets)).toBe('7.5 tickets');
    expect(en.measure('15000.00', metric({}))).toBe('15,000');
    expect(en.change('1.50', rate)).toBe('1.5 percentage points');
    expect(en.change('1.0', rate)).toBe('1 percentage point');
  });
});

describe('Formatter.change', () => {
  it('gives differences in the unit of the metric', () => {
    expect(en.change('15000', usd)).toBe('$15,000');
    expect(en.change('7', tickets)).toBe('7 tickets');
    expect(en.change('7', tickets, { signed: true })).toBe('+7 tickets');
    expect(en.change('-15000', usd, { signed: true })).toBe('−$15,000');
  });

  it('gives a difference between rates in percentage points', () => {
    expect(en.change('0.5', rate)).toBe('0.5 percentage points');
    expect(en.change('0.5', rate, { signed: true })).toBe('+0.5 percentage points');
    expect(en.change('-1.25', rate)).toBe('−1.25 percentage points');
    expect(en.change('1', rate)).toBe('1 percentage point');
  });
});

describe('Formatter.percent', () => {
  it('rounds to at most one decimal', () => {
    expect(en.percent('12.5')).toBe('12.5%');
    expect(en.percent('20')).toBe('20%');
    expect(en.percent('20.00')).toBe('20%');
    expect(en.percent('33.3333')).toBe('33.3%');
    expect(en.percent('66.6667')).toBe('66.7%');
    expect(en.percent('1250')).toBe('1,250%');
  });

  it('signs a relative change when asked', () => {
    expect(en.percent('-12.5')).toBe('−12.5%');
    expect(en.percent('20', { signed: true })).toBe('+20%');
    expect(en.percent('0', { signed: true })).toBe('0%');
  });

  it('does not print a real movement as zero', () => {
    expect(en.percent('0.04')).toBe('<0.1%');
    expect(en.percent('-0.04')).toBe('−<0.1%');
  });
});

describe('Formatter.timeKey', () => {
  it('formats canonical keys in the three styles', () => {
    expect(en.timeKey('2026-02', 'month', 'bare')).toBe('February');
    expect(en.timeKey('2026-02', 'month')).toBe('February 2026');
    expect(en.timeKey('2026-02', 'month', 'short')).toBe('Feb 2026');
    expect(en.timeKey('2026-03-02', 'day', 'bare')).toBe('March 2');
    expect(en.timeKey('2026-03-02', 'day', 'long')).toBe('March 2, 2026');
    expect(createFormatter('de-DE').timeKey('2026-03', 'month', 'bare')).toBe('März');
  });
});

describe('Formatter.cell', () => {
  it('shows a missing value as an em dash', () => {
    for (const raw of [null, undefined, '', '   ']) {
      expect(en.cell(raw, field({}))).toBe('—');
    }
  });

  it('shows strings and booleans as they are', () => {
    expect(en.cell('West', field({}))).toBe('West');
    expect(en.cell(true, field({ type: 'boolean' }))).toBe('true');
    expect(en.cell(2026, field({ type: 'number' }))).toBe('2026');
    expect(en.cell(94107, field({ type: 'number', role: 'id' }))).toBe('94107');
  });

  it('shows measures as numbers in the locale, with a currency sign but no unit word', () => {
    const revenueField = field({
      type: 'number',
      role: 'measure',
      measure: { unit: 'USD', currency: 'USD', isRate: false, aggregation: 'sum' },
    });
    const ticketsField = field({ type: 'number', role: 'measure', measure: { unit: 'tickets', isRate: false, aggregation: 'none' } });
    expect(en.cell(70000, revenueField)).toBe('$70,000');
    expect(en.cell('1234.50', revenueField)).toBe('$1,234.50');
    expect(en.cell(-5, revenueField)).toBe('−$5');
    expect(en.cell(1500, ticketsField)).toBe('1,500');
    expect(createFormatter('de-DE').cell(1500.5, ticketsField)).toBe('1.500,5');
    expect(en.cell(1500, field({ type: 'number', role: null }))).toBe('1,500');
    expect(en.cell('n/a', ticketsField)).toBe('n/a');
  });

  it('shows a rate the way answers show it, whatever its stored scale', () => {
    const fraction = field({
      type: 'number',
      role: 'measure',
      measure: { unit: '%', isRate: true, percentScale: 'fraction', aggregation: 'none' },
    });
    const percent = field({
      type: 'number',
      role: 'measure',
      measure: { unit: '%', isRate: true, percentScale: 'percent', aggregation: 'none' },
    });
    expect(en.cell(0.025, fraction)).toBe('2.5%');
    expect(en.cell(2.5, percent)).toBe('2.5%');
  });

  it('shows time values readably', () => {
    const month = field({ type: 'date', role: 'time', time: { format: 'YYYY-MM', grain: 'month' } });
    const day = field({ type: 'date', role: 'time', time: { format: 'DD/MM/YYYY', grain: 'day' } });
    expect(en.cell('2026-02', month)).toBe('Feb 2026');
    expect(en.cell('02/03/2026', day)).toBe('Mar 2, 2026');
    expect(en.cell('not a date', month)).toBe('not a date');
  });
});

describe('Formatter.sourceRef', () => {
  it('numbers rows from one', () => {
    expect(en.sourceRef({ kind: 'row', revision: 1, row: 2 })).toBe('Row 3');
  });

  it('uses the position the viewer sees when the ref carries one', () => {
    // Rows 2 and 4 of a table were analyzed: the snapshot holds them at 0 and 1.
    expect(en.sourceRef({ kind: 'row', revision: 1, row: 0, position: 2 })).toBe('Row 2');
    expect(en.sourceRef({ kind: 'row', revision: 1, row: 1, position: 4 })).toBe('Row 4');
    expect(en.sourceRef({ kind: 'row', revision: 1, row: 1, position: 2 })).toBe('Row 2');
  });

  it('falls back to the snapshot row when the position is not a row number', () => {
    for (const position of [0, -3, 1.5, Number.NaN]) {
      expect(en.sourceRef({ kind: 'row', revision: 1, row: 4, position }), String(position)).toBe('Row 5');
    }
  });

  it('names a chart point by series and category', () => {
    expect(
      en.sourceRef({ kind: 'point', revision: 1, row: 5, seriesIndex: 0, categoryIndex: 2, series: 'West', category: 'Mar' }),
    ).toBe('West · Mar');
    expect(en.sourceRef({ kind: 'point', revision: 1, row: 1, seriesIndex: 0, categoryIndex: 1, category: 'Feb' })).toBe('Feb');
    expect(en.sourceRef({ kind: 'point', revision: 1, row: 4, seriesIndex: 1, categoryIndex: 3 })).toBe('Series 2 · Point 4');
  });
});
