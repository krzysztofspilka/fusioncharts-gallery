import { describe, expect, it } from 'vitest';
import type { DatasetOptions, Diagnostic } from '../types';
import { checkDatasetReferences, validateDataset } from './index';

const FIELDS = ['month', 'region', 'revenue'];

/** The spec's revenue-by-region declaration. */
function revenue(): Required<DatasetOptions> {
  return {
    fields: {
      month: { role: 'time', type: 'date', format: 'YYYY-MM' },
      region: { role: 'dimension', type: 'string' },
      revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['month', 'region'],
    periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
  };
}

const brief = (diagnostics: Diagnostic[]) =>
  diagnostics.map(({ code, severity, path, field, tool }) => ({
    code, severity, path, ...(field === undefined ? {} : { field }), ...(tool === undefined ? {} : { tool }),
  }));

describe('checkDatasetReferences: nothing to report', () => {
  it('passes the spec\'s revenue example against its own fields', () => {
    expect(checkDatasetReferences(revenue(), FIELDS)).toEqual([]);
  });

  it('passes the chart mapping against the adapter\'s field names', () => {
    const mapping: DatasetOptions = {
      fields: {
        category: { role: 'time', type: 'date', format: 'YYYY-MM' },
        series: { role: 'dimension', label: 'Region', type: 'string' },
        value: { role: 'measure', label: 'Net revenue', type: 'number', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['category', 'series'],
      periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
      partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
    };
    expect(checkDatasetReferences(mapping, ['category', 'series', 'value'])).toEqual([]);
  });

  it('passes empty options, with or without data', () => {
    expect(checkDatasetReferences({}, [])).toEqual([]);
    expect(checkDatasetReferences({}, FIELDS)).toEqual([]);
    expect(checkDatasetReferences({ fields: {} }, FIELDS)).toEqual([]);
  });

  it('does not require undeclared fields in the data to be declared', () => {
    expect(checkDatasetReferences({ fields: { revenue: { role: 'measure' } } }, [...FIELDS, 'notes', 'order_id'])).toEqual([]);
  });
});

describe('checkDatasetReferences: names that are not in the data', () => {
  it('reports a rowKey entry', () => {
    const dataset = { ...revenue(), rowKey: ['month', 'order_id'] };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([{ code: 'unknown-field', severity: 'error', path: '/rowKey/1', field: 'order_id' }]);
    expect(diagnostics[0]?.message).toBe(
      '"rowKey[1]" names the field "order_id", which is not in the data. Fields in the data: "month", "region", "revenue".',
    );
  });

  it('reports periods.field', () => {
    const dataset = revenue();
    dataset.periods.field = 'week';
    expect(brief(checkDatasetReferences(dataset, FIELDS))).toEqual([
      { code: 'unknown-field', severity: 'error', path: '/periods/field', field: 'week' },
    ]);
  });

  it('reports partition.field and partition.measure, and ties both to the contribution tool', () => {
    const dataset = revenue();
    dataset.partition.field = 'territory';
    dataset.partition.measure = 'bookings';
    expect(brief(checkDatasetReferences(dataset, FIELDS))).toEqual([
      { code: 'unknown-field', severity: 'error', path: '/partition/field', field: 'territory', tool: 'contribution' },
      { code: 'unknown-field', severity: 'error', path: '/partition/measure', field: 'bookings', tool: 'contribution' },
    ]);
  });

  it('reports a currencyField, on the measure that declares it', () => {
    const dataset = revenue();
    dataset.fields.revenue = { role: 'measure', unit: 'USD', aggregation: 'sum', currencyField: 'currency' };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'unknown-field', severity: 'error', path: '/fields/revenue/currencyField', field: 'revenue' },
    ]);
    expect(diagnostics[0]?.message).toContain('"currency"');
    expect(diagnostics[0]?.message).toContain('Field "revenue"');
    expect(checkDatasetReferences(dataset, [...FIELDS, 'currency'])).toEqual([]);
  });

  it('warns about a declared field the data does not have, without failing anything', () => {
    const dataset = revenue();
    dataset.fields.margin = { role: 'measure', unit: '%', percentScale: 'fraction' };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'declared-field-absent', severity: 'warning', path: '/fields/margin', field: 'margin' },
    ]);
    expect(diagnostics[0]?.message).toContain('Field "margin" is declared in "fields" but is not in the data');
  });

  it('reports each reference separately when the data is missing a field used in several places', () => {
    expect(brief(checkDatasetReferences(revenue(), ['month', 'revenue']))).toEqual([
      { code: 'declared-field-absent', severity: 'warning', path: '/fields/region', field: 'region' },
      { code: 'unknown-field', severity: 'error', path: '/rowKey/1', field: 'region' },
      { code: 'unknown-field', severity: 'error', path: '/partition/field', field: 'region', tool: 'contribution' },
    ]);
  });

  it('says so when the data has no fields at all', () => {
    const diagnostics = checkDatasetReferences({ rowKey: ['id'] }, []);
    expect(diagnostics[0]?.message).toBe('"rowKey[0]" names the field "id", which is not in the data. The data has no fields.');
  });

  it('is not fooled by names that exist on Object.prototype', () => {
    const dataset: DatasetOptions = {
      fields: {},
      rowKey: ['constructor', '__proto__'],
      periods: { field: 'toString', grain: 'month', complete: [] },
      partition: { field: 'valueOf', measure: '__proto__', exclusive: true, exhaustive: true },
    };
    expect(brief(checkDatasetReferences(dataset, FIELDS)).map((d) => d.code)).toEqual([
      'unknown-field', 'unknown-field', 'unknown-field', 'unknown-field', 'unknown-field',
    ]);
    // Present in the data and not declared: no reference problem, and no declaration is
    // invented from Object.prototype (fields["__proto__"] is an object, not a field spec).
    expect(checkDatasetReferences(dataset, ['constructor', '__proto__', 'toString', 'valueOf'])).toEqual([]);
  });

  it('checks a field that really is named __proto__ like any other', () => {
    const validation = validateDataset(JSON.parse(`{
      "fields": { "__proto__": { "role": "dimension" } },
      "periods": { "field": "month", "grain": "month", "complete": [] },
      "partition": { "field": "region", "measure": "__proto__", "exclusive": true, "exhaustive": true }
    }`));
    expect(validation.ok).toBe(true);
    if (validation.ok) {
      expect(brief(checkDatasetReferences(validation.value, ['month', 'region', '__proto__']))).toEqual([
        { code: 'incompatible-role', severity: 'error', path: '/partition/measure', field: '__proto__', tool: 'contribution' },
      ]);
    }
  });

  it('escapes names in paths', () => {
    const diagnostics = checkDatasetReferences({ fields: { 'a/b': { role: 'measure', currencyField: 'c~d' } } }, []);
    expect(brief(diagnostics)).toEqual([
      { code: 'declared-field-absent', severity: 'warning', path: '/fields/a~1b', field: 'a/b' },
      { code: 'unknown-field', severity: 'error', path: '/fields/a~1b/currencyField', field: 'a/b' },
    ]);
  });
});

