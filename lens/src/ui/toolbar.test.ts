// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PanelFocus, PanelState, ToolbarView } from '../types';
import { canHoldToolbar, createToolbar } from './index';
import { LENS_CSS } from './styles';
import { POPULATION_GAP, POPULATION_MIN, TIP_DELAY } from './toolbar';
import { all, byText, createFullController, makeAnswer, makeChecks, makeFigures, makeState, press, settle, visible } from './__fixtures__/harness';
import { layOut, stubResizeObserver, stubSheets, stubTopLayer } from './__fixtures__/toolbar-harness';

let card: HTMLElement;
let chart: HTMLElement;

const ready = (overrides: Partial<PanelState> = {}): PanelState => makeState({ checks: makeChecks(), figures: makeFigures(), ...overrides });

function mount(state: PanelState = ready(), extra: Partial<Parameters<typeof createToolbar>[0]> = {}) {
  const controller = createFullController(state);
  const onOpen = vi.fn<(trigger: HTMLElement, focus: PanelFocus) => void>();
  const onOpenWorkspace = vi.fn<(trigger: HTMLElement) => void>();
  const toolbar = createToolbar({ subject: chart, kind: 'chart', controller, title: 'Monthly revenue', onOpen, onOpenWorkspace, ...extra });
  const root = toolbar.element.shadowRoot as ShadowRoot;
  const tool = (name: string): HTMLButtonElement => root.querySelector(`.fl-tool-${name}`) as HTMLButtonElement;
  const popup = (name: string): HTMLElement => root.getElementById(`fl-popup-${name}`) as HTMLElement;
  const items = (name: string): HTMLButtonElement[] => visible<HTMLButtonElement>(popup(name), '.fl-menu-item');
  const liveText = (): string => (root.querySelector('.fl-toolbar-wrap > [role="status"]') as HTMLElement).textContent ?? '';
  return { controller, toolbar, root, tool, popup, items, onOpen, onOpenWorkspace, liveText };
}

beforeEach(() => {
  // A popup an earlier test left open closes, as a press anywhere closes it.
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  document.body.replaceChildren();
  card = document.createElement('article');
  chart = document.createElement('div');
  chart.id = 'chart';
  chart.setAttribute('style', 'height: 300px;');
  chart.textContent = 'chart';
  card.append(chart);
  document.body.append(card);
});

/** Stubs a test put in place, taken away after it whether it passed or not. */
const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const release of cleanups.splice(0)) release();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'clipboard');
});

