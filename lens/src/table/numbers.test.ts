// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import type { TableReading } from '../types';
import { EURO, MINUS, NARROW_NBSP, NBSP, POUND, buildTable, columnTable, mountTable, unmountAll } from './__fixtures__/dom';
import { readTable } from './index';
import { conventionFor, decideColumn, parseFormatted } from './numbers';

afterEach(unmountAll);

/** Reads a one-column table and returns that column's values, hint and diagnostics. */
function column(values: readonly string[], lang?: string, header = 'Amount'): { values: unknown[]; hint: unknown; codes: string[]; reading: TableReading } {
  const reading = readTable(columnTable(header, values, lang));
  return {
    values: reading.rows.map((row) => row[header]),
    hint: reading.hints[header],
    codes: reading.diagnostics.map((diagnostic) => diagnostic.code),
    reading,
  };
}

describe('number formats are learned from the language', () => {
  it('reads the separators of each locale from Intl', () => {
    expect(conventionFor('en-US')).toMatchObject({ group: ',', decimal: '.', indian: false });
    expect(conventionFor('de-DE')).toMatchObject({ group: '.', decimal: ',' });
    expect(conventionFor('fr-FR')).toMatchObject({ group: ' ', decimal: ',' });
    expect(conventionFor('de-CH')).toMatchObject({ group: "'", decimal: '.' });
    expect(conventionFor('en-IN')).toMatchObject({ group: ',', decimal: '.', indian: true });
  });

  it('knows nothing about a language the runtime does not know', () => {
    expect(conventionFor('not a language tag')).toBeNull();
    expect(conventionFor('zz')).toBeNull();
  });
});

describe('parseFormatted', () => {
  const en = conventionFor('en-US')!;
  const de = conventionFor('de-DE')!;

  it.each([
    ['1,234.50', '1234.50'],
    ['1,234,567', '1234567'],
    ['0.5', '0.5'],
    ['42', '42'],
    ['-17', '-17'],
    [`${MINUS}17.25`, '-17.25'],
    ['+3.2', '3.2'],
    ['(1,250.00)', '-1250.00'],
    ['$1,234.50', '1234.50'],
    ['-$5', '-5'],
    ['$-5', '-5'],
    ['($12.00)', '-12.00'],
    ['US$ 99', '99'],
    ['USD 1,000', '1000'],
    ['1,000 USD', '1000'],
    [`${POUND}0.99`, '0.99'],
    ['12.5%', '12.5'],
    ['12.5 %', '12.5'],
    ['-3%', '-3'],
  ])('reads %s as %s in en-US', (text, canonical) => {
    expect(parseFormatted(text, en)?.canonical).toBe(canonical);
  });

  it.each([
    ['1.234,50', '1234.50'],
    ['1.234.567', '1234567'],
    ['0,5', '0.5'],
    [`1.234,50${NBSP}${EURO}`.replace(NBSP, ' '), '1234.50'],
    [`${EURO} 1.234,50`, '1234.50'],
    ['12,5 %', '12.5'],
    ['-7,25', '-7.25'],
  ])('reads %s as %s in de-DE', (text, canonical) => {
    expect(parseFormatted(text, de)?.canonical).toBe(canonical);
  });

  it.each(['', 'abc', '1,23', '12,34,567', '1.2.3', '007', '00.5', '.5', '5.', '1e3', '12 kg', '$', '%', '--5', '(-5)', '$5%', '$5 USD', 'ABC 5', '5 PCS', '1,234.5.6', '1 234'])(
    'does not read %s as a number in en-US',
    (text) => {
      expect(parseFormatted(text, en)).toBeNull();
    },
  );

  it('reports the unit and whether anything had to be converted', () => {
    expect(parseFormatted('$1,234.50', en)).toMatchObject({ currency: '$', percent: false, grouped: true, fractionDigits: 2, formatted: true });
    expect(parseFormatted('1,000 USD', en)).toMatchObject({ currency: 'USD', percent: false });
    expect(parseFormatted('12.5%', en)).toMatchObject({ currency: null, percent: true });
    expect(parseFormatted('1234.50', en)).toMatchObject({ currency: null, percent: false, grouped: false, formatted: false });
  });

  it('reads lakh grouping only for a locale that writes it', () => {
    expect(parseFormatted('12,34,567.50', conventionFor('en-IN')!)?.canonical).toBe('1234567.50');
    expect(parseFormatted('1,234,567', conventionFor('en-IN')!)?.canonical).toBe('1234567');
    expect(parseFormatted('12,34,567', en)).toBeNull();
  });

  it('reads space and apostrophe grouping for the locales that use them', () => {
    expect(parseFormatted('1 234 567,89', conventionFor('fr-FR')!)?.canonical).toBe('1234567.89');
    expect(parseFormatted("1'234'567.89", conventionFor('de-CH')!)?.canonical).toBe('1234567.89');
  });
});

