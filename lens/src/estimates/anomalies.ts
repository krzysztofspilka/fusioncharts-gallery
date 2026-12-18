/**
 * Unusual values and control limits.
 *
 * Anomalies   the modified z-score of Iglewicz and Hoaglin: z = 0.6745 × (x − median) / MAD,
 *             flagged at |z| ≥ 3.5. When half or more of the values are equal the MAD is zero,
 *             and the mean absolute deviation stands in: z = (x − median) / (1.2533 × MeanAD).
 *             Along time the same test is run on the changes from one observation to the
 *             next, so a sudden jump or fall is found even when the level is within range.
 *             Wording: "unusual compared with the rest of this series". Never a cause.
 * Control     an individuals chart: centre line at the mean, σ estimated from the average
 *             moving range (MR̄ ÷ 1.128), warning limits at ±2σ and action limits at ±3σ.
 */
import type { DataModel } from '../types';
import { mean, median, roundTo, stepFor } from './numeric';
import { inputsOf, spacing, stepNoun } from './series';
import type { Series } from './series';
import { wholeUnits } from './trend';
import type { AnomaliesResult, ControlLimitsResult, EstimateFigure, EstimateRequest, FlaggedValue } from './types';

export const ANOMALY_THRESHOLD = 3.5;
const MAD_FACTOR = 0.6745;
const MEANAD_FACTOR = 1.253314;
/** d₂ for moving ranges of two: the expected range of two normal draws, in σ. */
export const D2 = 1.128;

interface Scorer {
  center: number;
  scale: 'mad' | 'meanad' | 'none';
  /** |x − centre| at which |z| reaches the threshold. Infinity when nothing can be unusual. */
  reach: number;
  z(value: number): number;
}

function scorer(values: readonly number[]): Scorer {
  const center = median(values);
  const deviations = values.map((value) => Math.abs(value - center));
  const mad = median(deviations);
  if (mad > 0) {
    return { center, scale: 'mad', reach: (ANOMALY_THRESHOLD * mad) / MAD_FACTOR, z: (value) => (MAD_FACTOR * (value - center)) / mad };
  }
  const meanAd = mean(deviations);
  if (meanAd > 0) {
    const unit = MEANAD_FACTOR * meanAd;
    return { center, scale: 'meanad', reach: ANOMALY_THRESHOLD * unit, z: (value) => (value - center) / unit };
  }
  return { center, scale: 'none', reach: Infinity, z: () => 0 };
}

export function runAnomalies(model: DataModel, request: EstimateRequest, series: Series): AnomaliesResult {
  const values = series.points.map((point) => point.value.toNumber());
  const whole = wholeUnits(series);
  const level = scorer(values);
  const flagged: FlaggedValue[] = [];
  series.points.forEach((point, index) => {
    const z = level.z(values[index] as number);
    if (Math.abs(z) >= ANOMALY_THRESHOLD) {
      flagged.push({ key: point.key, value: point.value.toString(), z: roundTo(z, 0.1), basis: 'level', direction: z > 0 ? 'high' : 'low' });
    }
  });
  const even = series.axis.kind === 'time' && spacing(series.points.map((point) => point.key), series.axis.grain).even;
  if (even && series.points.length >= 3) {
    const changes = values.slice(1).map((value, index) => value - (values[index] as number));
    const moves = scorer(changes);
    changes.forEach((change, index) => {
      const z = moves.z(change);
      if (Math.abs(z) < ANOMALY_THRESHOLD) return;
      const point = series.points[index + 1];
      const before = series.points[index];
      if (!point || !before) return;
      flagged.push({
        key: point.key,
        value: point.value.toString(),
        z: roundTo(z, 0.1),
        basis: 'change',
        direction: z > 0 ? 'high' : 'low',
        change: point.value.sub(before.value).toString(),
      });
    });
  }
  const order = new Map(series.points.map((point, index) => [point.key, index]));
  flagged.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0) || (a.basis === 'level' ? -1 : 1));
  const reachable = Number.isFinite(level.reach);
  const step = stepFor([level.center, level.center + (reachable ? level.reach : 0)], whole ? 1 : 0);
  // A measure that is never negative has no usual values below zero.
  const floor = series.points.every((point) => !point.value.isNegative()) ? 0 : -Infinity;
  const lower = reachable ? roundTo(Math.max(floor, level.center - level.reach), step) : roundTo(level.center, step);
  const upper = reachable ? roundTo(level.center + level.reach, step) : roundTo(level.center, step);
  const figures: EstimateFigure[] = [
    { id: 'count', kind: 'count', value: String(values.length), exact: true },
    { id: 'flagged', kind: 'count', value: String(new Set(flagged.map((item) => item.key)).size), exact: true },
    { id: 'median', kind: 'value', value: roundTo(level.center, step), exact: false },
    { id: 'usual-lower', kind: 'value', value: lower, exact: false },
    { id: 'usual-upper', kind: 'value', value: upper, exact: false },
    ...flagged.map((item): EstimateFigure => ({ id: `z:${item.basis}:${item.key}`, kind: 'ratio', value: item.z, exact: false, key: item.key })),
  ];
  const per = stepNoun(series.axis);
  const notes = [...series.notes];
  if (level.scale === 'meanad') notes.push('Half or more of the values are equal, so the spread is measured by the mean absolute deviation instead of the median absolute deviation.');
  if (series.axis.kind === 'category') notes.push(`Each ${series.axis.label} counts once, whatever its size.`);
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'anomalies',
    kind: 'estimate',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures,
    methodText: series.axis.kind === 'time'
      ? `Robust z-score of each value, and of each change from the ${per} before, against the median and the median absolute deviation of the ${values.length} values`
      : `Robust z-score of each value against the median and the median absolute deviation of the ${values.length} values`,
    formula: level.scale === 'meanad'
      ? 'z = (x − median) / (1.2533 × mean absolute deviation); unusual when |z| ≥ 3.5'
      : 'z = 0.6745 × (x − median) / MAD, MAD = median of |x − median|; unusual when |z| ≥ 3.5',
    range: {
      lower,
      upper,
      level: 0,
      how: `the values whose robust z-score is within ±${ANOMALY_THRESHOLD}: median ± ${ANOMALY_THRESHOLD} × MAD ÷ ${MAD_FACTOR}. A screening rule, not a test: a value near the edge could fall either side`,
    },
    assumptions: [
      `Most of the ${values.length} values are typical of each other, so the median and the median absolute deviation describe what is usual here.`,
      'Unusual means unusual compared with the rest of this series. It says nothing about why.',
    ],
    notes,
    median: roundTo(level.center, step),
    usual: { lower, upper },
    threshold: ANOMALY_THRESHOLD,
    flagged,
    scale: level.scale,
  };
}

