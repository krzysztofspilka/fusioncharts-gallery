/**
 * Statistics: exact descriptive figures of one population, in decimal arithmetic.
 *
 *   statistics    count, mean, median, lowest and highest
 *   distribution  a histogram with Sturges' bin rule, widened to a round bin width
 *
 * Nothing here is approximate except a mean that does not terminate, which is carried at
 * MEAN_DIGITS and marked inexact, so it is said with "about".
 */
import { Decimal, divide } from '../core/decimal';
import type { DataModel } from '../types';
import { inputsOf } from './series';
import type { Series, SeriesPoint } from './series';
import type { DistributionBin, DistributionResult, EstimateFigure, EstimateRequest, StatisticsResult } from './types';

/** Fraction digits a non-terminating mean is carried at. */
export const MEAN_DIGITS = 12;

export function exactMedian(values: readonly Decimal[]): Decimal {
  const sorted = [...values].sort((a, b) => a.cmp(b));
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] as Decimal;
  const pair = (sorted[middle - 1] as Decimal).add(sorted[middle] as Decimal);
  // Half of a decimal always terminates.
  return (divide(pair, Decimal.of(2), pair.scale + 1) as { value: Decimal }).value.normalize();
}

export function exactMean(values: readonly Decimal[]): { value: Decimal; exact: boolean; sum: Decimal } {
  const sum = Decimal.sum(values);
  const quotient = divide(sum, Decimal.of(values.length), MEAN_DIGITS);
  if (!quotient) return { value: Decimal.ZERO, exact: true, sum };
  return { value: quotient.exact ? quotient.value.normalize() : quotient.value, exact: quotient.exact, sum };
}

function extreme(points: readonly SeriesPoint[], pick: 1 | -1): SeriesPoint {
  let best = points[0] as SeriesPoint;
  for (const point of points) if (point.value.cmp(best.value) === pick) best = point;
  return best;
}

/** What every statistic says about its population. */
export function populationText(series: Series, count: number): string {
  const axis = series.axis;
  if (axis.kind === 'time') {
    const noun = axis.grain === 'month' ? 'month' : axis.grain === 'day' ? (axis.step === 7 ? 'week' : 'day') : 'observation';
    const which = series.completeness === 'declared' ? 'complete ' : '';
    return `${count} ${which}${noun}${count === 1 ? '' : 's'}`;
  }
  if (axis.kind === 'category') return `${count} ${axis.label} value${count === 1 ? '' : 's'}`;
  return `${count} row${count === 1 ? '' : 's'}`;
}

export function runStatistics(model: DataModel, request: EstimateRequest, series: Series): StatisticsResult {
  const values = series.points.map((point) => point.value);
  const { value: meanValue, exact, sum } = exactMean(values);
  const medianValue = exactMedian(values);
  const low = extreme(series.points, -1);
  const high = extreme(series.points, 1);
  const rateAcrossGroups = series.measure.isRate && series.axis.kind !== 'time';
  const rateOverTime = series.measure.isRate && series.axis.kind === 'time';
  const averageBalance = series.measure.balance && series.axis.kind === 'time';
  const count = series.points.length;
  const figures: EstimateFigure[] = [
    { id: 'count', kind: 'count', value: String(count), exact: true },
    { id: 'mean', kind: 'value', value: meanValue.toString(), exact },
    { id: 'median', kind: 'value', value: medianValue.toString(), exact: true },
    { id: 'min', kind: 'value', value: low.value.toString(), exact: true, key: low.key },
    { id: 'max', kind: 'value', value: high.value.toString(), exact: true, key: high.key },
  ];
  const notes: string[] = [...series.notes];
  if (rateAcrossGroups) {
    notes.push(
      `This is an unweighted mean of ${count} rates: each ${series.axis.label} counts once, whatever its size. It is not the overall ${series.measure.label}, which would weight each ${series.axis.label} by the volume behind its rate.`,
    );
  } else if (rateOverTime) {
    notes.push(
      `This is an unweighted mean of ${count} rates: each period counts once, whatever its volume. It is not the ${series.measure.label} over the whole span, which would weight each period by the volume behind its rate.`,
    );
  } else if (series.axis.kind === 'category') {
    notes.push(`Each ${series.axis.label} counts once, whatever its size.`);
  }
  if (averageBalance) notes.push(`${series.measure.label} is a balance, so this is an average balance over the ${populationText(series, count)}, not a total.`);
  if (series.completeness === 'undeclared') {
    notes.push(`No ${series.axis.label} period is declared complete, so the values are taken as supplied; a period still in progress would pull the figures down.`);
  }
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'statistics',
    kind: 'statistic',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures,
    methodText: `Unweighted mean and median of ${populationText(series, count)}`,
    formula: `mean = (sum of the ${count} values) ÷ ${count}; median = the middle value of the ${count} in order${count % 2 === 0 ? ' (the average of the two middle values)' : ''}`,
    assumptions: [],
    notes,
    count,
    sum: sum.toString(),
    mean: { value: meanValue.toString(), exact },
    median: medianValue.toString(),
    min: { key: low.key, value: low.value.toString() },
    max: { key: high.key, value: high.value.toString() },
    weighting: 'unweighted',
    rateAcrossGroups,
    averageBalance,
  };
}