describe('toolbar: the strip', () => {
  it('takes a row of its own immediately before the subject and leaves the subject untouched', () => {
    const before = chart.outerHTML;
    const { toolbar } = mount();
    expect(chart.previousElementSibling).toBe(toolbar.element);
    expect(toolbar.element.getAttribute('data-fusionlens-ui')).toBe('entry');
    expect(toolbar.element.getAttribute('data-entry')).toBe('toolbar');
    expect(toolbar.element.getAttribute('data-mode')).toBe('row');
    expect(chart.outerHTML).toBe(before);
    expect(toolbar.element.hasAttribute('style')).toBe(false);
    toolbar.destroy();
    expect(card.children.length).toBe(1);
    expect(chart.outerHTML).toBe(before);
  });

  it('is a toolbar named for what it is on, with every item a named button', () => {
    const { root } = mount();
    const bar = root.querySelector('[role="toolbar"]') as HTMLElement;
    expect(bar.getAttribute('aria-label')).toBe('Lens: Monthly revenue');
    const names = visible<HTMLButtonElement>(bar, '.fl-tool').map((control) => control.getAttribute('aria-label'));
    expect(names).toEqual(['Open Lens: Monthly revenue', 'Check', 'Ask', 'Chart', 'Table', 'Figures', 'Evidence', 'Export', 'Review, 1 of 3', 'More']);
    // Icons are decoration: each is hidden, and each control keeps its words.
    expect(all(bar, 'svg').every((node) => node.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(bar.querySelector('[role="menu"] [role="menu"]')).toBeNull();
  });

  it('is one tab stop; the arrow keys move inside it and stay out of the page', () => {
    const { root } = mount();
    const tools = visible<HTMLButtonElement>(root, '.fl-tool');
    expect(tools.filter((control) => control.tabIndex === 0).length).toBe(1);
    const seen = vi.fn();
    document.addEventListener('keydown', seen);
    (tools[0] as HTMLElement).focus();
    press(tools[0] as HTMLElement, 'ArrowRight');
    expect(root.activeElement).toBe(tools[1]);
    expect(tools.filter((control) => control.tabIndex === 0)).toEqual([tools[1]]);
    press(tools[1] as HTMLElement, 'End');
    expect(root.activeElement).toBe(tools[tools.length - 1]);
    press(tools[tools.length - 1] as HTMLElement, 'ArrowRight');
    expect(root.activeElement).toBe(tools[0]);
    press(tools[0] as HTMLElement, 'ArrowLeft');
    expect(root.activeElement).toBe(tools[tools.length - 1]);
    expect(seen).not.toHaveBeenCalled();
    // Any other key is the page's.
    press(tools[0] as HTMLElement, 's');
    expect(seen).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', seen);
  });

  it('computes nothing until the viewer reaches for it', () => {
    const { controller, root } = mount(makeState({ phase: 'working', scopeLabel: '', suggestions: [], evidence: null }));
    expect(controller.prepare).not.toHaveBeenCalled();
    expect(controller.runCheck).not.toHaveBeenCalled();
    (root.querySelector('.fl-toolbar-wrap') as HTMLElement).dispatchEvent(new Event('pointerenter'));
    expect(controller.prepare).toHaveBeenCalledTimes(1);
    expect(controller.runCheck).not.toHaveBeenCalled();
    expect(controller.ask).not.toHaveBeenCalled();
  });

  it('states the population, and says when the data changed', () => {
    const { root, controller } = mount();
    const state = root.querySelector('.fl-tool-state') as HTMLElement;
    expect(state.textContent).toBe('Visible series · 2 complete months');
    controller.patch({ answer: makeAnswer({ expired: true }) });
    expect(state.textContent).toBe('Data changed');
    expect(state.getAttribute('data-tone')).toBe('warning');
  });

  it('opens the full investigation from the mark', () => {
    const { tool, onOpen } = mount();
    tool('brand').click();
    expect(onOpen).toHaveBeenCalledWith(tool('brand'), 'answer');
  });
});

describe('toolbar: check and ask', () => {
  it('lists every check in one flat menu and says why one cannot run', () => {
    const { tool, popup, items, controller, root } = mount();
    tool('check').click();
    expect(controller.prepare).toHaveBeenCalled();
    expect(popup('check').hidden).toBe(false);
    // The list is the menu; the note about what Lens does not do is beside it and describes it.
    const list = root.getElementById('fl-menu-check') as HTMLElement;
    expect(list.getAttribute('role')).toBe('menu');
    expect(list.getAttribute('aria-label')).toBe('What Lens can check here');
    expect(tool('check').getAttribute('aria-controls')).toBe('fl-menu-check');
    expect(Array.from(list.children).every((child) => child.getAttribute('role') === 'menuitem')).toBe(true);
    expect(root.getElementById(list.getAttribute('aria-describedby') ?? '')?.textContent).toContain('It does not forecast or explain causes.');
    expect(tool('check').getAttribute('aria-expanded')).toBe('true');
    expect(items('check').map((item) => [item.querySelector('.fl-menu-label')?.textContent, item.querySelector('.fl-menu-detail')?.textContent, item.getAttribute('aria-disabled')])).toEqual([
      ['Change', 'How much did revenue change from Feb to Mar?', null],
      ['Summary', 'Summarize revenue', null],
      ['Ranking · not available here', 'This view has one value per month, so there is nothing to rank.', 'true'],
    ]);
    expect(popup('check').textContent).toContain('It does not forecast or explain causes.');
  });

  it('runs a check, closes the menu and hands focus back to its button', () => {
    const { tool, popup, items, controller, root } = mount();
    tool('check').click();
    expect(root.activeElement).toBe(items('check')[0]);
    press(items('check')[0] as HTMLElement, 'ArrowDown');
    expect(root.activeElement).toBe(items('check')[1]);
    (items('check')[1] as HTMLButtonElement).click();
    expect(controller.runCheck).toHaveBeenCalledWith('summary');
    expect(popup('check').hidden).toBe(true);
    expect(root.activeElement).toBe(tool('check'));
  });

  it('does nothing for a check that cannot run', () => {
    const { tool, items, controller, popup } = mount();
    tool('check').click();
    (items('check')[2] as HTMLButtonElement).click();
    expect(controller.runCheck).not.toHaveBeenCalled();
    expect(popup('check').hidden).toBe(false);
  });

  it('closes a menu on Escape and returns focus; ArrowDown on the button opens it', () => {
    const { tool, popup, items, root } = mount();
    tool('check').focus();
    press(tool('check'), 'ArrowDown');
    expect(popup('check').hidden).toBe(false);
    const escape = press(items('check')[0] as HTMLElement, 'Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(popup('check').hidden).toBe(true);
    expect(tool('check').getAttribute('aria-expanded')).toBe('false');
    expect(root.activeElement).toBe(tool('check'));
  });

  it('closes when the viewer presses elsewhere, and opens only one menu at a time', () => {
    const { tool, popup, root } = mount();
    tool('check').click();
    tool('export').click();
    expect(popup('check').hidden).toBe(true);
    expect(popup('export').hidden).toBe(false);
    // A press inside the menu keeps it; a press anywhere else closes it and still reaches what was pressed.
    (popup('export').querySelector('.fl-menu-item') as HTMLElement).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    expect(popup('export').hidden).toBe(false);
    const reached = vi.fn();
    document.body.addEventListener('pointerdown', reached);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    expect(popup('export').hidden).toBe(true);
    expect(tool('export').getAttribute('aria-expanded')).toBe('false');
    expect(reached).toHaveBeenCalledTimes(1);
    document.body.removeEventListener('pointerdown', reached);
    // No backdrop is left in the page to catch the next press or the wheel.
    expect(root.querySelector('.fl-popup-backdrop')).toBeNull();
  });

  it('asks a typed question from its own small form', () => {
    const { tool, popup, controller, root } = mount();
    tool('ask').click();
    expect(popup('ask').getAttribute('role')).toBe('dialog');
    const input = root.querySelector('#fl-tool-question') as HTMLInputElement;
    expect(root.activeElement).toBe(input);
    expect(input.placeholder).toBe('Ask about a change, a ranking or a breakdown');
    input.value = '  How much did revenue change?  ';
    (popup('ask').querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    expect(controller.ask).toHaveBeenCalledWith('How much did revenue change?');
    expect(popup('ask').hidden).toBe(true);
  });
});

describe('toolbar: the answer under the strip', () => {
  it('stays away until there is an answer, then states it with what it rests on', () => {
    const { root, controller, tool, items, liveText } = mount();
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    expect(block.hidden).toBe(true);
    tool('check').click();
    (items('check')[0] as HTMLButtonElement).click();
    controller.patch({ answer: makeAnswer({ scope: [{ label: 'Source values', value: '2 values from the chart, revision 1' }] }) });
    expect(block.hidden).toBe(false);
    expect(block.querySelector('.fl-answer-main .fl-question')?.textContent).toBe('How much did revenue change?');
    expect(block.querySelector('.fl-headline')?.textContent).toBe('Revenue fell by $15,000 (12.5%) from February to March.');
    expect(block.querySelector('.fl-rests')?.textContent).toBe(
      'Rests on 2 values from the chart, revision 1. Computed in this browser; nothing was sent.',
    );
    // What the viewer asked for here is announced here, once.
    expect(liveText()).toBe('Revenue fell by $15,000 (12.5%) from February to March.');
  });

  it('does not show a note about the view merely because the pointer passed over it', () => {
    const { root, controller } = mount(ready({ notice: { tone: 'info', message: 'This view can be read in more than one way.' } }));
    (root.querySelector('.fl-toolbar-wrap') as HTMLElement).dispatchEvent(new Event('pointerenter'));
    controller.patch({ revision: 2 });
    expect((root.querySelector('.fl-toolbar-answer') as HTMLElement).hidden).toBe(true);
  });

  it('shows a question that was not answered, with its reason, once the viewer has asked', () => {
    const { root, controller, tool, popup } = mount();
    tool('ask').click();
    (root.querySelector('#fl-tool-question') as HTMLInputElement).value = 'What will revenue be next month?';
    (popup('ask').querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    controller.patch({ notice: { tone: 'info', question: 'What will revenue be next month?', message: 'Forecasts are not available.', hint: 'Compare two observed periods instead.', actions: [{ id: 'suggest:compare', label: 'How much did revenue change?' }] } });
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    expect(block.hidden).toBe(false);
    expect(block.querySelector('.fl-notice-label')?.textContent).toBe('Not answered');
    // The question it declines is said above the reason, as an answer says its question.
    const asked = block.querySelector('.fl-notice .fl-question') as HTMLElement;
    expect(asked.textContent).toBe('What will revenue be next month?');
    expect(asked.hidden).toBe(false);
    expect(asked.nextElementSibling?.className).toBe('fl-notice-message');
    expect(block.textContent).toContain('Forecasts are not available.');
    byText(block, '.fl-check-text', 'How much did revenue change?').closest('button')?.click();
    expect(controller.runNoticeAction).toHaveBeenCalledWith('suggest:compare');
  });

  it('copies the brief in place and opens the working and the selection at that part', async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, controller, onOpen } = mount(ready({ answer: makeAnswer() }));
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    expect(visible(block, '.fl-actions button').map((node) => node.textContent)).toEqual(['Copy brief', 'Show work', 'Change selection', 'Open', 'Dismiss']);
    byText(block, 'button', 'Copy brief').click();
    await settle();
    expect(write).toHaveBeenCalledWith(makeAnswer().brief);
    expect(controller.didCopy).toHaveBeenCalledWith('brief');
    byText(block, 'button', 'Show work').click();
    expect(onOpen).toHaveBeenLastCalledWith(byText(block, 'button', 'Show work'), 'work');
    byText(block, 'button', 'Change selection').click();
    expect(onOpen).toHaveBeenLastCalledWith(byText(block, 'button', 'Change selection'), 'selection');
  });

  it('marks an expired answer at once: no copy, no working, Run again', async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, controller, onOpen } = mount(ready({ answer: makeAnswer() }));
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    controller.patch({ answer: makeAnswer({ expired: true, selection: [] }) });
    expect(block.getAttribute('data-expired')).toBe('true');
    const copy = byText(block, 'button', 'Copy brief');
    expect(copy.getAttribute('aria-disabled')).toBe('true');
    copy.click();
    byText(block, 'button', 'Show work').click();
    await settle();
    expect(write).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    byText(block, 'button', 'Run again').click();
    expect(controller.rerun).toHaveBeenCalledTimes(1);
  });

  it('can be dismissed, and comes back for the next answer', () => {
    const { root, controller, tool } = mount(ready({ answer: makeAnswer() }));
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    byText(block, 'button', 'Dismiss').click();
    expect(block.hidden).toBe(true);
    expect(root.activeElement).toBe(tool('check'));
    controller.patch({ answer: makeAnswer({ id: 'answer-2' }) });
    expect(block.hidden).toBe(false);
  });

  it('leaves the answer to a Lens view that states its own', () => {
    const { root } = mount(ready({ answer: makeAnswer() }), { answer: false });
    expect((root.querySelector('.fl-toolbar-answer') as HTMLElement).hidden).toBe(true);
  });
});

describe('toolbar: chart, table, figures', () => {
  it('draws the source values in a layer in the subject\'s place and goes back to the chart on Escape', () => {
    const before = chart.outerHTML;
    const { root, tool, controller, liveText } = mount();
    const layer = root.querySelector('.fl-layer') as HTMLElement;
    expect(layer.hidden).toBe(true);
    expect(tool('view-chart').getAttribute('aria-pressed')).toBe('true');
    tool('view-table').click();
    expect(controller.prepare).toHaveBeenCalled();
    expect(layer.hidden).toBe(false);
    expect(layer.getAttribute('aria-label')).toBe('Source values');
    expect(tool('view-table').getAttribute('aria-pressed')).toBe('true');
    expect(all(layer, 'tbody tr').length).toBe(4);
    expect(all(layer, 'thead th button').length).toBe(3);
    expect(liveText()).toBe('Showing the source values as a table.');
    // The chart itself is exactly as it was.
    expect(chart.outerHTML).toBe(before);
    press(layer, 'Escape');
    expect(layer.hidden).toBe(true);
    expect(root.activeElement).toBe(tool('view-chart'));
  });

  it('shows the key figures as buttons that open the answer they come from', () => {
    const { root, tool, controller } = mount();
    tool('view-figures').click();
    const tiles = visible<HTMLButtonElement>(root, '.fl-layer .fl-tile');
    expect(tiles.map((tile) => tile.querySelector('.fl-tile-value')?.textContent)).toEqual(['$105,000', '−$15,000 (−12.5%)']);
    // A movement says its direction in words, not by colour alone.
    expect(tiles[1]?.querySelector('.fl-tile-direction .fl-sr')?.textContent).toBe('Down');
    (tiles[1] as HTMLButtonElement).click();
    expect(controller.runFigure).toHaveBeenCalledWith('change');
  });

  it('offers no sorting for a table too large to format at once', () => {
    const evidence = { ...makeState().evidence!, rows: Array.from({ length: 1001 }, (_, index) => ({ id: `r${index}`, cells: { month: `P${index}`, revenue: '$1' }, source: '', ref: null })) };
    const { root, tool } = mount(ready({ evidence }));
    tool('view-table').click();
    expect(all(root, '.fl-layer thead th button').length).toBe(0);
    expect(all(root, '.fl-layer tbody tr').length).toBe(50);
  });

  it('tells a Lens view which body to show instead of drawing a layer', () => {
    const onView = vi.fn<(view: ToolbarView) => void>();
    const { root, tool } = mount(ready(), { kind: 'view', onView });
    tool('view-figures').click();
    expect(onView).toHaveBeenLastCalledWith('figures');
    expect((root.querySelector('.fl-layer') as HTMLElement).hidden).toBe(true);
  });

  it('for a table keeps the host\'s own table as the first view', () => {
    const { root } = mount(ready(), { kind: 'table' });
    expect(visible(root, '.fl-tool-view').map((node) => node.getAttribute('aria-label'))).toEqual(['Table', 'Figures']);
  });
});

describe('toolbar: evidence, export, review', () => {
  it('states the population and lets the viewer choose it where there is a choice', () => {
    const { tool, popup, controller } = mount(
      ready({ scopeLabel: '2 selected rows of 40 loaded', scopes: [{ id: 'selection', label: 'Selected rows (2)', current: true }, { id: 'loaded', label: 'All loaded rows (40)', current: false }] }),
    );
    tool('evidence').click();
    expect(popup('evidence').querySelector('.fl-popup-lead')?.textContent).toBe('2 selected rows of 40 loaded');
    const choices = visible<HTMLButtonElement>(popup('evidence'), '.fl-choice-item');
    expect(choices.map((choice) => [choice.textContent, choice.getAttribute('aria-pressed')])).toEqual([['Selected rows (2)', 'true'], ['All loaded rows (40)', 'false']]);
    (choices[1] as HTMLButtonElement).click();
    expect(controller.chooseScope).toHaveBeenCalledWith('loaded');
  });

  it('changes the selection of the answer on screen, and opens the working', () => {
    const { tool, popup, controller, onOpen } = mount(ready({ answer: makeAnswer() }));
    tool('evidence').click();
    const select = popup('evidence').querySelector('select') as HTMLSelectElement;
    expect((popup('evidence').querySelector('label') as HTMLElement).textContent).toBe('Current period');
    select.value = '2026-02';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(controller.changeSelection).toHaveBeenCalledWith('current', '2026-02');
    byText(popup('evidence'), 'button', 'Show work').click();
    expect(onOpen).toHaveBeenCalledWith(tool('evidence'), 'work');
  });

  it('exports nothing of an answer that is not there or has expired, and says why', () => {
    const { tool, items, controller } = mount();
    tool('export').click();
    const [copy, download, csv] = items('export');
    expect(copy?.getAttribute('aria-disabled')).toBe('true');
    expect(copy?.querySelector('.fl-menu-detail')?.textContent).toBe('Run a check first');
    expect(download?.getAttribute('aria-disabled')).toBe('true');
    expect(csv?.getAttribute('aria-disabled')).toBeNull();
    controller.patch({ answer: makeAnswer({ expired: true }) });
    expect(copy?.querySelector('.fl-menu-detail')?.textContent).toBe('The data changed: run the answer again first');
    (download as HTMLButtonElement).click();
    expect(controller.didExport).not.toHaveBeenCalled();
  });

  it('saves the source values and the brief as files made in the page, and reports each', () => {
    const view = document.defaultView as Window & typeof globalThis;
    const created: Blob[] = [];
    Object.defineProperty(view.URL, 'createObjectURL', { configurable: true, value: (blob: Blob) => { created.push(blob); return 'blob:lens'; } });
    Object.defineProperty(view.URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    const clicked: string[] = [];
    vi.spyOn(view.HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download);
    });
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { tool, items, controller, liveText } = mount(ready({ answer: makeAnswer() }));
    tool('export').click();
    (items('export')[2] as HTMLButtonElement).click();
    expect(controller.exportCsv).toHaveBeenCalledTimes(1);
    expect(controller.didExport).toHaveBeenLastCalledWith('csv');
    expect(liveText()).toBe('Source values saved as a CSV file.');
    tool('export').click();
    (items('export')[1] as HTMLButtonElement).click();
    expect(controller.didExport).toHaveBeenLastCalledWith('brief');
    expect(clicked).toEqual(['revenue-source-values.csv', 'revenue-by-month-brief.txt']);
    expect(created.map((blob) => blob.type)).toEqual(['text/csv;charset=utf-8', 'text/plain;charset=utf-8']);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(view.URL, 'createObjectURL');
    Reflect.deleteProperty(view.URL, 'revokeObjectURL');
  });

  it('adds the view to the review, shows the count, and opens the workspace', () => {
    const { tool, items, controller, onOpenWorkspace } = mount();
    expect(tool('review').getAttribute('aria-label')).toBe('Review, 1 of 3');
    tool('review').click();
    const [toggle, open] = items('review');
    expect(toggle?.getAttribute('role')).toBe('menuitemcheckbox');
    expect(toggle?.getAttribute('aria-checked')).toBe('false');
    expect(toggle?.querySelector('.fl-menu-detail')?.textContent).toBe('1 of 3 in the review');
    (toggle as HTMLButtonElement).click();
    expect(controller.setReview).toHaveBeenCalledWith(true);
    tool('review').click();
    (open as HTMLButtonElement).click();
    expect(onOpenWorkspace).toHaveBeenCalledWith(tool('review'));
  });

  it('says when the review is full, and has no review item when there is no review', () => {
    const full = mount();
    full.controller.setMembership({ canInclude: false, count: 3 });
    full.tool('review').click();
    expect(full.items('review')[0]?.getAttribute('aria-disabled')).toBe('true');
    expect(full.items('review')[0]?.textContent).toContain('A review takes up to 3 views');

    const controller = { ...createFullController(ready()), review: undefined };
    const toolbar = createToolbar({ subject: chart, kind: 'chart', controller, onOpen: vi.fn() });
    expect(visible(toolbar.element.shadowRoot as ShadowRoot, '.fl-tool-review').length).toBe(0);
  });

  it('keeps the developer details apart, under More', () => {
    const { tool, items, onOpen } = mount();
    tool('more').click();
    expect(items('more').map((item) => item.querySelector('.fl-menu-label')?.textContent)).toEqual(['Open the full investigation', 'Developer details']);
    (items('more')[1] as HTMLButtonElement).click();
    expect(onOpen).toHaveBeenCalledWith(tool('more'), 'developer');
  });
});

