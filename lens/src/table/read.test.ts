// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TableReading } from '../types';
import { buildTable, mount, mountTable, unmountAll } from './__fixtures__/dom';
import { readTable } from './index';

afterEach(() => {
  unmountAll();
  vi.restoreAllMocks();
});

const codes = (reading: TableReading): string[] => reading.diagnostics.map((diagnostic) => diagnostic.code);

const ORDERS = `
  <table>
    <caption>Open orders</caption>
    <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Amount</th></tr></thead>
    <tbody>
      <tr><td>A-100</td><td>Northwind</td><td>2026-03-02</td><td>120.50</td></tr>
      <tr><td>A-101</td><td>Contoso</td><td>2026-03-09</td><td>80</td></tr>
      <tr><td>A-102</td><td></td><td>2026-03-16</td><td>42.25</td></tr>
    </tbody>
  </table>`;

describe('readTable: a plain table', () => {
  it('reads header cells as fields and body rows as flat rows', () => {
    const reading = readTable(mountTable(ORDERS));
    expect(reading).toEqual({
      supported: true,
      title: 'Open orders',
      fields: ['Order', 'Customer', 'Placed', 'Amount'],
      rows: [
        { Order: 'A-100', Customer: 'Northwind', Placed: '2026-03-02', Amount: '120.50' },
        { Order: 'A-101', Customer: 'Contoso', Placed: '2026-03-09', Amount: '80' },
        { Order: 'A-102', Customer: null, Placed: '2026-03-16', Amount: '42.25' },
      ],
      positions: [1, 2, 3],
      hints: {
        Order: { label: 'Order' },
        Customer: { label: 'Customer' },
        Placed: { label: 'Placed' },
        Amount: { label: 'Amount' },
      },
      selected: [],
      total: null,
      diagnostics: [],
    });
  });

  it('takes a first row of <th> cells as the header when there is no <thead>', () => {
    const reading = readTable(
      mountTable('<table><tr><th>Region</th><th>Units</th></tr><tr><td>North</td><td>7</td></tr><tr><th scope="row">South</th><td>9</td></tr></table>'),
    );
    expect(reading.supported).toBe(true);
    expect(reading.fields).toEqual(['Region', 'Units']);
    expect(reading.rows).toEqual([{ Region: 'North', Units: '7' }, { Region: 'South', Units: '9' }]);
    expect(reading.positions).toEqual([1, 2]);
  });

  it('reads rows from every <tbody> and leaves <tfoot> out', () => {
    const reading = readTable(
      mountTable(`<table>
        <thead><tr><th>Region</th><th>Units</th></tr></thead>
        <tfoot><tr><td>Total</td><td>21</td></tr></tfoot>
        <tbody><tr><td>North</td><td>7</td></tr></tbody>
        <tbody><tr><td>South</td><td>14</td></tr></tbody>
      </table>`),
    );
    expect(reading.rows).toEqual([{ Region: 'North', Units: '7' }, { Region: 'South', Units: '14' }]);
    expect(JSON.stringify(reading)).not.toContain('Total');
  });

  it('does not treat a footer that spans columns as a reason to refuse the table', () => {
    const reading = readTable(
      mountTable('<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody><tfoot><tr><td colspan="2">3 rows</td></tr></tfoot></table>'),
    );
    expect(reading.supported).toBe(true);
    expect(reading.rows).toEqual([{ A: '1', B: '2' }]);
  });

  it('reads an empty table as supported with no rows', () => {
    const reading = readTable(mountTable('<table><thead><tr><th>A</th></tr></thead><tbody></tbody></table>'));
    expect(reading).toMatchObject({ supported: true, fields: ['A'], rows: [], positions: [], selected: [] });
  });

  it('trims cell text and collapses the whitespace inside it', () => {
    const reading = readTable(
      mountTable('<table><thead><tr><th>  Customer\n   name </th></tr></thead><tbody><tr><td>\n   Acme\t  Corp \n</td></tr><tr><td>   </td></tr></tbody></table>'),
    );
    expect(reading.fields).toEqual(['Customer name']);
    expect(reading.hints['Customer name']).toEqual({ label: 'Customer name' });
    expect(reading.rows).toEqual([{ 'Customer name': 'Acme Corp' }, { 'Customer name': null }]);
  });

  it('reads the text a cell shows, across inline markup and line breaks', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>Note</th></tr></thead><tbody>
        <tr><td><a href="/o/1">Order <b>A-100</b></a></td></tr>
        <tr><td>first line<br>second line</td></tr>
        <tr><td><div>one</div><div>two</div></td></tr>
        <tr><td>shown<span hidden> not shown</span><span style="display:none"> nor this</span><script>var x = 1;</script><style>td{}</style></td></tr>
      </tbody></table>`),
    );
    expect(reading.rows.map((row) => row.Note)).toEqual(['Order A-100', 'first line second line', 'one two', 'shown']);
  });
});

describe('readTable: the title', () => {
  const body = '<thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody>';

  it('prefers the caption, then the labelling element, then aria-label', () => {
    expect(readTable(mountTable(`<table aria-label="Label"><caption> Quarterly\n revenue </caption>${body}</table>`)).title).toBe('Quarterly revenue');
    const labelled = mount(`<section><h2 id="t-heading">Open <em>orders</em></h2><table aria-labelledby="t-heading missing-id" aria-label="Label">${body}</table></section>`);
    expect(readTable(labelled.querySelector('table') as HTMLElement).title).toBe('Open orders');
    expect(readTable(mountTable(`<table aria-label="  Invoices  ">${body}</table>`)).title).toBe('Invoices');
  });

  it('falls back to "Table"', () => {
    expect(readTable(mountTable(`<table>${body}</table>`)).title).toBe('Table');
    expect(readTable(mountTable(`<table><caption>  </caption>${body}</table>`)).title).toBe('Table');
  });

  it('keeps the title when the table cannot be read', () => {
    const reading = readTable(mountTable('<table><caption>Layout</caption><tr><td>no header</td></tr></table>'));
    expect(reading).toMatchObject({ supported: false, title: 'Layout' });
  });
});

describe('readTable: an ARIA table or grid', () => {
  const GRID = `
    <div role="grid" aria-label="Accounts">
      <div role="rowgroup">
        <div role="row"><span role="columnheader">Account</span><span role="columnheader">Owner</span><span role="columnheader">Balance</span></div>
      </div>
      <div role="rowgroup">
        <div role="row"><span role="gridcell">1001</span><span role="gridcell">Ada</span><span role="gridcell">250.00</span></div>
        <div role="row"><div class="wrapper"><span role="rowheader">1002</span><span role="gridcell">Grace</span><span role="gridcell">75.10</span></div></div>
      </div>
    </div>`;

  it('reads rows and cells by their roles', () => {
    const reading = readTable(mountTable(GRID));
    expect(reading).toMatchObject({
      supported: true,
      title: 'Accounts',
      fields: ['Account', 'Owner', 'Balance'],
      rows: [
        { Account: '1001', Owner: 'Ada', Balance: '250.00' },
        { Account: '1002', Owner: 'Grace', Balance: '75.10' },
      ],
      positions: [1, 2],
      diagnostics: [],
    });
  });

  it('reads role="table" with role="cell"', () => {
    const reading = readTable(
      mountTable('<div role="table"><div role="row"><div role="columnheader">City</div></div><div role="row"><div role="cell">Lyon</div></div></div>'),
    );
    expect(reading.rows).toEqual([{ City: 'Lyon' }]);
  });

  it('reads a native table that carries role="grid" through its native rows', () => {
    const reading = readTable(mountTable('<table role="grid"><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>'));
    expect(reading.rows).toEqual([{ A: '1' }]);
  });

  it('skips hidden ARIA rows and columns', () => {
    const reading = readTable(
      mountTable(`<div role="grid">
        <div role="row"><span role="columnheader">A</span><span role="columnheader" hidden>B</span><span role="columnheader">C</span></div>
        <div role="row"><span role="gridcell">1</span><span role="gridcell">2</span><span role="gridcell">3</span></div>
        <div role="row" aria-hidden="true"><span role="gridcell">4</span><span role="gridcell">5</span><span role="gridcell">6</span></div>
        <div role="row"><span role="gridcell">7</span><span role="gridcell">8</span><span role="gridcell">9</span></div>
      </div>`),
    );
    expect(reading.fields).toEqual(['A', 'C']);
    expect(reading.rows).toEqual([{ A: '1', C: '3' }, { A: '7', C: '9' }]);
    expect(reading.positions).toEqual([1, 3]);
  });
});

describe('readTable: machine-readable values', () => {
  it('prefers a value the page states over the text it shows', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>Placed</th><th>Amount</th><th>Weight</th><th>Rank</th></tr></thead><tbody>
        <tr>
          <td><time datetime="2026-03-02">2 March</time></td>
          <td data-value="1234.5">about 1.2k</td>
          <td><data value="12.75">12 3/4 kg</data></td>
          <td data-sort-value="3" data-value="  7 ">third</td>
        </tr>
        <tr>
          <td><time datetime="2026-03-09T10:00:00Z">9 March, 10:00</time></td>
          <td data-sort-value="80">80-ish</td>
          <td><data value="3">3 kg</data></td>
          <td data-value="">none</td>
        </tr>
      </tbody></table>`),
    );
    expect(reading.rows).toEqual([
      { Placed: '2026-03-02', Amount: '1234.5', Weight: '12.75', Rank: '7' },
      { Placed: '2026-03-09T10:00:00Z', Amount: '80', Weight: '3', Rank: null },
    ]);
    expect(reading.diagnostics).toEqual([]);
  });

  it('uses the visible text when a <time> or <data> is only part of the cell', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>When</th></tr></thead><tbody>
        <tr><td><time datetime="2026-03-02">2 March</time> (late)</td></tr>
        <tr><td><time datetime="2026-03-02">2 March</time> to <time datetime="2026-03-05">5 March</time></td></tr>
      </tbody></table>`),
    );
    expect(reading.rows).toEqual([{ When: '2 March (late)' }, { When: '2 March to 5 March' }]);
  });
});

describe('readTable: hidden rows and columns', () => {
  it('reads only rendered rows and keeps their position among all body rows', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>N</th></tr></thead>
        <tbody>
          <tr><td>one</td></tr>
          <tr hidden><td>two</td></tr>
          <tr style="display: none"><td>three</td></tr>
          <tr aria-hidden="true"><td>four</td></tr>
          <tr style="visibility: collapse"><td>five</td></tr>
          <tr><td>six</td></tr>
        </tbody>
        <tbody hidden><tr><td>seven</td></tr></tbody>
        <tbody><tr><td>eight</td></tr></tbody>
      </table>`),
    );
    expect(reading.rows.map((row) => row.N)).toEqual(['one', 'six', 'eight']);
    expect(reading.positions).toEqual([1, 6, 8]);
  });

  it('leaves out columns whose header cell is hidden', () => {
    const root = mount(`<div><style>.gone { display: none }</style><table>
      <thead><tr><th>A</th><th hidden>B</th><th class="gone">C</th><th aria-hidden="true">D</th><th style="display:none">E</th><th>F</th></tr></thead>
      <tbody><tr><td>1</td><td hidden>2</td><td class="gone">3</td><td>4</td><td style="display:none">5</td><td>6</td></tr></tbody>
    </table></div>`);
    const reading = readTable(root.querySelector('table') as HTMLElement);
    expect(reading.fields).toEqual(['A', 'F']);
    expect(reading.rows).toEqual([{ A: '1', F: '6' }]);
    expect(Object.keys(reading.hints)).toEqual(['A', 'F']);
  });

  it('refuses a table that is not displayed at all', () => {
    const root = mount(`<div hidden>${ORDERS}</div>`);
    const reading = readTable(root.querySelector('table') as HTMLElement);
    expect(reading).toMatchObject({ supported: false, rows: [] });
    expect(codes(reading)).toEqual(['table-not-displayed']);
    expect(readTable(mountTable('<table style="display:none"><thead><tr><th>A</th></tr></thead></table>')).supported).toBe(false);
  });

  it('still reads a table whose surroundings are aria-hidden, as behind an open dialog', () => {
    const root = mount(`<main aria-hidden="true">${ORDERS}</main>`);
    expect(readTable(root.querySelector('table') as HTMLElement).rows).toHaveLength(3);
  });
});

