/** The small pieces the profiler is built from. */
import { describe, expect, it } from 'vitest';
import { PROFILE_SAMPLE_SIZE } from '../core/limits';
import { isCurrencyCode } from './currency';
import { nameSignals, nameTokens, sentenceCase } from './names';
import { evenlySpaced, isMissing, sampleOf, scanField, storedType } from './scan';
import { classify, currencyToken } from './shapes';
import { describeValue, pointer, rowList } from './util';

describe('sampling', () => {
  it('takes every row of a small input', () => {
    expect(evenlySpaced(0)).toEqual([]);
    expect(evenlySpaced(3)).toEqual([0, 1, 2]);
    expect(evenlySpaced(PROFILE_SAMPLE_SIZE)).toHaveLength(PROFILE_SAMPLE_SIZE);
  });

  it('takes up to 256 evenly spaced rows including both ends', () => {
    for (const count of [257, 1000, 10_000, 99_999]) {
      const rows = evenlySpaced(count);
      expect(rows, String(count)).toHaveLength(PROFILE_SAMPLE_SIZE);
      expect(rows[0]).toBe(0);
      expect(rows[rows.length - 1]).toBe(count - 1);
      expect(new Set(rows).size).toBe(PROFILE_SAMPLE_SIZE);
      const gaps = rows.slice(1).map((row, index) => row - (rows[index] as number));
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
    }
  });

  it('falls back to the rows that hold a value when the sample is all missing', () => {
    const rows = Array.from({ length: 1000 }, (_, index) => (index === 1 || index === 2 ? { v: index } : {}));
    const scan = scanField(rows, 'v');
    expect(sampleOf(scan, evenlySpaced(rows.length))).toEqual([1, 2]);
  });
});

describe('scanning', () => {
  it('treats null, undefined and blank strings as missing, and nothing else', () => {
    for (const value of [null, undefined, '', '   ', '\t\n']) expect(isMissing(value), JSON.stringify(value)).toBe(true);
    for (const value of [0, false, 'x', ' x ', Number.NaN, [], {}]) expect(isMissing(value), JSON.stringify(value)).toBe(false);
  });

  it('counts how values are stored', () => {
    const scan = scanField([{ v: 1 }, { v: '1' }, { v: true }, { v: Number.NaN }, { v: null }, {}], 'v');
    expect(scan).toMatchObject({ present: [0, 1, 2, 3], missing: 2, distinct: 4, stored: { number: 1, string: 1, boolean: 1, other: 1 } });
    expect(storedType(scan)).toBe('mixed');
    expect(storedType(scanField([{ v: 1 }, { v: 2 }], 'v'))).toBe('number');
    expect(storedType(scanField([{ v: null }], 'v'))).toBe('empty');
  });

  it('does not read inherited properties as values', () => {
    const scan = scanField([{ other: 1 }, { toString: 'own' }], 'toString');
    expect(scan.values).toEqual([undefined, 'own']);
    expect(scan.missing).toBe(1);
  });
});

describe('shapes', () => {
  it('classifies single values', () => {
    const cases: [unknown, string][] = [
      [35, 'number'], [-0.5, 'number'], [Number.NaN, 'bad'], [Number.POSITIVE_INFINITY, 'bad'],
      ['35', 'numstr'], ['1234.50', 'numstr'], ['-12', 'numstr'],
      ['007', 'zerostr'], ['02134', 'zerostr'],
      ['2.5%', 'percent'], ['-3%', 'percent'],
      ['1,234', 'formatted'], ['$1,234.50', 'formatted'], ['€5', 'formatted'], ['1.234,56 €', 'formatted'], ['USD 20', 'formatted'],
      ['(1,234)', 'formatted'], ['+5', 'formatted'], ['1e3', 'formatted'], [' 42 ', 'formatted'], ['5 %', 'formatted'], ['3,5', 'formatted'],
      [true, 'bool'],
      ['2026-03-02', 'iso-day'], ['2026-03', 'iso-month'], ['2026-03-02T10:30:00Z', 'iso-instant'],
      ['03/04/2026', 'slash'], ['25/12/2026', 'slash'],
      ['2026-03-02 10:30', 'localdt'], ['2026-03-02T10:30:00', 'localdt'],
      ['Q1', 'quarter'], ['Q3 2026', 'quarter'], ['FY2026Q1', 'quarter'],
      ['123e4567-e89b-12d3-a456-426614174000', 'uuid'],
      ['ada@example.com', 'email'],
      ['West', 'text'], ['N/A', 'text'], ['LOT 500', 'text'], ['99/99/2026', 'text'], ['12 tickets', 'text'],
      [{}, 'bad'], [[1], 'bad'], [new Date(0), 'bad'], [10n, 'bad'],
    ];
    for (const [value, shape] of cases) expect(classify(value), String(value)).toBe(shape);
  });

  it('finds the currency written next to an amount', () => {
    expect(currencyToken('$1,234')).toBe('$');
    expect(currencyToken('US$ 12')).toBe('US$');
    expect(currencyToken('1.234,56 €')).toBe('€');
    expect(currencyToken('EUR 20')).toBe('EUR');
    expect(currencyToken('1,234')).toBeNull();
    expect(currencyToken('5 %')).toBeNull();
  });

  it('validates ISO 4217 codes strictly', () => {
    for (const code of ['USD', 'EUR', 'JPY', 'PLN']) expect(isCurrencyCode(code), code).toBe(true);
    for (const code of ['usd', '$', 'US$', 'XYZ', 'DOLLARS', '', 840, null]) expect(isCurrencyCode(code), String(code)).toBe(false);
  });
});

