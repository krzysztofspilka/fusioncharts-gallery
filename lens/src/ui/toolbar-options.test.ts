// @vitest-environment jsdom
/**
 * ui.toolbar and ui.lang on the strip itself: presets, order, the host's own items, where
 * the strip goes, how it shows, its words, fullscreen, the chart's picture and the chat.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatHook, Diagnostic, LensView, PanelFocus, PanelState, ToolbarConfig, ToolbarImageExport, ToolbarItemContext } from '../types';
import { createToolbar } from './index';
import { LENS_CSS } from './styles';
import { createFullController, makeAnswer, makeChecks, makeFigures, makeState, press, settle, visible } from './__fixtures__/harness';
import { layOut, stubResizeObserver, stubSheets, stubTopLayer } from './__fixtures__/toolbar-harness';

let card: HTMLElement;
let chart: HTMLElement;
const cleanups: (() => void)[] = [];
const ready = (overrides: Partial<PanelState> = {}): PanelState => makeState({ checks: makeChecks(), figures: makeFigures(), ...overrides });

function mount(config?: ToolbarConfig, extra: Partial<Parameters<typeof createToolbar>[0]> = {}, state: PanelState = ready()) {
  const controller = createFullController(state);
  const onOpen = vi.fn<(trigger: HTMLElement, focus: PanelFocus) => void>();
  const report = vi.fn<(diagnostic: Diagnostic) => void>();
  const toolbar = createToolbar({ subject: chart, kind: 'chart', controller, title: 'Monthly revenue', onOpen, onOpenWorkspace: vi.fn(), report, ...(config ? { config } : {}), ...extra });
  const root = toolbar.element.shadowRoot as ShadowRoot;
  const tool = (name: string): HTMLButtonElement => root.querySelector(`.fl-tool-${name}`) as HTMLButtonElement;
  const popup = (name: string): HTMLElement => root.getElementById(`fl-popup-${name}`) as HTMLElement;
  const items = (name: string): HTMLButtonElement[] => visible<HTMLButtonElement>(popup(name), '.fl-menu-item');
  const labels = (name: string): string[] => items(name).map((item) => item.querySelector('.fl-menu-label')?.textContent ?? '');
  const names = (): (string | null)[] =>
    visible<HTMLButtonElement>(root, '.fl-toolbar .fl-tool').filter((node) => node.getAttribute('data-shed') !== 'true').map((node) => node.getAttribute('aria-label'));
  const wrap = root.querySelector('.fl-toolbar-wrap') as HTMLElement;
  const live = (): string => (root.querySelector('.fl-toolbar-wrap > [role="status"]') as HTMLElement).textContent ?? '';
  return { controller, toolbar, root, tool, popup, items, labels, names, wrap, onOpen, report, live };
}

beforeEach(() => {
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  document.body.replaceChildren();
  card = document.createElement('article');
  chart = document.createElement('div');
  chart.id = 'chart';
  card.append(chart);
  document.body.append(card);
});

afterEach(() => {
  for (const release of cleanups.splice(0)) release();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'clipboard');
});

const BRAND = 'Open Lens: Monthly revenue';

describe('presets and order on the strip', () => {
  it('draws each preset\'s items, in its order', () => {
    expect(mount().names()).toEqual([BRAND, 'Check', 'Ask', 'Chart', 'Table', 'Figures', 'Evidence', 'Export', 'Review, 1 of 3', 'More']);
    expect(mount({ preset: 'analyst' }).names()).toEqual([BRAND, 'Check', 'Ask', 'Chart', 'Table', 'Evidence', 'Export', 'Review, 1 of 3', 'More']);
    expect(mount({ preset: 'viewer' }).names()).toEqual([BRAND, 'Ask', 'Chart', 'Figures', 'Export']);
    expect(mount({ preset: 'minimal' }).names()).toEqual([BRAND, 'Ask', 'Export', 'More']);
    // Folded: the mark alone, as the way to open the rest.
    expect(mount({ preset: 'compact' }).names()).toEqual(['Lens tools: Monthly revenue']);
  });

  it('keeps the order given, with separators only between items that show', () => {
    const { root, names } = mount({ items: ['export', '|', 'check', '|', 'review', '|', 'ask'] });
    expect(names()).toEqual(['Export', 'Check', 'Review, 1 of 3', 'Ask']);
    const order = Array.from((root.querySelector('.fl-toolbar') as HTMLElement).children)
      .map((node) => (node.classList.contains('fl-tool-sep') ? node : (node.querySelector('.fl-tool') ?? node)))
      .filter((node) => node.getAttribute('data-shed') !== 'true' && !(node as HTMLElement).hidden && !node.classList.contains('fl-tool-state'))
      .map((node) => (node.classList.contains('fl-tool-sep') ? '|' : node.getAttribute('aria-label')));
    expect(order).toEqual(['Export', '|', 'Check', '|', 'Review, 1 of 3', '|', 'Ask']);
    expect(root.querySelectorAll('.fl-tool-sep[part="separator"]').length).toBe(3);
  });

  it('drops what hide names and reports what it does not know, never throwing', () => {
    const { names, report } = mount({ hide: ['review', 'evidence', 'figures', 'annotate'], items: undefined });
    expect(names()).toEqual([BRAND, 'Check', 'Ask', 'Chart', 'Table', 'Export', 'More']);
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'toolbar-ignored', severity: 'warning', path: '/ui/toolbar/hide/3' }));
    const unknown = mount({ items: ['check', 'annotate', 'ask'] });
    expect(unknown.names()).toEqual(['Check', 'Ask']);
    expect(unknown.report).toHaveBeenCalledWith(expect.objectContaining({ path: '/ui/toolbar/items/1', message: 'This build of Lens has no toolbar item "annotate", so it is left out.' }));
  });

  it('carries its look on the host, for the stylesheet and for the host\'s own rules', () => {
    const { toolbar, root } = mount({ density: 'compact', appearance: { variant: 'outlined' }, align: 'end', visibility: 'hover', position: 'bottom' });
    const host = toolbar.element;
    expect([host.getAttribute('data-density'), host.getAttribute('data-variant'), host.getAttribute('data-align'), host.getAttribute('data-visibility'), host.getAttribute('data-position')]).toEqual(['compact', 'outlined', 'end', 'hover', 'bottom']);
    // Parts the host can style with ::part().
    expect(root.querySelector('.fl-toolbar')?.getAttribute('part')).toBe('toolbar');
    expect(root.querySelector('.fl-tool-check')?.getAttribute('part')).toBe('tool tool-check');
    expect(root.querySelector('.fl-tool-brand')?.getAttribute('part')).toBe('tool tool-lens');
    expect(root.querySelector('.fl-toolbar-answer')?.getAttribute('part')).toBe('answer');
    expect(root.getElementById('fl-popup-check')?.getAttribute('part')).toBe('menu menu-check');
  });
});

describe('labels', () => {
  it('icons: every item an icon with its name; text: every item its words', () => {
    const icons = mount({ labels: 'icons' });
    const shownAs = (root: ShadowRoot) => visible<HTMLButtonElement>(root, '.fl-toolbar .fl-tool').filter((node) => node.getAttribute('data-shed') !== 'true').map((node) => node.getAttribute('data-label'));
    expect(shownAs(icons.root).every((label) => label === 'hidden')).toBe(true);
    const text = mount({ labels: 'text' });
    expect(shownAs(text.root).every((label) => label === null)).toBe(true);
    // More and Fullscreen have their words too.
    expect(text.tool('more').getAttribute('data-label')).toBeNull();
  });
});

describe('the host\'s own items', () => {
  const view = { open: vi.fn() } as unknown as LensView;

  it('shows its words and its sign, and hands its handler the brief and the view', () => {
    const onClick = vi.fn<(context: ToolbarItemContext) => void>();
    const { root, controller } = mount({ items: ['check', { id: 'share', label: 'Share', icon: 'share', title: 'Share the brief', onClick }, 'more'] }, { view });
    const control = root.querySelector('.fl-tool-custom') as HTMLButtonElement;
    expect(control.getAttribute('aria-label')).toBe('Share');
    expect(control.getAttribute('part')).toBe('tool tool-share');
    expect(control.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(control.getAttribute('data-tip')).toBe('Share the brief');
    control.click();
    expect(onClick).toHaveBeenLastCalledWith({ id: 'share', trigger: control, subject: chart, title: 'Monthly revenue', brief: null, view });
    controller.patch({ answer: makeAnswer() });
    control.click();
    expect(onClick.mock.calls[1]?.[0].brief).toBe(makeAnswer().brief);
    controller.patch({ answer: makeAnswer({ expired: true }) });
    control.click();
    expect(onClick.mock.calls[2]?.[0].brief).toBeNull();
  });

  it('a handler that throws is reported, and the toolbar carries on', () => {
    const { root, report, tool, popup } = mount({ items: ['check', { id: 'boom', label: 'Boom', onClick: () => { throw new Error('host bug'); } }] });
    (root.querySelector('.fl-tool-custom') as HTMLButtonElement).click();
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'toolbar-item-failed', severity: 'warning' }));
    tool('check').click();
    expect(popup('check').hidden).toBe(false);
  });

  it('is in More, by name, once the strip has moved it there', () => {
    const observer = stubResizeObserver(cleanups);
    const onClick = vi.fn();
    const { tool, labels, items, root } = mount({ items: ['lens', 'check', 'ask', { id: 'share', label: 'Share', icon: 'share', onClick }, 'more'] });
    const layout = layOut(root, cleanups, 1000);
    observer.report();
    tool('more').click();
    expect(labels('more')).not.toContain('Share');
    tool('more').click();
    // So narrow that the items move into More.
    layout.set(140);
    observer.report();
    expect((root.querySelector('.fl-toolbar-wrap') as HTMLElement).getAttribute('data-size')).toBe('narrow');
    expect((root.querySelector('.fl-tool-custom') as HTMLElement).getAttribute('data-shed')).toBe('true');
    tool('more').click();
    expect(labels('more')).toContain('Share');
    (items('more').find((item) => item.textContent === 'Share') as HTMLButtonElement).click();
    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'share', trigger: tool('more') }));
  });
});

describe('where the strip goes', () => {
  it('top: a row before the subject; bottom: a row after it', () => {
    const top = mount();
    expect(chart.previousElementSibling).toBe(top.toolbar.element);
    top.toolbar.destroy();
    const bottom = mount({ position: 'bottom' });
    expect(chart.nextElementSibling).toBe(bottom.toolbar.element);
    expect(bottom.toolbar.element.getAttribute('data-mode')).toBe('row');
    expect((bottom.root.querySelector('[role="toolbar"]') as HTMLElement).getAttribute('aria-orientation')).toBe('horizontal');
  });

  /** The room the SDK makes beside a chart, by narrowing it (src/sdk/strip-room.ts). */
  const room = (offset = 0) => ({ offset: vi.fn(() => offset), fit: vi.fn() });

  it('left and right: a vertical strip in the room made beside the subject, moved with the arrow keys up and down', () => {
    for (const position of ['left', 'right'] as const) {
      const { toolbar, root, tool, popup } = mount({ position }, { beside: room() });
      expect(chart.nextElementSibling).toBe(toolbar.element);
      expect(toolbar.element.getAttribute('data-mode')).toBe('overlay');
      const bar = root.querySelector('[role="toolbar"]') as HTMLElement;
      expect(bar.getAttribute('aria-orientation')).toBe('vertical');
      const controls = visible<HTMLButtonElement>(bar, '.fl-tool').filter((node) => node.getAttribute('data-shed') !== 'true');
      controls[0]?.focus();
      press(controls[0] as HTMLElement, 'ArrowDown');
      expect(root.activeElement).toBe(controls[1]);
      press(controls[1] as HTMLElement, 'ArrowUp');
      expect(root.activeElement).toBe(controls[0]);
      // Left and right are not the strip's direction: they reach the menu, towards the chart.
      tool('check').focus();
      press(tool('check'), position === 'left' ? 'ArrowLeft' : 'ArrowRight');
      expect(popup('check').hidden, position).toBe(true);
      press(tool('check'), position === 'left' ? 'ArrowRight' : 'ArrowLeft');
      expect(popup('check').hidden, position).toBe(false);
      toolbar.destroy();
    }
  });

  it('opens its menus beside a vertical strip, on the side with room', () => {
    stubTopLayer(cleanups);
    const sheets = stubSheets(cleanups);
    const { tool, popup, root } = mount({ position: 'left' }, { beside: room() });
    const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;
    vi.spyOn(tool('export'), 'getBoundingClientRect').mockReturnValue(box(40, 200, 30, 30));
    vi.spyOn(popup('export'), 'getBoundingClientRect').mockReturnValue(box(0, 0, 260, 200));
    tool('export').click();
    expect(popup('export').getAttribute('data-side')).toBe('right');
    expect(sheets.lengths(root)).toMatchObject({ 'pop-x': 40 + 30 + 6, 'pop-y': 200 });
  });

  it('never covers its subject: without room made beside it, left and right go above it, and say so', () => {
    const { toolbar, root, report } = mount({ position: 'left' });
    expect(chart.previousElementSibling).toBe(toolbar.element);
    expect(toolbar.element.getAttribute('data-mode')).toBe('row');
    expect((root.querySelector('[role="toolbar"]') as HTMLElement).getAttribute('aria-orientation')).toBe('horizontal');
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'toolbar-ignored', path: '/ui/toolbar/position', severity: 'warning' }));
  });

  it('stands in the room beside the chart, next to a chat docked on the same side, and asks for room for its real width', () => {
    const sheets = stubSheets(cleanups);
    const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(box(100, 300, 800, 400));
    for (const [position, offset, x] of [['left', 372, 100 + 372], ['right', 0, 100 + 800 - 42], ['right', 372, 100 + 800 - 372 - 42]] as const) {
      const observer = stubResizeObserver(cleanups);
      const beside = room(offset);
      const { root, toolbar } = mount({ position }, { beside });
      vi.spyOn(root.querySelector('.fl-toolbar-wrap') as HTMLElement, 'getBoundingClientRect').mockReturnValue(box(0, 700, 1000, 0));
      vi.spyOn(root.querySelector('.fl-toolbar') as HTMLElement, 'getBoundingClientRect').mockReturnValue(box(0, 0, 42, 260));
      observer.report();
      // Beside the plot: at the box's edge, or next to the chat; level with the chart's top.
      expect(sheets.lengths(root), `${position} ${offset}`).toMatchObject({ 'strip-x': x, 'strip-y': 300 - 700, 'strip-max': 400 });
      expect(beside.fit).toHaveBeenCalledWith(42);
      toolbar.destroy();
    }
  });

  it('target: the strip in a host element, by id or as an element; the answer after the subject', async () => {
    const header = document.createElement('header');
    header.id = 'app-header';
    document.body.prepend(header);
    const byId = mount({ target: 'app-header' }, {}, ready({ answer: makeAnswer() }));
    expect(byId.toolbar.element.parentElement).toBe(header);
    expect(byId.toolbar.element.getAttribute('data-mode')).toBe('target');
    const body = chart.nextElementSibling as HTMLElement;
    expect(body.getAttribute('data-entry')).toBe('toolbar-body');
    const answer = body.shadowRoot?.querySelector('.fl-toolbar-answer') as HTMLElement;
    expect(answer.hidden).toBe(false);
    expect(answer.textContent).toContain('Revenue fell by $15,000');
    byId.toolbar.destroy();
    expect(header.children.length).toBe(0);
    expect(chart.nextElementSibling).toBeNull();
    const element = mount({ target: header });
    expect(element.toolbar.element.parentElement).toBe(header);
  });

  it('a target that is not in the page is reported, and the strip stays beside the subject', () => {
    const { toolbar, report } = mount({ target: 'nowhere' });
    expect(chart.previousElementSibling).toBe(toolbar.element);
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ path: '/ui/toolbar/target', severity: 'warning' }));
  });
});