/** The strip laid out in the harness's model, at a width, with a ResizeObserver that reports when asked. */
function atWidth(px: number | 'content', extra: Partial<Parameters<typeof createToolbar>[0]> = {}, state: PanelState = ready()) {
  const observer = stubResizeObserver(cleanups);
  const mounted = mount(state, extra);
  const layout = layOut(mounted.root, cleanups, px);
  observer.report();
  const wrap = mounted.root.querySelector('.fl-toolbar-wrap') as HTMLElement;
  const status = mounted.root.querySelector('.fl-tool-state') as HTMLElement;
  return {
    ...mounted,
    wrap,
    status,
    observer,
    to(next: number | 'content'): string | null {
      layout.set(next);
      observer.report();
      return wrap.getAttribute('data-size');
    },
  };
}
/** The controls on screen with their words, and those shown as an icon alone. */
const shown = (root: ShadowRoot) => {
  const controls = visible<HTMLButtonElement>(root, '.fl-tool').filter((control) => control.getAttribute('data-shed') !== 'true');
  return {
    words: controls.filter((control) => control.getAttribute('data-label') !== 'hidden').map((control) => control.getAttribute('aria-label')),
    icons: controls.filter((control) => control.getAttribute('data-label') === 'hidden').map((control) => control.getAttribute('aria-label')),
  };
};
const BRAND = 'Open Lens: Monthly revenue';
const REVIEW = 'Review, 1 of 3';

