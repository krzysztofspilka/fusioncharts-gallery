/**
 * The entry: how a viewer gets from a chart or a Lens view into its analysis.
 *
 * It says what it does ("Check the numbers"), shows the Lens mark, and carries the state
 * of its session without anything being computed for it: nothing asked yet, open now, an
 * answer on file, or data that changed since the last answer.
 *
 *   button mode  one visible control.
 *   hover mode   the actions wait out of sight until the pointer is over the container or
 *                focus reaches them, and sit behind a compact button where there is no
 *                hover. They stay while the pointer moves onto them and go on Escape.
 *
 * On a host chart the entry lives in the shadow root of a box without size, inserted as
 * the container's first child and pinned to whichever corner has no chart text under it.
 * The container itself is not touched: no inline style, no class, no change to its size
 * or to the position of its content. Inside a Lens view it is an ordinary inline control.
 */
import type { CreateEntryButtonFn, EntryAction, EntryStatus } from '../types';
import { button, containKeys, createShell, el, setAttr, setHidden, setText } from './dom';
import type { Shell } from './dom';
import { watchTheme } from './theme';

export const DEFAULT_LABEL = 'Check the numbers';
const EXPIRED_LABEL = 'Data changed';
const TOGGLE_LABEL = 'Lens actions';
/** Below this container width the entry shows the mark alone. */
const COMPACT_WIDTH = 260;
/** Chart text closer than this to the entry counts as under it. */
const CLEARANCE = 4;
const MAX_TEXT_NODES = 600;

const STATUS_TEXT: Readonly<Record<EntryStatus, string>> = {
  idle: '',
  open: 'Open now.',
  answered: 'Your last answer still matches the data.',
  expired: 'The data changed after your last answer. Open Lens to run it again.',
};

type Corner = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

interface Entry {
  shell: Shell;
  wrap: HTMLElement;
  group: HTMLElement;
  control: HTMLButtonElement;
  label: HTMLElement;
  description: HTMLElement;
  toggle: HTMLButtonElement;
  onClick: () => void;
  onActivate: ((button: HTMLElement, action?: string) => void) | null;
  /** The handle returned by the latest call. Older handles no longer own the entry. */
  owner: object | null;
  /** Everything to undo when the owner lets go. */
  release: (() => void) | null;
}

/**
 * One entry per container, kept (detached and inert) after destroy. A container whose
 * entry is destroyed and created again gets the same button element back, so a surface
 * that was opened from it can still return focus to it.
 */
const entries = new WeakMap<HTMLElement, Entry>();

function isPositioned(container: HTMLElement): boolean {
  const view = container.ownerDocument.defaultView;
  if (!view) return false;
  try {
    const position = view.getComputedStyle(container).position;
    return position !== '' && position !== 'static';
  } catch {
    return false;
  }
}

function createEntry(doc: Document): Entry {
  // delegatesFocus: focusing the anchor element focuses the button inside it.
  const shell = createShell(doc, 'entry', { delegatesFocus: true });
  const wrap = el(doc, 'div', 'fl-entry');
  const group = el(doc, 'div', 'fl-entry-actions');
  group.id = 'fl-entry-actions';
  const control = button(doc, '', 'fl-entry-btn');
  const mark = el(doc, 'span', 'fl-mark');
  mark.setAttribute('aria-hidden', 'true');
  const label = el(doc, 'span', 'fl-entry-label', DEFAULT_LABEL);
  control.append(mark, label);
  const description = el(doc, 'span', 'fl-sr');
  description.id = 'fl-entry-status';
  group.append(control);
  // Where there is no hover, the actions sit behind this one compact button.
  const toggle = button(doc, '', 'fl-entry-btn fl-entry-toggle');
  const toggleMark = el(doc, 'span', 'fl-mark');
  toggleMark.setAttribute('aria-hidden', 'true');
  toggle.append(toggleMark, el(doc, 'span', 'fl-sr', TOGGLE_LABEL));
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', group.id);
  toggle.hidden = true;
  wrap.append(group, toggle, description);
  shell.root.append(wrap);
  const entry: Entry = {
    shell,
    wrap,
    group,
    control,
    label,
    description,
    toggle,
    onClick: () => entry.onActivate?.(control),
    onActivate: null,
    owner: null,
    release: null,
  };
  return entry;
}

function intersects(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right + CLEARANCE && a.right > b.left - CLEARANCE && a.top < b.bottom + CLEARANCE && a.bottom > b.top - CLEARANCE;
}

/** Where the container's own text is drawn (a chart's caption, axis names and labels). */
function textBoxes(container: HTMLElement, host: HTMLElement): DOMRect[] {
  const boxes: DOMRect[] = [];
  const nodes = container.querySelectorAll('text, caption, figcaption, h1, h2, h3, h4, h5, h6, legend, th');
  for (let index = 0; index < nodes.length && index < MAX_TEXT_NODES; index += 1) {
    const node = nodes[index] as Element;
    if (host.contains(node)) continue;
    const box = node.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) boxes.push(box);
  }
  return boxes;
}

