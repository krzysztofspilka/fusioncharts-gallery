/**
 * Spec: "How drop-in column recognition works" — every row of the table, the decision
 * algorithm, and the precedence rule for field meaning.
 */
import { describe, expect, it } from 'vitest';
import { PROFILE_SAMPLE_SIZE } from '../core/limits';
import type { DataModel, FieldProfile } from '../types';
import { codesOf, decimals, profileChart, profileRows } from './__fixtures__/helpers';

function field(model: DataModel, name: string): FieldProfile {
  const profile = model.fields[name];
  if (!profile) throw new Error(`no field ${name}`);
  return profile;
}

/** One column under a neutral name, so that only the values decide. */
function column(values: readonly unknown[], name = 'x'): { model: DataModel; profile: FieldProfile } {
  const model = profileRows(values.map((value) => ({ [name]: value })));
  return { model, profile: field(model, name) };
}

describe('row 1: a valid ISO date or offset-qualified instant', () => {
  it('reads ISO dates as calendar dates', () => {
    const { model, profile } = column(['2026-03-02', '2026-03-09']);
    expect(profile).toMatchObject({
      type: 'date', role: 'time', status: 'inferred', source: 'inferred', usable: true, hidden: false,
      time: { format: 'YYYY-MM-DD', grain: 'day' },
    });
    expect(model.columns.x).toEqual({ kind: 'time', keys: ['2026-03-02', '2026-03-09'], grain: 'day' });
  });

  it('reads ISO months at month grain', () => {
    const { model, profile } = column(['2026-02', '2026-03']);
    expect(profile).toMatchObject({ type: 'date', role: 'time', time: { format: 'YYYY-MM', grain: 'month' } });
    expect(model.columns.x).toEqual({ kind: 'time', keys: ['2026-02', '2026-03'], grain: 'month' });
  });

  it('preserves the instant of an offset-qualified timestamp', () => {
    const { model, profile } = column(['2026-03-02T10:30:00+02:00', '2026-03-02T09:00:00Z']);
    expect(profile).toMatchObject({ type: 'datetime', role: 'time', status: 'inferred', time: { format: 'iso-instant', grain: 'instant' } });
    expect(model.columns.x).toEqual({
      kind: 'time', keys: ['2026-03-02T08:30:00.000Z', '2026-03-02T09:00:00.000Z'], grain: 'instant',
    });
  });

  it('needs a mapping when one field mixes formats or grains', () => {
    const { model, profile } = column(['2026-02', '2026-03-09']);
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping', usable: false });
    expect(model.columns.x).toBeUndefined();
    expect(codesOf(model)).toContain('ambiguous-date');
  });

  it('rejects impossible calendar dates instead of coercing them', () => {
    const { profile } = column(['2026-02-28', '2026-02-31', '2026-03-01']);
    // "2026-02-31" is not a date at all, so the column is dates plus one other value.
    expect(profile).toMatchObject({ type: 'mixed', role: null, status: 'needs-mapping' });
    expect(profile.invalidSamples).toEqual([{ row: 1, value: '2026-02-31' }]);
  });
});

describe('row 2: 03/04/2026, a bare epoch integer, or Q1 without a year', () => {
  it('needs a mapping for a slash date that reads both ways', () => {
    const { model, profile } = column(['03/04/2026', '05/06/2026']);
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping', usable: false, source: 'inferred' });
    expect(profile.alternatives?.slice(0, 2)).toEqual(['DD/MM/YYYY: the day comes first.', 'MM/DD/YYYY: the month comes first.']);
    expect(profile.evidence.join(' ')).toMatch(/browser locale is never used/);
    expect(model.columns.x).toBeUndefined();
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'ambiguous-date', field: 'x', severity: 'warning' }));
  });

  it('infers the only slash format that validates every value, and says so', () => {
    const dayFirst = column(['03/04/2026', '25/12/2026']);
    expect(dayFirst.profile).toMatchObject({ type: 'date', role: 'time', status: 'inferred', time: { format: 'DD/MM/YYYY', grain: 'day' } });
    expect(dayFirst.profile.evidence[0]).toMatch(/reads as DD\/MM\/YYYY; MM\/DD\/YYYY does not fit every value/);
    expect(dayFirst.model.columns.x).toEqual({ kind: 'time', keys: ['2026-04-03', '2026-12-25'], grain: 'day' });

    const monthFirst = column(['03/04/2026', '12/25/2026']);
    expect(monthFirst.profile.time).toEqual({ format: 'MM/DD/YYYY', grain: 'day' });
    expect(monthFirst.model.columns.x).toEqual({ kind: 'time', keys: ['2026-03-04', '2026-12-25'], grain: 'day' });
  });

  it('does not pick a slash format when neither fits every value', () => {
    const { profile } = column(['25/12/2026', '12/25/2026']);
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping', usable: false });
    expect(profile.invalidSamples).toHaveLength(1);
  });

  it('keeps Q1 as an open choice between a date and a category', () => {
    const { model, profile } = column(['Q1', 'Q2', 'Q3']);
    expect(profile).toMatchObject({ type: 'string', role: null, status: 'needs-mapping', usable: false });
    expect(profile.alternatives?.[0]).toMatch(/category/);
    expect(profile.evidence.join(' ')).toMatch(/upstream normalization/);
    expect(codesOf(model)).toEqual(['ambiguous-date']);
  });

  it('lets a session mapping keep the original quarter labels', () => {
    const model = profileRows([{ q: 'Q1', sales: 10 }, { q: 'Q2', sales: 12 }], {}, { sessionMapping: { q: { role: 'dimension' } } });
    expect(field(model, 'q')).toMatchObject({ role: 'dimension', status: 'confirmed', source: 'session', usable: true });
    expect(model.columns.q).toEqual({ kind: 'dimension', values: ['Q1', 'Q2'] });
  });

  it('does not guess the unit of epoch integers in a time-named field', () => {
    const model = profileRows([{ created_at: 1772409600, n: 1 }, { created_at: 1772496000, n: 2 }]);
    expect(field(model, 'created_at')).toMatchObject({ type: 'number', role: null, status: 'needs-mapping', usable: false });
    expect(field(model, 'created_at').evidence.join(' ')).toMatch(/Epoch units .* are not guessed/);
    expect(model.columns.created_at).toBeUndefined();
  });

  it('treats the same integers under a neutral name as ordinary numbers', () => {
    const { profile } = column([1772409600, 1772496000], 'population');
    expect(profile).toMatchObject({ type: 'number', role: 'measure', status: 'inferred' });
  });

  it('needs a mapping for a date-time without an offset', () => {
    const { profile } = column(['2026-03-02 10:30', '2026-03-03T11:00:00']);
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping' });
    expect(profile.evidence[0]).toMatch(/without a UTC offset/);
  });
});

