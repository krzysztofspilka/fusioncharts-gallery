/**
 * checkEligibility: which of the four tools can run on this view, the request behind
 * each suggested question, and what the viewer may change.
 *
 * A tool is eligible only when a concrete default request exists for it, and that
 * request is found by running the operation itself: there is one definition of
 * "comparable", not two. The default of summary, rank and compare runs to an answer,
 * with one exception: a dimension declared `additive: false` (Budget and Actual) is never
 * chosen for the viewer. Where a tool can only answer once the viewer has picked one of
 * its values, the tool is eligible, its default is the request without that choice (it
 * returns `needs-input` / `not-additive` with the values to choose from), and the
 * dimension's slice option is `required`. Options list every choice a request may name,
 * including ones the operation will decline with a reason (an incomplete period, an
 * undescribed chart series), so that a question about them is answered with that reason
 * and not with something else.
 */
import type {
  AxisOption, CheckEligibilityFn, CompareRequest, DataModel, Eligibility, FieldOption, IssueResult, KeyOption,
  OperationRequest, OperationResult, RankRequest, SelectionOptions, Slice, SliceOption, SummaryRequest, ToolName,
} from '../types';
import { TOOL_NAMES } from '../types';
import { completePeriodsPresent, contributionSetup } from './contribution';
import { runOperation } from './run';
import {
  CONTRIBUTION_REASON, DUPLICATE_KEY_REASON, RANK_REASON, compareLabels, distinctKeys, duplicateKeyHint,
  getGroupField, getMeasure, getSliceField, getTimeField, listSliceFields, own, periodKeysOf, periodsOn,
  resolveSlice, unmappedSeries, versionFields,
} from './shared';
import type { FieldInfo, MeasureInfo } from './shared';

/** Alternatives tried per tool before giving up, so a hopeless view stays cheap. */
const MAX_TRIES = 6;
/** Axes tried for a ranking by change: each costs one run of the operation. */
const MAX_CHANGE_AXES = 3;
/** Refusals that fixing one more field can turn into an answer. */
const NARROWABLE = new Set<string>(['ambiguous-selection', 'mixed-currency', 'missing-value', 'control-mismatch']);

type SlicedRequest = SummaryRequest | RankRequest | CompareRequest;

interface View {
  model: DataModel;
  /** Usable measures with at least one value; the partition measure first. */
  measures: MeasureInfo[];
  /** Usable dimensions with at least two labels; the partition field first. */
  dimensions: FieldInfo[];
  /** Usable time fields; the declared period field first. */
  times: FieldInfo[];
  sliceFields: FieldInfo[];
  /** The series field of a chart the host has not described, if any. */
  series: FieldInfo | null;
  /**
   * Dimensions declared `additive: false` that have more than one value here: versions
   * of the same figures. A default never picks one of their values.
   */
  versions: FieldInfo[];
}

interface Attempt {
  /** The default request. When `choose` is not empty it lacks those choices and is declined for them. */
  request: OperationRequest;
  /** What the request returns once any such choice is made: the answer, or why there is none. */
  result: OperationResult;
  /** The result before anything was narrowed: why the plain question was declined, if it was. */
  first: OperationResult;
  /** Version dimensions the viewer has to pick a value of before `request` answers. */
  choose: string[];
  /** `request` with one value held for each of `choose`: used only to learn what else the request needs. */
  probed: OperationRequest;
}

type Failure = { code: string; hint?: string };

const failureOf = (result: OperationResult): Failure | null =>
  result.status === 'ok' ? null : result.hint === undefined ? { code: result.code } : { code: result.code, hint: result.hint };

