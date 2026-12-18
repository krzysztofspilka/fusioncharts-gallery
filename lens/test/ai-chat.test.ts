// @vitest-environment jsdom
/**
 * The chat through the public SDK: view.chat() and view.closeChat(), the host's own
 * request function, content-free activity, one chat open at a time, ui.chat.open, and
 * a chart given its width back.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { AiPayload, AiResponse, DatasetOptions, Lens } from '../src/types';

const ROWS = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];
const DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

const settle = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const chats = () => Array.from(document.querySelectorAll<HTMLElement>('[data-fusionlens-ui="chat"]'));
const chatRoot = (index = 0) => chats()[index]?.shadowRoot as ShadowRoot;

let lens: Lens | undefined;
let activity: unknown[];
const record = (event: Event) => activity.push((event as CustomEvent).detail);

beforeEach(() => {
  document.body.replaceChildren();
  activity = [];
  document.addEventListener('fusionlens:activity', record);
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  lens?.destroy();
  lens = undefined;
  document.removeEventListener('fusionlens:activity', record);
  vi.restoreAllMocks();
});

function mount(id: string): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  document.body.append(element);
  return element;
}

describe('view.chat()', () => {
  it('opens the chat and answers locally with ai off; closeChat removes it', async () => {
    lens = FusionLens.init(null, { attach: 'manual' });
    const view = lens.explore(mount('weekly'), ROWS, DATASET);
    view.chat('How did revenue change from February to March?');
    await settle();
    expect(chats()).toHaveLength(1);
    const root = chatRoot();
    expect(root.querySelector('.fl-chat-headline')?.textContent).toContain('$15,000');
    expect(root.querySelector('.fl-chat-status')?.textContent).toBe('Local answers · computed in this browser');
    view.closeChat();
    expect(chats()).toHaveLength(0);
  });

  it('uses the host’s request function in host mode, and every figure still comes from the engine', async () => {
    const payloads: AiPayload[] = [];
    const request = vi.fn(async (payload: AiPayload): Promise<AiResponse> => {
      payloads.push(payload);
      if (payloads.length === 1) {
        return { text: '', stop: 'tools', toolCalls: [{ id: 't1', name: 'compare', input: { measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } }] };
      }
      return { text: 'Revenue fell by $15,000 between February and March, which is 20% lower.', stop: 'end' };
    });
    lens = FusionLens.init(null, { attach: 'manual', ai: { mode: 'host', request } });
    const view = lens.explore(mount('weekly'), ROWS, DATASET);
    view.chat('How are we doing?');
    await settle();
    expect(request).toHaveBeenCalledTimes(2);
    const root = chatRoot();
    expect(root.querySelector('.fl-chat-by')?.textContent).toBe('AI wording · Lens figures');
    expect(root.querySelector('.fl-chat-corrected')).not.toBeNull();
    expect(root.querySelector('.fl-chat-headline')?.textContent).not.toContain('20%');
    expect(JSON.stringify(payloads)).not.toMatch(/"rows":/);
  });

  it('sends content-free chat activity: open, answer, never the question or a figure', async () => {
    lens = FusionLens.init(null, { attach: 'manual' });
    const view = lens.explore(mount('weekly'), ROWS, DATASET);
    view.chat('How did revenue change from February to March?');
    await settle();
    const chatEvents = activity.filter((item) => (item as { type: string }).type === 'chat');
    expect(chatEvents).toEqual([
      { type: 'chat', event: 'open', mode: 'local' },
      { type: 'chat', event: 'answer', mode: 'local', outcome: 'answer', corrected: false },
    ]);
    expect(JSON.stringify(activity)).not.toMatch(/revenue|15,000|February/i);
  });

  it('keeps one chat open per installation', async () => {
    lens = FusionLens.init(null, { attach: 'manual' });
    const first = lens.explore(mount('a'), ROWS, DATASET);
    const second = lens.explore(mount('b'), ROWS, DATASET);
    first.chat();
    second.chat();
    expect(chats()).toHaveLength(1);
    second.closeChat();
    expect(chats()).toHaveLength(0);
  });

  it('opens the first view’s chat on load with ui.chat.open, without taking focus', () => {
    const before = document.activeElement;
    mount('inspector');
    lens = FusionLens.init(null, { attach: 'manual', ui: { chat: { open: true, target: '#inspector' } } });
    lens.explore(mount('a'), ROWS, DATASET);
    lens.explore(mount('b'), ROWS, DATASET);
    expect(chats()).toHaveLength(1);
    expect(document.getElementById('inspector')?.querySelector('[data-fusionlens-ui="chat"]')).not.toBeNull();
    expect(document.activeElement).toBe(before);
  });

  it('does not open on load where the chat would be a sheet over the page (a phone, a narrow card); the viewer still can', () => {
    // jsdom lays nothing out, so every subject is too narrow to dock beside.
    lens = FusionLens.init(null, { attach: 'manual', ui: { chat: { open: true } } });
    const view = lens.explore(mount('a'), ROWS, DATASET);
    expect(chats()).toHaveLength(0);
    view.chat();
    expect(chats()).toHaveLength(1);
    expect(chats()[0]?.getAttribute('data-presentation')).toBe('sheet');
  });

  it('renders into ui.chat.target when the host gives one', () => {
    const target = mount('inspector');
    lens = FusionLens.init(null, { attach: 'manual', ui: { chat: { target: '#inspector' } } });
    lens.explore(mount('a'), ROWS, DATASET).chat();
    expect(target.querySelector('[data-fusionlens-ui="chat"]')).not.toBeNull();
  });

  it('expires the chat’s answers when the host replaces the rows', async () => {
    lens = FusionLens.init(null, { attach: 'manual' });
    const view = lens.explore(mount('weekly'), ROWS, DATASET);
    view.chat('How did revenue change from February to March?');
    await settle();
    view.replace(ROWS.map((row) => ({ ...row, revenue: row.revenue + 1000 })));
    expect(chatRoot().querySelector('.fl-chat-turn')?.getAttribute('data-expired')).toBe('true');
  });

  it('is inert on an inert view and keeps a separate installation per request function', () => {
    lens = FusionLens.init(null, { attach: 'manual', ai: { mode: 'host', endpoint: '/a/../b' } });
    expect(() => lens?.explore(mount('a'), ROWS, DATASET).chat('hi')).not.toThrow();
    expect(chats()).toHaveLength(0);
    lens.destroy();
    const one = FusionLens.init(null, { attach: 'manual', ai: { mode: 'host', request: async () => ({ text: '', stop: 'end' }) } });
    const two = FusionLens.init(null, { attach: 'manual', ai: { mode: 'host', request: async () => ({ text: '', stop: 'end' }) } });
    expect(two).not.toBe(one);
    two.destroy();
    lens = undefined;
  });
});

describe('a host chart', () => {
  it('opens the chat for an attached chart and gives the chart its width back on close', async () => {
    const FusionCharts = createFakeFusionCharts();
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const container = mount('chart');
    const chart = new FusionCharts({
      type: 'column2d',
      width: '100%',
      height: '400',
      dataFormat: 'json',
      dataSource: { chart: { caption: 'Monthly revenue' }, data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: 105000 }] },
    });
    chart.renderNow(container);
    const view = lens.attach(chart);
    // The real FusionCharts instance keeps its configured size and draws into its own element.
    const resizeTo = vi.fn();
    Object.assign(chart as object, { resizeTo, width: '100%', height: '400' });
    const box = { left: 0, top: 0, width: 900, height: 400, right: 900, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    container.getBoundingClientRect = () => box;
    const drawn = Array.from(container.children).find((child) => !child.hasAttribute('data-fusionlens-ui')) ?? container.appendChild(document.createElement('div'));
    drawn.getBoundingClientRect = () => box;
    view.chat();
    await settle();
    expect(chats()).toHaveLength(1);
    expect(resizeTo).toHaveBeenCalledWith(528, 400);
    view.closeChat();
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
  });
});
