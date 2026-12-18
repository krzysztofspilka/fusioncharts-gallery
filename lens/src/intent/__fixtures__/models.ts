/**
 * Hand-built models and eligibility for the intent tests. The profile and ops modules
 * are not imported: these are the shapes their contracts in src/types.ts promise.
 */
import { Decimal } from '../../core/decimal';
import { parseTime } from '../../core/time';
import type {
  Aggregation, AxisOption, Column, DataModel, DatasetOptions, DateFormat, Eligibility, FieldOption, FieldProfile, FieldRole,
  OperationRequest, SelectionOptions, SliceOption, SourceRef, TimeGrain, ToolName,
} from '../../types';
import { TOOL_NAMES } from '../../types';

export interface FieldInput {
  name: string;
  role: FieldRole;
  values: readonly (string | number | null)[];
  label?: string;
  /** Other names the host declared for the field. */
  aliases?: readonly string[];
  /** Time fields: defaults to YYYY-MM. */
  format?: DateFormat;
  unit?: string;
  /** Measures: defaults to "none". */
  aggregation?: Aggregation;
  hidden?: boolean;
  usable?: boolean;
}

const sentenceCase = (name: string): string => {
  const words = name.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function columnOf(input: FieldInput): Column | null {
  if (input.role === 'measure') {
    return { kind: 'measure', values: input.values.map((value) => (value === null ? null : Decimal.parse(value))) };
  }
  if (input.role === 'time') {
    const format = input.format ?? 'YYYY-MM';
    const parsed = input.values.map((value) => (value === null ? null : parseTime(value, format)));
    const grain: TimeGrain = parsed.find((item) => item !== null)?.grain ?? 'month';
    return { kind: 'time', grain, keys: parsed.map((item) => item?.key ?? null) };
  }
  if (input.role === 'dimension') {
    return { kind: 'dimension', values: input.values.map((value) => (value === null ? null : String(value))) };
  }
  return null;
}

export function makeModel(inputs: readonly FieldInput[], dataset: DatasetOptions = {}): DataModel {
  const rowCount = Math.max(0, ...inputs.map((input) => input.values.length));
  const fields: Record<string, FieldProfile> = {};
  const columns: Record<string, Column> = {};
  for (const input of inputs) {
    const column = columnOf(input);
    const usable = input.usable ?? column !== null;
    const missing = input.values.filter((value) => value === null).length;
    const profile: FieldProfile = {
      name: input.name,
      label: input.label ?? sentenceCase(input.name),
      type: input.role === 'measure' ? 'number' : input.role === 'time' ? 'date' : 'string',
      role: input.role,
      status: 'inferred',
      source: 'inferred',
      evidence: [],
      usable,
      hidden: input.hidden ?? input.role === 'id',
      counts: { valid: input.values.length - missing, missing, invalid: 0, distinct: new Set(input.values).size },
    };
    if (input.aliases && input.aliases.length > 0) profile.aliases = [...input.aliases];
    if (column?.kind === 'time') profile.time = { format: input.format ?? 'YYYY-MM', grain: column.grain };
    if (input.role === 'measure') {
      profile.measure = { isRate: input.unit === '%', aggregation: input.aggregation ?? 'none', ...(input.unit ? { unit: input.unit } : {}) };
    }
    fields[input.name] = profile;
    if (usable && column) columns[input.name] = column;
  }
  const refs: SourceRef[] = Array.from({ length: rowCount }, (_, row) => ({ kind: 'row', revision: 1, row }));
  return {
    revision: 1,
    origin: 'rows',
    rowCount,
    fieldOrder: inputs.map((input) => input.name),
    fields,
    columns,
    refs,
    dataset,
    rowKey: null,
    view: { kind: 'table', reason: 'fixture' },
    diagnostics: [],
  };
}

const option = (field: string, label: string): FieldOption => ({ field, label });
const timeAxis = (field: string, label: string, grain: TimeGrain, keys: string[]): AxisOption => ({
  field, label, kind: 'time', grain, keys: keys.map((key) => ({ key, complete: true })),
});
const categoryAxis = (field: string, label: string, keys: string[]): AxisOption => ({
  field, label, kind: 'category', keys: keys.map((key) => ({ key })),
});
const sliceOption = (field: string, label: string, kind: 'time' | 'category', values: string[], required = false): SliceOption => ({
  field, label, kind, values, required, ...(kind === 'time' ? { grain: 'month' as const } : {}),
});

/** Four entries in TOOL_NAMES order; a tool without defaults is not eligible. */
export function makeEligibility(
  eligible: Partial<Record<ToolName, { defaults: OperationRequest; options: SelectionOptions }>>,
): Eligibility[] {
  return TOOL_NAMES.map((tool) => {
    const entry = eligible[tool];
    return entry
      ? { tool, eligible: true, defaults: entry.defaults, options: entry.options }
      : { tool, eligible: false, code: 'no-data', reason: `${tool} is not available for this view.` };
  });
}

// ───────── 1. Revenue by region with complete periods (the acceptance fixture) ─────────

export const revenueByRegion = makeModel(
  [
    { name: 'month', role: 'time', values: ['2026-02', '2026-02', '2026-03', '2026-03'] },
    { name: 'region', role: 'dimension', values: ['West', 'East', 'West', 'East'] },
    { name: 'revenue', role: 'measure', unit: 'USD', values: [70000, 50000, 50000, 55000] },
  ],
  {
    periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
  },
);

const revenueMonths = timeAxis('month', 'Month', 'month', ['2026-02', '2026-03']);
const revenueOptions: SelectionOptions = {
  measures: [option('revenue', 'Revenue')],
  axes: [revenueMonths],
  groupBy: [option('region', 'Region')],
  slices: [
    sliceOption('month', 'Month', 'time', ['2026-02', '2026-03']),
    sliceOption('region', 'Region', 'category', ['West', 'East']),
  ],
};

export const revenueEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'revenue' }, options: revenueOptions },
  rank: {
    defaults: { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } },
    options: revenueOptions,
  },
  compare: {
    defaults: { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' },
    options: revenueOptions,
  },
  contribution: {
    defaults: { tool: 'contribution', prior: '2026-02', current: '2026-03' },
    options: { ...revenueOptions, slices: [] },
  },
});