function buildView(model: DataModel): View {
  const partition = model.dataset.partition;
  const periodField = model.dataset.periods?.field;
  const measures: MeasureInfo[] = [];
  const dimensions: FieldInfo[] = [];
  const times: FieldInfo[] = [];
  for (const name of model.fieldOrder) {
    const measure = getMeasure(model, name);
    if (measure) {
      if (measure.column.values.some((value) => value !== null && value !== undefined)) measures.push(measure);
      continue;
    }
    const time = getTimeField(model, name);
    if (time) {
      times.push(time);
      continue;
    }
    const dimension = getGroupField(model, name);
    if (dimension && distinctKeys(dimension).length >= 2) dimensions.push(dimension);
  }
  const first = <T extends { name: string }>(items: T[], name: string | undefined): T[] =>
    name === undefined ? items : [...items.filter((item) => item.name === name), ...items.filter((item) => item.name !== name)];
  return {
    model,
    measures: first(measures, partition?.measure),
    dimensions: first(dimensions, partition?.field),
    times: first(times, periodField),
    sliceFields: listSliceFields(model),
    series: unmappedSeries(model),
    versions: versionFields(model).filter((field) => distinctKeys(field).length >= 2),
  };
}

/** The default measure, then the first additive one when the default is not additive. */
function measuresToTry(view: View): MeasureInfo[] {
  const [preferred] = view.measures;
  if (!preferred) return [];
  if (preferred.additive) return [preferred];
  const additive = view.measures.find((measure) => measure.additive);
  return additive ? [preferred, additive] : [preferred];
}

/** Dimensions a default may group or compare by: not another series, not another currency. */
function comparableDimensions(view: View, measure: MeasureInfo): FieldInfo[] {
  return view.dimensions.filter((field) => field.name !== view.series?.name && field.name !== measure.currencyField);
}

const isVersion = (view: View, name: string): boolean => view.versions.some((field) => field.name === name);

/** A version dimension with exactly two values: comparing them takes no choice. */
const isPair = (view: View, field: FieldInfo): boolean => isVersion(view, field.name) && distinctKeys(field).length === 2;

/** Keys of a field at which the measure has a value, within some rows. */
function keysWithData(field: FieldInfo, measure: MeasureInfo, rows?: readonly number[]): string[] {
  const all = rows ?? field.keys.map((_, row) => row);
  return distinctKeys(field, all.filter((row) => {
    const value = measure.column.values[row];
    return value !== null && value !== undefined;
  }));
}

/** Declared periods over finer rows (daily rows, monthly periods): the periods present, in order. */
function finerPeriods(view: View, field: FieldInfo, rows?: readonly number[]): { keys: string[]; complete: ReadonlySet<string>; grain: 'day' | 'month' } | null {
  const periods = periodsOn(view.model, field);
  if (!periods || field.grain === periods.grain) return null;
  const all = periodKeysOf(field, periods);
  const present = new Set<string>();
  if (rows) {
    for (const row of rows) {
      const key = all[row];
      if (key !== null && key !== undefined) present.add(key);
    }
  } else {
    for (const key of all) if (key !== null) present.add(key);
  }
  return { keys: [...present].sort(compareLabels), complete: periods.complete, grain: periods.grain };
}

/**
 * Where to fix a time field by default, best first: the latest complete period (a period
 * key over finer rows when the measure can be added), then the latest key with a value.
 */
function latestKeys(view: View, time: FieldInfo, measure: MeasureInfo, rows?: readonly number[]): string[] {
  const keys = keysWithData(time, measure, rows);
  const candidates: (string | undefined)[] = [];
  const finer = finerPeriods(view, time, rows);
  if (finer && measure.additive) {
    const complete = finer.keys.filter((key) => finer.complete.has(key));
    candidates.push(complete[complete.length - 1]);
  }
  const periods = periodsOn(view.model, time);
  if (periods && !finer) {
    const complete = keys.filter((key) => periods.complete.has(key));
    candidates.push(complete[complete.length - 1]);
  }
  candidates.push(keys[keys.length - 1]);
  return [...new Set(candidates.filter((key): key is string => key !== undefined))];
}

