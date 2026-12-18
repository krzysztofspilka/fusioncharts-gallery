/**
 * renderEstimate: the words, the evidence and the brief of a statistic or an estimate.
 *
 * Every answer carries its label ("Statistic" or "Estimate") in the brief and in the
 * evidence; the surfaces show it beside the sentence. Estimates are never stated as fact:
 * every figure is "about", a projection is "would be", and the range, its level and how it
 * was computed travel with it. A statistic states its method and population; a mean that
 * does not terminate is "about".
 */
import { Decimal } from '../core/decimal';
import { formatTimeKey } from '../core/time';
import { getFormatter } from '../render/format';
import type { LensFormatter } from '../render/format';
import { fieldBook, sliceText, slicePhrase } from '../render/shared';
import type { Env } from '../render/shared';
import type { EvidenceColumn, EvidenceRow, EvidenceTable, MetricRef, ScopeLine, SourceRef, WorkStep } from '../types';
import { perAdjective, stepNoun } from './series';
import type {
  AnomaliesResult, ControlLimitsResult, CorrelationResult, DistributionResult, EstimateChart, EstimateIssue, EstimateOk,
  EstimateResult, ForecastResult, RenderedEstimate, SpreadResult, StatisticsResult, TrendResult,
} from './types';
import { ESTIMATE_LABELS } from './types';

export const KIND_LABELS = { statistic: 'Statistic', estimate: 'Estimate' } as const;
/** Said with every projection. */
export const NOT_A_PREDICTION = 'Lens does not say whether this will happen: the range shows how far it could reasonably go if the pattern held.';
export const NOT_A_CAUSE = 'Moving together does not show that one causes the other.';

interface Context {
  locale: string;
  origin: 'rows' | 'chart';
}

interface Words {
  f: LensFormatter;
  env: Env;
  metric: MetricRef;
}

const scaleOf = (value: string): number => Decimal.parse(value)?.normalize().scale ?? 0;
const capital = (text: string): string => (text.length > 0 ? text.charAt(0).toUpperCase() + text.slice(1) : text);
const lowerName = (label: string): string => (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);
const plural = (count: number, one: string, many = `${one}s`): string => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

function words(result: { metric: MetricRef; fields: EstimateOk['fields'] }, context: Context): Words {
  const f = getFormatter(context.locale);
  const env: Env = {
    f,
    origin: context.origin === 'chart' ? 'chart' : 'rows',
    balance: result.metric.aggregation === 'balance',
    fields: fieldBook(result.fields, []),
    dates: new Map(),
  };
  return { f, env, metric: result.metric };
}

/** A value in the metric's unit, at its own precision. */
function value(w: Words, amount: string, digits?: number): string {
  return w.f.measure(amount, w.metric, { fractionDigits: digits ?? scaleOf(amount) });
}

function change(w: Words, amount: string, signed = false): string {
  const shown = signed ? amount : amount.replace(/^-/, '');
  return w.f.change(shown, w.metric, { fractionDigits: scaleOf(amount), signed });
}

/** Fraction digits that show every one of `amounts` at its own precision. */
const digitsOf = (...amounts: string[]): number => Math.max(0, ...amounts.map(scaleOf));

/**
 * "$96,000 to $121,000", "3.29% to 4.42%", "11 to 33.9 percentage points", "40 to 52 users":
 * a range with its unit said once where the unit is a word.
 */
function between(w: Words, lower: string, upper: string, kind: 'value' | 'change', signed = false): string {
  const digits = digitsOf(lower, upper);
  const unitKind = w.f.unitKind(w.metric);
  const wordy = unitKind === 'word' || (kind === 'change' && w.metric.isRate);
  const format = (amount: string, unit: 'full' | 'none'): string =>
    kind === 'change'
      ? w.f.change(signed ? amount : amount.replace(/^-/, ''), w.metric, { fractionDigits: digits, signed, unit })
      : w.f.measure(amount, w.metric, { fractionDigits: digits, unit });
  return wordy ? `${format(lower, 'none')} to ${format(upper, 'full')}` : `${format(lower, 'full')} to ${format(upper, 'full')}`;
}

/** "on March 2, 2026", "in March 2026": a time key as the object of a sentence. */
function atKey(w: Words, result: EstimateOk, key: string): string {
  const axis = result.inputs.axis;
  if (axis.kind === 'time') return `${axis.grain === 'month' ? 'in' : 'on'} ${keyText(w, result, key)}`;
  return `for ${key}`;
}

function keyText(w: Words, result: EstimateOk, key: string, style: 'long' | 'short' = 'long'): string {
  const axis = result.inputs.axis;
  if (axis.kind === 'time' && axis.grain) return w.f.timeKey(key, axis.grain, style);
  return key;
}

/** "Over the 12 complete months, January 2026 to December 2026". */
function populationPhrase(w: Words, result: EstimateOk): string {
  const { axis, points, completeness } = result.inputs;
  const n = points.length;
  const first = points[0]?.key;
  const last = points[n - 1]?.key;
  if (axis.kind === 'time') {
    const per = stepNoun(axis);
    const which = completeness === 'declared' ? 'complete ' : '';
    const span = first && last && first !== last ? ` from ${keyText(w, result, first)} to ${keyText(w, result, last)}` : '';
    return `the ${n} ${which}${per}${n === 1 ? '' : 's'}${span}`;
  }
  if (axis.kind === 'category') return `the ${n} ${lowerName(axis.label)} values`;
  return `the ${n} rows`;
}

