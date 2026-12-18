// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OwnedChartData } from '../types';
import type { FakeChart, FakeFusionCharts } from './__fixtures__/fake-fusioncharts';
import { createFakeFusionCharts } from './__fixtures__/fake-fusioncharts';
import { CHART_PALETTES, FONTS, chartAppearance } from '../ui/tokens';
import { buildOwnedChart, getChartContainer, renderOwnedChart } from './index';
import { CHART_MODULE_TIMEOUT_MS, ownedChartAttributes } from './owned';

const line: OwnedChartData = {
  kind: 'line',
  title: 'Weekly tickets',
  categoryLabel: 'Week',
  measureLabel: 'Tickets',
  points: [
    { label: '2026-03-02', value: 35 },
    { label: '2026-03-09', value: null },
    { label: '2026-03-16', value: 42 },
  ],
};

const bar: OwnedChartData = {
  kind: 'bar',
  title: 'Revenue by region',
  categoryLabel: 'Region',
  measureLabel: 'Revenue',
  points: [
    { label: 'North', value: 15000 },
    { label: 'South', value: 9000.5 },
  ],
  numberPrefix: '$',
};

interface Source {
  chart: Record<string, unknown>;
  data: Record<string, unknown>[];
}

function sourceOf(config: Record<string, unknown>): Source {
  return config.dataSource as Source;
}

/** The data the fake chart holds, with FusionCharts' lower-cased attribute names. */
function drawn(chart: unknown): Source {
  return (chart as FakeChart).getJSONData() as Source;
}

let element: HTMLElement;

beforeEach(() => {
  element = document.createElement('div');
  element.style.height = '320px';
  document.body.appendChild(element);
});

afterEach(() => {
  element.remove();
  vi.useRealTimers();
});

describe('buildOwnedChart', () => {
  it('builds a plain FusionCharts line', () => {
    const config = buildOwnedChart(line);
    expect(config).toMatchObject({ type: 'line', dataFormat: 'json', width: '100%', height: '100%' });
    expect(sourceOf(config).chart).toMatchObject({ showValues: '1', formatNumberScale: '0', animation: '0', lineThickness: '2' });
  });

  it('leaves the title and axis names to the view around it', () => {
    const { chart } = sourceOf(buildOwnedChart(line));
    for (const name of ['caption', 'subCaption', 'xAxisName', 'yAxisName']) expect(chart).not.toHaveProperty(name);
  });

  it('builds a bar2d for a bar and passes the number prefix and suffix through', () => {
    const config = buildOwnedChart({ ...bar, numberSuffix: ' USD' });
    expect(config.type).toBe('bar2d');
    expect(sourceOf(config).chart).toMatchObject({ numberPrefix: '$', numberSuffix: ' USD', maxBarHeight: '18' });
    expect(sourceOf(config).data).toEqual([
      { label: 'North', value: 15000 },
      { label: 'South', value: 9000.5 },
    ]);
  });

  it('keeps the points in order and draws a null value as a gap', () => {
    expect(sourceOf(buildOwnedChart(line)).data).toEqual([
      { label: '2026-03-02', value: 35 },
      { label: '2026-03-09' },
      { label: '2026-03-16', value: 42 },
    ]);
  });

  it('turns animation off and names no theme', () => {
    const { chart } = sourceOf(buildOwnedChart(line));
    expect(chart.animation).toBe('0');
    expect(chart).not.toHaveProperty('theme');
  });

  it('adds nothing to the plot beyond the marks and their values', () => {
    const json = JSON.stringify(buildOwnedChart(bar));
    expect(json).not.toMatch(/trendlines|link|tooltext|annotations|exportenabled|logourl/i);
  });

  it('copes with incomplete input', () => {
    const config = buildOwnedChart({ kind: 'line', points: [{ label: 'a', value: Number.NaN }, null] } as unknown as OwnedChartData);
    expect(sourceOf(config).chart).toMatchObject({ animation: '0' });
    expect(sourceOf(config).data).toEqual([{ label: 'a' }, { label: '' }]);
    expect(() => buildOwnedChart(null as unknown as OwnedChartData)).not.toThrow();
    expect(sourceOf(buildOwnedChart({ kind: 'bar' } as unknown as OwnedChartData)).data).toEqual([]);
  });
});

