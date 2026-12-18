/**
 * Trend lines and forecasts: least squares on the time index of an evenly spaced series.
 *
 * Trend     ŷ = a + b·t over t = 0 … n−1. The slope's 95% range uses Student's t with
 *           n − 2 degrees of freedom on the residual spread: b ± t·s/√Sxx.
 * Forecast  linear when the line explains at least 30% of the variation (R² ≥ 0.3),
 *           otherwise the mean of the last three values. The 95% prediction range is
 *             linear:          ŷ ± t(n−2)·s·√(1 + 1/n + (t₀ − t̄)²/Sxx)
 *             moving average:  ŷ ± t(m−1)·s₁·√h, where s₁ is the root mean square of the
 *                              moving average's own one-step errors over the history
 *                              (m of them) and h the number of steps ahead.
 *           The horizon is at most min(6, ⌊n/3⌋) periods.
 */
import type { DataModel } from '../types';
import { mean, ols, roundRatio, roundTo, stepFor, tQuantile } from './numeric';
import { inputsOf, keyAfter, perAdjective, stepNoun } from './series';
import type { Series } from './series';
import type { EstimateFigure, EstimateIssue, EstimateRequest, ForecastPoint, ForecastResult, TrendResult } from './types';

export const FORECAST_LEVEL = 0.95;
export const LINEAR_MIN_R2 = 0.3;
export const MOVING_WINDOW = 3;
export const MAX_HORIZON = 6;

export const horizonFor = (n: number): number => Math.min(MAX_HORIZON, Math.floor(n / 3));

/** A count of whole things (every value an integer, not money, not a rate) is stated in whole units. */
export function wholeUnits(series: Series): boolean {
  if (series.measure.isRate || series.metric.currency !== null) return false;
  const unit = series.metric.unit ?? '';
  if (/[$€£¥₹₩]/.test(unit)) return false;
  return series.points.every((point) => point.value.scale === 0 || point.value.normalize().scale === 0);
}

const neverNegative = (series: Series): boolean => series.points.every((point) => !point.value.isNegative());

function trendAssumptions(series: Series, n: number): string[] {
  const per = stepNoun(series.axis);
  return [
    `A straight line describes the ${n} ${per}s; seasonality and one-off events are not modelled.`,
    `Each ${per} counts equally, and the ${per}s are evenly spaced.`,
  ];
}

function commonNotes(series: Series): string[] {
  const notes = [...series.notes];
  if (series.completeness === 'undeclared') {
    notes.push(`No ${series.axis.label} period is declared complete, so the values are taken as supplied; a period still in progress would pull the line down.`);
  }
  return notes;
}

export function runTrend(model: DataModel, request: EstimateRequest, series: Series): TrendResult {
  const values = series.points.map((point) => point.value.toNumber());
  const fit = ols(values);
  const n = values.length;
  const df = n - 2;
  const t = tQuantile(0.975, df);
  const half = fit.sxx > 0 ? (t * fit.residualSd) / Math.sqrt(fit.sxx) : 0;
  const lower = fit.slope - half;
  const upper = fit.slope + half;
  const step = stepFor([fit.slope, lower, upper], wholeUnits(series) ? 0 : 0);
  const valueStep = stepFor(fit.fitted, wholeUnits(series) ? 1 : 0);
  const per = stepNoun(series.axis);
  const slope = roundTo(fit.slope, step);
  const r2 = Number(roundRatio(fit.r2));
  const residual = roundTo(fit.residualSd, stepFor([fit.residualSd]));
  const keys = series.points.map((point) => point.key);
  const fitted = fit.fitted.map((value, index) => ({ key: keys[index] as string, value: roundTo(value, valueStep) }));
  const change = roundTo(fit.slope * (n - 1), stepFor([fit.slope * (n - 1)], 0));
  const figures: EstimateFigure[] = [
    { id: 'slope', kind: 'change', value: slope, exact: false },
    { id: 'slope-lower', kind: 'change', value: roundTo(lower, step), exact: false },
    { id: 'slope-upper', kind: 'change', value: roundTo(upper, step), exact: false },
    { id: 'r2', kind: 'ratio', value: roundRatio(fit.r2), exact: false },
    { id: 'change', kind: 'change', value: change, exact: false },
    { id: 'count', kind: 'count', value: String(n), exact: true },
    { id: 'start', kind: 'value', value: fitted[0]?.value ?? '0', exact: false, key: keys[0] as string },
    { id: 'end', kind: 'value', value: fitted[n - 1]?.value ?? '0', exact: false, key: keys[n - 1] as string },
  ];
  return {
    version: 1,
    status: 'ok',
    revision: model.revision,
    method: 'trend',
    kind: 'estimate',
    request,
    metric: series.metric,
    inputs: inputsOf(model, series),
    fields: series.fields,
    figures,
    methodText: `Least-squares straight line through the ${n} ${perAdjective(per)} values, by ${per} index`,
    formula: `ŷ = a + b·t, t = 0 … ${n - 1}; b = Σ(t − t̄)(y − ȳ) / Σ(t − t̄)²; R² = 1 − SSE / SST`,
    fit: { r2, residualSd: residual },
    range: {
      lower: roundTo(lower, step),
      upper: roundTo(upper, step),
      level: FORECAST_LEVEL,
      how: `the slope ± t × s / √Sxx, Student's t with ${df} degrees of freedom (t = ${t.toFixed(3)}), s the residual spread`,
    },
    assumptions: trendAssumptions(series, n),
    notes: commonNotes(series),
    slope,
    fitted,
    r2,
    directionEstablished: (lower > 0 && upper > 0) || (lower < 0 && upper < 0),
    per,
  };
}