describe('how the strip shows', () => {
  it('hover: out of sight until the pointer is over the subject or the strip', () => {
    const { wrap, toolbar } = mount({ visibility: 'hover' });
    expect(toolbar.element.getAttribute('data-visibility')).toBe('hover');
    expect(wrap.hasAttribute('data-revealed')).toBe(false);
    chart.dispatchEvent(new PointerEvent('pointerenter'));
    expect(wrap.getAttribute('data-revealed')).toBe('true');
    chart.dispatchEvent(new PointerEvent('pointerleave'));
    expect(wrap.hasAttribute('data-revealed')).toBe(false);
    toolbar.element.dispatchEvent(new PointerEvent('pointerenter'));
    expect(wrap.getAttribute('data-revealed')).toBe('true');
    // Listening ends with the toolbar.
    const removed = vi.spyOn(chart, 'removeEventListener');
    toolbar.destroy();
    expect(removed.mock.calls.map((call) => call[0])).toEqual(['pointerenter', 'pointerleave']);
  });

  it('compact: the mark alone until opened; the mark opens and folds the strip, and Escape folds it', () => {
    const { tool, names, wrap, root, onOpen } = mount({ visibility: 'compact' });
    const brand = tool('brand');
    expect(names()).toEqual(['Lens tools: Monthly revenue']);
    expect(brand.getAttribute('aria-expanded')).toBe('false');
    expect(wrap.getAttribute('data-size')).toBe('mark');
    brand.click();
    expect(onOpen).not.toHaveBeenCalled();
    expect(brand.getAttribute('aria-expanded')).toBe('true');
    expect(names()).toContain('Check');
    tool('check').focus();
    press(tool('check'), 'Escape');
    expect(brand.getAttribute('aria-expanded')).toBe('false');
    expect(names()).toEqual(['Lens tools: Monthly revenue']);
    expect(root.activeElement).toBe(brand);
  });
});

