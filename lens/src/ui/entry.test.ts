// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEntryButton, createPanel } from './index';
import { createMockController } from './__fixtures__/harness';

const CONTAINER_STYLE = 'width: 400px; height: 300px;';

let container: HTMLElement;
let chart: HTMLElement;

function anchors(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-fusionlens-ui="entry"]'));
}

function buttonOf(element: HTMLElement): HTMLButtonElement {
  return element.shadowRoot?.querySelector('button') as HTMLButtonElement;
}

beforeEach(() => {
  document.body.replaceChildren();
  container = document.createElement('div');
  container.id = 'chart-1';
  container.className = 'card chart';
  container.setAttribute('style', CONTAINER_STYLE);
  chart = document.createElement('span');
  chart.textContent = 'chart';
  container.append(chart);
  document.body.append(container);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document.defaultView as Window, 'matchMedia');
  document.documentElement.removeAttribute('style');
});

describe('entry button', () => {
  it('adds a visible button that says what it does, as a first-child anchor', () => {
    const entry = createEntryButton({ container, onActivate: vi.fn() });
    expect(container.firstElementChild).toBe(entry.element);
    expect(entry.element.getAttribute('data-fusionlens-ui')).toBe('entry');
    expect(Array.from(container.children)).toEqual([entry.element, chart]);
    const button = buttonOf(entry.element);
    expect(button.textContent).toBe('Check the numbers');
    expect(button.type).toBe('button');
    expect(button.hasAttribute('aria-label')).toBe(false);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.hidden).toBe(false);
    // The Lens mark is decoration: the words are the name.
    expect(button.querySelector('.fl-mark')?.getAttribute('aria-hidden')).toBe('true');
    entry.destroy();
  });

  it("leaves the container's inline style, classes and attributes untouched", () => {
    const before = Array.from(container.attributes).map((attr) => [attr.name, attr.value]);
    const entry = createEntryButton({ container, onActivate: vi.fn() });
    expect(container.getAttribute('style')).toBe(CONTAINER_STYLE);
    expect(Array.from(container.attributes).map((attr) => [attr.name, attr.value])).toEqual(before);
    // The anchor carries no inline style either: its size comes from the shadow stylesheet.
    expect(entry.element.hasAttribute('style')).toBe(false);
    expect(entry.element.childNodes.length).toBe(0);
    entry.destroy();
    expect(container.getAttribute('style')).toBe(CONTAINER_STYLE);
    expect(Array.from(container.attributes).map((attr) => [attr.name, attr.value])).toEqual(before);
    expect(Array.from(container.childNodes)).toEqual([chart]);
  });

  it('does not add a style attribute to a container that has none', () => {
    container.removeAttribute('style');
    const entry = createEntryButton({ container, onActivate: vi.fn() });
    expect(container.hasAttribute('style')).toBe(false);
    entry.destroy();
    expect(container.hasAttribute('style')).toBe(false);
  });

  it('calls onActivate with the button, which can take focus back', () => {
    const onActivate = vi.fn();
    const entry = createEntryButton({ container, onActivate });
    const button = buttonOf(entry.element);
    button.click();
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onActivate).toHaveBeenCalledWith(button);
    button.focus();
    expect(document.activeElement).toBe(entry.element);
    expect(entry.element.shadowRoot?.activeElement).toBe(button);
    entry.destroy();
  });

  it('is idempotent per container: a second call leaves one button and takes over', () => {
    const first = vi.fn();
    const second = vi.fn();
    const one = createEntryButton({ container, onActivate: first });
    const two = createEntryButton({ container, onActivate: second });
    expect(anchors().length).toBe(1);
    expect(two.element).toBe(one.element);
    expect(container.querySelectorAll('[data-fusionlens-ui]').length).toBe(1);
    buttonOf(two.element).click();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    // The older handle no longer owns the button.
    one.destroy();
    expect(anchors().length).toBe(1);
    two.destroy();
    expect(anchors().length).toBe(0);
  });

  it('gives separate containers separate buttons', () => {
    const other = document.createElement('div');
    document.body.append(other);
    const one = createEntryButton({ container, onActivate: vi.fn() });
    const two = createEntryButton({ container: other, onActivate: vi.fn() });
    expect(anchors().length).toBe(2);
    one.destroy();
    expect(anchors()).toEqual([two.element]);
    two.destroy();
  });

  it('puts the button back first when the container was redrawn', () => {
    const entry = createEntryButton({ container, onActivate: vi.fn() });
    // A chart library replaces the container's content.
    container.replaceChildren(document.createElement('svg'));
    expect(entry.element.isConnected).toBe(false);
    const again = createEntryButton({ container, onActivate: vi.fn() });
    expect(anchors().length).toBe(1);
    expect(container.firstElementChild).toBe(again.element);
    again.destroy();
    expect(anchors().length).toBe(0);
  });

  it('can be created again after destroy, and gives the same button back', () => {
    const stale = vi.fn();
    const first = createEntryButton({ container, onActivate: stale });
    const button = buttonOf(first.element);
    first.destroy();
    // Destroyed: out of the page and inert.
    expect(anchors().length).toBe(0);
    button.click();
    expect(stale).not.toHaveBeenCalled();

    const onActivate = vi.fn();
    const entry = createEntryButton({ container, onActivate });
    expect(anchors().length).toBe(1);
    // The same element, so whoever kept it as a focus target still has a live button.
    expect(buttonOf(entry.element)).toBe(button);
    button.click();
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(stale).not.toHaveBeenCalled();
    entry.destroy();
  });

  it('adds what it is on to the accessible name, after the visible words', () => {
    const entry = createEntryButton({ container, subject: 'Monthly revenue', onActivate: vi.fn() });
    const button = buttonOf(entry.element);
    expect(button.textContent).toBe('Check the numbers');
    expect(button.getAttribute('aria-label')).toBe('Check the numbers: Monthly revenue');
    entry.destroy();
  });

  it('shows the label it is given as the visible text', () => {
    const entry = createEntryButton({ container, label: 'Analyse', onActivate: vi.fn() });
    const button = buttonOf(entry.element);
    expect(button.textContent).toBe('Analyse');
    expect(button.hasAttribute('aria-label')).toBe(false);
    // A later call can change the label, and its handle is the one that owns the button.
    const later = createEntryButton({ container, onActivate: vi.fn() });
    expect(button.textContent).toBe('Check the numbers');
    entry.destroy();
    expect(anchors().length).toBe(1);
    later.destroy();
    expect(anchors().length).toBe(0);
  });

  it('treats label text as text', () => {
    const entry = createEntryButton({ container, label: '<img src=x onerror=alert(1)>', onActivate: vi.fn() });
    const button = buttonOf(entry.element);
    expect(button.querySelector('img')).toBeNull();
    expect(button.textContent).toBe('<img src=x onerror=alert(1)>');
    entry.destroy();
  });

  it('sits in the flow for a static container and in the corner of a positioned one', () => {
    const flow = createEntryButton({ container, onActivate: vi.fn() });
    expect(flow.element.getAttribute('data-mode')).toBe('flow');
    flow.destroy();

    const view = document.defaultView as Window;
    const real = view.getComputedStyle.bind(view);
    vi.spyOn(view, 'getComputedStyle').mockImplementation((element: Element) => {
      const style = real(element);
      return element === container ? ({ ...style, position: 'relative', getPropertyValue: () => '' } as never) : style;
    });
    const corner = createEntryButton({ container, onActivate: vi.fn() });
    expect(corner.element.getAttribute('data-mode')).toBe('corner');
    expect(container.getAttribute('style')).toBe(CONTAINER_STYLE);
    corner.destroy();
  });

  it("follows the host's color scheme", () => {
    document.documentElement.style.setProperty('color-scheme', 'dark');
    const entry = createEntryButton({ container, onActivate: vi.fn() });
    expect(entry.element.shadowRoot?.querySelector('.fl-root')?.getAttribute('data-theme')).toBe('dark');
    entry.destroy();
  });

  it('destroy removes the anchor and every listener it added', () => {
    const query = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    Object.defineProperty(document.defaultView, 'matchMedia', { configurable: true, value: vi.fn(() => query) });
    const view = document.defaultView as Window;
    const spies = [
      [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')],
      [vi.spyOn(view, 'addEventListener'), vi.spyOn(view, 'removeEventListener')],
      [vi.spyOn(container, 'addEventListener'), vi.spyOn(container, 'removeEventListener')],
    ] as const;
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const onActivate = vi.fn();

    const one = createEntryButton({ container, onActivate });
    const other = document.createElement('div');
    document.body.append(other);
    const two = createEntryButton({ container: other, onActivate });
    // Buttons in one document share a single media-query listener.
    expect(query.addEventListener).toHaveBeenCalledTimes(1);

    const button = buttonOf(one.element);
    one.destroy();
    expect(query.removeEventListener).not.toHaveBeenCalled();
    two.destroy();
    one.destroy();

    expect(anchors().length).toBe(0);
    expect(Array.from(container.childNodes)).toEqual([chart]);
    expect(query.removeEventListener).toHaveBeenCalledTimes(1);
    expect(query.removeEventListener.mock.calls[0]).toEqual(query.addEventListener.mock.calls[0]);
    expect(disconnect).toHaveBeenCalledTimes(1);
    for (const [added, removed] of spies) {
      expect(removed.mock.calls.map((call) => [call[0], call[1]])).toEqual(
        added.mock.calls.map((call) => [call[0], call[1]]),
      );
    }
    // The detached button still exists for whoever holds it, but nothing is left in the page.
    expect(button.isConnected).toBe(false);
  });

  it('works as the trigger of a panel: focus returns to the button through the anchor', () => {
    const controller = createMockController();
    const panel = createPanel({ document, controller });
    const entry = createEntryButton({ container, onActivate: (button) => panel.open(button) });
    const button = buttonOf(entry.element);
    button.focus();
    button.click();
    expect(panel.isOpen()).toBe(true);
    expect(document.activeElement).toBe(panel.element);
    panel.close();
    expect(document.activeElement).toBe(entry.element);
    expect(entry.element.shadowRoot?.activeElement).toBe(button);

    // Opened through the API with the anchor element as the trigger.
    panel.open(entry.element);
    panel.close();
    expect(entry.element.shadowRoot?.activeElement).toBe(button);
    panel.destroy();
    entry.destroy();
  });
  describe('state', () => {
    const wrapOf = (element: HTMLElement) => element.shadowRoot?.querySelector('.fl-entry') as HTMLElement;

    it('starts idle and says nothing more than its name', () => {
      const entry = createEntryButton({ container, onActivate: vi.fn() });
      const button = buttonOf(entry.element);
      expect(wrapOf(entry.element).getAttribute('data-status')).toBe('idle');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.hasAttribute('aria-describedby')).toBe(false);
      entry.destroy();
    });

    it('shows that its analysis is open', () => {
      const entry = createEntryButton({ container, onActivate: vi.fn() });
      entry.update({ status: 'open' });
      expect(wrapOf(entry.element).getAttribute('data-status')).toBe('open');
      expect(buttonOf(entry.element).getAttribute('aria-expanded')).toBe('true');
      entry.update({ status: 'idle' });
      expect(buttonOf(entry.element).getAttribute('aria-expanded')).toBe('false');
      entry.destroy();
    });

    it('says in words when the data changed after the last answer, and keeps those words in the name', () => {
      const entry = createEntryButton({ container, subject: 'Monthly revenue', onActivate: vi.fn() });
      const button = buttonOf(entry.element);
      entry.update({ status: 'answered' });
      expect(button.textContent).toBe('Check the numbers');
      expect(entry.element.shadowRoot?.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/still matches/);
      entry.update({ status: 'expired' });
      expect(wrapOf(entry.element).getAttribute('data-status')).toBe('expired');
      expect(button.textContent).toBe('Data changed');
      expect(button.getAttribute('aria-label')).toBe('Data changed: Monthly revenue');
      expect(entry.element.shadowRoot?.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/data changed/i);
      entry.destroy();
    });

    it('ignores an update from a handle that no longer owns the entry', () => {
      const first = createEntryButton({ container, onActivate: vi.fn() });
      const second = createEntryButton({ container, onActivate: vi.fn() });
      first.update({ status: 'expired' });
      expect(buttonOf(second.element).textContent).toBe('Check the numbers');
      second.destroy();
    });
  });

  describe('placement', () => {
    it('is an ordinary inline control inside a Lens view', () => {
      const slot = document.createElement('div');
      document.body.append(slot);
      slot.append(document.createElement('span'));
      const entry = createEntryButton({ container: slot, placement: 'inline', label: 'Ask a question', onActivate: vi.fn() });
      expect(entry.element.getAttribute('data-mode')).toBe('inline');
      expect(entry.element.hasAttribute('data-corner')).toBe(false);
      // Appended, not inserted first: an inline entry is part of the view's own layout.
      expect(slot.lastElementChild).toBe(entry.element);
      expect(buttonOf(entry.element).textContent).toBe('Ask a question');
      entry.destroy();
      slot.remove();
    });

    it('sits immediately before an anchor that cannot hold it, such as a table, and leaves it untouched', () => {
      const table = document.createElement('table');
      table.setAttribute('class', 'orders');
      const body = table.createTBody();
      body.insertRow().insertCell().textContent = 'SO-1';
      container.append(table);
      const before = table.outerHTML;
      const entry = createEntryButton({ container, anchor: table, label: 'Analyze in Lens', subject: 'Open orders', onActivate: vi.fn() });
      expect(table.previousElementSibling).toBe(entry.element);
      expect(entry.element.getAttribute('data-mode')).toBe('flow');
      expect(table.outerHTML).toBe(before);
      expect(table.querySelector('[data-fusionlens-ui]')).toBeNull();
      expect(buttonOf(entry.element).getAttribute('aria-label')).toBe('Analyze in Lens: Open orders');
      entry.destroy();
      expect(container.querySelector('[data-fusionlens-ui]')).toBeNull();
      expect(table.outerHTML).toBe(before);
    });

    it('moves to a corner where it covers none of the chart\'s own text', async () => {
      const view = document.defaultView as Window;
      const real = view.getComputedStyle.bind(view);
      vi.spyOn(view, 'getComputedStyle').mockImplementation((element: Element) => {
        const style = real(element);
        return element === container ? ({ ...style, position: 'relative', getPropertyValue: () => '' } as never) : style;
      });
      const rect = (left: number, top: number, width: number, height: number): DOMRect =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
      // A chart whose caption sits in the top-right corner.
      const caption = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      container.append(caption);
      vi.spyOn(caption, 'getBoundingClientRect').mockReturnValue(rect(250, 6, 140, 18));
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300));
      const entry = createEntryButton({ container, onActivate: vi.fn() });
      const group = entry.element.shadowRoot?.querySelector('.fl-entry-actions') as HTMLElement;
      vi.spyOn(group, 'getBoundingClientRect').mockImplementation(() =>
        entry.element.getAttribute('data-corner') === 'top-right' ? rect(260, 8, 132, 28) : rect(8, 8, 132, 28),
      );
      entry.update({ status: 'idle' });
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(entry.element.getAttribute('data-corner')).toBe('top-left');
      entry.destroy();
    });

    it('shrinks to the mark alone rather than cover a title when no corner is free', async () => {
      const rect = (left: number, top: number, width: number, height: number): DOMRect =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
      // A narrow chart whose caption runs across most of its top edge.
      const caption = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      container.append(caption);
      vi.spyOn(caption, 'getBoundingClientRect').mockReturnValue(rect(10, 8, 230, 18));
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 300, 300));
      const entry = createEntryButton({ container, onActivate: vi.fn() });
      const wrap = entry.element.shadowRoot?.querySelector('.fl-entry') as HTMLElement;
      const group = entry.element.shadowRoot?.querySelector('.fl-entry-actions') as HTMLElement;
      vi.spyOn(group, 'getBoundingClientRect').mockImplementation(() => {
        const size = wrap.getAttribute('data-compact') === 'true' ? 44 : 180;
        return entry.element.getAttribute('data-corner') === 'top-right' ? rect(292 - size, 8, size, 28) : rect(8, 8, size, 28);
      });
      entry.update({ status: 'idle' });
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(wrap.getAttribute('data-compact')).toBe('true');
      expect(entry.element.getAttribute('data-corner')).toBe('top-right');
      expect(buttonOf(entry.element).textContent).toBe('Check the numbers');
      entry.destroy();
    });

    it('shows the mark alone on a small chart, keeping its name', async () => {
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 160 } as DOMRect);
      const entry = createEntryButton({ container, onActivate: vi.fn() });
      await new Promise((resolve) => setTimeout(resolve, 30));
      const wrap = entry.element.shadowRoot?.querySelector('.fl-entry') as HTMLElement;
      expect(wrap.getAttribute('data-compact')).toBe('true');
      expect(buttonOf(entry.element).textContent).toBe('Check the numbers');
      entry.destroy();
    });
  });

  describe('hover mode', () => {
    const parts = (element: HTMLElement) => {
      const root = element.shadowRoot as ShadowRoot;
      return {
        wrap: root.querySelector('.fl-entry') as HTMLElement,
        group: root.querySelector('.fl-entry-actions') as HTMLElement,
        toggle: root.querySelector('.fl-entry-toggle') as HTMLButtonElement,
        actions: Array.from(root.querySelectorAll<HTMLButtonElement>('.fl-entry-actions button')),
      };
    };
    const actions = [{ id: 'ask', label: 'Ask a question' }];

    it('offers its actions side by side, as real buttons, and computes nothing to show them', () => {
      const onActivate = vi.fn();
      const entry = createEntryButton({ container, mode: 'hover', actions, onActivate });
      const { wrap, group, actions: buttons, toggle } = parts(entry.element);
      expect(wrap.getAttribute('data-entry-mode')).toBe('hover');
      expect(group.getAttribute('role')).toBe('group');
      expect(buttons.map((button) => button.textContent)).toEqual(['Check the numbers', 'Ask a question']);
      // Where there is no hover, one compact button opens the same actions.
      expect(toggle.hidden).toBe(false);
      expect(toggle.textContent).toBe('Lens actions');
      expect(toggle.getAttribute('aria-controls')).toBe(group.id);
      expect(onActivate).not.toHaveBeenCalled();

      (buttons[1] as HTMLButtonElement).click();
      expect(onActivate).toHaveBeenCalledWith(buttons[0], 'ask');
      (buttons[0] as HTMLButtonElement).click();
      expect(onActivate).toHaveBeenLastCalledWith(buttons[0]);
      entry.destroy();
    });

    it('appears while the pointer is over the chart and stays as the pointer moves onto it', () => {
      const entry = createEntryButton({ container, mode: 'hover', actions, onActivate: vi.fn() });
      const { wrap } = parts(entry.element);
      expect(wrap.hasAttribute('data-revealed')).toBe(false);
      container.dispatchEvent(new Event('pointerenter'));
      expect(wrap.getAttribute('data-revealed')).toBe('true');
      // The entry is inside the container, so moving onto it is not leaving.
      entry.element.dispatchEvent(new Event('pointerover', { bubbles: true }));
      expect(wrap.getAttribute('data-revealed')).toBe('true');
      container.dispatchEvent(new Event('pointerleave'));
      expect(wrap.hasAttribute('data-revealed')).toBe(false);
      entry.destroy();
    });

    it('goes on Escape without the pointer moving, takes nothing from the page, and comes back on the next visit', () => {
      const entry = createEntryButton({ container, mode: 'hover', actions, onActivate: vi.fn() });
      const { wrap } = parts(entry.element);
      container.dispatchEvent(new Event('pointerenter'));
      const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      document.body.dispatchEvent(escape);
      expect(wrap.hasAttribute('data-revealed')).toBe(false);
      expect(wrap.getAttribute('data-dismissed')).toBe('true');
      expect(escape.defaultPrevented).toBe(false);
      container.dispatchEvent(new Event('pointerleave'));
      container.dispatchEvent(new Event('pointerenter'));
      expect(wrap.getAttribute('data-revealed')).toBe('true');
      entry.destroy();
    });

    it('listens to the page for Escape only while the pointer is over the chart', () => {
      const added = vi.spyOn(document, 'addEventListener');
      const removed = vi.spyOn(document, 'removeEventListener');
      const entry = createEntryButton({ container, mode: 'hover', actions, onActivate: vi.fn() });
      expect(added).not.toHaveBeenCalled();
      container.dispatchEvent(new Event('pointerenter'));
      expect(added.mock.calls.map((call) => call[0])).toEqual(['keydown']);
      container.dispatchEvent(new Event('pointerleave'));
      expect(removed.mock.calls.map((call) => [call[0], call[1]])).toEqual(added.mock.calls.map((call) => [call[0], call[1]]));
      container.dispatchEvent(new Event('pointerenter'));
      entry.destroy();
      expect(removed.mock.calls.length).toBe(added.mock.calls.length);
    });

    it('opens and closes behind the compact button for touch and keyboard', () => {
      const onActivate = vi.fn();
      const entry = createEntryButton({ container, mode: 'hover', actions, onActivate });
      const { wrap, toggle, actions: buttons } = parts(entry.element);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      toggle.click();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(wrap.getAttribute('data-expanded')).toBe('true');
      (buttons[1] as HTMLButtonElement).click();
      // Choosing an action puts the actions away again.
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      toggle.click();
      toggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      entry.destroy();
    });

    it('button mode shows the main action only and adds no listener to the container', () => {
      const added = vi.spyOn(container, 'addEventListener');
      const entry = createEntryButton({ container, actions, onActivate: vi.fn() });
      const { actions: buttons, toggle, wrap } = parts(entry.element);
      expect(buttons.map((button) => button.textContent)).toEqual(['Check the numbers']);
      expect(toggle.hidden).toBe(true);
      expect(wrap.getAttribute('data-entry-mode')).toBe('button');
      expect(added).not.toHaveBeenCalled();
      entry.destroy();
    });
  });
});
