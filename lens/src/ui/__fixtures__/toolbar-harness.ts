/**
 * Test support for the toolbar: the browser features jsdom lacks (the top layer, constructable
 * stylesheets, layout, a ResizeObserver that reports when asked), each put back after the test.
 */
import { vi } from 'vitest';

export type Cleanup = () => void;

/**
 * The Popover API as browsers have it: showPopover() puts an element with a popover attribute
 * in the top layer, hidePopover() takes it out, and :popover-open says which. `drop` takes an
 * element out the way a browser does when its host is moved or removed: without telling anyone.
 */
export function stubTopLayer(cleanups: Cleanup[]) {
  const layer: Element[] = [];
  const proto = HTMLElement.prototype as HTMLElement & Record<string, unknown>;
  const matches = Element.prototype.matches;
  Object.defineProperty(proto, 'showPopover', {
    configurable: true,
    value(this: HTMLElement) {
      if (this.getAttribute('popover') === null) throw new DOMException('Not a popover.', 'NotSupportedError');
      if (!this.isConnected) throw new DOMException('Not in a document.', 'InvalidStateError');
      if (layer.includes(this)) throw new DOMException('Already showing.', 'InvalidStateError');
      layer.push(this);
    },
  });
  Object.defineProperty(proto, 'hidePopover', {
    configurable: true,
    value(this: HTMLElement) {
      const index = layer.indexOf(this);
      if (index >= 0) layer.splice(index, 1);
    },
  });
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':popover-open') return layer.includes(this);
    return matches.call(this, selector);
  });
  cleanups.push(() => {
    Reflect.deleteProperty(proto, 'showPopover');
    Reflect.deleteProperty(proto, 'hidePopover');
  });
  return {
    layer,
    drop(): void {
      layer.splice(0, layer.length);
    },
  };
}

/**
 * Constructable stylesheets, as every current browser has them: `new CSSStyleSheet()`,
 * `replaceSync`, and `adoptedStyleSheets` on shadow roots and the document. Returns every
 * sheet made, so a test can read what the toolbar wrote.
 */
export function stubSheets(cleanups: Cleanup[]) {
  const view = document.defaultView as Window & typeof globalThis;
  const sheets: { text: string }[] = [];
  class Sheet {
    text = '';
    constructor() {
      sheets.push(this);
    }
    replaceSync(text: string): void {
      this.text = text;
    }
  }
  const adopted = new WeakMap<object, unknown[]>();
  const descriptor = {
    configurable: true,
    get(this: object) {
      return adopted.get(this) ?? [];
    },
    set(this: object, value: unknown[]) {
      adopted.set(this, value);
    },
  };
  const original = Object.getOwnPropertyDescriptor(view, 'CSSStyleSheet');
  Object.defineProperty(view, 'CSSStyleSheet', { configurable: true, writable: true, value: Sheet });
  Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', descriptor);
  Object.defineProperty(Document.prototype, 'adoptedStyleSheets', descriptor);
  cleanups.push(() => {
    if (original) Object.defineProperty(view, 'CSSStyleSheet', original);
    Reflect.deleteProperty(ShadowRoot.prototype, 'adoptedStyleSheets');
    Reflect.deleteProperty(Document.prototype, 'adoptedStyleSheets');
  });
  return {
    sheets,
    /** The pixel lengths a shadow root's private sheets hold now. */
    lengths(root: ShadowRoot): Record<string, number> {
      const text = ((root as unknown as { adoptedStyleSheets: { text?: string }[] }).adoptedStyleSheets ?? []).map((sheet) => sheet.text ?? '').join(' ');
      return Object.fromEntries(Array.from(text.matchAll(/--fl-([a-z-]+): (-?\d+)px/g), (match) => [match[1] as string, Number(match[2])]));
    },
    documentSheets(): { text?: string }[] {
      return (document as unknown as { adoptedStyleSheets: { text?: string }[] }).adoptedStyleSheets ?? [];
    },
  };
}

/** A ResizeObserver that reports when asked. The first one made is the toolbar's own. */
export function stubResizeObserver(cleanups: Cleanup[]) {
  const view = document.defaultView as Window & typeof globalThis;
  const callbacks: (() => void)[] = [];
  const observed: Element[] = [];
  Object.defineProperty(view, 'ResizeObserver', {
    configurable: true,
    value: class {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe(target: Element): void {
        observed.push(target);
      }
      disconnect(): void {}
    },
  });
  cleanups.push(() => Reflect.deleteProperty(view, 'ResizeObserver'));
  return {
    observed,
    /** The toolbar's own observer reports a change of size. */
    report(): void {
      callbacks[0]?.();
    },
  };
}