// ───────── 2. A single time series: a declared rate over six months, across a year end ─────────

export const conversionMonths = ['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04'];

export const conversionSeries = makeModel([
  { name: 'month', role: 'time', values: conversionMonths },
  { name: 'conversion_rate', role: 'measure', unit: '%', values: [2.0, 2.1, 1.9, 2.0, 2.5, 2.4] },
]);

const conversionOptions: SelectionOptions = {
  measures: [option('conversion_rate', 'Conversion rate')],
  axes: [timeAxis('month', 'Month', 'month', conversionMonths)],
  groupBy: [],
  slices: [],
};

export const conversionEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'conversion_rate' }, options: conversionOptions },
  compare: {
    defaults: { tool: 'compare', measure: 'conversion_rate', axis: 'month', prior: '2026-03', current: '2026-04' },
    options: conversionOptions,
  },
});

// ───────── 3. A category snapshot: open tickets per queue ─────────

export const queueNames = ['Billing', 'Technical support', 'Returns', 'Onboarding'];

export const queueSnapshot = makeModel([
  { name: 'queue', role: 'dimension', values: queueNames },
  { name: 'open_tickets', role: 'measure', unit: 'tickets', values: [42, 87, 42, 15] },
]);

const queueOptions: SelectionOptions = {
  measures: [option('open_tickets', 'Open tickets')],
  axes: [categoryAxis('queue', 'Queue', queueNames)],
  groupBy: [option('queue', 'Queue')],
  slices: [],
};

export const queueEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'open_tickets' }, options: queueOptions },
  rank: { defaults: { tool: 'rank', measure: 'open_tickets', by: 'queue' }, options: queueOptions },
  compare: {
    defaults: { tool: 'compare', measure: 'open_tickets', axis: 'queue', prior: 'Billing', current: 'Technical support' },
    options: queueOptions,
  },
});

// ───────── 4. A daily series ─────────

export const orderDays = ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02', '2026-03-03'];

export const dailyOrders = makeModel([
  { name: 'date', role: 'time', format: 'YYYY-MM-DD', values: orderDays },
  { name: 'orders', role: 'measure', values: [120, 95, 130, 141, 150] },
]);

const orderOptions: SelectionOptions = {
  measures: [option('orders', 'Orders')],
  axes: [timeAxis('date', 'Date', 'day', orderDays)],
  groupBy: [],
  slices: [],
};

export const orderEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'orders' }, options: orderOptions },
  compare: {
    defaults: { tool: 'compare', measure: 'orders', axis: 'date', prior: '2026-03-02', current: '2026-03-03' },
    options: orderOptions,
  },
});

