/**
 * Spec: "How FusionLens chooses the first view" — every row of the table, the
 * view.inspect() excerpt, "When the choice is ambiguous" and "What happens after an update".
 */
import { describe, expect, it } from 'vitest';
import { BAR_MAX_CATEGORIES } from '../core/limits';
import type { DatasetOptions } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, codesOf, profileChart, profileRows } from './__fixtures__/helpers';

const TICKETS = [
  { date: '2026-03-02', tickets: 35 },
  { date: '2026-03-09', tickets: 42 },
];

describe('the two ticket rows from the installation example', () => {
  it('produces exactly the fields and view of the view.inspect() excerpt', () => {
    const model = profileRows(TICKETS);
    // What inspect() reports per field: type, role and status.
    const excerpt = Object.fromEntries(
      model.fieldOrder.map((name) => {
        const { type, role, status } = model.fields[name]!;
        return [name, { type, role, status }];
      }),
    );
    expect({ view: model.view.kind, fields: excerpt }).toEqual({
      view: 'line',
      fields: {
        date: { type: 'date', role: 'time', status: 'inferred' },
        tickets: { type: 'number', role: 'measure', status: 'inferred' },
      },
    });
    expect(model.view).toEqual({
      kind: 'line',
      time: 'date',
      measure: 'tickets',
      reason: 'One time field (Date), one measure (Tickets) and one observation per date.',
    });
    expect(model.fields.date).toMatchObject({ source: 'inferred', usable: true, time: { format: 'YYYY-MM-DD', grain: 'day' } });
    expect(model.fields.tickets).toMatchObject({ source: 'inferred', usable: true, measure: { isRate: false, aggregation: 'none' } });
    expect(model).toMatchObject({ revision: 1, origin: 'rows', rowCount: 2, fieldOrder: ['date', 'tickets'], rowKey: null, dataset: {}, diagnostics: [] });
    expect(Object.keys(model.columns)).toEqual(['date', 'tickets']);
  });
});

describe('row 1: one time field, one measure, one observation per timestamp', () => {
  it('chooses a line, with gaps for known missing values', () => {
    const model = profileRows([
      { date: '2026-03-16', tickets: 40 },
      { date: '2026-03-02', tickets: 35 },
      { date: '2026-03-09', tickets: null },
    ]);
    expect(model.view).toMatchObject({ kind: 'line', time: 'date', measure: 'tickets' });
    // The missing value stays missing at its own timestamp; ordering is left to the canonical keys.
    expect(model.columns.date).toEqual({ kind: 'time', keys: ['2026-03-16', '2026-03-02', '2026-03-09'], grain: 'day' });
    expect(model.fields.tickets?.counts).toMatchObject({ valid: 2, missing: 1 });
  });

  it('still chooses a line when an identifier and a descriptive category come along', () => {
    const model = profileRows([
      { id: 1, date: '2026-03-02', tickets: 35, owner: 'Ana' },
      { id: 2, date: '2026-03-09', tickets: 42, owner: 'Ben' },
    ]);
    expect(model.view).toMatchObject({ kind: 'line', time: 'date', measure: 'tickets' });
  });

  it('does not drop a row that has no timestamp', () => {
    const model = profileRows([{ date: '2026-03-02', tickets: 35 }, { date: null, tickets: 42 }, { date: '2026-03-09', tickets: 40 }]);
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toBe('1 row has no Date, so it cannot be placed on a line.');
    expect(model.view.unlock).toMatch(/^Supply Date for every row to see a line\./);
  });
});

