// @vitest-environment jsdom
/**
 * XLSX workbooks read with DecompressionStream and DOMParser. The workbooks are built in
 * the test by a minimal writer (test/fixtures/xlsx.ts) shaped like Excel's own files.
 */
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { buildXlsx } from '../../test/fixtures/xlsx';
import type { XlsxSpec } from '../../test/fixtures/xlsx';
import type { DataTable, Outcome } from './outcome';
import { parseBytes } from './parse';
import { classifyFormat, readXlsx } from './xlsx';

const deflate = (bytes: Uint8Array): Uint8Array => new Uint8Array(deflateRawSync(bytes));

function tableOf(outcome: Outcome): DataTable {
  if (outcome.kind !== 'table') throw new Error(`expected a table, got ${JSON.stringify(outcome)}`);
  return outcome.table;
}

/** Styles: 0 general, 1 m/d/yyyy (14), 2 yyyy-mm-dd hh:mm (custom), 3 0.0% (custom), 4 "$"#,##0.00 (custom), 5 h:mm (20), 6 [h]:mm (custom). */
const STYLES: Pick<XlsxSpec, 'numFmts' | 'cellXfs'> = {
  numFmts: [
    { id: 164, code: 'yyyy\\-mm\\-dd\\ hh:mm' },
    { id: 165, code: '0.0%' },
    { id: 166, code: '"$"#,##0.00;[Red]\\-"$"#,##0.00' },
    { id: 167, code: '[h]:mm' },
  ],
  cellXfs: [0, 14, 164, 165, 166, 20, 167],
};

const SALES: XlsxSpec = {
  ...STYLES,
  sheets: [
    {
      name: 'Sales',
      rows: [
        ['month', 'region', 'revenue', 'margin', 'closed', 'note'],
        [{ v: 46054, s: 1 }, 'West', { v: 70000.5, s: 4 }, { v: 0.125, s: 3 }, true, { t: 'inlineStr', v: 'inline text' }],
        [{ v: 46082, s: 1 }, { runs: ['We', 'st'] }, { v: 50000, s: 4 }, { v: 0.1, s: 3 }, false, null],
      ],
    },
  ],
};

describe('reading a workbook', () => {
  it('reads the first sheet: shared and inline strings, rich runs, numbers, booleans and dates', async () => {
    const table = tableOf(await readXlsx(await buildXlsx(SALES, deflate)));
    expect(table.fields).toEqual(['month', 'region', 'revenue', 'margin', 'closed', 'note']);
    expect(table.rows).toEqual([
      { month: '2026-02-01', region: 'West', revenue: '70000.5', margin: '0.125', closed: true, note: 'inline text' },
      { month: '2026-03-01', region: 'West', revenue: '50000', margin: '0.1', closed: false, note: null },
    ]);
  });

  it('carries a column\'s percent or currency format as a hint, never rescaling the values', async () => {
    const table = tableOf(await readXlsx(await buildXlsx(SALES, deflate)));
    expect(table.hints).toEqual({
      revenue: { type: 'number', unit: '$' },
      margin: { type: 'number', unit: '%', percentScale: 'fraction' },
    });
  });

  it('reads stored entries, data descriptors, prefixed namespaces and a missing relationships part', async () => {
    for (const variant of [{}, { dataDescriptor: true }, { prefixed: true }, { noRels: true }] as Partial<XlsxSpec>[]) {
      const stored = tableOf(await readXlsx(await buildXlsx({ ...SALES, ...variant })));
      expect(stored.rows[1]?.region, JSON.stringify(variant)).toBe('West');
      const deflated = tableOf(await readXlsx(await buildXlsx({ ...SALES, ...variant }, deflate)));
      expect(deflated.rows[0]?.month, JSON.stringify(variant)).toBe('2026-02-01');
    }
  });

  it('chooses a sheet by name or position, skips hidden sheets by default, and names the sheets when one is missing', async () => {
    const book = await buildXlsx({
      sheets: [
        { name: 'Notes', state: 'hidden', rows: [['hidden'], ['x']] },
        { name: 'Q1', rows: [['quarter'], ['Q1']] },
        { name: 'Q2', rows: [['quarter'], ['Q2']] },
      ],
    }, deflate);
    const first = tableOf(await readXlsx(book));
    expect(first.rows).toEqual([{ quarter: 'Q1' }]);
    expect(first.diagnostics.find((item) => item.code === 'data-sheet')?.message).toBe('The workbook has 3 sheets; Lens read "Q1". Pass the sheet option to read another.');
    expect(tableOf(await readXlsx(book, { sheet: 'q2' })).rows).toEqual([{ quarter: 'Q2' }]);
    expect(tableOf(await readXlsx(book, { sheet: 0 })).rows).toEqual([{ hidden: 'x' }]);
    await expect(readXlsx(book, { sheet: 'Q9' })).rejects.toMatchObject({
      detail: { reason: 'unsupported', message: 'The workbook has no sheet named "Q9". Its sheets are "Notes", "Q1", "Q2".' },
    });
  });

  it('starts at the first row with a value, and leaves out formatted empty rows', async () => {
    const table = tableOf(await readXlsx(await buildXlsx({
      sheets: [{ name: 'S', startRow: 3, startColumn: 1, emptyRows: 4, rows: [['region', 'units'], ['West', 4], ['East', 7]] }],
    }, deflate)));
    expect(table.rows).toEqual([{ region: 'West', units: '4' }, { region: 'East', units: '7' }]);
  });

  it('reports cells outside the header and formulas with no saved result', async () => {
    const table = tableOf(await readXlsx(await buildXlsx({
      sheets: [{ name: 'S', rows: [['a', 'b'], [1, 2, { v: 3, r: 'D2' }], [{ f: 'SUM(A1:A2)' }, 4]] }],
    }, deflate)));
    expect(table.rows).toEqual([{ a: '1', b: '2' }, { a: null, b: '4' }]);
    expect(table.diagnostics.map((item) => item.code).sort()).toEqual(['data-cells-outside-header', 'data-formula-not-calculated']);
  });

  it('keeps formula results, errors and Excel\'s escaped characters', async () => {
    const table = tableOf(await readXlsx(await buildXlsx({
      sheets: [{ name: 'S', rows: [['label', 'value'], [{ t: 'str', v: 'line_x000D_break', f: 'A1' }, { t: 'e', v: '#N/A', f: 'NA()' }]] }],
    }, deflate)));
    expect(table.rows).toEqual([{ label: 'line\rbreak', value: '#N/A' }]);
  });
});

