// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ChartWatchCallbacks } from '../types';
import type { FakeChart, FakeFusionCharts, FakeOptions } from './__fixtures__/fake-fusioncharts';
import { createFakeFusionCharts, multiSeriesData } from './__fixtures__/fake-fusioncharts';
import { readChart, watchCharts } from './index';

const quiet: ChartWatchCallbacks = { onRender: () => undefined, onChange: () => undefined, onDispose: () => undefined };

/** Legend clicks are reported one microtask later. */
const settle = (): Promise<void> => Promise.resolve();

function threeSeries(chart: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    chart: { caption: 'Revenue', ...chart },
    categories: [{ category: [{ label: 'Q1' }, { label: 'Q2' }] }],
    dataset: [
      { seriesname: 'North', data: [{ value: 1 }, { value: 2 }] },
      { seriesname: 'South', data: [{ value: 3 }, { value: 4 }] },
      { seriesname: 'West', data: [{ value: 5 }, { value: 6 }] },
    ],
  };
}

function visibleSeries(chart: object): string[] {
  return [...new Set(readChart(chart).rows.map((row) => String(row.series)))];
}

let container: HTMLElement;
let stops: (() => void)[];

beforeEach(() => {
  container = document.createElement('div');
  container.id = 'chart-container';
  document.body.appendChild(container);
  stops = [];
});

afterEach(() => {
  stops.forEach((stop) => stop());
  container.remove();
});

function setup(options: FakeOptions, type: string, data: unknown): { FusionCharts: FakeFusionCharts; chart: FakeChart } {
  const FusionCharts = createFakeFusionCharts(options);
  const chart = new FusionCharts({ type, renderAt: 'chart-container', dataSource: data });
  return { FusionCharts, chart };
}

function watch(FusionCharts: FakeFusionCharts, callbacks: ChartWatchCallbacks = quiet): () => void {
  const stop = watchCharts(FusionCharts, callbacks);
  stops.push(stop);
  return stop;
}

describe('visibility from the rendered chart', () => {
  it.each(['mscolumn2d', 'msbar2d', 'msline'])('excludes a series hidden through the legend on %s', (type) => {
    const { chart } = setup({}, type, threeSeries());
    chart.renderNow();
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);

    chart.clickLegend(1);
    const hidden = readChart(chart);
    expect(hidden.visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['North', 'West']);
    expect(hidden.points.map((point) => point.seriesIndex)).toEqual([0, 0, 2, 2]);
    expect(hidden.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['chart-series-hidden']);

    chart.clickLegend(1);
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
    expect(readChart(chart).diagnostics).toEqual([]);
  });

  it('needs no watcher: a toggle made before Lens loaded is still seen', () => {
    const { FusionCharts, chart } = setup({}, 'mscolumn2d', threeSeries());
    chart.renderNow();
    chart.clickLegend(0);
    chart.clickLegend(2);
    watch(FusionCharts);
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['South']);
  });

  it('shows a series that starts hidden once the viewer switches it on', () => {
    const data = threeSeries();
    (data.dataset as Record<string, unknown>[])[2].initiallyHidden = '1';
    const { chart } = setup({}, 'mscolumn2d', data);
    chart.renderNow();
    expect(visibleSeries(chart)).toEqual(['North', 'South']);
    chart.clickLegend(2);
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
  });

  it('does not treat a click as a toggle when the legend is not interactive', () => {
    const { chart } = setup({}, 'mscolumn2d', threeSeries({ interactiveLegend: '0' }));
    chart.renderNow();
    chart.clickLegend(1);
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
  });

  it('never writes the toggle back: the chart JSON is untouched', () => {
    const { chart } = setup({}, 'mscolumn2d', threeSeries());
    chart.renderNow();
    const before = JSON.stringify(chart.getJSONData());
    chart.clickLegend(1);
    readChart(chart);
    expect(JSON.stringify(chart.getJSONData())).toBe(before);
  });

  it('shows every series again after a data update, as FusionCharts does', async () => {
    const { FusionCharts, chart } = setup({}, 'mscolumn2d', threeSeries());
    const duringUpdate: string[][] = [];
    watch(FusionCharts, { ...quiet, onChange: (changed) => void duringUpdate.push(visibleSeries(changed)) });
    chart.renderNow();
    chart.clickLegend(1);
    await settle();
    expect(visibleSeries(chart)).toEqual(['North', 'West']);

    // dataUpdated fires while the old series (South hidden) are still in place.
    chart.setJSONData(threeSeries({ caption: 'Updated' }));
    expect(duringUpdate).toEqual([['North', 'West'], ['North', 'South', 'West']]);
    expect(readChart(chart)).toMatchObject({ title: 'Updated', visibility: 'proven' });
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
    chart.finishRender();
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
  });
});

describe('visibility when the old series outlive a data update (not 4.2.3 behavior)', () => {
  const late: FakeOptions = { seriesConfiguredOn: 'draw' };

  it('uses the new data, not the old drawing, between a data update and its redraw', async () => {
    const { FusionCharts, chart } = setup(late, 'mscolumn2d', threeSeries());
    watch(FusionCharts);
    chart.renderNow();
    chart.clickLegend(1);
    await settle();
    expect(visibleSeries(chart)).toEqual(['North', 'West']);

    // The drawn series still say "South is hidden"; they are about to be configured again.
    chart.setJSONData(threeSeries({ caption: 'Updated' }));
    expect(chart.apiInstance?.getDatasets()[1].getState('visible')).toBe(false);
    expect(readChart(chart)).toMatchObject({ title: 'Updated', visibility: 'proven' });
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);

    chart.finishRender();
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
  });

  it('ignores rendered series that do not match the chart data', () => {
    const { chart } = setup(late, 'mscolumn2d', threeSeries());
    chart.renderNow();
    chart.clickLegend(0);
    // Without a watcher nothing says a redraw is pending; the series count gives it away.
    chart.setJSONData(multiSeriesData());
    const reading = readChart(chart);
    expect(reading.title).toBe('Revenue by region');
    expect(reading.visibility).toBe('unknown');
    chart.finishRender();
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['North', 'South']);
  });
});