describe('how a Lens-owned chart is dressed', () => {
  const HEX = /^[0-9a-f]{6}$/;

  it('names no theme and loads nothing: every colour is a plain value and the font is a system stack', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const kind of ['line', 'bar'] as const) {
        const attributes = ownedChartAttributes(kind, chartAppearance(theme), 3);
        expect(attributes).not.toHaveProperty('theme');
        expect(attributes.baseFont).toBe(FONTS.sans);
        expect(JSON.stringify(attributes)).not.toMatch(/url\(|https?:|\/\/|@import|font-face/i);
        for (const [name, value] of Object.entries(attributes)) {
          if (/colors?$/i.test(name) && !/^(use|show)/i.test(name)) expect(value, name).toMatch(HEX);
        }
      }
    }
  });

  it('uses the theme\'s first series colour for every mark and the interface inks for text', () => {
    for (const theme of ['light', 'dark'] as const) {
      const palette = CHART_PALETTES[theme];
      const attributes = ownedChartAttributes('bar', chartAppearance(theme), 3);
      expect(attributes.paletteColors).toBe((palette.series[0] as string).slice(1));
      expect(attributes.valueFontColor).toBe(palette.text.slice(1));
      expect(attributes.baseFontColor).toBe(palette.textMuted.slice(1));
      expect(attributes.divLineColor).toBe(palette.grid.slice(1));
    }
    expect(sourceOf(buildOwnedChart(bar, chartAppearance('dark'))).chart.paletteColors).toBe(
      (CHART_PALETTES.dark.series[0] as string).slice(1),
    );
  });

  it('has minimal chrome: no frame, no background of its own, solid hairline gridlines, flat marks', () => {
    const attributes = ownedChartAttributes('line', chartAppearance('light'), 3);
    expect(attributes).toMatchObject({
      bgAlpha: '0',
      canvasBgAlpha: '0',
      showBorder: '0',
      showCanvasBorder: '0',
      divLineDashed: '0',
      divLineThickness: '1',
      usePlotGradientColor: '0',
      showShadow: '0',
      showLegend: '0',
      showAlternateHGridColor: '0',
    });
    expect(buildOwnedChart(line).containerBackgroundOpacity).toBe('0');
    // A marker keeps a ring in the surface colour.
    expect(attributes.anchorBorderColor).toBe(CHART_PALETTES.light.surface.slice(1));
  });

  it('labels values on the marks only while they can be read', () => {
    expect(ownedChartAttributes('line', chartAppearance('light'), 12).showValues).toBe('1');
    expect(ownedChartAttributes('line', chartAppearance('light'), 13).showValues).toBe('0');
    const many = { ...line, points: Array.from({ length: 40 }, (_, index) => ({ label: String(index), value: index })) };
    expect(sourceOf(buildOwnedChart(many)).chart.showValues).toBe('0');
  });
});

