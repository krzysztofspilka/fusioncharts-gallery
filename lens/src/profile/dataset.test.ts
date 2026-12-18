/** The host declaration in force: row key, periods, partition and currency fields checked against the data. */
import { describe, expect, it } from 'vitest';
import type { DatasetOptions } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, codesOf, profileChart, profileRows } from './__fixtures__/helpers';

const withDataset = (patch: DatasetOptions): DatasetOptions => ({ ...REVENUE_DATASET, ...patch });

describe('row key', () => {
  it('is null when none is declared', () => {
    expect(profileRows(REVENUE_ROWS).rowKey).toBeNull();
  });

  it('is unique over the whole snapshot for the fixture', () => {
    expect(profileRows(REVENUE_ROWS, REVENUE_DATASET).rowKey).toEqual({ fields: ['month', 'region'], unique: true });
  });

  it('reports duplicate row keys and never merges or drops the rows', () => {
    const rows = [...REVENUE_ROWS, { month: '2026-03', region: 'East', revenue: 1000 }];
    const model = profileRows(rows, REVENUE_DATASET);
    expect(model.rowKey).toEqual({ fields: ['month', 'region'], unique: false });
    const duplicate = model.diagnostics.find((diagnostic) => diagnostic.code === 'duplicate-row-key');
    expect(duplicate).toMatchObject({ severity: 'error', path: '/rowKey' });
    expect(duplicate?.message).toContain('(month, region)');
    expect(duplicate?.message).toContain('1 row repeats an earlier key, first at rows 4 and 5');
    // What the operations do about it: three tools are not offered and summary withholds its total.
    expect(duplicate?.message).toContain('comparison, ranking and contribution are not offered, and a summary gives no total');
    expect(model.rowCount).toBe(5);
    expect(model.columns.region).toEqual({ kind: 'dimension', values: ['West', 'East', 'West', 'East', 'East'] });
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toBe('The declared row key (Month and Region) repeats, so the rows are not one observation each.');
  });

  it('finds a duplicate anywhere in a large snapshot, not only in the sample', () => {
    const rows = Array.from({ length: 5000 }, (_, index) => ({ key: `k${index}`, n: index }));
    rows.push({ key: 'k1234', n: -1 });
    const model = profileRows(rows, { rowKey: ['key'] });
    expect(model.rowKey).toEqual({ fields: ['key'], unique: false });
    expect(model.diagnostics.find((diagnostic) => diagnostic.code === 'duplicate-row-key')?.message).toContain('rows 1,235 and 5,001');
  });

  it('treats a missing key part as a value, so two rows without it collide', () => {
    const model = profileRows([{ k: 'a', n: 1 }, { k: null, n: 2 }, { k: '', n: 3 }], { rowKey: ['k'] });
    expect(model.rowKey?.unique).toBe(false);
  });

  it('does not confuse composite keys that join to the same text', () => {
    const model = profileRows([{ a: 'x|', b: 'y', n: 1 }, { a: 'x', b: '|y', n: 2 }], { rowKey: ['a', 'b'] });
    expect(model.rowKey?.unique).toBe(true);
  });

  it('reports a declared key whose field has disappeared', () => {
    const model = profileRows(REVENUE_ROWS.map(({ month, revenue }) => ({ month, revenue })), { rowKey: ['month', 'region'] });
    expect(model.rowKey).toEqual({ fields: ['month', 'region'], unique: false });
    expect(model.dataset.rowKey).toBeUndefined();
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'unknown-field', severity: 'error', field: 'region', path: '/rowKey/1' }));
  });
});

