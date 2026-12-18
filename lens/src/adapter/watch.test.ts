// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChartInstance } from '../types';
import type { FakeChart, FakeEvent, FakeFusionCharts } from './__fixtures__/fake-fusioncharts';
import { createFakeFusionCharts, multiSeriesData, singleSeriesData } from './__fixtures__/fake-fusioncharts';
import { getChartContainer, readChart, renderOwnedChart, watchCharts } from './index';

/** Legend changes are reported one microtask after the click. */
const settle = (): Promise<void> => Promise.resolve();

interface Recorder {
  calls: string[];
  onRender: (chart: ChartInstance) => void;
  onChange: (chart: ChartInstance) => void;
  onDispose: (chart: ChartInstance) => void;
  of(kind: 'render' | 'change' | 'dispose', chart?: object): number;
}

function recorder(ids: Map<object, string>): Recorder {
  const calls: string[] = [];
  const name = (chart: object): string => ids.get(chart) ?? 'unknown';
  return {
    calls,
    onRender: (chart) => void calls.push(`render:${name(chart)}`),
    onChange: (chart) => void calls.push(`change:${name(chart)}`),
    onDispose: (chart) => void calls.push(`dispose:${name(chart)}`),
    of(kind, chart) {
      return calls.filter((call) => (chart ? call === `${kind}:${name(chart)}` : call.startsWith(`${kind}:`))).length;
    },
  };
}

let FusionCharts: FakeFusionCharts;
let ids: Map<object, string>;
let stops: (() => void)[];
let containers: HTMLElement[];

function container(): HTMLElement {
  const element = document.createElement('div');
  element.id = `c${containers.length + 1}`;
  document.body.appendChild(element);
  containers.push(element);
  return element;
}

function makeChart(name: string, type = 'column2d', data: unknown = singleSeriesData()): FakeChart {
  const chart = new FusionCharts({ type, dataSource: data });
  ids.set(chart, name);
  return chart;
}

function watch(record: Recorder): () => void {
  const stop = watchCharts(FusionCharts, record);
  stops.push(stop);
  return stop;
}

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  ids = new Map();
  stops = [];
  containers = [];
});

afterEach(() => {
  stops.forEach((stop) => stop());
  containers.forEach((element) => element.remove());
  vi.useRealTimers();
});