describe('toolbar: collapsing', () => {
  const wrapOf = (root: ShadowRoot) => root.querySelector('.fl-toolbar-wrap') as HTMLElement;

  it('is the full strip when nothing is laid out, and where there is room', () => {
    expect(wrapOf(mount().root).getAttribute('data-size')).toBe('wide');
    const roomy = atWidth(1400);
    expect(roomy.wrap.getAttribute('data-size')).toBe('wide');
    expect(shown(roomy.root)).toEqual({ words: [BRAND, 'Check', 'Ask', 'Chart', 'Table', 'Figures', 'Evidence', 'Export', REVIEW], icons: ['More'] });
  });

  it('gives up words before items: the views first, then the mark\'s word, then Ask, Review, Export, Evidence and Check', () => {
    const strip = atWidth(1400);
    const seen: string[][] = [];
    for (let px = 1400; px >= 200; px -= 10) {
      strip.to(px);
      const words = shown(strip.root).words.filter((name): name is string => name !== null);
      if (JSON.stringify(words) !== JSON.stringify(seen[seen.length - 1])) seen.push(words);
    }
    expect(seen.slice(0, 9)).toEqual([
      [BRAND, 'Check', 'Ask', 'Chart', 'Table', 'Figures', 'Evidence', 'Export', REVIEW],
      [BRAND, 'Check', 'Ask', 'Evidence', 'Export', REVIEW],
      ['Check', 'Ask', 'Evidence', 'Export', REVIEW],
      ['Check', 'Evidence', 'Export', REVIEW],
      ['Check', 'Evidence', 'Export'],
      ['Check', 'Evidence'],
      ['Check'],
      [],
      // Then the items move into More, and with the room that frees the mark and Check have their words again.
      [BRAND, 'Check'],
    ]);
    expect(seen.slice(9)).toEqual([['Check'], [BRAND]]);
  });

  it('only then moves items into the overflow list, keeping each reachable by name, and ends with the mark as a labelled button', () => {
    const strip = atWidth(1400);
    let px = 1400;
    while (strip.wrap.getAttribute('data-size') !== 'narrow') strip.to((px -= 10));
    const { tool, items, root } = strip;
    expect(['ask', 'evidence', 'export', 'review'].map((name) => tool(name).getAttribute('data-shed'))).toEqual(['true', 'true', 'true', 'true']);
    expect(shown(root).words).toEqual([BRAND, 'Check']);
    tool('more').click();
    expect(items('more').map((item) => item.querySelector('.fl-menu-label')?.textContent)).toEqual([
      'Ask a question',
      'What Lens can check here',
      'Show work',
      'Source values',
      'Change selection',
      'Copy brief',
      'Download brief',
      'Export source values',
      'Add to review',
      'Open workspace',
      'Open the full investigation',
      'Developer details',
    ]);
    // The narrowest card: the mark alone, first in the strip, with its words and its name.
    expect(strip.to(120)).toBe('mark');
    expect(shown(root)).toEqual({ words: [BRAND], icons: [] });
    expect(visible(root, '.fl-tool').find((control) => control.getAttribute('data-shed') !== 'true')).toBe(tool('brand'));
    expect(tool('brand').querySelector('.fl-tool-label')?.textContent).toBe('Lens');
    // The tab stop is never left on a control that is not there.
    expect(tool('brand').tabIndex).toBe(0);
    // And everything comes back as the room does.
    expect(strip.to(1400)).toBe('wide');
  });

  it('never shows the words of the views without the population, and gives up the population only after them', () => {
    const strip = atWidth(1400);
    let viewWordsWithoutPopulation = 0;
    let populationAfterViews = 0;
    for (let px = 1400; px >= 300; px -= 10) {
      strip.to(px);
      const viewWords = strip.tool('view-table').getAttribute('data-label') !== 'hidden';
      const population = strip.status.getAttribute('data-fit') !== 'false';
      if (viewWords && !population) viewWordsWithoutPopulation += 1;
      if (!viewWords && population) populationAfterViews += 1;
    }
    expect(viewWordsWithoutPopulation).toBe(0);
    // Between the views going to icons and the population going, the population is read.
    expect(populationAfterViews).toBeGreaterThan(0);
    // Once given up, it never comes back as the strip narrows.
    let gone = false;
    for (let px = 1400; px >= 300; px -= 10) {
      strip.to(px);
      const population = strip.status.getAttribute('data-fit') !== 'false';
      if (gone) expect(population, `${px}`).toBe(false);
      if (!population) gone = true;
    }
    expect(gone).toBe(true);
    // It is only ever shown with room to read at least POPULATION_MIN pixels of it.
    for (let px = 1400; px >= 300; px -= 10) {
      strip.to(px);
      if (strip.status.getAttribute('data-fit') !== 'false') {
        const room = strip.status.getBoundingClientRect().width - POPULATION_GAP;
        const need = (strip.status.querySelector('.fl-tool-state-text') as HTMLElement).getBoundingClientRect().width;
        expect(room).toBeGreaterThanOrEqual(Math.min(need, POPULATION_MIN));
      }
    }
  });

  it('does not fold to the mark in a parent that is as wide as its contents', () => {
    const strip = atWidth('content');
    const first = strip.wrap.getAttribute('data-size');
    // Each pass of the observer finds what the last one left: it stays put instead of narrowing step by step.
    for (let pass = 0; pass < 12; pass += 1) strip.observer.report();
    expect(strip.wrap.getAttribute('data-size')).toBe(first);
    expect(first).not.toBe('mark');
    expect(shown(strip.root).words).toContain('Check');
    // The host is as wide as its place, not as its items: a stylesheet rule says so.
    expect(LENS_CSS).toMatch(/\[data-entry="toolbar"\]\[data-mode="row"\]\)[\s\S]{0,200}width: 100% !important;\s*align-self: stretch !important;/);
  });

  it('names every control it shows as an icon alone, and leaves the browser\'s own tooltip out', () => {
    const strip = atWidth(1400);
    for (const px of [1400, 900, 700, 560, 540, 500, 450, 400, 340, 300, 270, 240, 120]) {
      strip.to(px);
      for (const control of visible<HTMLButtonElement>(strip.root, '.fl-tool')) {
        expect((control.getAttribute('aria-label') ?? '').length, `${px}: ${control.className}`).toBeGreaterThan(0);
        expect(control.hasAttribute('title'), `${px}: ${control.className}`).toBe(false);
      }
    }
  });

  it('without a ResizeObserver is fitted once, when it is made, and not again', () => {
    const view = document.defaultView as Window & { ResizeObserver?: unknown };
    expect(view.ResizeObserver).toBeUndefined();
    const { root, toolbar } = mount();
    // Made before anything was laid out: the full strip. Nothing tells it the room changed
    // afterwards, so a narrower card keeps it: the degraded behaviour, stated.
    layOut(root, cleanups, 340);
    toolbar.setView('chart');
    expect((root.querySelector('.fl-toolbar-wrap') as HTMLElement).getAttribute('data-size')).toBe('wide');
  });

  it('fits again when the words change size without the strip changing size (a larger font)', () => {
    const observer = stubResizeObserver(cleanups);
    const { root } = mount();
    // Every word of the strip is observed, so a font that changes their size fits the strip again.
    const labels = all(root, '.fl-tool-label');
    expect(labels.every((label) => observer.observed.includes(label))).toBe(true);
  });
});

