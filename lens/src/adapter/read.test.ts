import { describe, expect, it } from 'vitest';
import type { ChartReading } from '../types';
import { createFakeFusionCharts, multiSeriesData, singleSeriesData } from './__fixtures__/fake-fusioncharts';
import { chartTypeOf, isSupportedChartType, readChart } from './index';

/** An unrendered chart: reading needs only `chartType()` and `getJSONData()`. */
function chartOf(type: string, dataSource: unknown): object {
  const FusionCharts = createFakeFusionCharts();
  return new FusionCharts({ type, dataFormat: 'json', dataSource });
}

function read(type: string, dataSource: unknown): ChartReading {
  return readChart(chartOf(type, dataSource));
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function codes(reading: ChartReading): string[] {
  return reading.diagnostics.map((diagnostic) => diagnostic.code);
}

describe('readChart: single series', () => {
  it.each(['line', 'column2d', 'bar2d'])('reads %s as { category, value } rows', (type) => {
    const reading = read(type, singleSeriesData());
    expect(reading.supported).toBe(true);
    expect(reading.chartType).toBe(type);
    expect(reading.reason).toBeUndefined();
    expect(reading.title).toBe('Weekly tickets');
    expect(reading.visibility).toBe('proven');
    expect(reading.rows).toEqual([
      { category: '2026-03-02', value: '35' },
      { category: '2026-03-09', value: '42' },
      { category: '2026-03-16', value: 39 },
    ]);
    expect(reading.points).toEqual([
      { seriesIndex: 0, categoryIndex: 0, category: '2026-03-02' },
      { seriesIndex: 0, categoryIndex: 1, category: '2026-03-09' },
      { seriesIndex: 0, categoryIndex: 2, category: '2026-03-16' },
    ]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('accepts a type alias in any case, as FusionCharts does', () => {
    expect(read('Column2D', singleSeriesData()).chartType).toBe('column2d');
  });

  it('keeps a missing value at its original index as null', () => {
    const reading = read('column2d', {
      chart: {},
      data: [{ label: 'A', value: 1 }, { label: 'B' }, { label: 'C', value: '' }, { label: 'D', value: null }, { label: 'E', value: 5 }],
    });
    expect(reading.rows.map((row) => row.value)).toEqual([1, null, null, null, 5]);
    expect(reading.points.map((point) => point.categoryIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('keeps separate locators for duplicate labels', () => {
    const reading = read('bar2d', {
      chart: {},
      data: [{ label: 'North', value: 1 }, { label: 'North', value: 2 }, { label: 'North', value: 3 }],
    });
    expect(reading.rows).toEqual([
      { category: 'North', value: 1 },
      { category: 'North', value: 2 },
      { category: 'North', value: 3 },
    ]);
    expect(reading.points.map((point) => point.categoryIndex)).toEqual([0, 1, 2]);
  });

  it('skips vertical lines without shifting the indexes of real points', () => {
    const reading = read('line', {
      chart: {},
      data: [
        { label: 'Jan', value: 1 },
        { vline: 'true', label: 'Launch' },
        { label: 'Feb', value: 2 },
        { vLine: '1' },
        { vline: true },
        { vline: 1 },
        { label: 'Mar', value: 3 },
      ],
    });
    expect(reading.rows).toEqual([
      { category: 'Jan', value: 1 },
      { category: 'Feb', value: 2 },
      { category: 'Mar', value: 3 },
    ]);
    expect(reading.points.map((point) => point.categoryIndex)).toEqual([0, 2, 6]);
  });

  it('refuses a vline flag that FusionCharts itself reads two ways', () => {
    const reading = read('column2d', { chart: {}, data: [{ label: 'A', value: 1 }, { label: 'B', vline: '0', value: 2 }] });
    expect(reading.supported).toBe(false);
    expect(reading.rows).toEqual([]);
    expect(codes(reading)).toEqual(['chart-vline-ambiguous']);
    expect(reading.reason).toContain('Entry 1');
  });

  it('reads only the plotted label and value', () => {
    const reading = read('column2d', {
      chart: { caption: 'Sales' },
      data: [
        { label: 'A', value: '10', displayValue: 'ten', toolText: '<b>ten</b>', link: 'n-https://example.com', color: '#ff0000' },
        { label: 'B', value: '20', displayvalue: 'twenty', tooltext: 'x', link: 'j-run()' },
      ],
      trendlines: [{ line: [{ startValue: '15', displayValue: 'Target' }] }],
      vtrendlines: [{ line: [{ startValue: '1', endValue: '2' }] }],
      annotations: { groups: [] },
    });
    expect(reading.rows).toEqual([
      { category: 'A', value: '10' },
      { category: 'B', value: '20' },
    ]);
    expect(reading.points).toEqual([
      { seriesIndex: 0, categoryIndex: 0, category: 'A' },
      { seriesIndex: 0, categoryIndex: 1, category: 'B' },
    ]);
    expect(JSON.stringify(reading)).not.toMatch(/ten|twenty|Target|example\.com|run\(\)/);
  });

  it('reads a point without a label as a null category', () => {
    const reading = read('column2d', { chart: {}, data: [{ value: 3 }, { label: '', value: 4 }, { label: 2026, value: 5 }] });
    expect(reading.rows).toEqual([
      { category: null, value: 3 },
      { category: null, value: 4 },
      { category: '2026', value: 5 },
    ]);
    expect(reading.points).toEqual([
      { seriesIndex: 0, categoryIndex: 0 },
      { seriesIndex: 0, categoryIndex: 1 },
      { seriesIndex: 0, categoryIndex: 2, category: '2026' },
    ]);
  });

  it('turns FusionCharts line breaks in labels and captions into spaces', () => {
    const reading = read('column2d', { chart: { caption: 'North{br}America' }, data: [{ label: 'First<br/>half', value: 1 }] });
    expect(reading.title).toBe('North America');
    expect(reading.rows[0].category).toBe('First half');
  });
});

describe('readChart: values', () => {
  const valuesOf = (values: unknown[], chart: Record<string, unknown> = {}): ChartReading =>
    read('column2d', { chart, data: values.map((value, index) => ({ label: `p${index}`, value })) });

  it('keeps numbers as numbers and canonical numeric strings as strings', () => {
    const reading = valuesOf([12, -3.5, 0, '12', '-3.50', '0.25', '1234.50']);
    expect(reading.rows.map((row) => row.value)).toEqual([12, -3.5, 0, '12', '-3.50', '0.25', '1234.50']);
    expect(reading.diagnostics).toEqual([]);
  });

  it('reads an empty string, null and a missing value as null without a warning', () => {
    const reading = valuesOf(['', null, undefined, '   ']);
    expect(reading.rows.map((row) => row.value)).toEqual([null, null, null, null]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('reads other spellings of a number as the number FusionCharts plots', () => {
    const reading = valuesOf([' 7 ', '1e2', '+5', '.5', '007']);
    expect(reading.rows.map((row) => row.value)).toEqual([7, 100, 5, 0.5, 7]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('reads text that only starts with a number as FusionCharts plots it, and says so', () => {
    const reading = valuesOf(['12px', '1,234', 8]);
    expect(reading.rows.map((row) => row.value)).toEqual([12, 1, 8]);
    expect(codes(reading)).toEqual(['chart-value-leading-number']);
    expect(reading.diagnostics[0].message).toContain('2 of 3');
    expect(reading.diagnostics[0].severity).toBe('warning');
  });

  it('reads what FusionCharts cannot plot as null, and says so', () => {
    const reading = valuesOf(['abc', true, { amount: 1 }, [1], Number.NaN, Number.POSITIVE_INFINITY, 4]);
    expect(reading.rows.map((row) => row.value)).toEqual([null, null, null, null, null, null, 4]);
    expect(codes(reading)).toEqual(['chart-value-not-numeric']);
    expect(reading.diagnostics[0].message).toContain('6 of 7');
  });

  it("applies the chart's input separators before deciding what a value is", () => {
    const reading = valuesOf(['1.234,50', '2.000', '7'], { inThousandSeparator: '.', inDecimalSeparator: ',' });
    expect(reading.rows.map((row) => row.value)).toEqual(['1234.50', '2000', '7']);
    expect(reading.diagnostics).toEqual([]);
  });
});

describe('readChart: multi-series', () => {
  it.each(['msline', 'mscolumn2d', 'msbar2d'])('reads %s as { category, series, value } rows', (type) => {
    const reading = read(type, multiSeriesData());
    expect(reading.supported).toBe(true);
    expect(reading.chartType).toBe(type);
    expect(reading.title).toBe('Revenue by region');
    expect(reading.visibility).toBe('proven');
    expect(reading.rows).toEqual([
      { category: 'Q1', series: 'North', value: '100' },
      { category: 'Q2', series: 'North', value: '120' },
      { category: 'Q3', series: 'North', value: '90' },
      { category: 'Q1', series: 'South', value: '80' },
      { category: 'Q2', series: 'South', value: '70' },
      { category: 'Q3', series: 'South', value: '95' },
    ]);
    expect(reading.points).toEqual([
      { seriesIndex: 0, categoryIndex: 0, series: 'North', category: 'Q1' },
      { seriesIndex: 0, categoryIndex: 1, series: 'North', category: 'Q2' },
      { seriesIndex: 0, categoryIndex: 2, series: 'North', category: 'Q3' },
      { seriesIndex: 1, categoryIndex: 0, series: 'South', category: 'Q1' },
      { seriesIndex: 1, categoryIndex: 1, series: 'South', category: 'Q2' },
      { seriesIndex: 1, categoryIndex: 2, series: 'South', category: 'Q3' },
    ]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('keeps a missing value at its original index as null', () => {
    const reading = read('mscolumn2d', {
      chart: {},
      categories: [{ category: [{ label: 'Q1' }, { label: 'Q2' }, { label: 'Q3' }] }],
      dataset: [
        { seriesname: 'A', data: [{ value: 1 }, {}, { value: 3 }] },
        { seriesname: 'B', data: [{ value: 4 }, { value: '' }] },
        { seriesname: 'C' },
      ],
    });
    expect(reading.rows.map((row) => [row.series, row.category, row.value])).toEqual([
      ['A', 'Q1', 1], ['A', 'Q2', null], ['A', 'Q3', 3],
      ['B', 'Q1', 4], ['B', 'Q2', null], ['B', 'Q3', null],
      ['C', 'Q1', null], ['C', 'Q2', null], ['C', 'Q3', null],
    ]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('keeps separate locators for duplicate category and series labels', () => {
    const reading = read('msbar2d', {
      chart: {},
      categories: [{ category: [{ label: 'North' }, { label: 'North' }] }],
      dataset: [
        { seriesname: 'Plan', data: [{ value: 1 }, { value: 2 }] },
        { seriesname: 'Plan', data: [{ value: 3 }, { value: 4 }] },
      ],
    });
    expect(reading.rows.every((row) => row.category === 'North' && row.series === 'Plan')).toBe(true);
    expect(reading.points.map((point) => [point.seriesIndex, point.categoryIndex])).toEqual([[0, 0], [0, 1], [1, 0], [1, 1]]);
    expect(reading.rows.map((row) => row.value)).toEqual([1, 2, 3, 4]);
  });

  it('skips vertical lines: values follow the remaining categories, locators keep the source index', () => {
    const reading = read('msline', {
      chart: {},
      categories: [{ category: [{ label: 'Jan' }, { vLine: 'true', label: 'Launch' }, { label: 'Feb' }, { vline: '1' }, { label: 'Mar' }] }],
      dataset: [{ seriesname: 'A', data: [{ value: 10 }, { value: 20 }, { value: 30 }] }],
    });
    expect(reading.rows).toEqual([
      { category: 'Jan', series: 'A', value: 10 },
      { category: 'Feb', series: 'A', value: 20 },
      { category: 'Mar', series: 'A', value: 30 },
    ]);
    expect(reading.points.map((point) => point.categoryIndex)).toEqual([0, 2, 4]);
    expect(JSON.stringify(reading)).not.toContain('Launch');
  });

  it('does not read values beyond the last category, which FusionCharts does not plot', () => {
    const reading = read('mscolumn2d', {
      chart: {},
      categories: [{ category: [{ label: 'Q1' }] }],
      dataset: [{ seriesname: 'A', data: [{ value: 1 }, { value: 2 }, { value: 3 }] }],
    });
    expect(reading.rows).toEqual([{ category: 'Q1', series: 'A', value: 1 }]);
    expect(codes(reading)).toEqual(['chart-values-beyond-categories']);
    expect(reading.diagnostics[0].message).toContain('2 values');
  });

  it('names an unnamed series by its position', () => {
    const reading = read('mscolumn2d', {
      chart: {},
      categories: [{ category: [{ label: 'Q1' }] }],
      dataset: [{ data: [{ value: 1 }] }, { seriesname: '', data: [{ value: 2 }] }],
    });
    expect(reading.rows.map((row) => row.series)).toEqual(['Series 1', 'Series 2']);
    expect(reading.points.map((point) => point.series)).toEqual(['Series 1', 'Series 2']);
  });

  it('reads only the plotted label and value', () => {
    const reading = read('mscolumn2d', {
      chart: {},
      categories: [{ category: [{ label: 'Q1', toolText: 'first quarter', link: 'n-https://example.com' }] }],
      dataset: [{ seriesname: 'A', color: '#00f', data: [{ value: 1, displayValue: 'one', toolText: 'tip', link: 'j-go()' }] }],
      trendlines: [{ line: [{ startValue: '5', displayValue: 'Target' }] }],
    });
    expect(reading.rows).toEqual([{ category: 'Q1', series: 'A', value: 1 }]);
    expect(JSON.stringify(reading)).not.toMatch(/first quarter|example\.com|one|tip|go\(\)|Target|#00f/);
  });

  it('excludes a series the chart data declares hidden', () => {
    const reading = read('mscolumn2d', {
      chart: {},
      categories: [{ category: [{ label: 'Q1' }] }],
      dataset: [
        { seriesname: 'Shown', data: [{ value: 1 }] },
        { seriesname: 'Off', visible: '0', data: [{ value: 2 }] },
        { seriesname: 'Later', initiallyHidden: '1', data: [{ value: 3 }] },
        { seriesname: 'On', visible: '1', initiallyHidden: '1', data: [{ value: 4 }] },
      ],
    });
    expect(reading.visibility).toBe('proven');
    expect(reading.rows).toEqual([
      { category: 'Q1', series: 'Shown', value: 1 },
      { category: 'Q1', series: 'On', value: 4 },
    ]);
    expect(reading.points.map((point) => point.seriesIndex)).toEqual([0, 3]);
    expect(codes(reading)).toEqual(['chart-series-hidden']);
    expect(reading.diagnostics[0].message).toContain('Off, Later');
  });
});

describe('readChart: hints', () => {
  it('labels the measure from the y-axis name and the category from the x-axis name', () => {
    const { hints } = read('column2d', singleSeriesData());
    expect(hints).toEqual({
      category: { label: 'Week' },
      value: { role: 'measure', type: 'number', label: 'Tickets' },
    });
  });

  it('falls back to the caption, then to plain names', () => {
    expect(read('column2d', { chart: { caption: 'Open tickets' }, data: [] }).hints).toEqual({
      category: { label: 'Category' },
      value: { role: 'measure', type: 'number', label: 'Open tickets' },
    });
    expect(read('column2d', { chart: {}, data: [] }).hints).toEqual({
      category: { label: 'Category' },
      value: { role: 'measure', type: 'number', label: 'Value' },
    });
    expect(read('column2d', { data: [] }).hints.value.label).toBe('Value');
  });

  it('adds a series dimension for multi-series charts only', () => {
    const { hints } = read('mscolumn2d', multiSeriesData());
    expect(Object.keys(hints)).toEqual(['category', 'series', 'value']);
    expect(hints.series).toEqual({ role: 'dimension', label: 'Series' });
    expect(hints.category).toEqual({ label: 'Quarter' });
  });

  it.each(['$', '€', '£', '¥'])('turns the currency symbol %s in numberPrefix into the unit', (symbol) => {
    const { hints } = read('column2d', singleSeriesData({ numberPrefix: symbol }));
    expect(hints.value).toEqual({ role: 'measure', type: 'number', label: 'Tickets', unit: symbol });
  });

  it('ignores a numberPrefix that is not a single currency symbol', () => {
    expect(read('column2d', singleSeriesData({ numberPrefix: 'US$' })).hints.value.unit).toBeUndefined();
    expect(read('column2d', singleSeriesData({ numberPrefix: '#' })).hints.value.unit).toBeUndefined();
    expect(read('column2d', singleSeriesData({ numberPrefix: 5 })).hints.value.unit).toBeUndefined();
  });

  it('turns a "%" numberSuffix into a percent unit with percent scale', () => {
    const { hints } = read('line', singleSeriesData({ numberSuffix: '%' }));
    expect(hints.value).toEqual({ role: 'measure', type: 'number', label: 'Tickets', unit: '%', percentScale: 'percent' });
    expect(read('line', singleSeriesData({ numberSuffix: ' pts' })).hints.value.unit).toBeUndefined();
  });
});

describe('readChart: unsupported charts', () => {
  it.each(['pie2d', 'stackedcolumn2d', 'area2d', 'scrollline2d', 'timeseries', 'mscombi2d'])(
    'reports %s as unsupported with a reason and no rows',
    (type) => {
      const reading = read(type, multiSeriesData());
      expect(reading.supported).toBe(false);
      expect(reading.chartType).toBe(type);
      expect(reading.reason).toContain(`"${type}"`);
      expect(reading.rows).toEqual([]);
      expect(reading.points).toEqual([]);
      expect(reading.hints).toEqual({});
      expect(reading.visibility).toBe('unknown');
      expect(reading.title).toBe('Revenue by region');
      expect(reading.diagnostics).toEqual([
        { code: 'unsupported-chart-type', severity: 'info', message: reading.reason },
      ]);
    },
  );

  it('reports a disposed chart without throwing', () => {
    const FusionCharts = createFakeFusionCharts();
    const chart = new FusionCharts({ type: 'column2d', dataSource: singleSeriesData() });
    chart.dispose();
    expect(() => chart.chartType()).toThrow();
    const reading = readChart(chart);
    expect(reading.supported).toBe(false);
    expect(codes(reading)).toEqual(['chart-disposed']);
    expect(reading.rows).toEqual([]);
  });

  it.each([
    ['null', null],
    ['a string', 'chart'],
    ['a number', 7],
    ['an empty object', {}],
    ['a function', () => undefined],
    ['an object whose methods throw', { chartType: () => { throw new Error('no'); }, getJSONData: () => { throw new Error('no'); } }],
    ['an object with throwing getters', Object.defineProperty({}, 'disposed', { get: () => { throw new Error('no'); } })],
  ])('reports %s as unsupported without throwing', (_name, value) => {
    const reading = readChart(value as object);
    expect(reading.supported).toBe(false);
    expect(typeof reading.reason).toBe('string');
    expect(reading.rows).toEqual([]);
    expect(reading.title).toBe('Chart');
  });
});

describe('chartTypeOf and isSupportedChartType', () => {
  it('give the lower-case type alias and whether readChart supports it', () => {
    expect(chartTypeOf(chartOf('MSColumn2D', multiSeriesData()))).toBe('mscolumn2d');
    expect(chartTypeOf(chartOf('pie2d', singleSeriesData()))).toBe('pie2d');
    for (const type of ['line', 'column2d', 'bar2d', 'msline', 'mscolumn2d', 'msbar2d']) {
      expect(isSupportedChartType(type)).toBe(true);
    }
    for (const type of ['pie2d', 'area2d', 'stackedcolumn2d', 'MSColumn2D', '']) {
      expect(isSupportedChartType(type)).toBe(false);
    }
  });

  it('give "" instead of throwing for anything that is not a readable chart', () => {
    const FusionCharts = createFakeFusionCharts();
    const disposed = new FusionCharts({ type: 'line', dataSource: singleSeriesData() });
    disposed.dispose();
    const values: unknown[] = [disposed, null, undefined, 7, 'line', {}, { chartType: 'line' }, { chartType: () => 5 }, { chartType: () => { throw new Error('no'); } }];
    for (const value of values) {
      expect(chartTypeOf(value as object)).toBe('');
    }
  });
});

describe('readChart: malformed data never throws', () => {
  const chartLike = (type: string, json: unknown): object => ({ chartType: () => type, getJSONData: () => json });

  it.each([
    ['null', null],
    ['a string', '{"chart":{}}'],
    ['an array', []],
    ['a number', 3],
  ])('reports JSON data that is %s as unreadable', (_name, json) => {
    const reading = readChart(chartLike('column2d', json));
    expect(reading.supported).toBe(false);
    expect(codes(reading)).toEqual(['chart-data-unreadable']);
  });

  it.each([
    ['missing', {}],
    ['a string', { data: 'A,1' }],
    ['an object', { data: { label: 'A', value: 1 } }],
    ['null', { data: null }],
  ])('reports a single-series chart whose "data" is %s', (_name, json) => {
    const reading = readChart(chartLike('column2d', json));
    expect(reading.supported).toBe(false);
    expect(codes(reading)).toEqual(['chart-data-not-standard']);
    expect(reading.reason).toContain('"data"');
  });

  it.each([
    ['no dataset', { categories: [{ category: [{ label: 'Q1' }] }] }, '"dataset"'],
    ['a dataset that is not an array', { categories: [{ category: [] }], dataset: {} }, '"dataset"'],
    ['no categories', { dataset: [{ data: [{ value: 1 }] }] }, 'categories[0].category'],
    ['categories that are not an array', { categories: 'Q1', dataset: [] }, 'categories[0].category'],
    ['an empty categories array', { categories: [], dataset: [] }, 'categories[0].category'],
    ['a category list that is not an array', { categories: [{ category: 'Q1' }], dataset: [] }, 'categories[0].category'],
  ])('reports a multi-series chart with %s', (_name, json, mention) => {
    const reading = readChart(chartLike('mscolumn2d', json));
    expect(reading.supported).toBe(false);
    expect(codes(reading)).toEqual(['chart-data-not-standard']);
    expect(reading.reason).toContain(mention);
  });

  it('reads single-series entries of the wrong type as points without label or value', () => {
    const reading = readChart(chartLike('line', { chart: 'not an object', data: [null, 5, 'x', [1], { label: 'A', value: 2 }] }));
    expect(reading.supported).toBe(true);
    expect(reading.rows).toEqual([
      { category: null, value: null },
      { category: null, value: null },
      { category: null, value: null },
      { category: null, value: null },
      { category: 'A', value: 2 },
    ]);
    expect(reading.points.map((point) => point.categoryIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(codes(reading)).toEqual(['chart-entry-not-object']);
    expect(reading.title).toBe('Chart');
  });

  it('reads multi-series entries of the wrong type without losing alignment', () => {
    const reading = readChart(
      chartLike('mscolumn2d', {
        chart: null,
        categories: [{ category: [null, { label: 'Q2' }, 'Q3'] }, 'ignored'],
        dataset: [null, 'x', { seriesname: 'A', data: [{ value: 1 }, 7, null] }, { seriesname: 'B', data: 'none' }],
      }),
    );
    expect(reading.supported).toBe(true);
    expect(reading.rows).toEqual([
      { category: null, series: 'A', value: 1 },
      { category: 'Q2', series: 'A', value: null },
      { category: null, series: 'A', value: null },
      { category: null, series: 'B', value: null },
      { category: 'Q2', series: 'B', value: null },
      { category: null, series: 'B', value: null },
    ]);
    expect(reading.points.map((point) => [point.seriesIndex, point.categoryIndex])).toEqual([
      [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2],
    ]);
    expect(codes(reading)).toEqual(['chart-series-not-object', 'chart-value-not-numeric']);
  });

  it('reads empty arrays as a supported chart with no rows', () => {
    expect(readChart(chartLike('bar2d', { data: [] }))).toMatchObject({ supported: true, rows: [], points: [], visibility: 'proven' });
    expect(readChart(chartLike('msbar2d', { categories: [{ category: [] }], dataset: [] }))).toMatchObject({
      supported: true,
      rows: [],
      points: [],
    });
  });

  it('finds attributes whatever their letter case', () => {
    const reading = readChart(
      chartLike('mscolumn2d', {
        Chart: { Caption: 'Mixed', YAxisName: 'Units', XAXISNAME: 'Month', NumberSuffix: '%' },
        Categories: [{ Category: [{ Label: 'Jan' }, { VLine: '1' }, { LABEL: 'Feb' }] }],
        DataSet: [{ SeriesName: 'A', Data: [{ Value: '1' }, { VALUE: 2 }] }, { SeriesName: 'B', Visible: '0', Data: [{ Value: 9 }] }],
      }),
    );
    expect(reading.title).toBe('Mixed');
    expect(reading.rows).toEqual([
      { category: 'Jan', series: 'A', value: '1' },
      { category: 'Feb', series: 'A', value: 2 },
    ]);
    expect(reading.hints.value).toEqual({ role: 'measure', type: 'number', label: 'Units', unit: '%', percentScale: 'percent' });
    expect(reading.hints.category).toEqual({ label: 'Month' });
  });
});

describe('readChart: the host chart is never modified', () => {
  it('only reads from the data object FusionCharts hands out', () => {
    const FusionCharts = createFakeFusionCharts();
    const single = new FusionCharts({ type: 'line', dataSource: singleSeriesData({ numberPrefix: '$' }) });
    const multi = new FusionCharts({ type: 'mscolumn2d', dataSource: multiSeriesData() });
    for (const chart of [single, multi]) {
      // getJSONData() returns the chart's own live object: freezing it makes any write throw.
      const live = deepFreeze(chart.getJSONData());
      const before = JSON.stringify(live);
      const optionsBefore = JSON.stringify(chart.options);
      const reading = readChart(chart);
      expect(reading.supported).toBe(true);
      expect(JSON.stringify(chart.getJSONData())).toBe(before);
      expect(chart.getJSONData()).toBe(live);
      expect(JSON.stringify(chart.options)).toBe(optionsBefore);
      expect(chart.listenerCount()).toBe(0);
    }
    expect(FusionCharts.listenerCount()).toBe(0);
    expect(FusionCharts.log.filter((entry) => !/^(dataupdated|initialized)@/.test(entry))).toEqual([]);
  });

  it('returns rows that do not alias the chart data', () => {
    const FusionCharts = createFakeFusionCharts();
    const chart = new FusionCharts({ type: 'column2d', dataSource: singleSeriesData() });
    const reading = readChart(chart);
    (reading.rows as Record<string, unknown>[])[0].value = 'changed';
    reading.points[0].categoryIndex = 99;
    expect(readChart(chart).rows[0]).toEqual({ category: '2026-03-02', value: '35' });
    expect(readChart(chart).points[0].categoryIndex).toBe(0);
  });
});