function filtersPhrase(w: Words, result: EstimateOk): string {
  const filters = { ...result.inputs.filters };
  // A window on the axis ("in March" on daily values) is said by the population phrase, not again here.
  delete filters[result.inputs.axis.field];
  return slicePhrase(w.env, filters);
}

function inputsLine(w: Words, result: EstimateOk): string {
  const { excluded, adds, completeness, axis } = result.inputs;
  const parts = [capital(populationPhrase(w, result))];
  if (adds) parts.push(`each value adds ${plural(adds.count, lowerName(adds.label))}`);
  if (completeness === 'undeclared') parts.push(`no ${lowerName(axis.label)} is declared complete, so the values are taken as supplied`);
  for (const item of excluded) {
    parts.push(`${keyText(w, result, item.key)} left out: ${item.reason === 'incomplete' ? 'not declared complete' : 'no value'}`);
  }
  return parts.join('; ');
}

function sourceCount(result: EstimateOk): number {
  const seen = new Set<string>();
  for (const point of result.inputs.points) for (const ref of point.sources) seen.add(refId(ref));
  return seen.size;
}

const refId = (ref: SourceRef): string => (ref.kind === 'row' ? `row:${ref.row}` : `point:${ref.seriesIndex}:${ref.categoryIndex}:${ref.row}`);

function sourceLine(result: EstimateOk, context: Context): ScopeLine {
  const count = sourceCount(result);
  const from = context.origin === 'chart' ? 'the chart' : 'the supplied rows';
  return { label: 'Source values', value: `${count.toLocaleString('en-US')} value${count === 1 ? '' : 's'} from ${from}, revision ${result.revision}` };
}

function rangeLine(w: Words, result: EstimateOk, lower: string, upper: string, kind: 'value' | 'change' | 'ratio'): ScopeLine | null {
  const range = result.range;
  if (!range) return null;
  const shown = kind === 'ratio'
    ? `${w.f.number(lower, { fractionDigits: 2 })} to ${w.f.number(upper, { fractionDigits: 2 })}`
    : between(w, lower, upper, kind, kind === 'change');
  const level = range.level > 0 ? `${Math.round(range.level * 1000) / 10}% range` : 'Usual band';
  return { label: 'Range', value: `${level}: about ${shown}. Computed as ${range.how}.` };
}

function evidenceOf(w: Words, result: EstimateOk, context: Context, range: ScopeLine | null): ScopeLine[] {
  const lines: ScopeLine[] = [
    { label: 'Label', value: `${KIND_LABELS[result.kind]}: ${result.kind === 'statistic' ? 'an exact descriptive figure that rests on a summarising choice' : 'a model-based figure, not a checked one'}` },
    { label: 'Metric', value: `${w.metric.label}${w.metric.isRate ? ' (%)' : w.metric.unit ? ` (${w.metric.currency ?? w.metric.unit})` : ''}` },
    { label: 'Method', value: result.methodText },
    { label: 'Inputs', value: inputsLine(w, result) },
  ];
  const filters = sliceText(w.env, result.inputs.filters);
  lines.push({ label: 'Slice', value: filters });
  if (result.formula) lines.push({ label: 'Formula', value: result.formula });
  if (result.fit) {
    lines.push({ label: 'Fit', value: `R² ${w.f.number(String(result.fit.r2), { fractionDigits: 2 })}; residual spread about ${result.method === 'forecast' || result.method === 'trend' ? change(w, result.fit.residualSd) : result.fit.residualSd}` });
  }
  if (range) lines.push(range);
  if (result.assumptions.length > 0) lines.push({ label: 'Assumptions', value: result.assumptions.join(' ') });
  lines.push(sourceLine(result, context));
  return lines;
}

// ───────── Tables ─────────

function table(w: Words, result: EstimateOk, extra: { key: string; label: string; numeric: boolean; cell(key: string, index: number): string; sort?(key: string, index: number): number | string | null }[], extraRows: EvidenceRow[] = []): EvidenceTable {
  const axis = result.inputs.axis;
  const columns: EvidenceColumn[] = [
    { key: 'key', label: axis.kind === 'row' ? 'Row' : axis.label, numeric: false },
    { key: 'value', label: w.metric.label, numeric: true },
    ...extra.map((column) => ({ key: column.key, label: column.label, numeric: column.numeric })),
  ];
  const rows: EvidenceRow[] = result.inputs.points.map((point, index) => {
    const cells: Record<string, string> = { key: keyText(w, result, point.key, 'short'), value: value(w, point.value) };
    const sort: Record<string, number | string | null> = { key: point.key, value: Number(point.value) };
    for (const column of extra) {
      cells[column.key] = column.cell(point.key, index);
      sort[column.key] = column.sort ? column.sort(point.key, index) : cells[column.key] ?? null;
    }
    const ref = point.sources[0] ?? null;
    return { id: `e${index}`, cells, sort, source: point.sources.length > 1 ? `${point.sources.length} rows added` : ref ? sourceText(w, ref) : '', ref: point.sources.length === 1 ? ref : null };
  });
  return { caption: `Values used: ${w.metric.label}`, columns, rows: [...rows, ...extraRows] };
}

