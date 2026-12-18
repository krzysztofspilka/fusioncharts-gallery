// @vitest-environment jsdom
/**
 * The adapter against the real fusioncharts package, drawing included.
 *
 * jsdom has no SVG geometry, so FusionCharts cannot draw in it as it stands. With the
 * handful of stand-ins below (a fixed text box, an identity matrix) the 4.2.3 bundle runs
 * its real render, legend, data-update and dispose paths for the supported chart types.
 * The pixels mean nothing; the events, the series state and the DOM structure are real.
 * A browser check is still the last word on anything visual.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ChartInstance, OwnedChartData } from '../types';
import { multiSeriesData } from './__fixtures__/fake-fusioncharts';
import type { FcChart, FcConstructor } from './index';
import { getChartContainer, readChart, renderOwnedChart, watchCharts } from './index';

type Patched = Record<string, unknown>;
const restore: (() => void)[] = [];

function standIn(target: object | undefined, name: string, value: unknown): void {
  if (!target) return;
  const holder = target as Patched;
  if (name in holder) return;
  holder[name] = value;
  restore.push(() => {
    delete holder[name];
  });
}

function identityMatrix(): Patched {
  const matrix: Patched = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  for (const method of ['multiply', 'inverse', 'translate', 'scale', 'rotate']) matrix[method] = () => matrix;
  return matrix;
}

let FusionCharts: FcConstructor;
let charts: FcChart[] = [];
let hosts: HTMLElement[] = [];

function host(): HTMLElement {
  const element = document.createElement('div');
  element.id = `real-render-${hosts.length + 1}`;
  element.style.width = '400px';
  element.style.height = '300px';
  // FusionCharts sizes the chart from the container's layout box.
  Object.defineProperty(element, 'offsetWidth', { value: 400 });
  Object.defineProperty(element, 'offsetHeight', { value: 300 });
  document.body.appendChild(element);
  hosts.push(element);
  return element;
}

function create(type: string, dataSource: unknown, renderAt?: string): FcChart {
  const chart = new FusionCharts({ type, renderAt, width: 400, height: 300, dataFormat: 'json', dataSource });
  charts.push(chart);
  return chart;
}

function noAnimation(data: Record<string, unknown>): Record<string, unknown> {
  return { ...data, chart: { ...(data.chart as Record<string, unknown>), animation: '0' } };
}

async function typeReady(type: string): Promise<void> {
  await FusionCharts.getDep?.(type, 'dependency');
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** A real legend click: the same internal event a pointer click on the legend entry raises. */
function clickLegend(chart: FcChart, seriesIndex: number): void {
  const api = chart.apiInstance as {
    getDatasets(): { getJSONIndex(): number; config: { legendItemId: string } }[];
    getChildren(name: string): { getItem(id: string): { fireEvent(type: string, data: unknown): void } }[];
  };
  const dataset = api.getDatasets().find((entry) => entry.getJSONIndex() === seriesIndex);
  const item = api.getChildren('legend')[0].getItem(dataset?.config.legendItemId ?? '');
  item.fireEvent('fc-click', { originalEvent: {}, sender: item });
}

const seriesOf = (chart: object): string[] => [...new Set(readChart(chart).rows.map((row) => String(row.series)))];
const wait = { timeout: 4000, interval: 10 };

beforeAll(async () => {
  const canvas = HTMLCanvasElement.prototype as unknown as Patched;
  const getContext = canvas.getContext;
  canvas.getContext = () => null;
  restore.push(() => {
    canvas.getContext = getContext;
  });
  standIn(SVGSVGElement.prototype, 'createSVGMatrix', identityMatrix);
  standIn(SVGSVGElement.prototype, 'createSVGPoint', () => ({ x: 0, y: 0, matrixTransform: () => ({ x: 0, y: 0 }) }));
  standIn(SVGElement.prototype, 'getBBox', () => ({ x: 0, y: 0, width: 40, height: 12 }));
  standIn(SVGElement.prototype, 'getComputedTextLength', () => 40);
  standIn(SVGElement.prototype, 'getSubStringLength', () => 40);
  standIn(SVGElement.prototype, 'getScreenCTM', identityMatrix);
  standIn(SVGElement.prototype, 'getCTM', identityMatrix);
  // FusionCharts reads these two browser globals by bare name.
  standIn(globalThis, 'name', '');
  standIn(globalThis, 'length', 0);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);

  const core = (await import('fusioncharts')) as unknown as { default?: unknown };
  const module = (await import('fusioncharts/fusioncharts.charts')) as unknown as { default?: unknown };
  FusionCharts = (core.default ?? core) as FcConstructor;
  ((module.default ?? module) as (constructor: unknown) => void)(FusionCharts);
});