describe('a balance with more than one row for the same row key and date', () => {
  const fields = {
    as_of: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
    warehouse: { role: 'dimension', type: 'string' },
    on_hand: { role: 'measure', type: 'number', unit: 'cases', aggregation: 'balance' },
  } as const;
  const rows = [
    { as_of: '2026-11-02', warehouse: 'Leeds', on_hand: 480 },
    { as_of: '2026-11-02', warehouse: 'Derby', on_hand: 310 },
    { as_of: '2026-11-16', warehouse: 'Leeds', on_hand: 455 },
    { as_of: '2026-11-16', warehouse: 'Derby', on_hand: 330 },
  ];
  const balanceIssue = (model: ReturnType<typeof profileRows>) => model.diagnostics.find((diagnostic) => diagnostic.code === 'duplicate-balance-observation');

  it('says nothing when each key has one row per date', () => {
    const model = profileRows(rows, { fields, rowKey: ['as_of', 'warehouse'] });
    expect(model.rowKey).toEqual({ fields: ['as_of', 'warehouse'], unique: true });
    expect(model.diagnostics).toEqual([]);
  });

  it('is reported like a duplicate key, naming the measure and the rows', () => {
    const model = profileRows([...rows, { as_of: '2026-11-16', warehouse: 'Derby', on_hand: 12 }], { fields, rowKey: ['as_of', 'warehouse'] });
    expect(model.rowKey?.unique).toBe(false);
    expect(codesOf(model)).toEqual(['duplicate-row-key', 'duplicate-balance-observation']);
    expect(balanceIssue(model)).toMatchObject({ severity: 'error', field: 'on_hand', path: '/rowKey' });
    expect(balanceIssue(model)?.message).toBe(
      '"on_hand" is declared a balance, and 1 row repeats the same row key (as_of, warehouse), first at rows 4 and 5. ' +
      'A balance is one value per key at one date, so these rows would be counted twice when groups are added up. ' +
      'Rows are never merged or dropped: supply one row per key and date.',
    );
    // Nothing was merged or dropped, and no chart is offered.
    expect(model.rowCount).toBe(5);
    expect(model.view.kind).toBe('picker');
  });

  it('adds the date to a row key that does not include it', () => {
    // The key names the warehouse only; the date is the one time field.
    const model = profileRows([...rows, { as_of: '2026-11-16', warehouse: 'Derby', on_hand: 12 }], { fields, rowKey: ['warehouse'] });
    expect(balanceIssue(model)?.message).toContain('the same row key (warehouse) and date ("as_of"), first at rows 4 and 5');

    // Two dates for one warehouse are two observations of the balance, not a repeat of it.
    const twoDates = profileRows(rows, { fields, rowKey: ['warehouse'] });
    expect(balanceIssue(twoDates)).toBeUndefined();
    expect(codesOf(twoDates)).toEqual(['duplicate-row-key']);
  });

  it('does not count a repeated key whose balance is missing', () => {
    const model = profileRows([...rows, { as_of: '2026-11-16', warehouse: 'Derby', on_hand: null }], { fields, rowKey: ['as_of', 'warehouse'] });
    expect(codesOf(model)).toEqual(['duplicate-row-key']);
  });

  it('is not raised for a flow or without a declared row key', () => {
    const repeated = [...rows, { as_of: '2026-11-16', warehouse: 'Derby', on_hand: 12 }];
    const flow = profileRows(repeated, { fields: { ...fields, on_hand: { role: 'measure', type: 'number', aggregation: 'sum' } }, rowKey: ['as_of', 'warehouse'] });
    expect(codesOf(flow)).toEqual(['duplicate-row-key']);
    // Without a key, two rows for one warehouse and date may be two bins: nothing says they are one.
    expect(profileRows(repeated, { fields }).diagnostics).toEqual([]);
  });
});

describe('fields', () => {
  it('reports a declared field that is not in the data and leaves it out of the declaration in force', () => {
    const model = profileRows(REVENUE_ROWS, { fields: { ...REVENUE_DATASET.fields, churn: { role: 'measure', type: 'number' } } });
    expect(model.fields.churn).toBeUndefined();
    expect(model.dataset.fields).toEqual(REVENUE_DATASET.fields);
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'declared-field-absent', severity: 'warning', field: 'churn', path: '/fields/churn' })]);
  });

  it('ignores hints and mappings for fields that are not in the data', () => {
    const model = profileRows(REVENUE_ROWS, {}, { adapterHints: { other: { role: 'measure' } }, sessionMapping: { gone: { role: 'ignore' } } });
    expect(model.fieldOrder).toEqual(['month', 'region', 'revenue']);
    expect(model.diagnostics).toEqual([]);
  });
});