describe('row 3: a finite number or an unambiguous canonical numeric string', () => {
  it('reads finite numbers as an exact, non-additive measure', () => {
    const { model, profile } = column([35, 42.5, -3, 0.1]);
    expect(profile).toMatchObject({
      type: 'number', role: 'measure', status: 'inferred', source: 'inferred', usable: true,
      measure: { isRate: false, aggregation: 'none' },
    });
    expect(decimals(model, 'x')).toEqual(['35', '42.5', '-3', '0.1']);
  });

  it('reads canonical numeric strings, keeping their source precision', () => {
    const { model, profile } = column(['1234.50', '0', '-12']);
    expect(profile).toMatchObject({ type: 'number', role: 'measure', status: 'inferred' });
    expect(decimals(model, 'x')).toEqual(['1234.50', '0', '-12']);
  });

  it('accepts number primitives and canonical strings together as one lossless reading', () => {
    const { profile } = column([35, '42']);
    expect(profile).toMatchObject({ type: 'number', role: 'measure', status: 'inferred', usable: true });
  });

  it('lets plain numeric primitives outrank a name-based suggestion', () => {
    const model = profileRows([{ category: 3, month: 2026 }, { category: 4, month: 2027 }]);
    expect(field(model, 'category')).toMatchObject({ type: 'number', role: 'measure' });
    expect(field(model, 'month')).toMatchObject({ type: 'number', role: 'measure' });
  });

  it('never takes additivity from a field name', () => {
    const model = profileRows([{ total_revenue: 10, sum_of_sales: 5 }, { total_revenue: 20, sum_of_sales: 6 }]);
    expect(field(model, 'total_revenue').measure).toEqual({ isRate: false, aggregation: 'none' });
    expect(field(model, 'sum_of_sales').measure).toEqual({ isRate: false, aggregation: 'none' });
    expect(field(model, 'total_revenue').label).toBe('Total revenue');
  });

  it('takes aggregation "sum" only from a host declaration', () => {
    const rows = [{ revenue: 10 }, { revenue: 20 }];
    const declared = profileRows(rows, { fields: { revenue: { role: 'measure', type: 'number', aggregation: 'sum' } } });
    expect(field(declared, 'revenue').measure).toEqual({ isRate: false, aggregation: 'sum' });

    for (const extra of [
      { adapterHints: { revenue: { role: 'measure', aggregation: 'sum' } } },
      { sessionMapping: { revenue: { role: 'measure', aggregation: 'sum' } } },
    ] as const) {
      const hinted = profileRows(rows, {}, extra);
      expect(field(hinted, 'revenue').measure).toEqual({ isRate: false, aggregation: 'none' });
      expect(hinted.diagnostics).toContainEqual(expect.objectContaining({ code: 'aggregation-not-declared', field: 'revenue' }));
    }
  });

  it('does not accept NaN, infinities or non-canonical strings as numbers', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, '1e3', '+5', ' 7', '5.']) {
      const { profile } = column([1, bad, 3]);
      expect(profile.status, String(bad)).toBe('needs-mapping');
      expect(profile.usable, String(bad)).toBe(false);
    }
  });
});

describe('row 4: order_id, ZIP/postal code, leading-zero digit strings or UUID-shaped values', () => {
  it('recognizes identifier names ahead of numeric parsing', () => {
    const names = ['id', 'order_id', 'orderId', 'OrderID', 'customer-id', 'uuid', 'session_guid', 'userid', 'zip', 'zipcode', 'zip_code', 'postal_code', 'postalCode', 'postcode', 'invoice_number'];
    const model = profileRows([
      Object.fromEntries(names.map((name) => [name, 1001])),
      Object.fromEntries(names.map((name) => [name, 1002])),
    ]);
    for (const name of names) {
      expect(field(model, name), name).toMatchObject({ role: 'id', status: 'inferred', hidden: true, usable: false, type: 'number' });
      expect(model.columns[name], name).toBeUndefined();
    }
  });

  it('makes a numeric column with a reference-number name an identifier, never a measure', () => {
    const names = ['customer_no', 'invoice_num', 'emp_no', 'OrderNo', 'order_nr', 'ticketnumber', 'ticket_number', 'employee_code', 'employeeCode', 'code', 'sku', 'product_sku'];
    const model = profileRows([
      Object.fromEntries([...names.map((name) => [name, 4711]), ['amount', 10]]),
      Object.fromEntries([...names.map((name) => [name, 4712]), ['amount', 12]]),
    ]);
    for (const name of names) {
      expect(field(model, name), name).toMatchObject({ type: 'number', role: 'id', status: 'inferred', source: 'inferred', hidden: true, usable: false });
      expect(field(model, name).measure, name).toBeUndefined();
      expect(model.columns[name], name).toBeUndefined();
    }
    expect(field(model, 'customer_no').evidence[0]).toMatch(/reads as a code or reference number, and the values are numbers/);
    // With the identifiers out of the way, the one real measure is not in competition.
    expect(Object.keys(model.columns)).toEqual(['amount']);

    // Numbers stored as plain numeric strings are the same case.
    const asText = profileRows([{ employee_code: '1001', hours: 8 }, { employee_code: '1002', hours: 6 }]);
    expect(field(asText, 'employee_code')).toMatchObject({ role: 'id', hidden: true });
  });

  it('leaves a text column with such a name to its values', () => {
    const model = profileRows([
      { country_code: 'US', sku: 'SKU-1', invoice_number: 'INV-001', units: 5 },
      { country_code: 'DE', sku: 'SKU-2', invoice_number: 'INV-002', units: 7 },
    ]);
    for (const name of ['country_code', 'sku', 'invoice_number']) {
      expect(field(model, name), name).toMatchObject({ type: 'string', role: 'dimension', status: 'inferred', hidden: false, usable: true });
    }
    expect(model.columns.country_code).toEqual({ kind: 'dimension', values: ['US', 'DE'] });
  });

  it('does not hide count, amount or number_of_* columns', () => {
    const names = ['count', 'amount', 'number_of_orders', 'order_count', 'discount', 'num_orders', 'income'];
    const model = profileRows([
      Object.fromEntries(names.map((name) => [name, 3])),
      Object.fromEntries(names.map((name) => [name, 4])),
    ]);
    for (const name of names) expect(field(model, name), name).toMatchObject({ role: 'measure', hidden: false, usable: true });
  });

  it('still lets the host say a reference-number column is a measure', () => {
    const model = profileRows([{ item_no: 3 }, { item_no: 5 }], { fields: { item_no: { role: 'measure', type: 'number' } } });
    expect(field(model, 'item_no')).toMatchObject({ role: 'measure', source: 'host', hidden: false, usable: true });
  });

  it('does not mistake ordinary names for identifiers', () => {
    const names = ['paid', 'valid', 'bid', 'width', 'idle_hours', 'number_of_tickets', 'tickets'];
    const model = profileRows([
      Object.fromEntries(names.map((name) => [name, 1])),
      Object.fromEntries(names.map((name) => [name, 2])),
    ]);
    for (const name of names) expect(field(model, name), name).toMatchObject({ role: 'measure', hidden: false });
  });

  it('treats ZIP codes with leading zeros as identifiers, whatever the field is called', () => {
    const { model, profile } = column(['02134', '90210', '00501'], 'area');
    expect(profile).toMatchObject({ type: 'string', role: 'id', status: 'inferred', hidden: true, usable: false });
    expect(profile.evidence.join(' ')).toMatch(/Leading zeros take precedence over numeric parsing/);
    expect(model.columns.area).toBeUndefined();
  });

  it('treats UUID-shaped values as identifiers', () => {
    const { profile } = column(['123e4567-e89b-12d3-a456-426614174000', '123E4567-E89B-12D3-A456-426614174001'], 'ref');
    expect(profile).toMatchObject({ type: 'string', role: 'id', hidden: true, usable: false });
  });

  it('never makes an identifier from uniqueness alone', () => {
    const { profile } = column(Array.from({ length: 300 }, (_, index) => 5000 + index), 'tickets');
    expect(profile.counts.distinct).toBe(300);
    expect(profile).toMatchObject({ role: 'measure', hidden: false, usable: true });
  });

  it('lets the host use an identifier-looking field as a measure', () => {
    const model = profileRows([{ order_number: 3 }, { order_number: 5 }], { fields: { order_number: { role: 'measure', type: 'number' } } });
    expect(field(model, 'order_number')).toMatchObject({ role: 'measure', status: 'confirmed', source: 'host', hidden: false, usable: true });
  });
});