describe('checkDatasetReferences: role compatibility of declared fields', () => {
  it('requires periods.field to be a time field', () => {
    const dataset = revenue();
    dataset.fields.month = { role: 'dimension' };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'incompatible-role', severity: 'error', path: '/periods/field', field: 'month' },
    ]);
    expect(diagnostics[0]?.message).toContain('"role": "time"');
  });

  it('requires partition.field to be a dimension', () => {
    const dataset = revenue();
    dataset.fields.region = { role: 'id' };
    expect(brief(checkDatasetReferences(dataset, FIELDS))).toEqual([
      { code: 'incompatible-role', severity: 'error', path: '/partition/field', field: 'region', tool: 'contribution' },
    ]);
  });

  it('requires partition.measure to be a measure', () => {
    const dataset = revenue();
    dataset.fields.revenue = { role: 'dimension' };
    expect(brief(checkDatasetReferences(dataset, FIELDS))).toEqual([
      { code: 'incompatible-role', severity: 'error', path: '/partition/measure', field: 'revenue', tool: 'contribution' },
    ]);
  });

  it.each([
    ['omitted', { role: 'measure', unit: 'USD' } as const],
    ['"none"', { role: 'measure', unit: 'USD', aggregation: 'none' } as const],
  ])('requires partition.measure to declare aggregation "sum" (aggregation %s)', (_label, spec) => {
    const dataset = revenue();
    dataset.fields.revenue = spec;
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'measure-not-additive', severity: 'error', path: '/partition/measure', field: 'revenue', tool: 'contribution' },
    ]);
    expect(diagnostics[0]?.message).toContain('"aggregation": "sum"');
  });

  it.each(['sum', 'balance'] as const)('accepts a partition measure declared with aggregation "%s"', (aggregation) => {
    const dataset = revenue();
    dataset.fields.revenue = { role: 'measure', unit: 'USD', aggregation };
    expect(checkDatasetReferences(dataset, FIELDS)).toEqual([]);
  });

  it('accepts a partition over a stock measured at a date, declared as a balance with labels and aliases', () => {
    const dataset: DatasetOptions = {
      fields: {
        as_of: { role: 'time', type: 'date', format: 'YYYY-MM-DD', aliases: ['date'] },
        customer: { role: 'dimension', label: 'Customer', aliases: ['account', 'client'] },
        ar_over60_usd: { role: 'measure', label: 'Overdue receivables', aliases: ['AR over 60'], unit: 'USD', aggregation: 'balance' },
      },
      rowKey: ['as_of', 'customer'],
      periods: { field: 'as_of', grain: 'day', complete: ['2026-02-28', '2026-03-31'] },
      partition: { field: 'customer', measure: 'ar_over60_usd', exclusive: true, exhaustive: true, controlTotals: { '2026-03-31': '48210.55' } },
    };
    expect(validateDataset(dataset).ok).toBe(true);
    expect(checkDatasetReferences(dataset, ['as_of', 'customer', 'ar_over60_usd'])).toEqual([]);
  });

  it('names both additive declarations when the partition measure is not additive', () => {
    const dataset = revenue();
    dataset.fields.revenue = { role: 'measure', unit: 'USD', aggregation: 'none' };
    const [diagnostic] = checkDatasetReferences(dataset, FIELDS);
    expect(diagnostic?.code).toBe('measure-not-additive');
    expect(diagnostic?.message).toContain('"aggregation": "sum"');
    expect(diagnostic?.message).toContain('"aggregation": "balance"');
  });

  it('refuses a rate as the partition measure, with one diagnostic', () => {
    const dataset = revenue();
    dataset.fields.revenue = { role: 'measure', unit: '%', percentScale: 'fraction' };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'measure-is-rate', severity: 'error', path: '/partition/measure', field: 'revenue', tool: 'contribution' },
    ]);
    expect(diagnostics[0]?.message).toContain('Rates are never summed');
  });

  it('reports a partition over a dimension declared additive: false, since the two contradict each other', () => {
    const dataset = revenue();
    dataset.fields.region = { role: 'dimension', label: 'Scenario', additive: false };
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'dimension-not-additive', severity: 'error', path: '/partition/field', field: 'region', tool: 'contribution' },
    ]);
    expect(diagnostics[0]?.message).toBe(
      '"partition.field" names "region", which is declared with "additive": false. ' +
      'A partition says the measure adds up across the values of that field; "additive": false says they are ' +
      'alternative versions of the same figures (Budget and Actual, scenarios) and are never added. ' +
      'Partition by another dimension, or remove "additive": false if the values really do add up.',
    );
    // Whether groups overlap ("exclusive") is a different matter and is not what the message is about.
    expect(diagnostics[0]?.message).not.toMatch(/exclusive|overlap|disjoint/);
  });

  it.each([
    ['additive: true', { role: 'dimension', additive: true } as const],
    ['additive omitted', { role: 'dimension' } as const],
  ])('accepts a partition over a dimension with %s', (_label, spec) => {
    const dataset = revenue();
    dataset.fields.region = spec;
    expect(checkDatasetReferences(dataset, FIELDS)).toEqual([]);
  });

  it('accepts a partition by one dimension while another is additive: false (Budget and Actual by region)', () => {
    const dataset: DatasetOptions = {
      fields: {
        month: { role: 'time', type: 'date', format: 'YYYY-MM' },
        scenario: { role: 'dimension', label: 'Scenario', additive: false },
        region: { role: 'dimension' },
        amount: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['month', 'scenario', 'region'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'region', measure: 'amount', exclusive: true, exhaustive: true },
    };
    expect(validateDataset(dataset).ok).toBe(true);
    expect(checkDatasetReferences(dataset, ['month', 'scenario', 'region', 'amount'])).toEqual([]);

    // The same declaration partitioned by the scenario itself is schema-valid and contradictory.
    const contradictory = { ...dataset, partition: { field: 'scenario', measure: 'amount', exclusive: true as const, exhaustive: true as const } };
    expect(validateDataset(contradictory).ok).toBe(true);
    expect(brief(checkDatasetReferences(contradictory, ['month', 'scenario', 'region', 'amount']))).toEqual([
      { code: 'dimension-not-additive', severity: 'error', path: '/partition/field', field: 'scenario', tool: 'contribution' },
    ]);
  });

  it('reports the wrong role, not additivity, when the partition field is not a dimension at all', () => {
    const dataset = revenue();
    // Not schema-valid (additive on a measure), but the check must still give one clear answer.
    dataset.fields.region = { role: 'measure', additive: false };
    expect(brief(checkDatasetReferences(dataset, FIELDS))).toEqual([
      { code: 'incompatible-role', severity: 'error', path: '/partition/field', field: 'region', tool: 'contribution' },
    ]);
  });

  it('checks roles only for fields that `fields` declares', () => {
    const dataset = revenue();
    dataset.fields = {};
    expect(checkDatasetReferences(dataset, FIELDS)).toEqual([]);
  });

  it('reports both problems when a referenced field is declared with the wrong role and is not in the data', () => {
    const dataset = revenue();
    dataset.fields.month = { role: 'ignore' };
    expect(brief(checkDatasetReferences(dataset, ['region', 'revenue']))).toEqual([
      { code: 'declared-field-absent', severity: 'warning', path: '/fields/month', field: 'month' },
      { code: 'unknown-field', severity: 'error', path: '/rowKey/0', field: 'month' },
      { code: 'unknown-field', severity: 'error', path: '/periods/field', field: 'month' },
      { code: 'incompatible-role', severity: 'error', path: '/periods/field', field: 'month' },
    ]);
  });
});