describe('periods', () => {
  it('drops periods on a field that is not a usable time column', () => {
    const rows = REVENUE_ROWS.map((row, index) => ({ ...row, month: index === 0 ? 'Feb 2026' : row.month }));
    const model = profileRows(rows, REVENUE_DATASET);
    expect(model.fields.month).toMatchObject({ status: 'needs-mapping', usable: false });
    expect(model.dataset.periods).toBeUndefined();
    expect(model.dataset.partition).toBeUndefined();
    expect(model.dataset.fields).toEqual({ region: REVENUE_DATASET.fields?.region, revenue: REVENUE_DATASET.fields?.revenue });
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'declaration-conflict', field: 'month' }));
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'periods-conflict', severity: 'error', field: 'month', tool: 'contribution', path: '/periods/field' }));
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'partition-conflict', severity: 'error', tool: 'contribution', path: '/partition' }));
    expect(model.view.kind).toBe('picker');
  });

  it('drops periods at a grain finer than the data', () => {
    const model = profileRows(REVENUE_ROWS, withDataset({ periods: { field: 'month', grain: 'day', complete: ['2026-02-01'] }, partition: undefined }));
    expect(model.dataset.periods).toBeUndefined();
    const conflict = model.diagnostics.find((diagnostic) => diagnostic.code === 'periods-conflict');
    expect(conflict).toMatchObject({ severity: 'error', field: 'month', tool: 'compare', path: '/periods/grain' });
    expect(conflict?.message).toMatch(/holds months, which cannot be split into the declared "day" periods/);
  });

  it('keeps month periods on a day-grain field', () => {
    const model = profileRows(
      [{ day: '2026-02-14', n: 1 }, { day: '2026-03-02', n: 2 }],
      { periods: { field: 'day', grain: 'month', complete: ['2026-02'] } },
    );
    expect(model.dataset.periods).toEqual({ field: 'day', grain: 'month', complete: ['2026-02'] });
    expect(model.diagnostics).toEqual([]);
  });

  it('drops an attested period that is not a real calendar period', () => {
    const model = profileRows(
      [{ day: '2026-02-14', n: 1 }, { day: '2026-03-02', n: 2 }],
      { periods: { field: 'day', grain: 'day', complete: ['2026-02-14', '2026-02-31'] } },
    );
    expect(model.dataset.periods?.complete).toEqual(['2026-02-14']);
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'invalid-period', severity: 'error', path: '/periods/complete/1' })]);
  });

  it('drops periods with an invalid time zone or an unknown field', () => {
    const zone = profileRows(REVENUE_ROWS, { periods: { field: 'month', grain: 'month', timeZone: 'Mars/Olympus', complete: [] } });
    expect(zone.dataset.periods).toBeUndefined();
    expect(codesOf(zone)).toEqual(['invalid-time-zone']);

    const unknown = profileRows(REVENUE_ROWS, { periods: { field: 'week', grain: 'month', complete: [] } });
    expect(unknown.dataset.periods).toBeUndefined();
    expect(unknown.diagnostics).toEqual([expect.objectContaining({ code: 'unknown-field', path: '/periods/field', field: 'week', tool: 'compare' })]);
  });
});