describe('readTable: formatted numbers', () => {
  it('converts an en-US column as a whole', () => {
    const { values, hint, codes } = column(['1,234.50', '80', '(12.25)', '-3', '1,000,000'], 'en-US');
    expect(values).toEqual(['1234.50', '80', '-12.25', '-3', '1000000']);
    expect(hint).toEqual({ label: 'Amount', type: 'number' });
    expect(codes).toEqual([]);
  });

  it('converts a de-DE column as a whole', () => {
    const { values, hint, codes } = column(['1.234,50', '80', '-12,25', '1.000.000'], 'de-DE');
    expect(values).toEqual(['1234.50', '80', '-12.25', '1000000']);
    expect(hint).toEqual({ label: 'Amount', type: 'number' });
    expect(codes).toEqual([]);
  });

  it('trusts the thousands separator of the stated language', () => {
    expect(column(['1,234', '987', '2,001'], 'en-US').values).toEqual(['1234', '987', '2001']);
    expect(column(['1.234', '987', '2.001'], 'de-DE').values).toEqual(['1234', '987', '2001']);
  });

  it('reads no-break and narrow no-break spaces as the group separator of French', () => {
    const { values, hint } = column([`1${NARROW_NBSP}234,50`, `12${NBSP}000`, '7,5'], 'fr-FR');
    expect(values).toEqual(['1234.50', '12000', '7.5']);
    expect(hint).toEqual({ label: 'Amount', type: 'number' });
  });

  it('uses the language of the table over the language of the page', () => {
    const table = mountTable(
      '<div lang="de"><table><thead><tr><th>Betrag</th></tr></thead><tbody><tr><td>1.234,50</td></tr><tr><td>2,5</td></tr></tbody></table></div>',
      'en-US',
    );
    expect(readTable(table).rows).toEqual([{ Betrag: '1234.50' }, { Betrag: '2.5' }]);
  });

  it('leaves plain numbers exactly as written and claims nothing about them', () => {
    const { values, hint, codes } = column(['35', '42.50', '-7', '0'], 'en-US');
    expect(values).toEqual(['35', '42.50', '-7', '0']);
    expect(hint).toEqual({ label: 'Amount' });
    expect(codes).toEqual([]);
  });

  it('skips empty cells when deciding, and keeps them null', () => {
    const { values, hint } = column(['1,234.50', '', '2,000.00'], 'en-US');
    expect(values).toEqual(['1234.50', null, '2000.00']);
    expect(hint).toEqual({ label: 'Amount', type: 'number' });
  });

  it('never converts cell by cell: one cell that is not a number keeps the whole column as text', () => {
    const { values, hint, codes, reading } = column(['1,234.50', 'n/a', '2,000.00'], 'en-US');
    expect(values).toEqual(['1,234.50', 'n/a', '2,000.00']);
    expect(hint).toEqual({ label: 'Amount', type: 'string' });
    expect(codes).toEqual(['table-column-mixed']);
    expect(reading.diagnostics[0]).toMatchObject({ field: 'Amount', severity: 'info' });
    expect(reading.diagnostics[0].message).toContain('"Amount"');
  });

  it('says nothing about a column that simply is text', () => {
    const { values, hint, codes } = column(['North', 'South 2', 'A-100', '2026-03-02', '03/04/2026'], 'en-US', 'Region');
    expect(values).toEqual(['North', 'South 2', 'A-100', '2026-03-02', '03/04/2026']);
    expect(hint).toEqual({ label: 'Region' });
    expect(codes).toEqual([]);
  });

  it('leaves identifier-looking columns as text for the profiler to judge', () => {
    for (const values of [['00123', '00456'], ['007', '012'], ['4111 1111 1111 1111', '5500 0000 0000 0004'], ['+48 600 100 200', '+48 600 100 201']]) {
      const result = column(values, 'en-US', 'Reference');
      expect(result.values).toEqual(values);
      expect(result.hint).toEqual({ label: 'Reference' });
      expect(result.codes).toEqual([]);
    }
    // Digits only: unchanged, and no claim that they are numbers.
    expect(column(['1001', '1002'], 'en-US', 'Reference').hint).toEqual({ label: 'Reference' });
  });
});

