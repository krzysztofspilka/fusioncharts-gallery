/**
 * readChart: a supported host chart as flat rows with source locators.
 *
 * Read-only. The chart's options, data and rendering are never touched; the only calls
 * made on it are `chartType()` and `getJSONData()`.
 *
 * How FusionCharts 4.2.3 lays the data out (checked against the package):
 *   - Single series (`line`, `column2d`, `bar2d`): points are `data[]`. An entry flagged
 *     `vline` is a vertical line, not a point.
 *   - Multi-series (`msline`, `mscolumn2d`, `msbar2d`): the category axis is
 *     `categories[0].category` without its vertical-line entries, and `dataset[s].data[k]`
 *     belongs to the k-th remaining category. A series with fewer values than categories
 *     leaves the rest unplotted; values beyond the last category are not plotted.
 *
 * Locators: `categoryIndex` is the index in the source array that names the category
 * (`data[]` for single series, `categories[0].category[]` for multi-series), so a
 * vertical line never renumbers the points around it. In a multi-series chart the value
 * sits at `dataset[seriesIndex].data[k]`, where k counts the categories before it.
 */
import type { ChartInstance, ChartPoint, ChartReading, Diagnostic, FieldHint, ReadChartFn, Row } from '../types';
import type { FcChart, JsonObject } from './fc-types';
import { asChart, isDisposed, isRecord } from './fc-types';
import type { InputSeparators, ValueNote } from './json';
import { attr, cleanText, inputSeparators, pluckNumber, readValue, vlineVerdict } from './json';
import type { SeriesFacts } from './visibility';
import { fingerprint, resolveVisibility, seriesFacts } from './visibility';

const SINGLE_SERIES_TYPES: ReadonlySet<string> = new Set(['line', 'column2d', 'bar2d']);
const MULTI_SERIES_TYPES: ReadonlySet<string> = new Set(['msline', 'mscolumn2d', 'msbar2d']);
const LINE_FAMILY: ReadonlySet<string> = new Set(['line', 'msline']);
const CURRENCY_SYMBOLS: ReadonlySet<string> = new Set(['$', '€', '£', '¥']);

const FALLBACK_TITLE = 'Chart';

/** True for the six chart types readChart supports. Expects the lower-case alias from chartTypeOf. */
export function isSupportedChartType(chartType: string): boolean {
  return SINGLE_SERIES_TYPES.has(chartType) || MULTI_SERIES_TYPES.has(chartType);
}

/**
 * The chart's type alias in lower case, or "" when it cannot be read (not a chart,
 * disposed, or a throwing `chartType()`). Never throws.
 */
export function chartTypeOf(chart: ChartInstance | FcChart): string {
  try {
    const instance = asChart(chart);
    if (!instance || typeof instance.chartType !== 'function') return '';
    const type = instance.chartType();
    return typeof type === 'string' ? type.toLowerCase() : '';
  } catch {
    return '';
  }
}