describe('row 2: one category, one measure, one observation per category', () => {
  const queues = (count: number) => Array.from({ length: count }, (_, index) => ({ queue: `Queue ${index + 1}`, open: 100 - index }));

  it('chooses a bar for 2 to 20 categories', () => {
    for (const count of [2, 7, BAR_MAX_CATEGORIES]) {
      const model = profileRows(queues(count));
      expect(model.view, String(count)).toMatchObject({ kind: 'bar', category: 'queue', measure: 'open' });
      expect(model.view.time, String(count)).toBeUndefined();
    }
  });

  it('reads the common { key, value } and { name, value } shapes as a bar', () => {
    expect(profileRows([{ key: 'A', value: 3 }, { key: 'B', value: 5 }]).view).toMatchObject({ kind: 'bar', category: 'key', measure: 'value' });
    expect(profileRows([{ name: 'A', value: 3 }, { name: 'B', value: 5 }]).view).toMatchObject({ kind: 'bar', category: 'name', measure: 'value' });
  });

  it('lets a flag yield to a named category', () => {
    const model = profileRows([
      { queue: 'Billing', open: 12, escalated: true },
      { queue: 'Returns', open: 7, escalated: false },
    ]);
    expect(model.fields.escalated).toMatchObject({ type: 'boolean', role: 'dimension' });
    expect(model.view).toMatchObject({ kind: 'bar', category: 'queue', measure: 'open' });

    // A flag on its own is still a two-value category.
    expect(profileRows([{ escalated: true, open: 12 }, { escalated: false, open: 7 }]).view).toMatchObject({ kind: 'bar', category: 'escalated' });
  });

  it('uses the only category with one row per value, and says so', () => {
    const model = profileRows([
      { product: 'Basic', tier: 'Self-serve', seats: 120 },
      { product: 'Team', tier: 'Self-serve', seats: 80 },
      { product: 'Enterprise', tier: 'Sales-led', seats: 40 },
    ]);
    expect(model.view).toMatchObject({ kind: 'bar', category: 'product', measure: 'seats' });
    expect(model.view.reason).toMatch(/Product is the only category with one row per value; Tier repeats\.$/);
  });

  it('uses a sortable table for more categories and says how to get the bar', () => {
    const model = profileRows(queues(BAR_MAX_CATEGORIES + 1));
    expect(model.view).toMatchObject({ kind: 'table', category: 'queue', measure: 'open' });
    expect(model.view.reason).toMatch(/21 values: more than 20, so a sortable table instead of a bar/);
    expect(model.view.unlock).toBe('Narrow the slice to 20 or fewer Queue values to see a bar.');
  });
});