describe('toolbar: popups in the top layer', () => {
  it('opens every menu and small form in the browser\'s top layer, above every later toolbar and outside clipping cards', () => {
    const top = stubTopLayer(cleanups);
    const { tool, popup } = mount();
    for (const name of ['check', 'ask', 'evidence', 'export', 'review', 'more']) {
      const panel = popup(name);
      // 'manual': Lens keeps its own keyboard and dismissal rules.
      expect(panel.getAttribute('popover'), name).toBe('manual');
      tool(name).click();
      expect(panel.hidden, name).toBe(false);
      expect(top.layer, name).toEqual([panel]);
      // The trigger and the popup stay where they are in the document: the order of focus, the events and the names do not change.
      expect(panel.parentElement?.firstElementChild, name).toBe(tool(name));
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      expect(panel.hidden, name).toBe(true);
      expect(top.layer, name).toEqual([]);
    }
  });

  it('keeps the keyboard as it was: Escape closes and returns focus, the arrows move, Tab leaves', () => {
    const top = stubTopLayer(cleanups);
    const { tool, popup, items, root } = mount();
    tool('check').focus();
    press(tool('check'), 'ArrowDown');
    expect(top.layer).toContain(popup('check'));
    expect(root.activeElement).toBe(items('check')[0]);
    press(items('check')[0] as HTMLElement, 'ArrowDown');
    expect(root.activeElement).toBe(items('check')[1]);
    press(items('check')[1] as HTMLElement, 'Escape');
    expect(top.layer).toEqual([]);
    expect(tool('check').getAttribute('aria-expanded')).toBe('false');
    expect(root.activeElement).toBe(tool('check'));
    tool('export').click();
    press(items('export')[0] as HTMLElement, 'Tab');
    expect(popup('export').hidden).toBe(true);
    expect(top.layer).toEqual([]);
  });

  it('places a popup from its button\'s box: under it, moved left to stay in the window, above the strip near the bottom', () => {
    stubTopLayer(cleanups);
    const sheets = stubSheets(cleanups);
    const { tool, popup, root } = mount();
    const view = document.defaultView as Window;
    const trigger = tool('export');
    const panel = popup('export');
    const box = (left: number, topEdge: number, width: number, height: number) => ({ left, top: topEdge, width, height, right: left + width, bottom: topEdge + height, x: left, y: topEdge }) as DOMRect;
    vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(box(0, 0, 360, 300));
    const rect = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(box(900, 100, 80, 30));
    trigger.click();
    // 1024 wide: 900 would put its end past the window; it moves left, 8 px from the edge.
    expect(sheets.lengths(root)).toMatchObject({ 'pop-x': 1024 - 8 - 360, 'pop-y': 134 });
    expect(panel.getAttribute('data-side')).toBe('below');
    // The page scrolls: the button is now near the bottom, so the popup goes above it.
    rect.mockReturnValue(box(100, view.innerHeight - 60, 80, 30));
    view.dispatchEvent(new Event('scroll'));
    expect(panel.getAttribute('data-side')).toBe('above');
    expect(sheets.lengths(root)).toMatchObject({ 'pop-x': 100, 'pop-y': view.innerHeight - 60 - 4 - 300 });
  });

  it('listens to the window and the page only while something floats, and stops on close and on destroy', () => {
    const top = stubTopLayer(cleanups);
    const view = document.defaultView as Window;
    const added = vi.spyOn(view, 'addEventListener');
    const removed = vi.spyOn(view, 'removeEventListener');
    const docAdded = vi.spyOn(document, 'addEventListener');
    const docRemoved = vi.spyOn(document, 'removeEventListener');
    const kinds = (spy: typeof added) => spy.mock.calls.map((call) => call[0]).filter((type) => type === 'scroll' || type === 'resize');
    const { tool, root, toolbar } = mount();
    expect(kinds(added)).toEqual([]);
    tool('check').click();
    expect(kinds(added)).toEqual(['scroll', 'resize']);
    // The press outside: this toolbar's own listener, counted by identity.
    const outside = docAdded.mock.calls.filter((call) => call[0] === 'pointerdown').map((call) => call[1]);
    expect(outside).toHaveLength(1);
    const presses = (spy: typeof docAdded) => spy.mock.calls.filter((call) => call[0] === 'pointerdown' && call[1] === outside[0]).length;
    expect(presses(docAdded)).toBe(1);
    press(root.activeElement as HTMLElement, 'Escape');
    expect(kinds(removed)).toEqual(['scroll', 'resize']);
    expect(presses(docRemoved)).toBe(1);
    tool('more').click();
    expect(kinds(added)).toEqual(['scroll', 'resize', 'scroll', 'resize']);
    toolbar.destroy();
    expect(kinds(removed)).toEqual(['scroll', 'resize', 'scroll', 'resize']);
    expect(presses(docRemoved)).toBe(2);
    // The same functions that were added are the ones removed.
    expect(removed.mock.calls.filter((call) => call[0] === 'scroll').map((call) => call[1])).toEqual(added.mock.calls.filter((call) => call[0] === 'scroll').map((call) => call[1]));
    expect(top.layer).toEqual([]);
  });

  it('opens in the page\'s flow where the browser has no top layer', () => {
    const { tool, popup } = mount();
    expect(popup('check').hasAttribute('popover')).toBe(false);
    expect(popup('check').hasAttribute('data-layer')).toBe(false);
    tool('check').click();
    expect(popup('check').hidden).toBe(false);
  });

  it('closes, and says so, when the browser takes its popup out of the top layer (the host was moved or removed)', () => {
    const top = stubTopLayer(cleanups);
    const view = document.defaultView as Window;
    const removed = vi.spyOn(view, 'removeEventListener');
    const { tool, popup, root } = mount();
    tool('check').focus();
    tool('ask').click();
    expect(top.layer).toEqual([popup('ask')]);
    // What a drag-and-drop dashboard does: the card moves, and the browser closes the popover by itself.
    card.parentNode?.append(card);
    top.drop();
    // The next thing the viewer does finds it closed: the strip answers the keys again.
    tool('ask').focus();
    press(tool('ask'), 'ArrowRight');
    expect(popup('ask').hidden).toBe(true);
    expect(tool('ask').getAttribute('aria-expanded')).toBe('false');
    expect(root.activeElement).not.toBe(tool('ask'));
    expect(removed.mock.calls.map((call) => call[0])).toEqual(expect.arrayContaining(['scroll', 'resize']));
    // A stylesheet guard keeps a box that is out of the top layer from painting anywhere.
    expect(LENS_CSS).toMatch(/\.fl-popup\[data-layer="top"\]:not\(:popover-open\)[\s\S]{0,200}display: none !important/);
  });

  it('closes a form when focus leaves it, so nothing stays open behind the viewer', () => {
    const { tool, popup, root } = mount();
    tool('ask').click();
    const input = root.querySelector('#fl-tool-question') as HTMLInputElement;
    expect(root.activeElement).toBe(input);
    const submit = popup('ask').querySelector('button') as HTMLElement;
    // Tab to the Ask button: still inside.
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: submit }));
    expect(popup('ask').hidden).toBe(false);
    // Tab again: into the page.
    const outside = document.createElement('button');
    document.body.append(outside);
    submit.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: outside }));
    expect(popup('ask').hidden).toBe(true);
    expect(tool('ask').getAttribute('aria-expanded')).toBe('false');
    // The window losing focus is not the viewer leaving.
    tool('evidence').click();
    (popup('evidence').querySelector('button') as HTMLElement).dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
    expect(popup('evidence').hidden).toBe(false);
  });

  it('keeps one Lens popup open in a document: opening one in another toolbar closes this one', () => {
    const first = mount();
    const otherCard = document.createElement('article');
    const otherChart = document.createElement('div');
    otherCard.append(otherChart);
    document.body.append(otherCard);
    const second = createToolbar({ subject: otherChart, kind: 'chart', controller: createFullController(ready()), title: 'Other', onOpen: vi.fn() });
    const secondRoot = second.element.shadowRoot as ShadowRoot;
    first.tool('ask').click();
    expect(first.popup('ask').hidden).toBe(false);
    (secondRoot.querySelector('.fl-tool-check') as HTMLButtonElement).click();
    expect(first.popup('ask').hidden).toBe(true);
    expect(first.tool('ask').getAttribute('aria-expanded')).toBe('false');
    expect((secondRoot.getElementById('fl-popup-check') as HTMLElement).hidden).toBe(false);
    second.destroy();
  });

  it('closes when its button is scrolled out of a card that clips it', () => {
    stubTopLayer(cleanups);
    const { tool, popup } = mount();
    const view = document.defaultView as Window;
    const box = (topEdge: number, height: number) => ({ left: 0, right: 300, width: 300, top: topEdge, bottom: topEdge + height, height, x: 0, y: topEdge }) as DOMRect;
    const real = view.getComputedStyle.bind(view);
    vi.spyOn(view, 'getComputedStyle').mockImplementation((element: Element) =>
      element === card ? ({ overflowX: 'auto', overflowY: 'auto' } as CSSStyleDeclaration) : real(element),
    );
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(box(100, 300));
    const rect = vi.spyOn(tool('check'), 'getBoundingClientRect').mockReturnValue(box(120, 30));
    tool('check').click();
    view.dispatchEvent(new Event('scroll'));
    expect(popup('check').hidden).toBe(false);
    // The card scrolls inside: the button is above the card's top edge now.
    rect.mockReturnValue(box(40, 30));
    view.dispatchEvent(new Event('scroll'));
    expect(popup('check').hidden).toBe(true);
  });

  it('stays open, with its button, when the strip is fitted again; goes, with focus to More, when its button is moved into More', () => {
    const strip = atWidth(1400);
    strip.tool('export').click();
    const first = strip.items('export')[0] as HTMLElement;
    first.focus();
    // Narrower, Export loses its words but keeps its place: the menu stays, and so does focus.
    let px = 1400;
    while (strip.tool('export').getAttribute('data-label') !== 'hidden') strip.to((px -= 10));
    expect(strip.popup('export').hidden).toBe(false);
    expect(strip.root.activeElement).toBe(first);
    // Narrower still, Export moves into More: its menu closes and focus goes to More, never to the page.
    while (strip.tool('export').getAttribute('data-shed') !== 'true') strip.to((px -= 10));
    expect(strip.popup('export').hidden).toBe(true);
    expect(strip.root.activeElement).toBe(strip.tool('more'));
  });
});