describe('checkDatasetReferences: calendar and time zone', () => {
  it('reports complete days that are not on the calendar', () => {
    const dataset: DatasetOptions = {
      periods: { field: 'date', grain: 'day', complete: ['2026-02-28', '2026-02-31', '2025-02-29', '2024-02-29', '2026-04-31'] },
    };
    const diagnostics = checkDatasetReferences(dataset, ['date']);
    expect(brief(diagnostics)).toEqual([
      { code: 'invalid-period', severity: 'error', path: '/periods/complete/1' },
      { code: 'invalid-period', severity: 'error', path: '/periods/complete/2' },
      { code: 'invalid-period', severity: 'error', path: '/periods/complete/4' },
    ]);
    expect(diagnostics[0]?.message).toBe(
      '"periods.complete[1]" is "2026-02-31", which is not a real calendar day written as YYYY-MM-DD (years 1000 to 9999).',
    );
  });

  it('reports complete months outside the supported years', () => {
    const dataset: DatasetOptions = { periods: { field: 'month', grain: 'month', complete: ['0999-12', '1000-01', '9999-12'] } };
    expect(brief(checkDatasetReferences(dataset, ['month']))).toEqual([
      { code: 'invalid-period', severity: 'error', path: '/periods/complete/0' },
    ]);
  });

  it('accepts a schema-valid dataset whose dates are impossible only after this check', () => {
    const input = { periods: { field: 'date', grain: 'day', complete: ['2026-02-31'] } };
    const validation = validateDataset(input);
    expect(validation.ok).toBe(true);
    if (validation.ok) {
      expect(checkDatasetReferences(validation.value, ['date']).map((d) => d.code)).toEqual(['invalid-period']);
    }
  });

  it.each(['Mars/Phobos', 'Europe/Warszawa', 'local', 'UTC+25'])('reports the time zone %s', (timeZone) => {
    const dataset = revenue();
    dataset.periods.timeZone = timeZone;
    const diagnostics = checkDatasetReferences(dataset, FIELDS);
    expect(brief(diagnostics)).toEqual([{ code: 'invalid-time-zone', severity: 'error', path: '/periods/timeZone' }]);
    expect(diagnostics[0]?.message).toContain(JSON.stringify(timeZone));
    expect(diagnostics[0]?.message).toContain('IANA time zone');
  });

  it.each(['UTC', 'Europe/Warsaw', 'America/New_York', 'Asia/Kolkata'])('accepts the time zone %s', (timeZone) => {
    const dataset = revenue();
    dataset.periods.timeZone = timeZone;
    expect(checkDatasetReferences(dataset, FIELDS)).toEqual([]);
  });

  it('accepts an omitted time zone', () => {
    const dataset = revenue();
    delete dataset.periods.timeZone;
    expect(checkDatasetReferences(dataset, FIELDS)).toEqual([]);
  });
});