/** Rows a request reads, split into the sets that must each be one observation. */
function rowSets(view: View, request: SlicedRequest): number[][] {
  const sliced = resolveSlice(view.model, request.slice);
  if (!sliced.ok) return [];
  if (request.tool === 'summary') return [sliced.rows];
  if (request.tool === 'rank') {
    const by = getSliceField(view.model, request.by);
    if (!by) return [sliced.rows];
    // A ranking by change reads each group on two sides: each side is one observation.
    const along = request.change ? getSliceField(view.model, request.change.axis) : null;
    const groups = new Map<string, number[]>();
    for (const row of sliced.rows) {
      const label = by.keys[row];
      if (label === null || label === undefined) continue;
      let id = label;
      if (along && request.change) {
        const key = along.keys[row];
        if (key !== request.change.prior && key !== request.change.current) continue;
        id = JSON.stringify([label, key]);
      }
      const rows = groups.get(id);
      if (rows) rows.push(row);
      else groups.set(id, [row]);
    }
    return [...groups.values()];
  }
  const axis = getSliceField(view.model, request.axis);
  if (!axis) return [sliced.rows];
  const periods = periodsOn(view.model, axis);
  const observed = new Set(distinctKeys(axis));
  const keys = periods && !observed.has(request.current) ? periodKeysOf(axis, periods) : axis.keys;
  return [
    sliced.rows.filter((row) => keys[row] === request.prior),
    sliced.rows.filter((row) => keys[row] === request.current),
  ];
}

/**
 * Run a request and, while it is declined for a reason that narrowing can cure, fix one
 * more field: the series of an undescribed chart, the currency, or the field that varies
 * inside an observation, at its latest key (time) or first value (category) that both
 * sides of a comparison have. Stops at the first answer or when nothing is left to fix.
 */
function narrow(
  view: View,
  start: SlicedRequest,
  measure: MeasureInfo,
  reserved: readonly string[],
): { request: SlicedRequest; result: OperationResult; first: OperationResult } {
  let request = start;
  let result = runOperation(view.model, request);
  const first = result;
  for (let step = 0; step < view.sliceFields.length && result.status !== 'ok'; step += 1) {
    if (!NARROWABLE.has(result.code)) break;
    const slice: Slice = request.slice ?? {};
    const taken = new Set<string>([...reserved, ...Object.keys(slice)]);
    const sets = rowSets(view, request);
    const everyRow = sets.flat();
    // A version of the same figures (Budget, Actual) is the viewer's choice, never a default's.
    const free = view.sliceFields.filter((field) => !taken.has(field.name) && !isVersion(view, field.name));
    const prefer = request.tool === 'rank' ? 'time' : 'category';
    const ordered = [...free.filter((field) => field.kind === prefer), ...free.filter((field) => field.kind !== prefer)];
    const varies = (field: FieldInfo, rows: readonly number[]): boolean => {
      const firstKey = rows.length > 0 ? field.keys[rows[0] as number] : undefined;
      return rows.some((row) => field.keys[row] !== firstKey);
    };
    let field: FieldInfo | undefined;
    if (result.code === 'mixed-currency') {
      field = free.find((candidate) => candidate.name === measure.currencyField);
    } else {
      const series = free.find((candidate) => candidate.name === view.series?.name);
      field =
        (series && varies(series, everyRow) ? series : undefined) ??
        ordered.find((candidate) => sets.some((rows) => varies(candidate, rows))) ??
        ordered.find((candidate) => varies(candidate, everyRow));
    }
    if (!field) break;
    const chosen = field;
    // Best first: the latest complete period and then later keys for time, source order for categories.
    const everywhere = keysWithData(chosen, measure, everyRow);
    const candidates =
      chosen.kind === 'time' ? [...latestKeys(view, chosen, measure, everyRow), ...[...everywhere].reverse()] : everywhere;
    // Both sides of a comparison must have the value, or the default would compare with nothing.
    const finer = chosen.kind === 'time' ? periodsOn(view.model, chosen) : null;
    const periodOf = finer && chosen.grain !== finer.grain ? periodKeysOf(chosen, finer) : null;
    const has = (rows: readonly number[], key: string): boolean =>
      rows.some((row) => chosen.keys[row] === key || (periodOf !== null && periodOf[row] === key));
    const value =
      request.tool === 'compare' ? candidates.find((key) => sets.every((rows) => has(rows, key))) : candidates[0];
    if (value === undefined) break;
    request = { ...request, slice: { ...slice, [chosen.name]: value } };
    result = runOperation(view.model, request);
  }
  return { request: result.status === 'ok' ? (result.request as SlicedRequest) : request, result, first };
}

const needsChoice = (result: OperationResult): result is IssueResult => result.status !== 'ok' && result.code === 'not-additive';

/** Values of a version dimension tried when probing what a request needs beyond the choice. */
const MAX_PROBES = 3;

