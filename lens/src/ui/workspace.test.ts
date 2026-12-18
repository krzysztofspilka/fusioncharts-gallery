// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PanelController, WorkspaceController, WorkspaceSource, WorkspaceState } from '../types';
import { createWorkspace, createWorkspaceDialog } from './index';
import { all, byText, createFullController, makeAnswer, makeChecks, makeState, maybeByText, press, settle, visible } from './__fixtures__/harness';

const source = (id: string, overrides: Partial<WorkspaceSource> = {}): WorkspaceSource => ({
  id,
  title: `Source ${id}`,
  kind: 'chart',
  included: true,
  canInclude: true,
  status: 'ready',
  scopeLabel: 'Visible series · 2 complete months',
  facts: [{ label: 'Metric', value: 'Revenue (USD)' }, { label: 'Current to', value: 'March 2026' }],
  finding: { question: 'How much did revenue change?', headline: `Finding of ${id}.`, status: 'ok', tool: 'compare' },
  note: null,
  ...overrides,
});

function makeWorkspace(overrides: Partial<WorkspaceState> = {}): WorkspaceState {
  return {
    limit: 3,
    sources: [source('a', { title: 'Monthly revenue' }), source('b', { title: 'Revenue by region', kind: 'rows' }), source('c', { title: 'Open tickets', included: false, finding: null, note: 'Nothing can be checked for this source.' })],
    coverage: ['Monthly revenue and Revenue by region report the same metric for March 2026 and agree.'],
    activeId: null,
    active: null,
    brief: 'Review brief\n\n1. Monthly revenue\n   Finding of a.',
    ...overrides,
  };
}

function createController(initial: WorkspaceState = makeWorkspace()) {
  let state = initial;
  const listeners = new Set<(state: WorkspaceState) => void>();
  const panels = new Map<string, ReturnType<typeof createFullController>>();
  const controller = {
    getState: () => state,
    subscribe: (listener: (state: WorkspaceState) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    activate: vi.fn((id: string | null) => {
      const active = id === null ? null : (panels.get(id) ?? panels.set(id, createFullController(makeState({ answer: makeAnswer({ headline: `Answer for ${id}.`, sentences: [] }), checks: makeChecks() }))).get(id))!.getState();
      controller.set({ ...state, activeId: id, active });
    }),
    panel: (): PanelController | null => (state.activeId === null ? null : (panels.get(state.activeId) ?? null)),
    include: vi.fn(),
    didCopy: vi.fn(),
    set(next: WorkspaceState) {
      state = next;
      for (const listener of [...listeners]) listener(state);
    },
    listenerCount: () => listeners.size,
    panels,
  };
  return controller satisfies WorkspaceController & Record<string, unknown>;
}

let container: HTMLElement;

beforeEach(() => {
  document.body.replaceChildren();
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'clipboard');
});

function mount(state?: WorkspaceState) {
  const controller = createController(state);
  const onDownload = vi.fn();
  const workspace = createWorkspace({ container, controller, onDownload });
  const root = workspace.element.shadowRoot as ShadowRoot;
  return { controller, workspace, root, onDownload };
}

