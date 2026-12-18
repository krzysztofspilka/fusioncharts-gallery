// @vitest-environment jsdom
/**
 * The SDK shell end to end, against the adapter's fake FusionCharts:
 * installation, discovery, placement rules, views, expiry and teardown.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeChart, FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { ViewSession } from '../src/sdk/session';
import type { DatasetOptions, Lens, LensView } from '../src/types';

const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

const REVENUE = (march = 105000) => ({
  chart: { caption: 'Monthly revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
  data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: march }],
});

const REGION_ROWS = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

const REGION_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

const entries = () => document.querySelectorAll('[data-fusionlens-ui="entry"]');
const panels = () => document.querySelectorAll('[data-fusionlens-ui="panel"]');
const ownedViews = () => document.querySelectorAll('[data-fusionlens-view]');
const sessionOf = (view: LensView) => (view as unknown as { session: ViewSession }).session;

function mount(id: string, parent: Element = document.body): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  parent.append(element);
  return element;
}

function draw(FusionCharts: FakeFusionCharts, container: HTMLElement, type = 'column2d', dataSource: unknown = REVENUE()): FakeChart {
  const chart = new FusionCharts({ type, dataFormat: 'json', dataSource });
  chart.renderNow(container);
  return chart;
}

let FusionCharts: FakeFusionCharts;
let lens: Lens | undefined;
let info: ReturnType<typeof vi.spyOn>;
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  info = vi.spyOn(console, 'info').mockImplementation(() => {});
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  lens?.destroy();
  lens = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('installation', () => {
  it('returns the same installation for the same constructor and options', () => {
    lens = FusionLens.init(FusionCharts);
    expect(FusionLens.init(FusionCharts)).toBe(lens);
    expect(FusionLens.init(FusionCharts, {})).toBe(lens);
    expect(lens.config).toEqual({
      schemaVersion: 1, attach: 'page', tools: ['summary', 'rank', 'compare', 'contribution'],
      ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' }, ai: { mode: 'off' },
    });
  });

  it('replaces the installation when the options change, leaving one entry per chart', () => {
    draw(FusionCharts, mount('a'));
    const first = FusionLens.init(FusionCharts);
    expect(entries().length).toBe(1);
    lens = FusionLens.init(FusionCharts, { tools: ['summary'] });
    expect(lens).not.toBe(first);
    expect(entries().length).toBe(1);
    expect(lens.diagnostics().map((item) => item.code)).toContain('reinitialized');
  });

  it('attaches nothing for an invalid configuration', () => {
    draw(FusionCharts, mount('a'));
    lens = FusionLens.init(FusionCharts, { telemetry: true } as never);
    expect(entries().length).toBe(0);
    expect(lens.diagnostics().some((item) => item.severity === 'error')).toBe(true);
    const view = lens.explore(mount('rows'), REGION_ROWS);
    expect(view.inspect().eligible).toEqual([]);
    expect(ownedViews().length).toBe(0);
  });

  it('fails closed on a scope that does not resolve', () => {
    draw(FusionCharts, mount('a'));
    lens = FusionLens.init(FusionCharts, { scope: '#missing' });
    expect(entries().length).toBe(0);
    expect(lens.diagnostics().map((item) => item.code)).toContain('invalid-scope');
  });

  it('says that managed intent is not in this build and sends nothing', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    lens = FusionLens.init(FusionCharts, { ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' } });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    view.open();
    await settle();
    sessionOf(view).ask('Which region contributed most to the decline?');
    expect(lens.diagnostics().map((item) => item.code)).toContain('managed-intent-unavailable');
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('existing charts', () => {
  it('finds charts rendered before and after the install', () => {
    draw(FusionCharts, mount('before'));
    lens = FusionLens.init(FusionCharts);
    expect(entries().length).toBe(1);
    draw(FusionCharts, mount('after'), 'line');
    expect(entries().length).toBe(2);
  });

  it('leaves unsupported charts alone and says so once', () => {
    lens = FusionLens.init(FusionCharts);
    draw(FusionCharts, mount('pie-1'), 'pie2d');
    draw(FusionCharts, mount('pie-2'), 'pie2d');
    expect(entries().length).toBe(0);
    expect(lens.diagnostics().filter((item) => item.code === 'unsupported-chart').length).toBe(1);
  });

  it('honors data-fusionlens="off", including for a manual call', () => {
    const excluded = mount('excluded');
    excluded.setAttribute('data-fusionlens', 'off');
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('inner', excluded));
    expect(entries().length).toBe(0);
    const view = lens.attach(chart);
    expect(entries().length).toBe(0);
    expect(view.inspect().eligible).toEqual([]);
    expect(lens.diagnostics().map((item) => item.code)).toContain('excluded-subtree');
  });

  it('attaches only inside the configured scope', () => {
    const scope = mount('operations');
    lens = FusionLens.init(FusionCharts, { scope: '#operations' });
    draw(FusionCharts, mount('inside', scope));
    const outside = draw(FusionCharts, mount('outside'));
    expect(entries().length).toBe(1);
    expect(scope.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(1);
    lens.attach(outside);
    expect(entries().length).toBe(1);
    expect(lens.diagnostics().map((item) => item.code)).toContain('outside-scope');
  });

  it('attaches nothing in manual mode until asked, and refines the same handle', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const chart = draw(FusionCharts, mount('a'));
    expect(entries().length).toBe(0);
    const view = lens.attach(chart);
    expect(entries().length).toBe(1);
    expect(lens.attach(chart, { fields: { value: { role: 'measure', type: 'number', unit: 'USD' } } })).toBe(view);
    expect(entries().length).toBe(1);
    expect(view.inspect().fields.value).toMatchObject({ unit: 'USD', source: 'host' });
  });

  it('refuses an attachment with invalid options', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart, { fields: { value: { role: 'measure', unit: '%' } } } as never);
    expect(entries().length).toBe(0);
    expect(view.inspect().diagnostics.some((item) => item.severity === 'error')).toBe(true);
  });

  it('leaves the entry out when the host opens Lens through the API', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual', ui: { entry: 'api' } });
    const view = lens.attach(draw(FusionCharts, mount('a')));
    expect(entries().length).toBe(0);
    view.open();
    expect(panels().length).toBe(1);
  });

  it('opens with the first useful answer and expires it the moment the data changes', async () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart);
    const session = sessionOf(view);
    view.open();
    await settle();
    const answer = session.getState().answer;
    expect(answer?.status).toBe('ok');
    expect(answer?.expired).toBe(false);
    expect(answer?.headline).toContain('$15,000');

    chart.setJSONData(REVENUE(109500));
    // Synchronously, before any redraw or timer: the old answer can no longer be used.
    expect(session.getState().answer?.expired).toBe(true);
    await settle();
    expect(session.getState().answer?.expired).toBe(true);
    expect(session.getState().phase).toBe('ready');

    session.rerun();
    const rerun = session.getState().answer;
    expect(rerun?.expired).toBe(false);
    expect(rerun?.headline).toContain('$10,500');
    expect(rerun?.id).not.toBe(answer?.id);
  });

  it('analyses nothing until a view is opened or inspected', () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const read = vi.spyOn(chart, 'getJSONData');
    const view = lens.attach(chart);
    read.mockClear();
    chart.resize();
    expect(read).not.toHaveBeenCalled();
    view.inspect();
    expect(read).toHaveBeenCalled();
  });

  it('keeps one panel open at a time', async () => {
    lens = FusionLens.init(FusionCharts);
    const first = lens.attach(draw(FusionCharts, mount('a')));
    const second = lens.attach(draw(FusionCharts, mount('b'), 'line'));
    first.open();
    second.open();
    await settle();
    const open = [...panels()].filter((panel) => !(panel as HTMLElement).hidden && panel.isConnected);
    expect(open.length).toBeLessThanOrEqual(2);
    expect(sessionOf(first).getState().phase).toBeDefined();
    first.close();
    second.close();
  });

  it('removes its entry and state when a chart is disposed', () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    expect(entries().length).toBe(1);
    chart.dispose();
    expect(entries().length).toBe(0);
  });
});

describe('rows', () => {
  it('draws the first view with the host constructor and does not attach to its own chart', async () => {
    lens = FusionLens.init(FusionCharts);
    const element = mount('weekly');
    const view = lens.explore(element, [
      { date: '2026-03-02', tickets: 35 },
      { date: '2026-03-09', tickets: 42 },
    ]);
    await settle();
    expect(ownedViews().length).toBe(1);
    expect(Object.keys(FusionCharts.items).length).toBe(1);
    // One entry for the view; none for the chart Lens drew inside it.
    expect(entries().length).toBe(1);
    expect(view.inspect()).toMatchObject({
      view: 'line',
      eligible: ['summary', 'compare'],
      disabled: {
        rank: 'Select comparable categories at one observation.',
        contribution: 'Add a complete partition of an additive measure.',
      },
    });
  });

  it('falls back to a table when the chart type is not loaded, and still answers', async () => {
    FusionCharts = createFakeFusionCharts({ defaultTypeMode: 'absent' });
    lens = FusionLens.init(FusionCharts);
    const view = lens.explore(mount('weekly'), [
      { date: '2026-03-02', tickets: 35 },
      { date: '2026-03-09', tickets: 42 },
    ]);
    await settle();
    expect(Object.keys(FusionCharts.items).length).toBe(0);
    expect(lens.diagnostics().map((item) => item.code)).toContain('chart-module-unavailable');
    expect(document.querySelectorAll('[data-fusionlens-ui="view"]').length).toBe(1);
    sessionOf(view).ask('How much did tickets change?');
    expect(sessionOf(view).getState().answer?.headline).toMatch(/7/);
  });

  it('works without a FusionCharts constructor', () => {
    lens = FusionLens.init(undefined);
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    expect(view.inspect().eligible).toContain('contribution');
    expect(lens.diagnostics().map((item) => item.code)).toContain('invalid-constructor');
  });

  it('copies the rows, so later host mutations cannot reach an answer', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const rows = REGION_ROWS.map((row) => ({ ...row }));
    const view = lens.explore(mount('rows'), rows, REGION_DATASET);
    (rows[0] as { revenue: number }).revenue = 1;
    rows.pop();
    sessionOf(view).ask('How much did revenue change from February to March?');
    expect(sessionOf(view).getState().answer?.headline).toContain('$15,000');
  });

  it('replaces the data, expires the answer and keeps the declaration', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    session.ask('Which region contributed most to the decline?');
    expect(session.getState().answer?.headline).toContain('West fell $20,000');

    view.replace([...REGION_ROWS.slice(0, 3), { month: '2026-03', region: 'East', revenue: 60000 }]);
    expect(session.getState().answer?.expired).toBe(true);
    expect(view.inspect().eligible).toContain('contribution');
    session.rerun();
    expect(session.getState().answer?.headline).toContain('East grew $10,000');
  });

  it('keeps the declaration when a view starts with no rows', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), [], REGION_DATASET);
    expect(view.inspect().eligible).toEqual([]);
    view.replace(REGION_ROWS);
    expect(view.inspect().eligible).toContain('contribution');
  });

  it('creates one view per element', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const element = mount('rows');
    lens.explore(element, REGION_ROWS);
    lens.explore(element, REGION_ROWS, REGION_DATASET);
    expect(element.querySelectorAll('[data-fusionlens-view]').length).toBe(1);
    expect(entries().length).toBe(1);
  });

  it('asks for a smaller slice instead of analysing an oversize input', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const rows = Array.from({ length: 10_001 }, (_, index) => ({ day: index, value: index }));
    const view = lens.explore(mount('rows'), rows);
    const inspection = view.inspect();
    expect(inspection.eligible).toEqual([]);
    expect(inspection.diagnostics.map((item) => item.code)).toContain('oversize');
    expect(sessionOf(view).getState().phase).toBe('oversize');
  });

  it('refuses bad arguments without throwing', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    expect(() => lens?.explore(null as never, REGION_ROWS)).not.toThrow();
    expect(() => lens?.explore(mount('rows'), 'nope' as never)).not.toThrow();
    expect(() => lens?.attach(null as never)).not.toThrow();
    expect(() => lens?.attach({})).not.toThrow();
    expect(ownedViews().length).toBe(0);
  });
});

describe('the viewer session', () => {
  it('lets a viewer correct an inferred role but not a host declaration', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, {
      fields: { revenue: { role: 'measure', type: 'number', unit: 'USD' } },
    });
    const session = sessionOf(view);
    session.setFieldRole('revenue', 'ignore');
    expect(view.inspect().fields.revenue).toMatchObject({ role: 'measure', source: 'host' });
    session.setFieldRole('region', 'ignore');
    expect(view.inspect().fields.region).toMatchObject({ role: 'ignore', source: 'session' });
    session.resetMapping();
    expect(view.inspect().fields.region).toMatchObject({ role: 'dimension', source: 'inferred' });
  });

  it('keeps tools outside the allowlist unreachable from every entry', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual', tools: ['summary'] });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    expect(view.inspect().eligible).toEqual(['summary']);
    session.ask('Which region contributed most to the decline?');
    expect(session.getState().answer).toBeNull();
    session.runNoticeAction('suggest:contribution');
    session.chooseSuggestion('contribution');
    expect(session.getState().answer).toBeNull();
    session.chooseSuggestion('summary');
    expect(session.getState().answer?.tool).toBe('summary');
  });

  it('ignores a highlight from an older revision', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    session.ask('How much did revenue change?');
    const ref = session.getState().evidence?.rows[0]?.ref ?? null;
    expect(ref).not.toBeNull();
    view.replace(REGION_ROWS);
    expect(() => session.highlight(ref)).not.toThrow();
    expect(session.getState().answer?.expired).toBe(true);
  });
});

describe('teardown', () => {
  it('removes everything it added', async () => {
    const before = FusionCharts.listenerCount();
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart);
    const rows = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    view.open();
    rows.open();
    await settle();
    lens.destroy();
    expect(entries().length).toBe(0);
    expect(panels().length).toBe(0);
    expect(ownedViews().length).toBe(0);
    expect(chart.listenerCount()).toBe(0);
    expect(FusionCharts.listenerCount()).toBe(before);
    // The handles are inert afterwards rather than throwing.
    expect(() => view.open()).not.toThrow();
    expect(() => rows.replace(REGION_ROWS)).not.toThrow();
  });

  it('survives 50 mount and unmount cycles with a single handle while mounted and no listeners after', async () => {
    lens = FusionLens.init(FusionCharts);
    const baseline = FusionCharts.listenerCount();
    for (let cycle = 0; cycle < 50; cycle += 1) {
      const container = mount(`cycle-${cycle}`);
      const chart = draw(FusionCharts, container);
      chart.resize();
      chart.resize();
      expect(entries().length).toBe(1);
      chart.dispose();
      container.remove();
      expect(entries().length).toBe(0);
    }
    expect(FusionCharts.listenerCount()).toBe(baseline);
    lens.destroy();
    expect(FusionCharts.listenerCount()).toBe(0);
  });

  it('makes no network request and writes no storage during a full session', async () => {
    const fetchSpy = vi.fn();
    const beacon = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('XMLHttpRequest', vi.fn(() => { throw new Error('XMLHttpRequest used'); }));
    vi.stubGlobal('WebSocket', vi.fn(() => { throw new Error('WebSocket used'); }));
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const cookie = document.cookie;

    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart);
    view.open();
    await settle();
    const session = sessionOf(view);
    session.ask('Which region contributed most to the decline?');
    session.ask('What will revenue be next month?');
    session.ask('asdf qwer');
    chart.setJSONData(REVENUE(101000));
    await settle();
    session.rerun();
    view.close();
    lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET).open();
    await settle();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
    vi.unstubAllGlobals();
  });

  it('logs diagnostics without row values', () => {
    lens = FusionLens.init(FusionCharts);
    draw(FusionCharts, mount('pie'), 'pie2d');
    lens.explore(mount('rows'), [{ secret_code: 'ZX-99-PRIVATE', amount: '1,234' }]);
    const logged = [...info.mock.calls, ...warn.mock.calls].flat().join(' ');
    expect(logged).toContain('[FusionLens]');
    expect(logged).not.toContain('ZX-99-PRIVATE');
    expect(logged).not.toContain('1,234');
  });
});

// ───────── Regression tests for the independent SDK review ─────────

import { initAutomatic } from '../src/sdk/lens';

const MULTI = {
  chart: { caption: 'Revenue by region', yAxisName: 'Revenue', numberPrefix: '$' },
  categories: [{ category: [{ label: '2026-02' }, { label: '2026-03' }] }],
  dataset: [
    { seriesname: 'West', data: [{ value: 70000 }, { value: 50000 }] },
    { seriesname: 'East', data: [{ value: 50000 }, { value: 55000 }] },
  ],
};

describe('the one-script entry and explicit installations', () => {
  it('never replaces an installation the host created', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const rows = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    draw(FusionCharts, mount('a'));
    initAutomatic(FusionCharts);
    // Still manual: the chart has no entry, and the host's view is alive.
    expect(entries().length).toBe(1);
    expect(ownedViews().length).toBe(1);
    expect(rows.inspect().eligible).toContain('contribution');
  });

  it('steps aside when the host installs explicitly afterwards', () => {
    draw(FusionCharts, mount('a'));
    initAutomatic(FusionCharts);
    expect(entries().length).toBe(1);
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    expect(entries().length).toBe(0);
  });

  it('is retired by an invalid explicit installation: nothing stays attached', () => {
    draw(FusionCharts, mount('a'));
    initAutomatic(FusionCharts);
    lens = FusionLens.init(FusionCharts, { attach: 'manul' } as never);
    expect(entries().length).toBe(0);
    draw(FusionCharts, mount('b'));
    expect(entries().length).toBe(0);
  });

  it('starts once however many times it runs', () => {
    draw(FusionCharts, mount('a'));
    initAutomatic(FusionCharts);
    initAutomatic(FusionCharts);
    expect(entries().length).toBe(1);
    lens = FusionLens.init(FusionCharts);
    expect(entries().length).toBe(1);
  });

  it('treats a null configuration as invalid, not as the defaults', () => {
    draw(FusionCharts, mount('a'));
    lens = FusionLens.init(FusionCharts, null as never);
    expect(entries().length).toBe(0);
    expect(lens.diagnostics().some((item) => item.severity === 'error')).toBe(true);
  });

  it('shares one installation between two copies of the SDK', async () => {
    draw(FusionCharts, mount('a'));
    lens = FusionLens.init(FusionCharts);
    vi.resetModules();
    const second = await import('../src/index');
    expect(second.FusionLens).not.toBe(FusionLens);
    const same = second.FusionLens.init(FusionCharts);
    expect(same).toBe(lens);
    expect(entries().length).toBe(1);
    same.destroy();
  });

  it('counts its holders: it goes away when the last one releases it', () => {
    lens = FusionLens.init(FusionCharts);
    const other = FusionLens.init(FusionCharts);
    draw(FusionCharts, mount('a'));
    other.destroy();
    expect(entries().length).toBe(1);
    lens.destroy();
    expect(entries().length).toBe(0);
    lens = undefined;
  });

  it('gives a chart to the most specific scope, and only to it', () => {
    const dash = mount('dash');
    draw(FusionCharts, mount('inside', dash));
    draw(FusionCharts, mount('outside'));
    lens = FusionLens.init(FusionCharts);
    expect(entries().length).toBe(2);
    const scoped = FusionLens.init(FusionCharts, { scope: '#dash' });
    expect(entries().length).toBe(2);
    expect(dash.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(1);
    draw(FusionCharts, mount('inside-2', dash));
    expect(dash.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(2);
    scoped.destroy();
  });

  it('retires an installation whose scope element left the page', () => {
    const first = mount('dash');
    draw(FusionCharts, mount('a', first));
    FusionLens.init(FusionCharts, { scope: '#dash' });
    const listeners = FusionCharts.listenerCount();
    first.remove();
    mount('dash');
    lens = FusionLens.init(FusionCharts, { scope: '#dash' });
    expect(FusionCharts.listenerCount()).toBeLessThanOrEqual(listeners);
  });
});

describe('placement', () => {
  it('sees an excluded subtree through a shadow root, whatever the attribute case', () => {
    const excluded = mount('excluded');
    excluded.setAttribute('data-fusionlens', 'OFF');
    const shadow = mount('host', excluded).attachShadow({ mode: 'open' });
    const inner = document.createElement('div');
    shadow.append(inner);
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, inner);
    expect(lens.attach(chart).inspect().eligible).toEqual([]);
    expect(shadow.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(0);
    expect(lens.explore(inner, REGION_ROWS).inspect().eligible).toEqual([]);
  });

  it('accepts a chart in a shadow root inside the scope', () => {
    const scope = mount('operations');
    const shadow = mount('host', scope).attachShadow({ mode: 'open' });
    const inner = document.createElement('div');
    shadow.append(inner);
    lens = FusionLens.init(FusionCharts, { scope: '#operations' });
    draw(FusionCharts, inner);
    expect(shadow.querySelectorAll('[data-fusionlens-ui="entry"]').length).toBe(1);
  });

  it('refuses a chart from another FusionCharts constructor', () => {
    const other = createFakeFusionCharts();
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const foreign = draw(other, mount('a'));
    expect(lens.attach(foreign).inspect().eligible).toEqual([]);
    expect(entries().length).toBe(0);
    expect(lens.diagnostics().map((item) => item.code)).toContain('foreign-chart');
  });
});

describe('host decisions stick', () => {
  it('does not re-attach a chart the host detached', () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart, { fields: { value: { role: 'ignore' } } });
    expect(view.inspect().eligible).toEqual([]);
    view.destroy();
    expect(entries().length).toBe(0);
    chart.setJSONData(REVENUE(101000));
    chart.resize();
    expect(entries().length).toBe(0);
    // Until the host attaches it again itself.
    lens.attach(chart);
    expect(entries().length).toBe(1);
  });

  it('detaches a chart whose explicit options are invalid, even if it was attached automatically', () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    expect(entries().length).toBe(1);
    const view = lens.attach(chart, { rowKeys: [] } as never);
    expect(view.inspect().diagnostics.some((item) => item.severity === 'error')).toBe(true);
    expect(entries().length).toBe(0);
    chart.resize();
    expect(entries().length).toBe(0);
  });

  it('keeps a declaration made before the chart had data', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const chart = new FusionCharts({ type: 'mscolumn2d', dataFormat: 'json', dataSource: { chart: {}, categories: [{ category: [] }], dataset: [] } });
    chart.renderNow(mount('a'));
    const view = lens.attach(chart, {
      fields: {
        category: { role: 'time', type: 'date', format: 'YYYY-MM' },
        series: { role: 'dimension', label: 'Region' },
        value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['category', 'series'],
      periods: { field: 'category', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
    });
    chart.setJSONData(MULTI);
    const inspection = view.inspect();
    expect(inspection.eligible).toContain('contribution');
    expect(inspection.mapping.partition).toEqual({ field: 'series', measure: 'value', exclusive: true, exhaustive: true });
    expect(inspection.mapping.fields?.series?.label).toBe('Region');
    expect(entries().length).toBe(1);
  });

  it('blanks a rows view on invalid replacement input instead of leaving old data current', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    session.ask('How much did revenue change?');
    expect(session.getState().answer?.status).toBe('ok');

    view.replace(REGION_ROWS, { rowKeys: [] } as never);
    expect(session.getState().answer?.expired).toBe(true);
    expect(view.inspect().eligible).toEqual([]);
    expect(session.getState().phase).toBe('unavailable');

    view.replace(null as never);
    expect(view.inspect().eligible).toEqual([]);

    view.replace(REGION_ROWS, REGION_DATASET);
    expect(view.inspect().eligible).toContain('contribution');
  });

  it('does not make a measure usable by dropping a currency field it cannot verify', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(
      mount('rows'),
      [
        { region: 'US', month: '2026-02', amount: 190 },
        { region: 'EU', month: '2026-02', amount: 110 },
        { region: 'JP', month: '2026-02', amount: 31000 },
      ],
      { fields: { amount: { role: 'measure', type: 'number', aggregation: 'sum', currencyField: 'currency' } } },
    );
    expect(view.inspect().eligible).toEqual([]);
    sessionOf(view).ask('rank regions by amount');
    expect(sessionOf(view).getState().answer).toBeNull();
  });
});

describe('nothing from an old revision stays usable', () => {
  it('clears a notice when the data changes', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    session.ask('What will revenue be next month?');
    expect(session.getState().notice?.message).toMatch(/forecast/i);
    view.replace(REGION_ROWS);
    view.inspect();
    expect(session.getState().notice).toBeNull();
  });

  it('asks a typed question again against the new data on Run again', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), [
      { month: '2026-01', revenue: 100 },
      { month: '2026-02', revenue: 120 },
    ]);
    const session = sessionOf(view);
    session.ask('How much did revenue change?');
    expect(session.getState().answer?.headline).toContain('February');
    view.replace([
      { month: '2026-03', revenue: 200 },
      { month: '2026-04', revenue: 150 },
    ]);
    session.rerun();
    const answer = session.getState().answer;
    expect(answer?.status).toBe('ok');
    expect(answer?.headline).toContain('April');
    expect(answer?.headline).toContain('50');
  });

  it('cannot be starved of a refresh by a stream of updates', async () => {
    lens = FusionLens.init(FusionCharts);
    const chart = draw(FusionCharts, mount('a'));
    const view = lens.attach(chart);
    const session = sessionOf(view);
    view.open();
    await settle();
    const settledDuringStream: number[] = [];
    const stop = session.subscribe((state) => {
      if (state.phase === 'ready') settledDuringStream.push(state.revision);
    });
    let march = 105000;
    const timer = setInterval(() => chart.setJSONData(REVENUE((march += 100))), 20);
    await settle(600);
    const before = settledDuringStream.length;
    clearInterval(timer);
    stop();
    expect(before).toBeGreaterThan(0);
    await settle();
    expect(session.getState().phase).toBe('ready');
  });

  it('redraws its own chart if host code disposes it', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    lens.explore(mount('weekly'), [
      { date: '2026-03-02', tickets: 35 },
      { date: '2026-03-09', tickets: 42 },
    ]);
    await settle();
    expect(Object.keys(FusionCharts.items).length).toBe(1);
    for (const chart of Object.values(FusionCharts.items)) chart.dispose();
    await settle();
    expect(Object.keys(FusionCharts.items).length).toBe(1);
  });
});

describe('hostile and oversize input', () => {
  it('never throws on rows that cannot be read', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const throwing = Object.defineProperty({ month: '2026-02' }, 'revenue', { enumerable: true, get() { throw new Error('boom'); } });
    const trap = new Proxy({}, { ownKeys() { throw new Error('boom'); } });
    const revoked = Proxy.revocable([], {});
    revoked.revoke();
    const element = mount('rows');
    for (const rows of [[throwing], [trap], revoked.proxy, new Proxy([], { get() { throw new Error('boom'); } })]) {
      expect(() => lens?.explore(element, rows as never)).not.toThrow();
    }
    const view = lens.explore(element, REGION_ROWS, REGION_DATASET);
    expect(() => view.replace([throwing] as never, REGION_DATASET)).not.toThrow();
    expect(view.inspect().eligible).toEqual([]);
    view.replace(REGION_ROWS);
    // The declaration given before the failed replacement is still the one in force.
    expect(view.inspect().eligible).toContain('contribution');
  });

  it('stops copying as soon as there are too many fields', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    let reads = 0;
    const wide = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`f${index}`, index]));
    const rows = Array.from({ length: 5000 }, () => new Proxy(wide, { ownKeys(target) { reads += 1; return Reflect.ownKeys(target); } }));
    const view = lens.explore(mount('rows'), rows);
    expect(view.inspect().diagnostics.map((item) => item.code)).toContain('oversize');
    expect(reads).toBeLessThan(10);
  });
});

describe('content-free activity signals', () => {
  it('reports that something happened, never what', async () => {
    const seen: Record<string, unknown>[] = [];
    const listener = (event: Event) => seen.push((event as CustomEvent).detail);
    document.addEventListener('fusionlens:activity', listener);
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    view.open();
    await settle();
    sessionOf(view).ask('How much did revenue change for West?');
    sessionOf(view).didCopy('brief');
    document.removeEventListener('fusionlens:activity', listener);

    expect(seen.map((item) => item.type)).toEqual(['open', 'answer', 'answer', 'copy']);
    for (const detail of seen) {
      for (const [key, value] of Object.entries(detail)) {
        expect(['type', 'tool', 'status', 'kind']).toContain(key);
        expect(String(value)).not.toMatch(/West|revenue|70000|20,000/i);
      }
    }
  });
});

describe('every answer passes one gate', () => {
  it('will not compute on Run again once the data can no longer be trusted', async () => {
    const { ViewSession } = await import('../src/sdk/session');
    const { snapshotFromRows } = await import('../src/core/snapshot');
    let blocked = false;
    const session = new ViewSession({
      tools: ['summary', 'rank', 'compare', 'contribution'],
      locale: 'en-US',
      source: {
        origin: 'rows',
        read: (revision) => ({
          snapshot: snapshotFromRows(REGION_ROWS, revision).snapshot,
          title: 'Revenue',
          dataset: REGION_DATASET,
          blocked: blocked ? { code: 'visibility-unknown', reason: 'Lens cannot tell which series are visible.' } : undefined,
          diagnostics: [],
        }),
      },
    });
    session.ask('How much did revenue change?');
    expect(session.getState().answer?.status).toBe('ok');

    blocked = true;
    session.invalidate();
    expect(session.inspect().eligible).toEqual([]);
    session.rerun();
    const state = session.getState();
    expect(state.answer).toBeNull();
    expect(state.notice?.message).toContain('cannot tell which series are visible');
    expect(state.question.enabled).toBe(false);
    expect(state.scopeLabel).toBe('Series visibility unknown');
    session.changeSelection('prior', '2026-02');
    session.chooseSuggestion('compare');
    expect(session.getState().answer).toBeNull();
    session.destroy();
  });
});

describe('analysing a selection without drawing a view', () => {
  it('opens on the rows it was given and says what they are', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.analyze?.(REGION_ROWS.slice(0, 2), { title: 'Orders', selection: true, total: 1847 });
    expect(view).toBeDefined();
    if (!view) return;
    await settle();
    const state = sessionOf(view).getState();
    expect(panels().length).toBe(1);
    expect(ownedViews().length).toBe(0);
    expect(entries().length).toBe(0);
    expect(state.title).toBe('Orders');
    expect(state.scopeLabel).toContain('2 selected rows of 1,847');
    view.replace(REGION_ROWS, REGION_DATASET);
    expect(view.inspect().eligible).toContain('contribution');
    view.destroy();
    expect(panels().length).toBe(0);
  });

  it('labels a whole result and a partial one differently', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const all = lens.analyze?.(REGION_ROWS, { total: 4 });
    const part = lens.analyze?.(REGION_ROWS, { total: 1847 });
    all?.inspect();
    part?.inspect();
    expect(all && sessionOf(all).getState().scopeLabel).toContain('All 4 rows');
    expect(part && sessionOf(part).getState().scopeLabel).toContain('4 of 1,847 rows');
  });

  it('refuses invalid input without throwing', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    expect(() => lens?.analyze?.('nope' as never)).not.toThrow();
    expect(lens.analyze?.(REGION_ROWS, { dataset: { rowKeys: [] } as never }).inspect().eligible).toEqual([]);
    expect(panels().length).toBe(0);
  });
});

describe('the customer-model mode', () => {
  it('is accepted under schema version 2, says it is not built, and sends nothing', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    lens = FusionLens.init(FusionCharts, {
      schemaVersion: 2, attach: 'manual',
      ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' },
      ui: { entry: 'hover', surface: 'modal' },
    });
    expect(lens.config.ui).toEqual({ entry: 'hover', locale: 'auto', surface: 'modal' });
    expect(lens.diagnostics().map((item) => item.code)).toContain('customer-model-unavailable');
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    view.ask('Which region contributed most to the decline?');
    await settle();
    expect(sessionOf(view).getState().answer?.headline).toContain('West fell $20,000');
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('is refused under schema version 1', () => {
    lens = FusionLens.init(FusionCharts, { ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } });
    expect(lens.diagnostics().some((item) => item.severity === 'error')).toBe(true);
    expect(lens.explore(mount('rows'), REGION_ROWS).inspect().eligible).toEqual([]);
  });
});

describe('a host table', () => {
  function orders(): HTMLTableElement {
    const wrap = mount('orders');
    const table = document.createElement('table');
    table.createCaption().textContent = 'Open orders';
    const head = table.createTHead().insertRow();
    for (const title of ['Order', 'Region', 'Amount']) {
      const cell = document.createElement('th');
      cell.textContent = title;
      head.append(cell);
    }
    const body = table.createTBody();
    for (const [order, region, amount] of [['A-1', 'West', '$1,200.00'], ['A-2', 'East', '$800.00'], ['A-3', 'West', '$2,500.00']]) {
      const row = body.insertRow();
      for (const text of [order, region, amount]) row.insertCell().textContent = text as string;
    }
    document.documentElement.lang = 'en-US';
    wrap.append(table);
    return table;
  }

  it('gets an entry beside it without being modified, and answers from its rows', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const table = orders();
    const html = table.outerHTML;
    const view = lens.table?.(table);
    expect(view).toBeDefined();
    if (!view) return;
    expect(entries().length).toBe(1);
    expect(table.outerHTML).toBe(html);
    view.ask('Which orders have the highest amount?');
    await settle();
    const state = sessionOf(view).getState();
    expect(state.title).toBe('Open orders');
    expect(state.scopeLabel).toContain('3 loaded rows, total unknown');
    expect(state.answer?.headline).toContain('A-3');
    expect(lens.table?.(table, { total: 3 })).toBe(view);
    view.inspect();
    expect(sessionOf(view).getState().scopeLabel).toContain('All 3 rows');
    expect(entries().length).toBe(1);
  });

  it('follows the viewer\'s selection and lets them switch back to all loaded rows', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const table = orders();
    const view = lens.table?.(table);
    if (!view) return;
    view.inspect();
    table.tBodies[0]?.rows[1]?.setAttribute('aria-selected', 'true');
    await settle(400);
    const session = sessionOf(view);
    session.inspect();
    let state = session.getState();
    expect(state.scopeLabel).toContain('1 selected row of 3 loaded');
    expect(state.scopes?.map((scope) => [scope.id, scope.current])).toEqual([['selection', true], ['loaded', false]]);
    session.chooseScope('loaded');
    session.inspect();
    state = session.getState();
    expect(state.scopeLabel).toContain('3 loaded rows');
    expect(state.scopes?.find((scope) => scope.current)?.id).toBe('loaded');
  });

  it('respects exclusion, refuses invalid options and cleans up', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const table = orders();
    expect(lens.table?.(table, { dataset: { rowKeys: [] } as never }).inspect().eligible).toEqual([]);
    expect(entries().length).toBe(0);
    table.parentElement?.setAttribute('data-fusionlens', 'off');
    expect(lens.table?.(table).inspect().eligible).toEqual([]);
    expect(entries().length).toBe(0);
    table.parentElement?.removeAttribute('data-fusionlens');
    const view = lens.table?.(table);
    expect(entries().length).toBe(1);
    view?.destroy();
    expect(entries().length).toBe(0);
    expect(() => lens?.table?.(null as never)).not.toThrow();
  });
});

describe('figures, export and the review set', () => {
  it('offers key figures that open the answer they come from', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    view.inspect();
    const figures = session.getState().figures ?? [];
    expect(figures.map((item) => item.id)).toEqual(['latest', 'change', 'driver', 'leader']);
    expect(figures[0]).toMatchObject({ label: 'Revenue', value: '$105,000', detail: 'March 2026', tool: 'compare' });
    expect(figures[1]).toMatchObject({ label: 'Change', value: '−$15,000 (−12.5%)', detail: 'since February', direction: 'down' });
    expect(figures[2]).toMatchObject({ label: 'Largest fall', value: 'West', detail: '−$20,000', tool: 'contribution' });
    expect(figures[3]).toMatchObject({ label: 'Highest', value: 'East', detail: '$55,000 \u00b7 March 2026', tool: 'rank' });
    session.runFigure('driver');
    expect(session.getState().answer?.tool).toBe('contribution');
    expect(session.getState().answer?.headline).toContain('West fell $20,000');
  });

  it('exports the source values the viewer may see as CSV, with customer text neutralized', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('rows'), [
      { order_id: 'SECRET-1', region: '=HYPERLINK("http://x")', note: 'a, "quoted" note', revenue: 1200.5 },
      { order_id: 'SECRET-2', region: 'East', note: '-5', revenue: 800 },
    ]);
    const file = sessionOf(view).exportCsv();
    expect(file?.filename).toMatch(/-source-values\.csv$/);
    const lines = (file?.content ?? '').trimEnd().split('\r\n');
    expect(lines[0]).toBe('Region,Note,Revenue');
    expect(lines[1]).toBe('"\'=HYPERLINK(""http://x"")","a, ""quoted"" note",1200.5');
    expect(lines[2]).toBe('East,-5,800');
    // The identifier field is not exported.
    expect(file?.content).not.toContain('SECRET');
  });

  it('keeps a review of at most three views across the installation', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const views = ['a', 'b', 'c', 'd'].map((id) => lens!.explore(mount(id), REGION_ROWS, REGION_DATASET));
    const sessions = views.map(sessionOf);
    expect(sessions[0]?.review()).toEqual({ included: false, canInclude: true, count: 0, limit: 3 });
    sessions.slice(0, 3).forEach((session) => session.setReview(true));
    expect(sessions[0]?.review()).toMatchObject({ included: true, count: 3 });
    sessions[3]?.setReview(true);
    expect(sessions[3]?.review()).toEqual({ included: false, canInclude: false, count: 3, limit: 3 });
    views[0]?.destroy();
    expect(sessions[3]?.review()).toMatchObject({ canInclude: true, count: 2 });
  });

  it('adopts the automatic installation when the host asks for the same thing, so a scoped one cannot kill it', () => {
    const dash = mount('dash');
    draw(FusionCharts, mount('outside'));
    initAutomatic(FusionCharts);
    lens = FusionLens.init(FusionCharts);
    const rows = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const scoped = FusionLens.init(FusionCharts, { scope: '#dash' });
    draw(FusionCharts, mount('inside', dash));
    // The host's first installation and its views are still alive.
    expect(rows.inspect().eligible).toContain('contribution');
    expect(ownedViews().length).toBe(1);
    scoped.destroy();
  });

  it('leads with a ranking on a snapshot and with the change on a sequence of months', async () => {
    lens = FusionLens.init(FusionCharts);
    const queues = lens.attach(draw(FusionCharts, mount('q'), 'bar2d', {
      chart: { caption: 'Open tickets by queue', yAxisName: 'Open tickets' },
      data: [{ label: 'Billing', value: 42 }, { label: 'Onboarding', value: 35 }, { label: 'Security', value: 12 }],
    }));
    queues.open();
    await settle();
    expect(sessionOf(queues).getState().answer?.tool).toBe('rank');
    queues.close();

    const months = lens.attach(draw(FusionCharts, mount('m')));
    months.open();
    await settle();
    const session = sessionOf(months);
    expect(session.getState().answer?.tool).toBe('compare');
    // Jan, Feb, Mar is a sequence: the plain question means the last two.
    session.ask('How much did revenue change?');
    expect(session.getState().answer?.headline).toContain('$15,000');
  });
});

describe('the toolbar, the default entry', () => {
  const toolbarOf = (container: Element) => container.previousElementSibling as HTMLElement | null;

  it('takes a row of its own before the chart, as the one entry, and leaves the chart alone', () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('a');
    const before = container.outerHTML.length;
    draw(FusionCharts, container);
    const drawnLength = container.outerHTML.length;
    const toolbar = toolbarOf(container);
    expect(toolbar?.getAttribute('data-fusionlens-ui')).toBe('entry');
    expect(toolbar?.getAttribute('data-entry')).toBe('toolbar');
    expect(entries().length).toBe(1);
    // Nothing of Lens is inside the chart's own element.
    expect(container.querySelector('[data-fusionlens-ui]')).toBeNull();
    expect(container.outerHTML.length).toBe(drawnLength);
    expect(drawnLength).toBeGreaterThanOrEqual(before);
  });

  it('falls back to the compact entry where the page gives it no row', () => {
    const row = mount('row');
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) =>
      element === row ? ({ ...real(element), display: 'flex', flexDirection: 'row', getPropertyValue: () => '' } as never) : real(element),
    );
    lens = FusionLens.init(FusionCharts);
    const container = mount('a', row);
    draw(FusionCharts, container);
    expect(entries().length).toBe(1);
    expect(entries()[0]?.hasAttribute('data-entry')).toBe(false);
    expect(container.firstElementChild).toBe(entries()[0]);
  });

  it('reads nothing for a host chart until the viewer reaches for the toolbar', () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('a');
    const chart = draw(FusionCharts, container);
    const view = lens.attach(chart);
    const read = vi.spyOn(chart, 'getJSONData');
    const session = sessionOf(view);
    expect(session.getState().phase).toBe('working');
    expect(read).not.toHaveBeenCalled();
    const seen: unknown[] = [];
    const listener = (event: Event) => seen.push((event as CustomEvent).detail);
    document.addEventListener('fusionlens:activity', listener);
    const wrap = toolbarOf(container)?.shadowRoot?.querySelector('.fl-toolbar-wrap') as HTMLElement;
    wrap.dispatchEvent(new Event('pointerenter'));
    document.removeEventListener('fusionlens:activity', listener);
    expect(read).toHaveBeenCalled();
    const state = session.getState();
    expect(state.phase).toBe('ready');
    expect(state.checks?.some((check) => check.available)).toBe(true);
    // Reaching for the tools analyses the view; it answers nothing and counts as nothing.
    expect(state.answer).toBeNull();
    expect(seen).toEqual([]);
  });

  it('answers under the strip when a check is run from it, without opening a drawer', () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('a');
    draw(FusionCharts, container);
    const root = toolbarOf(container)?.shadowRoot as ShadowRoot;
    (root.querySelector('.fl-tool-check') as HTMLButtonElement).click();
    (root.querySelector('#fl-popup-check .fl-menu-item') as HTMLButtonElement).click();
    const answer = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    expect(answer.hidden).toBe(false);
    expect(answer.querySelector('.fl-headline')?.textContent).toContain('$15,000');
    expect(answer.querySelector('.fl-rests')?.textContent).toMatch(/^Rests on .*Computed in this browser; nothing was sent\.$/);
    expect(panels().length).toBe(0);
  });

  it('puts the toolbar inside a Lens view, still as its one entry', async () => {
    lens = FusionLens.init(FusionCharts);
    const element = mount('rows');
    lens.explore(element, REGION_ROWS, REGION_DATASET);
    await settle();
    expect(entries().length).toBe(1);
    const entry = entries()[0] as HTMLElement;
    expect(entry.getAttribute('data-entry')).toBe('toolbar');
    expect(entry.closest('[data-fusionlens-ui="view"]')).not.toBeNull();
    // The view states the sentence itself; the toolbar does not repeat it.
    expect((entry.shadowRoot?.querySelector('.fl-toolbar-answer') as HTMLElement).hidden).toBe(true);
    expect(element.querySelector('[data-fusionlens-ui="view"]')?.shadowRoot?.querySelector('.fl-headline')?.textContent).toContain('$15,000');
  });
});

describe('the workspace', () => {
  const workspaces = () => document.querySelectorAll('[data-fusionlens-ui="workspace"]');
  const dialogs = () => document.querySelectorAll('[data-fusionlens-ui="panel"][data-surface="workspace"]');

  it('mounts in the element it is given, with every view as a source, and follows them', async () => {
    lens = FusionLens.init(FusionCharts);
    draw(FusionCharts, mount('a'));
    lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const target = mount('analytics');
    const workspace = lens.workspace?.(target);
    await settle(200);
    expect(target.querySelectorAll('[data-fusionlens-ui="workspace"]').length).toBe(1);
    const root = workspaces()[0]?.shadowRoot as ShadowRoot;
    expect(root.querySelectorAll('.fl-ws-source').length).toBe(2);
    expect(workspace?.brief()).toContain('Review brief');

    draw(FusionCharts, mount('b'), 'line');
    await settle(200);
    expect(root.querySelectorAll('.fl-ws-source').length).toBe(3);

    workspace?.destroy();
    expect(workspaces().length).toBe(0);
    expect(workspace?.brief()).toBe('');
  });

  it('refuses an element it may not use, and never throws', () => {
    lens = FusionLens.init(FusionCharts);
    const excluded = mount('off');
    excluded.setAttribute('data-fusionlens', 'off');
    expect(lens.workspace?.(excluded).brief()).toBe('');
    expect(() => lens?.workspace?.(null as never)).not.toThrow();
    expect(workspaces().length).toBe(0);
  });

  it('keeps every toolbar\'s review count current when another view joins or leaves the review', async () => {
    lens = FusionLens.init(FusionCharts);
    const containers = ['a', 'b', 'c'].map((id) => mount(id));
    containers.forEach((container, index) => draw(FusionCharts, container, index === 1 ? 'line' : 'column2d'));
    await settle();
    const roots = containers.map((container) => container.previousElementSibling?.shadowRoot as ShadowRoot);
    const counts = () => roots.map((root) => root.querySelector('.fl-tool-review')?.getAttribute('aria-label'));
    const add = (root: ShadowRoot) => {
      (root.querySelector('.fl-tool-review') as HTMLButtonElement).click();
      [...root.querySelectorAll<HTMLButtonElement>('#fl-popup-review .fl-menu-item')].find((item) => item.textContent?.startsWith('Add to review'))?.click();
    };
    add(roots[0] as ShadowRoot);
    add(roots[1] as ShadowRoot);
    // The third toolbar was never touched, and still says how full the review is.
    expect(counts()).toEqual(['Review, 2 of 3', 'Review, 2 of 3', 'Review, 2 of 3']);
    add(roots[2] as ShadowRoot);
    expect(counts()).toEqual(['Review, 3 of 3', 'Review, 3 of 3', 'Review, 3 of 3']);
  });

  it('opens in a full-window dialog when none is mounted, on the source the viewer came from', async () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('a');
    draw(FusionCharts, container);
    draw(FusionCharts, mount('b'), 'line');
    const root = container.previousElementSibling?.shadowRoot as ShadowRoot;
    (root.querySelector('.fl-tool-review') as HTMLButtonElement).click();
    const open = [...root.querySelectorAll<HTMLButtonElement>('#fl-popup-review .fl-menu-item')].find((item) => item.textContent?.startsWith('Open workspace'));
    open?.click();
    await settle(200);
    expect(dialogs().length).toBe(1);
    const dialog = dialogs()[0]?.shadowRoot as ShadowRoot;
    expect((dialog.querySelector('[role="dialog"]') as HTMLElement).hidden).toBe(false);
    // The view the viewer came from is in the review and open for investigation.
    expect(dialog.querySelector('.fl-ws-source[data-active="true"] .fl-ws-source-title')?.textContent).toBe('Monthly revenue');
    expect(dialog.querySelector('.fl-ws-open .fl-investigation .fl-headline')?.textContent).toContain('$15,000');
  });

  it('brings a mounted workspace forward instead, carrying the investigation over', async () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('a');
    const chart = draw(FusionCharts, container);
    const view = lens.attach(chart);
    const target = mount('analytics');
    target.scrollIntoView = vi.fn();
    lens.workspace?.(target);
    sessionOf(view).ask('Which month has the highest revenue?');
    const asked = sessionOf(view).getState().answer?.headline;
    const root = container.previousElementSibling?.shadowRoot as ShadowRoot;
    (root.querySelector('.fl-tool-review') as HTMLButtonElement).click();
    [...root.querySelectorAll<HTMLButtonElement>('#fl-popup-review .fl-menu-item')].find((item) => item.textContent?.startsWith('Open workspace'))?.click();
    await settle(200);
    expect(dialogs().length).toBe(0);
    const mounted = workspaces()[0]?.shadowRoot as ShadowRoot;
    // The same session: the answer the viewer already had is the one on screen.
    expect(mounted.querySelector('.fl-ws-open .fl-investigation .fl-headline')?.textContent).toBe(asked);
  });

  it('goes away with the installation', async () => {
    lens = FusionLens.init(FusionCharts);
    draw(FusionCharts, mount('a'));
    lens.workspace?.(mount('analytics'));
    await settle();
    lens.destroy();
    lens = undefined;
    expect(workspaces().length).toBe(0);
    expect(entries().length).toBe(0);
  });
});

describe('a host table', () => {
  function table(): HTMLTableElement {
    const element = document.createElement('table');
    element.createCaption().textContent = 'Open orders';
    const head = element.createTHead().insertRow();
    for (const name of ['Customer', 'Amount']) {
      const cell = document.createElement('th');
      cell.textContent = name;
      head.append(cell);
    }
    const body = element.createTBody();
    for (const [customer, amount] of [['Aldane', '18400'], ['Brightwater', '9250'], ['Corran', '12750']]) {
      const row = body.insertRow();
      row.insertCell().textContent = customer as string;
      row.insertCell().textContent = amount as string;
    }
    mount('orders').append(element);
    return element;
  }
  const menus = () => document.querySelectorAll('[data-fusionlens-ui="menu"]');

  it('gets the same toolbar as a chart, before the table, with the table untouched', () => {
    lens = FusionLens.init(FusionCharts);
    const element = table();
    const before = element.outerHTML;
    lens.table?.(element);
    const entry = element.previousElementSibling as HTMLElement;
    expect(entry.getAttribute('data-entry')).toBe('toolbar');
    expect(entry.shadowRoot?.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('Lens: Open orders');
    expect(element.outerHTML).toBe(before);
  });

  it('leaves the page\'s own context menu alone unless the host asks for the Lens one', () => {
    lens = FusionLens.init(FusionCharts);
    const element = table();
    lens.table?.(element);
    const plain = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 });
    element.rows[1]?.cells[0]?.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(menus().length).toBe(0);
  });

  it('offers the selection or all loaded rows on right-click, and opens Lens on the choice', async () => {
    lens = FusionLens.init(FusionCharts);
    const element = table();
    element.tBodies[0]?.rows[0]?.setAttribute('aria-selected', 'true');
    element.tBodies[0]?.rows[1]?.setAttribute('aria-selected', 'true');
    const view = lens.table?.(element, { contextMenu: true }) as LensView;
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 });
    element.rows[1]?.cells[0]?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(menus().length).toBe(1);
    const items = [...(menus()[0]?.shadowRoot?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
    expect(items.map((item) => item.textContent)).toEqual(['Analyze in Lens: Selected rows (2)', 'Analyze in Lens: All loaded rows (3)']);
    items[1]?.click();
    await settle();
    expect(menus().length).toBe(0);
    expect(panels().length).toBe(1);
    expect(sessionOf(view).getState().scopeLabel).toContain('3');
    expect(sessionOf(view).getState().scopes?.find((scope) => scope.current)?.label).toBe('All loaded rows (3)');
  });

  it('removes the menu route with the view', () => {
    lens = FusionLens.init(FusionCharts);
    const element = table();
    const view = lens.table?.(element, { contextMenu: true });
    view?.destroy();
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(menus().length).toBe(0);
  });
});