/**
 * Find the default for a request. Where it is declined only because the viewer has not
 * chosen among versions of the same figures, hold one value of that dimension to learn
 * whether the request can answer and what else it needs, then take the value out again:
 * the default leaves the choice to the viewer.
 */
function settle(view: View, start: SlicedRequest, measure: MeasureInfo, reserved: readonly string[]): Attempt {
  const plain = narrow(view, start, measure, reserved);
  if (!needsChoice(plain.result)) return { ...plain, choose: [], probed: plain.request };

  const choose: string[] = [];
  let held = start;
  let probe = plain;
  for (let step = 0; step < view.versions.length && needsChoice(probe.result); step += 1) {
    const named = probe.result.dimension?.field;
    const field = view.versions.find((candidate) => candidate.name === named);
    if (!field || choose.includes(field.name)) break;
    choose.push(field.name);
    let best: { held: SlicedRequest; probe: typeof plain } | null = null;
    for (const value of distinctKeys(field).slice(0, MAX_PROBES)) {
      const next: SlicedRequest = { ...held, slice: { ...(held.slice ?? {}), [field.name]: value } };
      const tried = narrow(view, next, measure, reserved);
      best ??= { held: next, probe: tried };
      if (tried.result.status === 'ok' || needsChoice(tried.result)) {
        best = { held: next, probe: tried };
        break;
      }
    }
    if (!best) break;
    held = best.held;
    probe = best.probe;
  }
  if (probe.result.status !== 'ok') return { ...probe, choose: [], probed: probe.request };
  const kept: Slice = Object.fromEntries(Object.entries(probe.request.slice ?? {}).filter(([name]) => !choose.includes(name)));
  return { request: { ...probe.request, slice: kept }, result: probe.result, first: plain.first, choose, probed: probe.request };
}

// ───────── Options ─────────

const fieldOption = (field: { name: string; label: string }): FieldOption => ({ field: field.name, label: field.label });

/**
 * Fields that cannot be left open: those of the default slice without which the single
 * comparable slice is lost, and every dimension whose values are versions of the same
 * figures (it must be held to one value whenever it is not what is being compared).
 */
function requiredFields(view: View, attempt: Attempt): Set<string> {
  const required = new Set<string>(view.versions.map((field) => field.name));
  const request = attempt.probed as SlicedRequest;
  const slice = request.slice ?? {};
  for (const name of Object.keys(slice)) {
    if (required.has(name)) continue;
    const rest: Slice = Object.fromEntries(Object.entries(slice).filter(([key]) => key !== name));
    const without = runOperation(view.model, { ...request, slice: rest });
    if (without.status !== 'ok' && NARROWABLE.has(without.code)) required.add(name);
  }
  return required;
}

/**
 * Every field a slice may fix, with its values. On a period field with finer rows the
 * declared periods come first ("2026-02"), then the observed keys ("2026-02-14").
 */
function sliceOptions(view: View, required: ReadonlySet<string>): SliceOption[] {
  const options: SliceOption[] = [];
  for (const field of view.sliceFields) {
    const observed = distinctKeys(field);
    const values = [...(finerPeriods(view, field)?.keys ?? []), ...observed];
    if (values.length === 0) continue;
    options.push({
      field: field.name,
      label: field.label,
      kind: field.kind,
      ...(field.grain !== undefined ? { grain: field.grain } : {}),
      values,
      required: required.has(field.name),
    });
  }
  return options;
}

/**
 * The keys two sides may be chosen from. With declared periods the keys carry the
 * host's completeness flag: a comparison of a period not flagged complete is declined.
 */
function axisOption(view: View, axis: FieldInfo, asPeriods: boolean): AxisOption {
  const base = { field: axis.name, label: axis.label, kind: axis.kind };
  if (axis.kind !== 'time') return { ...base, keys: distinctKeys(axis).map((key): KeyOption => ({ key })) };
  const finer = asPeriods ? finerPeriods(view, axis) : null;
  if (finer) {
    return { ...base, grain: finer.grain, keys: finer.keys.map((key) => ({ key, complete: finer.complete.has(key) })) };
  }
  const periods = periodsOn(view.model, axis);
  const flagged = periods !== null && axis.grain === periods.grain;
  return {
    ...base,
    ...(axis.grain !== undefined ? { grain: axis.grain } : {}),
    keys: distinctKeys(axis).map((key): KeyOption => (flagged ? { key, complete: periods.complete.has(key) } : { key })),
  };
}

