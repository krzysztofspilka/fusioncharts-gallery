/**
 * A small menu at a point on the page: the right-click route into Lens on a host table.
 *
 * The browser sends the same event for the Menu key and Shift+F10, so the keyboard gets
 * the same menu. It opens with focus on its first item, moves with the arrow keys, and
 * closes on Escape, on a choice, on Tab, or on a click elsewhere, handing focus back to
 * where it was. Its place comes from a stylesheet of its own, not a style attribute.
 */
import type { CreateContextMenuFn } from '../types';
import { button, containKeys, createLengths, createShell, el } from './dom';
import { deepActiveElement } from './panel';
import { resolveTheme } from './theme';

export const createContextMenu: CreateContextMenuFn = ({ document: doc, x, y, label, items, onChoose, onClose }) => {
  const shell = createShell(doc, 'menu');
  const { host, root, shadow } = shell;
  const lengths = createLengths(shell, doc);
  const previous = deepActiveElement(doc);

  const backdrop = el(doc, 'div', 'fl-popup-backdrop');
  const menu = el(doc, 'div', 'fl-context');
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', label ?? 'Lens');
  menu.tabIndex = -1;
  const heading = el(doc, 'p', 'fl-context-head');
  const mark = el(doc, 'span', 'fl-mark');
  mark.setAttribute('aria-hidden', 'true');
  heading.append(mark, el(doc, 'span', undefined, label ?? 'Lens'));
  heading.setAttribute('aria-hidden', 'true');
  const list = el(doc, 'div', 'fl-menu-list');
  for (const item of items) {
    const control = button(doc, '', 'fl-menu-item');
    control.setAttribute('role', 'menuitem');
    control.tabIndex = -1;
    const text = el(doc, 'span', 'fl-menu-text');
    text.append(el(doc, 'span', 'fl-menu-label', item.label));
    if (item.detail) text.append(el(doc, 'span', 'fl-menu-detail', item.detail));
    control.append(text);
    control.addEventListener('click', () => {
      close(false);
      onChoose(item.id);
    });
    list.append(control);
  }
  menu.append(heading, list);
  root.append(backdrop, menu);

  let closed = false;
  /** @param restore whether focus goes back to where it was (not when a choice opens something). */
  function close(restore = true): void {
    if (closed) return;
    closed = true;
    releaseKeys();
    lengths.destroy();
    host.remove();
    if (restore && previous && previous.isConnected) previous.focus({ preventScroll: true });
    onClose?.();
  }

  const controls = (): HTMLElement[] => Array.from(list.querySelectorAll<HTMLElement>('.fl-menu-item'));
  menu.addEventListener('keydown', (event) => {
    const all = controls();
    const index = all.indexOf(shadow.activeElement as HTMLElement);
    let next = -1;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown') next = index < all.length - 1 ? index + 1 : 0;
    else if (event.key === 'ArrowUp') next = index > 0 ? index - 1 : all.length - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = all.length - 1;
    if (next < 0) return;
    event.preventDefault();
    event.stopPropagation();
    all[next]?.focus();
  });
  backdrop.addEventListener('click', () => close());
  // A second right-click elsewhere closes this menu rather than stacking another on it.
  backdrop.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    close();
  });
  const releaseKeys = containKeys(root);

  (doc.body ?? doc.documentElement).append(host);
  shell.setTheme(resolveTheme(doc, previous ?? host));
  lengths.set({ 'menu-x': Math.max(0, x), 'menu-y': Math.max(0, y) });
  // Keep the whole menu inside the window.
  const view = doc.defaultView;
  const box = menu.getBoundingClientRect();
  if (view && box.width > 0) {
    const left = Math.min(Math.max(8, x), Math.max(8, view.innerWidth - box.width - 8));
    const top = Math.min(Math.max(8, y), Math.max(8, view.innerHeight - box.height - 8));
    lengths.set({ 'menu-x': left, 'menu-y': top });
  }
  (controls()[0] ?? menu).focus({ preventScroll: true });

  return { element: host, close: () => close() };
};