// ───────── Distribution ─────────

/** The smallest round width (1, 2, 2.5 or 5 times a power of ten) at least `raw`. */
export function roundWidth(range: Decimal, bins: number): Decimal {
  const raw = range.toNumber() / bins;
  if (!(raw > 0)) return Decimal.ONE;
  const power = Math.floor(Math.log10(raw));
  for (const exponent of [power - 1, power, power + 1]) {
    for (const [coef, scale] of [[10n, 1], [20n, 1], [25n, 1], [50n, 1]] as const) {
      // coef / 10 × 10^exponent
      const width = Decimal.of(coef, scale).shift(exponent);
      if (width.mul(Decimal.of(bins)).cmp(range) >= 0 && width.toNumber() >= raw * (1 - 1e-12)) return width.normalize();
    }
  }
  return Decimal.of(1).shift(power + 1);
}

/** ⌊value / width⌋ × width, exactly. */
function floorTo(value: Decimal, width: Decimal): Decimal {
  const quotient = divide(value, width, 0, 'half-up') as { value: Decimal };
  let start = quotient.value.mul(width);
  while (start.cmp(value) > 0) start = start.sub(width);
  while (start.add(width).cmp(value) <= 0) start = start.add(width);
  return start;
}

export function runDistribution(model: DataModel, request: EstimateRequest, series: Series): DistributionResult {
  const values = series.points.map((point) => point.value);
  const n = values.length;
  const sorted = [...series.points].sort((a, b) => a.value.cmp(b.value));
  const min = (sorted[0] as SeriesPoint).value;
  const max = (sorted[sorted.length - 1] as SeriesPoint).value;
  const sturges = Math.ceil(Math.log2(n)) + 1;
  const range = max.sub(min);
  const width = range.isZero() ? Decimal.ONE : roundWidth(range, sturges);
  const start = range.isZero() ? min : floorTo(min, width);
  const bins: DistributionBin[] = [];
  let from = start;
  while (bins.length === 0 || from.cmp(max) <= 0) {
    const to = from.add(width);
    bins.push({ from: from.toString(), to: to.toString(), closed: false, count: 0, keys: [] });
    from = to;
    if (bins.length > 100) break;
  }
  // The top edge belongs to the last bin: a maximum that falls exactly on an edge is not given a bin of its own.
  const lastBin = bins[bins.length - 1] as DistributionBin;
  if (bins.length > 1 && Decimal.parse(lastBin.from)?.eq(max) && !range.isZero()) bins.pop();
  (bins[bins.length - 1] as DistributionBin).closed = true;
  for (const point of series.points) {
    const index = bins.findIndex((bin, at) => {
      const lo = Decimal.parse(bin.from) as Decimal;
      const hi = Decimal.parse(bin.to) as Decimal;
      return point.value.cmp(lo) >= 0 && (point.value.cmp(hi) < 0 || (at === bins.length - 1 && point.value.cmp(hi) <= 0));
    });
    const bin = bins[index < 0 ? bins.length - 1 : index] as DistributionBin;
    bin.count += 1;
    bin.keys.push(point.key);
  }
  const median = exactMedian(values);
  const notes = [...series.notes];
  if (series.axis.kind === 'category') notes.push(`Each ${series.axis.label} counts once, whatever its size.`);
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'distribution',
    kind: 'statistic',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures: [
      { id: 'count', kind: 'count', value: String(n), exact: true },
      { id: 'median', kind: 'value', value: median.toString(), exact: true },
      { id: 'min', kind: 'value', value: min.toString(), exact: true, key: (sorted[0] as SeriesPoint).key },
      { id: 'max', kind: 'value', value: max.toString(), exact: true, key: (sorted[sorted.length - 1] as SeriesPoint).key },
      ...bins.map((bin, index): EstimateFigure => ({ id: `bin:${index + 1}`, kind: 'count', value: String(bin.count), exact: true })),
    ],
    methodText: `Histogram of ${populationText(series, n)}`,
    formula: `Sturges' rule: ⌈log₂ ${n}⌉ + 1 = ${sturges} bins, widened to a round width of ${width.toString()}; each bin holds values from its lower edge up to, not including, its upper edge (the last bin includes it)`,
    assumptions: [],
    notes,
    bins,
    rule: { name: 'Sturges', count: sturges, width: width.toString() },
    median: median.toString(),
  };
}