describe('dates', () => {
  async function serials(values: (number | string)[], style: number, extra: Partial<XlsxSpec> = {}): Promise<unknown[]> {
    const table = tableOf(await readXlsx(await buildXlsx({
      ...STYLES,
      ...extra,
      sheets: [{ name: 'S', rows: [['when'], ...values.map((v) => [{ v, s: style }])] }],
    }, deflate)));
    return table.rows.map((row) => row.when);
  }

  it('reads the 1900 date system, including the days around its fictitious 29 February 1900', async () => {
    expect(await serials([1, 59, 61, 25569, 46082], 1)).toEqual(['1900-01-01', '1900-02-28', '1900-03-01', '1970-01-01', '2026-03-01']);
  });

  it('keeps serial 60 (29 February 1900, which never existed) as a number and says so', async () => {
    const table = tableOf(await readXlsx(await buildXlsx({ ...STYLES, sheets: [{ name: 'S', rows: [['when'], [{ v: 60, s: 1 }]] }] }, deflate)));
    expect(table.rows).toEqual([{ when: '60' }]);
    expect(table.diagnostics.map((item) => item.code)).toContain('data-date-out-of-range');
  });

  it('reads the 1904 date system', async () => {
    expect(await serials([0, 44620], 1, { date1904: true })).toEqual(['1904-01-01', '2026-03-01']);
  });

  it('shows a date and time when the format does, and a time of day for a time format', async () => {
    expect(await serials([46082.75, 46082.999999999], 2)).toEqual(['2026-03-01T18:00:00', '2026-03-02T00:00:00']);
    expect(await serials([0.5, 46082.25], 5)).toEqual(['12:00:00', '06:00:00']);
  });

  it('reads an elapsed-time format as a number, not a date', async () => {
    expect(await serials([1.5], 6)).toEqual(['1.5']);
  });

  it('classifies number formats by what they show', () => {
    expect(classifyFormat('mmm yyyy')).toEqual({ kind: 'date' });
    expect(classifyFormat('mmmm')).toEqual({ kind: 'date' });
    expect(classifyFormat('[$-409]mmmm d, yyyy;@')).toEqual({ kind: 'date' });
    expect(classifyFormat('d/m/yyyy h:mm AM/PM')).toEqual({ kind: 'datetime' });
    expect(classifyFormat('mm:ss')).toEqual({ kind: 'time' });
    expect(classifyFormat('"days: "0')).toEqual({ kind: 'number' });
    expect(classifyFormat('#,##0.00 "dy"')).toEqual({ kind: 'number' });
    expect(classifyFormat('[$€-407]#,##0.00')).toEqual({ kind: 'currency', symbol: '€' });
    expect(classifyFormat('0.00%')).toEqual({ kind: 'percent' });
    expect(classifyFormat('General')).toEqual({ kind: 'number' });
  });
});

describe('files that are not workbooks', () => {
  it('is recognized as XLSX by its bytes whatever it is called', async () => {
    const table = tableOf(await parseBytes(await buildXlsx(SALES, deflate), { name: 'export.csv', type: 'text/csv' }));
    expect(table.rows).toHaveLength(2);
  });

  it('refuses a ZIP that is not a workbook, and a damaged one', async () => {
    const book = await buildXlsx(SALES, deflate);
    await expect(readXlsx(book.slice(0, book.length - 30))).rejects.toMatchObject({ detail: { reason: 'parse' } });
    const renamed = await buildXlsx({ sheets: [] });
    // Rename every "xl/workbook.xml" (local header and directory) to "xl/workbook.xmz".
    const name = new TextEncoder().encode('xl/workbook.xml');
    for (let at = 0; at + name.length <= renamed.length; at += 1) {
      if (name.every((byte, index) => renamed[at + index] === byte)) renamed[at + name.length - 1] = 0x7a;
    }
    await expect(readXlsx(renamed)).rejects.toMatchObject({
      detail: { message: 'This file is a ZIP archive but not an XLSX workbook.' },
    });
  });

  it('refuses an encrypted entry', async () => {
    const book = await buildXlsx(SALES);
    // Set the "encrypted" flag on every central directory record.
    for (let at = 0; at < book.length - 4; at += 1) {
      if (book[at] === 0x50 && book[at + 1] === 0x4b && book[at + 2] === 0x01 && book[at + 3] === 0x02) book[at + 8] = (book[at + 8] as number) | 1;
    }
    await expect(readXlsx(book)).rejects.toMatchObject({ detail: { reason: 'unsupported', message: expect.stringMatching(/encrypted/) } });
  });
});