export type ForecastOutcome = { ok: true; result: ForecastResult } | { ok: false; issue: Pick<EstimateIssue, 'status' | 'code' | 'message' | 'hint'> };

export function runForecast(model: DataModel, request: EstimateRequest, series: Series): ForecastOutcome {
  const values = series.points.map((point) => point.value.toNumber());
  const n = values.length;
  const horizon = horizonFor(n);
  const per = stepNoun(series.axis);
  const keys = series.points.map((point) => point.key);
  const last = keys[n - 1] as string;
  const stepDays = series.axis.step ?? 1;
  const future: string[] = [];
  for (let h = 1; h <= horizon; h += 1) {
    const key = keyAfter(last, series.axis.grain, stepDays, h);
    if (key) future.push(key);
  }
  let target: string | undefined;
  if (request.target !== undefined) {
    const at = future.indexOf(request.target);
    if (at < 0) {
      if (keys.includes(request.target)) {
        return { ok: false, issue: { status: 'ineligible', code: 'already-observed', message: `${request.target} is already in the data, so there is nothing to forecast for it. You can ask for its value instead.` } };
      }
      const beyond = request.target > last;
      return {
        ok: false,
        issue: {
          status: 'ineligible',
          code: 'beyond-horizon',
          message: beyond
            ? `${request.target} is further ahead than Lens projects from ${n} ${per}s: at most ${horizon} ${per}${horizon === 1 ? '' : 's'} ahead (a third of the history, and never more than ${MAX_HORIZON}), to ${future[future.length - 1] ?? last}.`
            : `${request.target} is not a ${per} after the last ${series.completeness === 'declared' ? 'complete ' : ''}${per} in the data, ${last}.`,
          hint: beyond ? `Ask about ${future[0] ?? 'the next period'}${future.length > 1 ? ` to ${future[future.length - 1]}` : ''}.` : undefined,
        },
      };
    }
    target = request.target;
  }

  const fit = ols(values);
  const linear = fit.r2 >= LINEAR_MIN_R2;
  const whole = wholeUnits(series);
  const floorable = neverNegative(series);
  const raw: { key: string; step: number; value: number; lower: number; upper: number }[] = [];
  let how: string;
  let formula: string;
  let residualSd: number;
  if (linear) {
    const df = n - 2;
    const t = tQuantile(0.975, df);
    residualSd = fit.residualSd;
    future.forEach((key, index) => {
      const t0 = n - 1 + index + 1;
      const value = fit.intercept + fit.slope * t0;
      const half = t * fit.residualSd * Math.sqrt(1 + 1 / n + (t0 - fit.tMean) ** 2 / fit.sxx);
      raw.push({ key, step: index + 1, value, lower: value - half, upper: value + half });
    });
    how = `a 95% prediction interval: ŷ ± t × s × √(1 + 1/n + (t₀ − t̄)² / Sxx), Student's t with ${df} degrees of freedom (t = ${t.toFixed(3)}), s the residual spread of the line`;
    formula = `ŷ = a + b·t, fitted by least squares over t = 0 … ${n - 1}, projected to t = ${n} … ${n - 1 + future.length}`;
  } else {
    const window = values.slice(-MOVING_WINDOW);
    const level = mean(window);
    const errors: number[] = [];
    for (let i = MOVING_WINDOW; i < n; i += 1) errors.push((values[i] as number) - mean(values.slice(i - MOVING_WINDOW, i)));
    const m = errors.length;
    residualSd = Math.sqrt(errors.reduce((total, error) => total + error * error, 0) / m);
    const t = tQuantile(0.975, Math.max(1, m - 1));
    future.forEach((key, index) => {
      const half = t * residualSd * Math.sqrt(index + 1);
      raw.push({ key, step: index + 1, value: level, lower: level - half, upper: level + half });
    });
    how = `a 95% range: ŷ ± t × s₁ × √h, Student's t with ${Math.max(1, m - 1)} degrees of freedom (t = ${t.toFixed(3)}), s₁ the root mean square of the 3-${per} average's own one-step errors over the history (${m} of them), h the ${per}s ahead`;
    formula = `ŷ = the mean of the last 3 values (${keys.slice(-MOVING_WINDOW).join(', ')}), the same for every ${per} ahead`;
  }
  let floored = false;
  const points: ForecastPoint[] = raw.map((item) => {
    const step = stepFor([item.value, item.lower, item.upper], whole ? 1 : 0);
    let { value, lower, upper } = item;
    // A measure that is never negative is not projected below zero: what would dip below is said to start at zero.
    if (floorable && lower < 0) {
      floored = true;
      lower = 0;
      value = Math.max(0, value);
      upper = Math.max(0, upper);
    }
    return { key: item.key, step: item.step, value: roundTo(value, step), lower: roundTo(lower, step), upper: roundTo(upper, step) };
  });
  const fittedStep = stepFor(fit.fitted, whole ? 1 : 0);
  const fitted = linear ? fit.fitted.map((value, index) => ({ key: keys[index] as string, value: roundTo(value, fittedStep) })) : [];
  const focus = points.find((point) => point.key === target) ?? (points[0] as ForecastPoint);
  const figures: EstimateFigure[] = [];
  for (const point of points) {
    figures.push(
      { id: `forecast:${point.key}`, kind: 'value', value: point.value, exact: false, key: point.key },
      { id: `lower:${point.key}`, kind: 'value', value: point.lower, exact: false, key: point.key },
      { id: `upper:${point.key}`, kind: 'value', value: point.upper, exact: false, key: point.key },
    );
  }
  figures.push({ id: 'r2', kind: 'ratio', value: roundRatio(fit.r2), exact: false }, { id: 'count', kind: 'count', value: String(n), exact: true });
  const notes = commonNotes(series);
  if (floored) notes.push(`${series.measure.label} is never negative in the data, so a projection or range that would dip below zero starts at zero.`);
  const assumptions = linear
    ? [
        `The straight-line pattern of the last ${n} ${per}s continues; seasonality and one-off events are not modelled.`,
        'The spread around the line stays as it has been.',
      ]
    : [
        `${series.measure.label} stays at the level of the last 3 ${per}s; there is no clear straight-line trend to extend (R² ${roundRatio(fit.r2)}, below 0.3).`,
        'The ups and downs stay the size they have been; seasonality is not modelled.',
      ];
  return {
    ok: true,
    result: {
      version: 1,
      status: 'ok',
      revision: model.revision,
      method: 'forecast',
      kind: 'estimate',
      request,
      metric: series.metric,
      inputs: inputsOf(model, series),
      fields: series.fields,
      figures,
      methodText: linear
        ? `Linear regression on the ${per} index over the last ${n} ${per}s (R² ${roundRatio(fit.r2)} ≥ 0.3)`
        : `Average of the last 3 ${per}s (the straight line fits too poorly to extend: R² ${roundRatio(fit.r2)} < 0.3)`,
      formula,
      fit: { r2: Number(roundRatio(fit.r2)), residualSd: roundTo(residualSd, stepFor([residualSd])) },
      range: { lower: focus.lower, upper: focus.upper, level: FORECAST_LEVEL, how },
      assumptions,
      notes,
      model: linear ? 'linear' : 'moving-average',
      r2: Number(roundRatio(fit.r2)),
      points,
      horizon,
      ...(target !== undefined ? { target } : {}),
      fitted,
      floored,
      per,
    },
  };
}
