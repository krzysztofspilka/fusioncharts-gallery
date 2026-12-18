/**
 * One series or population for a statistic or an estimate: one value per key, in order.
 *
 * The rules are the checks' rules, applied to every key at once:
 *   - a declared version dimension (Budget, Actual) is held to one value;
 *   - the series of a chart whose series the host has not described are not put together;
 *   - several rows at one key are added only where a total may be stated: a flow at a
 *     complete period (or a day inside a complete month), a balance at one date, a flow or
 *     balance across groups with a defined grouping at one observation. A rate, or a
 *     measure not declared additive, is never added: the viewer is asked to choose;
 *   - when values are added at each key, every key adds the same groups;
 *   - a missing value is unknown, never zero: its key is left out, and said so;
 *   - on a time axis with declared periods only complete periods are used. Without a
 *     declaration the observations are taken as supplied, and the answer says so;
 *   - one currency.
 */
import type { Decimal } from '../core/decimal';
import { compareTimeKeys, periodKey, shiftPeriod } from '../core/time';
import {
  DUPLICATE_KEY_REASON, KEY_SEPARATOR, addingVerdict, checkCurrency, distinctKeys, getGroupField, getMeasure,
  getSliceField, getTimeField, identityFields, identityKey, identityOf, listSliceFields, own, periodsOn, plural, resolveSlice,
  sourcesOf, spreadOverTime, unmappedSeries, varyingField, versionFields, whyNotAdded, withinCompletePeriod,
} from '../ops/shared';
import type { FieldInfo, MeasureInfo } from '../ops/shared';
import type { DataModel, MetricRef, ResultField, Slice, TimeGrain } from '../types';
import type { EstimateAxis, EstimateInputs, EstimateIssue, EstimatePoint } from './types';

export interface SeriesPoint {
  key: string;
  value: Decimal;
  rows: number[];
}

export interface Series {
  measure: MeasureInfo;
  metric: MetricRef;
  axis: EstimateAxis;
  /** The axis field as the operations see it; null for a population of rows. */
  field: FieldInfo | null;
  points: SeriesPoint[];
  excluded: { key: string; reason: 'incomplete' | 'missing' }[];
  filters: Slice;
  fields: Record<string, ResultField>;
  completeness: EstimateInputs['completeness'];
  adds?: { field: string; label: string; count: number };
  /** Said with the answer: a date Lens fixed, a filter it did not apply. */
  notes: string[];
}

export type SeriesFailure = Pick<EstimateIssue, 'status' | 'code' | 'message' | 'hint' | 'choice'> & {
  metric?: MetricRef;
  /** For too-few: what there is, so the caller can say it in the method's words. */
  short?: { have: number; axis: EstimateAxis; completeness: EstimateInputs['completeness']; excluded: Series['excluded'] };
};
export type SeriesOutcome = { ok: true; series: Series } | ({ ok: false } & SeriesFailure);

export interface SeriesInput {
  measure: string;
  along?: string;
  slice?: Slice;
  /** time: the method needs a time series. any: a population of groups or rows will do. */
  needs: 'time' | 'any';
  /**
   * The fewest observations the method needs. When fewer keys are complete, that is said
   * before anything else about the rows at each key: it is the more basic reason.
   */
  minimum?: number;
}

const fail = (failure: SeriesFailure): SeriesOutcome => ({ ok: false, ...failure });

function register(fields: Record<string, ResultField>, field: FieldInfo, grain?: TimeGrain): void {
  const entry: ResultField = { label: field.label, kind: field.kind };
  const shown = grain ?? field.grain;
  if (field.kind === 'time' && shown !== undefined) entry.grain = shown;
  Object.defineProperty(fields, field.name, { value: entry, enumerable: true, writable: true, configurable: true });
}

/** The time field a series runs along when none is named: the view's own, else the first usable one. */
export function defaultTimeField(model: DataModel): FieldInfo | null {
  const preferred = model.view.time ? getTimeField(model, model.view.time) : null;
  if (preferred) return preferred;
  for (const field of listSliceFields(model)) {
    const time = getTimeField(model, field.name);
    if (time) return time;
  }
  return null;
}

