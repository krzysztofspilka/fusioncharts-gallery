import { describe, expect, it } from 'vitest';
import type { EvidenceTable } from '../types';
import { SOURCE_COLUMN, sortRows } from './sort';

function tableOf(values: string[], numeric: boolean): EvidenceTable {
  return {
    caption: 'Values',
    columns: [{ key: 'v', label: 'Value', numeric }],
    rows: values.map((value, index) => ({ id: `r${index}`, cells: { v: value }, source: `Row ${index + 1}`, ref: null })),
  };
}

function sorted(values: string[], numeric: boolean, direction: 'ascending' | 'descending' = 'ascending'): string[] {
  return sortRows(tableOf(values, numeric), 'v', direction).map((row) => row.cells.v as string);
}

describe('sortRows', () => {
  it('orders formatted numbers by value', () => {
    expect(sorted(['$15,000', '$9,500', '$120,000', '$950'], true)).toEqual(['$950', '$9,500', '$15,000', '$120,000']);
    expect(sorted(['12.5%', '2.5%', '100%', '0.5%'], true)).toEqual(['0.5%', '2.5%', '12.5%', '100%']);
    expect(sorted(['7 tickets', '42 tickets', '35 tickets'], true, 'descending')).toEqual([
      '42 tickets',
      '35 tickets',
      '7 tickets',
    ]);
  });

  it('reads negative numbers written with a minus sign, a hyphen or parentheses', () => {
    expect(sorted(['5', '−15,000', '-3', '(200)', '0'], true)).toEqual(['−15,000', '(200)', '-3', '0', '5']);
  });

  it('reads scaled numbers', () => {
    expect(sorted(['1.5M', '900K', '2B', '12'], true)).toEqual(['12', '900K', '1.5M', '2B']);
  });

  it('works out the decimal separator from the column', () => {
    // Comma decimals with dot or space grouping.
    expect(sorted(['1.234,50 €', '999,90 €', '12,00 €'], true)).toEqual([
      '12,00 €',
      '999,90 €',
      '1.234,50 €',
    ]);
    expect(sorted(['1 234,5', '99,25', '1 000 000,0'], true)).toEqual([
      '99,25',
      '1 234,5',
      '1 000 000,0',
    ]);
    // Dot decimals with comma grouping.
    expect(sorted(['1,234,567.5', '1,234.25', '99.9'], true)).toEqual(['99.9', '1,234.25', '1,234,567.5']);
  });

  it('puts missing values last in both directions', () => {
    expect(sorted(['3', '—', '1', '', '2'], true)).toEqual(['1', '2', '3', '—', '']);
    expect(sorted(['3', '—', '1', '', '2'], true, 'descending')).toEqual(['3', '2', '1', '—', '']);
    expect(sorted(['b', '—', 'a'], false, 'descending')).toEqual(['b', 'a', '—']);
  });

  it('orders dates chronologically, not alphabetically', () => {
    expect(sorted(['March 2026', 'January 2026', 'December 2025', 'February 2026'], false)).toEqual([
      'December 2025',
      'January 2026',
      'February 2026',
      'March 2026',
    ]);
    expect(sorted(['Mar 9, 2026', 'Mar 2, 2026', 'Feb 23, 2026'], false)).toEqual([
      'Feb 23, 2026',
      'Mar 2, 2026',
      'Mar 9, 2026',
    ]);
    expect(sorted(['9 March 2026', '23 February 2026', '2 March 2026'], false)).toEqual([
      '23 February 2026',
      '2 March 2026',
      '9 March 2026',
    ]);
    expect(sorted(['2026-03-09', '2025-12-01', '2026-03-02'], false, 'descending')).toEqual([
      '2026-03-09',
      '2026-03-02',
      '2025-12-01',
    ]);
    expect(sorted(['Mar 2, 2026, 14:30 UTC', 'Mar 2, 2026, 09:05 UTC'], false)).toEqual([
      'Mar 2, 2026, 09:05 UTC',
      'Mar 2, 2026, 14:30 UTC',
    ]);
    expect(sorted(['March', 'January', 'February'], false)).toEqual(['January', 'February', 'March']);
  });

  it('orders text without regard to case, with numbers inside it in numeric order', () => {
    expect(sorted(['west', 'East', 'north', 'South'], false)).toEqual(['East', 'north', 'South', 'west']);
    expect(sorted(['Queue 10', 'Queue 2', 'Queue 1'], false)).toEqual(['Queue 1', 'Queue 2', 'Queue 10']);
    // One cell that is not a date makes the column text.
    expect(sorted(['March 2026', 'Unknown', 'January 2026'], false)).toEqual(['January 2026', 'March 2026', 'Unknown']);
  });

  it('falls back to text when a numeric column does not parse', () => {
    expect(sorted(['high', 'low', 'medium'], true)).toEqual(['high', 'low', 'medium']);
  });

  it('is stable and leaves the table alone', () => {
    const table: EvidenceTable = {
      caption: 'Ties',
      columns: [{ key: 'v', label: 'Value', numeric: true }],
      rows: ['2', '1', '2', '1'].map((value, index) => ({ id: `r${index}`, cells: { v: value }, source: '', ref: null })),
    };
    const before = table.rows.map((row) => row.id);
    expect(sortRows(table, 'v', 'ascending').map((row) => row.id)).toEqual(['r1', 'r3', 'r0', 'r2']);
    expect(sortRows(table, 'v', 'descending').map((row) => row.id)).toEqual(['r0', 'r2', 'r1', 'r3']);
    expect(table.rows.map((row) => row.id)).toEqual(before);
  });

  it('sorts by the source column', () => {
    const table = tableOf(['a', 'b', 'c'], false);
    table.rows = [table.rows[2], table.rows[0], table.rows[1]] as EvidenceTable['rows'];
    expect(sortRows(table, SOURCE_COLUMN, 'ascending').map((row) => row.source)).toEqual(['Row 1', 'Row 2', 'Row 3']);
  });

  describe('with the raw values the rows carry', () => {
    const raw = (rows: { text: string; sort: number | string | null }[], numeric: boolean): EvidenceTable => ({
      caption: 'Values',
      columns: [{ key: 'v', label: 'Value', numeric }],
      rows: rows.map((row, index) => ({ id: `r${index}`, cells: { v: row.text }, sort: { v: row.sort }, source: `Row ${index + 1}`, ref: null })),
    });
    const order = (table: EvidenceTable, direction: 'ascending' | 'descending' = 'ascending'): string[] =>
      sortRows(table, 'v', direction).map((row) => row.cells.v as string);

    it('sorts a measure by its number, not by how the locale wrote it', () => {
      // German formatting: "." groups and "," is the decimal. Read as text these would mislead.
      const table = raw(
        [
          { text: '1.234,5 €', sort: 1234.5 },
          { text: '987,25 €', sort: 987.25 },
          { text: '12.000 €', sort: 12000 },
          { text: '−40 €', sort: -40 },
        ],
        true,
      );
      expect(order(table)).toEqual(['−40 €', '987,25 €', '1.234,5 €', '12.000 €']);
      expect(order(table, 'descending')).toEqual(['12.000 €', '1.234,5 €', '987,25 €', '−40 €']);
    });

    it('sorts a time by its canonical key, whatever the display says', () => {
      const table = raw(
        [
          { text: 'Mar 2026', sort: '2026-03' },
          { text: 'Dec 2025', sort: '2025-12' },
          { text: 'Oct 2026', sort: '2026-10' },
          { text: 'Feb 2026', sort: '2026-02' },
        ],
        false,
      );
      expect(order(table)).toEqual(['Dec 2025', 'Feb 2026', 'Mar 2026', 'Oct 2026']);
    });

    it('puts missing values last in both directions and keeps equal values in their order', () => {
      const table = raw(
        [
          { text: '—', sort: null },
          { text: 'b', sort: 2 },
          { text: 'a', sort: 2 },
          { text: 'c', sort: 1 },
        ],
        true,
      );
      expect(order(table)).toEqual(['c', 'b', 'a', '—']);
      expect(order(table, 'descending')).toEqual(['b', 'a', 'c', '—']);
    });

    it('falls back to the text when a row has no raw value for the column', () => {
      const table = raw([{ text: '$20', sort: 20 }, { text: '$3', sort: 3 }], true);
      delete (table.rows[1] as { sort?: unknown }).sort;
      expect(order(table)).toEqual(['$3', '$20']);
    });
  });
});
