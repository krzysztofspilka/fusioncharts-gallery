// @vitest-environment jsdom
/**
 * The chat panel and where it goes: the conversation, the answer cards, the keyboard, the
 * live region, expiry, and docking beside a chart without moving the host's layout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Conversation } from '../ai/conversation';
import { DATASET, ROWS, makeHost, scripted } from '../ai/__fixtures__/chat';
import { createChatDock } from '../ai/dock';
import type { AiConfig } from '../types';
import { createChatPanel } from './chat';
import { CHAT_CSS } from './chat-styles';
import { SHEET_QUERY } from './panel';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(ai: AiConfig = { mode: 'off' }, transport?: ReturnType<typeof scripted>['transport']) {
  const parts = makeHost(ROWS, DATASET);
  const conversation = new Conversation({ host: parts.host, ai, document, transport });
  const onRequestClose = vi.fn();
  const panel = createChatPanel({ document, controller: conversation, id: 'fl-chat-test', onRequestClose });
  document.body.append(panel.element);
  const shadow = panel.element.shadowRoot as ShadowRoot;
  const $ = <T extends Element = HTMLElement>(selector: string) => shadow.querySelector<T>(selector) as T;
  const $$ = (selector: string) => Array.from(shadow.querySelectorAll<HTMLElement>(selector));
  const ask = async (text: string) => {
    const input = $<HTMLInputElement>('#fl-chat-input');
    input.value = text;
    $<HTMLFormElement>('form').requestSubmit();
    await settle();
    await settle();
  };
  return { ...parts, conversation, panel, shadow, $, $$, ask, onRequestClose };
}

beforeEach(() => {
  document.body.replaceChildren();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('the chat panel', () => {
  it('opens on the question field, with the intro, suggestions and the local status line', () => {
    const { panel, shadow, $, $$ } = setup();
    panel.show(true);
    expect(shadow.activeElement?.id).toBe('fl-chat-input');
    expect($('.fl-chat-intro').hidden).toBe(false);
    expect($('.fl-chat-status').textContent).toBe('Local answers, computed in this browser');
    expect($$('.fl-chat-suggest .fl-btn').length).toBeGreaterThan(0);
    expect($('.fl-chat').getAttribute('aria-labelledby')).toBe('fl-chat-name fl-chat-subject');
    expect($('.fl-chat-subject').textContent).toBe('Revenue by month');
  });

  it('answers a typed question as a card: headline, provenance, Show work and Copy', async () => {
    const { panel, $, $$, ask, showWork } = setup();
    panel.show(true);
    await ask('How did revenue change from February to March?');
    const card = $('.fl-chat-turn');
    expect(card.querySelector('.fl-chat-q')?.textContent).toBe('How did revenue change from February to March?');
    expect(card.querySelector('.fl-chat-by')?.textContent).toBe('Lens');
    expect(card.querySelector('.fl-chat-headline')?.textContent).toContain('$15,000');
    expect(card.querySelector('.fl-chat-prov')?.textContent).toMatch(/Rests on \d+ source values, revision 1, computed in this browser/);
    const buttons = Array.from(card.querySelectorAll('button')).map((button) => button.textContent);
    expect(buttons).toEqual(['Show work', 'Copy']);
    const show = Array.from(card.querySelectorAll('button')).find((button) => button.textContent === 'Show work') as HTMLButtonElement;
    show.click();
    expect(showWork).toHaveBeenCalledWith(expect.objectContaining({ tool: 'compare' }), expect.any(String), show);
    expect($('.fl-chat-intro').hidden).toBe(true);
    expect($$('.fl-chat-turn')).toHaveLength(1);
  });

  it('announces a settled answer once in a polite live region', async () => {
    const { transport } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c', name: 'compare', input: { measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } }] },
      { text: 'Revenue fell by $15,000 from February to March.', stop: 'end' },
    );
    const { panel, $, ask } = setup({ mode: 'host', endpoint: '/x' }, transport);
    panel.show(true);
    const live = $('[aria-live="polite"]');
    await ask('How are we doing?');
    await settle();
    expect(live.textContent).toBe('Answer, AI wording with Lens figures: Revenue fell by $15,000 from February to March.');
    expect($('.fl-chat-by').textContent).toBe('AI wording, Lens figures');
    expect($('.fl-chat-status').textContent).toBe('AI wording, every figure computed by Lens');
  });

  it('marks a corrected reply and Lens’s replacement sentence by more than colour', async () => {
    const { transport } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c', name: 'compare', input: { measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } }] },
      { text: 'Revenue fell by $99 from February to March.', stop: 'end' },
    );
    const { panel, $, ask } = setup({ mode: 'host', endpoint: '/x' }, transport);
    panel.show(true);
    await ask('How are we doing?');
    await settle();
    expect($('.fl-chat-corrected').textContent).toMatch(/^Corrected:/);
    expect($('.fl-chat-headline [data-source="lens"]').textContent).toContain('$15,000');
    expect($('.fl-chat-headline').textContent).not.toContain('$99');
  });

  it('shows a refusal in Lens’s words with the questions it can answer instead', async () => {
    const { panel, $, $$, ask } = setup();
    panel.show(true);
    await ask('What will revenue be next month?');
    expect($('.fl-chat-turn').getAttribute('data-state')).toBe('declined');
    expect($('.fl-chat-refusal').textContent).toBeTruthy();
    const offers = $$('.fl-chat-turn .fl-chat-offers .fl-btn');
    expect(offers.length).toBeGreaterThan(0);
    offers[0]?.click();
    await settle();
    expect($$('.fl-chat-turn')).toHaveLength(2);
  });

  it('expires every card when the data changes, and offers to ask again', async () => {
    const { panel, $, ask, change } = setup();
    panel.show(true);
    await ask('How did revenue change from February to March?');
    change(ROWS.map((row) => ({ ...row, revenue: row.revenue * 2 })));
    expect($('.fl-chat-turn').getAttribute('data-expired')).toBe('true');
    expect($('.fl-chat-expired').textContent).toMatch(/data changed/);
    expect($('[aria-live="polite"]').textContent).toBe('The data changed. The answers in the chat have expired.');
    const buttons = Array.from($('.fl-chat-turn').querySelectorAll('button')).map((button) => button.textContent);
    expect(buttons).toEqual(['Ask again']);
    ($('.fl-chat-turn button') as HTMLButtonElement).click();
    await settle();
    const fresh = $('.fl-chat-turns').lastElementChild as HTMLElement;
    expect(fresh.getAttribute('data-expired')).toBeNull();
    expect(fresh.querySelector('.fl-chat-headline')?.textContent).toContain('$30,000');
  });

  it('clears the conversation and returns focus to the question field', async () => {
    const { panel, shadow, $, $$, ask } = setup();
    panel.show(true);
    await ask('How did revenue change from February to March?');
    const clear = $$('.fl-chat-head .fl-btn').find((button) => button.textContent === 'Clear') as HTMLButtonElement;
    clear.click();
    expect($$('.fl-chat-turn')).toHaveLength(0);
    expect(shadow.activeElement?.id).toBe('fl-chat-input');
    expect(clear.getAttribute('aria-disabled')).toBe('true');
  });

  it('closes on Escape and on Close', () => {
    const { panel, $, onRequestClose } = setup();
    panel.show(true);
    $('#fl-chat-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    expect(onRequestClose).toHaveBeenCalledTimes(1);
    (Array.from(panel.element.shadowRoot!.querySelectorAll('.fl-chat-head .fl-btn')).find((button) => button.textContent === 'Close') as HTMLButtonElement).click();
    expect(onRequestClose).toHaveBeenCalledTimes(2);
  });

  it('keeps the keys it uses from reaching page shortcuts', () => {
    const { panel, $ } = setup();
    panel.show(true);
    const pageKeys = vi.fn();
    document.addEventListener('keydown', pageKeys);
    $('#fl-chat-input').dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, composed: true }));
    expect(pageKeys).not.toHaveBeenCalled();
    document.removeEventListener('keydown', pageKeys);
  });

  it('writes no style attribute and parses no HTML (strict CSP)', async () => {
    const { panel, shadow, ask } = setup();
    panel.show(true);
    await ask('<img src=x onerror=alert(1)> How did revenue change from February to March?');
    expect(shadow.querySelectorAll('[style]')).toHaveLength(0);
    expect(shadow.querySelectorAll('img')).toHaveLength(0);
    expect(shadow.querySelector('.fl-chat-q')?.textContent).toContain('<img');
  });
});

// ───────── Docking ─────────

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) } as DOMRect;
}

function fakeChart(box: HTMLElement, width: number | string, height: number | string) {
  const element = document.createElement('div');
  box.append(element);
  const chart = {
    width,
    height,
    ref: element,
    resizeTo: vi.fn((w: number | string, h: number | string) => {
      chart.width = w;
      chart.height = h;
    }),
  };
  element.getBoundingClientRect = () => rect(0, 0, typeof chart.width === 'number' ? chart.width : 900, 400);
  return { chart, element };
}

function dockSetup(boxWidth: number, config?: Parameters<typeof createChatDock>[0]['config']) {
  const parts = makeHost(ROWS, DATASET);
  const conversation = new Conversation({ host: parts.host, ai: { mode: 'off' }, document });
  const box = document.createElement('div');
  document.body.append(box);
  box.getBoundingClientRect = () => rect(20, 100, boxWidth, 400);
  const { chart, element } = fakeChart(box, '100%', 400);
  let dock: ReturnType<typeof createChatDock>;
  const panel = createChatPanel({ document, controller: conversation, id: 'fl-chat-dock', onRequestClose: () => dock.close() });
  const onOpenChange = vi.fn();
  dock = createChatDock({ document, panel, config, subject: { box: () => box, chart: () => chart }, onOpenChange });
  return { dock, panel, box, chart, element, onOpenChange };
}

describe('docking beside the chart', () => {
  it('narrows the chart through its API, takes the freed side, and restores it on close', () => {
    const { dock, panel, chart, onOpenChange } = dockSetup(900);
    const trigger = document.createElement('button');
    document.body.append(trigger);
    dock.open(trigger, true);
    expect(dock.presentation()).toBe('dock');
    expect(panel.element.getAttribute('data-presentation')).toBe('dock');
    expect(panel.element.parentNode).toBe(document.body);
    // 900 − 360 (the chat) − 12 (the gap).
    expect(chart.resizeTo).toHaveBeenCalledWith(528, 400);
    expect(panel.element.shadowRoot?.querySelector('.fl-chat')?.getAttribute('role')).toBe('region');
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    dock.close();
    expect(chart.resizeTo).toHaveBeenLastCalledWith('100%', 400);
    expect(chart.width).toBe('100%');
    expect(panel.element.isConnected).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('moves the chart over by a margin on its own element when the chat is on the left, and takes it back', () => {
    const { dock, element } = dockSetup(900, { position: 'left', width: 320, open: false });
    dock.open(null, false);
    expect(element.style.getPropertyValue('margin-left')).toBe('332px');
    dock.close();
    expect(element.style.getPropertyValue('margin-left')).toBe('');
  });

  it('says where it would open without opening or touching the chart (ui.chat.open uses this)', () => {
    const wide = dockSetup(900);
    expect(wide.dock.wouldOpenAs()).toBe('dock');
    expect(wide.chart.resizeTo).not.toHaveBeenCalled();
    expect(wide.dock.isOpen).toBe(false);
    expect(dockSetup(520).dock.wouldOpenAs()).toBe('sheet');
  });

  it('opens as a sheet at the window edge on a narrow subject, and leaves the chart alone', () => {
    const { dock, panel, chart } = dockSetup(520);
    dock.open(null, true);
    expect(dock.presentation()).toBe('sheet');
    expect(chart.resizeTo).not.toHaveBeenCalled();
    const section = panel.element.shadowRoot?.querySelector('.fl-chat');
    expect(section?.getAttribute('role')).toBe('dialog');
    expect(section?.getAttribute('aria-modal')).toBe('false');
  });

  it('holds Tab inside the sheet on a phone, where it is a bottom sheet over the page', () => {
    // jsdom has no matchMedia: a phone's width is stood in for.
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query === SHEET_QUERY, media: query, onchange: null,
        addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
      }),
    });
    try {
      const { dock, panel } = dockSetup(360);
      dock.open(null, true);
      const root = panel.element.shadowRoot as ShadowRoot;
      const section = root.querySelector('.fl-chat') as HTMLElement;
      expect(section.getAttribute('aria-modal')).toBe('true');
      const stops = [...section.querySelectorAll<HTMLElement>('button, input, [tabindex]')].filter((node) => node.tabIndex >= 0 && node.closest('[hidden]') === null);
      const last = stops[stops.length - 1] as HTMLElement;
      last.focus();
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, composed: true });
      last.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(root.activeElement).toBe(stops[0]);
      dock.close();
    } finally {
      delete (window as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('gives the chart back and uses the sheet when narrowing it would change the host box', () => {
    const { dock, box, chart } = dockSetup(900);
    let width = 900;
    box.getBoundingClientRect = () => rect(20, 100, width, 400);
    chart.resizeTo.mockImplementation((w: number | string) => {
      chart.width = w;
      // A shrink-to-fit container follows its chart.
      width = typeof w === 'number' ? w : 900;
    });
    dock.open(null, false);
    expect(dock.presentation()).toBe('sheet');
    expect(chart.width).toBe('100%');
  });

  it('renders into a host target instead, without touching the chart', () => {
    const target = document.createElement('aside');
    target.id = 'inspector';
    document.body.append(target);
    const { dock, panel, chart } = dockSetup(900, { position: 'right', width: 360, open: false, target: '#inspector' });
    dock.open(null, true);
    expect(dock.presentation()).toBe('target');
    expect(panel.element.parentNode).toBe(target);
    expect(chart.resizeTo).not.toHaveBeenCalled();
    dock.close();
    expect(target.childElementCount).toBe(0);
  });
});

describe('a chat in a host element (ui.chat.target)', () => {
  it('fills the element, so the conversation scrolls instead of growing the page', () => {
    // The chat's height: 100% resolves against .fl-root, which the shared sheet resets to auto.
    expect(CHAT_CSS).toMatch(/:host\(\[data-presentation="target"\]\) \.fl-root \{\s*height: 100%;/);
  });
});