describe('ui.lang', () => {
  it('replaces every word of the strip, its tooltips and its menus', () => {
    const strings = {
      lensOpenWithTitle: 'Lens öffnen: {title}', toolbarNameWithTitle: 'Lens: {title}', check: 'Prüfen', ask: 'Fragen', chart: 'Diagramm', table: 'Tabelle', figures: 'Kennzahlen',
      evidence: 'Belege', export: 'Exportieren', reviewCount: 'Review, {count} von {limit}', more: 'Mehr', copyBrief: 'Kurzbericht kopieren', needAnswer: 'Zuerst prüfen',
      checkMenu: 'Was Lens prüfen kann', developer: 'Entwickler', openInvestigation: 'Alles öffnen',
    };
    const { names, tool, items, labels, root } = mount(undefined, { strings });
    expect(names()).toEqual(['Lens öffnen: Monthly revenue', 'Prüfen', 'Fragen', 'Diagramm', 'Tabelle', 'Kennzahlen', 'Belege', 'Exportieren', 'Review, 1 von 3', 'Mehr']);
    expect(root.getElementById('fl-menu-check')?.getAttribute('aria-label')).toBe('Was Lens prüfen kann');
    tool('export').click();
    expect(labels('export')[0]).toBe('Kurzbericht kopieren');
    expect(items('export')[0]?.querySelector('.fl-menu-detail')?.textContent).toBe('Zuerst prüfen');
    tool('more').click();
    expect(labels('more')).toEqual(['Alles öffnen', 'Entwickler']);
  });

  it('reports a key the toolbar does not use, and ignores it', () => {
    const { report, names } = mount(undefined, { strings: { chek: 'Prüfen' } });
    expect(names()).toContain('Check');
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'toolbar-ignored', path: '/ui/lang/chek' }));
  });
});

