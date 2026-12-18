/**
 * The shapes data arrives in: rows, a header row with values, columns, and the SQL
 * results enterprise warehouses return, each normalized to the same rows.
 */
import { describe, expect, it } from 'vitest';
import { DataFailure } from './outcome';
import type { DataTable, Outcome } from './outcome';
import { parseText } from './parse';
import { normalizeData } from './shapes';

function tableOf(outcome: Outcome): DataTable {
  if (outcome.kind !== 'table') throw new Error(`expected a table, got ${JSON.stringify(outcome)}`);
  return outcome.table;
}

const EXPECTED = [
  { month: '2026-02', region: 'West', revenue: '70000.50' },
  { month: '2026-03', region: 'West', revenue: '50000' },
];

describe('rows, matrices and columns', () => {
  it('reads an array of row objects, with fields in first-seen order', () => {
    const table = tableOf(normalizeData([{ b: 1, a: 2 }, { a: 3, c: new Date('2026-03-01T00:00:00Z') }]));
    expect(table.fields).toEqual(['b', 'a', 'c']);
    expect(table.rows).toEqual([{ b: 1, a: 2, c: null }, { b: null, a: 3, c: '2026-03-01' }]);
  });

  it('reads a header row followed by rows of values', () => {
    const table = tableOf(normalizeData([['month', 'region', 'revenue'], ['2026-02', 'West', '70000.50'], ['2026-03', 'West', '50000']]));
    expect(table.rows).toEqual(EXPECTED);
  });

  it('reads columnar data, keeping a JSON column order such as "2024" after "region"', () => {
    const table = tableOf(normalizeData({ month: ['2026-02', '2026-03'], region: ['West', 'West'], revenue: ['70000.50', '50000'] }));
    expect(table.rows).toEqual(EXPECTED);
    const parsed = tableOf(parseText('{"region": ["West", "East"], "2024": [1, 2]}', { format: 'json' }));
    expect(parsed.fields).toEqual(['region', '2024']);
  });

  it('refuses columns of different lengths, naming the fields', () => {
    expect(() => normalizeData({ month: ['2026-02', '2026-03'], revenue: [1] })).toThrow(
      'The columns have different lengths: "month" has 2 values and "revenue" has 1.',
    );
  });

  it('refuses what is none of those shapes, plainly', () => {
    expect(() => normalizeData({ name: 'x', count: 3 })).toThrow(DataFailure);
    expect(() => normalizeData([1, 2, 3])).toThrow(/list of single values/);
  });

  it('counts columnar and matrix inputs that are too large', () => {
    const wide = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`f${index}`, [1]]));
    expect(normalizeData(wide)).toEqual({ kind: 'oversize', rows: 1, fields: 21 });
    const long = [['day'], ...Array.from({ length: 10_001 }, (_, index) => [index])];
    expect(normalizeData(long)).toEqual({ kind: 'oversize', rows: 10_001, fields: 1 });
  });

  it('takes the data out of an envelope with one data property', () => {
    const table = tableOf(normalizeData({ '@odata.context': '$metadata#Sales', value: [{ month: '2026-02', amount: 5 }] }));
    expect(table.rows).toEqual([{ month: '2026-02', amount: 5 }]);
    expect(table.diagnostics.map((item) => item.code)).toContain('data-envelope');
    const nested = tableOf(normalizeData({ status: 'ok', data: { columns: ['a'], rows: [[1]] } }));
    expect(nested.rows).toEqual([{ a: 1 }]);
  });
});