function jsonOf(chart: FcChart): JsonObject | null {
  try {
    if (typeof chart.getJSONData !== 'function') return null;
    const data = chart.getJSONData();
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

function titleOf(json: JsonObject | null): string {
  return (json && cleanText(attr(attr(json, 'chart'), 'caption'))) ?? FALLBACK_TITLE;
}

function unsupported(
  chartType: string,
  title: string,
  code: string,
  severity: Diagnostic['severity'],
  reason: string,
): ChartReading {
  return {
    supported: false,
    chartType,
    reason,
    title,
    rows: [],
    points: [],
    hints: {},
    visibility: 'unknown',
    diagnostics: [{ code, severity, message: reason }],
  };
}

// ─── Series: what the JSON declares, before any rows are read ────────────────

interface SeriesLayout {
  chartType: string;
  json: JsonObject;
  chartAttributes: unknown;
  singleSeries: boolean;
  /** Multi-series only: the `dataset` array. Null when it is missing. */
  datasets: unknown[] | null;
  series: SeriesFacts[];
}

function layoutOf(chartType: string, json: JsonObject): SeriesLayout {
  const chartAttributes = attr(json, 'chart');
  const lineFamily = LINE_FAMILY.has(chartType);
  if (SINGLE_SERIES_TYPES.has(chartType)) {
    return {
      chartType,
      json,
      chartAttributes,
      singleSeries: true,
      datasets: null,
      // The single series is built from `data[]` and carries no attributes of its own.
      series: [seriesFacts(undefined, chartAttributes, lineFamily)],
    };
  }
  const datasets = attr(json, 'dataset');
  const list = Array.isArray(datasets) ? datasets : null;
  return {
    chartType,
    json,
    chartAttributes,
    singleSeries: false,
    datasets: list,
    series: (list ?? []).map((dataset) =>
      isRecord(dataset)
        ? seriesFacts(dataset, chartAttributes, lineFamily)
        : { rawName: undefined, startsVisible: false, inLegend: false },
    ),
  };
}

function readableLayout(chart: FcChart): SeriesLayout | null {
  if (isDisposed(chart)) return null;
  const chartType = chartTypeOf(chart);
  if (!isSupportedChartType(chartType)) return null;
  const json = jsonOf(chart);
  return json ? layoutOf(chartType, json) : null;
}

/** For the watcher: the current visibility verdict in a comparable form. */
export function visibilityFingerprint(chart: FcChart): string | undefined {
  const layout = readableLayout(chart);
  if (!layout) return undefined;
  return fingerprint(resolveVisibility(chart, layout.series, layout.chartAttributes, layout.singleSeries));
}

/** For the watcher: what is needed to interpret a legend click on this chart. */
export function legendFacts(chart: FcChart): { interactive: boolean; series: SeriesFacts[] } | null {
  const layout = readableLayout(chart);
  if (!layout || layout.singleSeries) return null;
  return {
    interactive: pluckNumber(attr(layout.chartAttributes, 'interactivelegend'), 1) !== 0,
    series: layout.series,
  };
}

// ─── Hints ───────────────────────────────────────────────────────────────────

function hintsFor(json: JsonObject, multiSeries: boolean): Record<string, FieldHint> {
  const chartAttributes = attr(json, 'chart');
  const value: FieldHint = {
    role: 'measure',
    type: 'number',
    label:
      cleanText(attr(chartAttributes, 'yaxisname')) ?? cleanText(attr(chartAttributes, 'caption')) ?? 'Value',
  };
  const prefix = cleanText(attr(chartAttributes, 'numberprefix'));
  const suffix = cleanText(attr(chartAttributes, 'numbersuffix'));
  if (suffix === '%') {
    value.unit = '%';
    value.percentScale = 'percent';
  } else if (prefix !== null && CURRENCY_SYMBOLS.has(prefix)) {
    value.unit = prefix;
  }
  const hints: Record<string, FieldHint> = {
    category: { label: cleanText(attr(chartAttributes, 'xaxisname')) ?? 'Category' },
  };
  if (multiSeries) hints.series = { role: 'dimension', label: 'Series' };
  hints.value = value;
  return hints;
}

// ─── Rows ────────────────────────────────────────────────────────────────────

class ValueTally {
  total = 0;
  notNumeric = 0;
  leadingNumber = 0;

  add(note: ValueNote): void {
    this.total += 1;
    if (note === 'not-numeric') this.notNumeric += 1;
    else if (note === 'leading-number') this.leadingNumber += 1;
  }

  report(diagnostics: Diagnostic[]): void {
    if (this.notNumeric > 0) {
      diagnostics.push({
        code: 'chart-value-not-numeric',
        severity: 'warning',
        field: 'value',
        message: `${this.notNumeric} of ${this.total} plotted values are not numbers. FusionCharts draws them as gaps, so they were read as missing.`,
      });
    }
    if (this.leadingNumber > 0) {
      diagnostics.push({
        code: 'chart-value-leading-number',
        severity: 'warning',
        field: 'value',
        message: `${this.leadingNumber} of ${this.total} plotted values are text that only starts with a number (for example a number with a unit or a thousands separator). FusionCharts plots the leading number, and that is the value that was read.`,
      });
    }
  }
}

interface RowSet {
  rows: Row[];
  points: ChartPoint[];
}

type SingleResult = { ok: true; set: RowSet } | { ok: false; code: string; reason: string };

function readSingleSeries(
  layout: SeriesLayout,
  separators: InputSeparators,
  tally: ValueTally,
  diagnostics: Diagnostic[],
): SingleResult {
  const data = attr(layout.json, 'data');
  if (!Array.isArray(data)) {
    return {
      ok: false,
      code: 'chart-data-not-standard',
      reason: `This ${layout.chartType} chart has no "data" array, so there are no plotted points to read.`,
    };
  }
  const rows: Row[] = [];
  const points: ChartPoint[] = [];
  let malformed = 0;
  for (let index = 0; index < data.length; index += 1) {
    const entry: unknown = data[index];
    if (!isRecord(entry)) {
      malformed += 1;
      rows.push({ category: null, value: null });
      points.push({ seriesIndex: 0, categoryIndex: index });
      continue;
    }
    const verdict = vlineVerdict(entry);
    if (verdict === 'yes') continue;
    if (verdict === 'ambiguous') {
      return {
        ok: false,
        code: 'chart-vline-ambiguous',
        reason: `Entry ${index} of "data" has a "vline" value that FusionCharts reads inconsistently, so labels and values on this chart cannot be matched reliably. Use "1" for a vertical line or remove the attribute.`,
      };
    }
    const label = cleanText(attr(entry, 'label'));
    const read = readValue(attr(entry, 'value'), separators);
    tally.add(read.note);
    rows.push({ category: label, value: read.value });
    points.push(label === null ? { seriesIndex: 0, categoryIndex: index } : { seriesIndex: 0, categoryIndex: index, category: label });
  }
  if (malformed > 0) {
    diagnostics.push({
      code: 'chart-entry-not-object',
      severity: 'warning',
      message: `${malformed} of ${data.length} entries in "data" are not objects and were read as points without a label or a value.`,
    });
  }
  return { ok: true, set: { rows, points } };
}

interface Category {
  /** Index in `categories[0].category`. */
  sourceIndex: number;
  label: string | null;
}

type CategoriesResult = { ok: true; categories: Category[] } | { ok: false; code: string; reason: string };

function readCategories(layout: SeriesLayout): CategoriesResult {
  const groups = attr(layout.json, 'categories');
  const first: unknown = Array.isArray(groups) ? groups[0] : undefined;
  const list = attr(first, 'category');
  if (!Array.isArray(list)) {
    return {
      ok: false,
      code: 'chart-data-not-standard',
      reason: `This ${layout.chartType} chart has no "categories[0].category" array, so its values cannot be matched to categories.`,
    };
  }
  const categories: Category[] = [];
  for (let index = 0; index < list.length; index += 1) {
    const entry: unknown = list[index];
    // The category axis drops every entry with a truthy `vline`.
    if (isRecord(entry) && vlineVerdict(entry) !== 'no') continue;
    categories.push({ sourceIndex: index, label: cleanText(attr(entry, 'label')) });
  }
  return { ok: true, categories };
}

function seriesNames(datasets: readonly unknown[]): string[] {
  return datasets.map((dataset, index) => cleanText(attr(dataset, 'seriesname')) ?? `Series ${index + 1}`);
}

function readMultiSeries(
  datasets: readonly unknown[],
  categories: readonly Category[],
  names: readonly string[],
  visible: readonly boolean[],
  separators: InputSeparators,
  tally: ValueTally,
  diagnostics: Diagnostic[],
): RowSet {
  const rows: Row[] = [];
  const points: ChartPoint[] = [];
  let malformedSeries = 0;
  let unplotted = 0;
  for (let seriesIndex = 0; seriesIndex < datasets.length; seriesIndex += 1) {
    const dataset: unknown = datasets[seriesIndex];
    if (!isRecord(dataset)) {
      malformedSeries += 1;
      continue;
    }
    if (!visible[seriesIndex]) continue;
    const series = names[seriesIndex];
    const data = attr(dataset, 'data');
    const values: readonly unknown[] = Array.isArray(data) ? data : [];
    if (values.length > categories.length) unplotted += values.length - categories.length;
    for (let position = 0; position < categories.length; position += 1) {
      const category = categories[position];
      const entry: unknown = values[position];
      const read = isRecord(entry)
        ? readValue(attr(entry, 'value'), separators)
        : { value: null, note: entry === undefined || entry === null ? ('missing' as const) : ('not-numeric' as const) };
      tally.add(read.note);
      rows.push({ category: category.label, series, value: read.value });
      const point: ChartPoint = { seriesIndex, categoryIndex: category.sourceIndex, series };
      if (category.label !== null) point.category = category.label;
      points.push(point);
    }
  }
  if (malformedSeries > 0) {
    diagnostics.push({
      code: 'chart-series-not-object',
      severity: 'warning',
      message: `${malformedSeries} of ${datasets.length} entries in "dataset" are not objects and were skipped.`,
    });
  }
  if (unplotted > 0) {
    diagnostics.push({
      code: 'chart-values-beyond-categories',
      severity: 'info',
      message: `${unplotted} values lie beyond the last category. FusionCharts does not plot them, so they were not read.`,
    });
  }
  return { rows, points };
}

// ─── readChart ───────────────────────────────────────────────────────────────

export const readChart: ReadChartFn = (chart) => {
  const instance = asChart(chart);
  if (!instance) {
    return unsupported('', FALLBACK_TITLE, 'chart-unreadable', 'warning', 'This is not a FusionCharts chart instance.');
  }
  if (isDisposed(instance)) {
    return unsupported('', FALLBACK_TITLE, 'chart-disposed', 'info', 'This chart has been disposed.');
  }

  const chartType = chartTypeOf(instance);
  const json = jsonOf(instance);
  const title = titleOf(json);

  if (!isSupportedChartType(chartType)) {
    return unsupported(
      chartType,
      title,
      'unsupported-chart-type',
      'info',
      chartType === ''
        ? 'The chart type could not be read from this chart.'
        : `Chart type "${chartType}" is not supported. Supported types are line, column2d, bar2d, msline, mscolumn2d and msbar2d.`,
    );
  }
  if (!json) {
    return unsupported(chartType, title, 'chart-data-unreadable', 'warning', 'The chart data could not be read as FusionCharts JSON.');
  }

  const layout = layoutOf(chartType, json);
  const separators = inputSeparators(layout.chartAttributes);
  const diagnostics: Diagnostic[] = [];
  const tally = new ValueTally();
  const verdict = resolveVisibility(instance, layout.series, layout.chartAttributes, layout.singleSeries);

  let set: RowSet;
  if (layout.singleSeries) {
    const single = readSingleSeries(layout, separators, tally, diagnostics);
    if (!single.ok) return unsupported(chartType, title, single.code, 'warning', single.reason);
    // The one series can only be hidden by chart attributes (a line with drawing switched off).
    if (verdict.visible[0]) {
      set = single.set;
    } else {
      set = { rows: [], points: [] };
      diagnostics.push({
        code: 'chart-series-hidden',
        severity: 'info',
        message: 'The series is switched off on this chart (drawLines is 0), so no points are visible and none were read.',
      });
    }
  } else {
    if (!layout.datasets) {
      return unsupported(
        chartType,
        title,
        'chart-data-not-standard',
        'warning',
        `This ${chartType} chart has no "dataset" array, so there are no plotted series to read.`,
      );
    }
    const categories = readCategories(layout);
    if (!categories.ok) return unsupported(chartType, title, categories.code, 'warning', categories.reason);
    const names = seriesNames(layout.datasets);
    set = readMultiSeries(layout.datasets, categories.categories, names, verdict.visible, separators, tally, diagnostics);

    const hidden = names.filter((_, index) => isRecord(layout.datasets?.[index]) && !verdict.visible[index]);
    if (hidden.length > 0) {
      diagnostics.push({
        code: 'chart-series-hidden',
        severity: 'info',
        field: 'series',
        message: `${hidden.length} of ${names.length} series are hidden on the chart and were left out: ${hidden.join(', ')}.`,
      });
    }
  }

  tally.report(diagnostics);
  if (!verdict.proven) {
    diagnostics.push({
      code: 'chart-visibility-unknown',
      severity: 'warning',
      field: 'series',
      message:
        'FusionLens cannot establish which series are visible on this chart after a legend interaction. The rows hold the series the chart data starts with, and tools that depend on them must stay disabled.',
    });
  }

  return {
    supported: true,
    chartType,
    title,
    rows: set.rows,
    points: set.points,
    hints: hintsFor(json, !layout.singleSeries),
    visibility: verdict.proven ? 'proven' : 'unknown',
    diagnostics,
  };
};
