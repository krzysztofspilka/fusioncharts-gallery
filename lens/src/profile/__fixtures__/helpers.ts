/** Test helpers for the profiler. Not part of the build. */
import { snapshotFromChart, snapshotFromRows } from '../../core/snapshot';
import type { ChartPoint, DataModel, DatasetOptions, FieldHint, ProfileInput, Row, Snapshot } from '../../types';
import { profile } from '../index';

type Extra = Pick<ProfileInput, 'adapterHints' | 'sessionMapping'>;

export function rowsSnapshot(rows: readonly unknown[], revision = 1): Snapshot {
  return snapshotFromRows(rows, revision).snapshot;
}

/** Profile raw rows as `explore(element, rows, dataset)` would. */
export function profileRows(rows: readonly unknown[], dataset: DatasetOptions = {}, extra: Extra = {}): DataModel {
  return profile({ snapshot: rowsSnapshot(rows), dataset, ...extra });
}

/** A chart snapshot shaped like the standard adapter's reading: category, series (multi-series only), value. */
export function chartSnapshot(rows: Row[], revision = 1): Snapshot {
  const seriesNames = [...new Set(rows.map((row) => row.series).filter((name): name is string => typeof name === 'string'))];
  const categories = [...new Set(rows.map((row) => String(row.category)))];
  const points: ChartPoint[] = rows.map((row) => {
    const point: ChartPoint = {
      seriesIndex: typeof row.series === 'string' ? seriesNames.indexOf(row.series) : 0,
      categoryIndex: categories.indexOf(String(row.category)),
      category: String(row.category),
    };
    if (typeof row.series === 'string') point.series = row.series;
    return point;
  });
  return snapshotFromChart(
    { supported: true, chartType: 'mscolumn2d', title: 'Chart', rows, points, hints: {}, visibility: 'proven', diagnostics: [] },
    revision,
  );
}

/** What the standard adapter says: a label for the category axis, and roles for series and value. */
export const CHART_HINTS: Record<string, FieldHint> = {
  category: { label: 'Month' },
  series: { role: 'dimension', label: 'Region' },
  value: { role: 'measure', type: 'number', label: 'Revenue' },
};

export function profileChart(rows: Row[], dataset: DatasetOptions = {}, extra: Extra = { adapterHints: CHART_HINTS }): DataModel {
  return profile({ snapshot: chartSnapshot(rows), dataset, ...extra });
}

export const codesOf = (model: DataModel): string[] => model.diagnostics.map((diagnostic) => diagnostic.code);

/** The spec's acceptance fixture and its dataset declaration ("Revenue by region"). */
export const REVENUE_ROWS = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

export const REVENUE_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

/** The measure column as plain strings, with null for a missing value. */
export function decimals(model: DataModel, field: string): (string | null)[] {
  const column = model.columns[field];
  if (column?.kind !== 'measure') throw new Error(`${field} is not a measure column`);
  return column.values.map((value) => (value === null ? null : value.toString()));
}
