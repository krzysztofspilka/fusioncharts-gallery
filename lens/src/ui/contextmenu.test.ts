// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createContextMenu } from './index';
import { all, press } from './__fixtures__/harness';
import { stubSheets } from './__fixtures__/toolbar-harness';

const items = [
  { id: 'selection', label: 'Analyze in Lens: Selected rows (2)' },
  { id: 'loaded', label: 'Analyze in Lens: All loaded rows (40)', detail: 'Everything this table shows' },
];
let cell: HTMLElement;

beforeEach(() => {
  document.body.replaceChildren();
  cell = document.createElement('button');
  document.body.append(cell);
  cell.focus();
});

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const release of cleanups.splice(0)) release();
  vi.restoreAllMocks();
});

function open(overrides: Partial<Parameters<typeof createContextMenu>[0]> = {}) {
  const onChoose = vi.fn();
  const onClose = vi.fn();
  const menu = createContextMenu({ document, x: 120, y: 80, items, onChoose, onClose, ...overrides });
  const root = menu.element.shadowRoot as ShadowRoot;
  const controls = () => all<HTMLButtonElement>(root, '[role="menuitem"]');
  return { menu, root, controls, onChoose, onClose };
}

describe('context menu', () => {
  it('is a named menu at the point asked for, placed by a stylesheet and not a style attribute', () => {
    // Constructable stylesheets, as every current browser has them.
    const sheets = stubSheets(cleanups);
    const { menu, root, controls } = open();
    expect(menu.element.parentElement).toBe(document.body);
    expect(menu.element.getAttribute('data-fusionlens-ui')).toBe('menu');
    const list = root.querySelector('[role="menu"]') as HTMLElement;
    expect(list.getAttribute('aria-label')).toBe('Lens');
    expect(controls().map((control) => control.textContent)).toEqual([
      'Analyze in Lens: Selected rows (2)',
      'Analyze in Lens: All loaded rows (40)Everything this table shows',
    ]);
    expect(all(root, '[style]').length).toBe(0);
    expect(menu.element.hasAttribute('style')).toBe(false);
    expect(sheets.lengths(root)).toMatchObject({ 'menu-x': 120, 'menu-y': 80 });
    // No style element is made by script for it.
    expect(all(root, 'style').filter((style) => (style.textContent ?? '').includes('--fl-menu-x: 120px')).length).toBe(0);
  });

  it('makes a style element for its place only where the page gives a nonce for one', () => {
    const script = document.createElement('script');
    script.setAttribute('nonce', 'abc123');
    document.head.append(script);
    const { root } = open();
    const style = all<HTMLStyleElement>(root, 'style').find((node) => (node.textContent ?? '').includes('--fl-menu-x: 120px'));
    expect(style?.getAttribute('nonce')).toBe('abc123');
    script.remove();
    const without = open();
    expect(all<HTMLStyleElement>(without.root, 'style').some((node) => (node.textContent ?? '').includes('--fl-menu-x: 120px'))).toBe(false);
  });

  it('opens with focus on its first item and moves with the arrow keys', () => {
    const { root, controls } = open();
    expect(root.activeElement).toBe(controls()[0]);
    press(controls()[0] as HTMLElement, 'ArrowDown');
    expect(root.activeElement).toBe(controls()[1]);
    press(controls()[1] as HTMLElement, 'ArrowDown');
    expect(root.activeElement).toBe(controls()[0]);
    press(controls()[0] as HTMLElement, 'End');
    expect(root.activeElement).toBe(controls()[1]);
  });

  it('chooses an item and goes away', () => {
    const { menu, controls, onChoose, onClose } = open();
    (controls()[1] as HTMLButtonElement).click();
    expect(onChoose).toHaveBeenCalledWith('loaded');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu.element.isConnected).toBe(false);
  });

  it('closes on Escape, on Tab and on a click elsewhere, handing focus back', () => {
    const first = open();
    const escape = press(first.controls()[0] as HTMLElement, 'Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(first.menu.element.isConnected).toBe(false);
    expect(document.activeElement).toBe(cell);
    expect(first.onChoose).not.toHaveBeenCalled();

    const second = open();
    press(second.controls()[0] as HTMLElement, 'Tab');
    expect(second.menu.element.isConnected).toBe(false);

    const third = open();
    (third.root.querySelector('.fl-popup-backdrop') as HTMLElement).click();
    expect(third.menu.element.isConnected).toBe(false);
    expect(third.onClose).toHaveBeenCalledTimes(1);
    third.menu.close();
    expect(third.onClose).toHaveBeenCalledTimes(1);
  });

  it('shows labels as text', () => {
    const { root } = open({ items: [{ id: 'x', label: '<img src=x onerror=alert(1)>' }] });
    expect(root.querySelector('img')).toBeNull();
  });
});