describe('workspace: the review', () => {
  it('fills the element it is given, in a shadow root of its own, not over the page', () => {
    const { workspace, root } = mount();
    expect(workspace.element.parentElement).toBe(container);
    expect(workspace.element.getAttribute('data-fusionlens-ui')).toBe('workspace');
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('h2')?.textContent).toBe('Review');
    expect(root.querySelector('.fl-ws-head .fl-muted')?.textContent).toBe('2 of 3 sources in the review. A review takes up to 3.');
  });

  it('lists every source with what it covers, its finding or the reason there is none', () => {
    const { root } = mount();
    const cards = all(root, '.fl-ws-source');
    expect(cards.map((card) => card.querySelector('.fl-ws-source-title')?.textContent)).toEqual(['Monthly revenue', 'Revenue by region', 'Open tickets']);
    expect(cards[0]?.querySelector('.fl-ws-source-meta')?.textContent).toBe('Chart · Visible series · 2 complete months');
    expect(cards[1]?.querySelector('.fl-ws-source-meta')?.textContent).toContain('Rows');
    expect(all(cards[0] as HTMLElement, 'dt').map((node) => node.textContent)).toEqual(['Metric', 'Current to']);
    expect(cards[0]?.querySelector('.fl-ws-source-finding')?.textContent).toBe('Finding of a.');
    expect(cards[2]?.querySelector('.fl-ws-source-finding')?.getAttribute('data-kind')).toBe('note');
    expect(cards[2]?.querySelector('.fl-ws-source-finding')?.textContent).toBe('Nothing can be checked for this source.');
    expect(cards.map((card) => card.getAttribute('data-included'))).toEqual(['true', 'true', null]);
  });

  it('shows what each reviewed source establishes, side by side, before any is opened', () => {
    const { root } = mount();
    const findings = visible(root, '.fl-ws-finding');
    expect(findings.map((item) => item.querySelector('.fl-h')?.textContent)).toEqual(['Monthly revenue', 'Revenue by region']);
    expect(findings[0]?.querySelector('.fl-lead')?.textContent).toBe('Finding of a.');
    expect(root.querySelector('.fl-boundary')?.textContent).toBe('Sources are shown side by side. Lens never joins them or adds one to another.');
    // Nothing on the page offers to total or join the sources.
    expect(root.textContent).not.toMatch(/combined total|sum of sources|merge/i);
  });

  it('says how the sources line up, or that there is nothing to note', () => {
    const { root, controller } = mount();
    expect(all(root, '.fl-ws-review .fl-notes li').map((node) => node.textContent)).toEqual([
      'Monthly revenue and Revenue by region report the same metric for March 2026 and agree.',
    ]);
    controller.set(makeWorkspace({ coverage: [] }));
    expect(visible(root, '.fl-ws-review .fl-notes li').length).toBe(0);
    expect(root.querySelector('.fl-ws-review > .fl-muted')?.textContent).toMatch(/Nothing to note/);
  });

  it('includes and leaves out a source, and says when the review is full', () => {
    const { root, controller } = mount(
      makeWorkspace({ sources: [source('a'), source('b'), source('c'), source('d', { included: false, canInclude: false })] }),
    );
    const boxes = all<HTMLInputElement>(root, '.fl-ws-include input');
    expect(boxes.map((box) => box.checked)).toEqual([true, true, true, false]);
    (boxes[0] as HTMLInputElement).click();
    expect(controller.include).toHaveBeenCalledWith('a', false);
    const full = boxes[3] as HTMLInputElement;
    expect(full.getAttribute('aria-disabled')).toBe('true');
    expect(full.closest('label')?.textContent).toBe('In the review (full: 3 of 3)');
    full.click();
    expect(full.checked).toBe(false);
    expect(controller.include).toHaveBeenCalledTimes(1);
  });
});

describe('workspace: investigating a source', () => {
  it('opens a source in the same investigation the drawer shows, and goes back', () => {
    const { root, controller } = mount();
    expect(visible(root, '.fl-ws-open').length).toBe(0);
    (root.querySelector('.fl-ws-source-open') as HTMLButtonElement).click();
    expect(controller.activate).toHaveBeenCalledWith('a');
    const open = root.querySelector('.fl-ws-open') as HTMLElement;
    expect(open.hidden).toBe(false);
    expect(open.querySelector('.fl-title')?.textContent).toBe('Monthly revenue');
    expect(open.querySelector('.fl-meta')?.textContent).toBe('Visible series · 2 complete months');
    expect(open.querySelector('.fl-investigation .fl-headline')?.textContent).toBe('Answer for a.');
    expect(visible(open, '.fl-checks .fl-check').length).toBe(3);
    expect(all(root, '.fl-ws-source')[0]?.getAttribute('data-active')).toBe('true');
    expect(root.activeElement).toBe(root.querySelector('.fl-ws-main'));

    byText(open, 'button', 'Back to the review').click();
    expect(controller.activate).toHaveBeenLastCalledWith(null);
    expect(open.hidden).toBe(true);
    expect(root.querySelector('.fl-investigation')).toBeNull();
  });

  it('follows the open source\'s own session, and switches cleanly to another', () => {
    const { root, controller } = mount();
    all<HTMLButtonElement>(root, '.fl-ws-source-open')[0]?.click();
    const first = controller.panels.get('a') as ReturnType<typeof createFullController>;
    expect(first.listenerCount()).toBe(1);
    first.patch({ answer: makeAnswer({ id: 'answer-2', headline: 'A newer answer.', sentences: [] }) });
    expect(root.querySelector('.fl-investigation .fl-headline')?.textContent).toBe('A newer answer.');
    byText(root, '.fl-investigation button.fl-check .fl-check-text', 'Summarize revenue').closest('button')?.click();
    expect(first.runCheck).toHaveBeenCalledWith('summary');

    all<HTMLButtonElement>(root, '.fl-ws-source-open')[1]?.click();
    expect(first.listenerCount()).toBe(0);
    expect(all(root, '.fl-investigation').length).toBe(1);
    expect(root.querySelector('.fl-investigation .fl-headline')?.textContent).toBe('Answer for b.');
  });
});