describe('toolbar: tooltips', () => {
  const icons = (extra: Partial<Parameters<typeof createToolbar>[0]> = {}) => {
    const mounted = mount(ready(), { config: { labels: 'icons' }, ...extra });
    const tip = mounted.root.querySelector('.fl-tip') as HTMLElement;
    return { ...mounted, tip };
  };
  const hover = (node: Element, pointerType = 'mouse') => node.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true, pointerType }));
  const leave = (node: Element) => node.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, composed: true, pointerType: 'mouse', relatedTarget: document.body }));
  const keyboardFocus = () => {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      if (selector === ':focus-visible') return (this.getRootNode() as ShadowRoot).activeElement === this;
      return matches.call(this, selector);
    });
  };

  it('names an icon after a short rest of the pointer, in the top layer, and goes when the pointer leaves', () => {
    vi.useFakeTimers();
    const top = stubTopLayer(cleanups);
    const { tool, tip } = icons();
    expect(tip.getAttribute('aria-hidden')).toBe('true');
    hover(tool('view-table'));
    vi.advanceTimersByTime(TIP_DELAY - 1);
    expect(tip.hidden).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Table');
    expect(top.layer).toEqual([tip]);
    // Straight on to the next icon: no second wait.
    leave(tool('view-table'));
    hover(tool('view-figures'));
    expect(tip.textContent).toBe('Figures');
    leave(tool('view-figures'));
    vi.advanceTimersByTime(200);
    expect(tip.hidden).toBe(true);
    expect(top.layer).toEqual([]);
  });

  it('does not start the wait again while the pointer moves within one icon', () => {
    vi.useFakeTimers();
    const { tool, tip } = icons();
    const table = tool('view-table');
    hover(table);
    vi.advanceTimersByTime(300);
    // Onto the drawing inside the same control, and back.
    hover(table.querySelector('svg') as Element);
    vi.advanceTimersByTime(150);
    hover(table);
    vi.advanceTimersByTime(TIP_DELAY - 450);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Table');
  });

  it('stays while the pointer moves from the icon onto the name, and goes when it leaves that', () => {
    vi.useFakeTimers();
    const { tool, tip } = icons();
    hover(tool('ask'));
    vi.advanceTimersByTime(TIP_DELAY);
    tool('ask').dispatchEvent(new PointerEvent('pointerout', { bubbles: true, composed: true, pointerType: 'mouse', relatedTarget: tip }));
    tip.dispatchEvent(new PointerEvent('pointerenter'));
    vi.advanceTimersByTime(1000);
    expect(tip.hidden).toBe(false);
    tip.dispatchEvent(new PointerEvent('pointerleave'));
    expect(tip.hidden).toBe(true);
  });

  it('names nothing that already shows its words, and nothing for a touch', () => {
    vi.useFakeTimers();
    const { tool, root } = mount(ready(), { config: { labels: 'text' } });
    const tip = root.querySelector('.fl-tip') as HTMLElement;
    hover(tool('check'));
    vi.advanceTimersByTime(TIP_DELAY * 2);
    expect(tip.hidden).toBe(true);
    const iconsOnly = icons();
    hover(iconsOnly.tool('view-chart'), 'touch');
    vi.advanceTimersByTime(TIP_DELAY * 2);
    expect(iconsOnly.tip.hidden).toBe(true);
  });

  it('names an icon at once on keyboard focus; Escape takes the name away and leaves focus where it is', () => {
    keyboardFocus();
    const { tool, tip, root } = icons();
    tool('check').focus();
    expect(tip.textContent).toBe('Check');
    press(tool('check'), 'ArrowRight');
    expect(root.activeElement).toBe(tool('ask'));
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Ask');
    const escape = press(tool('ask'), 'Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(tip.hidden).toBe(true);
    expect(root.activeElement).toBe(tool('ask'));
  });

  it('shows no name for focus Lens hands back itself: after Escape in a menu, the next Escape is the page\'s', () => {
    keyboardFocus();
    const { tool, tip, root, items } = icons();
    tool('check').focus();
    press(tool('check'), 'Escape');
    press(tool('check'), 'ArrowDown');
    press(items('check')[0] as HTMLElement, 'Escape');
    expect(root.activeElement).toBe(tool('check'));
    expect(tip.hidden).toBe(true);
    const page = vi.fn();
    document.addEventListener('keydown', page);
    press(tool('check'), 'Escape');
    expect(page).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', page);
  });

  it('takes a name away with Escape wherever focus is, and gives way to a menu', () => {
    vi.useFakeTimers();
    const { tool, tip } = icons();
    hover(tool('view-table'));
    vi.advanceTimersByTime(TIP_DELAY);
    expect(tip.hidden).toBe(false);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip.hidden).toBe(true);
    hover(tool('view-figures'));
    expect(tip.hidden).toBe(false);
    tool('check').click();
    expect(tip.hidden).toBe(true);
  });

  it('listens for Escape on the page only while a name is up, and stops on hide and on destroy', () => {
    vi.useFakeTimers();
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const escapes = (spy: typeof added) => spy.mock.calls.filter((call) => call[0] === 'keydown').length;
    const { tool, tip, toolbar } = icons();
    hover(tool('view-table'));
    vi.advanceTimersByTime(TIP_DELAY);
    expect(escapes(added)).toBe(1);
    leave(tool('view-table'));
    vi.advanceTimersByTime(200);
    expect(tip.hidden).toBe(true);
    expect(escapes(removed)).toBe(1);
    // A name about to show is not shown after the toolbar goes, and its listener goes with it.
    hover(tool('view-figures'));
    vi.advanceTimersByTime(10);
    toolbar.destroy();
    vi.advanceTimersByTime(TIP_DELAY * 2);
    expect(tip.hidden).toBe(true);
    expect(escapes(added)).toBe(escapes(removed));
  });
});