/** The group field a population runs across when none is named: the view's own, else the only one. */
export function defaultGroupField(model: DataModel, exclude: ReadonlySet<string>): FieldInfo | null {
  const preferred = model.view.category ? getGroupField(model, model.view.category) : null;
  if (preferred && !exclude.has(preferred.name)) return preferred;
  const groups = listSliceFields(model)
    .map((field) => getGroupField(model, field.name))
    .filter((field): field is FieldInfo => field !== null && !exclude.has(field.name) && own(model.fields, field.name)?.additive !== false);
  // A chart's series of one metric are groups; several group fields leave the choice open.
  return groups.length >= 1 ? (groups[0] as FieldInfo) : null;
}

/** "month", "week", "day", "observation": what one step of a time axis is. */
export function stepNoun(axis: EstimateAxis): string {
  if (axis.kind !== 'time') return 'observation';
  if (axis.grain === 'month') return 'month';
  if (axis.grain === 'day') return axis.step === 7 ? 'week' : axis.step === 1 ? 'day' : `${axis.step ?? 1}-day period`;
  return 'observation';
}

/** "monthly", "weekly", "daily"; anything else as it is ("observation"). */
export function perAdjective(per: string): string {
  if (per === 'month') return 'monthly';
  if (per === 'week') return 'weekly';
  if (per === 'day') return 'daily';
  return per;
}

function dayNumber(key: string): number {
  return Math.round(Date.parse(`${key}T00:00:00Z`) / 86_400_000);
}

/**
 * Whether the keys are evenly spaced: consecutive months, or days a constant number of
 * days apart (daily, weekly). Returns the step in days for a day axis, 1 for months, or
 * the first gap that breaks the spacing.
 */
export function spacing(keys: readonly string[], grain: TimeGrain | undefined): { even: true; step: number } | { even: false; after: string; before: string } {
  if (grain === 'instant' || grain === undefined) {
    return keys.length < 2 ? { even: true, step: 1 } : { even: false, after: keys[0] as string, before: keys[1] as string };
  }
  if (grain === 'month') {
    for (let i = 1; i < keys.length; i += 1) {
      if (shiftPeriod(keys[i - 1] as string, 'month', 1) !== keys[i]) return { even: false, after: keys[i - 1] as string, before: keys[i] as string };
    }
    return { even: true, step: 1 };
  }
  if (keys.length < 2) return { even: true, step: 1 };
  const step = dayNumber(keys[1] as string) - dayNumber(keys[0] as string);
  for (let i = 1; i < keys.length; i += 1) {
    if (dayNumber(keys[i] as string) - dayNumber(keys[i - 1] as string) !== step) {
      return { even: false, after: keys[i - 1] as string, before: keys[i] as string };
    }
  }
  return { even: true, step };
}

/** The key `steps` periods after `key` on an evenly spaced axis. */
export function keyAfter(key: string, grain: TimeGrain | undefined, step: number, steps: number): string | null {
  if (grain === 'month') return shiftPeriod(key, 'month', steps);
  if (grain === 'day') return shiftPeriod(key, 'day', step * steps);
  return null;
}

/** True when the key is a complete period, or a finer key inside one. */
function completeKey(key: string, field: FieldInfo, periods: NonNullable<ReturnType<typeof periodsOn>>): boolean {
  if (field.grain === periods.grain) return periods.complete.has(key);
  const period = periodKey(key, field.grain ?? periods.grain, periods.grain, periods.timeZone);
  return period !== null && periods.complete.has(period);
}

/**
 * Build the series. Never throws for bad input: a request the data cannot support comes back
 * as a failure with the reason in plain words.
 */
