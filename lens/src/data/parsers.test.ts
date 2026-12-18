/**
 * Text parsers: CSV and TSV (RFC 4180 and the files spreadsheets really write), JSON read
 * exactly, NDJSON, and the exact conversions every source relies on.
 */
import { describe, expect, it } from 'vitest';
import { parseDelimited, sniffDelimiter } from './delimited';
import { parseJson, parseNdjson } from './json';
import { DataFailure } from './outcome';
import type { DataError, DataTable, Outcome } from './outcome';
import { formatFromName, formatFromType, parseBytes, parseText, sniffTextFormat } from './parse';
import {
  canonicalNumber, dateFromEpochDays, instantFromMicroseconds, instantFromSeconds, keysOf, uniqueNames,
} from './values';

function tableOf(outcome: Outcome): DataTable {
  if (outcome.kind !== 'table') throw new Error(`expected a table, got ${JSON.stringify(outcome)}`);
  return outcome.table;
}

function failureOf(read: () => unknown): DataError {
  try {
    read();
  } catch (error) {
    if (error instanceof DataFailure) return error.detail;
    throw error;
  }
  throw new Error('expected a DataFailure');
}

describe('exact numbers from text', () => {
  it('writes plain numbers canonically and never through floating point', () => {
    expect(canonicalNumber('1234.50')).toBe('1234.50');
    expect(canonicalNumber(' -0.25 ')).toBe('-0.25');
    expect(canonicalNumber('+7')).toBe('7');
    expect(canonicalNumber('.5')).toBe('0.5');
    expect(canonicalNumber('5.')).toBe('5');
    expect(canonicalNumber('-0')).toBe('0');
    expect(canonicalNumber('12345678901234567890.123456789')).toBe('12345678901234567890.123456789');
    expect(canonicalNumber('0.30000000000000004')).toBe('0.30000000000000004');
  });

  it('leaves identifiers, separators and words as text', () => {
    for (const text of ['007', '1,234', '1 234', '1.234,5', '$5', '12%', 'NaN', 'Infinity', '', '-', '.', '1e3', '0x1F']) {
      expect(canonicalNumber(text), text).toBeNull();
    }
  });

  it('expands scientific notation exactly where a source types the value as a number', () => {
    expect(canonicalNumber('1e3', { exponent: true })).toBe('1000');
    expect(canonicalNumber('1.50e1', { exponent: true })).toBe('15.0');
    expect(canonicalNumber('2.5E-3', { exponent: true })).toBe('0.0025');
    expect(canonicalNumber('1.7E9', { exponent: true })).toBe('1700000000');
    expect(canonicalNumber('1e999', { exponent: true })).toBeNull();
  });

  it('converts epoch counts with integer arithmetic', () => {
    expect(dateFromEpochDays(0)).toBe('1970-01-01');
    expect(dateFromEpochDays(20513)).toBe('2026-03-01');
    expect(dateFromEpochDays(-25569)).toBe('1899-12-30');
    expect(instantFromSeconds('1.7726544E9')).toBe('2026-03-04T20:00:00.000Z');
    expect(instantFromSeconds('1772654400.0004999')).toBe('2026-03-04T20:00:00.000Z');
    expect(instantFromSeconds('1772654400.0005')).toBe('2026-03-04T20:00:00.001Z');
    expect(instantFromMicroseconds('1772654400123456')).toBe('2026-03-04T20:00:00.123Z');
  });

  it('names fields safely and uniquely', () => {
    expect(uniqueNames([' Region ', '', 'Region', '__proto__', 'Amount', 'Amount'])).toEqual([
      'Region', 'Column 2', 'Region 2', 'Column 4', 'Amount', 'Amount 2',
    ]);
  });
});

