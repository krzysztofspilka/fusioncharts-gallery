/**
 * Lens-owned charts, two defects from the site review.
 *
 *   Narrow lines printed their value labels and x-axis labels over each other (390 px).
 *   The labels are now fitted to the width the chart is drawn at, in FusionCharts' own
 *   attributes: values only where the plot has room for them; x labels on one line, on
 *   two (`labelDisplay: 'wrap'`), or every n-th one (`labelStep`). A bar keeps room after
 *   its longest bar for the value (`yAxisMaxValue`), so FusionCharts never sets it inside.
 *
 *   A chart value read "1,234.5" where the sentence said "$1,234.50". The chart now writes
 *   its numbers as the formatter does: the same fraction digits for the unit on every value
 *   (`decimals`, `forceDecimals`), each mark's text as the sentence has it (`displayValue`),
 *   the currency sign or percent sign the sentence uses, and the locale's separators.
 *
 * Checked in headless Chrome at 390, 768 and 1280 px (no two labels intersect); see the QA notes.
 */
import { describe, expect, it } from 'vitest';
import { buildOwnedChart, chartLayout, niceCeiling } from '../src/adapter/owned';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, answer, interpret, ownedChartData } from '../src/engine';
import { createFormatter } from '../src/render';
import type { DatasetOptions, OwnedChartData } from '../src/types';
import { TOOL_NAMES } from '../src/types';

const chartOf = (config: Record<string, unknown>) => (config.dataSource as { chart: Record<string, string>; data: Record<string, unknown>[] });

const WEEKS: OwnedChartData = {
  kind: 'line',
  title: 'Open tickets by week',
  categoryLabel: 'Week',
  measureLabel: 'Open tickets',
  points: ['Sep 7, 2026', 'Sep 14, 2026', 'Sep 21, 2026', 'Sep 28, 2026', 'Oct 5, 2026', 'Oct 12, 2026', 'Oct 19, 2026', 'Oct 26, 2026'].map((label, index) => ({
    label,
    value: 1284 - index * 17,
    display: (1284 - index * 17).toLocaleString('en-US'),
  })),
};

const MONTHS_MONEY: OwnedChartData = {
  kind: 'line',
  title: 'Net revenue by month',
  categoryLabel: 'Month',
  measureLabel: 'Net revenue',
  points: [
    ['May 2026', 412880, '$412,880.00'], ['Jun 2026', 436120.5, '$436,120.50'], ['Jul 2026', 429310, '$429,310.00'],
    ['Aug 2026', 451975.25, '$451,975.25'], ['Sep 2026', 468402, '$468,402.00'], ['Oct 2026', 459880.75, '$459,880.75'],
  ].map(([label, value, display]) => ({ label: label as string, value: value as number, display: display as string })),
  numberPrefix: '$',
  decimals: 2,
};

describe('fitting the labels of a line to its width', () => {
  it('at a phone\'s width: no values on the marks, and every n-th x label on one line', () => {
    const layout = chartLayout('line', WEEKS, 308);
    expect(layout.showValues).toBe(false);
    expect(layout.labelDisplay).toBe('none');
    expect(layout.labelStep).toBeGreaterThanOrEqual(2);
    const money = chartLayout('line', MONTHS_MONEY, 308);
    expect(money).toMatchObject({ showValues: false });
    expect(money.labelStep).toBeGreaterThanOrEqual(2);
  });

  it('at a tablet\'s width: values on the marks, labels wrapped onto two lines where one would collide', () => {
    expect(chartLayout('line', WEEKS, 662)).toEqual({ showValues: true, labelDisplay: 'wrap', labelStep: 1 });
    expect(chartLayout('line', MONTHS_MONEY, 662)).toEqual({ showValues: true, labelDisplay: 'none', labelStep: 1 });
  });

  it('never claims more room than the plot has: each label (with its gap) fits the share it is given', () => {
    for (const width of [280, 308, 360, 480, 536, 662, 900]) {
      for (const data of [WEEKS, MONTHS_MONEY]) {
        const layout = chartLayout('line', data, width);
        const slot = width / data.points.length;
        // A stepped axis spreads its labels over several points' room.
        expect(layout.labelStep * slot).toBeGreaterThan(40);
      }
    }
  });

  it('keeps the point-count rule before the chart has a width (hidden, or not laid out yet)', () => {
    expect(chartLayout('line', WEEKS, 0)).toEqual({ showValues: true, labelDisplay: 'wrap', labelStep: 1 });
    const many = { ...WEEKS, points: Array.from({ length: 13 }, (_, index) => ({ label: `W${index}`, value: index })) };
    expect(chartLayout('line', many, 0).showValues).toBe(false);
  });

  it('is written as FusionCharts attributes, with the labels kept clear of the y axis\' lowest value', () => {
    const narrow = chartOf(buildOwnedChart(WEEKS, undefined, { width: 308, height: 236 })).chart;
    expect(narrow).toMatchObject({ showValues: '0', labelDisplay: 'none', labelPadding: '10' });
    expect(Number(narrow.labelStep)).toBeGreaterThanOrEqual(2);
    const wide = chartOf(buildOwnedChart(WEEKS, undefined, { width: 662, height: 236 })).chart;
    expect(wide).toMatchObject({ showValues: '1', labelDisplay: 'wrap', labelStep: '1' });
  });
});