export function buildSeries(model: DataModel, input: SeriesInput): SeriesOutcome {
  const measure = getMeasure(model, input.measure);
  if (!measure) {
    return fail({ status: 'ineligible', code: 'unknown-field', message: `"${input.measure}" is not a measure in this view.`, hint: 'Choose one of the measures this view has.' });
  }
  if (model.rowKey && !model.rowKey.unique) {
    return fail({ status: 'blocked', code: 'duplicate-row-key', message: DUPLICATE_KEY_REASON, metric: measure.metric });
  }
  const notes: string[] = [];
  const fields: Record<string, ResultField> = {};
  const given: Slice = { ...(input.slice ?? {}) };

  // ── What the series runs along ──
  let field: FieldInfo | null = null;
  if (input.along !== undefined) {
    field = getTimeField(model, input.along) ?? getGroupField(model, input.along);
    if (!field) {
      return fail({ status: 'ineligible', code: 'unknown-field', message: `"${input.along}" is not a time or category field this view can be read along.`, metric: measure.metric });
    }
    if (input.needs === 'time' && field.kind !== 'time') {
      return fail({ status: 'ineligible', code: 'snapshot', message: `${field.label} is not a time field, so it has no history to read a trend from.`, metric: measure.metric });
    }
  } else {
    const time = defaultTimeField(model);
    // A slice that fixes the time axis to one observation leaves a population across groups.
    const fixedTime = time !== null && Object.hasOwn(given, time.name) && time.keys.includes(given[time.name] as string);
    if (time && !fixedTime) field = time;
    else if (input.needs === 'time') {
      const group = defaultGroupField(model, new Set(Object.keys(given)));
      const what = group ? `a single snapshot by ${group.label.toLowerCase()}` : 'a single snapshot';
      return fail({
        status: 'ineligible',
        code: 'snapshot',
        message: time ? `The question fixes one ${time.label.toLowerCase()}, so there is no series over time.` : `This view is ${what}: it has no history over time.`,
        metric: measure.metric,
      });
    } else {
      field = defaultGroupField(model, new Set(Object.keys(given)));
    }
  }
  if (field && own(model.fields, field.name)?.additive === false) {
    const values = distinctKeys(field);
    return fail({
      status: 'ineligible',
      code: 'not-additive',
      message: `${values.join(' and ')} are versions of the same ${measure.label}, not a population to summarise.`,
      hint: `Choose one ${field.label} and ask about another field, or compare the two.`,
      metric: measure.metric,
    });
  }

  // ── The slice ──
  // A filter on the axis itself keeps only a window of it ("in March" on daily rows).
  let window: { key: string } | null = null;
  if (field && Object.hasOwn(given, field.name)) {
    const value = given[field.name] as string;
    if (field.kind === 'time' && !field.keys.includes(value)) window = { key: value };
    else {
      delete given[field.name];
      notes.push(`The filter on ${field.label} was not applied, because ${field.label} is what the values run along.`);
    }
  }
  const sliced = resolveSlice(model, Object.keys(given).length > 0 ? given : undefined);
  if (!sliced.ok) return fail({ status: sliced.code === 'unknown-key' || sliced.code === 'unknown-field' ? 'needs-input' : 'needs-input', code: 'invalid-request', message: sliced.message, hint: sliced.hint, metric: measure.metric });
  for (const item of sliced.fields) {
    const period = sliced.periodSlices.find((slice) => slice.field.name === item.name);
    register(fields, item, period?.periods.grain);
    if (period && !period.periods.complete.has(period.key)) {
      return fail({
        status: 'ineligible',
        code: 'too-few',
        message: `${period.key} is not declared complete, so its values are not used.`,
        hint: `Choose a complete ${period.periods.grain}.`,
        metric: measure.metric,
      });
    }
  }
  const fixed = new Set<string>(Object.keys(given));
  let rows = sliced.rows;
  if (field && window) {
    const periods = periodsOn(model, field);
    if (!periods || field.grain === periods.grain) {
      return fail({ status: 'needs-input', code: 'invalid-request', message: `"${window.key}" is not a ${field.label} value in this view.`, metric: measure.metric });
    }
    const inWindow = rows.filter((row) => {
      const key = field?.keys[row];
      return key !== null && key !== undefined && periodKey(key, field?.grain ?? 'day', periods.grain, periods.timeZone) === window?.key;
    });
    if (inWindow.length === 0) {
      return fail({ status: 'needs-input', code: 'invalid-request', message: `"${window.key}" is not a ${field.label} period in this view.`, metric: measure.metric });
    }
    if (!periods.complete.has(window.key)) {
      return fail({
        status: 'ineligible',
        code: 'too-few',
        message: `${window.key} is not declared complete, so its values are not used.`,
        hint: `Choose a complete ${periods.grain}.`,
        metric: measure.metric,
      });
    }
    rows = inWindow;
    register(fields, field, periods.grain);
  }
  const filters: Slice = { ...given, ...(field && window ? { [field.name]: window.key } : {}) };

  // ── Versions and undescribed chart series must be held to one ──
  for (const version of versionFields(model)) {
    if (fixed.has(version.name) || version.name === field?.name) continue;
    const present = distinctKeys(version, rows);
    if (present.length < 2) continue;
    return fail({
      status: 'needs-input',
      code: 'needs-choice',
      message: `${present.join(' and ')} are versions of the same ${measure.label}, so they are not added together.`,
      hint: `Choose one ${version.label}.`,
      choice: { field: version.name, label: version.label, values: present },
      metric: measure.metric,
    });
  }
  const series = unmappedSeries(model);
  if (series && series.name !== field?.name && !fixed.has(series.name) && distinctKeys(series, rows).length > 1) {
    const values = distinctKeys(series, rows);
    return fail({
      status: 'needs-input',
      code: 'needs-choice',
      message: `This chart has more than one ${series.label}, and nothing says they measure the same thing, so their values are not put together.`,
      hint: `Choose one ${series.label}.`,
      choice: { field: series.name, label: series.label, values },
      metric: measure.metric,
    });
  }

  // ── Group the rows by key ──
  const groups = new Map<string, number[]>();
  const order: string[] = [];
  if (field) {
    for (const row of rows) {
      const key = field.keys[row];
      if (key === null || key === undefined) continue;
      let list = groups.get(key);
      if (!list) {
        list = [];
        groups.set(key, list);
        order.push(key);
      }
      list.push(row);
    }
    if (field.kind === 'time') order.sort(compareTimeKeys);
  } else {
    const identity = listSliceFields(model).filter((item) => !fixed.has(item.name));
    for (const row of rows) {
      const label = identity.length > 0 ? identityOf(identity, row) : `Row ${row + 1}`;
      const key = groups.has(label) ? `${label}${KEY_SEPARATOR}${row + 1}` : label;
      groups.set(key, [row]);
      order.push(key);
    }
  }

  const axis: EstimateAxis = field
    ? { field: field.name, label: field.label, kind: field.kind, ...(field.grain ? { grain: field.grain } : {}) }
    : { field: '', label: 'Row', kind: 'row' };
  if (field) register(fields, field, window ? undefined : field.grain);

  // ── Completeness ──
  const periods = field && field.kind === 'time' ? periodsOn(model, field) : null;
  const completeness: EstimateInputs['completeness'] = field?.kind === 'time' ? (periods ? 'declared' : 'undeclared') : 'not-applicable';
  const excluded: Series['excluded'] = [];
  let keys = order;
  if (periods && field) {
    keys = order.filter((key) => {
      if (completeKey(key, field as FieldInfo, periods)) return true;
      excluded.push({ key, reason: 'incomplete' });
      return false;
    });
  }

  if (input.minimum !== undefined && field && keys.length < input.minimum) {
    const grain = axis.grain;
    const evenly = field.kind === 'time' ? spacing(keys, grain) : null;
    const shortAxis: EstimateAxis = evenly?.even && grain === 'day' ? { ...axis, step: evenly.step } : axis;
    return fail({ status: 'ineligible', code: 'too-few', message: '', metric: measure.metric, short: { have: keys.length, axis: shortAxis, completeness, excluded } });
  }

  // ── Several rows at one key ──
  const several = keys.some((key) => (groups.get(key)?.length ?? 0) > 1);
  let adds: Series['adds'];
  if (several && field) {
    const sides = keys.map((key) => groups.get(key) as number[]);
    const apart = new Set<string>([field.name, ...fixed]);
    const crowded = keys.find((key) => (groups.get(key)?.length ?? 0) > 1) as string;
    const count = groups.get(crowded)?.length ?? 0;
    let allowed: boolean;
    let choose: FieldInfo | null = null;
    let why = '';
    if (field.kind === 'time') {
      if (measure.isRate || (!measure.additive && !measure.balance)) {
        allowed = false;
        why = ` ${whyNotAdded(measure)}.`;
      } else if (measure.balance) {
        const spread = sides.map((side) => spreadOverTime(model, side, new Set([field?.name as string]))).find((item) => item !== null) ?? null;
        allowed = spread === null;
        if (spread) {
          choose = spread.field;
          why = ` ${whyNotAdded(measure)}.`;
        }
      } else {
        // A flow is added at a key only when the key is a complete period, or inside one.
        allowed = completeness === 'declared';
        if (!allowed) why = ` To add them, a developer can declare complete periods on "${field.name}".`;
      }
      choose ??= varyingField(model, sides, apart, 'category');
    } else {
      const verdict = addingVerdict({
        model, measure, axis: field, periods: null, asPeriods: false,
        withinPeriod: withinCompletePeriod(model, sliced),
        sides, apart,
      });
      allowed = verdict.adds;
      choose = verdict.choose;
      why = verdict.why;
    }
    if (!allowed) {
      const values = choose ? distinctKeys(choose, sides.flat()) : [];
      return fail({
        status: 'needs-input',
        code: 'needs-choice',
        message: `${measure.label} has ${plural(count, 'value')} at ${crowded}${choose ? ` (one per ${choose.label})` : ''}, so there is not one value per ${field.label}.${why}`,
        hint: choose ? `Choose one ${choose.label}.` : `Supply one row per ${field.label}.`,
        ...(choose ? { choice: { field: choose.name, label: choose.label, values } } : {}),
        metric: measure.metric,
      });
    }
    // Every key must add up the same groups, or the totals are not about the same thing.
    const identity = identityFields(model, measure, field, fixed, true);
    if (identity.length > 0) {
      // Rows are matched by key; the label names a gap in the message.
      const labels = new Map<string, string>();
      const sets = keys.map(
        (key) =>
          new Set(
            (groups.get(key) as number[]).map((row) => {
              const match = identityKey(identity, row);
              if (!labels.has(match)) labels.set(match, identityOf(identity, row));
              return match;
            }),
          ),
      );
      const all = new Set(sets.flatMap((set) => [...set]));
      for (let i = 0; i < keys.length; i += 1) {
        const set = sets[i] as Set<string>;
        const gap = [...all].find((group) => !set.has(group));
        if (gap !== undefined) {
          return fail({
            status: 'needs-input',
            code: 'missing-value',
            message: `${labels.get(gap) as string} has no ${measure.label} value at ${keys[i]}, so the totals at each ${field.label} do not cover the same ${identity.map((item) => item.label).join(' and ')}. A missing value is unknown, not zero.`,
            hint: 'Supply the missing value (an explicit 0 if there was none), or choose one group.',
            metric: measure.metric,
          });
        }
      }
      const [first] = identity;
      if (identity.length === 1 && first) adds = { field: first.name, label: first.label, count: all.size };
    }
  }

  // ── Values ──
  const points: SeriesPoint[] = [];
  for (const key of keys) {
    const list = groups.get(key) as number[];
    let total: Decimal | null = null;
    let missing = false;
    for (const row of list) {
      const value = measure.column.values[row];
      if (value === null || value === undefined) {
        missing = true;
        break;
      }
      total = total ? total.add(value) : value;
    }
    if (missing || total === null) {
      excluded.push({ key, reason: 'missing' });
      continue;
    }
    points.push({ key, value: total, rows: list });
  }

  const currency = checkCurrency(model, measure, points.flatMap((point) => point.rows));
  if (!currency.ok) {
    return fail({ status: currency.status === 'blocked' ? 'blocked' : 'needs-input', code: 'mixed-currency', message: currency.message, hint: currency.hint, metric: measure.metric });
  }
  if (field?.kind === 'time') {
    const evenly = spacing(points.map((point) => point.key), field.grain);
    if (evenly.even && field.grain === 'day') axis.step = evenly.step;
  }
  return {
    ok: true,
    series: {
      measure,
      metric: currency.metric,
      axis,
      field,
      points,
      excluded,
      filters,
      fields,
      completeness,
      ...(adds ? { adds } : {}),
      notes,
    },
  };
}

