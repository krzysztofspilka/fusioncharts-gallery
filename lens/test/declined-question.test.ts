// @vitest-environment jsdom
/**
 * Two things the drawer says around the checks, end to end through the SDK.
 *
 * A question Lens declines is shown with its reason: the drawer, the modal and a Lens
 * view say what was asked above why it was not answered (the answer under the toolbar
 * strip is covered in src/ui/toolbar.test.ts), as an answer shows its question above its
 * headline. The site's example pages check this for every limit.
 *
 * What Lens does not do: it never says it does not forecast while forecasts are on (they
 * are made as labelled estimates); only an app that turned them off gets that sentence.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { ViewSession } from '../src/sdk/session';
import type { DatasetOptions, Lens, LensRowsView, LensView } from '../src/types';
import { noticeQuestion } from '../src/ui/sections';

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

const WHAT_IF = 'What if revenue doubles?';
const THRESHOLD = 'Is the increase within the 3% tolerance?';

let FusionCharts: FakeFusionCharts;
let lens: Lens | undefined;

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

const sessionOf = (view: LensView) => (view as unknown as { session: ViewSession }).session;
const panelRoot = () => document.querySelector('[data-fusionlens-ui="panel"]')?.shadowRoot as ShadowRoot;
const shown = (node: Element | null | undefined) => Boolean(node) && (node as HTMLElement).closest('[hidden]') === null;

function explore(config: Parameters<typeof FusionLens.init>[1] = { attach: 'manual' }): LensRowsView {
  lens = FusionLens.init(FusionCharts, config);
  const element = document.createElement('div');
  document.body.append(element);
  return lens.explore(element, REGION_ROWS, REGION_DATASET);
}

describe('a declined question is echoed above its reason', () => {
  it('the session keeps the question on the notice, as asked (trimmed), and only when nothing answered it', () => {
    const view = explore();
    const session = sessionOf(view);
    session.ask(`  ${WHAT_IF}  `);
    const state = session.getState();
    expect(state.answer).toBeNull();
    expect(state.notice?.question).toBe(WHAT_IF);
    expect(noticeQuestion(state.notice!, state)).toBe(WHAT_IF);
    // A question that is answered carries its notice (if any) without a question of its own.
    session.ask('How much did revenue change from February to March?');
    const answered = session.getState();
    expect(answered.answer).not.toBeNull();
    expect(answered.notice?.question).toBeUndefined();
  });

  it('the drawer shows "Not answered", the question, then the reason', () => {
    const view = explore();
    view.ask(WHAT_IF);
    const root = panelRoot();
    const notice = root.querySelector('.fl-notice') as HTMLElement;
    expect(shown(notice)).toBe(true);
    const parts = [...notice.children].filter((node) => shown(node)).map((node) => node.className);
    expect(parts.slice(0, 3)).toEqual(['fl-notice-label', 'fl-question', 'fl-notice-message']);
    expect(notice.querySelector('.fl-notice-label')?.textContent).toBe('Not answered');
    expect(notice.querySelector('.fl-question')?.textContent).toBe(WHAT_IF);
    expect(notice.querySelector('.fl-notice-message')?.textContent).not.toBe('');
  });

  it('the modal does the same', () => {
    const view = explore({ attach: 'manual', ui: { surface: 'modal' } });
    view.ask(THRESHOLD);
    const root = panelRoot();
    expect(root.querySelector('.fl-notice .fl-question')?.textContent).toBe(THRESHOLD);
    expect(root.querySelector('.fl-notice-message')?.textContent).toMatch(/threshold|target/);
  });

  it('a second declined question with the same reason replaces the first one on screen', () => {
    const view = explore();
    view.ask(WHAT_IF);
    view.ask('What if revenue halves?');
    expect(panelRoot().querySelector('.fl-notice .fl-question')?.textContent).toBe('What if revenue halves?');
  });

  it('a Lens view with its own entry states the question in place', () => {
    const view = explore({ attach: 'manual', ui: { entry: 'button' } });
    view.ask(WHAT_IF);
    const inline = document.querySelector('[data-fusionlens-ui="view"]')?.shadowRoot as ShadowRoot;
    const question = inline.querySelector('.fl-notice .fl-question');
    expect(question?.textContent).toBe(WHAT_IF);
    expect(shown(question)).toBe(true);
  });

  it('goes away with the notice when the data changes', async () => {
    const view = explore();
    view.ask(WHAT_IF);
    view.replace(REGION_ROWS.map((row) => ({ ...row, revenue: row.revenue + 1 })), REGION_DATASET);
    await new Promise((resolve) => setTimeout(resolve, 80));
    const state = sessionOf(view).getState();
    expect(state.notice?.question).toBeUndefined();
    const question = panelRoot().querySelector('.fl-notice .fl-question');
    expect(shown(question) && question?.textContent === WHAT_IF).toBe(false);
  });
});

describe('what Lens does not do, said where the checks are listed', () => {
  const boundary = () => panelRoot().querySelector('.fl-boundary')?.textContent;

  it('never says Lens does not forecast while estimates are on (the default)', () => {
    const view = explore();
    view.open();
    expect(boundary()).toBe('Lens reports what these values establish. It does not explain causes.');
  });

  it('says it does not forecast when the app turned estimates off, or forecasts with a list', () => {
    const off = explore({ attach: 'manual', estimates: false });
    off.open();
    expect(boundary()).toBe('Lens reports what these values establish. It does not forecast or explain causes.');
    lens?.destroy();
    document.body.replaceChildren();
    const list = explore({ attach: 'manual', estimates: ['statistics', 'trend'] });
    list.open();
    expect(boundary()).toBe('Lens reports what these values establish. It does not forecast or explain causes.');
  });

  it('beside the toolbar\'s Estimate menu, Check says where forecasts are', () => {
    explore({ attach: 'manual', ui: { entry: 'toolbar' } });
    const toolbar = document.querySelector('[data-fusionlens-ui="entry"]')?.shadowRoot as ShadowRoot;
    (toolbar.querySelector('.fl-tool-check') as HTMLButtonElement).click();
    expect(toolbar.querySelector('#fl-check-note')?.textContent).toBe(
      'Lens reports what these values establish. Forecasts and averages are under Estimate, labelled as estimates. Lens does not explain causes.',
    );
  });
});