describe('SQL results', () => {
  it('generic { columns: [{ name, type }], rows: [[...]] }, with typed booleans', () => {
    const table = tableOf(normalizeData({
      columns: [{ name: 'month', type: 'date' }, { name: 'region', type: 'varchar' }, { name: 'revenue', type: 'decimal(12,2)' }, { name: 'closed', type: 'boolean' }],
      rows: [['2026-02', 'West', '70000.50', 'true'], ['2026-03', 'West', 50000, 'false']],
    }));
    expect(table.rows).toEqual([
      { ...EXPECTED[0], closed: true },
      { ...EXPECTED[1], revenue: 50000, closed: false },
    ]);
  });

  it('Trino { columns, data } and ClickHouse { meta, data }', () => {
    expect(tableOf(normalizeData({ columns: [{ name: 'a', type: 'bigint' }], data: [['12'], ['13']] })).rows).toEqual([{ a: '12' }, { a: '13' }]);
    expect(tableOf(normalizeData({ meta: [{ name: 'a', type: 'UInt64' }], data: [{ a: '12' }], rows: 1 })).rows).toEqual([{ a: '12' }]);
  });

  it('refuses a row whose length does not match the columns', () => {
    expect(() => normalizeData({ columns: ['a', 'b'], rows: [[1, 2], [3]] })).toThrow('The query result has a row with 1 values for 2 columns.');
  });

  it('node-postgres { fields, rows }, with object rows or array rows', () => {
    const fields = [{ name: 'month', dataTypeID: 1082 }, { name: 'region', dataTypeID: 25 }, { name: 'revenue', dataTypeID: 1700 }];
    expect(tableOf(normalizeData({ command: 'SELECT', rowCount: 2, fields, rows: EXPECTED })).rows).toEqual(EXPECTED);
    const arrays = tableOf(normalizeData({ fields, rows: EXPECTED.map((row) => [row.month, row.region, row.revenue]) }));
    expect(arrays.rows).toEqual(EXPECTED);
    expect(arrays.fields).toEqual(['month', 'region', 'revenue']);
  });

  it('BigQuery { schema: { fields }, rows: [{ f: [{ v }] }] }, converting typed values exactly', () => {
    const table = tableOf(normalizeData({
      kind: 'bigquery#queryResponse',
      schema: {
        fields: [
          { name: 'month', type: 'DATE', mode: 'NULLABLE' },
          { name: 'region', type: 'STRING' },
          { name: 'revenue', type: 'NUMERIC' },
          { name: 'ratio', type: 'FLOAT' },
          { name: 'loaded_at', type: 'TIMESTAMP' },
          { name: 'active', type: 'BOOLEAN' },
          { name: 'tags', type: 'STRING', mode: 'REPEATED' },
          { name: 'address', type: 'RECORD', fields: [{ name: 'city', type: 'STRING' }] },
        ],
      },
      rows: [
        { f: [{ v: '2026-02-01' }, { v: 'West' }, { v: '70000.50' }, { v: '1.5E-2' }, { v: '1.7726544E9' }, { v: 'true' }, { v: [{ v: 'a' }] }, { v: { f: [{ v: 'Oslo' }] } }] },
        { f: [{ v: '2026-03-01' }, { v: 'West' }, { v: null }, { v: '2' }, { v: '1772654400123456' }, { v: 'false' }, { v: [] }, { v: null }] },
      ],
      totalRows: '2',
      jobComplete: true,
    }));
    expect(table.fields).toEqual(['month', 'region', 'revenue', 'ratio', 'loaded_at', 'active']);
    expect(table.rows).toEqual([
      { month: '2026-02-01', region: 'West', revenue: '70000.50', ratio: '0.015', loaded_at: '2026-03-04T20:00:00.000Z', active: true },
      { month: '2026-03-01', region: 'West', revenue: null, ratio: '2', loaded_at: '2026-03-04T20:00:00.123Z', active: false },
    ]);
    expect(table.diagnostics.find((item) => item.code === 'data-nested-field')?.message).toBe(
      'Fields "tags", "address" in the BigQuery result hold nested values (records or arrays), so they were left out.',
    );
  });

  it('says when a BigQuery response is one page of a larger result, and keeps the full size', () => {
    const table = tableOf(normalizeData({ schema: { fields: [{ name: 'a', type: 'INTEGER' }] }, rows: [{ f: [{ v: '1' }] }], totalRows: '1847', pageToken: 'next' }));
    expect(table.total).toBe(1847);
    expect(table.diagnostics.map((item) => item.code)).toContain('data-partial-result');
  });

  it('BigQuery with no rows yet is an empty table with its fields', () => {
    expect(tableOf(normalizeData({ schema: { fields: [{ name: 'a', type: 'INTEGER' }] }, totalRows: '0' }))).toMatchObject({ fields: ['a'], rows: [] });
  });

  it('Snowflake { resultSetMetaData: { rowType }, data: [[...]] }, with epoch dates and timestamps', () => {
    const table = tableOf(normalizeData({
      code: '090001',
      statementHandle: '01a2-…',
      resultSetMetaData: {
        numRows: 2,
        format: 'jsonv2',
        rowType: [
          { name: 'MONTH', type: 'date' },
          { name: 'REGION', type: 'text' },
          { name: 'REVENUE', type: 'fixed', scale: 2, precision: 12 },
          { name: 'LOADED', type: 'timestamp_ltz' },
          { name: 'LOCAL', type: 'timestamp_ntz' },
          { name: 'ZONED', type: 'timestamp_tz' },
          { name: 'AT', type: 'time' },
          { name: 'OK', type: 'boolean' },
          { name: 'PAYLOAD', type: 'variant' },
        ],
      },
      data: [
        ['20485', 'West', '70000.50', '1772654400.000000000', '1772654400.500000000', '1772654400.000000000 1500', '34200.000000000', 'true', '{"a":1}'],
        ['20513', 'West', '50000.00', null, null, null, null, 'false', null],
      ],
    }));
    expect(table.fields).toEqual(['MONTH', 'REGION', 'REVENUE', 'LOADED', 'LOCAL', 'ZONED', 'AT', 'OK']);
    expect(table.rows).toEqual([
      { MONTH: '2026-02-01', REGION: 'West', REVENUE: '70000.50', LOADED: '2026-03-04T20:00:00.000Z', LOCAL: '2026-03-04T20:00:00.500', ZONED: '2026-03-04T20:00:00.000Z', AT: '09:30:00', OK: true },
      { MONTH: '2026-03-01', REGION: 'West', REVENUE: '50000.00', LOADED: null, LOCAL: null, ZONED: null, AT: null, OK: false },
    ]);
  });

  it('Snowflake without a data array is refused with what to ask for', () => {
    expect(() => normalizeData({ resultSetMetaData: { rowType: [{ name: 'A', type: 'fixed' }] } })).toThrow(/jsonv2/);
  });

  it('Databricks { manifest: { schema: { columns } }, result: { data_array } }', () => {
    const table = tableOf(normalizeData({
      statement_id: 's',
      manifest: { schema: { columns: [{ name: 'month', type_name: 'DATE' }, { name: 'revenue', type_name: 'DECIMAL' }, { name: 'tags', type_name: 'ARRAY' }] }, total_row_count: 2 },
      result: { data_array: [['2026-02-01', '70000.50', '[]'], ['2026-03-01', '5.0E4', '[]']] },
    }));
    expect(table.rows).toEqual([{ month: '2026-02-01', revenue: '70000.50' }, { month: '2026-03-01', revenue: '50000' }]);
  });

  it('a SQL result in JSON text is read exactly, numbers included', () => {
    const table = tableOf(parseText('{"columns": [{"name": "id"}, {"name": "amount", "type": "numeric"}], "rows": [[9007199254740993, 0.1]]}'));
    expect(table.rows).toEqual([{ id: '9007199254740993', amount: '0.1' }]);
  });
});