describe('checkDatasetReferences: control totals', () => {
  const withTotals = (controlTotals: Record<string, string>, grain: 'day' | 'month' = 'month'): DatasetOptions => {
    const dataset = revenue();
    dataset.periods = grain === 'month'
      ? { field: 'month', grain, complete: ['2026-02', '2026-03'] }
      : { field: 'month', grain, complete: ['2026-03-02'] };
    dataset.partition.controlTotals = controlTotals;
    return dataset;
  };

  it('accepts totals keyed by periods of the declared grain', () => {
    expect(checkDatasetReferences(withTotals({ '2026-02': '120000', '2026-03': '105000' }), FIELDS)).toEqual([]);
    expect(checkDatasetReferences(withTotals({ '2026-03-02': '35', '2024-02-29': '1' }, 'day'), FIELDS)).toEqual([]);
  });

  it('accepts a total for a period that is not listed as complete', () => {
    expect(checkDatasetReferences(withTotals({ '2026-04': '1' }), FIELDS)).toEqual([]);
  });

  it('reports a day key under a month grain', () => {
    const diagnostics = checkDatasetReferences(withTotals({ '2026-02': '120000', '2026-03-01': '105000' }), FIELDS);
    expect(brief(diagnostics)).toEqual([
      { code: 'period-grain-mismatch', severity: 'error', path: '/partition/controlTotals/2026-03-01', tool: 'contribution' },
    ]);
    expect(diagnostics[0]?.message).toBe(
      '"partition.controlTotals" has the key "2026-03-01", a day, but "periods.grain" is "month". Write control total periods as YYYY-MM.',
    );
  });

  it('reports a month key under a day grain', () => {
    expect(brief(checkDatasetReferences(withTotals({ '2026-03': '105000' }, 'day'), FIELDS))).toEqual([
      { code: 'period-grain-mismatch', severity: 'error', path: '/partition/controlTotals/2026-03', tool: 'contribution' },
    ]);
  });

  it('reports a key that is not a real period, once', () => {
    expect(brief(checkDatasetReferences(withTotals({ '2026-02-31': '1' }, 'day'), FIELDS))).toEqual([
      { code: 'invalid-period', severity: 'error', path: '/partition/controlTotals/2026-02-31', tool: 'contribution' },
    ]);
    // Wrong grain and impossible: the impossible date is the report.
    expect(brief(checkDatasetReferences(withTotals({ '2026-02-31': '1', '0999-01': '1' }), FIELDS))).toEqual([
      { code: 'invalid-period', severity: 'error', path: '/partition/controlTotals/2026-02-31', tool: 'contribution' },
      { code: 'invalid-period', severity: 'error', path: '/partition/controlTotals/0999-01', tool: 'contribution' },
    ]);
  });
});

