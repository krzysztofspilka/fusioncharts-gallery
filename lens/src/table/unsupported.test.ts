// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_FIELDS, MAX_ROWS } from '../core/limits';
import type { TableReading } from '../types';
import { mount, mountTable, unmountAll } from './__fixtures__/dom';
import { readTable } from './index';

afterEach(() => {
  unmountAll();
  vi.restoreAllMocks();
});

function expectRefused(reading: TableReading, code: string, mention: string | RegExp): void {
  expect(reading.supported).toBe(false);
  expect(reading.reason).toMatch(mention);
  expect(reading).toMatchObject({ fields: [], rows: [], positions: [], hints: {}, selected: [], total: null });
  expect(reading.diagnostics).toEqual([{ code, severity: expect.any(String), message: reading.reason }]);
}

const HEAD = '<thead><tr><th>A</th><th>B</th></tr></thead>';

describe('readTable: shapes that are refused', () => {
  it('refuses an element that is not a table', () => {
    expectRefused(readTable(mount('<div><p>Region: North</p></div>')), 'table-not-a-table', /not a <table>/);
    expectRefused(readTable(mount('<ul role="list"><li>one</li></ul>')), 'table-not-a-table', /role="table" or role="grid"/);
  });

  it('refuses a layout table', () => {
    expectRefused(readTable(mountTable(`<table role="presentation">${HEAD}<tbody><tr><td>1</td><td>2</td></tr></tbody></table>`)), 'table-layout-only', 'role="presentation"');
    const none = mount(`<table role="none">${HEAD}<tbody><tr><td>1</td><td>2</td></tr></tbody></table>`);
    expectRefused(readTable(none), 'table-layout-only', 'role="none"');
  });

  it('refuses a tree grid', () => {
    expectRefused(readTable(mount('<div role="treegrid"><div role="row"><span role="columnheader">A</span></div></div>')), 'table-not-a-table', 'treegrid');
    expectRefused(readTable(mount(`<table role="treegrid">${HEAD}</table>`)), 'table-treegrid', 'treegrid');
  });

  it('refuses a table with no header', () => {
    expectRefused(readTable(mountTable('<table><tbody><tr><td>North</td><td>7</td></tr></tbody></table>')), 'table-no-header', /no header row/);
    expectRefused(readTable(mountTable('<table><tr><th>Region</th><td>North</td></tr></table>')), 'table-no-header', /no header row/);
    expectRefused(readTable(mountTable('<table></table>')), 'table-no-header', /no header row/);
    expectRefused(readTable(mountTable('<table><thead><tr></tr></thead></table>')), 'table-no-header', /no cells/);
    expectRefused(
      readTable(mountTable('<div role="grid"><div role="row"><span role="gridcell">1</span></div></div>')),
      'table-no-header',
      'role="columnheader"',
    );
  });

  it('refuses more than one header row', () => {
    expectRefused(
      readTable(mountTable('<table><thead><tr><th>Group</th><th>Group</th></tr><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>')),
      'table-header-rows',
      '2 header rows',
    );
    expectRefused(
      readTable(mountTable(`<table>${HEAD}<tbody><tr><td>1</td><td>2</td></tr><tr><th>Section</th><th>two</th></tr><tr><td>3</td><td>4</td></tr></tbody></table>`)),
      'table-header-rows',
      'Row 2 is a second header row',
    );
    expectRefused(
      readTable(
        mountTable(`<div role="grid">
          <div role="row"><span role="columnheader">A</span></div>
          <div role="row"><span role="columnheader">B</span></div>
          <div role="row"><span role="gridcell">1</span></div>
        </div>`),
      ),
      'table-header-rows',
      '2 header rows',
    );
  });

  it('reads a table whose second header row is hidden, and refuses one whose only header is hidden', () => {
    const reading = readTable(
      mountTable('<table><thead><tr><th>A</th><th>B</th></tr><tr hidden><th><input></th><th><input></th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>'),
    );
    expect(reading.rows).toEqual([{ A: '1', B: '2' }]);
    expectRefused(
      readTable(mountTable('<table><thead hidden><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>')),
      'table-header-hidden',
      'header row of the table is hidden',
    );
  });

  it.each([
    ['colspan in the header', '<table><thead><tr><th colspan="2">Both</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>', 'A header cell uses colspan'],
    ['rowspan in the header', '<table><thead><tr><th rowspan="2">A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>', 'A header cell uses rowspan'],
    ['colspan in the body', `<table>${HEAD}<tbody><tr><td>1</td><td>2</td></tr><tr><td colspan="2">No more results</td><td></td></tr></tbody></table>`, 'A cell in row 2 uses colspan'],
    ['rowspan in the body', `<table>${HEAD}<tbody><tr><td rowspan="2">1</td><td>2</td></tr><tr><td>3</td><td>4</td></tr></tbody></table>`, 'A cell in row 1 uses rowspan'],
    [
      'aria-colspan in a grid',
      '<div role="grid"><div role="row"><span role="columnheader">A</span><span role="columnheader">B</span></div><div role="row"><span role="gridcell" aria-colspan="2">x</span><span role="gridcell">y</span></div></div>',
      'A cell in row 1 uses aria-colspan',
    ],
  ])('refuses %s and names it', (_name, html, mention) => {
    expectRefused(readTable(mountTable(html)), 'table-spanning-cells', mention);
  });

  it('accepts colspan="1" and a span in a hidden row', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th colspan="1" rowspan="1">A</th><th>B</th></tr></thead><tbody>
        <tr><td colspan="1">1</td><td>2</td></tr>
        <tr hidden><td colspan="2">details</td></tr>
      </tbody></table>`),
    );
    expect(reading.rows).toEqual([{ A: '1', B: '2' }]);
  });

  it('refuses rows that do not line up with the header', () => {
    expectRefused(
      readTable(mountTable(`<table>${HEAD}<tbody><tr><td>1</td><td>2</td></tr><tr><td>3</td></tr></tbody></table>`)),
      'table-ragged-row',
      'Row 2 has 1 cells but the header has 2',
    );
    expectRefused(
      readTable(mountTable(`<table>${HEAD}<tbody><tr><td>1</td><td>2</td><td>3</td></tr></tbody></table>`)),
      'table-ragged-row',
      'Row 1 has 3 cells but the header has 2',
    );
  });

  it('refuses nested tables', () => {
    expectRefused(
      readTable(mountTable(`<table id="outer">${HEAD}<tbody><tr><td>1</td><td><table><tr><th>x</th></tr><tr><td>y</td></tr></table></td></tr></tbody></table>`)),
      'table-nested',
      'contains another table',
    );
    expectRefused(
      readTable(mountTable(`<table>${HEAD}<tbody><tr><td>1</td><td><div role="grid"></div></td></tr></tbody></table>`)),
      'table-nested',
      'contains another table',
    );
  });

  it('reads the inner table of a nest when that is the one it is given', () => {
    const outer = mountTable(`<table id="outer">${HEAD}<tbody><tr><td>1</td><td><table id="inner"><tr><th>x</th></tr><tr><td>y</td></tr></table></td></tr></tbody></table>`);
    expect(readTable(outer.querySelector('#inner') as HTMLElement).rows).toEqual([{ x: 'y' }]);
  });
});

describe('readTable: limits', () => {
  /** Counts reads of body cells: any getter or method call made on a <td>. */
  function watchCellReads(): { count: () => number } {
    let reads = 0;
    const count = function count(this: unknown): void {
      if ((this as { tagName?: string } | null)?.tagName === 'TD') reads += 1;
    };
    const spyGetter = (prototype: object, name: string): void => {
      const original = Object.getOwnPropertyDescriptor(prototype, name)?.get;
      if (!original) throw new Error(`no getter ${name}`);
      vi.spyOn(prototype as Record<string, unknown>, name as never, 'get').mockImplementation(function (this: unknown) {
        count.call(this);
        return original.call(this);
      } as never);
    };
    spyGetter(Node.prototype, 'textContent');
    spyGetter(Node.prototype, 'firstChild');
    spyGetter(Element.prototype, 'firstElementChild');
    spyGetter(Element.prototype, 'children');
    const getAttribute = Element.prototype.getAttribute;
    vi.spyOn(Element.prototype, 'getAttribute').mockImplementation(function (this: Element, name: string) {
      count.call(this);
      return getAttribute.call(this, name);
    });
    const hasAttribute = Element.prototype.hasAttribute;
    vi.spyOn(Element.prototype, 'hasAttribute').mockImplementation(function (this: Element, name: string) {
      count.call(this);
      return hasAttribute.call(this, name);
    });
    return { count: () => reads };
  }

  function tableWith(rowCount: number, columnCount: number): HTMLTableElement {
    const table = document.createElement('table');
    const head = table.createTHead().insertRow();
    for (let column = 0; column < columnCount; column += 1) {
      const cell = document.createElement('th');
      cell.textContent = `C${column + 1}`;
      head.appendChild(cell);
    }
    const body = table.createTBody();
    const template = document.createElement('tr');
    for (let column = 0; column < columnCount; column += 1) template.appendChild(document.createElement('td')).textContent = '1';
    for (let row = 0; row < rowCount; row += 1) body.appendChild(template.cloneNode(true));
    document.body.appendChild(table);
    return table;
  }

  it(`refuses more than ${MAX_ROWS} body rows without reading a cell`, () => {
    const table = tableWith(MAX_ROWS + 1, 2);
    const reads = watchCellReads();
    const reading = readTable(table);
    expect(reads.count()).toBe(0);
    vi.restoreAllMocks();
    expectRefused(reading, 'table-too-many-rows', `${MAX_ROWS + 1} rows`);
    expect(reading.reason).toContain('10,000');
    table.remove();
  });

  it(`reads exactly ${MAX_ROWS} body rows`, () => {
    const table = tableWith(MAX_ROWS, 1);
    const reading = readTable(table);
    expect(reading.supported).toBe(true);
    expect(reading.rows).toHaveLength(MAX_ROWS);
    expect(reading.positions[MAX_ROWS - 1]).toBe(MAX_ROWS);
    table.remove();
  }, 30_000);

  it(`refuses more than ${MAX_FIELDS} columns without reading a body cell`, () => {
    const table = tableWith(3, MAX_FIELDS + 1);
    const reads = watchCellReads();
    const reading = readTable(table);
    expect(reads.count()).toBe(0);
    vi.restoreAllMocks();
    expectRefused(reading, 'table-too-many-columns', `${MAX_FIELDS + 1} columns`);
    table.remove();
  });

  it(`reads ${MAX_FIELDS} columns, and does not count hidden ones or a selection column`, () => {
    const table = tableWith(2, MAX_FIELDS + 3);
    const headers = table.querySelectorAll('th');
    headers[0].hidden = true;
    headers[5].setAttribute('aria-hidden', 'true');
    headers[1].textContent = '';
    headers[1].appendChild(document.createElement('input')).type = 'checkbox';
    const reading = readTable(table);
    expect(reading.supported).toBe(true);
    expect(reading.fields).toHaveLength(MAX_FIELDS);
    expect(reading.fields).not.toContain('C1');
    expect(reading.fields).not.toContain('C2');
    table.remove();
  });

  it('refuses a table with nothing but hidden and control columns', () => {
    expectRefused(
      readTable(mountTable('<table><thead><tr><th><input type="checkbox"></th><th hidden>Secret</th></tr></thead><tbody><tr><td><input type="checkbox"></td><td>x</td></tr></tbody></table>')),
      'table-no-columns',
      'no displayed data columns',
    );
    expectRefused(
      readTable(mountTable('<table><thead><tr><th>Actions</th></tr></thead><tbody><tr><td><button>Edit</button></td></tr></tbody></table>')),
      'table-no-columns',
      'no displayed data columns',
    );
  });

  it('applies the same limits to an ARIA grid', () => {
    const grid = document.createElement('div');
    grid.setAttribute('role', 'grid');
    const header = grid.appendChild(document.createElement('div'));
    header.setAttribute('role', 'row');
    header.appendChild(document.createElement('span')).setAttribute('role', 'columnheader');
    const template = document.createElement('div');
    template.setAttribute('role', 'row');
    template.appendChild(document.createElement('span')).setAttribute('role', 'gridcell');
    for (let row = 0; row < MAX_ROWS + 1; row += 1) grid.appendChild(template.cloneNode(true));
    document.body.appendChild(grid);
    expectRefused(readTable(grid), 'table-too-many-rows', `${MAX_ROWS + 1} rows`);
    grid.remove();
  });
});