describe('names', () => {
  it('splits snake, kebab, spaced and camel case', () => {
    expect(nameTokens('net_revenue')).toEqual(['net', 'revenue']);
    expect(nameTokens('openTickets')).toEqual(['open', 'Tickets']);
    expect(nameTokens('orderID')).toEqual(['order', 'ID']);
    expect(nameTokens('HTTPStatus code-2')).toEqual(['HTTP', 'Status', 'code', '2']);
  });

  it('writes labels in sentence case', () => {
    const cases: [string, string][] = [
      ['net_revenue', 'Net revenue'], ['openTickets', 'Open tickets'], ['tickets', 'Tickets'], ['order_id', 'Order ID'],
      ['NET_REVENUE', 'Net revenue'], ['MRR', 'MRR'], ['totalMRR', 'Total MRR'], ['REVENUE', 'Revenue'],
      ['q1_sales', 'Q1 sales'], ['Region Name', 'Region name'], ['%', '%'], ['', ''],
    ];
    for (const [name, label] of cases) expect(sentenceCase(name), name).toBe(label);
  });

  it('reads identifier, sensitive and time meanings from names only as suggestions', () => {
    for (const name of ['id', 'ID', 'order_id', 'orderId', 'customerUUID', 'row_guid', 'zip', 'ZipCode', 'postal_code', 'postcode', 'account_key']) {
      expect(nameSignals(name).identifier, name).not.toBeNull();
    }
    // Reference-number names make an identifier only of a numeric column, so they are a separate signal.
    for (const name of ['customer_no', 'invoice_num', 'emp_no', 'OrderNo', 'order_nr', 'invoice_number', 'ticketnumber', 'employee_code', 'employeeCode', 'promocode', 'code', 'sku', 'product_sku']) {
      expect(nameSignals(name).numericIdentifier, name).toBe(true);
      expect(nameSignals(name).identifier, name).toBeNull();
    }
    for (const name of ['count', 'amount', 'number_of_orders', 'number', 'num', 'no', 'num_orders', 'casino', 'platinum', 'discount', 'income', 'revenue']) {
      expect(nameSignals(name).numericIdentifier, name).toBe(false);
    }
    for (const name of ['currency', 'billing_currency', 'ccy', 'CurrencyCode']) expect(nameSignals(name).currency, name).toBe(true);
    for (const name of ['country', 'current', 'curve']) expect(nameSignals(name).currency, name).toBe(false);
    for (const name of ['paid', 'valid', 'idea', 'grid', 'number', 'number_of_orders', 'zipper', 'monkey', 'key', 'sku']) {
      expect(nameSignals(name).identifier, name).toBeNull();
    }
    for (const name of ['email', 'Email Address', 'e_mail', 'phone', 'ssn', 'password', 'first_name', 'lastName', 'date_of_birth', 'api_key', 'access_token', 'tax_id']) {
      expect(nameSignals(name).sensitive, name).not.toBeNull();
    }
    for (const name of ['tokens', 'name', 'product_name', 'mailing_cost', 'region']) {
      expect(nameSignals(name).sensitive, name).toBeNull();
    }
    expect(nameSignals('customer_name').personalName).toBe(true);
    expect(nameSignals('product_name').personalName).toBe(false);
    for (const name of ['created_at', 'timestamp', 'order_date', 'ts']) expect(nameSignals(name).timeLike, name).toBe(true);
    for (const name of ['population', 'rate', 'category']) expect(nameSignals(name).timeLike, name).toBe(false);
  });
});

describe('messages', () => {
  it('lists row positions counted from 1', () => {
    expect(rowList([2])).toBe('row 3');
    expect(rowList([2, 8])).toBe('rows 3 and 9');
    expect(rowList([2, 8, 11])).toBe('rows 3, 9 and 12');
    expect(rowList([2, 8, 11, 40, 41, 1233])).toBe('rows 3, 9, 12 and 3 more');
  });

  it('describes raw values safely', () => {
    expect(describeValue('n/a')).toBe('n/a');
    expect(describeValue(Number.NaN)).toBe('NaN');
    expect(describeValue({ a: 1 })).toBe('[object]');
    expect(describeValue('x'.repeat(200))).toHaveLength(80);
  });

  it('escapes JSON pointer segments', () => {
    expect(pointer('/fields', 'a/b~c')).toBe('/fields/a~1b~0c');
  });
});