describe('row 5: currency codes or $, € and formatted amounts', () => {
  it('labels a currency only from a validated ISO 4217 unit', () => {
    const rows = [{ amount: 10 }, { amount: 12.5 }];
    const usd = profileRows(rows, { fields: { amount: { role: 'measure', type: 'number', unit: 'USD' } } });
    expect(field(usd, 'amount').measure).toEqual({ unit: 'USD', currency: 'USD', isRate: false, aggregation: 'none' });

    for (const unit of ['$', 'usd', 'tickets', 'XYZ', 'US$']) {
      const other = profileRows(rows, { fields: { amount: { role: 'measure', type: 'number', unit } } });
      expect(field(other, 'amount').measure, unit).toEqual({ unit, isRate: false, aggregation: 'none' });
    }
  });

  it('treats a formatted amount as a hint, not a number', () => {
    for (const values of [['1,234', '950'], ['$1,234', '$950'], ['€5', '€7.50'], ['1.234,56 €', '10,00 €'], ['USD 1,234.50', 'USD 20']]) {
      const { model, profile } = column(values, 'amount');
      expect(profile, values[0]).toMatchObject({ type: 'string', role: null, status: 'needs-mapping', usable: false, hidden: false });
      expect(profile.alternatives?.length, values[0]).toBeGreaterThan(0);
      expect(model.columns.amount, values[0]).toBeUndefined();
      expect(codesOf(model), values[0]).toEqual(['formatted-number']);
    }
  });

  it('says whether the written currency is a symbol or a valid code', () => {
    expect(column(['$1,234', '$950']).profile.evidence.join(' ')).toMatch(/"\$" is a symbol, not a validated currency/);
    expect(column(['USD 1,234.50', 'USD 20']).profile.evidence.join(' ')).toMatch(/USD is an ISO 4217 code/);
  });

  it('needs a mapping for mixed currency strings', () => {
    const { model, profile } = column(['$100', '€90', '$40'], 'amount');
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping', usable: false });
    expect(profile.evidence[0]).toBe('Formatted amounts in more than one currency ($ and €).');
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'mixed-currency', field: 'amount' }));
    expect(model.view.kind).toBe('picker');
  });

  it('does not read a product code such as "LOT 500" as an amount', () => {
    const { profile } = column(['LOT 500', 'LOT 501'], 'batch');
    expect(profile).toMatchObject({ type: 'string', role: 'dimension', status: 'inferred' });
  });
});

describe('row 6: explicit percent strings such as 2.5%, or decimals such as 0.025', () => {
  it('reads a column of percent strings as a rate in percent', () => {
    const { model, profile } = column(['2.5%', '3%', '-0.5%'], 'conversion');
    expect(profile).toMatchObject({
      type: 'number', role: 'measure', status: 'inferred', usable: true,
      measure: { unit: '%', isRate: true, percentScale: 'percent', aggregation: 'none' },
    });
    expect(decimals(model, 'conversion')).toEqual(['2.5', '3', '-0.5']);
  });

  it('treats a bare decimal as an ordinary number until the host declares a rate', () => {
    const { profile } = column([0.025, 0.02], 'conversion');
    expect(profile.measure).toEqual({ isRate: false, aggregation: 'none' });
  });

  it('normalizes a declared fraction rate to percent units', () => {
    const model = profileRows([{ value: 0.02 }, { value: 0.025 }, { value: '0.5' }], {
      fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } },
    });
    expect(field(model, 'value')).toMatchObject({
      status: 'confirmed', source: 'host',
      measure: { unit: '%', isRate: true, percentScale: 'fraction', aggregation: 'none' },
    });
    expect(decimals(model, 'value')).toEqual(['2', '2.5', '50']);
    expect(field(model, 'value').measure?.currency).toBeUndefined();
  });

  it('keeps a declared percent rate in percent units', () => {
    const model = profileRows([{ value: 2 }, { value: 2.5 }, { value: '3%' }], {
      fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'percent' } },
    });
    expect(decimals(model, 'value')).toEqual(['2', '2.5', '3']);
  });

  it('rejects a percent string under a declared fraction scale', () => {
    const model = profileRows([{ value: 0.02 }, { value: '2.5%' }], {
      fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } },
    });
    expect(field(model, 'value')).toMatchObject({ status: 'needs-mapping', usable: false });
    expect(codesOf(model)).toContain('declaration-conflict');
  });

  it('needs a mapping when percent strings are mixed with plain numbers', () => {
    const { profile } = column(['2.5%', 3, '4%']);
    expect(profile).toMatchObject({ role: null, status: 'needs-mapping', usable: false, counts: { valid: 2, invalid: 1 } });
    expect(profile.evidence[0]).toBe('Mixed values: expected percent strings, but 1 of 3 values is something else (row 2).');
    expect(profile.invalidSamples).toEqual([{ row: 1, value: '3' }]);

    const mostlyNumbers = column([2.5, 3, '4%']);
    expect(mostlyNumbers.profile.evidence[0]).toBe('Mixed values: expected plain numbers, but 1 of 3 values is something else (row 3).');
  });

  it('respects a unit that only reads as a rate, and warns that it does not declare one', () => {
    const rows = [{ share: 2 }, { share: 2.5 }];
    const summed = profileRows(rows, { fields: { share: { role: 'measure', type: 'number', unit: 'percent', aggregation: 'sum' } } });
    // The schema ties rates to the unit "%", so the declaration stands as written.
    expect(field(summed, 'share')).toMatchObject({
      role: 'measure', status: 'confirmed', source: 'host', usable: true,
      measure: { unit: 'percent', isRate: false, aggregation: 'sum' },
    });
    expect(summed.diagnostics).toEqual([expect.objectContaining({
      code: 'unit-looks-like-rate', severity: 'warning', field: 'share', path: '/fields/share/unit',
    })]);
    const message = summed.diagnostics[0]?.message ?? '';
    expect(message).toContain('"share" has the unit "percent"');
    expect(message).toContain('its aggregation "sum" lets the values be totalled');
    expect(message).toContain('unit "%" and percentScale "percent" or "fraction"');
    expect(summed.dataset.fields?.share).toEqual({ role: 'measure', type: 'number', unit: 'percent', aggregation: 'sum' });

    for (const unit of ['pct', 'Percentage', 'per cent', 'percentage points']) {
      const model = profileRows(rows, { fields: { share: { role: 'measure', type: 'number', unit } } });
      expect(field(model, 'share').measure, unit).toEqual({ unit, isRate: false, aggregation: 'none' });
      expect(codesOf(model), unit).toEqual(['unit-looks-like-rate']);
      expect(model.diagnostics[0]?.message, unit).not.toContain('aggregation');
    }
    for (const spec of [{ unit: '%', percentScale: 'percent' }, { unit: 'USD' }, { unit: 'tickets' }, { unit: 'percentile' }] as const) {
      const model = profileRows(rows, { fields: { share: { role: 'measure', type: 'number', ...spec } } });
      expect(codesOf(model), spec.unit).toEqual([]);
    }
  });

  it('asks for the scale when a hint gives a rate without one', () => {
    const model = profileRows([{ value: 0.02 }, { value: 0.025 }], {}, { adapterHints: { value: { role: 'measure', unit: '%' } } });
    expect(field(model, 'value')).toMatchObject({ role: null, status: 'needs-mapping', source: 'adapter' });
    expect(field(model, 'value').alternatives).toHaveLength(2);
    expect(codesOf(model)).toEqual(['rate-scale-missing']);
  });
});