describe('a bar keeps its values beside the bars', () => {
  const REGIONS: OwnedChartData = {
    kind: 'bar', title: 'Revenue by region', categoryLabel: 'Region', measureLabel: 'Revenue',
    points: [{ label: 'Nord', value: 1234.5, display: '1,234.50' }, { label: 'Ost', value: 1102.75, display: '1,102.75' }, { label: 'Süd', value: 980.25, display: '980.25' }],
    decimals: 2,
  };

  it('reaches the axis far enough past the longest bar for its value, at a round step', () => {
    const layout = chartLayout('bar', REGIONS, 308, 236);
    expect(layout.showValues).toBe(true);
    expect(layout.axisMin).toBe(1600);
    expect(chartOf(buildOwnedChart(REGIONS, undefined, { width: 308, height: 236 })).chart.yAxisMaxValue).toBe('1600');
  });

  it('rounds an axis maximum to four even, round steps', () => {
    expect(niceCeiling(1359.67)).toBe(1600);
    expect(niceCeiling(1584.26)).toBe(1600);
    expect(niceCeiling(47.9)).toBe(60);
    expect(niceCeiling(2000)).toBe(2000);
    expect(niceCeiling(0.37)).toBe(0.4);
  });

  it('leaves values to the tooltips when the rows are too short to hold a line of text', () => {
    const many = { ...REGIONS, points: Array.from({ length: 12 }, (_, index) => ({ label: `R${index}`, value: index + 1 })) };
    expect(chartLayout('bar', many, 600, 150).showValues).toBe(false);
    expect(chartLayout('bar', many, 600, 150).axisMin).toBeUndefined();
  });
});

describe('the chart writes numbers as the sentences do', () => {
  const dataset: DatasetOptions = {
    fields: {
      region: { role: 'dimension' },
      amount: { role: 'measure', unit: 'USD', aggregation: 'sum' },
    },
  };
  const rows = [{ region: 'North', amount: '1234.5' }, { region: 'South', amount: '1000' }, { region: 'East', amount: '980.25' }];

  it('money: the currency sign, and cents on every value once one has them', () => {
    const analysis = analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset, tools: TOOL_NAMES });
    const data = ownedChartData(analysis, createFormatter('en-US')) as OwnedChartData;
    expect(data.kind).toBe('bar');
    expect(data.numberPrefix).toBe('$');
    expect(data.decimals).toBe(2);
    expect(data.points.map((point) => point.display)).toEqual(['$1,234.50', '$1,000.00', '$980.25']);
    const chart = chartOf(buildOwnedChart(data)).chart;
    expect(chart).toMatchObject({ decimals: '2', forceDecimals: '1', forceYAxisValueDecimals: '0', numberPrefix: '$', decimalSeparator: '.', thousandSeparator: ',' });
    expect(chartOf(buildOwnedChart(data)).data[0]).toMatchObject({ label: 'North', value: 1234.5, displayValue: '$1,234.50' });
    // The sentence about the same values says them the same way.
    const interpretation = interpret(analysis, 'Which region has the highest amount?', createFormatter('en-US'));
    if (interpretation.kind !== 'run') throw new Error('not a check');
    const { rendered } = answer(analysis, interpretation.request, { locale: 'en-US', origin: 'rows' });
    expect(rendered.headline).toContain('$1,234.50');
  });

  it('whole amounts: no cents anywhere', () => {
    const whole = rows.map((row) => ({ ...row, amount: String(Math.round(Number(row.amount))) }));
    const analysis = analyse({ snapshot: snapshotFromRows(whole, 1).snapshot, dataset, tools: TOOL_NAMES });
    const data = ownedChartData(analysis, createFormatter('en-US')) as OwnedChartData;
    expect(data.decimals).toBe(0);
    expect(chartOf(buildOwnedChart(data)).chart).toMatchObject({ decimals: '0', forceDecimals: '0' });
  });

  it('a count shows the digits its values have; a rate carries its percent sign', () => {
    const counts = analyse({ snapshot: snapshotFromRows([{ team: 'A', hours: '12.5' }, { team: 'B', hours: '7.25' }], 1).snapshot, dataset: { fields: { team: { role: 'dimension' }, hours: { role: 'measure', unit: 'hours' } } }, tools: TOOL_NAMES });
    const countData = ownedChartData(counts, createFormatter('en-US')) as OwnedChartData;
    expect(countData.decimals).toBe(2);
    expect(countData.points.map((point) => point.display)).toEqual(['12.50', '7.25']);
    expect(countData.numberPrefix).toBeUndefined();
    const rates = analyse({ snapshot: snapshotFromRows([{ team: 'A', rate: '2.5' }, { team: 'B', rate: '4' }], 1).snapshot, dataset: { fields: { team: { role: 'dimension' }, rate: { role: 'measure', unit: '%', percentScale: 'percent' } } }, tools: TOOL_NAMES });
    const rateData = ownedChartData(rates, createFormatter('en-US')) as OwnedChartData;
    expect(rateData.numberSuffix).toBe('%');
    expect(rateData.points.map((point) => point.display)).toEqual(['4.0%', '2.5%']);
  });

  it('another locale: its separators and where it puts the currency', () => {
    const analysis = analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset: { fields: { region: { role: 'dimension' }, amount: { role: 'measure', unit: 'EUR', aggregation: 'sum' } } }, tools: TOOL_NAMES });
    const data = ownedChartData(analysis, createFormatter('de-DE')) as OwnedChartData;
    expect(data.decimalSeparator).toBe(',');
    expect(data.thousandSeparator).toBe('.');
    expect(data.numberPrefix).toBeUndefined();
    expect(data.numberSuffix?.trim()).toBe('€');
    expect(data.points[0]?.display?.replace(/\s/g, ' ')).toBe('1.234,50 €');
  });
});