describe('renderOwnedChart', () => {
  it("draws a line with the host's constructor", async () => {
    const FusionCharts = createFakeFusionCharts();
    const handle = await renderOwnedChart(FusionCharts, element, line);
    expect(handle).not.toBeNull();
    const chart = handle?.chart as FakeChart;
    expect(chart).toBeInstanceOf(FusionCharts);
    expect(FusionCharts.items[chart.id]).toBe(chart);
    expect(chart.chartType()).toBe('line');
    expect(getChartContainer(chart)).toBe(element);
    expect(element.children).toHaveLength(1);
    expect(element.firstElementChild?.id).toBe(chart.id);
    expect(drawn(chart).chart).toMatchObject({ animation: '0', showvalues: '1' });
    expect(drawn(chart).chart).not.toHaveProperty('caption');
    expect(drawn(chart).data).toEqual([{ label: '2026-03-02', value: 35 }, { label: '2026-03-09' }, { label: '2026-03-16', value: 42 }]);
    expect(chart.finishRender()).toBe(true);
    expect(FusionCharts.errors).toEqual([]);
  });

  it('draws a bar as bar2d', async () => {
    const FusionCharts = createFakeFusionCharts();
    const handle = await renderOwnedChart(FusionCharts, element, bar);
    expect((handle?.chart as FakeChart).chartType()).toBe('bar2d');
    expect(drawn(handle?.chart).chart.numberprefix).toBe('$');
  });

  it('never names a theme, even when the "fusion" theme is registered on the page', async () => {
    const plain = await renderOwnedChart(createFakeFusionCharts(), element, line);
    expect(drawn(plain?.chart).chart).not.toHaveProperty('theme');
    plain?.dispose();

    // That theme adds a <style> element and requests a web font: a strict policy refuses both.
    const themed = await renderOwnedChart(createFakeFusionCharts({ fusionTheme: true }), element, line);
    expect(drawn(themed?.chart).chart).not.toHaveProperty('theme');
    expect(document.head.querySelector('style, link')).toBeNull();
  });

  it('draws in the look it is given, and redraws in a new one', async () => {
    const dark = chartAppearance('dark');
    const handle = await renderOwnedChart(createFakeFusionCharts(), element, line, dark);
    const chart = handle?.chart as FakeChart;
    expect(drawn(chart).chart.palettecolors).toBe((dark.series[0] as string).slice(1));
    handle?.update(line, chartAppearance('light'));
    expect(drawn(chart).chart.palettecolors).toBe((CHART_PALETTES.light.series[0] as string).slice(1));
    // The look stays until another is given.
    handle?.update({ ...line, points: [{ label: 'only', value: 7 }] });
    expect(drawn(chart).chart.palettecolors).toBe((CHART_PALETTES.light.series[0] as string).slice(1));
  });

  it('fits its labels again when the element is resized, and only when the fit changes', async () => {
    const callbacks: (() => void)[] = [];
    let disconnected = 0;
    class FakeObserver {
      constructor(callback: () => void) { callbacks.push(callback); }
      observe() {}
      disconnect() { disconnected += 1; }
    }
    vi.stubGlobal('ResizeObserver', FakeObserver);
    let width = 662;
    Object.defineProperty(element, 'clientWidth', { configurable: true, get: () => width });
    const weeks: OwnedChartData = {
      ...line,
      points: Array.from({ length: 8 }, (_, index) => ({ label: `Sep ${index + 1}, 2026`, value: 1200 + index, display: String(1200 + index) })),
    };
    vi.useFakeTimers();
    const pending = renderOwnedChart(createFakeFusionCharts(), element, weeks);
    await vi.runAllTimersAsync();
    const handle = await pending;
    const chart = handle?.chart as FakeChart;
    expect(drawn(chart).chart.showvalues).toBe('1');
    const draws = vi.spyOn(chart, 'setJSONData');
    // A phone's width: the values go and the labels step.
    width = 308;
    callbacks.forEach((callback) => callback());
    await vi.advanceTimersByTimeAsync(200);
    expect(draws).toHaveBeenCalledTimes(1);
    expect(drawn(chart).chart.showvalues).toBe('0');
    expect(Number(drawn(chart).chart.labelstep)).toBeGreaterThanOrEqual(2);
    // A resize that does not change the fit draws nothing.
    width = 310;
    callbacks.forEach((callback) => callback());
    await vi.advanceTimersByTimeAsync(200);
    expect(draws).toHaveBeenCalledTimes(1);
    handle?.dispose();
    expect(disconnected).toBe(1);
    vi.unstubAllGlobals();
  });

  it('fills the element, or uses a fixed height when the element has none', async () => {
    const sized = await renderOwnedChart(createFakeFusionCharts(), element, line);
    expect((sized?.chart as FakeChart).args).toMatchObject({ width: '100%', height: '100%' });

    const bare = document.createElement('div');
    document.body.appendChild(bare);
    const unsized = await renderOwnedChart(createFakeFusionCharts(), bare, line);
    expect(typeof (unsized?.chart as FakeChart).args.height).toBe('number');
    bare.remove();
  });

  it('waits for a chart type that the standard bundle registers on first use', async () => {
    const FusionCharts = createFakeFusionCharts({ types: { line: 'lazy', bar2d: 'lazy' } });
    expect(FusionCharts.getDep('line', 'chartapi')).toBeUndefined();
    const handle = await renderOwnedChart(FusionCharts, element, line);
    expect(handle).not.toBeNull();
    expect(FusionCharts.getDep('line', 'chartapi')).toBeDefined();
    expect(element.firstElementChild?.id).toBe((handle?.chart as FakeChart).id);
    expect((handle?.chart as FakeChart).finishRender()).toBe(true);
  });

  describe('when the chart type is unavailable', () => {
    function keepsElementClean(FusionCharts: FakeFusionCharts): void {
      expect(element.innerHTML).toBe('<p>existing</p>');
      expect(FusionCharts.items).toEqual({});
      expect(FusionCharts.listenerCount()).toBe(0);
      expect(FusionCharts.errors).toEqual([]);
    }

    beforeEach(() => {
      element.innerHTML = '<p>existing</p>';
    });

    it('resolves null when the type is not registered and nothing is loading', async () => {
      const FusionCharts = createFakeFusionCharts({ types: { line: 'absent' } });
      await expect(renderOwnedChart(FusionCharts, element, line)).resolves.toBeNull();
      keepsElementClean(FusionCharts);
    });

    it('resolves null for a bar when only the line type is registered', async () => {
      const FusionCharts = createFakeFusionCharts({ types: { bar2d: 'absent' } });
      await expect(renderOwnedChart(FusionCharts, element, bar)).resolves.toBeNull();
      keepsElementClean(FusionCharts);
      const handle = await renderOwnedChart(FusionCharts, element, line);
      expect(handle).not.toBeNull();
    });

    it('resolves null when loading the chart module fails', async () => {
      const FusionCharts = createFakeFusionCharts({ types: { line: 'lazy-fail' } });
      await expect(renderOwnedChart(FusionCharts, element, line)).resolves.toBeNull();
      keepsElementClean(FusionCharts);
    });

    it('resolves null when loading the chart module never finishes', async () => {
      vi.useFakeTimers();
      const FusionCharts = createFakeFusionCharts({ types: { line: 'lazy-never' } });
      let result: unknown = 'pending';
      void renderOwnedChart(FusionCharts, element, line).then((handle) => {
        result = handle;
      });
      await vi.advanceTimersByTimeAsync(CHART_MODULE_TIMEOUT_MS - 1);
      expect(result).toBe('pending');
      await vi.advanceTimersByTimeAsync(1);
      expect(result).toBeNull();
      keepsElementClean(FusionCharts);
    });

    it('resolves null when the registry cannot be asked', async () => {
      const FusionCharts = createFakeFusionCharts();
      (FusionCharts as unknown as { getDep: unknown }).getDep = undefined;
      await expect(renderOwnedChart(FusionCharts, element, line)).resolves.toBeNull();
      keepsElementClean(FusionCharts);
    });
  });

  describe('never throws and never rejects', () => {
    it.each([
      ['null', null],
      ['undefined', undefined],
      ['a plain object', {}],
      ['a string', 'FusionCharts'],
      ['a function that is not FusionCharts', function NotCharts() { /* no registry */ }],
    ])('resolves null for a constructor that is %s', async (_name, constructor) => {
      await expect(renderOwnedChart(constructor as object, element, line)).resolves.toBeNull();
      expect(element.childNodes).toHaveLength(0);
    });

    it.each([
      ['null', null],
      ['a selector string', '#chart'],
      ['a text node', document.createTextNode('x')],
      ['a plain object', {}],
    ])('resolves null for an element that is %s', async (_name, target) => {
      const FusionCharts = createFakeFusionCharts();
      await expect(renderOwnedChart(FusionCharts, target as HTMLElement, line)).resolves.toBeNull();
      expect(FusionCharts.items).toEqual({});
    });

    it('resolves null for data that is not an object', async () => {
      const FusionCharts = createFakeFusionCharts();
      await expect(renderOwnedChart(FusionCharts, element, null as unknown as OwnedChartData)).resolves.toBeNull();
      await expect(renderOwnedChart(FusionCharts, element, 'line' as unknown as OwnedChartData)).resolves.toBeNull();
      expect(FusionCharts.items).toEqual({});
    });

    it('resolves null when the constructor throws', async () => {
      const Throwing = function Throwing(): void {
        throw new Error('constructor failed');
      } as unknown as FakeFusionCharts;
      Throwing.getDep = () => function Line() { /* registered */ };
      await expect(renderOwnedChart(Throwing, element, line)).resolves.toBeNull();
      expect(element.childNodes).toHaveLength(0);
    });

    it('resolves null and cleans up when render() throws half-way', async () => {
      element.innerHTML = '<p>existing</p>';
      const FusionCharts = createFakeFusionCharts();
      FusionCharts.prototype.render = function render(this: FakeChart, target: Element): FakeChart {
        target.appendChild(document.createElement('span'));
        throw new Error('render failed');
      };
      await expect(renderOwnedChart(FusionCharts, element, line)).resolves.toBeNull();
      expect(element.innerHTML).toBe('<p>existing</p>');
      expect(FusionCharts.items).toEqual({});
    });

    it('resolves null when the registry lookup throws', async () => {
      const FusionCharts = createFakeFusionCharts();
      FusionCharts.getDep = () => {
        throw new Error('registry failed');
      };
      await expect(renderOwnedChart(FusionCharts, element, line)).resolves.toBeNull();
      expect(FusionCharts.items).toEqual({});
    });
  });

  describe('the returned handle', () => {
    it('update() redraws with new data', async () => {
      const FusionCharts = createFakeFusionCharts();
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      chart.finishRender();

      handle?.update({ ...line, title: 'Updated', points: [{ label: 'only', value: 7 }] });
      expect(chart.chartType()).toBe('line');
      expect(drawn(chart).data).toEqual([{ label: 'only', value: 7 }]);
      expect(FusionCharts.log.filter((entry) => entry.startsWith('dataupdated@'))).toHaveLength(2);
      expect(chart.finishRender()).toBe(true);
      expect(Object.keys(FusionCharts.items)).toEqual([chart.id]);
      expect(element.children).toHaveLength(1);
    });

    it('update() switches between line and bar on the same chart', async () => {
      const FusionCharts = createFakeFusionCharts({ fusionTheme: true });
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      chart.finishRender();
      handle?.update(bar);
      expect(chart.chartType()).toBe('bar2d');
      expect(drawn(chart).chart).toMatchObject({ maxbarheight: '18' });
      expect(drawn(chart).chart).not.toHaveProperty('theme');
      expect(drawn(chart).data).toHaveLength(2);
      handle?.update(line);
      expect(chart.chartType()).toBe('line');
      expect(Object.keys(FusionCharts.items)).toEqual([chart.id]);
    });

    it('update() keeps the registered type when the other one is not available', async () => {
      const FusionCharts = createFakeFusionCharts({ types: { bar2d: 'absent' } });
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      handle?.update(bar);
      expect(chart.chartType()).toBe('line');
      expect(drawn(chart).data).toHaveLength(2);
    });

    it('update() never throws', async () => {
      const FusionCharts = createFakeFusionCharts();
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      chart.setJSONData = () => {
        throw new Error('update failed');
      };
      expect(() => handle?.update(line)).not.toThrow();
      expect(() => handle?.update(null as unknown as OwnedChartData)).not.toThrow();
    });

    it('dispose() removes the chart and leaves the element empty', async () => {
      const FusionCharts = createFakeFusionCharts();
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      chart.finishRender();
      handle?.dispose();
      expect(chart.disposed).toBe(true);
      expect(FusionCharts.items).toEqual({});
      expect(element.childNodes).toHaveLength(0);
      expect(FusionCharts.listenerCount()).toBe(0);

      expect(() => handle?.dispose()).not.toThrow();
      expect(() => handle?.update(bar)).not.toThrow();
      expect(FusionCharts.items).toEqual({});
    });

    it('dispose() removes the chart element even when FusionCharts leaves it behind', async () => {
      const FusionCharts = createFakeFusionCharts();
      const handle = await renderOwnedChart(FusionCharts, element, line);
      const chart = handle?.chart as FakeChart;
      // FusionCharts finds its element through a document-wide id lookup, which does not
      // reach a detached subtree or a shadow root.
      chart.dispose = function dispose(this: FakeChart): void {
        this.disposed = true;
      };
      handle?.dispose();
      expect(element.childNodes).toHaveLength(0);
    });

    it('survives the host disposing the chart first', async () => {
      const FusionCharts = createFakeFusionCharts();
      const handle = await renderOwnedChart(FusionCharts, element, line);
      (handle?.chart as FakeChart).dispose();
      expect(() => handle?.update(bar)).not.toThrow();
      expect(() => handle?.dispose()).not.toThrow();
      expect(element.childNodes).toHaveLength(0);
    });
  });
});