afterAll(() => {
  for (const chart of charts) {
    try {
      if (chart.disposed !== true) chart.dispose?.();
    } catch {
      // Already gone.
    }
  }
  charts = [];
  hosts.forEach((element) => element.remove());
  hosts = [];
  restore.splice(0).forEach((undo) => undo());
  vi.restoreAllMocks();
});

describe('a real multi-series chart, from render to dispose', () => {
  it.each(['mscolumn2d', 'msline', 'msbar2d'])('%s: render, legend, data update, dispose', async (type) => {
    const calls: string[] = [];
    let seenOnChange: string[] = [];
    let containerAtDispose: HTMLElement | null = null;
    const element = host();
    const data = noAnimation({
      chart: { caption: 'Revenue', yAxisName: 'Revenue', numberPrefix: '$' },
      categories: [{ category: [{ label: 'Q1' }, { vLine: '1' }, { label: 'Q2' }] }],
      dataset: [
        { seriesName: 'North', data: [{ value: '1' }, { value: '2' }] },
        { seriesName: 'South', data: [{ value: 3 }, { value: 4 }, { value: 5 }] },
        { seriesName: 'West', visible: '0', data: [{ value: 6 }, { value: 7 }] },
      ],
    });
    let chart: FcChart | undefined;
    const mine = (candidate: ChartInstance): boolean => candidate === chart;
    const stop = watchCharts(FusionCharts, {
      onRender: (candidate) => void (mine(candidate) && calls.push('render')),
      onChange: (candidate) => {
        if (!mine(candidate)) return;
        calls.push('change');
        seenOnChange = seriesOf(candidate);
      },
      onDispose: (candidate) => {
        if (!mine(candidate)) return;
        calls.push('dispose');
        containerAtDispose = getChartContainer(candidate);
      },
    });

    chart = create(type, data, element.id);
    await typeReady(type);
    expect(calls).toEqual([]);
    expect(getChartContainer(chart)).toBe(element);

    chart.render?.();
    expect(chart.hasRendered?.()).toBe(true); // true at once, before the draw has completed
    expect(calls).toEqual([]);
    await vi.waitFor(() => expect(calls).toEqual(['render']), wait);

    // The drawing: one element inside the container, carrying the chart id.
    expect(element.children).toHaveLength(1);
    expect(element.firstElementChild?.id).toBe(chart.id);
    expect(getChartContainer(chart)).toBe(element);

    const reading = readChart(chart);
    expect(reading).toMatchObject({ supported: true, chartType: type, title: 'Revenue', visibility: 'proven' });
    expect(reading.rows).toEqual([
      { category: 'Q1', series: 'North', value: '1' },
      { category: 'Q2', series: 'North', value: '2' },
      { category: 'Q1', series: 'South', value: 3 },
      { category: 'Q2', series: 'South', value: 4 },
    ]);
    expect(reading.points.map((point) => [point.seriesIndex, point.categoryIndex])).toEqual([[0, 0], [0, 2], [1, 0], [1, 2]]);

    // Legend: the event fires before the toggle, the change is reported after it.
    clickLegend(chart, 0);
    expect(calls).toEqual(['render']);
    await Promise.resolve();
    expect(calls).toEqual(['render', 'change']);
    expect(seenOnChange).toEqual(['South']);
    expect(readChart(chart).visibility).toBe('proven');
    expect(JSON.stringify(chart.getJSONData?.())).not.toMatch(/"visible":"?(false|0)"?,"data":\[\{"value":"1"/);

    clickLegend(chart, 2); // West starts hidden; the viewer switches it on
    await Promise.resolve();
    expect(seriesOf(chart)).toEqual(['South', 'West']);

    // New data: reported at once, and FusionCharts shows the declared series again.
    chart.setJSONData?.({ ...data, chart: { ...(data.chart as object), caption: 'Updated' } });
    expect(calls).toEqual(['render', 'change', 'change', 'change']);
    expect(seenOnChange).toEqual(['North', 'South']);
    expect(readChart(chart).title).toBe('Updated');
    await vi.waitFor(() => expect(calls).toEqual(['render', 'change', 'change', 'change', 'render']), wait);
    expect(seriesOf(chart)).toEqual(['North', 'South']);

    chart.dispose?.();
    expect(calls).toEqual(['render', 'change', 'change', 'change', 'render', 'dispose']);
    expect(containerAtDispose).toBe(element);
    // FusionCharts removes its element through `window[chartId]`. The test window has no
    // named element access, so that removal is not observable here.
    expect(readChart(chart).supported).toBe(false);
    expect(getChartContainer(chart)).toBeNull();
    stop();
  });

  it('script after charts: a chart that has already rendered is reported at once, as the viewer sees it', async () => {
    const element = host();
    const chart = create('mscolumn2d', noAnimation(multiSeriesData()), element.id);
    const state = chart.__state as { renderComplete?: boolean };
    await typeReady('mscolumn2d');
    chart.render?.();
    await vi.waitFor(() => expect(state.renderComplete).toBe(true), wait);
    clickLegend(chart, 1); // before Lens is watching

    const seen: string[][] = [];
    const stop = watchCharts(FusionCharts, {
      onRender: (candidate) => void (candidate === chart && seen.push(seriesOf(candidate))),
      onChange: () => undefined,
      onDispose: () => undefined,
    });
    expect(seen).toEqual([['North']]);
    expect(readChart(chart).visibility).toBe('proven');
    stop();
    chart.dispose?.();
  });
});

describe('a real single-series chart', () => {
  it.each(['column2d', 'bar2d', 'line'])('%s reads the same after rendering as before', async (type) => {
    const element = host();
    const data = noAnimation({
      chart: { caption: 'Tickets', xAxisName: 'Week' },
      data: [{ label: 'A', value: '10' }, { vLine: 'true' }, { label: 'B' }, { label: 'A', value: 5 }],
    });
    const chart = create(type, data, element.id);
    const state = chart.__state as { renderComplete?: boolean };
    await typeReady(type);
    const before = readChart(chart);
    chart.render?.();
    await vi.waitFor(() => expect(state.renderComplete).toBe(true), wait);
    const after = readChart(chart);
    expect(after).toEqual(before);
    expect(after.rows).toEqual([
      { category: 'A', value: '10' },
      { category: 'B', value: null },
      { category: 'A', value: 5 },
    ]);
    expect(after.points.map((point) => point.categoryIndex)).toEqual([0, 2, 3]);
    expect(after.visibility).toBe('proven');
    chart.dispose?.();
  });
});

describe('a Lens-owned chart drawn by the real constructor', () => {
  const points = [{ label: 'a', value: 1 }, { label: 'b', value: null }, { label: 'c', value: 3 }];
  const owned = (kind: 'line' | 'bar', title: string): OwnedChartData => ({
    kind,
    title,
    categoryLabel: 'Week',
    measureLabel: 'Tickets',
    points,
    numberPrefix: '$',
  });

  it.each(['line', 'bar'] as const)('%s: draw, update, switch type, dispose', async (kind) => {
    const element = host();
    const seenByWatcher: string[] = [];
    const stop = watchCharts(FusionCharts, {
      onRender: () => void seenByWatcher.push('render'),
      onChange: () => void seenByWatcher.push('change'),
      onDispose: () => void seenByWatcher.push('dispose'),
    });

    const handle = await renderOwnedChart(FusionCharts, element, owned(kind, 'Owned'));
    expect(handle).not.toBeNull();
    const chart = handle?.chart as FcChart;
    const state = chart.__state as { renderComplete?: boolean };
    const json = (): { chart: Record<string, unknown>; data: unknown[] } =>
      chart.getJSONData?.() as { chart: Record<string, unknown>; data: unknown[] };

    expect(chart.chartType?.()).toBe(kind === 'line' ? 'line' : 'bar2d');
    expect(element.children).toHaveLength(1);
    expect(element.firstElementChild?.id).toBe(chart.id);
    // Structure only: how an owned chart is styled is decided in owned.ts, not here. The
    // view that holds the chart states its title, so the chart carries no caption or theme.
    expect(json().chart).toMatchObject({ numberprefix: '$' });
    expect(json().chart).not.toHaveProperty('caption');
    expect(json().chart).not.toHaveProperty('theme');
    expect(json().data).toMatchObject([{ label: 'a', value: 1 }, { label: 'b' }, { label: 'c', value: 3 }]);
    expect((json().data[1] as Record<string, unknown>).value).toBeUndefined(); // a null point is a gap
    await vi.waitFor(() => expect(state.renderComplete).toBe(true), wait);

    handle?.update({ ...owned(kind, 'Updated'), points: [{ label: 'x', value: 9 }] });
    expect(json().data).toMatchObject([{ label: 'x', value: 9 }]);
    expect(json().data).toHaveLength(1);

    const other = kind === 'line' ? 'bar' : 'line';
    handle?.update(owned(other, 'Switched'));
    expect(chart.chartType?.()).toBe(other === 'line' ? 'line' : 'bar2d');
    expect(json().data).toHaveLength(3);
    expect(element.children).toHaveLength(1);

    handle?.dispose();
    expect(chart.disposed).toBe(true);
    expect(element.childNodes).toHaveLength(0);
    expect((FusionCharts.items as Record<string, unknown>)[String(element.id)]).toBeUndefined();
    await Promise.resolve();
    expect(seenByWatcher).toEqual([]); // host-chart watchers never hear about it
    stop();
  });
});