describe('readTable: control columns', () => {
  it('leaves out a column whose header holds only a checkbox', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th><input type="checkbox" aria-label="Select all"></th><th>Name</th></tr></thead>
        <tbody><tr><td><input type="checkbox"></td><td>Ada</td></tr><tr><td><input type="checkbox"></td><td>Grace</td></tr></tbody></table>`),
    );
    expect(reading.fields).toEqual(['Name']);
    expect(reading.rows).toEqual([{ Name: 'Ada' }, { Name: 'Grace' }]);
  });

  it('leaves out a column of buttons, labelled or not', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>Name</th><th>Actions</th><th></th></tr></thead><tbody>
        <tr><td>Ada</td><td><button>Edit</button> <button>Delete</button></td><td><a role="button" href="#">More</a></td></tr>
        <tr><td>Grace</td><td><input type="button" value="Edit"></td><td></td></tr>
      </tbody></table>`),
    );
    expect(reading.fields).toEqual(['Name']);
    expect(JSON.stringify(reading.rows)).not.toMatch(/Edit|Delete|More/);
  });

  it('leaves out an unlabelled column of checkboxes, and keeps a labelled one', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th></th><th>Name</th><th>Active</th></tr></thead><tbody>
        <tr><td><input type="checkbox"></td><td>Ada</td><td><input type="checkbox" checked disabled></td></tr>
      </tbody></table>`),
    );
    expect(reading.fields).toEqual(['Name', 'Active']);
    expect(reading.rows).toEqual([{ Name: 'Ada', Active: null }]);
  });

  it('keeps a column that has a button next to real text', () => {
    const reading = readTable(
      mountTable('<table><thead><tr><th>File</th></tr></thead><tbody><tr><td>report.pdf <button>Download</button></td></tr></tbody></table>'),
    );
    expect(reading.rows).toEqual([{ File: 'report.pdf' }]);
  });
});

describe('readTable: field names', () => {
  it('makes duplicate headers unique and names empty ones by position', () => {
    const reading = readTable(
      buildTable(['Amount', '', 'Amount', 'Amount 2', 'Amount', ''], [['1', 'x', '2', '3', '4', 'y']]),
    );
    expect(reading.fields).toEqual(['Amount', 'Column 2', 'Amount 2', 'Amount 2 2', 'Amount 3', 'Column 6']);
    expect(reading.rows).toEqual([{ Amount: '1', 'Column 2': 'x', 'Amount 2': '2', 'Amount 2 2': '3', 'Amount 3': '4', 'Column 6': 'y' }]);
    expect(reading.hints).toEqual({
      Amount: { label: 'Amount' },
      'Column 2': {},
      'Amount 2': { label: 'Amount' },
      'Amount 2 2': { label: 'Amount 2' },
      'Amount 3': { label: 'Amount' },
      'Column 6': {},
    });
  });

  it('counts positions as the viewer does, across hidden and control columns', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th><input type="checkbox"></th><th hidden>Secret</th><th></th><th>Name</th></tr></thead>
        <tbody><tr><td><input type="checkbox"></td><td>s</td><td>x</td><td>Ada</td></tr></tbody></table>`),
    );
    expect(reading.fields).toEqual(['Column 2', 'Name']);
  });

  it('leaves aria-hidden decoration out of the header text and falls back to aria-label', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr>
        <th>Amount <span aria-hidden="true">▲</span></th>
        <th aria-label="Status"><svg aria-hidden="true"></svg></th>
        <th abbr="Qty"></th>
      </tr></thead><tbody><tr><td>1</td><td>ok</td><td>2</td></tr></tbody></table>`),
    );
    expect(reading.fields).toEqual(['Amount', 'Status', 'Qty']);
  });

  it('never lets a header become a prototype key', () => {
    const reading = readTable(buildTable(['__proto__', 'constructor', 'toString'], [['a', 'b', 'c']]));
    expect(reading.fields).toEqual(['Column 1', 'constructor', 'toString']);
    expect(reading.rows[0]).toEqual({ 'Column 1': 'a', constructor: 'b', toString: 'c' });
    expect(Object.getPrototypeOf(reading.rows[0])).toBe(Object.prototype);
    expect(Object.getPrototypeOf(reading.hints)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('readTable: positions and the stated total', () => {
  const row = (index: number | null, text: string): string =>
    `<tr${index === null ? '' : ` aria-rowindex="${index}"`}><td>${text}</td></tr>`;

  it('uses the grid\'s own row numbers when every rendered row states one', () => {
    const reading = readTable(
      mountTable(`<table aria-rowcount="1848"><thead><tr aria-rowindex="1"><th>N</th></tr></thead><tbody>${row(101, 'a')}${row(102, 'b')}${row(140, 'c')}</tbody></table>`),
    );
    expect(reading.positions).toEqual([100, 101, 139]);
    expect(reading.total).toBe(1847);
  });

  it('falls back to the order on the page when the row numbers are missing or out of order', () => {
    expect(readTable(mountTable(`<table><thead><tr><th>N</th></tr></thead><tbody>${row(5, 'a')}${row(null, 'b')}</tbody></table>`)).positions).toEqual([1, 2]);
    expect(readTable(mountTable(`<table><thead><tr><th>N</th></tr></thead><tbody>${row(9, 'a')}${row(4, 'b')}</tbody></table>`)).positions).toEqual([1, 2]);
    expect(readTable(mountTable(`<table><thead><tr><th>N</th></tr></thead><tbody>${row(1, 'a')}${row(2, 'b')}</tbody></table>`)).positions).toEqual([1, 2]);
  });

  it('reads the total from aria-rowcount minus the header row', () => {
    const table = (attributes: string): HTMLElement =>
      mountTable(`<table ${attributes}><thead><tr><th>N</th></tr></thead><tbody><tr><td>a</td></tr><tr><td>b</td></tr></tbody></table>`);
    expect(readTable(table('aria-rowcount="41"')).total).toBe(40);
    expect(readTable(table('aria-rowcount="3"')).total).toBe(2);
    expect(readTable(table('')).total).toBeNull();
    expect(readTable(table('aria-rowcount="-1"')).total).toBeNull(); // ARIA's "size unknown"
    expect(readTable(table('aria-rowcount="many"')).total).toBeNull();
    expect(readTable(table('aria-rowcount="0"')).total).toBeNull();
  });

  it('does not use a stated total that is smaller than what is rendered', () => {
    const reading = readTable(
      mountTable('<table aria-rowcount="2"><thead><tr><th>N</th></tr></thead><tbody><tr><td>a</td></tr><tr><td>b</td></tr></tbody></table>'),
    );
    expect(reading.total).toBeNull();
    expect(codes(reading)).toEqual(['table-rowcount-inconsistent']);
  });

  it('does not infer a total from pagination text', () => {
    const root = mount(`<div><p>Showing 1-3 of 1,847 orders</p>${ORDERS}<nav>Page 1 of 616</nav></div>`);
    expect(readTable(root.querySelector('table') as HTMLElement).total).toBeNull();
  });
});

describe('readTable: hostile and broken content', () => {
  it('reads markup-looking text as text', () => {
    const table = buildTable(['Name', 'Note'], [['<img src=x onerror="window.hacked = true">', '<script>window.hacked = true</script>']]);
    const reading = readTable(table);
    expect(reading.rows).toEqual([{ Name: '<img src=x onerror="window.hacked = true">', Note: '<script>window.hacked = true</script>' }]);
    expect((window as unknown as { hacked?: boolean }).hacked).toBeUndefined();
    expect(table.querySelector('img, script')).toBeNull();
  });

  it('reads the text of real markup and runs none of it', () => {
    const reading = readTable(
      mountTable(`<table><thead><tr><th>Name</th></tr></thead><tbody>
        <tr><td><img src="x" alt="logo" onerror="window.hacked = true"><b onclick="window.hacked = true">Ada</b><iframe srcdoc="<p>x</p>"></iframe></td></tr>
      </tbody></table>`),
    );
    expect(reading.rows).toEqual([{ Name: 'Ada' }]);
    expect((window as unknown as { hacked?: boolean }).hacked).toBeUndefined();
  });

  it('treats a cell that throws when read as empty, and says so', () => {
    const table = mountTable('<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr><tr><td>3</td><td>4</td></tr></tbody></table>');
    const broken = table.querySelectorAll('td')[1];
    Object.defineProperty(broken, 'firstElementChild', {
      get() {
        throw new Error('cell unavailable');
      },
    });
    const reading = readTable(table);
    expect(reading.supported).toBe(true);
    expect(reading.rows).toEqual([{ A: '1', B: null }, { A: '3', B: '4' }]);
    expect(codes(reading)).toEqual(['table-cells-unreadable']);
  });

  it('reports a table that throws when read as unsupported', () => {
    const table = mountTable(ORDERS);
    Object.defineProperty(table, 'firstElementChild', {
      get() {
        throw new Error('table unavailable');
      },
    });
    const reading = readTable(table);
    expect(reading).toMatchObject({ supported: false, title: 'Table', rows: [], fields: [] });
    expect(codes(reading)).toEqual(['table-unreadable']);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'table'],
    ['a plain object', {}],
    ['a text node', typeof document === 'undefined' ? null : document.createTextNode('x')],
    ['a proxy whose every access throws', new Proxy({}, { get() { throw new Error('no'); }, has() { throw new Error('no'); } })],
  ])('reports %s as unsupported without throwing', (_name, value) => {
    const reading = readTable(value as unknown as HTMLElement);
    expect(reading.supported).toBe(false);
    expect(typeof reading.reason).toBe('string');
    expect(reading).toMatchObject({ title: 'Table', fields: [], rows: [], positions: [], hints: {}, selected: [], total: null });
  });
});

describe('readTable: the host table is never modified', () => {
  it('leaves the markup byte-identical and makes no mutation', async () => {
    const root = mount(`<div lang="de-DE"><style>.gone { display: none }</style>
      <table aria-rowcount="41" class="orders" data-state="idle">
        <caption>Bestellungen</caption>
        <thead><tr><th><input type="checkbox"></th><th>Kunde</th><th class="gone">Intern</th><th>Betrag</th><th>Anteil</th><th>Aktionen</th></tr></thead>
        <tbody>
          <tr aria-selected="true"><td><input type="checkbox" checked></td><td>Müller <b>GmbH</b></td><td class="gone">x</td><td>1.234,50 €</td><td>12,5 %</td><td><button>Öffnen</button></td></tr>
          <tr hidden><td><input type="checkbox"></td><td>Versteckt</td><td class="gone">y</td><td>1,00 €</td><td>1 %</td><td><button>Öffnen</button></td></tr>
          <tr><td><input type="checkbox"></td><td>Schmidt</td><td class="gone">z</td><td data-value="80">80,00 €</td><td>7,25 %</td><td><button>Öffnen</button></td></tr>
        </tbody>
        <tfoot><tr><td colspan="6">Summe</td></tr></tfoot>
      </table></div>`);
    const table = root.querySelector('table') as HTMLElement;
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((batch) => records.push(...batch));
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    const before = root.outerHTML;
    const attributesBefore = table.getAttributeNames().join(',');

    const reading = readTable(table);
    readTable(table);
    expect(reading.supported).toBe(true);
    expect(reading.rows).toHaveLength(2);

    await Promise.resolve();
    records.push(...observer.takeRecords());
    observer.disconnect();
    expect(root.outerHTML).toBe(before);
    expect(table.getAttributeNames().join(',')).toBe(attributesBefore);
    expect(records).toEqual([]);
  });

  it('adds no listener to the table or its cells', () => {
    const table = mountTable(ORDERS);
    const added = vi.spyOn(EventTarget.prototype, 'addEventListener');
    readTable(table);
    expect(added).not.toHaveBeenCalled();
  });

  it('returns rows that are independent of the page and of each other', () => {
    const table = mountTable(ORDERS);
    const first = readTable(table);
    (first.rows as Record<string, unknown>[])[0].Order = 'changed';
    first.fields.push('extra');
    const second = readTable(table);
    expect(second.rows[0].Order).toBe('A-100');
    expect(second.fields).toHaveLength(4);
  });
});