describe('initial', () => {
  it('shows a view on load', () => {
    const { root, tool, controller } = mount({ initial: 'figures' });
    expect(tool('view-figures').getAttribute('aria-pressed')).toBe('true');
    expect((root.querySelector('.fl-layer') as HTMLElement).hidden).toBe(false);
    expect(controller.prepare).toHaveBeenCalled();
  });

  it('opens a menu on load without moving focus', async () => {
    vi.useFakeTimers();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    const { popup, tool } = mount({ initial: 'export' });
    vi.advanceTimersByTime(50);
    expect(popup('export').hidden).toBe(false);
    expect(tool('export').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(outside);
  });
});

describe('fullscreen', () => {
  function stubFullscreen() {
    let current: Element | null = null;
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current });
    const request = vi.fn(function (this: Element) {
      // The stub records the element fullscreen was requested on, as the browser does.
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      current = this;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    });
    const exit = vi.fn(() => {
      current = null;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    });
    Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: request });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
    cleanups.push(() => {
      Reflect.deleteProperty(document, 'fullscreenEnabled');
      Reflect.deleteProperty(document, 'fullscreenElement');
      Reflect.deleteProperty(Element.prototype, 'requestFullscreen');
      Reflect.deleteProperty(document, 'exitFullscreen');
    });
    return {
      request,
      exit,
      /** The browser ends it, as Escape does. */
      escape(): void {
        current = null;
        document.dispatchEvent(new Event('fullscreenchange'));
      },
    };
  }

  it('is offered only where the browser can show an element full screen', () => {
    expect(mount().tool('fullscreen')).toBeNull();
    stubFullscreen();
    expect(mount().names()).toContain('Fullscreen');
  });

  it('puts the subject with its strip and its answer full screen, and Escape puts everything back', () => {
    const screen = stubFullscreen();
    const sheets = stubSheets(cleanups);
    const { tool, toolbar } = mount();
    const before = chart.outerHTML;
    tool('fullscreen').click();
    // The element that holds the strip and the subject: the subject's own parent.
    expect(screen.request.mock.contexts[0]).toBe(card);
    expect(tool('fullscreen').getAttribute('aria-pressed')).toBe('true');
    expect(tool('fullscreen').getAttribute('aria-label')).toBe('Exit fullscreen');
    expect(toolbar.element.getAttribute('data-fullscreen')).toBe('true');
    // A page rule lays the frame out while it is full screen, and only then.
    expect(sheets.documentSheets().some((sheet) => (sheet.text ?? '').includes(':fullscreen'))).toBe(true);
    expect(chart.outerHTML).toBe(before);
    screen.escape();
    expect(tool('fullscreen').getAttribute('aria-pressed')).toBe('false');
    expect(tool('fullscreen').getAttribute('aria-label')).toBe('Fullscreen');
    expect(toolbar.element.hasAttribute('data-fullscreen')).toBe(false);
    expect(sheets.documentSheets()).toEqual([]);
    // The button ends it too.
    tool('fullscreen').click();
    tool('fullscreen').click();
    expect(screen.exit).toHaveBeenCalledTimes(1);
    expect(toolbar.element.hasAttribute('data-fullscreen')).toBe(false);
  });

  it('a Lens view goes full screen as itself', () => {
    const screen = stubFullscreen();
    const slot = document.createElement('div');
    chart.append(slot);
    const { tool } = mount(undefined, { container: slot, kind: 'view', answer: false, onView: vi.fn() });
    tool('fullscreen').click();
    expect(screen.request.mock.contexts[0]).toBe(chart);
  });

  it('stops listening for the browser when the toolbar goes, and leaves full screen', () => {
    const screen = stubFullscreen();
    const removed = vi.spyOn(document, 'removeEventListener');
    const { tool, toolbar } = mount();
    tool('fullscreen').click();
    toolbar.destroy();
    expect(screen.exit).toHaveBeenCalled();
    expect(removed.mock.calls.some((call) => call[0] === 'fullscreenchange')).toBe(true);
  });
});

