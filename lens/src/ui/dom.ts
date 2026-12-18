/**
 * Small DOM helpers. Dynamic strings only ever reach the page through `textContent` and
 * attribute values: nothing in this module parses HTML or writes a `style` attribute.
 */
import { adoptStyles } from './styles';
import type { ThemeName } from './styles';

export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(doc: Document, label: string, className = 'fl-btn'): HTMLButtonElement {
  const node = el(doc, 'button', className, label);
  node.type = 'button';
  return node;
}

export function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

export function setAttr(node: Element, name: string, value: string | null): void {
  if (value === null) {
    if (node.hasAttribute(name)) node.removeAttribute(name);
  } else if (node.getAttribute(name) !== value) {
    node.setAttribute(name, value);
  }
}

export function setHidden(node: HTMLElement, hidden: boolean): void {
  if (node.hidden !== hidden) node.hidden = hidden;
}

/**
 * Unavailable controls use `aria-disabled` rather than the `disabled` attribute, so a
 * control that becomes unavailable while it has focus keeps the focus.
 */
export function setUnavailable(node: Element, unavailable: boolean): void {
  setAttr(node, 'aria-disabled', unavailable ? 'true' : null);
}

export function isUnavailable(node: Element): boolean {
  return node.getAttribute('aria-disabled') === 'true';
}

const keyed = new WeakMap<Element, Map<string, HTMLElement>>();

/**
 * Make `parent`'s children match `items`, reusing the element already created for each
 * key. Elements that stay are neither recreated nor moved, so focus, selection and
 * listeners survive a redraw. `update` runs for every item, new or reused.
 * `parent` must hold nothing but the children managed here.
 */
export function reconcile<T, E extends HTMLElement>(
  parent: Element,
  items: readonly T[],
  keyOf: (item: T, index: number) => string,
  create: (item: T, index: number) => E,
  update: (element: E, item: T, index: number) => void,
): E[] {
  const previous = (keyed.get(parent) ?? new Map()) as Map<string, E>;
  const next = new Map<string, E>();
  const ordered: E[] = [];
  items.forEach((item, index) => {
    let key = keyOf(item, index);
    while (next.has(key)) key += '\u0000';
    const element = previous.get(key) ?? create(item, index);
    next.set(key, element);
    ordered.push(element);
  });
  for (const [key, element] of previous) {
    if (next.get(key) !== element) element.remove();
  }
  ordered.forEach((element, index) => {
    const current = parent.children[index];
    if (current !== element) parent.insertBefore(element, current ?? null);
    update(element, items[index] as T, index);
  });
  keyed.set(parent, next);
  return ordered;
}

const TEXT_ENTRY = 'input, select, textarea';
const ROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

/**
 * True when a key event is one a Lens control uses itself: typing in a field, Space or
 * Enter on a button, the arrow keys on a table row. Keys pressed with Ctrl, Alt or Meta,
 * and Tab, are never Lens's.
 */
export function isConsumedKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Tab') return false;
  const target = event.target as Element | null;
  if (!target || typeof target.matches !== 'function') return false;
  if (target.matches(TEXT_ENTRY)) return true;
  if (target.matches('button, summary')) return event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter';
  if (target.matches('tr[tabindex]')) return ROW_KEYS.has(event.key);
  return false;
}

function containKey(event: Event): void {
  if (isConsumedKey(event as KeyboardEvent)) event.stopPropagation();
}

/**
 * Keep the keys Lens uses inside Lens. Outside a shadow root a key event looks as if it
 * came from the host element, not from a field or a button, so a page-level shortcut
 * ("/", "s", Space) would otherwise fire while the viewer types a question or presses a
 * Lens button. Every other key still reaches the page. Returns the function that removes
 * the listeners.
 */
export function containKeys(root: HTMLElement): () => void {
  const types = ['keydown', 'keypress', 'keyup'] as const;
  for (const type of types) root.addEventListener(type, containKey);
  return () => {
    for (const type of types) root.removeEventListener(type, containKey);
  };
}

/**
 * Geometry that only the running page knows (how tall the chart under a layer is, where
 * a menu was asked for), handed to the stylesheet as private custom properties on the
 * host. It goes through a stylesheet of its own, never a `style` attribute, so it holds
 * under a Content-Security-Policy without 'unsafe-inline'. Values are lengths in pixels.
 */
export function createLengths(shell: Shell, doc: Document): { set(lengths: Readonly<Record<string, number>>): void; destroy(): void } {
  const view = doc.defaultView;
  let sheet: CSSStyleSheet | null = null;
  let element: HTMLStyleElement | null = null;
  try {
    if (view && 'adoptedStyleSheets' in shell.shadow && typeof view.CSSStyleSheet === 'function') {
      sheet = new view.CSSStyleSheet();
      shell.shadow.adoptedStyleSheets = [...shell.shadow.adoptedStyleSheets, sheet];
    }
  } catch {
    sheet = null;
  }
  if (!sheet) {
    // Without constructable stylesheets (Safari before 16.4, Firefox before 101) a style
    // element is used only where the page gives a nonce for it. Under a policy without one
    // it would be blocked, so nothing is written and the stylesheet's defaults hold: those
    // browsers have no top layer either, so their menus open in the flow and need no place.
    const tagged = doc.querySelector<HTMLElement>('style[nonce], link[rel~="stylesheet"][nonce], script[nonce]');
    const nonce = tagged ? tagged.nonce || tagged.getAttribute('nonce') || '' : '';
    if (nonce) {
      element = doc.createElement('style');
      element.setAttribute('nonce', nonce);
      shell.shadow.append(element);
    }
  }
  let last = '';
  return {
    set(lengths) {
      const declarations = Object.entries(lengths)
        .filter(([name, value]) => /^[a-z-]+$/.test(name) && Number.isFinite(value))
        .map(([name, value]) => `--fl-${name}: ${Math.round(value)}px;`)
        .join(' ');
      const text = `:host { ${declarations} }`;
      if (text === last) return;
      last = text;
      try {
        if (sheet) sheet.replaceSync(text);
        else if (element) element.textContent = text;
      } catch {
        // The layout falls back to the stylesheet's defaults.
      }
    },
    destroy() {
      if (sheet) shell.shadow.adoptedStyleSheets = shell.shadow.adoptedStyleSheets.filter((item) => item !== sheet);
      element?.remove();
    },
  };
}

export interface Shell {
  /** The element in the page. It carries `data-fusionlens-ui` and nothing visible of its own. */
  readonly host: HTMLElement;
  readonly shadow: ShadowRoot;
  /** The styled root inside the shadow tree. */
  readonly root: HTMLElement;
  setTheme(theme: ThemeName): void;
}

/** A host element with an open shadow root, the Lens stylesheet and a themed root inside it. */
export function createShell(
  doc: Document,
  kind: 'panel' | 'entry' | 'view' | 'workspace' | 'menu',
  init: { delegatesFocus?: boolean } = {},
): Shell {
  const host = doc.createElement('div');
  host.setAttribute('data-fusionlens-ui', kind);
  const shadow = host.attachShadow({ mode: 'open', delegatesFocus: init.delegatesFocus === true });
  adoptStyles(shadow, doc);
  const root = el(doc, 'div', 'fl-root');
  root.setAttribute('data-theme', 'light');
  shadow.append(root);
  return {
    host,
    shadow,
    root,
    setTheme(theme) {
      setAttr(root, 'data-theme', theme);
    },
  };
}