describe('readTable: ambiguous number formats', () => {
  it('leaves "1.234" on an English page as text: decimal, or a German thousands separator', () => {
    const { values, hint, codes, reading } = column(['1.234', '2.345', '12'], 'en-US', 'Weight');
    expect(values).toEqual(['1.234', '2.345', '12']);
    // Marked as text, so nothing downstream reads "1.234" as a number either.
    expect(hint).toEqual({ label: 'Weight', type: 'string' });
    expect(codes).toEqual(['table-column-ambiguous']);
    expect(reading.diagnostics[0]).toMatchObject({ field: 'Weight', severity: 'warning' });
    expect(reading.diagnostics[0].message).toContain('"Weight"');
    expect(reading.diagnostics[0].message).toContain('data-value');
  });

  it('leaves "1,234" on a German page as text for the same reason', () => {
    const { values, hint, codes } = column(['1,234', '2,345'], 'de-DE');
    expect(values).toEqual(['1,234', '2,345']);
    expect(hint).toEqual({ label: 'Amount', type: 'string' });
    expect(codes).toEqual(['table-column-ambiguous']);
  });

  it('reads the same shape once another cell settles what the separator is', () => {
    expect(column(['1.234', '2.5'], 'en-US').values).toEqual(['1.234', '2.5']);
    expect(column(['1.234', '2.5'], 'en-US').codes).toEqual([]);
    expect(column(['1.234', '1,000.125'], 'en-US').values).toEqual(['1.234', '1000.125']);
    expect(column(['1,234', '2,50'], 'de-DE').values).toEqual(['1.234', '2.50']);
  });

  it('refuses numbers written in another format than the page language states', () => {
    const { values, hint, codes, reading } = column(['1.234,50', '2.000,00'], 'en-US');
    expect(values).toEqual(['1.234,50', '2.000,00']);
    expect(hint).toEqual({ label: 'Amount', type: 'string' });
    expect(codes).toEqual(['table-column-other-format']);
    expect(reading.diagnostics[0].message).toContain('en-US');
  });

  it('with no language stated, converts only what reads one way', () => {
    expect(column(['1,234.50', '2,000.00']).values).toEqual(['1234.50', '2000.00']);
    expect(column(['1.234,50', '2.000,00']).values).toEqual(['1234.50', '2000.00']);
    expect(column(['12', '7', '1500']).values).toEqual(['12', '7', '1500']);
    expect(column(['2.5', '10.25']).values).toEqual(['2.5', '10.25']);

    const ambiguous = column(['1,234', '2,500']);
    expect(ambiguous.values).toEqual(['1,234', '2,500']);
    expect(ambiguous.hint).toEqual({ label: 'Amount', type: 'string' });
    expect(ambiguous.codes).toEqual(['table-column-ambiguous']);
    expect(column(['1.234', '2.500']).codes).toEqual(['table-column-ambiguous']);
  });

  it('treats an unknown or empty language as no language', () => {
    expect(column(['1,234', '2,500'], 'zz').codes).toEqual(['table-column-ambiguous']);
    expect(column(['1,234.50'], '').values).toEqual(['1234.50']);
  });
});

describe('readTable: currency and percent columns', () => {
  it('reads one consistent currency symbol as the unit', () => {
    const { values, hint, codes } = column(['$1,234.50', '$80.00', '($12.25)', '-$3.00'], 'en-US');
    expect(values).toEqual(['1234.50', '80.00', '-12.25', '-3.00']);
    expect(hint).toEqual({ label: 'Amount', type: 'number', unit: '$' });
    expect(codes).toEqual([]);
  });

  it('reads a trailing symbol and a currency code', () => {
    expect(column([`1.234,50 ${EURO}`, `80,00 ${EURO}`], 'de-DE')).toMatchObject({
      values: ['1234.50', '80.00'],
      hint: { label: 'Amount', type: 'number', unit: EURO },
    });
    expect(column(['USD 1,000', 'USD 250.75'], 'en-US')).toMatchObject({
      values: ['1000', '250.75'],
      hint: { label: 'Amount', type: 'number', unit: 'USD' },
    });
    expect(column(['1 000,00 PLN', '250,75 PLN'], 'pl-PL').hint).toEqual({ label: 'Amount', type: 'number', unit: 'PLN' });
  });

  it('reads one consistent "%" suffix as percent units', () => {
    const { values, hint, codes } = column(['12.5%', '7%', '-0.25%', '100 %'], 'en-US', 'Share');
    expect(values).toEqual(['12.5', '7', '-0.25', '100']);
    expect(hint).toEqual({ label: 'Share', type: 'number', unit: '%', percentScale: 'percent' });
    expect(codes).toEqual([]);
  });

  it('leaves a column as text when the unit is not the same in every cell', () => {
    for (const values of [
      ['$1,234.50', '80.00'],
      ['$10.00', `${EURO}12.00`],
      ['12%', '0.5'],
      ['$5', '5%'],
    ]) {
      const result = column(values, 'en-US');
      expect(result.values).toEqual(values);
      expect(result.hint).toEqual({ label: 'Amount', type: 'string' });
      expect(result.codes).toEqual(['table-column-unit-inconsistent']);
    }
  });

  it('does not take a unit of measure for a currency', () => {
    const { values, hint, codes } = column(['12 kg', '7 kg'], 'en-US', 'Weight');
    expect(values).toEqual(['12 kg', '7 kg']);
    expect(hint).toEqual({ label: 'Weight' });
    expect(codes).toEqual([]);
    expect(column(['5 PCS', '9 PCS'], 'en-US', 'Qty').values).toEqual(['5 PCS', '9 PCS']);
  });
});