describe('the chart\'s picture in the Export menu', () => {
  function picture(overrides: Partial<ToolbarImageExport> = {}) {
    return {
      formats: ['png', 'jpeg', 'svg', 'pdf'] as const,
      print: true,
      save: vi.fn(async () => true),
      printChart: vi.fn(),
      ...overrides,
    } satisfies ToolbarImageExport;
  }

  it('lists PNG, JPEG, SVG, PDF and Print after the brief, made by the chart in the page', async () => {
    const image = picture();
    const { tool, labels, items, live } = mount(undefined, { image });
    tool('export').click();
    expect(labels('export')).toEqual(['Copy brief', 'Download brief', 'Export source values', 'Copy mapping', 'Download PNG', 'Download JPEG', 'Download SVG', 'Download PDF', 'Print chart']);
    (items('export')[4] as HTMLButtonElement).click();
    expect(image.save).toHaveBeenCalledWith('png', 'monthly-revenue.png');
    await settle();
    expect(live()).toBe('Chart saved as PNG.');
    tool('export').click();
    (items('export')[5] as HTMLButtonElement).click();
    expect(image.save).toHaveBeenLastCalledWith('jpeg', 'monthly-revenue.jpg');
    tool('export').click();
    (items('export')[8] as HTMLButtonElement).click();
    expect(image.printChart).toHaveBeenCalledTimes(1);
  });

  it('says so when the picture could not be made', async () => {
    const { tool, items, live } = mount(undefined, { image: picture({ save: vi.fn(async () => false) }) });
    tool('export').click();
    (items('export')[6] as HTMLButtonElement).click();
    await settle();
    expect(live()).toBe('The chart could not be saved as SVG.');
  });

  it('offers only the formats the chart can give, in the order the host sets', () => {
    const { tool, labels } = mount({ exportMenu: ['print', '|', 'svg', 'png', 'copy-brief'] }, { image: picture({ formats: ['svg'] }) });
    tool('export').click();
    expect(labels('export')).toEqual(['Print chart', 'Download SVG', 'Copy brief']);
  });

  it('a table has no picture to save', () => {
    const { tool, labels } = mount(undefined, { kind: 'table' });
    tool('export').click();
    expect(labels('export')).toEqual(['Copy brief', 'Download brief', 'Export source values', 'Copy mapping']);
  });
});

