// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, unmountAll } from './__fixtures__/dom';
import { readTable, watchTable } from './index';
import { WATCH_DELAY_MS, WATCH_MAX_WAIT_MS } from './watch';

const PAGE = `<div>
  <p id="elsewhere">Text outside the table.</p>
  <table class="orders" aria-rowcount="41">
    <thead><tr><th><input type="checkbox"></th><th>Name</th><th>Qty</th></tr></thead>
    <tbody>
      <tr><td><input type="checkbox"></td><td>alpha</td><td>1</td></tr>
      <tr><td><input type="checkbox"></td><td>beta</td><td>2</td></tr>
      <tr hidden><td><input type="checkbox"></td><td>gamma</td><td>3</td></tr>
    </tbody>
    <tfoot><tr><td></td><td>Total</td><td>6</td></tr></tfoot>
  </table>
</div>`;

let root: HTMLElement;
let table: HTMLElement;
let stops: (() => void)[];

function watch(onChange: () => void, target: HTMLElement = table): () => void {
  const stop = watchTable(target, onChange);
  stops.push(stop);
  return stop;
}

/** Lets MutationObserver deliver, which happens in a microtask. */
async function delivered(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

/** A burst has ended: the observer has delivered and the quiet time has passed. */
async function settled(): Promise<void> {
  await delivered();
  vi.advanceTimersByTime(WATCH_DELAY_MS);
}

const bodyRows = (): HTMLTableRowElement[] => Array.from(table.querySelectorAll<HTMLTableRowElement>('tbody tr'));
const cellText = (rowIndex: number, cellIndex: number): Text => bodyRows()[rowIndex].cells[cellIndex].firstChild as Text;

function selectionChanged(): void {
  document.dispatchEvent(new Event('selectionchange'));
}

function selectInside(node: Node): void {
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  selectionChanged();
}

beforeEach(() => {
  vi.useFakeTimers();
  root = mount(PAGE);
  table = root.querySelector('table') as HTMLElement;
  stops = [];
});

afterEach(() => {
  stops.forEach((stop) => stop());
  vi.useRealTimers();
  vi.restoreAllMocks();
  unmountAll();
});

describe('watchTable: changes to rows and cells', () => {
  it('calls back once for a burst of mutations', async () => {
    const onChange = vi.fn();
    watch(onChange);
    cellText(0, 1).data = 'ALPHA';
    cellText(1, 2).data = '20';
    bodyRows()[2].hidden = false;
    const added = bodyRows()[0].cloneNode(true) as HTMLTableRowElement;
    table.querySelector('tbody')?.appendChild(added);
    added.cells[1].textContent = 'delta';
    expect(onChange).not.toHaveBeenCalled();

    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10 * WATCH_MAX_WAIT_MS);
    await delivered();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('calls back once for mutations that arrive in several tasks close together', async () => {
    const onChange = vi.fn();
    watch(onChange);
    for (const text of ['a', 'ab', 'abc', 'abcd']) {
      cellText(0, 1).data = text;
      await delivered();
      vi.advanceTimersByTime(WATCH_DELAY_MS - 10);
    }
    expect(onChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(WATCH_DELAY_MS);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('still calls back while a table keeps changing', async () => {
    const onChange = vi.fn();
    watch(onChange);
    for (let tick = 1; tick <= 20; tick += 1) {
      cellText(1, 2).data = String(tick);
      await delivered();
      vi.advanceTimersByTime(WATCH_DELAY_MS / 2);
    }
    // 20 changes over 500 ms: reported while it goes on, not only when it stops.
    expect(onChange.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(onChange.mock.calls.length).toBeLessThanOrEqual(3);
    const during = onChange.mock.calls.length;
    vi.advanceTimersByTime(WATCH_MAX_WAIT_MS);
    expect(onChange.mock.calls.length).toBeGreaterThanOrEqual(during);
    expect(onChange.mock.calls.length).toBeLessThanOrEqual(during + 1);
  });

  it.each([
    ['a cell text change', () => { cellText(0, 1).data = 'changed'; }],
    ['a row being added', () => { table.querySelector('tbody')?.appendChild(bodyRows()[0].cloneNode(true)); }],
    ['a row being removed', () => { bodyRows()[1].remove(); }],
    ['a row being hidden', () => { bodyRows()[0].hidden = true; }],
    ['a hidden row being shown', () => { bodyRows()[2].removeAttribute('hidden'); }],
    ['a row hidden by inline style', () => { bodyRows()[0].style.display = 'none'; }],
    ['a machine-readable value', () => { bodyRows()[0].cells[2].setAttribute('data-value', '100'); }],
    ['a header rename', () => { (table.querySelectorAll('th')[1].firstChild as Text).data = 'Customer'; }],
    ['the stated total', () => { table.setAttribute('aria-rowcount', '99'); }],
    ['a row marked selected', () => { bodyRows()[1].setAttribute('aria-selected', 'true'); }],
    ['a shape that can no longer be read', () => { bodyRows()[0].cells[1].setAttribute('colspan', '2'); }],
  ])('reports %s', async (_name, change) => {
    const onChange = vi.fn();
    watch(onChange);
    change();
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a class that changes nothing that is read', () => { bodyRows()[0].classList.add('hover'); table.classList.toggle('striped'); }],
    ['an attribute the reader does not use', () => { bodyRows()[0].setAttribute('data-row-id', '7'); table.setAttribute('data-state', 'busy'); }],
    ['a change in the footer', () => { (table.querySelector('tfoot td:last-child')?.firstChild as Text).data = '7'; }],
    ['a change in a hidden row', () => { cellText(2, 1).data = 'still hidden'; }],
    ['a change that is undone before the table is read again', () => { cellText(0, 1).data = 'x'; cellText(0, 1).data = 'alpha'; }],
    ['a change outside the table', () => { (root.querySelector('#elsewhere')?.firstChild as Text).data = 'Other text.'; }],
  ])('does not report %s', async (_name, change) => {
    const onChange = vi.fn();
    watch(onChange);
    change();
    await settled();
    vi.advanceTimersByTime(WATCH_MAX_WAIT_MS);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('hands the caller a table that already reads as changed', async () => {
    const seen: unknown[] = [];
    watch(() => seen.push(readTable(table).rows.map((row) => row.Name)));
    cellText(0, 1).data = 'first';
    await settled();
    cellText(1, 1).data = 'second';
    await settled();
    expect(seen).toEqual([['first', 'beta'], ['first', 'second']]);
  });
});

describe('watchTable: changes to the selection', () => {
  it('reports a text selection inside the table', async () => {
    const onChange = vi.fn();
    watch(onChange);
    selectInside(bodyRows()[0].cells[1]);
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(readTable(table).selected).toEqual([0]);

    selectInside(bodyRows()[1].cells[1]);
    await settled();
    expect(onChange).toHaveBeenCalledTimes(2);

    document.getSelection()?.removeAllRanges();
    selectionChanged();
    await settled();
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(readTable(table).selected).toEqual([]);
  });

  it('does not report a selection elsewhere on the page, or the same selection again', async () => {
    const onChange = vi.fn();
    watch(onChange);
    selectInside(root.querySelector('#elsewhere') as Node);
    await settled();
    expect(onChange).not.toHaveBeenCalled();

    selectInside(bodyRows()[0].cells[1]);
    await settled();
    for (let repeat = 0; repeat < 5; repeat += 1) selectionChanged();
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('reports a row checkbox being ticked, which changes no attribute', async () => {
    const onChange = vi.fn();
    watch(onChange);
    const box = bodyRows()[1].querySelector('input') as HTMLInputElement;
    box.click();
    expect(box.hasAttribute('checked')).toBe(false);
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(readTable(table).selected).toEqual([1]);

    box.click();
    await settled();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('does not report a checkbox elsewhere on the page', async () => {
    const outside = root.insertBefore(document.createElement('input'), root.firstChild);
    outside.type = 'checkbox';
    const onChange = vi.fn();
    watch(onChange);
    outside.click();
    await settled();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('watchTable: stop', () => {
  it('disconnects its observer and removes its listeners', async () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const onTable = vi.spyOn(table, 'addEventListener');

    const onChange = vi.fn();
    const stop = watchTable(table, onChange);
    expect(observe).toHaveBeenCalledTimes(1);
    expect(observe.mock.calls[0][0]).toBe(table);
    expect(observe.mock.calls[0][1]).toMatchObject({ childList: true, subtree: true, characterData: true, attributes: true });
    expect(add.mock.calls.map((call) => call[0]).sort()).toEqual(['change', 'selectionchange']);
    expect(onTable).not.toHaveBeenCalled(); // nothing is attached to the host table

    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
    // Every listener that was added is removed with the same arguments.
    expect(remove.mock.calls).toHaveLength(add.mock.calls.length);
    for (const added of add.mock.calls) {
      expect(remove.mock.calls).toContainEqual(added);
    }

    cellText(0, 1).data = 'changed after stop';
    bodyRows()[1].setAttribute('aria-selected', 'true');
    (bodyRows()[0].querySelector('input') as HTMLInputElement).click();
    selectInside(bodyRows()[0].cells[1]);
    await settled();
    vi.advanceTimersByTime(WATCH_MAX_WAIT_MS);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels a callback that was pending', async () => {
    const onChange = vi.fn();
    const stop = watch(onChange);
    cellText(0, 1).data = 'changed';
    await delivered();
    expect(vi.getTimerCount()).toBe(1);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(WATCH_MAX_WAIT_MS);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('can be called more than once, and leaves other watchers alone', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = watch(first);
    watch(second);
    stopFirst();
    stopFirst();
    cellText(0, 1).data = 'changed';
    await settled();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('leaves nothing behind after 50 watch and stop cycles', async () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const onChange = vi.fn();
    for (let cycle = 0; cycle < 50; cycle += 1) {
      const stop = watchTable(table, onChange);
      cellText(0, 1).data = `cycle ${cycle}`;
      if (cycle % 2 === 0) await settled();
      stop();
    }
    expect(disconnect).toHaveBeenCalledTimes(observe.mock.calls.length);
    expect(observe).toHaveBeenCalledTimes(50);
    expect(remove.mock.calls).toHaveLength(add.mock.calls.length);
    expect(add).toHaveBeenCalledTimes(100);
    expect(vi.getTimerCount()).toBe(0);
    const before = onChange.mock.calls.length;
    cellText(0, 1).data = 'after everything';
    await settled();
    expect(onChange).toHaveBeenCalledTimes(before);
  });
});

describe('watchTable: robustness', () => {
  it('never modifies the table it watches', async () => {
    const before = table.outerHTML;
    const stop = watch(vi.fn());
    await settled();
    stop();
    expect(table.outerHTML).toBe(before);
  });

  it.each([
    ['null', null],
    ['a string', '#orders'],
    ['a plain object', {}],
  ])('returns a stop function and watches nothing for %s', (_name, value) => {
    const add = vi.spyOn(document, 'addEventListener');
    const stop = watchTable(value as unknown as HTMLElement, vi.fn());
    expect(typeof stop).toBe('function');
    expect(() => stop()).not.toThrow();
    expect(add).not.toHaveBeenCalled();
  });

  it('watches a table it cannot read, and reports when it becomes readable', async () => {
    const unreadable = mount('<table><tbody><tr><td>no header yet</td></tr></tbody></table>');
    const onChange = vi.fn();
    watch(onChange, unreadable);
    const header = unreadable.insertBefore(document.createElement('thead'), unreadable.firstChild).appendChild(document.createElement('tr'));
    header.appendChild(document.createElement('th')).textContent = 'Note';
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(readTable(unreadable).rows).toEqual([{ Note: 'no header yet' }]);
  });

  it('keeps watching when the callback throws', async () => {
    const onChange = vi.fn(() => {
      throw new Error('callback failed');
    });
    watch(onChange);
    cellText(0, 1).data = 'one';
    await settled();
    expect(onChange).toHaveBeenCalledTimes(1);
    // The error is the caller's to see: it surfaces on a timer instead of breaking the watcher.
    expect(() => vi.runOnlyPendingTimers()).toThrow('callback failed');
    cellText(0, 1).data = 'two';
    await settled();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(() => vi.runOnlyPendingTimers()).toThrow('callback failed');
  });

  it('leaves nothing behind when watching cannot start', () => {
    vi.spyOn(MutationObserver.prototype, 'observe').mockImplementation(() => {
      throw new Error('observe failed');
    });
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const stop = watchTable(table, vi.fn());
    expect(() => stop()).not.toThrow();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(remove.mock.calls).toHaveLength(add.mock.calls.length);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves nothing behind when a listener cannot be added', () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const remove = vi.spyOn(document, 'removeEventListener');
    const add = vi.spyOn(document, 'addEventListener').mockImplementation((type: string) => {
      if (type === 'change') throw new Error('listen failed');
    });
    const onChange = vi.fn();
    const stop = watchTable(table, onChange);
    expect(add).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(remove.mock.calls.map((call) => call[0]).sort()).toEqual(['change', 'selectionchange']);
    expect(() => stop()).not.toThrow();
  });
});