describe('row 3: time, one additive measure and a declared complete partition', () => {
  it('reads the revenue-by-region fixture as confirmed fields and a grouped table', () => {
    const model = profileRows(REVENUE_ROWS, REVENUE_DATASET);
    expect(model.fields.month).toMatchObject({
      type: 'date', role: 'time', status: 'confirmed', source: 'host', usable: true, time: { format: 'YYYY-MM', grain: 'month' },
    });
    expect(model.fields.region).toMatchObject({ type: 'string', role: 'dimension', status: 'confirmed', source: 'host', usable: true });
    expect(model.fields.revenue).toMatchObject({
      type: 'number', role: 'measure', status: 'confirmed', source: 'host', usable: true,
      measure: { unit: 'USD', currency: 'USD', isRate: false, aggregation: 'sum' },
      counts: { valid: 4, missing: 0, invalid: 0, distinct: 3 },
    });
    expect(model.columns.month).toEqual({ kind: 'time', keys: ['2026-02', '2026-02', '2026-03', '2026-03'], grain: 'month' });
    expect(model.columns.region).toEqual({ kind: 'dimension', values: ['West', 'East', 'West', 'East'] });
    expect(model.columns.revenue?.kind).toBe('measure');

    expect(model.rowKey).toEqual({ fields: ['month', 'region'], unique: true });
    expect(model.dataset).toEqual(REVENUE_DATASET);
    expect(model.dataset).not.toBe(REVENUE_DATASET);
    expect(model.diagnostics).toEqual([]);

    expect(model.view).toMatchObject({ kind: 'grouped-table', time: 'month', category: 'region', measure: 'revenue' });
    expect(model.view.reason).toMatch(/contribution question is available/);
  });

  it('does the same for the shipped multi-series chart, while keeping the host presentation', () => {
    const chartMapping: DatasetOptions = {
      fields: {
        category: { role: 'time', type: 'date', format: 'YYYY-MM' },
        series: { role: 'dimension', type: 'string' },
        value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['category', 'series'],
      periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
      partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
    };
    const model = profileChart(REVENUE_ROWS.map((row) => ({ category: row.month, series: row.region, value: row.revenue })), chartMapping);
    expect(model.view).toMatchObject({ kind: 'host', time: 'category', measure: 'value' });
    expect(model.dataset).toEqual(chartMapping);
    expect(model.rowKey).toEqual({ fields: ['category', 'series'], unique: true });
    expect(model.fields.value).toMatchObject({ source: 'host', label: 'Revenue', measure: { aggregation: 'sum', currency: 'USD' } });
  });

  it('without the partition, repeated months have no rollup and no chart', () => {
    const model = profileRows(REVENUE_ROWS);
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toBe('Month repeats: 4 rows for 2 months. Revenue has no declared rollup, and values are never added silently.');
    expect(model.view.unlock).toMatch(/Supply one row per Month to see a line/);
  });
});

describe('row 4: one measure, one observation', () => {
  it('chooses a single value with its unit', () => {
    const model = profileRows([{ as_of: '2026-03-31', open_tickets: 128 }], {
      fields: { open_tickets: { role: 'measure', type: 'number', unit: 'tickets', aggregation: 'none' } },
    });
    expect(model.view).toMatchObject({ kind: 'value', measure: 'open_tickets', time: 'as_of' });
    expect(model.fields.open_tickets?.measure).toEqual({ unit: 'tickets', isRate: false, aggregation: 'none' });
  });

  it('chooses a single value for a lone number', () => {
    const model = profileRows([{ total: 42 }]);
    expect(model.view).toMatchObject({ kind: 'value', measure: 'total' });
    expect(model.view.time).toBeUndefined();
    expect(model.view.category).toBeUndefined();
  });
});

describe('row 5: two plausible measures, repeated keys, mixed currencies or an unsupported shape', () => {
  it('keeps order_id hidden and asks for a metric (spec: "When the choice is ambiguous")', () => {
    const model = profileRows([
      { order_id: 1001, region: 'West', bookings: 1200, margin: 0.31 },
      { order_id: 1002, region: 'East', bookings: 900, margin: 0.28 },
      { order_id: 1003, region: 'North', bookings: 400, margin: 0.4 },
    ]);
    expect(model.fields.order_id).toMatchObject({ role: 'id', hidden: true, usable: false });
    expect(model.columns.order_id).toBeUndefined();
    expect(model.fields.bookings).toMatchObject({ role: 'measure', measure: { aggregation: 'none' } });
    expect(model.fields.margin).toMatchObject({ role: 'measure', measure: { aggregation: 'none' } });
    expect(model.view).toEqual({
      kind: 'picker',
      reason: '2 plausible measures: Bookings and Margin.',
      unlock: 'Choose one measure (Bookings or Margin) to see a bar by Region.',
    });
  });

  it('produces a regional bar once Bookings is selected and the grain is one row per region', () => {
    const model = profileRows(
      [
        { order_id: 1001, region: 'West', bookings: 1200, margin: 0.31 },
        { order_id: 1002, region: 'East', bookings: 900, margin: 0.28 },
      ],
      {},
      { sessionMapping: { margin: { role: 'ignore' } } },
    );
    expect(model.fields.margin).toMatchObject({ role: 'ignore', source: 'session', usable: false });
    expect(model.view).toMatchObject({ kind: 'bar', category: 'region', measure: 'bookings' });
  });

  it('shows the rows and offers an aggregation mapping when regions repeat', () => {
    const rows = [
      { order_id: 1001, region: 'West', bookings: 1200, margin: 0.31 },
      { order_id: 1002, region: 'West', bookings: 900, margin: 0.28 },
      { order_id: 1003, region: 'East', bookings: 400, margin: 0.4 },
    ];
    const ambiguous = profileRows(rows);
    expect(ambiguous.view.kind).toBe('picker');
    expect(ambiguous.view.unlock).toMatch(/^Choose one measure \(Bookings or Margin\)\. Region repeats: 3 rows for 2 values\./);

    const chosen = profileRows(rows, {}, { sessionMapping: { margin: { role: 'ignore' } } });
    expect(chosen.view.kind).toBe('picker');
    expect(chosen.view.reason).toBe('Region repeats: 3 rows for 2 values. Bookings has no declared rollup, and values are never added silently.');
    expect(chosen.view.unlock).toMatch(/declare aggregation "sum" for Bookings/);
    // Nothing was added or dropped to make a chart fit.
    expect(chosen.rowCount).toBe(3);
    expect(chosen.columns.region).toEqual({ kind: 'dimension', values: ['West', 'West', 'East'] });
  });

  it('with a declared rollup, repeated regions are shown as supplied rather than charted', () => {
    const model = profileRows(
      [{ region: 'West', bookings: 1200 }, { region: 'West', bookings: 900 }, { region: 'East', bookings: 400 }],
      { fields: { bookings: { role: 'measure', type: 'number', aggregation: 'sum' } } },
    );
    expect(model.view).toMatchObject({ kind: 'table', category: 'region', measure: 'bookings' });
    expect(model.view.reason).toMatch(/Bookings is declared additive, so questions can total it; the rows are shown as supplied/);
    expect(model.view.unlock).toBe('Supply one row per Region to see a bar.');
  });

  it('blocks a chart across mixed currencies verified by currencyField', () => {
    const dataset: DatasetOptions = { fields: { amount: { role: 'measure', type: 'number', currencyField: 'currency' } } };
    const mixed = profileRows(
      [{ month: '2026-02', amount: 10, currency: 'USD' }, { month: '2026-03', amount: 12, currency: 'EUR' }],
      dataset,
    );
    expect(mixed.view).toEqual({
      kind: 'picker',
      reason: 'Amount is recorded in 2 currencies (EUR and USD).',
      unlock: 'Filter to one currency, or supply values converted to one currency, to see a chart.',
    });
    expect(mixed.diagnostics).toContainEqual(expect.objectContaining({ code: 'mixed-currency', field: 'amount' }));

    const single = profileRows(
      [{ month: '2026-02', amount: 10, currency: 'USD' }, { month: '2026-03', amount: 12, currency: 'USD' }],
      dataset,
    );
    // The currency field verifies the rows; it is not a second category.
    expect(single.view).toMatchObject({ kind: 'line', time: 'month', measure: 'amount' });
    expect(single.diagnostics).toEqual([]);
  });

  it('opens the picker for unsupported shapes and says which choice unlocks a chart', () => {
    const noMeasure = profileRows([{ region: 'West', owner: 'Ana' }, { region: 'East', owner: 'Ben' }]);
    expect(noMeasure.view).toEqual({ kind: 'picker', reason: 'No numeric measure was recognized.', unlock: 'Map one field as a measure to see a chart.' });

    const noAxis = profileRows([{ tickets: 3 }, { tickets: 5 }]);
    expect(noAxis.view.kind).toBe('picker');
    expect(noAxis.view.unlock).toBe('Map a time or category field to see a chart.');

    const twoCategories = profileRows([{ region: 'West', owner: 'Ana', tickets: 3 }, { region: 'East', owner: 'Ben', tickets: 5 }]);
    expect(twoCategories.view).toEqual({
      kind: 'picker',
      reason: '2 category fields (Region and Owner).',
      unlock: 'Choose one category (Region or Owner) to see a bar.',
    });

    const twoTimes = profileRows([{ opened: '2026-03-02', closed: '2026-03-04', hours: 3 }, { opened: '2026-03-03', closed: '2026-03-09', hours: 5 }]);
    expect(twoTimes.view.kind).toBe('picker');
    expect(twoTimes.view.unlock).toBe('Choose one time field (Opened or Closed) to see a line.');

  });

  it('shows an empty table, not a picker, when there are no rows', () => {
    const empty = profileRows([]);
    expect(empty.view).toEqual({ kind: 'table', reason: 'No rows were supplied.', unlock: 'Supply at least one row to see a chart.' });
    expect(codesOf(empty)).toEqual(['no-rows']);
  });

  it('opens the picker when a field needs a mapping, naming the field', () => {
    const model = profileRows([{ when: '03/04/2026', tickets: 3 }, { when: '05/06/2026', tickets: 5 }]);
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toMatch(/^When needs a mapping\. Every value is a slash date/);
    expect(model.view.unlock).toBe('Choose how to read When to see a chart.');

    const mapped = profileRows([{ when: '03/04/2026', tickets: 3 }, { when: '05/06/2026', tickets: 5 }], {}, {
      sessionMapping: { when: { role: 'time', format: 'DD/MM/YYYY' } },
    });
    expect(mapped.view).toMatchObject({ kind: 'line', time: 'when', measure: 'tickets' });
  });

  it('never proposes a view without unlock text for a picker', () => {
    const cases = [
      profileRows([{ a: 1, b: 2 }, { a: 2, b: 3 }]),
      profileRows([{ a: 'x' }]),
      profileRows(REVENUE_ROWS),
      profileRows([{ amount: '$5' }, { amount: '€6' }]),
    ];
    for (const model of cases) {
      expect(model.view.kind).toBe('picker');
      expect(model.view.reason.length).toBeGreaterThan(0);
      expect(model.view.unlock?.length).toBeGreaterThan(0);
    }
  });
});

describe('a balance in the first view', () => {
  const balance = { role: 'measure', type: 'number', unit: 'people', aggregation: 'balance' } as const;

  it('is a line or a bar like any measure when there is one row per date or category', () => {
    const overTime = profileRows(
      [{ month: '2026-01', headcount: 410 }, { month: '2026-02', headcount: 418 }, { month: '2026-03', headcount: 431 }],
      { fields: { headcount: balance } },
    );
    expect(overTime.view).toMatchObject({ kind: 'line', time: 'month', measure: 'headcount' });

    const byGroup = profileRows([{ dept: 'Ops', headcount: 120 }, { dept: 'Sales', headcount: 90 }], { fields: { headcount: balance } });
    expect(byGroup.view).toMatchObject({ kind: 'bar', category: 'dept', measure: 'headcount' });
  });

  it('is grouped by period with a declared partition, like a sum', () => {
    const model = profileRows(
      [
        { month: '2026-02', dept: 'Ops', headcount: 120 }, { month: '2026-02', dept: 'Sales', headcount: 90 },
        { month: '2026-03', dept: 'Ops', headcount: 124 }, { month: '2026-03', dept: 'Sales', headcount: 88 },
      ],
      {
        fields: { headcount: balance },
        periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
        partition: { field: 'dept', measure: 'headcount', exclusive: true, exhaustive: true },
      },
    );
    expect(model.dataset.partition).toEqual({ field: 'dept', measure: 'headcount', exclusive: true, exhaustive: true });
    expect(model.view).toMatchObject({ kind: 'grouped-table', time: 'month', category: 'dept', measure: 'headcount' });
    expect(model.view.reason).toMatch(/^Headcount is a balance and Dept is declared a complete partition/);
    expect(model.diagnostics).toEqual([]);
  });

  it('is not grouped by a period that holds several dates for one group', () => {
    // Weekly counts grouped by month would add one department's headcount across dates.
    const rows = [
      { day: '2026-03-02', dept: 'Ops', headcount: 120 }, { day: '2026-03-02', dept: 'Sales', headcount: 90 },
      { day: '2026-03-16', dept: 'Ops', headcount: 124 }, { day: '2026-03-16', dept: 'Sales', headcount: 88 },
    ];
    const partition = { field: 'dept', measure: 'headcount', exclusive: true, exhaustive: true } as const;
    const monthly = profileRows(rows, { fields: { headcount: balance }, periods: { field: 'day', grain: 'month', complete: ['2026-03'] }, partition });
    expect(monthly.view.kind).toBe('picker');
    expect(monthly.view.reason).toBe(
      'Headcount is a balance, and Dept has more than one date within a month. ' +
      'A balance is added across groups at one date, never across dates, so it is not grouped by month.',
    );
    expect(monthly.view.unlock).toBe('Supply one date per Dept and month, or declare periods at the grain of Day, to see grouped values.');
    // The declaration itself is valid and stays in force: the data just has no single date per month.
    expect(monthly.dataset.partition).toEqual(partition);
    expect(monthly.diagnostics).toEqual([]);

    // The same rows as a flow are grouped by month, and at the grain of the data so is the balance.
    const flow = profileRows(rows, {
      fields: { headcount: { role: 'measure', type: 'number', aggregation: 'sum' } },
      periods: { field: 'day', grain: 'month', complete: ['2026-03'] }, partition,
    });
    expect(flow.view.kind).toBe('grouped-table');
    const daily = profileRows(rows, { fields: { headcount: balance }, periods: { field: 'day', grain: 'day', complete: ['2026-03-02', '2026-03-16'] }, partition });
    expect(daily.view.kind).toBe('grouped-table');
  });

  it('shows repeated dates as rows: the groups of one date can be totalled, dates cannot', () => {
    const model = profileRows(
      [
        { month: '2026-02', dept: 'Ops', headcount: 120 }, { month: '2026-02', dept: 'Sales', headcount: 90 },
        { month: '2026-03', dept: 'Ops', headcount: 124 }, { month: '2026-03', dept: 'Sales', headcount: 88 },
      ],
      { fields: { headcount: balance } },
    );
    expect(model.view).toMatchObject({ kind: 'table', time: 'month', measure: 'headcount' });
    expect(model.view.reason).toBe(
      'Month repeats: 4 rows for 2 months. Headcount is a balance, so questions can total it across the rows of one month, never across months; the rows are shown as supplied.',
    );
    expect(model.view.unlock).toMatch(/^Declare Dept as a complete partition/);
  });

  it('is not offered a view that would add repeated rows that carry no date', () => {
    const rows = [{ dept: 'Ops', headcount: 120 }, { dept: 'Ops', headcount: 124 }, { dept: 'Sales', headcount: 90 }];
    const model = profileRows(rows, { fields: { headcount: balance } });
    expect(model.view.kind).toBe('picker');
    expect(model.view.reason).toBe(
      'Dept repeats: 3 rows for 2 values. Headcount is a balance: it is added across groups at one date, never across dates, ' +
      'and nothing here says the repeated rows are one date.',
    );
    expect(model.view.unlock).toBe('Supply one row per Dept to see a bar, or supply the date of each row.');

    // A flow with the same rows is shown as a table that questions may total.
    const flow = profileRows(rows, { fields: { headcount: { role: 'measure', type: 'number', aggregation: 'sum' } } });
    expect(flow.view.kind).toBe('table');
  });
});

describe('row 6: an existing supported FusionCharts instance', () => {
  it('always preserves the host presentation', () => {
    const single = profileChart([{ category: 'Jan', value: 2 }, { category: 'Feb', value: 3 }]);
    expect(single.view).toMatchObject({ kind: 'host', category: 'category', measure: 'value' });
    expect(single.view.reason).toMatch(/host's presentation is kept/);

    // Even for shapes that would be a picker for raw rows.
    const multi = profileChart([
      { category: 'Jan', series: 'West', value: 2 }, { category: 'Jan', series: 'East', value: 3 },
    ]);
    expect(multi.view.kind).toBe('host');
    const broken = profileChart([{ category: 'Jan', value: 'n/a' }, { category: 'Feb', value: 3 }]);
    expect(broken.view.kind).toBe('host');
    expect(broken.fields.value).toMatchObject({ status: 'needs-mapping' });
    expect(broken.view.measure).toBeUndefined();
  });

  it('reads the conversion chart declaration as a rate in percentage points', () => {
    const model = profileChart(
      [{ category: 'Feb', value: 0.02 }, { category: 'Mar', value: 0.025 }],
      { fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } } },
      { adapterHints: { category: { role: 'dimension' }, value: { role: 'measure', label: 'Conversion' } } },
    );
    expect(model.view.kind).toBe('host');
    expect(model.fields.value).toMatchObject({
      label: 'Conversion', status: 'confirmed', source: 'host',
      measure: { unit: '%', isRate: true, percentScale: 'fraction', aggregation: 'none' },
    });
    const column = model.columns.value;
    expect(column?.kind === 'measure' && column.values.map(String)).toEqual(['2', '2.5']);
  });
});

describe('what happens after an update', () => {
  it('moves from a line to the picker when the measure becomes mixed, and back when corrected', () => {
    expect(profileRows(TICKETS).view.kind).toBe('line');

    const stale = profileRows([{ date: '2026-03-02', tickets: 35 }, { date: '2026-03-09', tickets: '42 open' }]);
    expect(stale.view.kind).toBe('picker');
    expect(stale.view.reason).toMatch(/^Tickets needs a mapping\./);
    expect(stale.fields.tickets?.invalidSamples).toEqual([{ row: 1, value: '42 open' }]);

    expect(profileRows(TICKETS).view.kind).toBe('line');
  });

  it('carries the snapshot revision into the model', () => {
    const model = profileChart([{ category: 'Jan', value: 2 }]);
    expect(model.revision).toBe(1);
    expect(model.refs).toEqual([{ kind: 'point', revision: 1, row: 0, seriesIndex: 0, categoryIndex: 0, category: 'Jan' }]);
  });
});