describe('toolbar: confirmations', () => {
  it('confirms beside the control that did it, above it where there is room, in the top layer, and moves nothing in the page', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const top = stubTopLayer(cleanups);
    const sheets = stubSheets(cleanups);
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, tool, items, liveText } = mount(ready({ answer: makeAnswer() }));
    const note = root.querySelector('.fl-note') as HTMLElement;
    const box = (left: number, topEdge: number, width: number, height: number) => ({ left, top: topEdge, width, height, right: left + width, bottom: topEdge + height, x: left, y: topEdge }) as DOMRect;
    vi.spyOn(tool('export'), 'getBoundingClientRect').mockReturnValue(box(300, 200, 80, 30));
    vi.spyOn(note, 'getBoundingClientRect').mockReturnValue(box(0, 0, 90, 22));
    tool('export').focus();
    tool('export').click();
    (items('export')[0] as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(write).toHaveBeenCalled();
    expect(liveText()).toBe('Brief copied.');
    expect(note.hidden).toBe(false);
    expect(note.textContent).toBe('Brief copied.');
    expect(note.getAttribute('aria-hidden')).toBe('true');
    expect(top.layer).toEqual([note]);
    // Above the control, so the line under it stays readable.
    expect(sheets.lengths(root)).toMatchObject({ 'note-y': 200 - 6 - 22 });
    // No row is added to the strip for it.
    expect(root.querySelector('.fl-toolbar-wrap > .fl-status')).toBeNull();
    vi.advanceTimersByTime(4000);
    expect(note.hidden).toBe(true);
    expect(top.layer).toEqual([]);
  });
});