export const createEntryButton: CreateEntryButtonFn = ({ container, anchor, mode, placement, label, subject, actions, onActivate }) => {
  const doc = container.ownerDocument;
  const view = doc.defaultView;
  let entry = entries.get(container);
  if (!entry) {
    entry = createEntry(doc);
    entries.set(container, entry);
  }
  const current = entry;
  // A new call for the same container takes over from the previous one.
  current.release?.();
  const owner = {};
  current.owner = owner;
  current.onActivate = onActivate;
  const { wrap, group, control, toggle, description, shell } = current;
  const host = shell.host;
  const hover = mode === 'hover';
  const inline = placement === 'inline';
  // What the entry is pinned to and kept clear of: the anchor when one is given (a table), else the container.
  const subjectElement = anchor && container.contains(anchor) && anchor !== container ? anchor : container;
  const before = subjectElement === container ? null : subjectElement;
  const baseLabel = label === undefined || label.trim() === '' ? DEFAULT_LABEL : label.trim();
  const about = subject === undefined ? '' : subject.trim();
  const extras: readonly EntryAction[] = (actions ?? []).filter((action) => action.label.trim() !== '');
  let status: EntryStatus = 'idle';
  let revealed = false;
  let expanded = false;
  let dismissed = false;
  let placing = false;

  control.addEventListener('click', current.onClick);
  const releaseKeys = containKeys(shell.root);

  function drawStatus(): void {
    // When the data has changed under an answer, the entry says so in its own words.
    const visible = status === 'expired' ? EXPIRED_LABEL : baseLabel;
    setText(current.label, visible);
    // The visible words always open the accessible name.
    setAttr(control, 'aria-label', about === '' ? null : `${visible}: ${about}`);
    setAttr(wrap, 'data-status', status);
    setText(description, STATUS_TEXT[status]);
    setAttr(control, 'aria-describedby', STATUS_TEXT[status] === '' ? null : description.id);
    setAttr(control, 'aria-expanded', status === 'open' ? 'true' : 'false');
  }

  function drawReveal(): void {
    setAttr(wrap, 'data-revealed', hover && revealed && !dismissed ? 'true' : null);
    setAttr(wrap, 'data-dismissed', hover && dismissed ? 'true' : null);
    setAttr(wrap, 'data-expanded', hover && expanded ? 'true' : null);
    setAttr(toggle, 'aria-expanded', expanded ? 'true' : 'false');
  }

  /**
   * Pin the entry to the first corner where it covers none of the container's text. If
   * the full entry fits nowhere, the mark alone is tried in each corner: the name stays
   * the same, and a title is never covered while there is a way not to.
   */
  function place(): void {
    placing = false;
    if (current.owner !== owner || inline || !host.isConnected) return;
    // Beside an anchor the box is always in the flow, on the anchor's top edge.
    const positioned = before === null && isPositioned(container);
    setAttr(host, 'data-mode', positioned ? 'corner' : 'flow');
    let width = 0;
    try {
      width = subjectElement.getBoundingClientRect().width;
    } catch {
      width = 0;
    }
    const small = width > 0 && width < COMPACT_WIDTH;
    // A box in the flow sits on the container's top edge, so only the top corners exist.
    const corners: Corner[] = positioned ? ['top-right', 'top-left', 'bottom-right', 'bottom-left'] : ['top-right', 'top-left'];
    let texts: DOMRect[] | null = null;
    for (const compact of small ? [true] : [false, true]) {
      setAttr(wrap, 'data-compact', compact ? 'true' : null);
      for (const corner of corners) {
        setAttr(host, 'data-corner', corner);
        const box = group.getBoundingClientRect();
        // Nothing is laid out (a detached page, a test without layout): the first corner, in full.
        if (box.width === 0 || box.height === 0) {
          setAttr(wrap, 'data-compact', small ? 'true' : null);
          setAttr(host, 'data-corner', corners[0] as Corner);
          return;
        }
        texts ??= textBoxes(subjectElement, host);
        if (!texts.some((text) => intersects(box, text))) return;
      }
    }
    setAttr(host, 'data-corner', corners[0] as Corner);
  }

  function schedulePlace(): void {
    if (placing || inline) return;
    placing = true;
    if (view && typeof view.requestAnimationFrame === 'function') view.requestAnimationFrame(place);
    else place();
  }

  // ── Actions beside the main one ──
  setAttr(wrap, 'data-entry-mode', hover ? 'hover' : 'button');
  setAttr(group, 'role', hover ? 'group' : null);
  setAttr(group, 'aria-label', hover ? 'Lens' : null);
  setHidden(toggle, !hover);
  setAttr(control, 'aria-haspopup', 'dialog');
  const extraButtons = new Map<HTMLElement, string>();
  const extraNodes = Array.from(group.children).slice(1) as HTMLElement[];
  for (const node of extraNodes) node.remove();
  for (const action of hover ? extras : []) {
    const node = button(doc, action.label.trim(), 'fl-entry-btn fl-entry-action');
    node.setAttribute('aria-haspopup', 'dialog');
    extraButtons.set(node, action.id);
    group.append(node);
  }
  const onExtra = (event: Event): void => {
    const target = (event.target as Element | null)?.closest?.('button') as HTMLElement | null;
    const id = target ? extraButtons.get(target) : undefined;
    if (!target || id === undefined) return;
    expanded = false;
    drawReveal();
    current.onActivate?.(control, id);
  };
  group.addEventListener('click', onExtra);

  // ── Hover mode: reveal, keep, dismiss ──
  let pageListening = false;
  const listenToPage = (on: boolean): void => {
    if (on === pageListening) return;
    pageListening = on;
    if (on) doc.addEventListener('keydown', onPageEscape);
    else doc.removeEventListener('keydown', onPageEscape);
  };
  const onEnter = (): void => {
    revealed = true;
    drawReveal();
    listenToPage(true);
  };
  const onLeave = (): void => {
    revealed = false;
    dismissed = false;
    drawReveal();
    listenToPage(false);
  };
  /**
   * Escape hides the actions without the pointer having to leave the chart. This is the
   * one listener Lens places on the page, only in hover mode and only while the pointer
   * is over the container. It takes nothing from the page: the event carries on.
   */
  function onPageEscape(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !revealed || dismissed) return;
    dismissed = true;
    expanded = false;
    drawReveal();
  }
  const onEntryKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !hover || dismissed || !(revealed || expanded || wrap.matches(':focus-within'))) return;
    dismissed = true;
    expanded = false;
    drawReveal();
  };
  const onFocusOut = (event: FocusEvent): void => {
    const to = event.relatedTarget as Node | null;
    if (to && wrap.contains(to)) return;
    // Focus has left: the next visit starts fresh.
    if (!revealed) dismissed = false;
    expanded = false;
    drawReveal();
  };
  const onToggle = (): void => {
    expanded = !expanded;
    dismissed = false;
    drawReveal();
  };
  if (hover) {
    container.addEventListener('pointerenter', onEnter);
    container.addEventListener('pointerleave', onLeave);
    wrap.addEventListener('keydown', onEntryKeydown);
    wrap.addEventListener('focusout', onFocusOut);
    toggle.addEventListener('click', onToggle);
  }

  // ── Place it ──
  if (inline) {
    setAttr(host, 'data-mode', 'inline');
    setAttr(host, 'data-corner', null);
    setAttr(wrap, 'data-compact', null);
    if (host.parentNode !== container) container.append(host);
  } else {
    // A positioned container gets a box without size pinned to a corner, fully out of the
    // flow; otherwise a zero-height block in the flow marks the top edge.
    setAttr(host, 'data-mode', before === null && isPositioned(container) ? 'corner' : 'flow');
    if (!host.hasAttribute('data-corner')) setAttr(host, 'data-corner', 'top-right');
    if (before) {
      if (before.previousSibling !== host) before.parentNode?.insertBefore(host, before);
    } else if (container.firstChild !== host) {
      container.insertBefore(host, container.firstChild);
    }
  }
  drawStatus();
  drawReveal();
  const stopTheme = watchTheme(doc, host, shell.setTheme);
  let observer: ResizeObserver | null = null;
  if (!inline && view && typeof view.ResizeObserver === 'function') {
    observer = new view.ResizeObserver(schedulePlace);
    observer.observe(subjectElement);
  }
  schedulePlace();

  const release = (): void => {
    if (current.owner !== owner) return;
    current.owner = null;
    current.onActivate = null;
    current.release = null;
    control.removeEventListener('click', current.onClick);
    group.removeEventListener('click', onExtra);
    if (hover) {
      container.removeEventListener('pointerenter', onEnter);
      container.removeEventListener('pointerleave', onLeave);
      listenToPage(false);
      wrap.removeEventListener('keydown', onEntryKeydown);
      wrap.removeEventListener('focusout', onFocusOut);
      toggle.removeEventListener('click', onToggle);
    }
    releaseKeys();
    observer?.disconnect();
    observer = null;
    stopTheme();
  };
  current.release = release;

  return {
    element: host,
    update(next) {
      if (current.owner !== owner) return;
      const known = next.status === 'open' || next.status === 'answered' || next.status === 'expired' ? next.status : 'idle';
      if (known !== status) {
        status = known;
        drawStatus();
      }
      // The chart may have been redrawn since the entry was placed.
      schedulePlace();
    },
    destroy() {
      if (current.owner !== owner) return;
      release();
      host.remove();
    },
  };
};