describe('watchCharts: discovery', () => {
  it('script before charts: reports each chart once when it finishes rendering', () => {
    const record = recorder(ids);
    watch(record);
    expect(record.calls).toEqual([]);

    const a = makeChart('a');
    const b = makeChart('b', 'mscolumn2d', multiSeriesData());
    a.render(container());
    expect(record.of('render')).toBe(0); // render() has been called, the draw is not complete
    a.finishRender();
    expect(record.of('render', a)).toBe(1);
    expect(record.of('render', b)).toBe(0);
    b.renderNow(container());
    expect(record.of('render', b)).toBe(1);
    expect(record.of('render')).toBe(2);
  });

  it('script after charts: reports every chart that has already rendered, immediately', () => {
    const rendered = makeChart('rendered').renderNow(container());
    const midRender = makeChart('mid-render').render(container());
    const idle = makeChart('idle');
    expect(midRender.hasRendered()).toBe(true); // the public flag is true before the draw completes

    const record = recorder(ids);
    watch(record);
    expect(record.calls).toEqual(['render:rendered']);

    midRender.finishRender();
    expect(record.of('render', midRender)).toBe(1);
    idle.renderNow(container());
    expect(record.of('render', idle)).toBe(1);
    expect(record.of('render', rendered)).toBe(1);
  });

  it('reports a later re-render of an already reported chart as a new render', async () => {
    const chart = makeChart('a').renderNow(container());
    const record = recorder(ids);
    watch(record);
    expect(record.of('render', chart)).toBe(1);
    await settle();
    chart.resize();
    chart.finishRender();
    expect(record.calls).toEqual(['render:a', 'render:a']);
  });

  it('does not report the initial data of a chart under construction as a change', () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a');
    expect(FusionCharts.log).toContain(`dataupdated@${chart.id}`);
    expect(record.calls).toEqual([]);
    chart.setJSONData(singleSeriesData());
    expect(record.calls).toEqual(['change:a']);
  });

  it('tolerates a constructor with no charts', () => {
    const record = recorder(ids);
    const stop = watch(record);
    expect(record.calls).toEqual([]);
    expect(() => stop()).not.toThrow();
  });

  it.each([
    ['no registry', undefined],
    ['a null registry', null],
    ['a registry holding things that are not charts', { a: null, b: 1, c: 'x', d: {}, e: { disposed: true } }],
  ])('tolerates %s', (_name, items) => {
    (FusionCharts as unknown as { items: unknown }).items = items;
    const record = recorder(ids);
    expect(() => watch(record)).not.toThrow();
    expect(record.calls).toEqual([]);
  });

  it('tolerates charts with no container', () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a');
    expect(getChartContainer(chart)).toBeNull();
    chart.render(); // no renderAt and no argument: FusionCharts fires containerNotFound
    chart.finishRender();
    expect(FusionCharts.log).toContain(`containernotfound@${chart.id}`);
    expect(record.of('render')).toBe(0);
    expect(getChartContainer(chart)).toBeNull();
    chart.dispose();
    expect(record.of('dispose', chart)).toBe(1);
    expect(FusionCharts.errors).toEqual([]);
  });

  it('rejects something that is not the FusionCharts constructor', () => {
    const record = recorder(ids);
    for (const value of [null, undefined, {}, 'FusionCharts', { addEventListener: () => undefined }]) {
      expect(() => watchCharts(value as object, record)).toThrow(TypeError);
    }
  });

  it('does not report charts that Lens drew itself', async () => {
    const record = recorder(ids);
    watch(record);
    const element = container();
    const handle = await renderOwnedChart(FusionCharts, element, {
      kind: 'line',
      title: 'Owned',
      categoryLabel: 'Week',
      measureLabel: 'Tickets',
      points: [{ label: 'a', value: 1 }],
    });
    expect(handle).not.toBeNull();
    (handle?.chart as FakeChart).finishRender();
    handle?.update({ kind: 'line', title: 'Owned', categoryLabel: 'Week', measureLabel: 'Tickets', points: [] });
    (handle?.chart as FakeChart).finishRender();
    handle?.dispose();
    await settle();
    expect(record.calls).toEqual([]);

    // A host chart on the same constructor is still reported.
    makeChart('host').renderNow(container());
    expect(record.calls).toEqual(['render:host']);
  });
});

describe('watchCharts: changes', () => {
  it('reports a data update at once, with the new data already readable, then the redraw', () => {
    const chart = makeChart('a').renderNow(container());
    const titles: string[] = [];
    const record = recorder(ids);
    watch({ ...record, onChange: (changed) => { record.onChange(changed); titles.push(readChart(changed).title); } });
    expect(record.calls).toEqual(['render:a']);

    chart.setJSONData(singleSeriesData({ caption: 'Updated' }));
    expect(record.calls).toEqual(['render:a', 'change:a']);
    expect(titles).toEqual(['Updated']);

    chart.finishRender();
    expect(record.calls).toEqual(['render:a', 'change:a', 'render:a']);
  });

  it('reports a legend change after the series has been toggled', async () => {
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    const seen: string[][] = [];
    const record = recorder(ids);
    watch({
      ...record,
      onChange: (changed) => {
        record.onChange(changed);
        seen.push([...new Set(readChart(changed).rows.map((row) => String(row.series)))]);
      },
    });

    chart.clickLegend(0);
    // FusionCharts fires the event before it toggles the series, so nothing is reported yet.
    expect(record.of('change')).toBe(0);
    await settle();
    expect(record.of('change', chart)).toBe(1);
    expect(seen).toEqual([['South']]);

    chart.clickLegend(0);
    await settle();
    expect(seen).toEqual([['South'], ['North', 'South']]);
    expect(record.of('render', chart)).toBe(1);
  });

  it('reports a chart type change', () => {
    const chart = makeChart('a', 'column2d').renderNow(container());
    const record = recorder(ids);
    watch(record);
    chart.chartType('bar2d');
    expect(record.calls).toEqual(['render:a', 'change:a']);
    chart.finishRender();
    expect(record.calls).toEqual(['render:a', 'change:a', 'render:a']);
    expect(readChart(chart).chartType).toBe('bar2d');
  });

  it('reports a second change when the redraw shows other series than the data declared', () => {
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    // A build that keeps a series hidden across a data update, unlike 4.2.3.
    FusionCharts.addEventListener('drawComplete', (event: FakeEvent) => {
      const drawn = event.sender as FakeChart;
      const datasets = drawn.apiInstance?.getDatasets() ?? [];
      if (drawn.apiInstance) {
        drawn.apiInstance.getDatasets = () =>
          datasets.map((dataset, index) => (index === 1 ? { ...dataset, getState: () => false } : dataset));
      }
    });
    const record = recorder(ids);
    const second = recorder(ids);
    watch(record);
    watch(second);
    chart.setJSONData(multiSeriesData({ caption: 'Updated' }));
    expect(new Set(readChart(chart).rows.map((row) => row.series))).toEqual(new Set(['North', 'South']));
    chart.finishRender();
    expect(record.calls).toEqual(['render:a', 'change:a', 'change:a', 'render:a']);
    expect(second.calls).toEqual(record.calls); // every watcher hears the correction
    expect(new Set(readChart(chart).rows.map((row) => row.series))).toEqual(new Set(['North']));
  });
});