describe('readTable: machine-readable numbers and what the cell shows', () => {
  const table = (cells: readonly [string, string][], lang = 'en-US'): TableReading => {
    const element = buildTable(['Amount'], cells.map(([, shown]) => [shown]), lang);
    element.querySelectorAll('td').forEach((cell, index) => cell.setAttribute('data-value', cells[index][0]));
    return readTable(element);
  };

  it('keeps the stated values and takes the unit from what is shown when they agree', () => {
    const reading = table([['1234.5', '$1,234.50'], ['80', '$80.00'], ['-12.254', '($12.25)']]);
    expect(reading.rows.map((row) => row.Amount)).toEqual(['1234.5', '80', '-12.254']);
    expect(reading.hints.Amount).toEqual({ label: 'Amount', type: 'number', unit: '$' });
  });

  it('claims no unit when the stated values are not the numbers shown', () => {
    // Stated in cents, shown in dollars.
    const reading = table([['123450', '$1,234.50'], ['8000', '$80.00']]);
    expect(reading.rows.map((row) => row.Amount)).toEqual(['123450', '8000']);
    expect(reading.hints.Amount).toEqual({ label: 'Amount' });
    expect(reading.diagnostics).toEqual([]);
  });

  it('tells percent values from fractions by comparing them with what is shown', () => {
    expect(table([['12.5', '12.5%'], ['7', '7%']]).hints.Amount).toEqual({ label: 'Amount', type: 'number', unit: '%', percentScale: 'percent' });
    expect(table([['0.125', '12.5%'], ['0.07', '7%']]).hints.Amount).toEqual({ label: 'Amount', type: 'number', unit: '%', percentScale: 'fraction' });
    expect(table([['0.125', '12.5%'], ['7', '7%']]).hints.Amount).toEqual({ label: 'Amount' });
  });

  it('converts the text cells of a column that also has stated values, or none of them', () => {
    const mixed = buildTable(['Amount'], [['$1,234.50'], ['$80.00']], 'en-US');
    mixed.querySelectorAll('td')[1].setAttribute('data-value', '80');
    const reading = readTable(mixed);
    expect(reading.rows.map((row) => row.Amount)).toEqual(['1234.50', '80']);
    expect(reading.hints.Amount).toEqual({ label: 'Amount', type: 'number', unit: '$' });

    const notNumbers = buildTable(['Amount'], [['$1,234.50'], ['soon']], 'en-US');
    notNumbers.querySelectorAll('td')[1].setAttribute('data-value', 'pending');
    const declined = readTable(notNumbers);
    expect(declined.rows.map((row) => row.Amount)).toEqual(['$1,234.50', 'pending']);
    expect(declined.hints.Amount).toEqual({ label: 'Amount', type: 'string' });
    expect(declined.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['table-column-mixed']);
  });
});

describe('decideColumn', () => {
  it('has nothing to decide for an empty column', () => {
    expect(decideColumn([], conventionFor('en-US'))).toEqual({ kind: 'text' });
    expect(decideColumn([], null)).toEqual({ kind: 'text' });
  });

  it('decides each column on its own', () => {
    const reading = readTable(
      buildTable(
        ['Region', 'Units', 'Revenue', 'Share', 'Weight', 'Notes'],
        [
          ['North', '1,234', '$10,500.00', '52.5%', '1.234', 'ok'],
          ['South', '987', '$9,500.00', '47.5%', '2.345', '12'],
        ],
        'en-US',
      ),
    );
    expect(reading.rows).toEqual([
      { Region: 'North', Units: '1234', Revenue: '10500.00', Share: '52.5', Weight: '1.234', Notes: 'ok' },
      { Region: 'South', Units: '987', Revenue: '9500.00', Share: '47.5', Weight: '2.345', Notes: '12' },
    ]);
    expect(reading.hints).toEqual({
      Region: { label: 'Region' },
      Units: { label: 'Units', type: 'number' },
      Revenue: { label: 'Revenue', type: 'number', unit: '$' },
      Share: { label: 'Share', type: 'number', unit: '%', percentScale: 'percent' },
      Weight: { label: 'Weight', type: 'string' },
      Notes: { label: 'Notes', type: 'string' },
    });
    expect(reading.diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.field])).toEqual([
      ['table-column-ambiguous', 'Weight'],
      ['table-column-mixed', 'Notes'],
    ]);
  });
});
