/**
 * watchTable: tells the caller when a table's rows, cells or selection have changed.
 *
 * Nothing is attached to the host table. One MutationObserver watches it from outside,
 * and two listeners sit on the document: `selectionchange` for text selections, and
 * `change` (capture) because ticking a checkbox changes no attribute a MutationObserver
 * could see. All three are removed by the stop function.
 *
 * Triggers are coalesced, and the callback runs only when what readTable returns has
 * actually changed. A hover class or a selection elsewhere on the page is not a change.
 */
import type { TableReading, WatchTableFn } from '../types';
import { isElement } from './dom';
import { readTable } from './read';

/** Quiet time after the last trigger before the table is read again. */
export const WATCH_DELAY_MS = 50;
/** A table that never stops changing is still read this often. */
export const WATCH_MAX_WAIT_MS = 250;

/** Every attribute readTable looks at. */
const WATCHED_ATTRIBUTES = [
  'hidden', 'style', 'class', 'role', 'lang', 'abbr', 'type', 'checked',
  'aria-hidden', 'aria-selected', 'aria-checked', 'aria-rowcount', 'aria-rowindex',
  'aria-colspan', 'aria-rowspan', 'aria-label', 'aria-labelledby',
  'colspan', 'rowspan', 'data-value', 'data-sort-value', 'value', 'datetime',
];

/** A short fingerprint of everything a reading holds, so two readings can be compared cheaply. */
function fingerprint(reading: TableReading): string {
  const text = JSON.stringify([
    reading.supported,
    reading.reason ?? null,
    reading.title,
    reading.fields,
    reading.rows,
    reading.positions,
    reading.hints,
    reading.selected,
    reading.total,
  ]);
  let first = 0x811c9dc5;
  let second = 0x1b873593;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second + code, 0x85ebca6b) ^ (second >>> 13);
  }
  return `${text.length}:${first >>> 0}:${second >>> 0}`;
}

const nothingToStop = (): void => undefined;

export const watchTable: WatchTableFn = (table, onChange) => {
  if (!isElement(table) || typeof onChange !== 'function') return nothingToStop;
  const document = table.ownerDocument;
  const Observer = document?.defaultView?.MutationObserver ?? (typeof MutationObserver === 'function' ? MutationObserver : undefined);
  if (!document || typeof Observer !== 'function') return nothingToStop;

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let burstStarted = 0;
  let last = fingerprint(readTable(table));

  const check = (): void => {
    timer = null;
    if (stopped) return;
    const next = fingerprint(readTable(table));
    if (next === last) return;
    last = next;
    try {
      onChange();
    } catch (error) {
      // The caller's error is the caller's to see; it must not break the watcher.
      setTimeout(() => {
        throw error;
      }, 0);
    }
  };

  const schedule = (): void => {
    if (stopped) return;
    const now = Date.now();
    if (timer === null) {
      burstStarted = now;
      timer = setTimeout(check, WATCH_DELAY_MS);
      return;
    }
    const waited = now - burstStarted;
    if (waited >= WATCH_MAX_WAIT_MS) return;
    clearTimeout(timer);
    timer = setTimeout(check, Math.min(WATCH_DELAY_MS, WATCH_MAX_WAIT_MS - waited));
  };

  const onInput = (event: Event): void => {
    const target = event.target;
    if (isElement(target) && table.contains(target)) schedule();
  };

  let observer: MutationObserver | null = null;
  let listening = false;
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    try {
      observer?.disconnect();
    } catch {
      // Already disconnected.
    }
    if (listening) {
      document.removeEventListener('selectionchange', schedule);
      document.removeEventListener('change', onInput, true);
    }
  };

  // All or nothing: a watcher that could not be set up leaves nothing behind.
  try {
    observer = new Observer(schedule);
    observer.observe(table, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });
    listening = true;
    document.addEventListener('selectionchange', schedule);
    document.addEventListener('change', onInput, true);
  } catch {
    stop();
    return nothingToStop;
  }
  return stop;
};