describe('row 7: repeated text or booleans', () => {
  it('reads text as a category', () => {
    const { model, profile } = column(['West', 'East', 'West'], 'region');
    expect(profile).toMatchObject({ type: 'string', role: 'dimension', status: 'inferred', usable: true, hidden: false });
    expect(profile.counts).toEqual({ valid: 3, missing: 0, invalid: 0, distinct: 2 });
    expect(model.columns.region).toEqual({ kind: 'dimension', values: ['West', 'East', 'West'] });
  });

  it('reads booleans as a flag whose values become "true" and "false"', () => {
    const { model, profile } = column([true, false, true], 'escalated');
    expect(profile).toMatchObject({ type: 'boolean', role: 'dimension', status: 'inferred', usable: true });
    expect(model.columns.escalated).toEqual({ kind: 'dimension', values: ['true', 'false', 'true'] });
  });

  it('hides likely email addresses and gives them no role', () => {
    const byValue = column(['ada@example.com', 'bob@example.org'], 'contact');
    expect(byValue.profile).toMatchObject({ role: null, hidden: true, usable: false, status: 'inferred' });
    expect(byValue.model.columns.contact).toBeUndefined();

    const model = profileRows([{ email: 'x', phone: 5551234, ssn: '1', first_name: 'Ada', apiKey: 'k' }]);
    for (const name of ['email', 'phone', 'ssn', 'first_name', 'apiKey']) {
      expect(field(model, name), name).toMatchObject({ role: null, hidden: true, usable: false });
    }
  });

  it('hides long free text', () => {
    const note = 'The customer called twice about the delayed shipment and asked for a refund.';
    const { profile } = column([note, `${note} Again.`, `${note} Third time.`], 'notes');
    expect(profile).toMatchObject({ role: null, hidden: true, usable: false });
    expect(profile.evidence[0]).toMatch(/Long free text/);
  });

  it('hides a high-cardinality personal name but keeps a short list of accounts', () => {
    const many = column(Array.from({ length: 40 }, (_, index) => `Person ${index}`), 'customer_name');
    expect(many.profile).toMatchObject({ role: null, hidden: true, usable: false });

    const few = column(['Acme', 'Globex', 'Initech'], 'customer_name');
    expect(few.profile).toMatchObject({ role: 'dimension', hidden: false, usable: true });
  });

  it('treats a host declaration as clearance for a sensitive-looking field', () => {
    const model = profileRows([{ email: 'a@b.co', n: 1 }, { email: 'c@d.io', n: 2 }], { fields: { email: { role: 'dimension', type: 'string' } } });
    expect(field(model, 'email')).toMatchObject({ role: 'dimension', hidden: false, usable: true, status: 'confirmed' });
  });

  it('keeps an ignored field out of the columns, and hidden when it looks sensitive', () => {
    const model = profileRows([{ email: 'a@b.co', memo: 'x', n: 1 }, { email: 'c@d.io', memo: 'y', n: 2 }], {
      fields: { email: { role: 'ignore' }, memo: { role: 'ignore' } },
    });
    expect(field(model, 'email')).toMatchObject({ role: 'ignore', hidden: true, usable: false, status: 'confirmed' });
    expect(field(model, 'memo')).toMatchObject({ role: 'ignore', hidden: false, usable: false, status: 'confirmed' });
    expect(Object.keys(model.columns)).toEqual(['n']);
  });
});

describe('row 8: nulls, blanks, mixed types, duplicate keys or a later schema change', () => {
  it('keeps missing values missing and in position', () => {
    const model = profileRows([
      { date: '2026-03-02', tickets: 35, queue: 'A' },
      { date: '2026-03-09', tickets: null, queue: '' },
      { date: '2026-03-16', queue: '   ' },
      { date: '2026-03-23', tickets: '  ', queue: 'B' },
      { date: null, tickets: 42, queue: 'A' },
    ]);
    expect(decimals(model, 'tickets')).toEqual(['35', null, null, null, '42']);
    expect(field(model, 'tickets')).toMatchObject({ role: 'measure', usable: true, counts: { valid: 2, missing: 3, invalid: 0, distinct: 2 } });
    expect(model.columns.queue).toEqual({ kind: 'dimension', values: ['A', null, null, 'B', 'A'] });
    expect(field(model, 'queue').counts).toEqual({ valid: 3, missing: 2, invalid: 0, distinct: 2 });
    expect(model.columns.date).toEqual({ kind: 'time', keys: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', null], grain: 'day' });
    expect(model.rowCount).toBe(5);
    expect(model.refs).toHaveLength(5);
  });

  it('gives empty and all-null fields no role', () => {
    const model = profileRows([{ a: null, b: '', c: undefined, n: 1 }, { a: null, b: '  ', n: 2 }]);
    for (const name of ['a', 'b', 'c']) {
      expect(field(model, name), name).toMatchObject({
        type: 'empty', role: null, usable: false, hidden: false, status: 'inferred', source: 'inferred',
        counts: { valid: 0, missing: 2, invalid: 0, distinct: 0 },
      });
      expect(model.columns[name], name).toBeUndefined();
    }
    expect(model.diagnostics).toEqual([]);
  });

  it('gives a declared but empty field no role and says so', () => {
    const model = profileRows([{ revenue: null, n: 1 }], { fields: { revenue: { role: 'measure', type: 'number' } } });
    expect(field(model, 'revenue')).toMatchObject({ type: 'empty', role: null, usable: false, source: 'host' });
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'empty-field', field: 'revenue', severity: 'warning' }));
  });

  it('needs a mapping for mixed types and shows where they are', () => {
    const { model, profile } = column([35, 'n/a', 42, true, 17], 'tickets');
    expect(profile).toMatchObject({
      type: 'mixed', role: null, status: 'needs-mapping', source: 'inferred', usable: false,
      counts: { valid: 3, missing: 0, invalid: 2, distinct: 5 },
    });
    expect(profile.invalidSamples).toEqual([{ row: 1, value: 'n/a' }, { row: 3, value: 'true' }]);
    expect(model.columns.tickets).toBeUndefined();
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'mixed-types', field: 'tickets', severity: 'warning' }));
  });

  it('needs a mapping for numeric strings with a placeholder, and reports at most five positions', () => {
    const { profile } = column(['35', '-', '42', '-', '-', '17', '-', '-', '-', '8', '9', '10', '11', '12'], 'tickets');
    expect(profile).toMatchObject({ type: 'mixed', status: 'needs-mapping', counts: { valid: 8, invalid: 6 } });
    expect(profile.invalidSamples).toHaveLength(5);
    expect(profile.invalidSamples?.[0]).toEqual({ row: 1, value: '-' });
  });

  it('reports values that are not flat', () => {
    const { profile } = column([{ nested: 1 }, [1, 2], new Date(Date.UTC(2026, 2, 2))], 'payload');
    expect(profile).toMatchObject({ type: 'mixed', role: null, status: 'needs-mapping', counts: { valid: 0, invalid: 3 } });
    expect(profile.invalidSamples?.map((sample) => sample.value)).toEqual(['[object]', '[array]', 'Date(2026-03-02T00:00:00.000Z)']);
  });

  it('marks a numeric field that later becomes mixed, with a diagnostic naming it', () => {
    const before = profileRows([{ date: '2026-03-02', tickets: 35 }, { date: '2026-03-09', tickets: 42 }]);
    expect(field(before, 'tickets')).toMatchObject({ type: 'number', role: 'measure', status: 'inferred', usable: true });
    expect(before.columns.tickets).toBeDefined();
    expect(before.diagnostics).toEqual([]);

    // The same view after replace(): one value is now text.
    const after = profileRows([{ date: '2026-03-02', tickets: 35 }, { date: '2026-03-09', tickets: 'pending' }]);
    expect(field(after, 'tickets')).toMatchObject({ type: 'mixed', role: null, status: 'needs-mapping', usable: false });
    expect(field(after, 'tickets').invalidSamples).toEqual([{ row: 1, value: 'pending' }]);
    expect(after.columns.tickets).toBeUndefined();
    expect(after.diagnostics).toEqual([expect.objectContaining({ code: 'mixed-types', field: 'tickets' })]);
    expect(after.diagnostics[0]?.message).toContain('"tickets"');
    expect(after.view.kind).toBe('picker');
    // The untouched field is still recognized.
    expect(field(after, 'date')).toMatchObject({ role: 'time', usable: true });
  });

  it('reports a schema change against a host declaration as a conflict', () => {
    const dataset = { fields: { tickets: { role: 'measure', type: 'number', unit: 'tickets' } } } as const;
    const before = profileRows([{ tickets: 35 }, { tickets: 42 }], dataset);
    expect(field(before, 'tickets')).toMatchObject({ status: 'confirmed', usable: true });

    const after = profileRows([{ tickets: 35 }, { tickets: '1,042' }], dataset);
    expect(field(after, 'tickets')).toMatchObject({ role: null, status: 'needs-mapping', source: 'host', usable: false });
    expect(field(after, 'tickets').invalidSamples).toEqual([{ row: 1, value: '1,042' }]);
    expect(after.columns.tickets).toBeUndefined();
    expect(after.diagnostics).toContainEqual(expect.objectContaining({
      code: 'declaration-conflict', severity: 'error', field: 'tickets', path: '/fields/tickets',
    }));
    // The contradicted declaration is not in force.
    expect(after.dataset.fields).toBeUndefined();
  });
});