describe('watchCharts: changes that overlap a redraw', () => {
  const seriesOf = (chart: object): string[] => [...new Set(readChart(chart).rows.map((row) => String(row.series)))];

  it('corrects a legend click made on series that a later redraw replaces', async () => {
    // Not 4.2.3 behavior: a build that keeps the old series until the redraw.
    FusionCharts = createFakeFusionCharts({ seriesConfiguredOn: 'draw' });
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    const record = recorder(ids);
    const seen: string[][] = [];
    watch({ ...record, onChange: (changed) => { record.onChange(changed); seen.push(seriesOf(changed)); } });

    chart.setJSONData(multiSeriesData({ caption: 'Updated' }));
    chart.clickLegend(1); // lands on the series of the old drawing
    await settle();
    chart.finishRender(); // the series are configured again from the JSON
    expect(record.calls).toEqual(['render:a', 'change:a', 'change:a', 'change:a', 'render:a']);
    expect(seen).toEqual([['North', 'South'], ['North'], ['North', 'South']]);
    expect(seriesOf(chart)).toEqual(['North', 'South']);
  });

  it('reads a legend click made while new data is still being drawn', async () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData());
    chart.renderNow(container());
    chart.setJSONData(multiSeriesData({ caption: 'Updated' }));
    chart.finishRender();
    chart.resize(); // a draw is pending again, without new data
    chart.clickLegend(0);
    await settle();
    expect(seriesOf(chart)).toEqual(['South']);
    chart.finishRender();
    expect(seriesOf(chart)).toEqual(['South']);
    expect(record.calls).toEqual(['render:a', 'change:a', 'render:a', 'change:a', 'render:a']);
  });
});

describe('watchCharts: dispose', () => {
  it('reports a disposed chart once and nothing afterwards', async () => {
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    const record = recorder(ids);
    watch(record);
    chart.clickLegend(0); // a change is pending when the chart goes away
    chart.dispose();
    expect(record.calls).toEqual(['render:a', 'dispose:a']);
    await settle();
    FusionCharts.fire('renderComplete', chart);
    FusionCharts.fire('dataUpdated', chart);
    expect(record.calls).toEqual(['render:a', 'dispose:a']);
    expect(readChart(chart).supported).toBe(false);
    expect(getChartContainer(chart)).toBeNull();
  });

  it('lets the callback read the chart container while the chart is being disposed', () => {
    const element = container();
    const chart = makeChart('a').renderNow(element);
    const seen: (HTMLElement | null)[] = [];
    const record = recorder(ids);
    watch({ ...record, onDispose: (disposed) => { record.onDispose(disposed); seen.push(getChartContainer(disposed)); } });
    chart.dispose();
    expect(seen).toEqual([element]);
  });

  it('keeps no strong reference to a disposed chart while still watching', async () => {
    const record = recorder(ids);
    watch(record);
    let chart: FakeChart | null = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    chart.clickLegend(0);
    await settle();
    const weak = new WeakRef<object>(chart);
    ids.delete(chart);
    chart.dispose();
    chart = null;
    expect(FusionCharts.items).toEqual({});
    // Checkable only when the run exposes the collector (NODE_OPTIONS=--expose-gc).
    const collect = (globalThis as { gc?: () => void }).gc;
    if (typeof collect === 'function') {
      await new Promise((resolve) => setTimeout(resolve, 0));
      collect();
      expect(weak.deref()).toBeUndefined();
    }
  });
});