describe('the chat hook', () => {
  function hook(open = false) {
    const listeners = new Set<(open: boolean) => void>();
    const chat = {
      open,
      toggle: vi.fn((question?: string) => {
        chat.open = question ? true : !chat.open;
        for (const listener of listeners) listener(chat.open);
      }),
      subscribe: vi.fn((listener: (open: boolean) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }),
    } satisfies ChatHook & { open: boolean };
    return { chat, listeners };
  }

  it('makes Ask open and close the chat, with aria-expanded, instead of the Ask form', () => {
    const { chat, listeners } = hook();
    const { tool, root, toolbar } = mount(undefined, { chat });
    const ask = tool('ask');
    expect(ask.hasAttribute('aria-haspopup')).toBe(false);
    expect(root.getElementById('fl-popup-ask')).toBeNull();
    expect(ask.getAttribute('aria-expanded')).toBe('false');
    ask.click();
    expect(chat.toggle).toHaveBeenCalledWith();
    expect(ask.getAttribute('aria-expanded')).toBe('true');
    ask.click();
    expect(ask.getAttribute('aria-expanded')).toBe('false');
    // The chat closing by itself is heard.
    chat.open = true;
    for (const listener of listeners) listener(true);
    expect(ask.getAttribute('aria-expanded')).toBe('true');
    toolbar.destroy();
    expect(listeners.size).toBe(0);
  });

  it('opens the chat from More where the strip had no room for Ask, and on load when asked', () => {
    const observer = stubResizeObserver(cleanups);
    const { chat } = hook();
    const { tool, items, root } = mount(undefined, { chat });
    const layout = layOut(root, cleanups, 1000);
    observer.report();
    layout.set(260);
    observer.report();
    expect(tool('ask').getAttribute('data-shed')).toBe('true');
    tool('more').click();
    (items('more').find((item) => item.textContent === 'Ask a question') as HTMLButtonElement).click();
    expect(chat.toggle).toHaveBeenCalledTimes(1);
    expect(chat.open).toBe(true);
    const onLoad = hook();
    mount({ initial: 'ask' }, { chat: onLoad.chat });
    expect(onLoad.chat.toggle).toHaveBeenCalledTimes(1);
    expect(onLoad.chat.open).toBe(true);
  });

  it('without a chat, Ask is the small form it always was', () => {
    const { tool, popup } = mount();
    expect(tool('ask').getAttribute('aria-haspopup')).toBe('dialog');
    tool('ask').click();
    expect(popup('ask').hidden).toBe(false);
  });
});

describe('an answer under the strip', () => {
  it('appears for what was asked here, not for what the drawer worked out', () => {
    const { controller, root, tool, items } = mount();
    const block = root.querySelector('.fl-toolbar-answer') as HTMLElement;
    // The drawer opens and runs its first check: nothing moves under the strip.
    controller.patch({ answer: makeAnswer({ id: 'drawer-default' }) });
    expect(block.hidden).toBe(true);
    // Asked here: it appears, and then follows the answer on file.
    tool('check').click();
    (items('check')[0] as HTMLButtonElement).click();
    controller.patch({ answer: makeAnswer({ id: 'asked-here' }) });
    expect(block.hidden).toBe(false);
    controller.patch({ answer: makeAnswer({ id: 'from-the-drawer-later' }) });
    expect(block.hidden).toBe(false);
  });

  it('says the data changed at once, before anything is read again, and the strip says so whatever its room', () => {
    const { controller, root } = mount(undefined, {}, ready({ answer: makeAnswer() }));
    controller.patch({ phase: 'working', answer: makeAnswer({ expired: true }) });
    const expired = root.querySelector('.fl-expired') as HTMLElement;
    expect(expired.hidden).toBe(false);
    const status = root.querySelector('.fl-tool-state') as HTMLElement;
    expect(status.textContent).toBe('Data changed');
    expect(status.getAttribute('data-tone')).toBe('warning');
    expect(status.getAttribute('data-fit')).toBeNull();
    // Where the words cannot be read, the mark is described by them.
    expect((root.querySelector('.fl-tool-brand') as HTMLElement).getAttribute('aria-describedby')).toBe(status.id);
    // The warning sign is drawn with "Data changed" only, never beside the population.
    expect(LENS_CSS).toContain('.fl-tool-state:not([data-tone="warning"]) .fl-icon {\n  display: none;');
  });
});