describe('decision algorithm', () => {
  it('validates the suggested reading against every row, not just the sample', () => {
    const count = 10_000;
    const rows = Array.from({ length: count }, (_, index) => ({ n: index, tickets: index % 97 as unknown }));
    // Not one of the 256 evenly spaced sample rows: only full validation can see it.
    const hidden = 4321;
    const step = (count - 1) / (PROFILE_SAMPLE_SIZE - 1);
    const sampled = new Set(Array.from({ length: PROFILE_SAMPLE_SIZE }, (_, index) => Math.round(index * step)));
    expect(sampled.has(hidden)).toBe(false);
    (rows[hidden] as { tickets: unknown }).tickets = 'n/a';

    const model = profileRows(rows);
    expect(field(model, 'tickets')).toMatchObject({
      type: 'mixed', role: null, status: 'needs-mapping', usable: false,
      counts: { valid: count - 1, invalid: 1, missing: 0 },
    });
    expect(field(model, 'tickets').invalidSamples).toEqual([{ row: hidden, value: 'n/a' }]);
    expect(model.columns.tickets).toBeUndefined();
    expect(field(model, 'n')).toMatchObject({ role: 'measure', usable: true });
  });

  it('still recognizes a sparse field whose sampled rows are all missing', () => {
    const count = 2000;
    const rows: Record<string, unknown>[] = Array.from({ length: count }, (_, index) => ({ n: index }));
    for (const row of [3, 4, 5]) (rows[row] as Record<string, unknown>).score = row * 1.5;
    const model = profileRows(rows);
    expect(field(model, 'score')).toMatchObject({ type: 'number', role: 'measure', usable: true, counts: { valid: 3, missing: count - 3 } });
  });

  it('classifies confirmed, inferred and needs-mapping', () => {
    const model = profileRows(
      [{ month: '2026-02', region: 'West', when: '03/04/2026' }, { month: '2026-03', region: 'East', when: '05/06/2026' }],
      { fields: { month: { role: 'time', type: 'date', format: 'YYYY-MM' } } },
    );
    expect(field(model, 'month')).toMatchObject({ status: 'confirmed', source: 'host' });
    expect(field(model, 'region')).toMatchObject({ status: 'inferred', source: 'inferred' });
    expect(field(model, 'when')).toMatchObject({ status: 'needs-mapping', source: 'inferred' });
  });

  it('gives every field plain-English evidence and a sentence-case label', () => {
    const model = profileRows([{ net_revenue: 1, openTickets: 2, order_id: 3, MRR: 4, 'Region Name': 'West' }]);
    expect(Object.fromEntries(model.fieldOrder.map((name) => [name, field(model, name).label]))).toEqual({
      net_revenue: 'Net revenue', openTickets: 'Open tickets', order_id: 'Order ID', MRR: 'MRR', 'Region Name': 'Region name',
    });
    for (const name of model.fieldOrder) {
      expect(field(model, name).evidence.length, name).toBeGreaterThan(0);
      for (const line of field(model, name).evidence) expect(line, name).toMatch(/^[A-Z0-9"].*[.]$/);
    }
  });

  it('honours a hinted type when no role is given', () => {
    // Year labels on a category axis look numeric; the adapter knows they are labels.
    const rows = [{ category: '2024', value: 10 }, { category: '2025', value: 12 }];
    const plain = profileRows(rows);
    expect(field(plain, 'category')).toMatchObject({ role: 'measure', source: 'inferred' });

    const hinted = profileRows(rows, {}, { adapterHints: { category: { type: 'string', label: 'Year' } } });
    expect(field(hinted, 'category')).toMatchObject({ type: 'string', role: 'dimension', status: 'confirmed', source: 'adapter', label: 'Year' });
    expect(hinted.columns.category).toEqual({ kind: 'dimension', values: ['2024', '2025'] });

    const dated = profileRows([{ d: '03/04/2026' }, { d: '05/06/2026' }], {}, { sessionMapping: { d: { format: 'MM/DD/YYYY' } } });
    expect(field(dated, 'd')).toMatchObject({ role: 'time', source: 'session', time: { format: 'MM/DD/YYYY', grain: 'day' } });
  });

  it('does not change its input and gives the same model for the same input', () => {
    const freeze = <T>(value: T): T => {
      if (typeof value === 'object' && value !== null) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
      return value;
    };
    const rows = freeze([
      { month: '2026-02', region: 'West', revenue: 70000, ccy: 'USD' },
      { month: '2026-03', region: 'West', revenue: 50000, ccy: 'USD' },
    ]);
    const dataset = freeze({
      fields: { revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum', currencyField: 'ccy' } },
      rowKey: ['month', 'region'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-02': '70000' } },
    } as const);
    const first = profileRows(rows, dataset as never);
    const second = profileRows(rows, dataset as never);
    expect(second).toEqual(first);
    expect(first.dataset).toEqual(dataset);
    expect(first.view.kind).toBe('grouped-table');
  });

  it('treats a very long string as text without examining it', () => {
    const long = `${'9'.repeat(400)}@${'.'.repeat(400)}`;
    const { profile } = column([long, long], 'blob');
    expect(profile).toMatchObject({ role: null, hidden: true });
    expect(profile.evidence[0]).toMatch(/Long free text/);
  });

  it('copes with field names that collide with object internals', () => {
    const model = profileRows([
      { constructor: 'a', toString: 1, ['__proto__']: 'p' },
      { constructor: 'b', toString: 2 },
    ].map((row) => Object.assign(Object.create(null) as Record<string, unknown>, row)));
    expect(field(model, 'constructor')).toMatchObject({ role: 'dimension', usable: true });
    expect(field(model, 'toString')).toMatchObject({ role: 'measure', usable: true });
    expect(model.columns.constructor).toEqual({ kind: 'dimension', values: ['a', 'b'] });
  });
});

describe('host declarations checked against the data', () => {
  it('confirms a declared time format and keeps the declared grain', () => {
    const model = profileRows([{ d: '03/04/2026' }, { d: '05/06/2026' }], { fields: { d: { role: 'time', type: 'date', format: 'DD/MM/YYYY' } } });
    expect(field(model, 'd')).toMatchObject({ type: 'date', role: 'time', status: 'confirmed', source: 'host', time: { format: 'DD/MM/YYYY', grain: 'day' } });
    expect(model.columns.d).toEqual({ kind: 'time', keys: ['2026-04-03', '2026-06-05'], grain: 'day' });
  });

  it('rejects a declared format that does not parse', () => {
    const model = profileRows([{ d: '2026-02' }, { d: '2026-02-14' }, { d: 'March' }], { fields: { d: { role: 'time', type: 'date', format: 'YYYY-MM' } } });
    expect(field(model, 'd')).toMatchObject({ role: null, status: 'needs-mapping', source: 'host', usable: false, counts: { valid: 1, invalid: 2 } });
    expect(field(model, 'd').invalidSamples).toEqual([{ row: 1, value: '2026-02-14' }, { row: 2, value: 'March' }]);
    expect(model.columns.d).toBeUndefined();
    const conflict = model.diagnostics.find((diagnostic) => diagnostic.code === 'declaration-conflict');
    expect(conflict).toMatchObject({ severity: 'error', field: 'd', path: '/fields/d' });
    expect(conflict?.message).toContain('"d"');
  });

  it('rejects a declared number whose values are not numeric', () => {
    const model = profileRows([{ revenue: '70,000' }, { revenue: 50000 }], { fields: { revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' } } });
    expect(field(model, 'revenue')).toMatchObject({ role: null, status: 'needs-mapping', usable: false });
    expect(field(model, 'revenue').measure).toBeUndefined();
    expect(field(model, 'revenue').invalidSamples).toEqual([{ row: 0, value: '70,000' }]);
    expect(codesOf(model)).toEqual(['declaration-conflict']);
  });

  it('rejects a declared type that the values contradict', () => {
    const model = profileRows([{ region: 'West' }, { region: 7 }], { fields: { region: { role: 'dimension', type: 'string' } } });
    expect(field(model, 'region')).toMatchObject({ status: 'needs-mapping', usable: false });
    expect(codesOf(model)).toEqual(['declaration-conflict']);
  });

  it('reads the format from the values when a time role comes without one', () => {
    const iso = profileRows([{ d: '2026-03-02' }], { fields: { d: { role: 'time', type: 'date' } } });
    expect(field(iso, 'd')).toMatchObject({ status: 'confirmed', source: 'host', time: { format: 'YYYY-MM-DD', grain: 'day' } });

    const ambiguous = profileRows([{ d: '03/04/2026' }], { fields: { d: { role: 'time', type: 'date' } } });
    expect(field(ambiguous, 'd')).toMatchObject({ status: 'needs-mapping', source: 'host', usable: false });
    expect(ambiguous.diagnostics).toContainEqual(expect.objectContaining({ code: 'ambiguous-date', severity: 'error', field: 'd' }));
  });

  it('keeps a declared identifier hidden and out of the columns', () => {
    const model = profileRows([{ account: 'A-1', n: 1 }, { account: 'A-2', n: 2 }], { fields: { account: { role: 'id' } } });
    expect(field(model, 'account')).toMatchObject({ role: 'id', status: 'confirmed', source: 'host', hidden: true, usable: false });
    expect(model.columns.account).toBeUndefined();
  });
});

describe('the label axis of a chart', () => {
  const labelled = (labels: unknown[]) => profileChart(labels.map((category, index) => ({ category, value: index + 1 })));

  it('never reads labels as quantities, identifiers or sensitive values', () => {
    for (const labels of [['2024', '2025'], ['01', '02'], ['Q1', 'Q2'], ['ada@example.com', 'bob@example.com'], [1, 2], ['2026-03-02 10:30', '2026-03-03 10:30']]) {
      const model = labelled(labels);
      expect(field(model, 'category'), String(labels[0])).toMatchObject({ role: 'dimension', status: 'inferred', source: 'inferred', usable: true, hidden: false });
      expect(model.columns.category, String(labels[0])).toEqual({ kind: 'dimension', values: labels.map(String) });
      expect(model.diagnostics, String(labels[0])).toEqual([]);
      expect(model.view).toMatchObject({ kind: 'host', category: 'category', measure: 'value' });
    }
  });

  it('reads labels as time only when one format fits every label', () => {
    const months = labelled(['2026-02', '2026-03']);
    expect(field(months, 'category')).toMatchObject({ type: 'date', role: 'time', status: 'inferred', time: { format: 'YYYY-MM', grain: 'month' } });
    expect(months.view).toMatchObject({ kind: 'host', time: 'category', measure: 'value' });

    const dayFirst = labelled(['25/12/2026', '03/04/2026']);
    expect(field(dayFirst, 'category').time).toEqual({ format: 'DD/MM/YYYY', grain: 'day' });

    const ambiguous = labelled(['03/04/2026', '05/06/2026']);
    expect(field(ambiguous, 'category')).toMatchObject({ role: 'dimension', status: 'inferred', usable: true });
    expect(field(ambiguous, 'category').evidence.join(' ')).toMatch(/read as both DD\/MM\/YYYY and MM\/DD\/YYYY/);

    const mixed = labelled(['2026-02', 'Total']);
    expect(field(mixed, 'category')).toMatchObject({ role: 'dimension', usable: true });
  });

  it('does not apply to rows that merely use the same field names', () => {
    const model = profileRows([{ category: '2024', value: 10 }, { category: '2025', value: 12 }]);
    expect(field(model, 'category')).toMatchObject({ role: 'measure' });
  });

  it('still lets the viewer or the host say otherwise', () => {
    const session = profileChart([{ category: '2024', value: 1 }, { category: '2025', value: 2 }], {}, {
      adapterHints: { category: { label: 'Year' }, value: { role: 'measure' } },
      sessionMapping: { category: { role: 'ignore' } },
    });
    expect(field(session, 'category')).toMatchObject({ role: 'ignore', source: 'session', label: 'Year' });
  });
});

describe('labels: the host, then the adapter, then the field name', () => {
  const rows = [
    { category: '2026-02', series: 'West', value: 70000 },
    { category: '2026-02', series: 'East', value: 50000 },
  ];

  it('names a chart series field as the host declares it', () => {
    const model = profileChart(rows, {
      fields: {
        series: { role: 'dimension', type: 'string', label: 'Plant' },
        value: { role: 'measure', type: 'number', label: 'Output' },
      },
    }, { adapterHints: { category: { label: 'Month' }, series: { role: 'dimension', label: 'Series' }, value: { role: 'measure', label: 'Value' } } });
    expect(field(model, 'series')).toMatchObject({ label: 'Plant', source: 'host' });
    expect(field(model, 'value')).toMatchObject({ label: 'Output', source: 'host' });
    // No host label: the adapter's axis title.
    expect(field(model, 'category').label).toBe('Month');
    // The label is part of the declaration in force, so an exported mapping keeps it.
    expect(model.dataset.fields?.series).toEqual({ role: 'dimension', type: 'string', label: 'Plant' });
    expect(model.diagnostics).toEqual([]);
  });

  it('falls back to the adapter label and then to the field name in sentence case', () => {
    const hinted = profileChart(rows, { fields: { series: { role: 'dimension' } } }, { adapterHints: { series: { role: 'dimension', label: 'Series' } } });
    expect(field(hinted, 'series').label).toBe('Series');
    expect(field(hinted, 'category').label).toBe('Category');

    const plain = profileRows([{ net_revenue: 1 }], { fields: { net_revenue: { role: 'measure', label: '   ' } } });
    expect(field(plain, 'net_revenue').label).toBe('Net revenue');
  });

  it('uses the host label for rows as well, in the first view', () => {
    const model = profileRows(
      [{ dept: 'Ops', hc: 12 }, { dept: 'Sales', hc: 9 }],
      { fields: { dept: { role: 'dimension', label: 'Department' }, hc: { role: 'measure', type: 'number', unit: 'people', label: 'Headcount' } } },
    );
    expect(field(model, 'dept').label).toBe('Department');
    expect(field(model, 'hc').label).toBe('Headcount');
    expect(model.view).toMatchObject({ kind: 'bar', category: 'dept', measure: 'hc' });
    expect(model.view.reason).toBe('One category (Department), one measure (Headcount) and one observation per category for 2 categories.');
  });

  it('does not take a display name from a session mapping', () => {
    const model = profileRows([{ hc: 12 }], {}, { sessionMapping: { hc: { role: 'measure', label: 'Renamed' } } });
    expect(field(model, 'hc')).toMatchObject({ label: 'Hc', source: 'session' });
  });

  it('covers a host label on an absent field with the existing warning', () => {
    const model = profileRows([{ hc: 12 }], { fields: { team: { role: 'dimension', label: 'Team' } } });
    expect(model.fields.team).toBeUndefined();
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'declared-field-absent', severity: 'warning', field: 'team' })]);
  });
});

describe('aliases: other names a viewer may use, from the host only', () => {
  const rows = [{ ar_over60_usd: 1200, region: 'West' }, { ar_over60_usd: 900, region: 'East' }];

  it('copies the host aliases onto the profile and keeps them in the declaration in force', () => {
    const declared = {
      fields: {
        ar_over60_usd: {
          role: 'measure', type: 'number', unit: 'USD', aggregation: 'balance',
          label: 'Overdue receivables', aliases: ['overdue receivables', 'AR over 60'],
        },
      },
    } as const;
    const model = profileRows(rows, declared as never);
    expect(field(model, 'ar_over60_usd').aliases).toEqual(['overdue receivables', 'AR over 60']);
    expect(model.dataset.fields?.ar_over60_usd).toEqual(declared.fields.ar_over60_usd);
    // The profile and the declaration in force hold their own copies.
    expect(field(model, 'ar_over60_usd').aliases).not.toBe(declared.fields.ar_over60_usd.aliases);
    expect(model.dataset.fields?.ar_over60_usd?.aliases).not.toBe(declared.fields.ar_over60_usd.aliases);
    expect(model.diagnostics).toEqual([]);
  });

  it('never uses an alias for display', () => {
    const labelled = profileRows(rows, { fields: { ar_over60_usd: { role: 'measure', label: 'Overdue receivables', aliases: ['AR 60+'] } } });
    expect(field(labelled, 'ar_over60_usd').label).toBe('Overdue receivables');

    const unlabelled = profileRows(rows, { fields: { ar_over60_usd: { role: 'measure', aliases: ['overdue receivables'] } } });
    expect(field(unlabelled, 'ar_over60_usd').label).toBe('Ar over60 usd');
    expect(unlabelled.view.reason).not.toContain('overdue receivables');
  });

  it('leaves aliases off a field the host did not give any', () => {
    const model = profileRows(rows, { fields: { ar_over60_usd: { role: 'measure', aliases: [] }, region: { role: 'dimension' } } });
    for (const name of ['ar_over60_usd', 'region']) expect('aliases' in field(model, name), name).toBe(false);
    expect('aliases' in field(profileRows(rows), 'region')).toBe(false);
  });

  it('takes aliases only from the host, not from chart metadata or a session mapping', () => {
    const smuggled = { role: 'measure', aliases: ['made up'] } as never;
    const model = profileRows(rows, {}, { adapterHints: { ar_over60_usd: smuggled }, sessionMapping: { region: { role: 'dimension', aliases: ['x'] } as never } });
    expect(field(model, 'ar_over60_usd').aliases).toBeUndefined();
    expect(field(model, 'region').aliases).toBeUndefined();
  });

  it('keeps the aliases of a field whose declaration the data contradicts, so a question can still name it', () => {
    const model = profileRows([{ ar: '1,200' }, { ar: 900 }], { fields: { ar: { role: 'measure', type: 'number', aliases: ['receivables'] } } });
    expect(field(model, 'ar')).toMatchObject({ status: 'needs-mapping', aliases: ['receivables'] });
    expect(model.dataset.fields).toBeUndefined();
  });
});

describe('additive: false: a dimension whose values are never added together, from the host only', () => {
  // Spend by department under two scenarios: Budget and Actual are versions of the same figures.
  const rows = [
    { department: 'Operations', scenario: 'Budget', spend: 1284000 },
    { department: 'Operations', scenario: 'Actual', spend: 1350000 },
    { department: 'Facilities', scenario: 'Budget', spend: 962500 },
    { department: 'Facilities', scenario: 'Actual', spend: 1005500 },
  ];

  it('marks the declared dimension on its profile and keeps the declaration in force', () => {
    const declared = {
      fields: {
        scenario: { role: 'dimension', additive: false },
        spend: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      },
    } as const;
    const model = profileRows(rows, declared as never);
    expect(field(model, 'scenario')).toMatchObject({ role: 'dimension', usable: true, source: 'host', additive: false });
    expect(field(model, 'scenario').evidence.join(' ')).toMatch(/never added together/);
    expect(model.dataset.fields?.scenario).toEqual(declared.fields.scenario);
    // It is still an ordinary dimension column: a slice can hold it and a comparison can use it.
    expect(model.columns.scenario).toEqual({ kind: 'dimension', values: ['Budget', 'Actual', 'Budget', 'Actual'] });
    expect(model.diagnostics).toEqual([]);
  });

  it('leaves the property off every other field', () => {
    const model = profileRows(rows, {
      fields: { scenario: { role: 'dimension', additive: false }, department: { role: 'dimension', additive: true }, spend: { role: 'measure' } },
    });
    for (const name of ['department', 'spend']) expect('additive' in field(model, name), name).toBe(false);
    for (const name of ['department', 'scenario', 'spend']) expect('additive' in field(profileRows(rows), name), name).toBe(false);
  });

  it('takes it only from the host: chart metadata and a session mapping can neither set nor clear it', () => {
    const smuggled = { role: 'dimension', additive: false } as never;
    const hinted = profileRows(rows, {}, { adapterHints: { scenario: smuggled }, sessionMapping: { department: smuggled } });
    expect(field(hinted, 'scenario').additive).toBeUndefined();
    expect(field(hinted, 'department').additive).toBeUndefined();

    const cleared = { role: 'dimension', additive: true } as never;
    const declared = profileRows(rows, { fields: { scenario: { role: 'dimension', additive: false } } }, {
      adapterHints: { scenario: cleared },
      sessionMapping: { scenario: cleared },
    });
    expect(field(declared, 'scenario').additive).toBe(false);
  });

  it('does not mark a field that is not a usable dimension', () => {
    // Declared a dimension, but the data contradicts the declared type: nothing usable to mark.
    const contradicted = profileRows([{ scenario: 1, spend: 2 }, { scenario: 'Actual', spend: 3 }], {
      fields: { scenario: { role: 'dimension', type: 'number', additive: false } },
    });
    expect(field(contradicted, 'scenario').usable).toBe(false);
    expect(field(contradicted, 'scenario').additive).toBeUndefined();
    const empty = profileRows([{ scenario: null, spend: 2 }, { scenario: '', spend: 3 }], {
      fields: { scenario: { role: 'dimension', additive: false } },
    });
    expect(field(empty, 'scenario').additive).toBeUndefined();
  });
});

describe('balance: a stock at a point in time, declared by the host', () => {
  const rows = [{ site: 'North', headcount: 40 }, { site: 'South', headcount: 55 }];

  it('passes a declared balance through to the measure', () => {
    const model = profileRows(rows, { fields: { headcount: { role: 'measure', type: 'number', unit: 'people', aggregation: 'balance' } } });
    expect(field(model, 'headcount')).toMatchObject({
      role: 'measure', status: 'confirmed', source: 'host', usable: true,
      measure: { unit: 'people', isRate: false, aggregation: 'balance' },
    });
    expect(field(model, 'headcount').evidence).toContain('Declared a balance: values may be added across groups at one date, never across dates.');
    expect(model.dataset.fields?.headcount?.aggregation).toBe('balance');
    expect(model.diagnostics).toEqual([]);
  });

  it('never takes a balance from chart metadata, a session mapping or a field name', () => {
    for (const extra of [
      { adapterHints: { headcount: { role: 'measure', aggregation: 'balance' } } },
      { sessionMapping: { headcount: { role: 'measure', aggregation: 'balance' } } },
    ] as const) {
      const model = profileRows(rows, {}, extra);
      expect(field(model, 'headcount').measure).toEqual({ isRate: false, aggregation: 'none' });
      expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'aggregation-not-declared', severity: 'warning', field: 'headcount' })]);
      expect(model.diagnostics[0]?.message).toContain('The "balance" hint was ignored');
    }
    const named = profileRows([{ site: 'North', closing_balance: 40 }, { site: 'South', closing_balance: 55 }]);
    expect(field(named, 'closing_balance').measure).toEqual({ isRate: false, aggregation: 'none' });
  });

  it('does not let a rate be a balance', () => {
    // The schema forbids this for "%"; the unit may also come from chart metadata.
    const model = profileRows([{ site: 'North', value: 2 }, { site: 'South', value: 3 }],
      { fields: { value: { role: 'measure', type: 'number', aggregation: 'balance' } } },
      { adapterHints: { value: { role: 'measure', unit: '%', percentScale: 'percent' } } });
    expect(field(model, 'value').measure).toEqual({ unit: '%', isRate: true, percentScale: 'percent', aggregation: 'none' });
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'rate-not-additive', severity: 'warning', field: 'value' })]);
    expect(model.diagnostics[0]?.message).toContain('The declared aggregation "balance" was not applied');
  });

  it('warns about a unit that reads as a rate on a balance as well', () => {
    const model = profileRows([{ site: 'North', value: 2 }], { fields: { value: { role: 'measure', type: 'number', unit: 'pct', aggregation: 'balance' } } });
    expect(field(model, 'value').measure).toEqual({ unit: 'pct', isRate: false, aggregation: 'balance' });
    expect(model.diagnostics[0]).toMatchObject({ code: 'unit-looks-like-rate' });
    expect(model.diagnostics[0]?.message).toContain('its aggregation "balance" lets the values be totalled');
  });
});