describe('watchCharts: bursts', () => {
  it('reports one render for the events of one draw', () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a');
    chart.renderNow(container());
    // One draw fires drawComplete, rendered and renderComplete.
    const forChart = FusionCharts.log.filter((entry) => entry.endsWith(`@${chart.id}`));
    expect(forChart).toEqual(expect.arrayContaining([`drawcomplete@${chart.id}`, `rendered@${chart.id}`, `rendercomplete@${chart.id}`]));
    expect(record.of('render', chart)).toBe(1);
  });

  it('does not repeat onRender when render events for one render arrive in a burst', async () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a').renderNow(container());
    for (let i = 0; i < 5; i += 1) FusionCharts.fire('renderComplete', chart, { drawCount: 1 });
    expect(record.of('render', chart)).toBe(1);

    await settle();
    FusionCharts.fire('renderComplete', chart, { drawCount: 2 });
    FusionCharts.fire('renderComplete', chart, { drawCount: 2 });
    expect(record.of('render', chart)).toBe(2);
  });

  it('does not report a chart twice when it is found rendered and its event arrives in the same tick', () => {
    const chart = makeChart('a').renderNow(container());
    const record = recorder(ids);
    watch(record);
    FusionCharts.fire('renderComplete', chart);
    expect(record.calls).toEqual(['render:a']);
  });

  it('keeps bursts on different charts apart', () => {
    const record = recorder(ids);
    watch(record);
    const a = makeChart('a').renderNow(container());
    const b = makeChart('b').renderNow(container());
    for (let i = 0; i < 3; i += 1) {
      FusionCharts.fire('renderComplete', a);
      FusionCharts.fire('renderComplete', b);
    }
    expect(record.of('render', a)).toBe(1);
    expect(record.of('render', b)).toBe(1);
  });

  it('reports a render that follows a change in the same tick', () => {
    const record = recorder(ids);
    watch(record);
    const chart = makeChart('a').renderNow(container());
    chart.setJSONData(singleSeriesData({ caption: 'Updated' }));
    chart.finishRender();
    expect(record.calls).toEqual(['render:a', 'change:a', 'render:a']);
  });
});