/** The inputs as a result carries them: plain JSON, values as decimal strings. */
export function inputsOf(model: DataModel, series: Series, points: readonly SeriesPoint[] = series.points): EstimateInputs {
  const out: EstimatePoint[] = points.map((point) => ({
    key: point.key,
    value: point.value.toString(),
    sources: sourcesOf(model, point.rows),
    aggregated: point.rows.length > 1,
  }));
  return {
    axis: { ...series.axis },
    filters: { ...series.filters },
    points: out,
    excluded: series.excluded.map((item) => ({ ...item })),
    completeness: series.completeness,
    ...(series.adds ? { adds: { ...series.adds } } : {}),
  };
}

/** The latest key of a time field that is complete (or, undeclared, simply the latest), among rows with a value. */
export function latestKey(model: DataModel, field: FieldInfo, measure: string): string | null {
  const column = own(model.columns, measure);
  if (!column || column.kind !== 'measure') return null;
  const periods = periodsOn(model, field);
  const keys = new Set<string>();
  field.keys.forEach((key, row) => {
    if (key === null || key === undefined) return;
    if (column.values[row] === null || column.values[row] === undefined) return;
    if (periods && !completeKey(key, field, periods)) return;
    keys.add(key);
  });
  const sorted = [...keys].sort(compareTimeKeys);
  return sorted[sorted.length - 1] ?? null;
}

export { getSliceField };
