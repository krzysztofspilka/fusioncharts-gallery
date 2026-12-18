// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { mount, mountTable, unmountAll } from './__fixtures__/dom';
import { readTable } from './index';

afterEach(unmountAll);

const row = (name: string, attributes = '', firstCell = '<td><input type="checkbox"></td>'): string =>
  `<tr ${attributes}>${firstCell}<td>${name}</td><td>1</td></tr>`;

function tableOf(...rows: string[]): HTMLElement {
  return mountTable(`<table><thead><tr><th><input type="checkbox"></th><th>Name</th><th>Qty</th></tr></thead><tbody>${rows.join('')}</tbody></table>`);
}

/** Selects text from the start of one node to the end of another, as a drag would. */
function selectText(from: Node, to: Node): void {
  const range = document.createRange();
  range.setStart(from, 0);
  range.setEnd(to, to.nodeType === 3 ? (to as Text).data.length : to.childNodes.length);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

const nameCell = (table: HTMLElement, index: number): Text => table.querySelectorAll('tbody tr')[index].children[1].firstChild as Text;

describe('readTable: the viewer\'s selection', () => {
  it('is empty when nothing is selected', () => {
    expect(readTable(tableOf(row('a'), row('b'))).selected).toEqual([]);
  });

  it('includes rows marked aria-selected="true"', () => {
    const reading = readTable(tableOf(row('a'), row('b', 'aria-selected="true"'), row('c', 'aria-selected="false"'), row('d', 'aria-selected="TRUE"')));
    expect(reading.selected).toEqual([1, 3]);
    expect(reading.selected.map((index) => reading.rows[index].Name)).toEqual(['b', 'd']);
  });

  it('includes rows with a cell marked aria-selected="true"', () => {
    const table = mountTable(`<div role="grid">
      <div role="row"><span role="columnheader">A</span><span role="columnheader">B</span></div>
      <div role="row"><span role="gridcell">1</span><span role="gridcell">2</span></div>
      <div role="row"><span role="gridcell">3</span><span role="gridcell" aria-selected="true">4</span></div>
      <div role="row"><span role="gridcell" aria-selected="true">5</span><span role="gridcell" aria-selected="true">6</span></div>
    </div>`);
    expect(readTable(table).selected).toEqual([1, 2]);
  });

  it('includes rows whose first-column checkbox is checked, by its live state', () => {
    const table = tableOf(row('a'), row('b'), row('c', '', '<td><input type="checkbox" checked></td>'));
    expect(readTable(table).selected).toEqual([2]);

    const boxes = table.querySelectorAll<HTMLInputElement>('tbody input');
    boxes[0].click(); // changes the property, not the attribute
    boxes[2].checked = false;
    expect(boxes[0].hasAttribute('checked')).toBe(false);
    expect(readTable(table).selected).toEqual([0]);
  });

  it('reads an ARIA checkbox in the first column, and ignores checkboxes elsewhere in the row', () => {
    const table = mountTable(`<table><thead><tr><th></th><th>Name</th><th>Active</th></tr></thead><tbody>
      <tr><td><span role="checkbox" aria-checked="true"></span></td><td>a</td><td><input type="checkbox"></td></tr>
      <tr><td><span role="checkbox" aria-checked="false"></span></td><td>b</td><td><input type="checkbox" checked></td></tr>
      <tr><td><span role="checkbox" aria-checked="mixed"></span></td><td>c</td><td><input type="checkbox" checked></td></tr>
    </tbody></table>`);
    expect(readTable(table).selected).toEqual([0]);
  });

  it('does not take the header\'s select-all checkbox for a selection', () => {
    const table = tableOf(row('a'), row('b'));
    (table.querySelector('thead input') as HTMLInputElement).checked = true;
    expect(readTable(table).selected).toEqual([]);
  });

  it('includes rows the text selection touches', () => {
    const table = tableOf(row('alpha'), row('beta'), row('gamma'), row('delta'));
    selectText(nameCell(table, 1), nameCell(table, 2));
    expect(readTable(table).selected).toEqual([1, 2]);

    selectText(nameCell(table, 3), nameCell(table, 3));
    expect(readTable(table).selected).toEqual([3]);
  });

  it('includes every row when the selection covers the table', () => {
    const root = mount(`<div><p id="before">before</p><table><thead><tr><th>N</th></tr></thead><tbody><tr><td>a</td></tr><tr><td>b</td></tr></tbody></table><p id="after">after</p></div>`);
    selectText(root.querySelector('#before') as Node, root.querySelector('#after') as Node);
    expect(readTable(root.querySelector('table') as HTMLElement).selected).toEqual([0, 1]);
  });

  it('ignores a caret and a selection elsewhere on the page', () => {
    const root = mount(`<div><p id="elsewhere">some other text</p><table><thead><tr><th>N</th></tr></thead><tbody><tr><td>a</td></tr></tbody></table></div>`);
    const table = root.querySelector('table') as HTMLElement;
    const paragraph = root.querySelector('#elsewhere') as Node;
    selectText(paragraph, paragraph);
    expect(readTable(table).selected).toEqual([]);

    const caret = document.createRange();
    caret.setStart(table.querySelector('td')?.firstChild as Node, 1);
    caret.collapse(true);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(caret);
    expect(readTable(table).selected).toEqual([]);
  });

  it('combines every source, in row order, without repeats', () => {
    const table = tableOf(
      row('a'),
      row('b', 'aria-selected="true"'),
      row('c'),
      row('d', 'aria-selected="true"', '<td><input type="checkbox" checked></td>'),
      row('e', '', '<td><input type="checkbox" checked></td>'),
      row('f'),
    );
    selectText(nameCell(table, 0), nameCell(table, 1));
    const reading = readTable(table);
    expect(reading.selected).toEqual([0, 1, 3, 4]);
  });

  it('indexes the rows that were read: a hidden row is neither counted nor selected', () => {
    const table = tableOf(row('a'), row('hidden', 'hidden aria-selected="true"'), row('c', 'aria-selected="true"'));
    const reading = readTable(table);
    expect(reading.rows.map((entry) => entry.Name)).toEqual(['a', 'c']);
    expect(reading.selected).toEqual([1]);
    expect(reading.positions).toEqual([1, 3]);
  });
});