describe('workspace: the brief', () => {
  it('copies the brief as it stands and reports it', async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, controller } = mount();
    expect(root.querySelector('.fl-ws-brief')?.textContent).toBe(makeWorkspace().brief);
    byText(root, 'button', 'Copy brief').click();
    await settle();
    expect(write).toHaveBeenCalledWith(makeWorkspace().brief);
    expect(controller.didCopy).toHaveBeenCalledWith('review');
    expect(root.querySelector('.fl-ws-review .fl-status')?.textContent).toBe('Review brief copied.');
  });

  it('downloads the brief as a text file made in the page', () => {
    const view = document.defaultView as Window & typeof globalThis;
    Object.defineProperty(view.URL, 'createObjectURL', { configurable: true, value: () => 'blob:lens' });
    Object.defineProperty(view.URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    const names: string[] = [];
    vi.spyOn(view.HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    const { root, onDownload } = mount();
    byText(root, 'button', 'Download brief').click();
    expect(names).toEqual(['lens-review-brief.txt']);
    expect(onDownload).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(view.URL, 'createObjectURL');
    Reflect.deleteProperty(view.URL, 'revokeObjectURL');
  });

  it('offers neither while there is no brief', () => {
    const { root } = mount(makeWorkspace({ brief: '   ', sources: [] }));
    expect(byText(root, 'button', 'Copy brief').getAttribute('aria-disabled')).toBe('true');
    expect(byText(root, 'button', 'Download brief').getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelector('.fl-ws-sources > .fl-muted')?.textContent).toMatch(/no sources on this page yet/);
  });
});

describe('workspace: safety and teardown', () => {
  it('shows customer strings as text', () => {
    const payload = '<img src=x onerror="window.__lensXss = 1"><b>bold</b>';
    const { root } = mount(
      makeWorkspace({
        sources: [source('a', { title: payload, scopeLabel: payload, facts: [{ label: payload, value: payload }], finding: { question: payload, headline: payload, status: 'ok', tool: 'compare' } })],
        coverage: [payload],
        brief: payload,
      }),
    );
    expect(root.querySelector('img, b, script')).toBeNull();
    expect(all(root, '[style]').length).toBe(0);
    expect(root.querySelector('.fl-ws-brief')?.textContent).toBe(payload);
  });

  it('unsubscribes from the workspace and the open source on destroy', () => {
    const { workspace, controller, root } = mount();
    (root.querySelector('.fl-ws-source-open') as HTMLButtonElement).click();
    const panel = controller.panels.get('a') as ReturnType<typeof createFullController>;
    workspace.destroy();
    expect(controller.listenerCount()).toBe(0);
    expect(panel.listenerCount()).toBe(0);
    expect(container.children.length).toBe(0);
    workspace.destroy();
  });
});

describe('workspace: in a dialog, for a page without one', () => {
  it('opens full-window as a modal dialog, traps Tab, and closes on Escape back to its trigger', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const controller = createController();
    const onClose = vi.fn();
    const dialog = createWorkspaceDialog({ document, controller, onClose });
    const root = dialog.element.shadowRoot as ShadowRoot;
    const panel = root.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.element.getAttribute('data-surface')).toBe('workspace');
    expect(panel.hidden).toBe(true);
    dialog.open(trigger);
    expect(dialog.isOpen()).toBe(true);
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(root.activeElement).toBe(panel);
    expect(root.querySelector('.fl-workspace h2')?.textContent).toBe('Review');
    expect((panel.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => root.getElementById(id)?.textContent)).toEqual(['Lens', 'Review']);

    const stops = visible<HTMLElement>(panel, 'button, input, [tabindex]').filter((node) => node.tabIndex >= 0);
    const last = stops[stops.length - 1] as HTMLElement;
    last.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, composed: true });
    last.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(stops[0]);

    press(stops[0] as HTMLElement, 'Escape');
    expect(dialog.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledTimes(1);
    // Closed: it no longer listens to the review.
    expect(controller.listenerCount()).toBe(0);
    expect(maybeByText(root, 'h2', 'Review')).toBeNull();
    dialog.destroy();
    expect(dialog.element.isConnected).toBe(false);
  });
});