describe('CSV and TSV', () => {
  it('reads quoted fields, doubled quotes, embedded line breaks, CRLF and a byte order mark', () => {
    const text = '﻿region,note,revenue\r\n"West","said ""hi""\r\nthen left",1200.50\r\nEast,plain,980\r\n';
    const grid = parseDelimited(text);
    expect(grid.header).toEqual(['region', 'note', 'revenue']);
    expect(grid.rows).toEqual([
      ['West', 'said "hi"\r\nthen left', '1200.50'],
      ['East', 'plain', '980'],
    ]);
    expect(grid.count).toBe(2);
  });

  it('accepts LF and lone CR line ends, and a missing final line end', () => {
    expect(parseDelimited('a,b\n1,2\n3,4').rows).toEqual([['1', '2'], ['3', '4']]);
    expect(parseDelimited('a,b\r1,2\r3,4\r').rows).toEqual([['1', '2'], ['3', '4']]);
  });

  it('sniffs the delimiter among comma, semicolon, tab and pipe', () => {
    expect(sniffDelimiter('month;revenue\n2026-02;1,5\n2026-03;2,5\n')).toBe(';');
    expect(sniffDelimiter('month\trevenue\n2026-02\t1,500\n')).toBe('\t');
    expect(sniffDelimiter('month|revenue|note\n2026-02|15|a, b\n')).toBe('|');
    expect(sniffDelimiter('name,city\n"Smith; John",Oslo\n"Lee; Ann",Rome\n')).toBe(',');
    expect(sniffDelimiter('just one column\nvalue\n')).toBe(',');
  });

  it('reports a quoted field that is never closed with the line and column where it opens', () => {
    const error = failureOf(() => parseDelimited('a,b\n1,2\n3,"open\nstill open\n'));
    expect(error.reason).toBe('parse');
    expect([error.line, error.column]).toEqual([3, 3]);
    expect(error.message).toBe('The CSV could not be read: line 3, column 3: a quoted field is never closed.');
  });

  it('reports text after a closing quote, and a row with more fields than the header', () => {
    const quote = failureOf(() => parseDelimited('a,b\n"x"y,2\n'));
    expect([quote.line, quote.column]).toEqual([2, 4]);
    const wide = failureOf(() => parseDelimited('a,b\n1,2\n3,4,5\n'));
    expect(wide.message).toBe('The CSV could not be read: line 3, column 5: this row has 3 fields but the header has 2.');
    const tsv = failureOf(() => parseDelimited('a\tb\n1\t2\t3\n', { format: 'tsv' }));
    expect(tsv.message).toMatch(/^The TSV could not be read: line 2, column 5/);
  });

  it('counts lines inside quoted fields when it reports a later error', () => {
    const error = failureOf(() => parseDelimited('a,b\n"multi\nline",1\n2,3,4\n'));
    expect([error.line, error.column]).toEqual([4, 5]);
  });

  it('pads short rows, drops empty trailing fields and empty rows, and says so', () => {
    const grid = parseDelimited('a,b,c\n1,2\n4,5,6,,\n,,\n\n7,8,9\n');
    expect(grid.rows).toEqual([['1', '2', ''], ['4', '5', '6'], ['7', '8', '9']]);
    expect(grid.diagnostics.map((item) => item.code)).toEqual(['data-short-rows', 'data-empty-rows']);
  });

  it('turns plain number columns into exact decimal strings and keeps identifiers as text', () => {
    const table = tableOf(parseText('id,zip,amount,rate\n1,02134,1200.50,0.1\n2,10001,-0.30,.25\n'));
    expect(table.rows).toEqual([
      { id: '1', zip: '02134', amount: '1200.50', rate: '0.1' },
      { id: '2', zip: '10001', amount: '-0.30', rate: '0.25' },
    ]);
  });

  it('never guesses an ambiguous separator: "1,234" stays text and says why', () => {
    const table = tableOf(parseText('city;amount\nOslo;1,234\nRome;2,500\n'));
    expect(table.rows[0]?.amount).toBe('1,234');
    expect(table.diagnostics.find((item) => item.code === 'data-column-ambiguous')?.field).toBe('amount');
  });

  it('reads separators that can only mean one thing, with a unit hint, as tables do', () => {
    const table = tableOf(parseText('city,amount,share\nOslo,"$1,234.50",12.5%\nRome,"$980.00",7%\n'));
    expect(table.rows).toEqual([
      { city: 'Oslo', amount: '1234.50', share: '12.5' },
      { city: 'Rome', amount: '980.00', share: '7' },
    ]);
    expect(table.hints).toEqual({ amount: { type: 'number', unit: '$' }, share: { type: 'number', unit: '%', percentScale: 'percent' } });
  });

  it('reads a stated locale: de-DE "1.234,5" is 1234.5', () => {
    const table = tableOf(parseText('Monat;Umsatz\n2026-02;1.234,5\n2026-03;980,25\n', { locale: 'de-DE' }));
    expect(table.rows.map((row) => row.Umsatz)).toEqual(['1234.5', '980.25']);
  });

  it('keeps header order for names an object would reorder, and missing cells as null', () => {
    const table = tableOf(parseText('region,2024,2025\nWest,10,\nEast,,12\n'));
    expect(table.fields).toEqual(['region', '2024', '2025']);
    expect(table.rows[0]).toEqual({ region: 'West', 2024: '10', 2025: null });
  });

  it('counts an oversize input without keeping it', () => {
    const lines = ['day,value', ...Array.from({ length: 10_001 }, (_, index) => `${index},${index}`)];
    expect(parseText(lines.join('\n'))).toEqual({ kind: 'oversize', rows: 10_001, fields: 2 });
    const wide = `${Array.from({ length: 21 }, (_, index) => `f${index}`).join(',')}\n${Array.from({ length: 21 }, () => '1').join(',')}`;
    expect(parseText(wide)).toEqual({ kind: 'oversize', rows: 1, fields: 21 });
  });
});