function sourceText(w: Words, ref: SourceRef): string {
  try {
    return w.f.sourceRef(ref);
  } catch {
    return '';
  }
}

// ───────── Methods ─────────

interface Parts {
  sentences: { text: string; figures: string[] }[];
  work: WorkStep[];
  table: EvidenceTable;
  range: ScopeLine | null;
  chart?: EstimateChart;
}

function meanText(w: Words, result: StatisticsResult): string {
  if (result.mean.exact && scaleOf(result.mean.value) <= 6) return value(w, result.mean.value);
  const values = result.inputs.points.map((point) => scaleOf(point.value));
  const shown = Math.max(...values, 0);
  const kind = w.f.unitKind(w.metric);
  const digits = kind === 'currency' || kind === 'symbol' ? Math.max(2, shown) : shown + 1;
  return `about ${value(w, result.mean.value, digits)}`;
}

/** "Over the 12 complete months from January 2026 to December 2026", "Across the 4 regions in March 2026". */
function overPhrase(w: Words, result: EstimateOk): string {
  const where = filtersPhrase(w, result);
  const axis = result.inputs.axis;
  const n = result.inputs.points.length;
  if (axis.kind === 'time') return `Over ${populationPhrase(w, result)}${where ? `, ${where}` : ''}`;
  if (axis.kind === 'category') return `Across the ${plural(n, lowerName(axis.label))}${where ? ` ${where}` : ''}`;
  return `Across the ${n} rows${where ? ` ${where}` : ''}`;
}

function statisticsParts(w: Words, result: StatisticsResult): Parts {
  const focus = result.request.focus ?? 'mean';
  const axis = result.inputs.axis;
  const n = result.count;
  const name = lowerName(w.metric.label);
  const mean = meanText(w, result);
  const median = value(w, result.median);
  const low = `${value(w, result.min.value)} (${keyText(w, result, result.min.key)})`;
  const high = `${value(w, result.max.value)} (${keyText(w, result, result.max.key)})`;
  const over = overPhrase(w, result);
  const per = stepNoun(axis);
  const what = axis.kind === 'time'
    ? result.averageBalance ? `the average ${name}` : `the average ${perAdjective(per) === per ? '' : `${perAdjective(per)} `}${name}`
    : `the unweighted mean ${name}`;
  const sentences: Parts['sentences'] = [];
  if (focus === 'median') {
    sentences.push({ text: `${over}, the median ${name} is ${median}.`, figures: ['median', 'count'] });
    sentences.push({ text: `The unweighted mean is ${mean}; the values run from ${low} to ${high}.`, figures: ['mean', 'min', 'max'] });
  } else if (focus === 'min' || focus === 'max') {
    sentences.push({ text: `${over}, the ${focus === 'min' ? 'lowest' : 'highest'} ${name} is ${focus === 'min' ? low : high}.`, figures: [focus, 'count'] });
    sentences.push({ text: `The unweighted mean is ${mean} and the median ${median}.`, figures: ['mean', 'median'] });
  } else {
    sentences.push({ text: `${over}, ${what} is ${mean}${axis.kind === 'time' ? ' (unweighted mean)' : ''}.`, figures: ['mean', 'count'] });
    sentences.push({ text: `The median is ${median}; the values run from ${low} to ${high}.`, figures: ['median', 'min', 'max'] });
  }
  const values = result.inputs.points.map((point) => point.value);
  const listed = values.length <= 12 ? values.map((item) => value(w, item)).join(' + ') : `${values.slice(0, 3).map((item) => value(w, item)).join(' + ')} + … (${values.length} values)`;
  const work: WorkStep[] = [
    { label: 'Sum', expression: listed, result: value(w, result.sum) },
    { label: 'Mean', expression: `${value(w, result.sum)} ÷ ${n}`, result: result.mean.exact ? value(w, result.mean.value) : `${meanText(w, result)} (does not terminate)` },
    { label: 'Median', expression: n % 2 === 1 ? `value ${(n + 1) / 2} of ${n} in order` : `average of values ${n / 2} and ${n / 2 + 1} of ${n} in order`, result: median },
  ];
  return { sentences, work, table: table(w, result, []), range: null };
}