const rect = (left: number, width: number, top = 0, height = 40) =>
  ({ left, right: left + width, width, top, bottom: top + height, height, x: left, y: top, toJSON() {} }) as DOMRect;

/**
 * Lay the strip out in a simple model of the browser's: each control is 30 px as an icon and
 * 30 px plus 7 px a character with its words; a separator is 13 px; the population is the
 * spring that takes what is left, and its text needs 6 px a character. `width` is the strip's
 * room; with `width: 'content'` the strip is as wide as its items (a shrink-to-fit parent).
 */
export function layOut(root: ShadowRoot, cleanups: Cleanup[], initial: number | 'content' = 800) {
  let width: number | 'content' = initial;
  const host = root.host as HTMLElement;
  const bar = () => root.querySelector('.fl-toolbar') as HTMLElement;
  const shown = (node: Element): boolean =>
    !(node as HTMLElement).hidden &&
    node.getAttribute('data-shed') !== 'true' &&
    !(node.classList.contains('fl-tool-state') && node.getAttribute('data-listed') === 'false' && node.getAttribute('data-tone') !== 'warning');
  const toolWidth = (node: Element | null): number => {
    if (!node || !shown(node) || node.closest('[hidden]')) return 0;
    if (node.getAttribute('data-label') === 'hidden') return 30;
    return 30 + (node.querySelector('.fl-tool-label')?.textContent?.length ?? 0) * 7;
  };
  const widthOf = (node: Element): number => {
    if (!shown(node)) return 0;
    if (node.classList.contains('fl-tool-sep')) return 13;
    if (node.classList.contains('fl-tool')) return toolWidth(node);
    if (node.classList.contains('fl-tool-item')) return toolWidth(node.firstElementChild);
    if (node.classList.contains('fl-tool-group')) return Array.from(node.children).reduce((sum, child) => sum + toolWidth(child), 0);
    if (node.classList.contains('fl-tool-state')) return node.getAttribute('data-tone') === 'warning' ? (node.textContent?.length ?? 0) * 7 + 16 : 0;
    return 0;
  };
  const fixed = (): number => Array.from(bar().children).reduce((sum, child) => sum + widthOf(child), 0) + 8;
  const room = (): number => (width === 'content' ? fixed() : width);
  /** Every box in the strip, worked out in one pass; asked again whenever the strip's own box is read. */
  let boxes: Map<Element, DOMRect> | null = null;
  function compute(): Map<Element, DOMRect> {
    const map = new Map<Element, DOMRect>();
    const strip = bar();
    const total = room();
    map.set(strip, rect(0, total));
    map.set(host, rect(0, total));
    const children = Array.from(strip.children);
    const status = children.find((child) => child.classList.contains('fl-tool-state'));
    const spring = status && shown(status) && status.getAttribute('data-tone') !== 'warning' ? Math.max(0, total - fixed()) : 0;
    let x = 4;
    for (const child of children) {
      const w = child === status && spring > 0 ? spring : widthOf(child);
      map.set(child, rect(x, w));
      if (child === status) {
        const text = child.querySelector('.fl-tool-state-text');
        if (text) map.set(text, rect(x, (text.textContent?.length ?? 0) * 6));
      }
      let inner = x;
      for (const control of Array.from(child.querySelectorAll('.fl-tool'))) {
        const tw = toolWidth(control);
        map.set(control, rect(inner, tw));
        inner += tw;
      }
      x += w;
    }
    return map;
  }
  const real = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const strip = bar();
    if (this === host || this === strip || boxes === null) boxes = compute();
    if (!strip.contains(this) && this !== host) return real.call(this);
    const known = boxes.get(this);
    if (known) return known;
    const owner = Array.from(boxes.keys()).find((node) => node !== strip && node !== host && node.contains(this));
    return owner ? (boxes.get(owner) as DOMRect) : rect(0, 0, 0, 0);
  });
  cleanups.push(() => vi.restoreAllMocks());
  return {
    set(next: number | 'content'): void {
      width = next;
      boxes = null;
    },
  };
}