describe('JSON, read exactly', () => {
  it('keeps every number as the decimal it was written as', () => {
    const value = parseJson('{"a": 0.1, "b": 12345678901234567890.12, "c": -1.5e2, "d": [1, 2.50]}') as Record<string, unknown>;
    expect(value).toEqual({ a: '0.1', b: '12345678901234567890.12', c: '-150', d: ['1', '2.50'] });
  });

  it('keeps key order as written, and treats "__proto__" as an ordinary key', () => {
    const value = parseJson('{"region": "West", "2024": 1, "__proto__": {"polluted": true}}') as Record<string, unknown>;
    expect(keysOf(value)).toEqual(['region', '2024', '__proto__']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('decodes escapes and surrogate pairs', () => {
    expect(parseJson('"caf\\u00e9 \\ud83d\\ude00 \\"q\\" \\n"')).toBe('café 😀 "q" \n');
  });

  it('reports a syntax error with its line and column', () => {
    const error = failureOf(() => parseJson('[\n  {"a": 1},\n  {"a": 2,}\n]'));
    expect(error.message).toBe('The JSON could not be read: line 3, column 11: expected a quoted key.');
    expect(failureOf(() => parseJson('{"a": 1} x')).message).toMatch(/line 1, column 10: unexpected text after the JSON value/);
    expect(failureOf(() => parseJson('{"a": 01}')).message).toMatch(/column 8: expected a comma or a closing brace/);
    expect(failureOf(() => parseJson('"abc')).message).toMatch(/column 1: a string is never closed/);
    expect(failureOf(() => parseJson('')).message).toMatch(/there is no JSON value/);
  });

  it('refuses nesting deep enough to exhaust the stack', () => {
    expect(failureOf(() => parseJson('['.repeat(200) + ']'.repeat(200))).message).toMatch(/nested more than 64 levels/);
  });
});

describe('NDJSON', () => {
  it('reads one object per line, skipping blank lines and CRLF', () => {
    const { records, count } = parseNdjson('{"a": 1}\r\n\r\n{"a": 2.50, "b": "x"}\n');
    expect(count).toBe(2);
    expect(records).toEqual([{ a: '1' }, { a: '2.50', b: 'x' }]);
  });

  it('reports the line of a bad record, and a line that is not an object', () => {
    expect(failureOf(() => parseNdjson('{"a": 1}\n{"a": }\n')).message).toBe('The NDJSON could not be read: line 2, column 7: expected a value.');
    expect(failureOf(() => parseNdjson('{"a": 1}\n\n  [1, 2]\n')).message).toBe('The NDJSON could not be read: line 3, column 3: each line must hold one JSON object.');
  });

  it('becomes a table with fields in first-seen order', () => {
    const table = tableOf(parseText('{"month": "2026-02", "revenue": 120000}\n{"month": "2026-03", "revenue": 105000, "note": "late"}\n'));
    expect(table.fields).toEqual(['month', 'revenue', 'note']);
    expect(table.rows[0]).toEqual({ month: '2026-02', revenue: '120000', note: null });
  });
});

describe('formats', () => {
  it('recognizes a format from the MIME type, the name, or the text', () => {
    expect(formatFromType('text/csv; charset=utf-8')).toBe('csv');
    expect(formatFromType('application/vnd.api+json')).toBe('json');
    expect(formatFromType('application/x-ndjson')).toBe('ndjson');
    expect(formatFromType('application/vnd.ms-excel')).toBeUndefined();
    expect(formatFromName('/exports/Q3 pipeline.XLSX?download=1')).toBe('xlsx');
    expect(formatFromName('events.jsonl')).toBe('ndjson');
    expect(sniffTextFormat('  [{"a": 1}]')).toBe('json');
    expect(sniffTextFormat('{\n  "rows": []\n}')).toBe('json');
    expect(sniffTextFormat('{"a": 1}\n{"a": 2}\n')).toBe('ndjson');
    expect(sniffTextFormat('a,b\n1,2')).toBe('csv');
  });

  it('decodes UTF-8 with a byte order mark, UTF-16 and Windows-1252 bytes', async () => {
    const utf8 = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('city,amount\nZürich,5\n')]);
    expect(tableOf(await parseBytes(utf8)).rows).toEqual([{ city: 'Zürich', amount: '5' }]);
    const text = 'city\tamount\nZürich\t5\n';
    const utf16 = new Uint8Array(2 + text.length * 2);
    utf16.set([0xff, 0xfe]);
    for (let index = 0; index < text.length; index += 1) utf16[2 + index * 2] = text.charCodeAt(index);
    expect(tableOf(await parseBytes(utf16)).rows).toEqual([{ city: 'Zürich', amount: '5' }]);
    const latin = new Uint8Array([...new TextEncoder().encode('city,amount\nZ'), 0xfc, ...new TextEncoder().encode('rich,5\n')]);
    expect(tableOf(await parseBytes(latin)).rows).toEqual([{ city: 'Zürich', amount: '5' }]);
  });

  it('refuses binary formats it does not read, by their first bytes, with a plain reason', async () => {
    const parquet = new Uint8Array([0x50, 0x41, 0x52, 0x31, 0, 0]);
    await expect(parseBytes(parquet)).rejects.toMatchObject({ detail: { reason: 'unsupported', message: 'This is a Parquet file, which Lens does not read.' } });
    const xls = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1]);
    await expect(parseBytes(xls, { name: 'old.xls' })).rejects.toMatchObject({ detail: { reason: 'unsupported' } });
    await expect(parseBytes(new TextEncoder().encode('a,b'), { format: 'xlsx' })).rejects.toMatchObject({ detail: { reason: 'parse' } });
  });
});