function distributionParts(w: Words, result: DistributionResult): Parts {
  const n = result.inputs.points.length;
  const min = result.figures.find((figure) => figure.id === 'min');
  const max = result.figures.find((figure) => figure.id === 'max');
  const largest = Math.max(...result.bins.map((bin) => bin.count));
  const modal = result.bins.filter((bin) => bin.count === largest);
  const binText = (bin: DistributionResult['bins'][number]): string => `${value(w, bin.from)} to ${bin.closed ? '' : 'under '}${value(w, bin.to)}`;
  const bins = `${result.bins.length} bins of ${value(w, result.rule.width)}`;
  const second = modal.length === 1
    ? `The most common range is ${binText(modal[0] as DistributionResult['bins'][number])}, with ${largest} of the ${n} values (${bins}).`
    : modal.length === 2
      ? `The most common ranges are ${modal.map(binText).join(' and ')}, with ${largest} of the ${n} values each (${bins}).`
      : `No range stands out: the ${modal.length} fullest bins hold ${largest} of the ${n} values each (${bins}).`;
  const sentences: Parts['sentences'] = [
    { text: `${overPhrase(w, result)}, the values of ${lowerName(w.metric.label)} run from ${value(w, min?.value ?? '0')} to ${value(w, max?.value ?? '0')}; the median is ${value(w, result.median)}.`, figures: ['min', 'max', 'median', 'count'] },
    { text: second, figures: result.bins.map((_, index) => `bin:${index + 1}`) },
  ];
  const binTable: EvidenceTable = {
    caption: `Bins: ${w.metric.label}`,
    columns: [
      { key: 'bin', label: 'Range', numeric: false },
      { key: 'count', label: 'Values', numeric: true },
    ],
    rows: result.bins.map((bin, index) => ({ id: `b${index}`, cells: { bin: binText(bin), count: String(bin.count) }, sort: { bin: Number(bin.from), count: bin.count }, source: '', ref: null })),
  };
  const work: WorkStep[] = [
    { label: 'Bins', expression: `⌈log₂ ${n}⌉ + 1`, result: String(result.rule.count) },
    { label: 'Width', expression: `(${value(w, max?.value ?? '0')} − ${value(w, min?.value ?? '0')}) ÷ ${result.rule.count}, rounded up to a round width`, result: value(w, result.rule.width) },
    ...result.bins.map((bin) => ({ label: binText(bin), expression: '', result: plural(bin.count, 'value') })),
  ];
  return { sentences, work, table: binTable, range: null };
}

function fitWords(r2: number): string {
  const shown = r2.toFixed(2);
  if (r2 >= 0.7) return `The line fits closely (R² ${shown}).`;
  if (r2 >= 0.3) return `The line fits loosely (R² ${shown}): the values scatter widely around it.`;
  return `The line fits poorly (R² ${shown}): a straight line does not describe these values well.`;
}

function trendParts(w: Words, result: TrendResult): Parts {
  const lower = result.figures.find((figure) => figure.id === 'slope-lower')?.value ?? '0';
  const upper = result.figures.find((figure) => figure.id === 'slope-upper')?.value ?? '0';
  const per = result.per;
  const slope = Number(result.slope);
  const name = lowerName(w.metric.label);
  const over = overPhrase(w, result);
  const range = `95% range ${between(w, lower, upper, 'change', true)} a ${per}`;
  const size = w.f.change(result.slope.replace(/^-/, ''), w.metric, { fractionDigits: digitsOf(result.slope, lower, upper) });
  let lead: string;
  if (result.directionEstablished) {
    lead = `${over}, on a straight-line fit, ${name} ${slope >= 0 ? 'rose' : 'fell'} by about ${size} a ${per} (${range}).`;
  } else if (slope === 0) {
    lead = `${over}, on a straight-line fit, ${name} was about flat (${range}), so the data does not establish a direction.`;
  } else {
    lead = `${over}, on a straight-line fit, ${name} ${slope > 0 ? 'rose' : 'fell'} by about ${size} a ${per}, but the ${range} includes zero, so the data does not establish a direction.`;
  }
  const sentences: Parts['sentences'] = [
    { text: lead, figures: ['slope', 'slope-lower', 'slope-upper'] },
    { text: fitWords(result.r2), figures: ['r2'] },
  ];
  const fittedByKey = new Map(result.fitted.map((item) => [item.key, item.value]));
  const tableOut = table(w, result, [
    { key: 'fitted', label: 'On the line (about)', numeric: true, cell: (key) => value(w, fittedByKey.get(key) ?? '0'), sort: (key) => Number(fittedByKey.get(key) ?? 0) },
  ]);
  const work: WorkStep[] = [
    { label: 'Slope', expression: `Σ(t − t̄)(y − ȳ) ÷ Σ(t − t̄)², t = 0 … ${result.inputs.points.length - 1}`, result: `about ${change(w, result.slope, true)} a ${per}` },
    { label: 'Range of the slope', expression: result.range?.how ?? '', result: `about ${between(w, lower, upper, 'change', true)}` },
    { label: 'R²', expression: '1 − SSE ÷ SST', result: result.r2.toFixed(2) },
  ];
  const chart: EstimateChart = {
    kind: 'trend',
    measureLabel: w.metric.label,
    labels: result.inputs.points.map((point) => keyText(w, result, point.key, 'short')),
    actual: result.inputs.points.map((point) => Number(point.value)),
    line: result.fitted.map((item) => Number(item.value)),
    lineLabel: 'Straight-line fit (estimate)',
    ...chartUnits(w),
  };
  return { sentences, work, table: tableOut, range: rangeLine(w, result, lower, upper, 'change'), chart };
}

