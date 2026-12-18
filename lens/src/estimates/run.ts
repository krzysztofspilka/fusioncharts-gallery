/**
 * runEstimate: validate one request, build its series, check the method's minimum and
 * spacing, and run the method. Bad input of any kind comes back as an EstimateIssue with
 * the reason in plain words; nothing here throws.
 */
import { Decimal } from '../core/decimal';
import { getGroupField, getMeasure, getSliceField, getTimeField, listSliceFields, periodsOn, plural } from '../ops/shared';
import type { DataModel, Slice } from '../types';
import { runAnomalies, runControlLimits } from './anomalies';
import { pairUp, runCorrelation, runSpread } from './relation';
import { buildSeries, latestKey, spacing, stepNoun } from './series';
import type { Series, SeriesFailure } from './series';
import { runDistribution, runStatistics } from './statistics';
import { runForecast, runTrend } from './trend';
import { ESTIMATE_IDS, ESTIMATE_KINDS, MINIMUM_POINTS } from './types';
import type { EstimateId, EstimateIssue, EstimateRequest, EstimateResult, ForecastResult } from './types';

const TIME_METHODS: ReadonlySet<EstimateId> = new Set(['trend', 'forecast', 'control-limits']);

/** How each method is named at the start of a sentence about what it needs. */
const NEEDS: Readonly<Record<EstimateId, string>> = {
  statistics: 'An average',
  distribution: 'A distribution',
  trend: 'A trend line',
  forecast: 'A forecast',
  anomalies: 'A check for unusual values',
  'control-limits': 'Control limits',
  correlation: 'A correlation',
  spread: 'A standard deviation',
};

/** What a snapshot cannot give, by method. */
const SNAPSHOT: Readonly<Partial<Record<EstimateId, string>>> = {
  trend: 'has no history to fit a trend to',
  forecast: 'has no history to project',
  'control-limits': 'has no sequence over time to set control limits on',
};

export function issueOf(model: DataModel, request: EstimateRequest, failure: SeriesFailure): EstimateIssue {
  const method = (ESTIMATE_IDS as readonly string[]).includes(request.method) ? request.method : 'statistics';
  return {
    version: 1,
    status: failure.status,
    revision: typeof model?.revision === 'number' ? model.revision : 0,
    method,
    kind: ESTIMATE_KINDS[method],
    request,
    code: failure.code,
    message: failure.message,
    ...(failure.hint ? { hint: failure.hint } : {}),
    ...(failure.choice ? { choice: failure.choice } : {}),
    ...(failure.metric ? { metric: failure.metric } : {}),
  };
}

function cleanRequest(raw: unknown): EstimateRequest | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const input = raw as Record<string, unknown>;
  const method = input.method;
  const measure = input.measure;
  if (typeof method !== 'string' || !(ESTIMATE_IDS as readonly string[]).includes(method)) return null;
  const request: EstimateRequest = { method: method as EstimateId, measure: typeof measure === 'string' ? measure : '' };
  const threshold = input.threshold;
  if (typeof threshold === 'object' && threshold !== null) {
    const { field, value, side } = threshold as Record<string, unknown>;
    if (typeof field === 'string' && typeof value === 'string' && (side === 'over' || side === 'under')) request.threshold = { field, value, side };
  }
  for (const key of ['versus', 'along', 'target', 'focus'] as const) {
    const value = input[key];
    if (typeof value === 'string' && value.length > 0) (request as unknown as Record<string, string>)[key] = value;
  }
  const slice = input.slice;
  if (typeof slice === 'object' && slice !== null && !Array.isArray(slice)) {
    const kept: Slice = {};
    for (const [field, value] of Object.entries(slice)) {
      if (typeof value === 'string') Object.defineProperty(kept, field, { value, enumerable: true, writable: true, configurable: true });
    }
    if (Object.keys(kept).length > 0) request.slice = kept;
  }
  return request;
}

/** "6 complete months", "3 weeks", "5 values". */
function unitsOf(series: Pick<Series, 'axis' | 'completeness'>, count: number): string {
  if (series.axis.kind !== 'time') return plural(count, 'value');
  // Complete days a week apart are not complete weeks: they are observations.
  if (series.completeness === 'declared' && series.axis.grain === 'day' && (series.axis.step ?? 1) !== 1) return plural(count, 'observation');
  const noun = stepNoun(series.axis);
  const which = series.completeness === 'declared' ? 'complete ' : '';
  return `${count} ${which}${noun}${count === 1 ? '' : 's'}`;
}

