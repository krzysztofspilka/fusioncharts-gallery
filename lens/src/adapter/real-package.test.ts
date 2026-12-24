// @vitest-environment jsdom
/**
 * The other adapter tests run against a fake constructor. This file holds the fake to
 * account: the parts of the real fusioncharts package that work without drawing are
 * exercised directly, and the fake must give the same answers.
 *
 * Nothing here calls render(): the package cannot draw under jsdom.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ChartReading } from '../types';
import { createFakeFusionCharts, multiSeriesData, singleSeriesData } from './__fixtures__/fake-fusioncharts';
import type { FcChart, FcConstructor, FcEvent } from './index';
import { getChartContainer, readChart, watchCharts } from './index';

let FusionCharts: FcConstructor;
let created: FcChart[] = [];
let host: HTMLElement;

function create(options: Record<string, unknown>): FcChart {
  const chart = new FusionCharts(options);
  created.push(chart);
  return chart;
}

/** Lets the package finish registering a chart module it resolves on first use. */
async function settled(type: string): Promise<void> {
  await FusionCharts.getDep?.(type, 'dependency');
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const canvasPrototype = HTMLCanvasElement.prototype as unknown as { getContext: unknown };
const originalGetContext = canvasPrototype.getContext;

beforeAll(async () => {
  // FusionCharts probes for canvas support when it loads. jsdom has no canvas and logs
  // a "not implemented" notice for every probe; answering "no canvas" keeps the run quiet.
  canvasPrototype.getContext = () => null;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const core = (await import('fusioncharts')) as unknown as { default?: unknown };
  const charts = (await import('fusioncharts/fusioncharts.charts')) as unknown as { default?: unknown };
  const theme = (await import('fusioncharts/themes/fusioncharts.theme.fusion')) as unknown as { default?: unknown };
  FusionCharts = (core.default ?? core) as FcConstructor;
  ((charts.default ?? charts) as (constructor: unknown) => void)(FusionCharts);
  ((theme.default ?? theme) as (constructor: unknown) => void)(FusionCharts);
  host = document.createElement('div');
  host.id = 'real-host';
  document.body.appendChild(host);
});

afterAll(() => {
  for (const chart of created) {
    try {
      if (chart.disposed !== true) chart.dispose?.();
    } catch {
      // Already gone.
    }
  }
  created = [];
  host.remove();
  canvasPrototype.getContext = originalGetContext;
  vi.restoreAllMocks();
});

describe('fusioncharts 4: the API the adapter relies on', () => {
  // The adapter was checked against 4.2.3. The workspace installs the site's FusionCharts,
  // so this test holds the installed copy to the peer range instead: 4.2.3 or newer, below 5.
  it('is a version the peer range allows', () => {
    const [major, minor, patch] = (FusionCharts as unknown as { version: string[] }).version.slice(0, 3).map(Number);
    expect(major).toBe(4);
    expect([minor, patch]).toSatisfy(([m, p]: number[]) => m! > 2 || (m === 2 && p! >= 3));
  });

  it('exposes the static registry and event API', () => {
    expect(typeof FusionCharts.addEventListener).toBe('function');
    expect(typeof FusionCharts.removeEventListener).toBe('function');
    expect(typeof FusionCharts.getDep).toBe('function');
    expect(typeof (FusionCharts as unknown as { addDep: unknown }).addDep).toBe('function');
    expect(typeof FusionCharts.items).toBe('object');
  });

  it('keeps a chart in items from construction until dispose', () => {
    const chart = create({ type: 'column2d', dataFormat: 'json', dataSource: singleSeriesData() });
    const items = FusionCharts.items as Record<string, unknown>;
    expect(typeof chart.id).toBe('string');
    expect(items[chart.id as string]).toBe(chart);
    chart.dispose?.();
    expect(items[chart.id as string]).toBeUndefined();
  });

  it('lower-cases attribute names and hands out its own live data object', () => {
    const source = singleSeriesData({ numberPrefix: '$' });
    const chart = create({ type: 'Column2D', dataFormat: 'json', dataSource: source });
    const json = chart.getJSONData?.() as { chart: Record<string, unknown>; data: unknown[] };
    expect(chart.chartType?.()).toBe('column2d');
    expect(json).not.toBe(source);
    expect(chart.getJSONData?.()).toBe(json);
    expect(Object.keys(json.chart).sort()).toEqual(['caption', 'numberprefix', 'xaxisname', 'yaxisname']);
    expect(JSON.stringify(source)).toContain('yAxisName'); // the host's own object is left alone
    expect(chart.hasRendered?.()).toBe(false);
  });

  it('fires dataUpdated from the constructor, before the chart is in items', () => {
    const seen: boolean[] = [];
    const listener = (event: FcEvent): void => {
      const sender = event.sender as FcChart;
      seen.push((FusionCharts.items as Record<string, unknown>)[sender.id as string] === sender);
    };
    FusionCharts.addEventListener?.('dataUpdated', listener);
    create({ type: 'line', dataFormat: 'json', dataSource: singleSeriesData() });
    FusionCharts.removeEventListener?.('dataUpdated', listener);
    expect(seen).toEqual([false]);
  });

  it('ignores a listener that is added twice and stops calling one that is removed', () => {
    const calls: string[] = [];
    const listener = (event: FcEvent): void => void calls.push(String(event.type));
    expect(FusionCharts.addEventListener?.('disposed', listener)).toBe(listener);
    expect(FusionCharts.addEventListener?.('DISPOSED', listener)).toBe(false);
    create({ type: 'bar2d', dataFormat: 'json', dataSource: singleSeriesData() }).dispose?.();
    expect(calls).toEqual(['disposed']);
    FusionCharts.removeEventListener?.('disposed', listener);
    create({ type: 'bar2d', dataFormat: 'json', dataSource: singleSeriesData() }).dispose?.();
    expect(calls).toEqual(['disposed']);
  });

  it('leaves a disposed chart as an empty shell whose methods throw', () => {
    const chart = create({ type: 'line', dataFormat: 'json', dataSource: singleSeriesData() });
    let duringEvent: unknown;
    const listener = (event: FcEvent): void => {
      const sender = event.sender as FcChart;
      duringEvent = { disposed: sender.disposed, hasOptions: typeof sender.options === 'object' };
    };
    FusionCharts.addEventListener?.('disposed', listener);
    chart.dispose?.();
    FusionCharts.removeEventListener?.('disposed', listener);
    expect(duringEvent).toEqual({ disposed: undefined, hasOptions: true });
    expect(Object.keys(chart)).toEqual(['disposed']);
    expect(chart.disposed).toBe(true);
    expect(() => chart.chartType?.()).toThrow();
    expect(() => chart.getJSONData?.()).toThrow();
    expect(() => chart.hasRendered?.()).toThrow();
  });

  it('registers a chart type on first use and exposes the pending load', async () => {
    const type = 'msbar2d';
    const before = FusionCharts.getDep?.(type, 'chartapi');
    const chart = create({ type, dataFormat: 'json', dataSource: multiSeriesData() });
    if (!before) {
      const loading = FusionCharts.getDep?.(type, 'dependency') as PromiseLike<unknown> | undefined;
      expect(typeof loading?.then).toBe('function');
    }
    await settled(type);
    expect(typeof FusionCharts.getDep?.(type, 'chartapi')).toBe('function');
    expect(typeof FusionCharts.getDep?.('line', 'chartapi')).toBe('function');
    expect(FusionCharts.getDep?.('no-such-type', 'chartapi')).toBeUndefined();
    chart.dispose?.();
  });

  it('registers the fusion theme under "fusiontheme"', () => {
    expect(FusionCharts.getDep?.('fusiontheme', 'theme')).toMatchObject({ name: 'fusion' });
    expect(FusionCharts.getDep?.('candytheme', 'theme')).toBeUndefined();
  });
});

describe('the adapter against the real constructor', () => {
  const comparable = (reading: ChartReading): unknown => JSON.parse(JSON.stringify(reading));

  it.each([
    ['line', singleSeriesData({ numberSuffix: '%' })],
    ['column2d', singleSeriesData({ numberPrefix: '€' })],
    ['bar2d', { chart: {}, data: [{ label: 'A', value: '1' }, { vLine: 'true' }, { label: 'A' }, { label: 'C', value: '12px' }] }],
    ['msline', multiSeriesData()],
    ['mscolumn2d', multiSeriesData({ inThousandSeparator: ',' })],
    [
      'msbar2d',
      {
        chart: { caption: 'Mixed' },
        categories: [{ category: [{ label: 'Q1' }, { vLine: '1', label: 'marker' }, { label: 'Q2' }] }],
        dataset: [
          { seriesName: 'A', data: [{ value: '1' }, {}] },
          { seriesName: 'B', visible: '0', data: [{ value: 3 }, { value: 4 }] },
          { seriesName: 'C', initiallyHidden: '1', data: [{ value: 5 }] },
          { data: [{ value: 6 }, { value: 7 }, { value: 8 }] },
        ],
      },
    ],
  ])('reads an unrendered %s exactly as it reads the fake', async (type, data) => {
    const real = create({ type, dataFormat: 'json', dataSource: data });
    await settled(type);
    const Fake = createFakeFusionCharts();
    const fake = new Fake({ type, dataFormat: 'json', dataSource: data });

    const reading = readChart(real);
    expect(reading.supported).toBe(true);
    expect(reading.visibility).toBe('proven');
    expect(comparable(reading)).toEqual(comparable(readChart(fake)));
    real.dispose?.();
  });

  it('reads data given as a JSON string or as XML through the same JSON view', async () => {
    const fromString = create({ type: 'column2d', dataFormat: 'json', dataSource: JSON.stringify(singleSeriesData()) });
    const fromXml = create({
      type: 'column2d',
      dataFormat: 'xml',
      dataSource: '<chart caption="From XML" yAxisName="Units"><set label="A" value="1" /><set label="B" value="2" /></chart>',
    });
    await settled('column2d');
    expect(readChart(fromString).rows).toHaveLength(3);
    expect(readChart(fromXml)).toMatchObject({
      supported: true,
      title: 'From XML',
      rows: [{ category: 'A', value: '1' }, { category: 'B', value: '2' }],
    });
    expect(readChart(fromXml).hints.value.label).toBe('Units');
  });

  it('reports unsupported types and charts without data', async () => {
    const pie = create({ type: 'pie2d', dataFormat: 'json', dataSource: singleSeriesData() });
    const empty = create({ type: 'column2d' });
    await settled('pie2d');
    expect(readChart(pie)).toMatchObject({ supported: false, chartType: 'pie2d', title: 'Weekly tickets' });
    expect(readChart(empty)).toMatchObject({ supported: false, chartType: 'column2d', rows: [] });
  });

  it('resolves the container from renderAt before render', () => {
    const chart = create({ type: 'column2d', renderAt: 'real-host', dataFormat: 'json', dataSource: singleSeriesData() });
    expect(getChartContainer(chart)).toBe(host);
    const none = create({ type: 'column2d', dataFormat: 'json', dataSource: singleSeriesData() });
    expect(getChartContainer(none)).toBeNull();
  });

  it('watches the real registry: no callback for unrendered charts, dispose reported, stop detaches', async () => {
    const existing = create({ type: 'column2d', dataFormat: 'json', dataSource: singleSeriesData() });
    await settled('column2d');
    const calls: string[] = [];
    const stop = watchCharts(FusionCharts, {
      onRender: () => void calls.push('render'),
      onChange: () => void calls.push('change'),
      onDispose: (chart) => void calls.push(chart === existing ? 'dispose:existing' : 'dispose:other'),
    });
    expect(calls).toEqual([]); // nothing has rendered

    const later = create({ type: 'mscolumn2d', dataFormat: 'json', dataSource: multiSeriesData() });
    expect(calls).toEqual([]); // the constructor's own dataUpdated is not a change
    existing.dispose?.();
    later.dispose?.();
    expect(calls).toEqual(['dispose:existing', 'dispose:other']);

    stop();
    create({ type: 'column2d', dataFormat: 'json', dataSource: singleSeriesData() }).dispose?.();
    expect(calls).toEqual(['dispose:existing', 'dispose:other']);
    expect(readChart(existing)).toMatchObject({ supported: false, rows: [] });
  });
});