function chartUnits(w: Words): { numberPrefix?: string; numberSuffix?: string } {
  if (w.metric.isRate) return { numberSuffix: '%' };
  const unit = w.metric.currency ?? w.metric.unit ?? '';
  const symbols: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', $: '$', '€': '€', '£': '£', '¥': '¥' };
  const symbol = symbols[unit];
  return symbol ? { numberPrefix: symbol } : {};
}

function forecastParts(w: Words, result: ForecastResult, yesNo: boolean): Parts {
  const where = filtersPhrase(w, result);
  const n = result.inputs.points.length;
  const per = result.per;
  const name = lowerName(w.metric.label);
  const focus = result.points.find((point) => point.key === result.target) ?? result.points[0];
  const sentences: Parts['sentences'] = [];
  if (!focus) return { sentences: [{ text: 'There is nothing to project.', figures: [] }], work: [], table: table(w, result, []), range: null };
  const at = atKey(w, result, focus.key);
  const digits = digitsOf(focus.value, focus.lower, focus.upper);
  const range = `95% range ${between(w, focus.lower, focus.upper, 'value')}`;
  const subject = `${name}${where ? ` ${where}` : ''}`;
  if (result.model === 'linear') {
    sentences.push({
      text: `If the straight-line trend of the last ${n} ${per}s continued, ${subject} ${at} would be about ${value(w, focus.value, digits)} (${range}).`,
      figures: [`forecast:${focus.key}`, `lower:${focus.key}`, `upper:${focus.key}`],
    });
  } else {
    sentences.push({
      text: `There is no clear straight-line trend in the last ${n} ${per}s (R² ${result.r2.toFixed(2)}), so this uses the average of the last 3: if ${subject} stayed at that level, it would be about ${value(w, focus.value, digits)} ${at} (${range}).`,
      figures: ['r2', `forecast:${focus.key}`, `lower:${focus.key}`, `upper:${focus.key}`],
    });
  }
  const lastPoint = result.points[result.points.length - 1];
  if (!result.target && lastPoint && lastPoint.key !== focus.key) {
    sentences.push({
      text: `${capital(atKey(w, result, lastPoint.key))}, ${result.points.length} ${per}s ahead, it would be about ${value(w, lastPoint.value, digitsOf(lastPoint.value, lastPoint.lower, lastPoint.upper))} (95% range ${between(w, lastPoint.lower, lastPoint.upper, 'value')}); the range widens the further ahead it goes.`,
      figures: [`forecast:${lastPoint.key}`, `lower:${lastPoint.key}`, `upper:${lastPoint.key}`],
    });
  }
  const threshold = result.threshold;
  if (threshold) {
    const named = `the ${keyText(w, result, threshold.key)} ${lowerName(threshold.value)}`;
    const amount = threshold.amount !== undefined ? ` of ${value(w, threshold.amount)}` : '';
    if (threshold.verdict === 'over' || threshold.verdict === 'under') {
      sentences.push({
        text: `On this estimate it would be ${threshold.verdict} ${named}${amount}: the whole 95% range is ${threshold.verdict === 'over' ? 'above' : 'below'} it. That is an estimate, not a checked figure.`,
        figures: ['threshold'],
      });
    } else if (threshold.verdict === 'spans') {
      sentences.push({ text: `The 95% range includes ${named}${amount}, so this estimate does not say which side of it ${name} would fall.`, figures: ['threshold'] });
    } else {
      sentences.push({ text: `The data has no ${threshold.label} value "${threshold.value}" for ${keyText(w, result, threshold.key)}, so Lens gives no verdict against it.`, figures: [] });
    }
  }
  if (yesNo) sentences.push({ text: NOT_A_PREDICTION, figures: [] });
  const fittedByKey = new Map(result.fitted.map((item) => [item.key, item.value]));
  const extraRows: EvidenceRow[] = result.points.map((point, index) => ({
    id: `f${index}`,
    cells: { key: keyText(w, result, point.key, 'short'), value: '—', fitted: `about ${value(w, point.value)}`, range: between(w, point.lower, point.upper, 'value') },
    sort: { key: point.key, value: null, fitted: Number(point.value), range: Number(point.lower) },
    source: 'Forecast',
    ref: null,
  }));
  const tableOut = table(
    w,
    result,
    [
      { key: 'fitted', label: result.model === 'linear' ? 'On the line or forecast (about)' : 'Forecast (about)', numeric: true, cell: (key) => (fittedByKey.has(key) ? value(w, fittedByKey.get(key) as string) : '—'), sort: (key) => (fittedByKey.has(key) ? Number(fittedByKey.get(key)) : null) },
      { key: 'range', label: '95% range', numeric: true, cell: () => '—', sort: () => null },
    ],
    extraRows,
  );
  const work: WorkStep[] = [
    { label: 'Model', expression: result.methodText, result: result.model === 'linear' ? 'straight line' : '3-period average' },
    ...result.points.map((point) => ({ label: keyText(w, result, point.key, 'short'), expression: result.model === 'linear' ? `a + b × ${n - 1 + point.step}` : 'mean of the last 3', result: `about ${value(w, point.value)} (${between(w, point.lower, point.upper, 'value')})` })),
  ];
  const history = result.inputs.points;
  const labels = [...history.map((point) => keyText(w, result, point.key, 'short')), ...result.points.map((point) => keyText(w, result, point.key, 'short'))];
  const lastActual = Number(history[history.length - 1]?.value ?? 0);
  const pad = (count: number): null[] => Array.from({ length: count }, () => null);
  const chart: EstimateChart = {
    kind: 'forecast',
    measureLabel: w.metric.label,
    labels,
    actual: [...history.map((point) => Number(point.value)), ...pad(result.points.length)],
    line: result.model === 'linear'
      ? [...result.fitted.map((item) => Number(item.value)), ...result.points.map((point) => Number(point.value))]
      : [...pad(history.length - 1), lastActual, ...result.points.map((point) => Number(point.value))],
    lineLabel: result.model === 'linear' ? 'Trend and forecast (estimate)' : 'Forecast (estimate)',
    lower: [...pad(history.length - 1), lastActual, ...result.points.map((point) => Number(point.lower))],
    upper: [...pad(history.length - 1), lastActual, ...result.points.map((point) => Number(point.upper))],
    rangeLabel: '95% range',
    ...chartUnits(w),
  };
  return { sentences, work, table: tableOut, range: rangeLine(w, result, focus.lower, focus.upper, 'value'), chart };
}

