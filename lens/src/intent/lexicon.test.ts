import { describe, expect, it } from 'vitest';
import { buildLexicon, MAX_CATEGORY_KEYS, MAX_DIMENSION_VALUES, parseQuestion } from './index';
import {
  chartRows, conversionMonths, conversionSeries, dailyOrders, makeModel, queueNames, queueSnapshot, revenueByRegion, twoYears,
} from './__fixtures__/models';

describe('buildLexicon', () => {
  it('lists measures, dimensions and axes of the acceptance fixture', () => {
    const lexicon = buildLexicon(revenueByRegion);
    expect(lexicon.measures).toEqual([{ field: 'revenue', label: 'Revenue', aliases: ['revenue'] }]);
    expect(lexicon.dimensions).toEqual([{ field: 'region', label: 'Region', aliases: ['region'], values: ['West', 'East'] }]);
    expect(lexicon.axes).toEqual([
      {
        field: 'month', label: 'Month', kind: 'time', grain: 'month',
        keys: [
          { key: '2026-02', aliases: ['feb', 'february', 'feb 2026', 'february 2026', '2026-02'] },
          { key: '2026-03', aliases: ['mar', 'march', 'mar 2026', 'march 2026', '2026-03'] },
        ],
      },
      {
        field: 'region', label: 'Region', kind: 'category',
        keys: [{ key: 'West', aliases: ['west'] }, { key: 'East', aliases: ['east'] }],
      },
    ]);
  });

  it('aliases a field to its label, its name and their word-split lower-case forms', () => {
    const queue = buildLexicon(queueSnapshot);
    expect(queue.measures[0]?.aliases).toEqual(['open tickets', 'open_tickets']);
    const two = buildLexicon(twoYears);
    expect(two.measures.map((item) => item.aliases)).toEqual([
      ['net revenue', 'net_revenue'],
      ['gross margin', 'gross_margin'],
    ]);
    const product = two.dimensions.find((item) => item.field === 'productLine');
    expect(product?.aliases).toEqual(['product line', 'productline']);
    const chart = buildLexicon(chartRows);
    expect(chart.measures[0]?.aliases).toEqual(['net sales (usd)', 'value', 'net sales']);
  });

  it('keeps only usable, non-hidden measures, dimensions and time fields', () => {
    const lexicon = buildLexicon(twoYears);
    expect(lexicon.measures.map((item) => item.field)).toEqual(['net_revenue', 'gross_margin']);
    expect(lexicon.dimensions.map((item) => item.field)).toEqual(['sales_region', 'productLine']);
    expect(lexicon.axes.map((item) => `${item.kind}:${item.field}`)).toEqual([
      'time:month', 'category:sales_region', 'category:productLine',
    ]);
    const everything = JSON.stringify(lexicon);
    for (const leaked of ['account_id', 'owner_email', 'example.test', 'notes', 'internal']) {
      expect(everything).not.toContain(leaked);
    }
  });

  it('lists distinct non-missing dimension values in first-seen order', () => {
    const lexicon = buildLexicon(twoYears);
    expect(lexicon.dimensions.find((item) => item.field === 'productLine')?.values).toEqual(['Hardware', 'Services']);
    const blanks = buildLexicon(makeModel([
      { name: 'team', role: 'dimension', values: ['B', null, '', '  ', 'A', 'B'] },
      { name: 'score', role: 'measure', values: [1, 2, 3, 4, 5, 6] },
    ]));
    expect(blanks.dimensions[0]?.values).toEqual(['B', 'A']);
  });

  it(`caps dimension values at ${MAX_DIMENSION_VALUES} and category keys at ${MAX_CATEGORY_KEYS}`, () => {
    const values = Array.from({ length: 2500 }, (_, index) => `customer ${index}`);
    const lexicon = buildLexicon(makeModel([
      { name: 'customer', role: 'dimension', values: [...values, ...values] },
      { name: 'spend', role: 'measure', values: [...values, ...values].map((_, index) => index) },
    ]));
    // The values listed are the first seen; the axis keeps the latest labels, which a sequence is compared on.
    expect(lexicon.dimensions[0]?.values).toHaveLength(MAX_DIMENSION_VALUES);
    expect(lexicon.dimensions[0]?.values[0]).toBe('customer 0');
    const keys = lexicon.axes[0]?.keys.map((item) => item.key) ?? [];
    expect(keys).toHaveLength(MAX_CATEGORY_KEYS);
    expect(keys[0]).toBe('customer 500');
    expect(keys[keys.length - 1]).toBe('customer 2499');
    expect(parseQuestion('customer 2498 vs customer 2499', lexicon)).toMatchObject({
      tool: 'compare', axis: 'customer', prior: 'customer 2498', current: 'customer 2499',
    });
    expect(parseQuestion('spend for customer 7', lexicon)).toMatchObject({ tool: 'summary', measure: 'spend', slice: { customer: 'customer 7' } });
  });

  it('orders time keys chronologically whatever the row order', () => {
    const lexicon = buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-03', '2025-12', '2026-01', '2025-12', null] },
      { name: 'revenue', role: 'measure', values: [1, 2, 3, 4, 5] },
    ]));
    expect(lexicon.axes[0]?.keys.map((item) => item.key)).toEqual(['2025-12', '2026-01', '2026-03']);
  });

  it('gives day keys the forms a viewer types', () => {
    const lexicon = buildLexicon(dailyOrders);
    const axis = lexicon.axes[0];
    expect(axis).toMatchObject({ field: 'date', kind: 'time', grain: 'day' });
    const march2 = axis?.keys.find((item) => item.key === '2026-03-02');
    expect(march2?.aliases).toEqual(expect.arrayContaining(['mar 2', 'march 2', '2 march', 'march 2 2026', '2026-03-02']));
    for (const alias of march2?.aliases ?? []) expect(alias).toBe(alias.toLowerCase());
  });

  it('gives every key the forms without a year, and leaves it to the parser to tell them apart', () => {
    const axis = buildLexicon(twoYears).axes[0];
    const aliases = Object.fromEntries((axis?.keys ?? []).map((item) => [item.key, item.aliases]));
    expect(aliases['2025-02']).toEqual(['feb', 'february', 'feb 2025', 'february 2025', '2025-02']);
    expect(aliases['2026-02']).toEqual(['feb', 'february', 'feb 2026', 'february 2026', '2026-02']);
    const series = buildLexicon(conversionSeries).axes[0];
    expect(series?.keys.map((item) => item.key)).toEqual(conversionMonths);
    expect(series?.keys.every((item) => item.aliases.length === 5)).toBe(true);
  });

  it('knows "sept" and writes May once', () => {
    const axis = buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-05', '2026-09'] },
      { name: 'revenue', role: 'measure', values: [1, 2] },
    ])).axes[0];
    expect(axis?.keys[0]?.aliases).toEqual(['may', 'may 2026', '2026-05']);
    expect(axis?.keys[1]?.aliases).toEqual(['sep', 'september', 'sept', 'sep 2026', 'september 2026', 'sept 2026', '2026-09']);
  });

  it('aliases category keys to their lower-cased label, and month labels to both spellings', () => {
    const queue = buildLexicon(queueSnapshot);
    expect(queue.axes).toEqual([
      { field: 'queue', label: 'Queue', kind: 'category', keys: queueNames.map((name) => ({ key: name, aliases: [name.toLowerCase()] })) },
    ]);
    const chart = buildLexicon(chartRows);
    expect(chart.axes[0]?.keys).toEqual([
      { key: 'Jan', aliases: ['jan', 'january'] },
      { key: 'Feb', aliases: ['feb', 'february'] },
      { key: 'Mar', aliases: ['mar', 'march'] },
    ]);
  });

  it('handles instants and an empty model', () => {
    const instants = buildLexicon(makeModel([
      { name: 'at', role: 'time', format: 'iso-instant', values: ['2026-02-14T09:30:00Z', '2026-02-14T10:30:00+01:00'] },
      { name: 'load', role: 'measure', values: [1, 2] },
    ]));
    expect(instants.axes[0]).toMatchObject({ kind: 'time', grain: 'instant' });
    expect(instants.axes[0]?.keys.map((item) => item.key)).toEqual(['2026-02-14T09:30:00.000Z']);
    expect(instants.axes[0]?.keys[0]?.aliases[0]).toBe('2026-02-14t09:30:00.000z');
    expect(buildLexicon(makeModel([]))).toEqual({ measures: [], dimensions: [], axes: [] });
  });

  it('is a pure function of the model', () => {
    const before = JSON.stringify(revenueByRegion, (_key, value: unknown) => (typeof value === 'bigint' ? String(value) : value));
    expect(buildLexicon(revenueByRegion)).toEqual(buildLexicon(revenueByRegion));
    expect(JSON.stringify(revenueByRegion, (_key, value: unknown) => (typeof value === 'bigint' ? String(value) : value))).toBe(before);
  });
});