export function runControlLimits(model: DataModel, request: EstimateRequest, series: Series): ControlLimitsResult {
  const values = series.points.map((point) => point.value.toNumber());
  const center = mean(values);
  const ranges = values.slice(1).map((value, index) => Math.abs(value - (values[index] as number)));
  const sigma = mean(ranges) / D2;
  const step = stepFor([center + 3 * sigma, center - 3 * sigma, center], wholeUnits(series) ? 1 : 0);
  const at = (k: number): string => roundTo(center + k * sigma, step);
  const outside: ControlLimitsResult['outside'] = [];
  series.points.forEach((point, index) => {
    const value = values[index] as number;
    const distance = sigma > 0 ? Math.abs(value - center) / sigma : 0;
    if (distance > 3) outside.push({ key: point.key, value: point.value.toString(), zone: 'action', side: value > center ? 'above' : 'below' });
    else if (distance > 2) outside.push({ key: point.key, value: point.value.toString(), zone: 'warning', side: value > center ? 'above' : 'below' });
  });
  const per = stepNoun(series.axis);
  const figures: EstimateFigure[] = [
    { id: 'center', kind: 'value', value: roundTo(center, step), exact: false },
    { id: 'sigma', kind: 'change', value: roundTo(sigma, stepFor([sigma])), exact: false },
    { id: 'warning-lower', kind: 'value', value: at(-2), exact: false },
    { id: 'warning-upper', kind: 'value', value: at(2), exact: false },
    { id: 'action-lower', kind: 'value', value: at(-3), exact: false },
    { id: 'action-upper', kind: 'value', value: at(3), exact: false },
    { id: 'count', kind: 'count', value: String(values.length), exact: true },
    { id: 'outside-action', kind: 'count', value: String(outside.filter((item) => item.zone === 'action').length), exact: true },
    { id: 'outside-warning', kind: 'count', value: String(outside.filter((item) => item.zone === 'warning').length), exact: true },
  ];
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'control-limits',
    kind: 'estimate',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures,
    methodText: `Individuals control chart of the ${values.length} ${per}s: centre line at the mean, σ from the average ${per}-to-${per} moving range`,
    formula: `σ = MR̄ ÷ ${D2} (MR̄ = mean of |xₜ − xₜ₋₁|, ${ranges.length} ranges); warning limits = mean ± 2σ; action limits = mean ± 3σ`,
    range: {
      lower: at(-3),
      upper: at(3),
      level: 0.997,
      how: 'mean ± 3σ, the action limits: about 99.7% of values fall inside them when the process is steady and roughly normal',
    },
    assumptions: [
      `The ${values.length} ${per}s come from one steady process, so their own variation sets the limits.`,
      'Values are roughly normal around the centre line, and one does not depend strongly on the one before.',
    ],
    notes: [...series.notes],
    center: roundTo(center, step),
    sigma: roundTo(sigma, stepFor([sigma])),
    warning: { lower: at(-2), upper: at(2) },
    action: { lower: at(-3), upper: at(3) },
    outside,
  };
}
