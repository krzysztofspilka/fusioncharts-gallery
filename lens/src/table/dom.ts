/**
 * Read-only DOM helpers for the table adapter.
 *
 * Nothing in this module writes to the document: no attributes, no classes, no
 * listeners. Text is always taken from text nodes, never parsed as markup.
 */

export function isElement(value: unknown): value is Element {
  if (typeof value !== 'object' || value === null) return false;
  const node = value as { nodeType?: unknown; tagName?: unknown };
  return node.nodeType === 1 && typeof node.tagName === 'string';
}

/** Upper-case tag name, so HTML and XHTML documents read alike. */
export function tagOf(element: Element): string {
  return element.tagName.toUpperCase();
}

/** An attribute, or null when it is absent. */
export function attribute(element: Element, name: string): string | null {
  return element.getAttribute(name);
}

/** The element's explicit role in lower case, or "". */
export function roleOf(element: Element): string {
  return (attribute(element, 'role') ?? '').trim().toLowerCase();
}

/** Runs of whitespace (including no-break spaces) become one space; the ends are trimmed. */
export function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** A non-negative integer attribute such as aria-rowcount, or null. */
export function integerAttribute(element: Element, name: string): number | null {
  const raw = attribute(element, name);
  if (raw === null || !/^\s*-?\d+\s*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

/**
 * True when the element itself is switched off: the `hidden` attribute, `display: none`
 * or a hidden/collapsed `visibility`. Ancestors are not consulted here, except that
 * `visibility` is inherited and so already reflects them.
 */
export function isSwitchedOff(element: Element): boolean {
  if (element.hasAttribute('hidden')) return true;
  const view = element.ownerDocument?.defaultView;
  if (!view || typeof view.getComputedStyle !== 'function') return false;
  const style = view.getComputedStyle(element);
  if (style.display === 'none') return true;
  return style.visibility === 'hidden' || style.visibility === 'collapse';
}

/** `aria-hidden="true"`: removed from the accessible table, and by convention from the data. */
export function isAriaHidden(element: Element): boolean {
  return (attribute(element, 'aria-hidden') ?? '').trim().toLowerCase() === 'true';
}

/**
 * True when the element, or anything between it and `root` (exclusive), is switched off
 * or aria-hidden. Used for rows and cells inside a table.
 */
export function isHiddenWithin(element: Element, root: Element): boolean {
  let current: Element | null = element;
  while (current && current !== root) {
    if (isSwitchedOff(current) || isAriaHidden(current)) return true;
    current = current.parentElement;
  }
  return false;
}

/** True when the element or one of its ancestors is not displayed at all. */
export function isNotDisplayed(element: Element): boolean {
  const view = element.ownerDocument?.defaultView;
  let current: Element | null = element;
  while (current) {
    if (current.hasAttribute('hidden')) return true;
    if (view && typeof view.getComputedStyle === 'function' && view.getComputedStyle(current).display === 'none') return true;
    current = current.parentElement;
  }
  return false;
}

const NO_TEXT = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);
/** Elements that start a new line when rendered: their text is separated by a space. */
const BREAKS = new Set([
  'BR', 'DIV', 'P', 'LI', 'UL', 'OL', 'DL', 'DT', 'DD', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'PRE', 'BLOCKQUOTE', 'HR', 'TABLE', 'TR', 'TD', 'TH',
]);
const FORM_CONTROLS = new Set(['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON']);
const BUTTON_INPUTS = new Set(['button', 'submit', 'reset', 'image']);

export function isCheckbox(element: Element): boolean {
  if (tagOf(element) === 'INPUT') return (attribute(element, 'type') ?? '').toLowerCase() === 'checkbox';
  const role = roleOf(element);
  return role === 'checkbox' || role === 'switch';
}

export function isButton(element: Element): boolean {
  const tag = tagOf(element);
  if (tag === 'BUTTON') return true;
  if (tag === 'INPUT') return BUTTON_INPUTS.has((attribute(element, 'type') ?? '').toLowerCase());
  return roleOf(element) === 'button';
}

export function isChecked(element: Element): boolean {
  if (tagOf(element) === 'INPUT') return (element as HTMLInputElement).checked === true;
  return (attribute(element, 'aria-checked') ?? '').trim().toLowerCase() === 'true';
}

export interface CellContent {
  /** Visible text outside form controls and buttons, whitespace collapsed. */
  text: string;
  buttons: number;
  checkboxes: number;
  /** Other form controls (text inputs, selects): present, but not read. */
  otherControls: number;
  /** `<data value>` and `<time datetime>` elements, in document order. */
  machine: { value: string; text: string }[];
}

interface TextOptions {
  /** Header cells: leave out aria-hidden decoration such as sort arrows. */
  skipAriaHidden: boolean;
}

/**
 * What a cell shows. Descendants that are not displayed are left out, as is the text of
 * scripts, styles and templates. Markup is never interpreted: only text nodes are read.
 */
export function contentOf(cell: Element, options: TextOptions = { skipAriaHidden: false }): CellContent {
  const content: CellContent = { text: '', buttons: 0, checkboxes: 0, otherControls: 0, machine: [] };
  // The common case: a cell with nothing but text.
  if (cell.firstElementChild === null) {
    content.text = collapse(cell.textContent ?? '');
    return content;
  }
  const parts: string[] = [];
  collect(cell, parts, content, options);
  content.text = collapse(parts.join(''));
  return content;
}

function collect(node: Node, parts: string[], content: CellContent, options: TextOptions): void {
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === 3) {
      parts.push((child as Text).data);
      continue;
    }
    if (child.nodeType !== 1) continue;
    const element = child as Element;
    const tag = tagOf(element);
    if (NO_TEXT.has(tag)) continue;
    if (isSwitchedOff(element)) continue;
    if (options.skipAriaHidden && isAriaHidden(element)) continue;

    if (isCheckbox(element)) {
      content.checkboxes += 1;
      continue;
    }
    if (isButton(element)) {
      content.buttons += 1;
      continue;
    }
    if (FORM_CONTROLS.has(tag)) {
      content.otherControls += 1;
      continue;
    }

    const breaks = BREAKS.has(tag);
    if (breaks) parts.push(' ');
    const machineValue = tag === 'DATA' ? attribute(element, 'value') : tag === 'TIME' ? attribute(element, 'datetime') : null;
    if (machineValue !== null) {
      const inner: string[] = [];
      collect(element, inner, content, options);
      const text = inner.join('');
      content.machine.push({ value: machineValue, text: collapse(text) });
      parts.push(text);
    } else {
      collect(element, parts, content, options);
    }
    if (breaks) parts.push(' ');
  }
}

/** Plain text of an element (a caption, a labelling element), whitespace collapsed. */
export function plainText(element: Element): string {
  return contentOf(element, { skipAriaHidden: true }).text;
}