const MAX_LISTED = 4;

function listed(items: readonly string[]): string {
  if (items.length <= MAX_LISTED) return items.join('; ');
  return `${items.slice(0, MAX_LISTED).join('; ')}; and ${items.length - MAX_LISTED} more`;
}

function anomaliesParts(w: Words, result: AnomaliesResult): Parts {
  const where = filtersPhrase(w, result);
  const n = result.inputs.points.length;
  const timeAxis = result.inputs.axis.kind === 'time';
  const across = timeAxis ? 'the rest of this series' : `the other ${lowerName(result.inputs.axis.label)} values`;
  const per = timeAxis ? stepNoun(result.inputs.axis) : 'value';
  const levels = result.flagged.filter((item) => item.basis === 'level');
  const changes = result.flagged.filter((item) => item.basis === 'change');
  const band = `about ${between(w, result.usual.lower, result.usual.upper, 'value')}`;
  const sentences: Parts['sentences'] = [];
  const subject = `${lowerName(w.metric.label)}${where ? ` ${where}` : ''}`;
  if (result.flagged.length === 0) {
    sentences.push({
      text: result.scale === 'none'
        ? `No ${subject} value is unusual: all ${n} are the same.`
        : `No ${subject} value is unusual compared with ${across}: all ${n} lie in the usual band of ${band}.`,
      figures: ['flagged', 'usual-lower', 'usual-upper'],
    });
  } else {
    const described = result.flagged.map((item) => {
      const at = keyText(w, result, item.key);
      if (item.basis === 'change') return `the ${item.direction === 'high' ? 'jump' : 'fall'} into ${at} (${change(w, item.change ?? '0', true)} from the ${per} before)`;
      return `${at} (${value(w, item.value)}, ${item.direction === 'high' ? 'far above' : 'far below'} the rest)`;
    });
    const what = [
      levels.length > 0 ? `${levels.length === 1 ? 'one value' : `${levels.length} values`}` : '',
      changes.length > 0 ? `${changes.length === 1 ? `one change from the ${per} before` : `${changes.length} changes from the ${per} before`}` : '',
    ].filter(Boolean).join(' and ');
    const verb = levels.length + changes.length === 1 ? 'is' : 'are';
    sentences.push({
      text: `In ${subject}, ${what} ${verb} unusual compared with ${across}: ${listed(described)}.`,
      figures: ['flagged', ...result.flagged.map((item) => `z:${item.basis}:${item.key}`)],
    });
    if (result.scale !== 'none') sentences.push({ text: `Values from ${band} count as usual here. Lens flags them; it does not say why.`, figures: ['usual-lower', 'usual-upper'] });
  }
  const byKey = new Map<string, string[]>();
  for (const item of result.flagged) {
    const list = byKey.get(item.key) ?? [];
    list.push(`${item.basis === 'change' ? 'change' : 'value'}, z ${item.z}`);
    byKey.set(item.key, list);
  }
  const tableOut = table(w, result, [
    { key: 'flag', label: 'Unusual?', numeric: false, cell: (key) => (byKey.has(key) ? `Yes: ${(byKey.get(key) as string[]).join('; ')}` : '—'), sort: (key) => (byKey.has(key) ? 1 : 0) },
  ]);
  const work: WorkStep[] = [
    { label: 'Median', expression: `middle of the ${n} values`, result: `about ${value(w, result.median)}` },
    { label: 'Usual band', expression: result.formula ?? '', result: band },
    ...result.flagged.map((item) => ({ label: keyText(w, result, item.key, 'short'), expression: item.basis === 'change' ? 'robust z of the change' : 'robust z of the value', result: `z ${item.z}` })),
  ];
  return { sentences, work, table: tableOut, range: rangeLine(w, result, result.usual.lower, result.usual.upper, 'value') };
}