describe('visibility when the rendered chart cannot be inspected', () => {
  const noInternals: FakeOptions = { internals: false };

  it('follows legend clicks observed since before the first render', async () => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    watch(FusionCharts);
    chart.renderNow();
    expect(chart.apiInstance).toBeUndefined();
    expect(readChart(chart).visibility).toBe('proven');

    chart.clickLegend(2);
    await settle();
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['North', 'South']);

    chart.clickLegend(2);
    chart.clickLegend(0);
    await settle();
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['South', 'West']);
  });

  it('applies one click once when two watchers are listening', async () => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    watch(FusionCharts);
    watch(FusionCharts);
    chart.renderNow();
    chart.clickLegend(1);
    await settle();
    expect(readChart(chart).visibility).toBe('proven');
    expect(visibleSeries(chart)).toEqual(['North', 'West']);
  });

  it('returns "unknown" for a chart that had already rendered when watching began', () => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    chart.renderNow();
    chart.clickLegend(1); // nobody was listening
    watch(FusionCharts);
    const reading = readChart(chart);
    expect(reading.supported).toBe(true);
    expect(reading.visibility).toBe('unknown');
    expect(reading.diagnostics.map((diagnostic) => diagnostic.code)).toContain('chart-visibility-unknown');
    // The rows are the series the chart data starts with; the verdict says not to trust them.
    expect(visibleSeries(chart)).toEqual(['North', 'South', 'West']);
  });

  it('returns "unknown" when no watcher is running at all', () => {
    const { chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    chart.renderNow();
    expect(readChart(chart).visibility).toBe('unknown');
  });

  it('returns "unknown" once the last watcher has stopped', async () => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    const stop = watch(FusionCharts);
    chart.renderNow();
    chart.clickLegend(1);
    await settle();
    expect(readChart(chart).visibility).toBe('proven');
    stop();
    expect(readChart(chart).visibility).toBe('unknown');
    // A later watcher cannot know what happened in between.
    watch(FusionCharts);
    expect(readChart(chart).visibility).toBe('unknown');
  });

  it.each([
    ['no arguments', {}],
    ['no series index', { visible: false }],
    ['a series index out of range', { datasetIndex: 9, visible: false }],
    ['no visibility flag', { datasetIndex: 1 }],
    ['a flag that contradicts a toggle', { datasetIndex: 1, visible: true }],
  ])('returns "unknown" after a legend click with %s', async (_name, args) => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    watch(FusionCharts);
    chart.renderNow();
    chart.clickLegend(1, args);
    await settle();
    expect(readChart(chart).visibility).toBe('unknown');
  });

  it('is proven again after new data has been drawn', async () => {
    const { FusionCharts, chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    chart.renderNow();
    watch(FusionCharts);
    expect(readChart(chart).visibility).toBe('unknown');
    chart.setJSONData(threeSeries());
    expect(readChart(chart).visibility).toBe('proven');
    chart.finishRender();
    expect(readChart(chart).visibility).toBe('proven');
    chart.clickLegend(0);
    await settle();
    expect(visibleSeries(chart)).toEqual(['South', 'West']);
  });

  it('is proven whenever the legend cannot change anything', () => {
    for (const attributes of [{ showLegend: '0' }, { interactiveLegend: '0' }]) {
      const { chart } = setup(noInternals, 'mscolumn2d', threeSeries(attributes));
      chart.renderNow();
      expect(readChart(chart).visibility).toBe('proven');
    }
    const unnamed = threeSeries();
    (unnamed.dataset as Record<string, unknown>[]).forEach((dataset) => delete dataset.seriesname);
    const { chart } = setup(noInternals, 'mscolumn2d', unnamed);
    chart.renderNow();
    expect(readChart(chart).visibility).toBe('proven');
  });

  it('is always proven for single-series charts, which have no legend', () => {
    const { chart } = setup(noInternals, 'column2d', { chart: {}, data: [{ label: 'A', value: 1 }] });
    chart.renderNow();
    expect(readChart(chart)).toMatchObject({ visibility: 'proven', rows: [{ category: 'A', value: 1 }] });
  });

  it('is proven before the first render, when nothing can have been clicked', () => {
    const { chart } = setup(noInternals, 'mscolumn2d', threeSeries());
    expect(readChart(chart).visibility).toBe('proven');
  });
});

describe('line series', () => {
  it('reads a line whose drawing is switched off as not visible', () => {
    const data = threeSeries();
    (data.dataset as Record<string, unknown>[])[1].drawLine = '0';
    const { chart } = setup({}, 'msline', data);
    expect(visibleSeries(chart)).toEqual(['North', 'West']);
    chart.renderNow();
    expect(visibleSeries(chart)).toEqual(['North', 'West']);

    const single = setup({}, 'line', { chart: { drawLines: '0' }, data: [{ label: 'A', value: 1 }] });
    expect(readChart(single.chart)).toMatchObject({ supported: true, rows: [], visibility: 'proven' });
  });
});