// ───────── 5. A multi-series chart read into rows: category labels, a series, a value ─────────

export const chartRows = makeModel([
  { name: 'category', role: 'dimension', label: 'Month', values: ['Jan', 'Feb', 'Mar', 'Jan', 'Feb', 'Mar'] },
  { name: 'series', role: 'dimension', values: ['Hardware', 'Hardware', 'Hardware', 'Services', 'Services', 'Services'] },
  { name: 'value', role: 'measure', label: 'Net sales (USD)', values: [10, 12, 9, 4, 5, 8] },
]);

const chartOptions: SelectionOptions = {
  measures: [option('value', 'Net sales (USD)')],
  axes: [categoryAxis('category', 'Month', ['Jan', 'Feb', 'Mar']), categoryAxis('series', 'Series', ['Hardware', 'Services'])],
  groupBy: [option('series', 'Series'), option('category', 'Month')],
  slices: [
    sliceOption('category', 'Month', 'category', ['Jan', 'Feb', 'Mar']),
    sliceOption('series', 'Series', 'category', ['Hardware', 'Services']),
  ],
};

export const chartEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'value', slice: { series: 'Hardware' } }, options: chartOptions },
  rank: {
    defaults: { tool: 'rank', measure: 'value', by: 'series', slice: { category: 'Mar' }, order: 'asc', limit: 2 },
    options: chartOptions,
  },
  compare: {
    defaults: { tool: 'compare', measure: 'value', axis: 'category', prior: 'Feb', current: 'Mar', slice: { series: 'Services' } },
    options: chartOptions,
  },
});

// ───────── 6. Revenue by region and product over two years, with fields that must stay out ─────────

const longMonths = ['2025-02', '2025-03', '2026-02', '2026-03'];

export const twoYears = makeModel([
  { name: 'month', role: 'time', values: longMonths.flatMap((month) => [month, month]) },
  { name: 'sales_region', role: 'dimension', values: ['North America', 'EMEA', 'North America', 'EMEA', 'North America', 'EMEA', 'North America', 'EMEA'] },
  { name: 'productLine', role: 'dimension', label: 'Product line', values: ['Hardware', 'Services', 'Services', 'Hardware', 'Hardware', 'Services', 'Services', null] },
  { name: 'net_revenue', role: 'measure', unit: 'USD', values: [10, 20, 30, 40, 50, 60, 70, 80] },
  { name: 'gross_margin', role: 'measure', unit: '%', values: [40, 41, 42, 43, 44, 45, 46, 47] },
  { name: 'account_id', role: 'id', values: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'] },
  { name: 'owner_email', role: 'dimension', hidden: true, values: ['x@example.test', 'y@example.test', 'x@example.test', 'y@example.test', 'x@example.test', 'y@example.test', 'x@example.test', 'y@example.test'] },
  { name: 'notes', role: 'dimension', usable: false, values: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] },
  { name: 'internal', role: 'ignore', values: [1, 2, 3, 4, 5, 6, 7, 8] },
]);

const twoYearOptions: SelectionOptions = {
  measures: [option('net_revenue', 'Net revenue'), option('gross_margin', 'Gross margin')],
  axes: [timeAxis('month', 'Month', 'month', longMonths)],
  groupBy: [option('sales_region', 'Sales region'), option('productLine', 'Product line')],
  slices: [
    sliceOption('month', 'Month', 'time', longMonths),
    sliceOption('sales_region', 'Sales region', 'category', ['North America', 'EMEA']),
    sliceOption('productLine', 'Product line', 'category', ['Hardware', 'Services']),
  ],
};

export const twoYearEligibility = makeEligibility({
  summary: { defaults: { tool: 'summary', measure: 'net_revenue', slice: { sales_region: 'North America', month: '2025-03' } }, options: twoYearOptions },
  rank: {
    defaults: { tool: 'rank', measure: 'net_revenue', by: 'productLine', slice: { month: '2025-03', sales_region: 'EMEA' } },
    options: twoYearOptions,
  },
  compare: {
    defaults: { tool: 'compare', measure: 'gross_margin', axis: 'month', prior: '2025-03', current: '2026-03', slice: { sales_region: 'EMEA' } },
    options: twoYearOptions,
  },
  contribution: {
    defaults: { tool: 'contribution', prior: '2025-02', current: '2025-03' },
    options: { measures: [option('net_revenue', 'Net revenue')], axes: twoYearOptions.axes, groupBy: [option('sales_region', 'Sales region')], slices: [] },
  },
});