describe('partition', () => {
  it('drops a partition whose measure is not declared additive', () => {
    const model = profileRows(REVENUE_ROWS, withDataset({
      fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', type: 'number', unit: 'USD' } },
    }));
    expect(model.dataset.partition).toBeUndefined();
    expect(model.dataset.periods).toEqual(REVENUE_DATASET.periods);
    const conflict = model.diagnostics.find((diagnostic) => diagnostic.code === 'partition-conflict');
    expect(conflict).toMatchObject({ severity: 'error', field: 'revenue', tool: 'contribution', path: '/partition/measure' });
    expect(conflict?.message).toMatch(/not declared additive/);
    expect(model.view.kind).toBe('picker');
  });

  it('keeps a partition on a balance: only "none" makes it a conflict', () => {
    const balance = withDataset({
      fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'balance' } },
    });
    const model = profileRows(REVENUE_ROWS, balance);
    expect(model.dataset).toEqual(balance);
    expect(model.fields.revenue?.measure).toEqual({ unit: 'USD', currency: 'USD', isRate: false, aggregation: 'balance' });
    expect(model.diagnostics).toEqual([]);
    expect(model.view).toMatchObject({ kind: 'grouped-table', time: 'month', category: 'region', measure: 'revenue' });

    const none = profileRows(REVENUE_ROWS, withDataset({
      fields: { ...REVENUE_DATASET.fields, revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'none' } },
    }));
    expect(none.dataset.partition).toBeUndefined();
    expect(none.diagnostics.find((diagnostic) => diagnostic.code === 'partition-conflict')?.message).toContain('aggregation: "sum" or "balance"');
  });

  it('drops a partition on a dimension declared not additive: versions of the same figures are not the parts of a total', () => {
    const model = profileRows(REVENUE_ROWS, withDataset({
      fields: { ...REVENUE_DATASET.fields, region: { role: 'dimension', type: 'string', additive: false } },
    }));
    expect(model.fields.region?.additive).toBe(false);
    expect(model.dataset.partition).toBeUndefined();
    expect(model.dataset.periods).toEqual(REVENUE_DATASET.periods);
    const conflict = model.diagnostics.find((diagnostic) => diagnostic.code === 'partition-conflict');
    expect(conflict).toMatchObject({ severity: 'error', field: 'region', tool: 'contribution', path: '/partition/field' });
    expect(conflict?.message).toMatch(/declared "additive": false/);
    expect(conflict?.message).toMatch(/cannot be the parts of a total/);
    // The same partition on an ordinary dimension stays in force.
    expect(profileRows(REVENUE_ROWS, REVENUE_DATASET).dataset.partition).toEqual(REVENUE_DATASET.partition);
  });

  it('drops a partition on a rate', () => {
    const model = profileRows(
      [{ month: '2026-02', region: 'West', rate: 0.02 }, { month: '2026-03', region: 'West', rate: 0.03 }],
      {
        fields: { rate: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } },
        periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
        partition: { field: 'region', measure: 'rate', exclusive: true, exhaustive: true },
      },
    );
    expect(model.dataset.partition).toBeUndefined();
    expect(model.diagnostics.find((diagnostic) => diagnostic.code === 'partition-conflict')?.message).toMatch(/is a rate, and rates are never summed/);
  });

  it('drops a partition on a field that is not a dimension', () => {
    const model = profileRows(REVENUE_ROWS, withDataset({
      fields: { ...REVENUE_DATASET.fields, region: { role: 'id' } },
      rowKey: undefined,
    }));
    expect(model.dataset.partition).toBeUndefined();
    expect(model.diagnostics).toContainEqual(expect.objectContaining({
      code: 'partition-conflict', severity: 'error', field: 'region', tool: 'contribution', path: '/partition/field',
    }));
  });

  it('keeps valid control totals and drops ones at the wrong grain', () => {
    const model = profileRows(REVENUE_ROWS, withDataset({
      partition: {
        field: 'region', measure: 'revenue', exclusive: true, exhaustive: true,
        controlTotals: { '2026-02': '120000', '2026-03': '110000.00', '2026-03-15': '5' },
      },
    }));
    expect(model.dataset.partition?.controlTotals).toEqual({ '2026-02': '120000', '2026-03': '110000.00' });
    expect(model.diagnostics).toEqual([expect.objectContaining({
      code: 'control-total-conflict', severity: 'error', tool: 'contribution', path: '/partition/controlTotals/2026-03-15',
    })]);
    expect(model.view.kind).toBe('grouped-table');
  });
});

