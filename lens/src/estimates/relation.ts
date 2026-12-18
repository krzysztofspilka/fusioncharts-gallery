/**
 * Correlation and spread.
 *
 * Correlation  Pearson's r between two measures, paired by key (the same month, the same
 *              campaign). The 95% range comes from Fisher's z: tanh(atanh r ± 1.96 / √(n − 3)).
 *              Strength: below 0.1 none, below 0.3 weak, below 0.7 moderate, else strong.
 *              Always said: moving together does not show that one causes the other.
 * Spread       the sample standard deviation (n − 1), with a 95% range from the χ²
 *              distribution with n − 1 degrees of freedom.
 */
import type { Decimal } from '../core/decimal';
import type { DataModel, MetricRef } from '../types';
import { Z_975, chiSquareQuantile, mean, roundRatio, roundTo, sampleSd, stepFor } from './numeric';
import { inputsOf, perAdjective, stepNoun } from './series';
import type { Series, SeriesPoint } from './series';
import { wholeUnits } from './trend';
import type { CorrelationResult, EstimateRequest, SpreadResult } from './types';

export function strengthOf(r: number): CorrelationResult['strength'] {
  const size = Math.abs(r);
  if (size < 0.1) return 'none';
  if (size < 0.3) return 'weak';
  if (size < 0.7) return 'moderate';
  return 'strong';
}

export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  xs.forEach((x, index) => {
    const y = ys[index] as number;
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  });
  return sxx === 0 || syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy);
}

/** The pairs two series share, in the first series' order. */
export function pairUp(first: Series, second: Series): { key: string; x: SeriesPoint; y: SeriesPoint }[] {
  const byKey = new Map(second.points.map((point) => [point.key, point]));
  const pairs: { key: string; x: SeriesPoint; y: SeriesPoint }[] = [];
  for (const point of first.points) {
    const other = byKey.get(point.key);
    if (other) pairs.push({ key: point.key, x: point, y: other });
  }
  return pairs;
}

export function runCorrelation(
  model: DataModel,
  request: EstimateRequest,
  first: Series,
  second: Series,
  pairs: readonly { key: string; x: SeriesPoint; y: SeriesPoint }[],
): CorrelationResult {
  const xs = pairs.map((pair) => pair.x.value.toNumber());
  const ys = pairs.map((pair) => pair.y.value.toNumber());
  const n = pairs.length;
  const r = pearson(xs, ys);
  const z = Math.atanh(Math.max(-0.999999, Math.min(0.999999, r)));
  const half = Z_975 / Math.sqrt(n - 3);
  const lower = Math.tanh(z - half);
  const upper = Math.tanh(z + half);
  const strength = strengthOf(r);
  const per = stepNoun(first.axis);
  const notes = [...first.notes];
  if (first.axis.kind === 'time') {
    notes.push(`Two series that both rise or fall over time often correlate for that reason alone.`);
  }
  if (first.completeness === 'undeclared') {
    notes.push(`No ${first.axis.label} period is declared complete, so the values are taken as supplied.`);
  }
  const used = new Set(pairs.map((pair) => pair.key));
  const unpaired = [...first.points, ...second.points].filter((point) => !used.has(point.key)).map((point) => point.key);
  if (unpaired.length > 0) {
    notes.push(`${[...new Set(unpaired)].join(', ')} ${new Set(unpaired).size === 1 ? 'has' : 'have'} a value for only one of the two measures and ${new Set(unpaired).size === 1 ? 'is' : 'are'} left out.`);
  }
  const versus: MetricRef = second.metric;
  const inputs = inputsOf(model, first, pairs.map((pair) => pair.x));
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'correlation',
    kind: 'estimate',
    request,
    metric: first.metric,
    inputs,
    fields: { ...second.fields, ...first.fields },
    figures: [
      { id: 'r', kind: 'ratio', value: roundRatio(r), exact: false },
      { id: 'r-lower', kind: 'ratio', value: roundRatio(lower), exact: false },
      { id: 'r-upper', kind: 'ratio', value: roundRatio(upper), exact: false },
      { id: 'pairs', kind: 'count', value: String(n), exact: true },
    ],
    methodText: `Pearson correlation of ${first.measure.label} and ${second.measure.label} over ${n} ${first.axis.kind === 'time' ? `${perAdjective(per)} pairs` : `${first.axis.label} pairs`}`,
    formula: 'r = Σ(x − x̄)(y − ȳ) / √(Σ(x − x̄)² · Σ(y − ȳ)²)',
    range: {
      lower: roundRatio(lower),
      upper: roundRatio(upper),
      level: 0.95,
      how: `Fisher's z: tanh(atanh r ± 1.96 / √(n − 3)), n = ${n}`,
    },
    assumptions: [
      'The relationship, if any, is roughly a straight line; a curved one can show as weak.',
      'Each pair is about the same thing at the same time, and the pairs do not depend on each other.',
      'Moving together does not show that one causes the other.',
    ],
    notes,
    versus,
    r: roundRatio(r),
    strength,
    direction: strength === 'none' ? 'none' : r > 0 ? 'positive' : 'negative',
    pairs: pairs.map((pair) => ({ key: pair.key, x: pair.x.value.toString(), y: pair.y.value.toString() })),
  };
}

export function runSpread(model: DataModel, request: EstimateRequest, series: Series): SpreadResult {
  const values = series.points.map((point) => (point.value as Decimal).toNumber());
  const n = values.length;
  const sd = sampleSd(values);
  const df = n - 1;
  const lower = Math.sqrt((df * sd * sd) / chiSquareQuantile(0.975, df));
  const upper = Math.sqrt((df * sd * sd) / chiSquareQuantile(0.025, df));
  const step = stepFor([sd, lower, upper], wholeUnits(series) ? 0 : 0);
  const variance = sd * sd;
  const m = mean(values);
  const notes = [...series.notes];
  if (series.axis.kind === 'category') notes.push(`Each ${series.axis.label} counts once, whatever its size.`);
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'spread',
    kind: 'estimate',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures: [
      { id: 'sd', kind: 'change', value: roundTo(sd, step), exact: false },
      { id: 'sd-lower', kind: 'change', value: roundTo(lower, step), exact: false },
      { id: 'sd-upper', kind: 'change', value: roundTo(upper, step), exact: false },
      { id: 'variance', kind: 'ratio', value: roundTo(variance, stepFor([variance])), exact: false },
      { id: 'mean', kind: 'value', value: roundTo(m, stepFor([m])), exact: false },
      { id: 'count', kind: 'count', value: String(n), exact: true },
    ],
    methodText: `Sample standard deviation of the ${n} values (dividing by n − 1)`,
    formula: `s = √(Σ(x − x̄)² / (n − 1)), n = ${n}`,
    range: {
      lower: roundTo(lower, step),
      upper: roundTo(upper, step),
      level: 0.95,
      how: `√((n − 1)s² / χ²), χ² quantiles 0.975 and 0.025 with ${df} degrees of freedom`,
    },
    assumptions: [
      'The values are roughly normal and independent of each other; the range is only as good as that.',
    ],
    notes,
    sd: roundTo(sd, step),
    variance: roundTo(variance, stepFor([variance])),
    mean: roundTo(m, stepFor([m])),
  };
}