// ───────── The four tools ─────────

const NOT_ALLOWED = 'This question type is turned off for this view.';

function disabled(tool: ToolName, code: string, reason: string, hint?: string): Eligibility {
  return hint === undefined ? { tool, eligible: false, code, reason } : { tool, eligible: false, code, reason, hint };
}

/** A declared row key that repeats disables every tool that matches or adds rows. */
function duplicateKey(view: View, tool: ToolName): Eligibility | null {
  const key = view.model.rowKey;
  if (!key || key.unique) return null;
  return disabled(tool, 'duplicate-row-key', DUPLICATE_KEY_REASON, duplicateKeyHint(view.model));
}

function summaryEntry(view: View): Eligibility {
  if (view.measures.length === 0) {
    return disabled('summary', 'no-measure', 'This view has no numeric measure to summarize.', 'Supply a numeric field, or map one to the measure role.');
  }
  let last: Attempt | null = null;
  for (const measure of view.measures.slice(0, MAX_TRIES)) {
    const attempt = settle(view, { tool: 'summary', measure: measure.name, slice: {} }, measure, []);
    last ??= attempt;
    if (attempt.result.status !== 'ok') continue;
    const options: SelectionOptions = {
      measures: view.measures.map(fieldOption),
      axes: [],
      groupBy: [],
      slices: sliceOptions(view, requiredFields(view, attempt)),
    };
    return { tool: 'summary', eligible: true, defaults: attempt.request, options };
  }
  const failure = last?.result;
  if (failure && failure.status !== 'ok') return disabled('summary', failure.code, failure.message, failure.hint);
  return disabled('summary', 'no-measure', 'This view has no numeric measure to summarize.');
}

/** Where a ranking starts on time: the latest observation first, then earlier ones. */
function rankStarts(view: View, measure: MeasureInfo): Slice[] {
  const [time] = view.times;
  const keys = time ? [...latestKeys(view, time, measure), ...keysWithData(time, measure).reverse()] : [];
  const starts: Slice[] = time ? [...new Set(keys)].slice(0, MAX_TRIES).map((key) => ({ [time.name]: key })) : [];
  if (starts.length === 0) starts.push({});
  return starts;
}