describe('every unavailable item says why', () => {
  it('in Export, in More and in Evidence', () => {
    const { tool, popup, root, items } = mount(undefined, {}, ready({ evidence: null, developer: { ...makeState().developer, mappingJson: '' } }));
    tool('export').click();
    const details = items('export').map((item) => [item.getAttribute('aria-disabled'), item.querySelector('.fl-menu-detail')?.textContent]);
    expect(details).toEqual([
      ['true', 'Run a check first'],
      ['true', 'Run a check first'],
      ['true', 'No source values for this view'],
      ['true', 'No mapping yet'],
    ]);
    tool('evidence').click();
    const work = Array.from(popup('evidence').querySelectorAll('button')).find((node) => node.textContent === 'Show work') as HTMLButtonElement;
    expect(work.getAttribute('aria-disabled')).toBe('true');
    expect(root.getElementById(work.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Run a check first: there is no working yet');
  });

  it('says it only while it applies: beside a working Show work the reason is gone', () => {
    const { tool, popup, root } = mount(undefined, {}, ready({ answer: makeAnswer() }));
    tool('evidence').click();
    const work = Array.from(popup('evidence').querySelectorAll('button')).find((node) => node.textContent === 'Show work') as HTMLButtonElement;
    expect(work.getAttribute('aria-disabled')).toBeNull();
    expect(work.getAttribute('aria-describedby')).toBeNull();
    expect((root.getElementById('fl-tool-work-why') as HTMLElement).hidden).toBe(true);
  });
});

describe('the Estimate menu', () => {
  const ESTIMATES = [
    { id: 'forecast', label: 'Forecast', question: 'Where is revenue heading over the next 3 months?', available: true },
    { id: 'trend', label: 'Trend line', question: 'What is the trend of revenue?', available: true },
    { id: 'correlation', label: 'Correlation', question: 'How closely do the series move together?', available: false, reason: 'Needs two series or more.' },
  ];
  function estimates(items = ESTIMATES) {
    const source = { items, run: vi.fn<(id: string) => void>() };
    return source;
  }

  it('sits right after Check, and lists each estimate with its question, or why it cannot be made here', () => {
    const source = estimates();
    const { names, tool, labels, items, root, popup } = mount(undefined, { estimates: source });
    const strip = names();
    expect(strip.slice(0, 4)).toEqual([BRAND, 'Check', 'Estimate', 'Ask']);
    tool('estimate').click();
    expect(root.getElementById('fl-menu-estimate')?.getAttribute('role')).toBe('menu');
    expect(labels('estimate')).toEqual(['Forecast', 'Trend line', 'Correlation, not available here']);
    expect(items('estimate').map((item) => item.querySelector('.fl-menu-detail')?.textContent)).toEqual([
      'Where is revenue heading over the next 3 months?',
      'What is the trend of revenue?',
      'Needs two series or more.',
    ]);
    expect(items('estimate')[2]?.getAttribute('aria-disabled')).toBe('true');
    // What estimates are, said once beside the list.
    expect(root.getElementById(root.getElementById('fl-menu-estimate')?.getAttribute('aria-describedby') ?? '')?.textContent).toContain('not checked figures');
    (items('estimate')[2] as HTMLButtonElement).click();
    expect(source.run).not.toHaveBeenCalled();
    expect(popup('estimate').hidden).toBe(false);
    (items('estimate')[0] as HTMLButtonElement).click();
    expect(source.run).toHaveBeenCalledWith('forecast');
    expect(popup('estimate').hidden).toBe(true);
    expect(root.activeElement).toBe(tool('estimate'));
  });

  it('beside an Estimate menu, Check\'s note says where forecasts and averages are', () => {
    const withEstimates = mount(undefined, { estimates: estimates() });
    withEstimates.tool('check').click();
    expect(withEstimates.popup('check').textContent).toContain('Forecasts and averages are under Estimate, labelled as estimates.');
    expect(withEstimates.popup('check').textContent).not.toContain('does not forecast');
    const without = mount();
    without.tool('check').click();
    expect(without.popup('check').textContent).toContain('It does not forecast or explain causes.');
  });

  it('never says Lens does not forecast while forecasts are on; says it only when the app turned them off', () => {
    // Forecasts on, but this strip has no Estimate item: only causes are out of bounds.
    const noMenu = mount({ items: ['lens', 'check', 'ask', 'more'] }, { estimates: estimates() });
    noMenu.tool('check').click();
    expect(noMenu.popup('check').querySelector('.fl-popup-note')?.textContent).toBe('Lens reports what these values establish. It does not explain causes.');
    // A list of estimates without forecast (config estimates: ['statistics', …]): the app turned forecasts off.
    const noForecast = mount(undefined, { estimates: estimates(ESTIMATES.filter((item) => item.id !== 'forecast')) });
    noForecast.tool('check').click();
    expect(noForecast.popup('check').querySelector('.fl-popup-note')?.textContent).toBe('Lens reports what these values establish. It does not forecast or explain causes.');
    // Each of the three is a ui.lang key.
    const german = mount({}, { estimates: estimates(), strings: { checkBoundaryEstimates: 'Prognosen stehen unter Schätzen.' } });
    german.tool('check').click();
    expect(german.popup('check').querySelector('.fl-popup-note')?.textContent).toBe('Prognosen stehen unter Schätzen.');
    const off = mount(undefined, { strings: { checkBoundaryNoForecast: 'Keine Prognosen.' } });
    off.tool('check').click();
    expect(off.popup('check').querySelector('.fl-popup-note')?.textContent).toBe('Keine Prognosen.');
  });

  it('shows nothing when there are no estimates, or no list of them', () => {
    expect(mount().names()).not.toContain('Estimate');
    expect(mount(undefined, { estimates: estimates([]) }).names()).not.toContain('Estimate');
  });

  it('follows the list as it changes, and keeps a host\'s word for it', () => {
    let items = ESTIMATES.slice(0, 1);
    const source = { get items() { return items; }, run: vi.fn() };
    const { tool, labels, controller, names } = mount(undefined, { estimates: source, strings: { estimate: 'Schätzen' } });
    expect(names()).toContain('Schätzen');
    items = ESTIMATES;
    controller.patch({ revision: 2 });
    tool('estimate').click();
    expect(labels('estimate')).toHaveLength(3);
    items = [];
    controller.patch({ revision: 3 });
    expect(names()).not.toContain('Schätzen');
  });

  it('is in the full, analyst and compact presets, not in viewer and minimal', () => {
    const source = estimates();
    expect(mount({ preset: 'analyst' }, { estimates: source }).names()).toContain('Estimate');
    expect(mount({ preset: 'viewer' }, { estimates: source }).names()).not.toContain('Estimate');
    expect(mount({ preset: 'minimal' }, { estimates: source }).names()).not.toContain('Estimate');
    const compact = mount({ preset: 'compact' }, { estimates: source });
    compact.tool('brand').click();
    expect(compact.names()).toContain('Estimate');
  });

  it('opens on load when asked, and moves its estimates into More with the rest', () => {
    vi.useFakeTimers();
    const opened = mount({ initial: 'estimate' }, { estimates: estimates() });
    vi.advanceTimersByTime(50);
    expect(opened.popup('estimate').hidden).toBe(false);
    vi.useRealTimers();
    const observer = stubResizeObserver(cleanups);
    const source = estimates();
    const { root, tool, labels, items } = mount(undefined, { estimates: source });
    const layout = layOut(root, cleanups, 1000);
    observer.report();
    layout.set(260);
    observer.report();
    expect(tool('estimate').getAttribute('data-shed')).toBe('true');
    tool('more').click();
    expect(labels('more')).toEqual(expect.arrayContaining(['Forecast', 'Trend line', 'Correlation, not available here']));
    (items('more').find((item) => item.textContent?.startsWith('Trend line')) as HTMLButtonElement).click();
    expect(source.run).toHaveBeenCalledWith('trend');
  });

  it('a list that is not well formed, or a run that throws, never breaks the toolbar', () => {
    const broken = { get items(): never { throw new Error('engine'); }, run: vi.fn() };
    expect(mount(undefined, { estimates: broken }).names()).not.toContain('Estimate');
    const throwing = { items: ESTIMATES, run: () => { throw new Error('engine'); } };
    const { tool, items, report } = mount(undefined, { estimates: throwing });
    tool('estimate').click();
    (items('estimate')[0] as HTMLButtonElement).click();
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'toolbar-item-failed' }));
  });
});

