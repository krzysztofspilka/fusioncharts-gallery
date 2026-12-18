/** Spec limits: 10,000 rows with up to 20 fields are profiled in full, quickly. */
import { describe, expect, it } from 'vitest';
import { MAX_FIELDS, MAX_ROWS } from '../core/limits';
import type { DatasetOptions } from '../types';
import { rowsSnapshot } from './__fixtures__/helpers';
import { profile } from './index';

const REGIONS = ['West', 'East', 'North', 'South', 'Central'];
const CURRENCIES = ['USD', 'EUR'];

function buildRows(count: number): Record<string, unknown>[] {
  const start = Date.UTC(2020, 0, 1);
  const rows: Record<string, unknown>[] = [];
  for (let index = 0; index < count; index += 1) {
    const day = new Date(start + index * 86_400_000).toISOString();
    rows.push({
      order_id: 100_000 + index,
      day: day.slice(0, 10),
      month: day.slice(0, 7),
      placed_at: day,
      region: REGIONS[index % REGIONS.length],
      channel: index % 3 === 0 ? 'web' : 'store',
      revenue: ((index * 37) % 5000) + 0.25,
      units: index % 40,
      cost: String(((index * 13) % 900) + 0.5),
      margin: (index % 100) / 100,
      conversion: `${(index % 50) / 10}%`,
      escalated: index % 7 === 0,
      zip: String(index % 99_999).padStart(5, '0'),
      session: `123e4567-e89b-12d3-a456-${String(index).padStart(12, '0')}`,
      email: `user${index}@example.com`,
      note: index % 5 === 0 ? null : `note ${index % 11}`,
      currency: CURRENCIES[index % CURRENCIES.length],
      list_price: `$${(1000 + index).toLocaleString('en-US')}`,
      shipped: `${String((index % 28) + 1).padStart(2, '0')}/${String((index % 12) + 1).padStart(2, '0')}/2026`,
      score: index % 9 === 0 ? null : index % 13,
    });
  }
  return rows;
}

const DATASET: DatasetOptions = {
  fields: {
    day: { role: 'time', type: 'date', format: 'YYYY-MM-DD' },
    revenue: { role: 'measure', type: 'number', aggregation: 'sum', currencyField: 'currency' },
    margin: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' },
  },
  rowKey: ['order_id'],
  periods: { field: 'day', grain: 'month', complete: ['2020-01', '2020-02'] },
};

describe('performance', () => {
  it(`profiles ${MAX_ROWS.toLocaleString('en-US')} rows × ${MAX_FIELDS} fields quickly, validating every row`, () => {
    const rows = buildRows(MAX_ROWS);
    const snapshot = rowsSnapshot(rows);
    expect(snapshot.rows).toHaveLength(MAX_ROWS);
    expect(snapshot.fieldOrder).toHaveLength(MAX_FIELDS);

    // The first call is the cold one a viewer would experience; later calls are warm.
    const coldStart = performance.now();
    let model = profile({ snapshot, dataset: DATASET });
    const cold = performance.now() - coldStart;
    const warm: number[] = [];
    for (let run = 0; run < 5; run += 1) {
      const started = performance.now();
      model = profile({ snapshot, dataset: DATASET });
      warm.push(performance.now() - started);
    }
    warm.sort((a, b) => a - b);
    const median = warm[Math.floor(warm.length / 2)] as number;
    const slowest = Math.max(cold, warm[warm.length - 1] as number);
    console.log(
      `profile(): ${MAX_ROWS.toLocaleString('en-US')} rows × ${MAX_FIELDS} fields: ` +
      `${cold.toFixed(1)} ms cold, ${median.toFixed(1)} ms warm median, ${slowest.toFixed(1)} ms slowest of ${warm.length + 1} runs`,
    );
    // The median is asserted, not the slowest run: one run can be slowed by whatever else the machine is doing.
    expect(median).toBeLessThan(1500);

    // Every field was recognized over the whole input, not a sample.
    const summary = Object.fromEntries(model.fieldOrder.map((name) => {
      const field = model.fields[name]!;
      return [name, `${field.role ?? 'none'}/${field.status}${field.hidden ? '/hidden' : ''}`];
    }));
    expect(summary).toEqual({
      order_id: 'id/inferred/hidden',
      day: 'time/confirmed',
      month: 'time/inferred',
      placed_at: 'time/inferred',
      region: 'dimension/inferred',
      channel: 'dimension/inferred',
      revenue: 'measure/confirmed',
      units: 'measure/inferred',
      cost: 'measure/inferred',
      margin: 'measure/confirmed',
      conversion: 'measure/inferred',
      escalated: 'dimension/inferred',
      zip: 'id/inferred/hidden',
      session: 'id/inferred/hidden',
      email: 'none/inferred/hidden',
      note: 'dimension/inferred',
      currency: 'dimension/inferred',
      list_price: 'none/needs-mapping',
      shipped: 'time/inferred',
      score: 'measure/inferred',
    });
    for (const name of ['day', 'month', 'placed_at', 'revenue', 'units', 'cost', 'margin', 'conversion', 'shipped', 'score']) {
      const column = model.columns[name]!;
      const values = column.kind === 'time' ? column.keys : column.values;
      expect(values, name).toHaveLength(MAX_ROWS);
    }
    expect(model.fields.shipped?.time).toEqual({ format: 'DD/MM/YYYY', grain: 'day' });
    const missingScores = Math.ceil(MAX_ROWS / 9);
    expect(model.fields.score?.counts).toMatchObject({ valid: MAX_ROWS - missingScores, missing: missingScores, invalid: 0 });
    expect(model.rowKey).toEqual({ fields: ['order_id'], unique: true });
    expect(model.dataset.periods?.field).toBe('day');
    expect(model.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['formatted-number', 'mixed-currency']);
    expect(model.view.kind).toBe('picker');
  });
});