function rankEntry(view: View): Eligibility {
  if (view.measures.length === 0) {
    return disabled('rank', 'no-measure', 'This view has no numeric measure to rank.', 'Supply a numeric field, or map one to the measure role.');
  }
  const duplicated = duplicateKey(view, 'rank');
  if (duplicated) return duplicated;
  const offer = (measure: MeasureInfo, attempt: Attempt): Eligibility => ({
    tool: 'rank',
    eligible: true,
    defaults: attempt.request,
    options: {
      measures: view.measures.map(fieldOption),
      // Not part of a value ranking: the axes along which the groups can be ranked by their change.
      axes: changeAxes(view, measure, attempt.request as RankRequest),
      groupBy: view.dimensions.map(fieldOption),
      slices: sliceOptions(view, requiredFields(view, attempt)),
    },
  });
  const ranksTwo = (attempt: Attempt): boolean =>
    attempt.result.status === 'ok' && attempt.result.tool === 'rank' && attempt.result.totalGroups >= 2;

  let failure: Failure | null = null;
  let anyDimension = false;
  // Kept for last: a ranking that answers only once the viewer has chosen a version.
  let pending: { measure: MeasureInfo; attempt: Attempt } | null = null;
  for (const measure of measuresToTry(view)) {
    const all = comparableDimensions(view, measure);
    const ordinary = all.filter((field) => !isVersion(view, field.name));

    // Exactly two versions (Budget and Actual): rank the other dimension by the change
    // between them. It takes no choice, and it is the question such a view is for.
    for (const pair of view.versions.filter((field) => isPair(view, field))) {
      const [prior, current] = distinctKeys(pair) as [string, string];
      for (const by of ordinary.slice(0, MAX_TRIES)) {
        for (const slice of rankStarts(view, measure).slice(0, 2)) {
          const attempt = settle(
            view,
            { tool: 'rank', measure: measure.name, by: by.name, slice, order: 'desc', change: { axis: pair.name, prior, current } },
            measure,
            [by.name, pair.name],
          );
          if (ranksTwo(attempt) && attempt.choose.length === 0) return offer(measure, attempt);
        }
      }
    }

    // Ordinary dimensions first; a version dimension can itself be ranked without choosing.
    for (const by of [...ordinary, ...all.filter((field) => isVersion(view, field.name))].slice(0, MAX_TRIES)) {
      anyDimension = true;
      for (const slice of rankStarts(view, measure)) {
        const attempt = settle(view, { tool: 'rank', measure: measure.name, by: by.name, slice, order: 'desc' }, measure, [by.name]);
        const { result } = attempt;
        if (!ranksTwo(attempt)) {
          // Why the ranking as asked was declined, or why narrowing it left too few groups.
          failure ??= failureOf(result) ?? failureOf(attempt.first);
          // An earlier observation can have more groups; it cannot cure rows that repeat.
          if (result.status !== 'ok') break;
          continue;
        }
        if (attempt.choose.length === 0) return offer(measure, attempt);
        pending ??= { measure, attempt };
        break;
      }
    }
  }
  if (pending) return offer(pending.measure, pending.attempt);
  if (!anyDimension) {
    return disabled('rank', 'no-categories', RANK_REASON, 'Supply a category field with at least two values and one row per category.');
  }
  const code = failure === null ? 'no-categories' : failure.code === 'ambiguous-selection' ? 'repeated-categories' : failure.code;
  return disabled('rank', code, RANK_REASON, failure?.hint ?? 'Supply at least two categories with a value at one observation.');
}

/**
 * Axes along which the default ranking's groups can instead be ranked by how much each
 * changed (`RankRequest.change`): those where the default pair of keys gives at least
 * two groups a change.
 */
function changeAxes(view: View, measure: MeasureInfo, defaults: RankRequest): AxisOption[] {
  const axes: AxisOption[] = [];
  // Time first. A category axis is a pair of scenarios (budget and actual), so only
  // dimensions with a handful of values are tried.
  const scenarios = comparableDimensions(view, measure).filter((field) => distinctKeys(field).length <= MAX_TRIES);
  const candidates = [...view.times, ...scenarios].filter((axis) => axis.name !== defaults.by);
  // Hold what the default holds, and one value of any version dimension it leaves to the
  // viewer: the trial only establishes that the axis works once that choice is made.
  const base: Slice = { ...(defaults.slice ?? {}) };
  for (const axis of candidates.slice(0, MAX_CHANGE_AXES)) {
    const slice: Slice = Object.fromEntries(Object.entries(base).filter(([name]) => name !== axis.name));
    for (const version of view.versions) {
      const [first] = distinctKeys(version);
      if (version.name !== axis.name && version.name !== defaults.by && own(slice, version.name) === undefined && first !== undefined) {
        slice[version.name] = first;
      }
    }
    const sliced = resolveSlice(view.model, slice);
    if (!sliced.ok) continue;
    for (const [prior, current] of pairsOn(view, axis, measure, sliced.rows)) {
      const result = runOperation(view.model, {
        tool: 'rank', measure: measure.name, by: defaults.by, slice, change: { axis: axis.name, prior, current },
      });
      if (result.status !== 'ok' || result.tool !== 'rank' || result.totalGroups < 2) continue;
      axes.push(axisOption(view, axis, !axis.keys.includes(current)));
      break;
    }
  }
  return axes;
}

const COMPARE_REASON = 'Select two comparable observations of one measure.';

/**
 * When the rows of a slice carry more than one currency, fix the first one, so the pair
 * of observations offered by default is a pair that can be compared.
 */
function oneCurrency(view: View, measure: MeasureInfo, slice: Slice, axis: string): Slice {
  const name = measure.currencyField;
  if (name === null || name === axis || own(slice, name) !== undefined) return slice;
  const field = view.sliceFields.find((candidate) => candidate.name === name);
  const sliced = resolveSlice(view.model, slice);
  if (!field || !sliced.ok) return slice;
  const codes = keysWithData(field, measure, sliced.rows);
  const [first] = codes;
  return codes.length > 1 && first !== undefined ? { ...slice, [name]: first } : slice;
}