describe('watchCharts: stop', () => {
  it('removes every listener it added', () => {
    expect(FusionCharts.listenerCount()).toBe(0);
    const record = recorder(ids);
    const chart = makeChart('a').renderNow(container());
    const stop = watch(record);
    expect(FusionCharts.listenerCount()).toBeGreaterThan(0);
    expect(chart.listenerCount()).toBe(0); // nothing is attached to the host chart itself
    stop();
    expect(FusionCharts.listenerCount()).toBe(0);
  });

  it('makes no calls after stop, including a pending legend change', async () => {
    const record = recorder(ids);
    const stop = watch(record);
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData()).renderNow(container());
    const before = [...record.calls];
    chart.clickLegend(0);
    stop();
    await settle();
    chart.setJSONData(multiSeriesData());
    chart.finishRender();
    chart.dispose();
    expect(record.calls).toEqual(before);
  });

  it('can be called more than once', () => {
    const record = recorder(ids);
    const first = watch(record);
    const second = watch(record);
    first();
    first();
    makeChart('a').renderNow(container());
    expect(record.of('render')).toBe(1); // the second watcher is still listening
    second();
    second();
    expect(FusionCharts.listenerCount()).toBe(0);
  });

  it('leaves zero listeners after 50 mount and unmount cycles', async () => {
    const hostListener = (): void => undefined;
    FusionCharts.addEventListener('renderComplete', hostListener);
    const baseline = FusionCharts.listenerCount();

    for (let cycle = 0; cycle < 50; cycle += 1) {
      const record = recorder(ids);
      const stop = watchCharts(FusionCharts, record);
      const element = container();
      const chart = makeChart(`chart-${cycle}`, cycle % 2 ? 'mscolumn2d' : 'line', cycle % 2 ? multiSeriesData() : singleSeriesData());
      chart.renderNow(element);
      if (cycle % 2) chart.clickLegend(0);
      chart.setJSONData(cycle % 2 ? multiSeriesData() : singleSeriesData());
      chart.finishRender();
      if (cycle % 3 === 0) await settle();
      chart.dispose();
      expect(record.of('render', chart)).toBe(2);
      expect(record.of('dispose', chart)).toBe(1);
      stop();
      expect(FusionCharts.listenerCount()).toBe(baseline);
      element.remove();
    }

    FusionCharts.removeEventListener('renderComplete', hostListener);
    expect(FusionCharts.listenerCount()).toBe(0);
    expect(FusionCharts.items).toEqual({});
    expect(FusionCharts.errors).toEqual([]);
  });

  it('leaves zero listeners after one watcher has seen 50 charts come and go', () => {
    const record = recorder(ids);
    const stop = watch(record);
    const watching = FusionCharts.listenerCount();
    for (let cycle = 0; cycle < 50; cycle += 1) {
      const element = container();
      const chart = makeChart(`chart-${cycle}`).renderNow(element);
      chart.dispose();
      element.remove();
      expect(FusionCharts.listenerCount()).toBe(watching);
    }
    expect(record.of('render')).toBe(50);
    expect(record.of('dispose')).toBe(50);
    stop();
    expect(FusionCharts.listenerCount()).toBe(0);
  });
});

describe('watchCharts: setup is all or nothing', () => {
  /** Replaces the registry with a getter that throws; returns a function that puts it back. */
  function breakRegistry(): () => void {
    const items = FusionCharts.items;
    Object.defineProperty(FusionCharts, 'items', {
      configurable: true,
      get() {
        throw new Error('registry unavailable');
      },
    });
    return () => Object.defineProperty(FusionCharts, 'items', { configurable: true, writable: true, value: items });
  }

  it('leaves no listener behind when the registry cannot be read', () => {
    const existing = makeChart('existing').renderNow(container());
    const record = recorder(ids);
    const repair = breakRegistry();
    expect(() => watchCharts(FusionCharts, record)).toThrow('registry unavailable');
    repair();

    expect(FusionCharts.listenerCount()).toBe(0);
    // Nothing was half started: later activity reaches nobody.
    existing.setJSONData(singleSeriesData());
    existing.finishRender();
    makeChart('later').renderNow(container()).dispose();
    expect(record.calls).toEqual([]);

    // The failed attempt does not get in the way of the next one.
    const stop = watch(record);
    expect(record.calls).toEqual(['render:existing']);
    stop();
    expect(FusionCharts.listenerCount()).toBe(0);
  });

  it('leaves no listener behind when subscribing fails part-way', () => {
    const subscribe = FusionCharts.addEventListener;
    let attempts = 0;
    FusionCharts.addEventListener = (type, listener) => {
      attempts += 1;
      if (attempts === 3) {
        subscribe(type, listener); // added, and then the call fails
        throw new Error('subscribe failed');
      }
      return subscribe(type, listener);
    };
    const chart = makeChart('a').renderNow(container());
    const record = recorder(ids);
    expect(() => watchCharts(FusionCharts, record)).toThrow('subscribe failed');
    FusionCharts.addEventListener = subscribe;

    expect(attempts).toBe(3);
    expect(FusionCharts.listenerCount()).toBe(0);
    chart.setJSONData(singleSeriesData());
    chart.finishRender();
    chart.dispose();
    expect(record.calls).toEqual([]); // not even the already rendered chart was reported
  });

  it('does not count a failed attempt as a watcher', async () => {
    // Without access to the rendered series, visibility rests on what a watcher has seen.
    FusionCharts = createFakeFusionCharts({ internals: false });
    const chart = makeChart('a', 'mscolumn2d', multiSeriesData());
    const repair = breakRegistry();
    expect(() => watchCharts(FusionCharts, recorder(ids))).toThrow('registry unavailable');
    repair();

    const stop = watch(recorder(ids));
    chart.renderNow(container());
    chart.clickLegend(0);
    await settle();
    expect(readChart(chart).visibility).toBe('proven');
    // Once the only real watcher stops, later clicks would go unseen.
    stop();
    expect(readChart(chart).visibility).toBe('unknown');
  });

  it('keeps working when the registry becomes unreadable later', () => {
    const chart = makeChart('a').renderNow(container());
    const record = recorder(ids);
    const stop = watch(record);
    const repair = breakRegistry();
    expect(() => chart.setJSONData(singleSeriesData({ caption: 'Updated' }))).not.toThrow();
    chart.finishRender();
    repair();
    expect(record.calls).toEqual(['render:a', 'change:a', 'render:a']);
    expect(FusionCharts.errors).toEqual([]);
    stop();
    expect(FusionCharts.listenerCount()).toBe(0);
  });
});