describe('precedence: host > adapter > session > inference', () => {
  const rows = [{ category: '2026-02', value: 10 }, { category: '2026-03', value: 12 }];

  it('uses inference when nobody says anything', () => {
    const model = profileChart(rows, {}, {});
    expect(field(model, 'category')).toMatchObject({ role: 'time', status: 'inferred', source: 'inferred' });
    expect(field(model, 'value')).toMatchObject({ role: 'measure', status: 'inferred', source: 'inferred' });
  });

  it('lets a session mapping refine an inferred role', () => {
    const model = profileChart(rows, {}, { sessionMapping: { category: { role: 'dimension' } } });
    expect(field(model, 'category')).toMatchObject({ role: 'dimension', status: 'confirmed', source: 'session' });
    expect(model.columns.category).toEqual({ kind: 'dimension', values: ['2026-02', '2026-03'] });
  });

  it('puts adapter metadata ahead of a session mapping that contradicts it', () => {
    const model = profileChart(rows, {}, {
      adapterHints: { category: { role: 'dimension', label: 'Month' }, value: { role: 'measure' } },
      sessionMapping: { category: { role: 'time', format: 'YYYY-MM' }, value: { role: 'ignore' } },
    });
    expect(field(model, 'category')).toMatchObject({ role: 'dimension', source: 'adapter', label: 'Month' });
    expect(field(model, 'value')).toMatchObject({ role: 'measure', source: 'adapter' });
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'session-mapping-ignored', severity: 'info', field: 'category' }));
  });

  it('lets a session mapping add what adapter metadata leaves open', () => {
    const model = profileChart([{ category: 'Jan', value: 2 }, { category: 'Feb', value: 2.5 }], {}, {
      adapterHints: { value: { role: 'measure', label: 'Conversion' } },
      sessionMapping: { value: { unit: '%', percentScale: 'percent' } },
    });
    expect(field(model, 'value')).toMatchObject({
      role: 'measure', source: 'adapter', label: 'Conversion',
      measure: { unit: '%', isRate: true, percentScale: 'percent', aggregation: 'none' },
    });
    expect(model.diagnostics).toEqual([]);
  });

  it('puts a host declaration ahead of adapter metadata', () => {
    const model = profileChart(rows, { fields: { category: { role: 'time', type: 'date', format: 'YYYY-MM' } } }, {
      adapterHints: { category: { role: 'dimension', label: 'Month' }, value: { role: 'measure' } },
    });
    expect(field(model, 'category')).toMatchObject({ role: 'time', status: 'confirmed', source: 'host', label: 'Month' });
    expect(model.columns.category).toEqual({ kind: 'time', keys: ['2026-02', '2026-03'], grain: 'month' });
  });

  it('never lets a session mapping change a host-declared field, and reports the attempt', () => {
    const model = profileChart(rows, { fields: { value: { role: 'measure', type: 'number', unit: 'USD' } } }, {
      adapterHints: { value: { role: 'measure' } },
      sessionMapping: { value: { role: 'ignore' } },
    });
    expect(field(model, 'value')).toMatchObject({ role: 'measure', status: 'confirmed', source: 'host', usable: true });
    const ignored = model.diagnostics.find((diagnostic) => diagnostic.code === 'session-mapping-ignored');
    expect(ignored).toMatchObject({ severity: 'warning', field: 'value' });
    expect(ignored?.message).toMatch(/host update/);
  });

  it('lets adapter metadata fill in what a host declaration leaves open', () => {
    const model = profileChart(rows, { fields: { value: { role: 'measure', type: 'number' } } }, {
      adapterHints: { value: { role: 'measure', unit: '%', percentScale: 'percent', label: 'Conversion' } },
    });
    expect(field(model, 'value')).toMatchObject({ source: 'host', label: 'Conversion', measure: { unit: '%', isRate: true, percentScale: 'percent' } });
  });

  it('reports an adapter hint or session mapping that the data contradicts without calling it a host conflict', () => {
    const adapter = profileChart([{ category: 'Jan', value: 'n/a' }, { category: 'Feb', value: 2 }], {}, { adapterHints: { value: { role: 'measure' } } });
    expect(field(adapter, 'value')).toMatchObject({ role: null, status: 'needs-mapping', source: 'adapter', usable: false });
    expect(codesOf(adapter)).toEqual(['adapter-hint-conflict']);

    const session = profileRows([{ region: 'West' }, { region: 'East' }], {}, { sessionMapping: { region: { role: 'measure' } } });
    expect(field(session, 'region')).toMatchObject({ role: null, status: 'needs-mapping', source: 'session', usable: false });
    expect(codesOf(session)).toEqual(['session-mapping-conflict']);
  });

  it('reads the standard chart fields with adapter hints', () => {
    const model = profileChart([
      { category: 'Feb', series: 'West', value: 70000 }, { category: 'Feb', series: 'East', value: 50000 },
      { category: 'Mar', series: 'West', value: 50000 }, { category: 'Mar', series: 'East', value: null },
    ]);
    expect(model.origin).toBe('chart');
    expect(field(model, 'category')).toMatchObject({ role: 'dimension', status: 'inferred', source: 'inferred', label: 'Month' });
    expect(field(model, 'series')).toMatchObject({ role: 'dimension', source: 'adapter', label: 'Region' });
    expect(field(model, 'value')).toMatchObject({ role: 'measure', source: 'adapter', label: 'Revenue', counts: { valid: 3, missing: 1 } });
    expect(decimals(model, 'value')).toEqual(['70000', '50000', '50000', null]);
    expect(model.refs[3]).toMatchObject({ kind: 'point', row: 3, series: 'East', category: 'Mar' });
  });
});