/**
 * Default pairs on an axis, best first. With declared periods only complete periods are
 * a pair (anything else would be declined); over finer rows the latest two observed keys
 * follow as a point-to-point alternative.
 */
function pairsOn(view: View, axis: FieldInfo, measure: MeasureInfo, rows: readonly number[]): [string, string][] {
  const pairs: [string, string][] = [];
  const add = (keys: readonly string[]): void => {
    const prior = keys[keys.length - 2];
    const current = keys[keys.length - 1];
    if (prior === undefined || current === undefined) return;
    if (!pairs.some((pair) => pair[0] === prior && pair[1] === current)) pairs.push([prior, current]);
  };
  const observed = keysWithData(axis, measure, rows);
  const periods = axis.kind === 'time' ? periodsOn(view.model, axis) : null;
  if (periods && axis.grain === periods.grain) {
    add(observed.filter((key) => periods.complete.has(key)));
    return pairs;
  }
  const finer = axis.kind === 'time' ? finerPeriods(view, axis, rows) : null;
  if (finer && measure.additive) add(finer.keys.filter((key) => finer.complete.has(key)));
  add(observed);
  return pairs;
}

function compareEntry(view: View): Eligibility {
  if (view.measures.length === 0) {
    return disabled('compare', 'no-measure', 'This view has no numeric measure to compare.', 'Supply a numeric field, or map one to the measure role.');
  }
  const duplicated = duplicateKey(view, 'compare');
  if (duplicated) return duplicated;
  let found: { attempt: Attempt; measure: MeasureInfo } | null = null;
  // Kept for last: a comparison that answers only once the viewer has chosen a version.
  let pending: { attempt: Attempt; measure: MeasureInfo } | null = null;
  let failure: Failure | null = null;
  search: for (const measure of measuresToTry(view)) {
    const dimensions = comparableDimensions(view, measure);
    // Budget against Actual needs no choice, so it comes first. Among three or more
    // versions a pair would be a choice made for the viewer: that axis is never a default.
    const axes = [
      ...dimensions.filter((field) => isPair(view, field)),
      ...view.times,
      ...dimensions.filter((field) => !isVersion(view, field.name)),
    ].slice(0, MAX_TRIES);
    for (const axis of axes) {
      // Two currencies are never compared, so the measure's own currency field is not an axis.
      if (axis.name === measure.currencyField) continue;
      // Two categories are compared at one observation: the latest, when the view has a time field.
      const [time] = view.times;
      const starts: Slice[] =
        axis.kind === 'category' && time ? latestKeys(view, time, measure).map((key) => ({ [time.name]: key })) : [];
      if (starts.length === 0) starts.push({});
      for (const start of starts) {
        const slice = oneCurrency(view, measure, start, axis.name);
        const sliced = resolveSlice(view.model, slice);
        if (!sliced.ok) continue;
        const pairs = pairsOn(view, axis, measure, sliced.rows);
        if (pairs.length === 0 && slice !== start && measure.currencyField !== null) {
          // Within one currency there are not two observations left to compare.
          failure ??= {
            code: 'mixed-currency',
            hint: `${measure.label} is recorded in more than one currency. Supply values converted to one currency, or at least two observations in the same currency.`,
          };
        }
        for (const [prior, current] of pairs) {
          const attempt = settle(view, { tool: 'compare', measure: measure.name, axis: axis.name, prior, current, slice }, measure, [axis.name]);
          const { result } = attempt;
          if (result.status === 'ok') {
            if (attempt.choose.length === 0) {
              found = { attempt, measure };
              break search;
            }
            pending ??= { attempt, measure };
            continue;
          }
          failure ??= failureOf(result);
        }
      }
    }
  }
  const chosen = found ?? pending;
  if (!chosen) {
    if (failure) {
      return disabled('compare', failure.code, COMPARE_REASON, failure.hint ?? 'Supply one value per observation, or a field that tells repeated rows apart.');
    }
    const [time] = view.times;
    const periods = time ? periodsOn(view.model, time) : null;
    return periods
      ? disabled('compare', 'no-complete-periods', 'Two complete periods are needed to compare a change.', 'List at least two periods that have data in periods.complete.')
      : disabled('compare', 'no-observations', COMPARE_REASON, 'Supply at least two observations of one measure: two dates or two categories.');
  }
  const defaults = chosen.attempt.request as CompareRequest;
  const options: SelectionOptions = {
    measures: view.measures.map(fieldOption),
    axes: [],
    groupBy: [],
    slices: sliceOptions(view, requiredFields(view, chosen.attempt)),
  };
  for (const axis of [...view.times, ...view.dimensions]) {
    const finer = finerPeriods(view, axis);
    let asPeriods =
      finer !== null && chosen.measure.additive && finer.keys.filter((key) => finer.complete.has(key)).length >= 2;
    // The listed keys must be the kind of key the default request uses.
    if (axis.name === defaults.axis) asPeriods = finer !== null && !axis.keys.includes(defaults.current);
    const option = axisOption(view, axis, asPeriods);
    if (option.keys.length >= 2) options.axes.push(option);
  }
  return { tool: 'compare', eligible: true, defaults, options };
}