function tooFew(series: Pick<Series, 'axis' | 'completeness' | 'excluded' | 'metric'> & { points: readonly unknown[] }, method: EstimateId, need: number): SeriesFailure {
  const have = series.points.length;
  const pairs = method === 'correlation';
  const needed = pairs ? `${need} pairs` : series.axis.kind === 'time' ? unitsOf(series, need) : `${need} values`;
  const left: string[] = [];
  const incomplete = series.excluded.filter((item) => item.reason === 'incomplete').map((item) => item.key);
  const missing = series.excluded.filter((item) => item.reason === 'missing').map((item) => item.key);
  if (incomplete.length > 0) left.push(`${incomplete.join(', ')} ${incomplete.length === 1 ? 'is' : 'are'} not declared complete`);
  if (missing.length > 0) left.push(`${missing.join(', ')} ${missing.length === 1 ? 'has' : 'have'} no value`);
  return {
    status: 'ineligible',
    code: 'too-few',
    message: `${NEEDS[method]} ${method === 'control-limits' ? 'need' : 'needs'} at least ${needed}; there ${have === 1 ? 'is' : 'are'} ${have}.${left.length > 0 ? ` (${left.join('; ')}, so ${incomplete.length + missing.length === 1 ? 'it is' : 'they are'} left out.)` : ''}`,
    metric: series.metric,
  };
}

/**
 * A population across groups is read at one observation. When the question leaves the date
 * open, Lens fixes the latest complete one and says so.
 */
function fixLatest(model: DataModel, request: EstimateRequest): { slice?: Slice; note?: string } {
  if (request.along === undefined) return {};
  const along = getGroupField(model, request.along);
  if (!along) return {};
  const slice: Slice = { ...(request.slice ?? {}) };
  for (const field of listSliceFields(model)) {
    const time = getTimeField(model, field.name);
    if (!time || Object.hasOwn(slice, time.name)) continue;
    const keys = new Set(time.keys.filter((key): key is string => key !== null && key !== undefined));
    if (keys.size < 2) continue;
    const latest = latestKey(model, time, request.measure);
    if (!latest) continue;
    Object.defineProperty(slice, time.name, { value: latest, enumerable: true, writable: true, configurable: true });
    const complete = periodsOn(model, time) !== null ? 'complete ' : '';
    return { slice, note: `This uses ${latest}, the latest ${complete}${time.label} value with data: the question named none.` };
  }
  return {};
}

export function runEstimate(model: DataModel, raw: EstimateRequest, allow?: readonly EstimateId[]): EstimateResult {
  const request = cleanRequest(raw);
  if (!request) {
    const fallback: EstimateRequest = { method: 'statistics', measure: '' };
    return issueOf(model, fallback, { status: 'needs-input', code: 'invalid-request', message: 'Choose one of the estimate methods: statistics, distribution, trend, forecast, anomalies, control limits, correlation or spread.' });
  }
  const method = request.method;
  if (allow && !allow.includes(method)) {
    return issueOf(model, request, { status: 'ineligible', code: 'not-allowed', message: 'This app has turned this kind of estimate off.' });
  }
  if (!request.measure || !getMeasure(model, request.measure)) {
    return issueOf(model, request, { status: 'ineligible', code: 'no-measure', message: request.measure ? `"${request.measure}" is not a measure in this view.` : 'Choose a measure.' });
  }

  const needs = TIME_METHODS.has(method) ? 'time' : 'any';
  let effective = request;
  let fixedNote: string | undefined;
  if (needs === 'any' && request.along !== undefined && getGroupField(model, request.along)) {
    const fixed = fixLatest(model, request);
    if (fixed.slice) {
      effective = { ...request, slice: fixed.slice };
      fixedNote = fixed.note;
    }
  }
  const built = buildSeries(model, { measure: effective.measure, along: effective.along, slice: effective.slice, needs, ...(method === 'correlation' ? {} : { minimum: MINIMUM_POINTS[method] }) });
  if (!built.ok && built.code === 'too-few' && built.short) {
    const { short } = built;
    return issueOf(model, effective, tooFew({ axis: short.axis, completeness: short.completeness, excluded: short.excluded, metric: built.metric as Series['metric'], points: Array.from({ length: short.have }) }, method, MINIMUM_POINTS[method]));
  }
  if (!built.ok) {
    if (built.code === 'snapshot' && SNAPSHOT[method] && !built.message.startsWith('The question')) {
      return issueOf(model, effective, { ...built, message: built.message.replace(/: it has no history over time\.$/, `, so it ${SNAPSHOT[method]}.`) });
    }
    return issueOf(model, effective, built);
  }
  const series = built.series;
  if (fixedNote) series.notes.unshift(fixedNote);
  // The request as it was read: the axis and filters actually used.
  const resolved: EstimateRequest = { ...effective, along: series.axis.field || effective.along || '' };
  if (!resolved.along) delete resolved.along;
  if (Object.keys(series.filters).length > 0) resolved.slice = { ...series.filters };

  if (needs === 'time' && series.axis.kind !== 'time') {
    return issueOf(model, resolved, { status: 'ineligible', code: 'snapshot', message: `This view has no history over time, so it ${SNAPSHOT[method] ?? 'cannot be read as a series'}.`, metric: series.metric });
  }

  if (method === 'correlation') {
    const versus = request.versus;
    if (!versus || !getMeasure(model, versus) || versus === request.measure) {
      return issueOf(model, resolved, {
        status: 'needs-input',
        code: 'no-pairs',
        message: versus && versus !== request.measure ? `"${versus}" is not a measure in this view.` : 'A correlation needs two different measures. Name the second one.',
        metric: series.metric,
      });
    }
    const other = buildSeries(model, { measure: versus, along: series.axis.field || undefined, slice: effective.slice, needs: 'any' });
    if (!other.ok) return issueOf(model, resolved, other);
    const pairs = pairUp(series, other.series);
    if (pairs.length < MINIMUM_POINTS.correlation) {
      return issueOf(model, resolved, { ...tooFew({ ...series, points: pairs.map((pair) => pair.x) }, 'correlation', MINIMUM_POINTS.correlation) });
    }
    const flat = [pairs.every((pair) => pair.x.value.eq(pairs[0]?.x.value ?? pair.x.value)), pairs.every((pair) => pair.y.value.eq(pairs[0]?.y.value ?? pair.y.value))];
    if (flat[0] || flat[1]) {
      const which = flat[0] ? series.measure.label : other.series.measure.label;
      return issueOf(model, resolved, { status: 'ineligible', code: 'constant', message: `${which} has the same value in every pair, so it cannot move with anything.`, metric: series.metric });
    }
    return runCorrelation(model, resolved, series, other.series, pairs);
  }

  const need = MINIMUM_POINTS[method];
  if (series.points.length < need) return issueOf(model, resolved, tooFew(series, method, need));

  if (TIME_METHODS.has(method)) {
    const keys = series.points.map((point) => point.key);
    const evenly = spacing(keys, series.axis.grain);
    if (!evenly.even) {
      const missing = series.excluded.find((item) => item.key > evenly.after && item.key < evenly.before);
      return issueOf(model, resolved, {
        status: 'ineligible',
        code: 'uneven',
        message: missing
          ? `${missing.key} ${missing.reason === 'missing' ? 'has no value' : 'is not declared complete'}, so the ${series.axis.label} values are not evenly spaced and a line through them by position would mislead. A missing value is unknown, not zero.`
          : series.axis.grain === 'instant'
            ? `The ${series.axis.label} values are moments in time, not evenly spaced periods, so a line through them by position would mislead.`
            : `The ${series.axis.label} values are not evenly spaced (${evenly.after} is followed by ${evenly.before}), so a line through them by position would mislead.`,
        hint: 'Supply one value for every period in the range.',
        metric: series.metric,
      });
    }
  }

  switch (method) {
    case 'statistics':
      return runStatistics(model, resolved, series);
    case 'distribution':
      return runDistribution(model, resolved, series);
    case 'trend':
      return runTrend(model, resolved, series);
    case 'forecast': {
      const outcome = runForecast(model, resolved, series);
      if (!outcome.ok) return issueOf(model, resolved, { ...outcome.issue, metric: series.metric });
      if (request.threshold) {
        const verdict = judge(model, request.threshold, series, outcome.result);
        outcome.result.threshold = verdict;
        if (verdict.amount !== undefined) outcome.result.figures.push({ id: 'threshold', kind: 'value', value: verdict.amount, exact: true, key: verdict.key });
      }
      return outcome.result;
    }
    case 'anomalies':
      return runAnomalies(model, resolved, series);
    case 'control-limits':
      return runControlLimits(model, resolved, series);
    case 'spread':
      return runSpread(model, resolved, series);
  }
}