describe('what an answer is', () => {
  it('says "Checked" beside an answer under the strip, as a tag with its own part', () => {
    const { root } = mount(undefined, {}, ready({ answer: makeAnswer() }));
    const tag = root.querySelector('.fl-toolbar-answer .fl-kind-tag') as HTMLElement;
    expect(tag.textContent).toBe('Checked');
    expect(tag.getAttribute('data-kind')).toBe('checked');
    expect(tag.getAttribute('part')).toBe('kind-tag');
    // The question line itself is unchanged.
    expect(root.querySelector('.fl-answer-main .fl-question')?.textContent).toBe('How much did revenue change?');
  });

  it('has one tag for each kind of answer, for the estimates to use too', async () => {
    const { createKindTag, KIND_WORDS } = await import('./kind');
    expect(Object.entries(KIND_WORDS)).toEqual([['checked', 'Checked'], ['statistic', 'Statistic'], ['estimate', 'Estimate']]);
    const tag = createKindTag(document, 'estimate', 'Schätzung');
    expect([tag.className, tag.getAttribute('data-kind'), tag.textContent]).toEqual(['fl-kind-tag', 'estimate', 'Schätzung']);
    expect(createKindTag(document, 'statistic').textContent).toBe('Statistic');
    // An estimate's frame is dashed, so it never reads as a checked figure even without colour.
    expect(LENS_CSS).toMatch(/\.fl-kind-tag\[data-kind="estimate"\] \{\s*border-style: dashed;/);
  });
});