describe('toolbar: where it can go', () => {
  it('needs a parent that lays its children out one under another', () => {
    expect(canHoldToolbar(chart)).toBe(true);
    const view = document.defaultView as Window;
    const real = view.getComputedStyle.bind(view);
    const as = (display: string, flexDirection = 'row') =>
      vi.spyOn(view, 'getComputedStyle').mockImplementation((element: Element) => (element === card ? ({ display, flexDirection } as CSSStyleDeclaration) : real(element)));
    as('flex');
    expect(canHoldToolbar(chart)).toBe(false);
    vi.restoreAllMocks();
    as('flex', 'column');
    expect(canHoldToolbar(chart)).toBe(true);
    vi.restoreAllMocks();
    as('grid');
    expect(canHoldToolbar(chart)).toBe(false);
    vi.restoreAllMocks();
    const orphan = document.createElement('div');
    expect(canHoldToolbar(orphan)).toBe(false);
  });

  it('sits inside the slot a Lens view gives it', () => {
    const slot = document.createElement('div');
    document.body.append(slot);
    const { toolbar } = mount(ready(), { container: slot, kind: 'view', answer: false, onView: vi.fn() });
    expect(toolbar.element.parentElement).toBe(slot);
    expect(toolbar.element.getAttribute('data-mode')).toBe('inline');
    expect(chart.previousElementSibling).toBeNull();
  });
});

describe('toolbar: safety and teardown', () => {
  it('shows customer strings as text and writes no style attribute', () => {
    const payload = '<img src=x onerror="window.__lensXss = 1"><b>bold</b>';
    const { root, tool } = mount(
      ready({
        title: payload,
        scopeLabel: payload,
        checks: [{ tool: 'compare', label: 'Change', available: true, question: payload, current: true }],
        figures: [{ id: payload, label: payload, value: payload, detail: payload, tool: 'compare' }],
        answer: makeAnswer({ question: payload, headline: payload, sentences: [] }),
      }),
      { title: payload },
    );
    tool('check').click();
    tool('view-figures').click();
    expect(root.querySelector('img, b, script')).toBeNull();
    expect(all(root, '[style]').length).toBe(0);
    expect(root.querySelector('.fl-headline')?.textContent).toBe(payload);
    expect((globalThis as Record<string, unknown>).__lensXss).toBeUndefined();
  });

  it('unsubscribes and removes itself on destroy', () => {
    const { toolbar, controller } = mount();
    expect(controller.listenerCount()).toBe(1);
    toolbar.destroy();
    expect(controller.listenerCount()).toBe(0);
    expect(toolbar.element.isConnected).toBe(false);
    toolbar.destroy();
  });
});