/**
 * Contribution is offered whenever the declarations allow it and two complete periods
 * have data. Its default may still be declined (a missing group, a control total that
 * disagrees): that refusal is the answer the viewer needs, and no narrower request exists.
 * The exception is a view that holds versions of the same figures: a contribution request
 * cannot hold such a dimension to one value, so the tool cannot answer at all.
 */
function contributionEntry(view: View): Eligibility {
  const setup = contributionSetup(view.model);
  if (!setup.ok) return disabled('contribution', 'no-partition', CONTRIBUTION_REASON, setup.hint);
  const duplicated = duplicateKey(view, 'contribution');
  if (duplicated) return duplicated;
  const complete = completePeriodsPresent(setup);
  const prior = complete[complete.length - 2];
  const current = complete[complete.length - 1];
  if (prior === undefined || current === undefined) {
    return disabled(
      'contribution',
      'no-complete-periods',
      'Two complete periods are needed to break down a change.',
      'List at least two periods that have data in periods.complete.',
    );
  }
  const defaults: OperationRequest = { tool: 'contribution', prior, current };
  const trial = runOperation(view.model, defaults);
  if (needsChoice(trial)) {
    const name = trial.dimension?.label ?? 'version';
    return disabled(
      'contribution',
      'not-additive',
      trial.message,
      `A contribution request has no slice, so it cannot hold ${name} to one value. Supply the rows of one ${name} to this view, or use a comparison or a ranking by change between two of them.`,
    );
  }
  const present = new Set<string>();
  for (const key of setup.periodOfRow) if (key !== null) present.add(key);
  const options: SelectionOptions = {
    measures: [fieldOption(setup.measure)],
    axes: [
      {
        field: setup.time.name,
        label: setup.time.label,
        kind: 'time',
        grain: setup.periods.grain,
        keys: [...present].sort(compareLabels).map((key) => ({ key, complete: setup.periods.complete.has(key) })),
      },
    ],
    // Not a choice: the declared partition, listed so the question can name it.
    groupBy: [fieldOption(setup.partition)],
    slices: [],
  };
  return { tool: 'contribution', eligible: true, defaults, options };
}

export const checkEligibility: CheckEligibilityFn = (model, allow) => {
  const allowed = new Set<unknown>(Array.isArray(allow) ? allow : []);
  let view: View | null = null;
  return TOOL_NAMES.map((tool): Eligibility => {
    if (!allowed.has(tool)) {
      return disabled(tool, 'not-allowed', NOT_ALLOWED, `Add "${tool}" to the tools allowlist to offer it.`);
    }
    try {
      view ??= buildView(model);
      switch (tool) {
        case 'summary':
          return summaryEntry(view);
        case 'rank':
          return rankEntry(view);
        case 'compare':
          return compareEntry(view);
        case 'contribution':
          return contributionEntry(view);
      }
    } catch {
      return disabled(tool, 'not-eligible', 'This view could not be checked for this question type.');
    }
  });
};