/**
 * The threshold's own value at the projected period, read from the data: the rows where the
 * threshold field holds its value, at that key, with the same filters as the projection.
 */
function judge(model: DataModel, threshold: NonNullable<EstimateRequest['threshold']>, series: Series, result: ForecastResult): NonNullable<ForecastResult['threshold']> {
  const focus = result.points.find((point) => point.key === result.target) ?? result.points[0];
  const key = focus?.key ?? '';
  const label = getGroupField(model, threshold.field)?.label ?? threshold.field;
  const base = { field: threshold.field, label, value: threshold.value, key };
  const version = getGroupField(model, threshold.field);
  const axis = series.field;
  if (!focus || !version || !axis) return { ...base, verdict: 'missing' };
  const filters = Object.entries(series.filters).filter(([field]) => field !== threshold.field && field !== axis.name);
  const rows: number[] = [];
  for (let row = 0; row < model.rowCount; row += 1) {
    if (version.keys[row] !== threshold.value || axis.keys[row] !== key) continue;
    if (!filters.every(([field, value]) => getSliceField(model, field)?.keys[row] === value)) continue;
    rows.push(row);
  }
  if (rows.length === 0) return { ...base, verdict: 'missing' };
  if (rows.length > 1 && !series.measure.additive && !series.measure.balance) return { ...base, verdict: 'missing' };
  let total = Decimal.ZERO;
  for (const row of rows) {
    const value = series.measure.column.values[row];
    if (value === null || value === undefined) return { ...base, verdict: 'missing' };
    total = total.add(value);
  }
  const lower = Decimal.parse(focus.lower) as Decimal;
  const upper = Decimal.parse(focus.upper) as Decimal;
  const verdict = lower.cmp(total) > 0 ? 'over' : upper.cmp(total) < 0 ? 'under' : 'spans';
  return { ...base, amount: total.toString(), verdict };
}

export const isEstimateIssue = (result: EstimateResult): result is EstimateIssue => result.status !== 'ok';