describe('watchCharts: callbacks', () => {
  it('keeps reporting other charts when a callback throws', () => {
    vi.useFakeTimers();
    const a = makeChart('a').renderNow(container());
    const b = makeChart('b').renderNow(container());
    const record = recorder(ids);
    watch({
      ...record,
      onRender: (chart) => {
        record.onRender(chart);
        if (chart === a) throw new Error('callback failed');
      },
    });
    expect(record.calls).toEqual(['render:a', 'render:b']);
    expect(b.disposed).toBeUndefined();
    // The error is not swallowed: it surfaces on a timer, as FusionCharts does for its own listeners.
    expect(() => vi.runAllTimers()).toThrow('callback failed');
    expect(FusionCharts.errors).toEqual([]);
  });

  it('gives two watchers on one constructor their own calls', () => {
    const first = recorder(ids);
    const second = recorder(ids);
    watch(first);
    watch(second);
    const chart = makeChart('a').renderNow(container());
    chart.dispose();
    expect(first.calls).toEqual(['render:a', 'dispose:a']);
    expect(second.calls).toEqual(first.calls);
  });
});

describe('getChartContainer', () => {
  it('returns the element the host rendered the chart into', () => {
    const element = container();
    const chart = makeChart('a');
    chart.render(element);
    expect(getChartContainer(chart)).toBe(element); // known as soon as render() is called
    chart.finishRender();
    expect(getChartContainer(chart)).toBe(element);
    expect(chart.ref?.parentNode).toBe(element);
    expect(chart.ref?.id).toBe(chart.id);
  });

  it('falls back to the parent of the element FusionCharts created', () => {
    const element = container();
    const chart = makeChart('a').renderNow(element);
    delete chart.options.containerElement;
    delete chart.options.containerElementId;
    expect(getChartContainer(chart)).toBe(element);
  });

  it('resolves renderAt before the chart has rendered', () => {
    const element = container();
    const byId = new FusionCharts({ type: 'column2d', renderAt: element.id, dataSource: singleSeriesData() });
    const byElement = new FusionCharts({ type: 'column2d', renderAt: element, dataSource: singleSeriesData() });
    const missing = new FusionCharts({ type: 'column2d', renderAt: 'no-such-element', dataSource: singleSeriesData() });
    expect(getChartContainer(byId)).toBe(element);
    expect(getChartContainer(byElement)).toBe(element);
    expect(getChartContainer(missing)).toBeNull();
  });

  it('returns null for anything else', () => {
    const chart = makeChart('a').renderNow(container());
    chart.dispose();
    for (const value of [chart, null, undefined, {}, 'chart', { options: null }, { options: { containerElement: 'x' } }]) {
      expect(getChartContainer(value as object)).toBeNull();
    }
  });
});