describe('currency field', () => {
  const dataset: DatasetOptions = {
    fields: {
      amount: { role: 'measure', type: 'number', unit: 'USD', currencyField: 'ccy' },
      ccy: { role: 'ignore' },
    },
  };

  it('exposes the named field as a dimension column even when it has no other role', () => {
    const model = profileRows([{ item: 'A', amount: 10, ccy: 'USD' }, { item: 'B', amount: 12, ccy: 'USD' }, { item: 'C', amount: null, ccy: null }], dataset);
    expect(model.fields.ccy).toMatchObject({ role: 'ignore', usable: false });
    expect(model.columns.ccy).toEqual({ kind: 'dimension', values: ['USD', 'USD', null] });
    expect(model.fields.amount).toMatchObject({ usable: true, measure: { unit: 'USD', currency: 'USD' } });
    expect(model.dataset.fields?.amount?.currencyField).toBe('ccy');
    expect(model.diagnostics).toEqual([]);
    expect(model.view).toMatchObject({ kind: 'bar', category: 'item', measure: 'amount' });
  });

  it('reports rows whose code contradicts the declared unit', () => {
    const model = profileRows([{ item: 'A', amount: 10, ccy: 'USD' }, { item: 'B', amount: 12, ccy: 'EUR' }], dataset);
    expect(codesOf(model)).toEqual(['mixed-currency', 'currency-mismatch']);
    expect(model.diagnostics[1]).toMatchObject({ severity: 'error', field: 'amount', path: '/fields/amount/unit' });
    expect(model.view.kind).toBe('picker');
  });

  it('reports values without a code and codes that are not ISO 4217', () => {
    const model = profileRows(
      [{ item: 'A', amount: 10, ccy: 'Dollars' }, { item: 'B', amount: 12, ccy: null }],
      { fields: { amount: { role: 'measure', type: 'number', currencyField: 'ccy' } } },
    );
    expect(codesOf(model)).toEqual(['invalid-currency-code', 'missing-currency-code']);
    expect(model.view).toMatchObject({ kind: 'picker', reason: '1 value of Amount has no currency code.' });
  });

  it('reports a currency field that is not in the data', () => {
    const model = profileRows([{ item: 'A', amount: 10 }, { item: 'B', amount: 12 }], dataset);
    expect(model.diagnostics).toContainEqual(expect.objectContaining({
      code: 'unknown-field', severity: 'error', field: 'amount', path: '/fields/amount/currencyField',
    }));
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toMatch(/cannot be verified/);
  });
});

