// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chartImage } from './chart-image';

type Listener = (event: { data?: { fileName?: string } }) => void;

function fusionCharts(onExport: (options: Record<string, unknown>, fire: (type: string, fileName?: string) => void) => void = () => undefined) {
  const listeners = new Map<string, Set<Listener>>();
  const fire = (type: string, fileName?: string) => {
    for (const listener of listeners.get(type) ?? []) listener({ data: fileName === undefined ? {} : { fileName } });
  };
  return {
    listeners,
    batchExport: vi.fn((options: Record<string, unknown>) => onExport(options, fire)),
    addEventListener: vi.fn((type: string, listener: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)?.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: Listener) => listeners.get(type)?.delete(listener)),
  };
}

const chart = (overrides: Record<string, unknown> = {}) => ({
  id: 'chartobject-1',
  getSVGString: vi.fn(() => '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>'),
  print: vi.fn(),
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a host chart\'s picture, through FusionCharts', () => {
  it('offers PNG, JPEG, SVG and PDF, and print, where FusionCharts has them', () => {
    const image = chartImage(fusionCharts(), chart(), document);
    expect(image?.formats).toEqual(['png', 'jpeg', 'svg', 'pdf']);
    expect(image?.print).toBe(true);
    // No batch export: the chart's own SVG and print are still there.
    expect(chartImage({}, chart(), document)?.formats).toEqual(['svg']);
    expect(chartImage({}, {}, document)).toBeNull();
  });

  it('saves the chart\'s own SVG as a file made in the page', async () => {
    const view = document.defaultView as Window & typeof globalThis;
    const blobs: Blob[] = [];
    Object.defineProperty(view.URL, 'createObjectURL', { configurable: true, value: (blob: Blob) => { blobs.push(blob); return 'blob:lens'; } });
    Object.defineProperty(view.URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    const names: string[] = [];
    vi.spyOn(view.HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    const fc = fusionCharts();
    const image = chartImage(fc, chart(), document);
    expect(await image?.save('svg', 'monthly-revenue.svg')).toBe(true);
    expect(names).toEqual(['monthly-revenue.svg']);
    expect(blobs[0]?.type).toBe('image/svg+xml;charset=utf-8');
    expect(await blobs[0]?.text()).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<svg /);
    expect(fc.batchExport).not.toHaveBeenCalled();
    Reflect.deleteProperty(view.URL, 'createObjectURL');
    Reflect.deleteProperty(view.URL, 'revokeObjectURL');
  });

  it('asks FusionCharts for a raster in its client mode only, and resolves when the file is handed over', async () => {
    const fc = fusionCharts((options, fire) => fire('exported', `${String(options.exportFileName)}.png`));
    const image = chartImage(fc, chart(), document);
    expect(await image?.save('png', 'monthly-revenue.png')).toBe(true);
    expect(fc.batchExport).toHaveBeenCalledWith({
      charts: [{ id: 'chartobject-1' }],
      exportFormat: 'png',
      exportFileName: 'monthly-revenue',
      exportAtClientSide: '1',
      exportMode: 'client',
      exportAction: 'download',
    });
    // Its listeners go when it is done.
    expect([...fc.listeners.values()].every((set) => set.size === 0)).toBe(true);
  });

  it('says no when FusionCharts cancels, throws, or never answers', async () => {
    vi.useFakeTimers();
    const cancelled = chartImage(fusionCharts((_options, fire) => fire('exportcancelled')), chart(), document);
    await expect(cancelled?.save('pdf', 'x.pdf')).resolves.toBe(false);
    const throws = chartImage(fusionCharts(() => { throw new Error('no canvas'); }), chart(), document);
    await expect(throws?.save('jpeg', 'x.jpg')).resolves.toBe(false);
    const silent = chartImage(fusionCharts(), chart(), document);
    const pending = silent?.save('png', 'x.png');
    vi.advanceTimersByTime(10000);
    await expect(pending).resolves.toBe(false);
  });

  it('on an iPad, where FusionCharts sends rasters to its export server, offers only SVG and print', () => {
    const nav = (document.defaultView as Window).navigator;
    Object.defineProperty(nav, 'platform', { configurable: true, get: () => 'MacIntel' });
    Object.defineProperty(nav, 'maxTouchPoints', { configurable: true, get: () => 5 });
    try {
      expect(chartImage(fusionCharts(), chart(), document)?.formats).toEqual(['svg']);
    } finally {
      Reflect.deleteProperty(nav, 'platform');
      Reflect.deleteProperty(nav, 'maxTouchPoints');
    }
  });

  it('prints through the chart\'s own print()', () => {
    const instance = chart();
    chartImage(fusionCharts(), instance, document)?.printChart();
    expect(instance.print).toHaveBeenCalledWith({ hideButtons: true });
  });
});