function controlParts(w: Words, result: ControlLimitsResult): Parts {
  const n = result.inputs.points.length;
  const per = stepNoun(result.inputs.axis);
  const name = lowerName(w.metric.label);
  const sentences: Parts['sentences'] = [
    {
      text: `${overPhrase(w, result)}, the centre line for ${name} is about ${value(w, result.center)}; the warning limits are about ${between(w, result.warning.lower, result.warning.upper, 'value')} (±2σ) and the action limits about ${between(w, result.action.lower, result.action.upper, 'value')} (±3σ).`,
      figures: ['center', 'warning-lower', 'warning-upper', 'action-lower', 'action-upper'],
    },
  ];
  const action = result.outside.filter((item) => item.zone === 'action');
  const warning = result.outside.filter((item) => item.zone === 'warning');
  const list = (items: typeof result.outside): string => listed(items.map((item) => `${keyText(w, result, item.key)} (${value(w, item.value)})`)).replace(/; /g, ', ');
  if (result.outside.length === 0) {
    sentences.push({ text: `All ${n} ${per}s are inside the warning limits.`, figures: ['count'] });
  } else {
    const parts: string[] = [];
    if (action.length > 0) parts.push(`${action.length === 1 ? `one ${per} is` : `${action.length} ${per}s are`} outside the action limits: ${list(action)}`);
    if (warning.length > 0) parts.push(`${warning.length === 1 ? `one ${per} is` : `${warning.length} ${per}s are`} between the warning and the action limits: ${list(warning)}`);
    sentences.push({ text: `${capital(parts.join('; '))}.`, figures: ['outside-action', 'outside-warning'] });
  }
  const byKey = new Map(result.outside.map((item) => [item.key, item]));
  const tableOut = table(w, result, [
    { key: 'zone', label: 'Against the limits', numeric: false, cell: (key) => { const item = byKey.get(key); return item ? `${item.zone === 'action' ? 'Outside action' : 'Outside warning'} (${item.side})` : 'Inside'; } },
  ]);
  const work: WorkStep[] = [
    { label: 'Centre line', expression: `mean of the ${n} values`, result: `about ${value(w, result.center)}` },
    { label: 'σ', expression: 'average moving range ÷ 1.128', result: `about ${change(w, result.sigma)}` },
    { label: 'Warning limits', expression: 'mean ± 2σ', result: between(w, result.warning.lower, result.warning.upper, 'value') },
    { label: 'Action limits', expression: 'mean ± 3σ', result: between(w, result.action.lower, result.action.upper, 'value') },
  ];
  const labels = result.inputs.points.map((point) => keyText(w, result, point.key, 'short'));
  const chart: EstimateChart = {
    kind: 'control',
    measureLabel: w.metric.label,
    labels,
    actual: result.inputs.points.map((point) => Number(point.value)),
    line: labels.map(() => Number(result.center)),
    lineLabel: 'Centre line (estimate)',
    lower: labels.map(() => Number(result.action.lower)),
    upper: labels.map(() => Number(result.action.upper)),
    rangeLabel: 'Action limits (±3σ)',
    limits: [
      { value: Number(result.warning.lower), label: '−2σ', kind: 'warning' },
      { value: Number(result.warning.upper), label: '+2σ', kind: 'warning' },
    ],
    ...chartUnits(w),
  };
  return { sentences, work, table: tableOut, range: rangeLine(w, result, result.action.lower, result.action.upper, 'value'), chart };
}

function correlationParts(w: Words, result: CorrelationResult): Parts {
  const n = result.pairs.length;
  const a = lowerName(result.metric.label);
  const b = lowerName(result.versus.label);
  const lower = result.figures.find((figure) => figure.id === 'r-lower')?.value ?? '0';
  const upper = result.figures.find((figure) => figure.id === 'r-upper')?.value ?? '0';
  const num = (text: string): string => w.f.number(text, { fractionDigits: 2 });
  const r = `Pearson r is about ${num(result.r)} (95% range ${num(lower)} to ${num(upper)})`;
  const over = overPhrase(w, result);
  let lead: string;
  if (result.strength === 'none') lead = `${over}, ${a} and ${b} show no clear straight-line relationship: ${r}.`;
  else lead = `${over}, ${a} and ${b} ${result.direction === 'positive' ? 'moved together' : 'moved in opposite directions'}, ${result.strength}ly: ${r}.`;
  const sentences: Parts['sentences'] = [
    { text: lead, figures: ['r', 'r-lower', 'r-upper', 'pairs'] },
    { text: NOT_A_CAUSE, figures: [] },
  ];
  const versus = new Map(result.pairs.map((pair) => [pair.key, pair.y]));
  const other: Words = { ...w, metric: result.versus };
  const tableOut = table(w, result, [
    { key: 'versus', label: result.versus.label, numeric: true, cell: (key) => value(other, versus.get(key) ?? '0'), sort: (key) => Number(versus.get(key) ?? 0) },
  ]);
  const work: WorkStep[] = [
    { label: 'Pairs', expression: `the ${n} keys with a value for both`, result: String(n) },
    { label: 'r', expression: result.formula ?? '', result: `about ${num(result.r)}` },
    { label: '95% range', expression: result.range?.how ?? '', result: `${num(lower)} to ${num(upper)}` },
  ];
  return { sentences, work, table: tableOut, range: rangeLine(w, result, lower, upper, 'ratio') };
}