describe('an inferred currency column', () => {
  const SALES = [
    { country: 'US', currency: 'USD', sales: 100 },
    { country: 'DE', currency: 'EUR', sales: 80 },
    { country: 'JP', currency: 'JPY', sales: 9000 },
  ];
  const inferredNote = (model: ReturnType<typeof profileRows>) => model.diagnostics.find((diagnostic) => diagnostic.code === 'inferred-currency-field');

  it('is recognized without any declaration and keeps three currencies apart', () => {
    const model = profileRows(SALES);
    expect(model.inferredCurrencyField).toBe('currency');
    // Still an ordinary dimension column, for filtering to one currency.
    expect(model.fields.currency).toMatchObject({ type: 'string', role: 'dimension', status: 'inferred', source: 'inferred', usable: true, hidden: false });
    expect(model.columns.currency).toEqual({ kind: 'dimension', values: ['USD', 'EUR', 'JPY'] });
    expect(model.fields.currency?.evidence.join(' ')).toMatch(/Every value is an ISO 4217 currency code\. Read as the currency of "sales"/);
    expect(model.fields.sales).toMatchObject({ role: 'measure', usable: true });
    expect(model.fields.sales?.measure).toEqual({ isRate: false, aggregation: 'none' });

    expect(codesOf(model)).toEqual(['inferred-currency-field', 'mixed-currency']);
    expect(inferredNote(model)).toMatchObject({ severity: 'info', field: 'currency' });
    expect(inferredNote(model)?.message).toContain('Declare it as "currencyField" to confirm that');
    expect(model.diagnostics[1]).toMatchObject({ severity: 'warning', field: 'sales' });
    expect(model.diagnostics[1]?.message).toContain('3 currencies (EUR, JPY and USD)');

    // The first view does not chart values in three currencies side by side.
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toBe('Sales is recorded in 3 currencies (EUR, JPY and USD).');
    expect(model.view.unlock).toBe(
      'Filter to one currency, or supply values converted to one currency, to see a chart. ' +
      'If Currency is not the currency of Sales, declare it with the role "dimension".',
    );
  });

  it('is not a competing category when every row is in one currency', () => {
    const model = profileRows(SALES.map((row) => ({ ...row, currency: 'USD' })));
    expect(model.inferredCurrencyField).toBe('currency');
    expect(codesOf(model)).toEqual(['inferred-currency-field']);
    expect(model.view).toMatchObject({ kind: 'bar', category: 'country', measure: 'sales' });
  });

  it('sets nothing when two columns hold currency codes, and asks which one to declare', () => {
    const rows = SALES.map((row) => ({ ...row, settlement: 'USD' }));
    const model = profileRows(rows);
    expect(model.inferredCurrencyField).toBeUndefined();
    expect('inferredCurrencyField' in model).toBe(false);
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'ambiguous-currency-field', severity: 'warning' })]);
    expect(model.diagnostics[0]?.message).toBe(
      '"currency" and "settlement" all hold ISO 4217 currency codes, so none of them is used to keep currencies apart. ' +
      'Declare the one that holds the currency of "sales" as its "currencyField".',
    );
    expect(model.columns.currency?.kind).toBe('dimension');
    expect(model.columns.settlement?.kind).toBe('dimension');
    expect(model.view).toEqual({
      kind: 'picker',
      reason: '2 fields hold currency codes (Currency and Settlement), so the currency of Sales is not known.',
      unlock: 'Declare one of them as the currencyField of Sales to see a chart.',
    });

    // Declaring one settles it: the declared field verifies the rows and nothing is inferred.
    const declared = profileRows(rows, { fields: { sales: { role: 'measure', type: 'number', currencyField: 'settlement' } } });
    expect(declared.inferredCurrencyField).toBeUndefined();
    expect(codesOf(declared)).toEqual([]);
  });

  it('is not inferred for a column that a measure already names as its currencyField', () => {
    const model = profileRows(SALES, { fields: { sales: { role: 'measure', type: 'number', currencyField: 'currency' } } });
    expect(model.inferredCurrencyField).toBeUndefined();
    expect(codesOf(model)).toEqual(['mixed-currency']);
    expect(model.view.reason).toBe('Sales is recorded in 3 currencies (EUR, JPY and USD).');
    expect(model.view.unlock).toBe('Filter to one currency, or supply values converted to one currency, to see a chart.');
  });

  it('needs a measure without a currency field of its own', () => {
    const rows = [
      { region: 'West', ccy: 'USD', billing: 'USD', sales: 100, cost: 60 },
      { region: 'East', ccy: 'EUR', billing: 'USD', sales: 80, cost: 50 },
    ];
    const both = profileRows(rows, { fields: {
      sales: { role: 'measure', type: 'number', currencyField: 'ccy' },
      cost: { role: 'measure', type: 'number', currencyField: 'ccy' },
    } });
    // "billing" is the only unnamed currency column, but no measure is left for it to apply to.
    expect(both.inferredCurrencyField).toBeUndefined();
    expect(codesOf(both)).not.toContain('inferred-currency-field');

    const one = profileRows(rows, { fields: { sales: { role: 'measure', type: 'number', currencyField: 'ccy' } } });
    expect(one.inferredCurrencyField).toBe('billing');
    expect(inferredNote(one)?.message).toContain('read as the currency of "cost"');
  });

  it('does not apply to a rate or to a measure whose declared unit is not money', () => {
    const rows = [{ market: 'US', currency: 'USD', value: 2 }, { market: 'DE', currency: 'EUR', value: 3 }];
    for (const spec of [{ unit: '%', percentScale: 'percent' }, { unit: 'tickets' }] as const) {
      const model = profileRows(rows, { fields: { value: { role: 'measure', type: 'number', ...spec } } });
      expect(model.inferredCurrencyField, spec.unit).toBeUndefined();
      expect(model.diagnostics, spec.unit).toEqual([]);
    }
    const percentStrings = profileRows([{ market: 'US', currency: 'USD', rate: '2%' }, { market: 'DE', currency: 'EUR', rate: '3%' }]);
    expect(percentStrings.inferredCurrencyField).toBeUndefined();
    // No measure at all: nothing to keep apart.
    expect(profileRows([{ market: 'US', currency: 'USD' }, { market: 'DE', currency: 'EUR' }]).inferredCurrencyField).toBeUndefined();
  });

  it('warns, rather than errors, when the inferred codes contradict a declared currency unit', () => {
    const model = profileRows(SALES, { fields: { sales: { role: 'measure', type: 'number', unit: 'USD' } } });
    expect(model.inferredCurrencyField).toBe('currency');
    expect(model.diagnostics.filter((diagnostic) => diagnostic.severity === 'error')).toEqual([]);
    expect(model.diagnostics).toContainEqual(expect.objectContaining({ code: 'currency-mismatch', severity: 'warning', field: 'sales' }));
  });

  it('yields to a host declaration or a session mapping of the column itself', () => {
    const host = profileRows(SALES, { fields: { currency: { role: 'dimension', type: 'string' } } });
    expect(host.inferredCurrencyField).toBeUndefined();
    expect(host.diagnostics).toEqual([]);
    expect(host.fields.currency).toMatchObject({ role: 'dimension', source: 'host' });

    const session = profileRows(SALES, {}, { sessionMapping: { currency: { role: 'dimension' } } });
    expect(session.inferredCurrencyField).toBeUndefined();
    expect(session.diagnostics).toEqual([]);
  });

  it('requires every value in the column to be a code, over every row', () => {
    const withText = profileRows([...SALES, { country: 'FR', currency: 'n/a', sales: 70 }]);
    expect(withText.inferredCurrencyField).toBeUndefined();
    expect(withText.diagnostics).toEqual([]);

    // One label outside the 256 sampled rows is enough to rule the column out.
    const rows = Array.from({ length: 2000 }, (_, index) => ({ day: index, currency: index === 1234 ? 'West' : 'USD', sales: index }));
    const large = profileRows(rows);
    expect(large.fields.currency).toMatchObject({ role: 'dimension', usable: true });
    expect(large.inferredCurrencyField).toBeUndefined();
  });

  it('reads upper-case codes under any name, and lower-case codes only when the name says currency', () => {
    const rows = (name: string, codes: [string, string]) => codes.map((code, index) => ({ item: `i${index}`, [name]: code, sales: index + 1 }));
    expect(profileRows(rows('unit_of_account', ['USD', 'EUR'])).inferredCurrencyField).toBe('unit_of_account');
    expect(profileRows(rows('billing_currency', ['usd', 'eur'])).inferredCurrencyField).toBe('billing_currency');
    expect(profileRows(rows('segment', ['all', 'top'])).inferredCurrencyField).toBeUndefined();
    expect(profileRows(rows('segment', ['Web', 'App'])).inferredCurrencyField).toBeUndefined();
  });

  it('reports a value without a code', () => {
    const model = profileRows([...SALES.map((row) => ({ ...row, currency: 'USD' })), { country: 'FR', currency: null, sales: 70 }]);
    expect(model.inferredCurrencyField).toBe('currency');
    expect(codesOf(model)).toEqual(['inferred-currency-field', 'missing-currency-code']);
    expect(model.view).toMatchObject({ kind: 'picker', reason: '1 value of Sales has no currency code.' });
  });

  it('applies to the label axis of a chart, which stays the chart\'s category', () => {
    const model = profileChart([{ category: 'USD', value: 100 }, { category: 'EUR', value: 80 }]);
    expect(model.inferredCurrencyField).toBe('category');
    expect(model.view).toMatchObject({ kind: 'host', category: 'category', measure: 'value' });
    expect(codesOf(model)).toEqual(['inferred-currency-field', 'mixed-currency']);

    // The host can say the axis is a plain category.
    const declared = profileChart([{ category: 'USD', value: 100 }, { category: 'EUR', value: 80 }], { fields: { category: { role: 'dimension' } } });
    expect(declared.inferredCurrencyField).toBeUndefined();
    expect(declared.diagnostics).toEqual([]);
  });
});

describe('an empty snapshot', () => {
  it('profiles nothing, puts no declaration in force and says so once', () => {
    const model = profileRows([], REVENUE_DATASET);
    expect(model).toMatchObject({ rowCount: 0, fieldOrder: [], fields: {}, columns: {}, refs: [] });
    // No column exists for any part of the declaration to rest on.
    expect(model.dataset).toEqual({});
    expect(model.rowKey).toEqual({ fields: ['month', 'region'], unique: true });
    expect(model.diagnostics).toEqual([expect.objectContaining({ code: 'no-rows', severity: 'info' })]);
    expect(model.view.kind).toBe('table');
  });
});