describe('checkDatasetReferences: robustness', () => {
  it('does not mutate its arguments', () => {
    const dataset = revenue();
    dataset.partition.controlTotals = { '2026-02-31': '1' };
    dataset.periods.timeZone = 'Mars/Phobos';
    const before = JSON.stringify(dataset);
    const names = Object.freeze(['month']);
    const freeze = (value: unknown): void => {
      if (typeof value === 'object' && value !== null) {
        Object.freeze(value);
        Object.values(value).forEach(freeze);
      }
    };
    freeze(dataset);
    expect(checkDatasetReferences(dataset, names).length).toBeGreaterThan(0);
    expect(JSON.stringify(dataset)).toBe(before);
    expect(names).toEqual(['month']);
  });

  it('never throws on input that skipped validation', () => {
    const throwing = Object.defineProperty({}, 'fields', { enumerable: true, get: () => { throw new Error('boom'); } });
    const junk: unknown[] = [
      null, undefined, 5, 'x', [], throwing,
      { fields: null, rowKey: 'month', periods: 'month', partition: [] },
      { fields: { a: null, b: 5, c: { currencyField: 7 } }, rowKey: [5, null], periods: { field: 5, grain: 'week', timeZone: 5, complete: [5, null] } },
      { periods: { field: 'm', grain: 'month', complete: 'x' }, partition: { field: null, measure: {}, controlTotals: { x: 1, '': 2 } } },
    ];
    for (const dataset of junk) {
      for (const names of [FIELDS, [], null, undefined, 'month', [5, null]]) {
        let diagnostics: Diagnostic[] | undefined;
        expect(() => {
          diagnostics = checkDatasetReferences(dataset as DatasetOptions, names as readonly string[]);
        }).not.toThrow();
        expect(Array.isArray(diagnostics)).toBe(true);
      }
    }
    expect(checkDatasetReferences(throwing as DatasetOptions, FIELDS).map((d) => d.code)).toEqual(['unreadable-option']);
  });

  it('takes nothing from a polluted Object.prototype', () => {
    const prototype = Object.prototype as unknown as Record<string, unknown>;
    const polluted: Record<string, unknown> = {
      fields: { ghost: { role: 'time' } },
      rowKey: ['ghost'],
      periods: { field: 'ghost', grain: 'day', timeZone: 'Mars/Phobos', complete: ['2026-02-31'] },
      partition: { field: 'ghost', measure: 'ghost', exclusive: true, exhaustive: true },
      timeZone: 'Mars/Phobos',
      controlTotals: { '2026-02-31': '1' },
      currencyField: 'ghost',
      percentScale: 'fraction',
      aggregation: 'none',
      additive: false,
    };
    let onEmpty: Diagnostic[] = [];
    let onRevenue: Diagnostic[] = [];
    try {
      for (const [key, value] of Object.entries(polluted)) {
        Object.defineProperty(prototype, key, { value, enumerable: true, configurable: true, writable: true });
      }
      const dataset = revenue();
      delete dataset.periods.timeZone;
      onEmpty = checkDatasetReferences({}, FIELDS);
      onRevenue = checkDatasetReferences(dataset, FIELDS);
    } finally {
      for (const key of Object.keys(polluted)) delete prototype[key];
    }
    expect(({} as Record<string, unknown>).currencyField).toBeUndefined();
    expect(onEmpty).toEqual([]);
    expect(onRevenue).toEqual([]);
  });

  it('reports a time zone of the wrong type instead of throwing', () => {
    const dataset = { periods: { field: 'month', grain: 'month', timeZone: 5, complete: [] } } as unknown as DatasetOptions;
    expect(brief(checkDatasetReferences(dataset, ['month']))).toEqual([
      { code: 'invalid-time-zone', severity: 'error', path: '/periods/timeZone' },
    ]);
  });
});