function spreadParts(w: Words, result: SpreadResult): Parts {
  const lower = result.figures.find((figure) => figure.id === 'sd-lower')?.value ?? '0';
  const upper = result.figures.find((figure) => figure.id === 'sd-upper')?.value ?? '0';
  const name = lowerName(w.metric.label);
  const digits = digitsOf(result.sd, lower, upper);
  const sdText = w.f.change(result.sd, w.metric, { fractionDigits: digits });
  const sd = `about ${sdText} (95% range ${between(w, lower, upper, 'change')})`;
  const over = overPhrase(w, result);
  const sentences: Parts['sentences'] = result.request.focus === 'variance'
    ? [{ text: `${over}, the variance of ${name} is about ${w.f.number(result.variance, { fractionDigits: scaleOf(result.variance) })} in squared units: the standard deviation, ${sd}, squared.`, figures: ['variance', 'sd', 'sd-lower', 'sd-upper'] }]
    : [{ text: `${over}, the standard deviation of ${name} is ${sd}, around a mean of about ${value(w, result.mean)}.`, figures: ['sd', 'sd-lower', 'sd-upper', 'mean'] }];
  const work: WorkStep[] = [
    { label: 'Standard deviation', expression: result.formula ?? '', result: `about ${sdText}` },
    { label: '95% range', expression: result.range?.how ?? '', result: between(w, lower, upper, 'change') },
  ];
  return { sentences, work, table: table(w, result, []), range: rangeLine(w, result, lower, upper, 'change') };
}

function partsOf(w: Words, result: EstimateOk, yesNo: boolean): Parts {
  switch (result.method) {
    case 'statistics':
      return statisticsParts(w, result);
    case 'distribution':
      return distributionParts(w, result);
    case 'trend':
      return trendParts(w, result);
    case 'forecast':
      return forecastParts(w, result, yesNo);
    case 'anomalies':
      return anomaliesParts(w, result);
    case 'control-limits':
      return controlParts(w, result);
    case 'correlation':
      return correlationParts(w, result);
    case 'spread':
      return spreadParts(w, result);
  }
}

const KEY_IN_TEXT = /(?<![\d-])(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?(?![\d-])/g;

/** A reason with its period keys said as dates: "2026-11 is not declared complete" → "November 2026 is …". */
export function localizeMessage(text: string, locale: string): string {
  return text.replace(KEY_IN_TEXT, (key: string, _year: string, _month: string, day?: string) => {
    try {
      return formatTimeKey(key, day ? 'day' : 'month', locale, 'long');
    } catch {
      return key;
    }
  });
}

function renderIssue(result: EstimateIssue, locale: string): RenderedEstimate {
  const label = KIND_LABELS[result.kind];
  const message = localizeMessage(result.message, locale);
  const sentences = [{ text: message, figures: [] }];
  const headline = message;
  return {
    kind: result.kind,
    label,
    headline,
    sentences,
    evidence: [{ label: 'Method', value: ESTIMATE_LABELS[result.method] }],
    work: [],
    table: { caption: 'Values used', columns: [], rows: [] },
    brief: [`${label} (${ESTIMATE_LABELS[result.method]}), not made: ${headline}`, ...(result.hint ? [localizeMessage(result.hint, locale)] : [])].join('\n'),
    notes: [],
  };
}

export interface EstimateRenderOptions {
  /** The question asked whether something will happen: the answer says Lens does not say. */
  yesNo?: boolean;
}

export function renderEstimate(result: EstimateResult, context: Context, options: EstimateRenderOptions = {}): RenderedEstimate {
  if (result.status !== 'ok') return renderIssue(result, context.locale);
  const w = words(result, context);
  let parts: Parts;
  try {
    parts = partsOf(w, result, options.yesNo === true || result.method === 'forecast');
  } catch {
    return renderIssue({ version: 1, status: 'blocked', revision: result.revision, method: result.method, kind: result.kind, request: result.request, code: 'blocked', message: 'This could not be worded, so it is not shown.' }, context.locale);
  }
  const label = KIND_LABELS[result.kind];
  const headline = parts.sentences.map((sentence) => sentence.text).join(' ');
  const evidence = evidenceOf(w, result, context, parts.range);
  const notes = [...new Set(result.notes)];
  const briefLines = evidence.filter((line) => line.label !== 'Label' && line.label !== 'Formula').map((line) => `${line.label}: ${line.value}`);
  const brief = [`${label}: ${headline}`, ...briefLines, ...notes.map((note) => `Note: ${note}`)].join('\n');
  return {
    kind: result.kind,
    label,
    headline,
    sentences: parts.sentences,
    evidence,
    work: parts.work,
    table: parts.table,
    brief,
    notes,
    ...(parts.chart ? { chart: parts.chart } : {}),
  };
}
