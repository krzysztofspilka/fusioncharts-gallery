// @vitest-environment jsdom
/**
 * ui.toolbar, ui.lang and view.configure({ toolbar }) end to end: from FusionLens.init
 * to the strip on a host chart, against the adapter's fake FusionCharts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeChart, FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { Lens, ToolbarItemContext } from '../src/types';

const REVENUE = {
  chart: { caption: 'Monthly revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
  data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: 105000 }],
};

let FusionCharts: FakeFusionCharts;
let lens: Lens | undefined;

function draw(id = 'a'): { container: HTMLElement; chart: FakeChart } {
  const container = document.createElement('div');
  container.id = id;
  document.body.append(container);
  const chart = new FusionCharts({ type: 'column2d', dataFormat: 'json', dataSource: REVENUE });
  chart.renderNow(container);
  return { container, chart };
}
const toolbarNear = (container: HTMLElement): HTMLElement | null =>
  [container.previousElementSibling, container.nextElementSibling].find((node) => node?.getAttribute('data-entry') === 'toolbar') as HTMLElement | null ?? null;
const names = (host: HTMLElement | null): (string | null)[] =>
  Array.from(host?.shadowRoot?.querySelectorAll<HTMLElement>('.fl-toolbar .fl-tool') ?? [])
    .filter((node) => node.getAttribute('data-shed') !== 'true' && node.closest('[hidden]') === null)
    .map((node) => node.getAttribute('aria-label'));

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  lens?.destroy();
  lens = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('ui.toolbar from FusionLens.init', () => {
  it('sets every host chart\'s strip', () => {
    lens = FusionLens.init(FusionCharts, { ui: { toolbar: { preset: 'viewer', position: 'bottom' }, lang: { ask: 'Fragen' } } });
    const { container } = draw();
    const host = container.nextElementSibling as HTMLElement;
    expect(host.getAttribute('data-entry')).toBe('toolbar');
    expect(host.getAttribute('data-position')).toBe('bottom');
    expect(names(host)).toEqual(['Open Lens: Monthly revenue', 'Fragen', 'Chart', 'Figures', 'Export']);
  });

  it('is refused whole when a setting is not valid: nothing is attached', () => {
    lens = FusionLens.init(FusionCharts, { ui: { toolbar: { position: 'middle' } } } as never);
    draw();
    expect(document.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(0);
    expect(lens.diagnostics()).toEqual(expect.arrayContaining([expect.objectContaining({ path: '/ui/toolbar/position', severity: 'error' })]));
  });

  it('reports what this build does not know as a warning, and still attaches', () => {
    lens = FusionLens.init(FusionCharts, { ui: { toolbar: { items: ['check', 'annotate', 'more'] }, lang: { chek: 'x' } } });
    const { container } = draw();
    expect(names(toolbarNear(container))).toEqual(['Check', 'More']);
    const warnings = lens.diagnostics().filter((item) => item.severity === 'warning').map((item) => item.path);
    expect(warnings).toEqual(expect.arrayContaining(['/ui/toolbar/items/1', '/ui/lang/chek']));
  });

  it('maps ui.entry onto the toolbar\'s visibility when ui.toolbar is given, and keeps the old entries when it is not', () => {
    lens = FusionLens.init(FusionCharts, { ui: { entry: 'button', toolbar: {} } });
    const { container } = draw();
    expect(toolbarNear(container)?.getAttribute('data-visibility')).toBe('compact');
    lens.destroy();
    document.body.replaceChildren();
    lens = FusionLens.init(FusionCharts, { ui: { entry: 'hover', toolbar: { visibility: 'always' } } });
    const second = draw('b');
    expect(toolbarNear(second.container)?.getAttribute('data-visibility')).toBe('always');
    lens.destroy();
    document.body.replaceChildren();
    lens = FusionLens.init(FusionCharts, { ui: { entry: 'hover' } });
    const legacy = draw('c');
    const entry = document.querySelector('[data-fusionlens-ui="entry"]') as HTMLElement;
    expect(entry.hasAttribute('data-entry')).toBe(false);
    expect(legacy.container.contains(entry)).toBe(true);
  });

  it('hands a custom item\'s handler the view, and a new handler is a new installation', () => {
    const first = vi.fn<(context: ToolbarItemContext) => void>();
    lens = FusionLens.init(FusionCharts, { ui: { toolbar: { items: ['check', { id: 'share', label: 'Share', icon: 'share', onClick: first }] } } });
    const { container, chart } = draw();
    const view = lens.attach(chart);
    (toolbarNear(container)?.shadowRoot?.querySelector('.fl-tool-custom') as HTMLButtonElement).click();
    expect(first).toHaveBeenCalledWith(expect.objectContaining({ id: 'share', view, title: 'Monthly revenue', brief: null }));
    const second = vi.fn();
    const next = FusionLens.init(FusionCharts, { ui: { toolbar: { items: ['check', { id: 'share', label: 'Share', icon: 'share', onClick: second }] } } });
    expect(next).not.toBe(lens);
    lens = next;
  });
});

describe('view.configure({ toolbar })', () => {
  it('gives one view its own strip over the installation\'s, and null gives it back', () => {
    lens = FusionLens.init(FusionCharts, { ui: { toolbar: { labels: 'text' } } });
    const { container, chart } = draw();
    const other = draw('b');
    const view = lens.attach(chart);
    // FusionCharts can narrow the chart to make room for the strip beside it.
    Object.assign(chart as object, { resizeTo: vi.fn(), width: '100%', height: '400' });
    const box = { left: 0, top: 0, width: 900, height: 400, right: 900, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    container.getBoundingClientRect = () => box;
    view.configure({ toolbar: { preset: 'minimal', position: 'right' } });
    const own = toolbarNear(container) as HTMLElement;
    expect(own.getAttribute('data-position')).toBe('right');
    expect(own.getAttribute('data-mode')).toBe('overlay');
    expect(names(own)).toEqual(['Open Lens: Monthly revenue', 'Ask', 'Export', 'More']);
    // The other chart keeps the installation's.
    expect(toolbarNear(other.container)?.getAttribute('data-position')).toBe('top');
    view.configure({ toolbar: null });
    expect(toolbarNear(container)?.getAttribute('data-position')).toBe('top');
    expect(document.querySelectorAll('[data-entry="toolbar"]').length).toBe(2);
  });

  it('reports settings that are not valid and changes nothing', () => {
    lens = FusionLens.init(FusionCharts);
    const { container, chart } = draw();
    const view = lens.attach(chart);
    const before = toolbarNear(container);
    view.configure({ toolbar: { position: 'middle' } as never });
    expect(toolbarNear(container)).toBe(before);
    expect(lens.diagnostics()).toEqual(expect.arrayContaining([expect.objectContaining({ path: '/toolbar/position', severity: 'error' })]));
    // Anything else is ignored, never thrown.
    expect(() => view.configure(null as never)).not.toThrow();
    expect(() => view.configure({} as never)).not.toThrow();
    expect(toolbarNear(container)).toBe(before);
  });

  it('can put a view\'s strip in a host element, and the answer after the chart', () => {
    lens = FusionLens.init(FusionCharts);
    const header = document.createElement('header');
    header.id = 'app-header';
    document.body.prepend(header);
    const { container, chart } = draw();
    lens.attach(chart).configure({ toolbar: { target: 'app-header' } });
    expect(header.querySelector('[data-entry="toolbar"]')).not.toBeNull();
    expect(container.nextElementSibling?.getAttribute('data-entry')).toBe('toolbar-body');
  });
});
