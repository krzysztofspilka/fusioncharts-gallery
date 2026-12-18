/**
 * rank by change: the groups of one dimension ordered by how much each moved between
 * two observations (current − prior), within one slice.
 *
 * Each group is its own small comparison and follows compare's rules: both sides must
 * be about the same thing, rows are added only where the measure allows it, and a
 * declared period that is not complete is refused. A group without a matched value on
 * both sides is listed as missing, never ranked on a guess. Nothing here claims that
 * the changes add up to a total: that is what contribution is for.
 */
import type { Decimal } from '../core/decimal';
import type { Claim, DataModel, Operand, OperationResult, RankEntry, RankRequest, RankResult } from '../types';
import {
  addingVerdict, applySlice, checkCurrency, getGroupField, getTimeField, grainNoun, identityFields, isIssue,
  isRecord, issue, makeClaim, makeOperand, missingSentence, placeInOrder, plural, registerField, resolvePair,
  resolveSlice, seriesIssue, sliceWithout, sumRows, text, unmatched, unreconciledNotes, unreconciledPeriods,
  versionsIssue, whyNotAdded, withinCompletePeriod,
} from './shared';
import type { FieldInfo, Frame, MeasureInfo, Missing, Raw } from './shared';

export interface RankChangeInput {
  model: DataModel;
  raw: Raw;
  frame: Frame;
  request: RankRequest;
  measure: MeasureInfo;
  by: FieldInfo;
  order: 'desc' | 'asc';
  limit: number | null;
}

/** Notes written for groups left out because their two sides do not match, before the rest are counted. */
const NOTED_GROUPS = 3;

export function runRankChange(input: RankChangeInput): OperationResult {
  const { model, raw, frame, request, measure, by, order, limit } = input;
  const change = isRecord(raw.change) ? raw.change : {};
  const axisName = text(change.axis) ?? '';
  const asked = { axis: axisName, prior: text(change.prior) ?? '', current: text(change.current) ?? '' };
  request.change = asked;

  if (!axisName) return issue(frame, 'invalid-request', 'Choose the field along which the change is measured.');
  const axis = getTimeField(model, axisName) ?? getGroupField(model, axisName);
  if (!axis) {
    return issue(frame, 'unknown-field', `"${axisName}" is not a time or category field a change can be measured along.`, {
      hint: 'Choose one of the fields offered for this view.',
    });
  }
  if (axis.name === by.name) {
    return issue(frame, 'invalid-request', `${by.label} is both what is ranked and what the change is measured along.`, {
      hint: `Rank ${by.label} by its change along another field, such as a date.`,
    });
  }
  // The axis is named on every result, refusals included, so its keys can be shown as dates.
  registerField(frame, axis);
  if (!asked.prior || !asked.current) {
    return issue(frame, 'invalid-request', `Choose two ${axis.label} values to measure the change between.`);
  }

  const withoutBy = sliceWithout(raw.slice, by.name);
  const given = sliceWithout(withoutBy.slice, axisName);
  const sliced = resolveSlice(model, given.slice);
  if (!sliced.ok) return issue(frame, sliced.code, sliced.message, { hint: sliced.hint });
  if (withoutBy.dropped) frame.notes.push(`The filter on ${by.label} was not applied, because ${by.label} is what is being ranked.`);
  if (given.dropped) frame.notes.push(`The filter on ${axis.label} was not applied, because the change is measured along ${axis.label}.`);
  request.slice = { ...sliced.slice };
  const refused = applySlice(frame, measure, sliced);
  if (refused) return refused;
  const fixed = new Set<string>(Object.keys(sliced.slice));

  const pair = resolvePair(frame, axis, asked.prior, asked.current, (prior, current) => {
    asked.prior = prior;
    asked.current = current;
  });
  if (isIssue(pair)) return pair;
  const { prior, current, kind, periods, asPeriods, matchKeys, period } = pair;
  const refuse: typeof issue = (at, code, message, extra = {}) => issue(at, code, message, period ? { ...extra, period } : extra);

  // Rows of each group on each side, groups in source order of first appearance.
  const groups = new Map<string, { prior: number[]; current: number[] }>();
  let unlabelled = 0;
  let onPrior = 0;
  let onCurrent = 0;
  for (const row of sliced.rows) {
    const key = matchKeys[row];
    const side = key === prior ? 'prior' : key === current ? 'current' : null;
    if (side === null) continue;
    if (side === 'prior') onPrior += 1;
    else onCurrent += 1;
    const label = by.keys[row];
    if (label === null || label === undefined) {
      unlabelled += 1;
      continue;
    }
    let group = groups.get(label);
    if (!group) {
      group = { prior: [], current: [] };
      groups.set(label, group);
    }
    group[side].push(row);
  }
  const emptySides = [prior, current].filter((_, index) => (index === 0 ? onPrior : onCurrent) === 0);
  if (emptySides.length > 0 || groups.size === 0) {
    const where = emptySides.length > 0 ? emptySides : [prior, current];
    return refuse(frame, 'missing-value', `There is no ${measure.label} value in this slice at ${where.join(' or ')}. A missing value is unknown, not zero.`, {
      hint: `Choose ${axis.label} values that both have values in this slice.`,
      missing: where.map((key) => ({ group: '', period: key })),
    });
  }
  if (unlabelled > 0) {
    frame.notes.push(`${plural(unlabelled, 'row has', 'rows have')} no ${by.label} and ${unlabelled === 1 ? 'is' : 'are'} not ranked.`);
  }
  const sides = [...groups.values()].flatMap((group) => [group.prior, group.current]);
  const used = sides.flat();

  // Versions of the same figures: fine as what is ranked, or as the two sides of the
  // change. Anything else has to hold the dimension to one of them.
  const versions = versionsIssue(frame, measure, used, new Set<string>([by.name, axisName]), (field, values) =>
    `Choose one ${field.label}, or rank the change between ${values.length === 2 ? 'the two' : 'two of them'}.`,
  );
  if (versions) return period ? { ...versions, period } : versions;

  // Folding several series of an undescribed chart into one group is never done.
  const mixedSeries = seriesIssue(frame, used, new Set<string>([by.name, axisName, ...fixed]));
  if (mixedSeries) return mixedSeries;

  // Where a group has several rows on a side, they are added only as the measure allows.
  const several = sides.some((rows) => rows.length > 1);
  if (kind === 'period' && !measure.additive) {
    const grain = grainNoun(periods?.grain ?? 'month', 1);
    const message = measure.balance
      ? `${measure.label} is a balance, and a balance is not added across the dates in a period, so ${prior} and ${current} are not compared as ${grain} totals.`
      : `${whyNotAdded(measure)}, so its values within ${prior} and ${current} are not combined into ${grain} totals.`;
    return refuse(frame, 'ambiguous-selection', message, {
      hint: `Choose two observed ${axis.label} values to measure the change point to point.`,
    });
  }
  if (kind !== 'period' && several) {
    const verdict = addingVerdict({
      model, measure, axis, periods, asPeriods,
      withinPeriod: withinCompletePeriod(model, sliced),
      sides,
      apart: new Set<string>([by.name, axisName, ...fixed]),
    });
    if (!verdict.adds) {
      const hint = verdict.choose
        ? `Choose one ${verdict.choose.label} (field "${verdict.choose.name}") so that each ${by.label} has one value on each side.${verdict.why}`
        : `Rows repeat for the same ${by.label} and ${axis.label}. Supply one row for each, or a field that tells the rows apart.${verdict.why}`;
      return refuse(frame, 'ambiguous-selection', `Some ${by.label} values have more than one ${measure.label} value at ${prior} or ${current} in this slice, so there is no single change to rank.`, {
        hint,
      });
    }
  }

  // One change per group. A side with no row or a null, or two sides that are not about
  // the same finer combinations, leaves the change unknown: the group is listed as missing.
  const identity = identityFields(model, measure, axis, new Set<string>([by.name, ...fixed]), several);
  const ranked: { label: string; value: Decimal; before: Decimal; after: Decimal; rows: { prior: number[]; current: number[] } }[] = [];
  const missing: string[] = [];
  const gaps: Missing[] = [];
  let mismatched = 0;
  for (const [label, rows] of groups) {
    const before = rows.prior.length > 0 ? sumRows(measure.column, rows.prior) : null;
    const after = rows.current.length > 0 ? sumRows(measure.column, rows.current) : null;
    if (before === null || after === null) {
      missing.push(label);
      if (before === null) gaps.push({ group: label, period: prior });
      if (after === null) gaps.push({ group: label, period: current });
      continue;
    }
    const absent = unmatched(identity, { key: prior, rows: rows.prior }, { key: current, rows: rows.current });
    const [first] = absent;
    if (first) {
      missing.push(label);
      for (const item of absent) gaps.push({ group: `${label} · ${item.group}`, period: item.period });
      mismatched += 1;
      if (mismatched <= NOTED_GROUPS) {
        frame.notes.push(`${label} is left out: ${first.group} has no ${measure.label} value at ${first.period}, so its two sides are not the same thing.`);
      }
      continue;
    }
    ranked.push({ label, value: after.sub(before), before, after, rows });
  }
  if (mismatched > NOTED_GROUPS) {
    frame.notes.push(`${plural(mismatched - NOTED_GROUPS, `other ${by.label} value is`, `other ${by.label} values are`)} left out for the same reason.`);
  }
  if (ranked.length === 0) {
    return refuse(frame, 'missing-value', `${missingSentence(gaps, measure)}, so no ${by.label} has a change to rank.`, {
      hint: `Supply the missing values (an explicit 0 if there was none), or choose two ${axis.label} values that both have them.`,
      missing: gaps,
    });
  }

  const currency = checkCurrency(model, measure, ranked.flatMap((group) => [...group.rows.prior, ...group.rows.current]));
  if (!currency.ok) return refuse(frame, currency.code, currency.message, { hint: currency.hint, status: currency.status });
  frame.metric = currency.metric;
  // A difference of two rates is in percentage points.
  const unit = measure.isRate ? 'pp' : frame.metric.unit;

  const { placed, shown, tiesAtCutoff } = placeInOrder(ranked, order, limit);
  const all: RankEntry[] = placed.map(({ item, rank, tied }) => {
    const before: Operand = makeOperand(model, measure.column, prior, item.before, item.rows.prior);
    const after: Operand = makeOperand(model, measure.column, current, item.after, item.rows.current);
    const operand: Operand = {
      key: item.label,
      value: item.value.toString(),
      sources: [...before.sources, ...after.sources],
      // A difference, not a sum over its sources.
      aggregated: false,
    };
    return { rank, operand, tied, prior: before, current: after };
  });
  const entries = all.slice(0, shown);
  if (entries.some((entry) => entry.prior?.aggregated === true || entry.current?.aggregated === true)) {
    frame.notes.push(`Each side of a ${by.label} adds the supplied rows for it in this slice.`);
  }
  // A ranking states no total, so a control total that disagrees does not block it,
  // but the viewer must know the groups do not reconcile.
  const unreconciled = unreconciledPeriods(model, measure, by, used);
  frame.notes.push(...unreconciledNotes(unreconciled, by));

  const claims: Claim[] = [];
  for (const entry of entries) {
    const label = entry.operand.key;
    claims.push(
      makeClaim(frame, {
        id: `rank:${label}`, kind: 'rank', unit: null, subject: label, value: String(entry.rank),
        observations: [prior, current], sources: entry.operand.sources,
      }),
      makeClaim(frame, {
        id: `change:${label}`, kind: 'change', unit, subject: label, value: entry.operand.value,
        observations: [prior, current], sources: entry.operand.sources,
      }),
    );
  }

  const result: RankResult = {
    version: 1,
    revision: model.revision,
    tool: 'rank',
    status: 'ok',
    request,
    metric: frame.metric,
    filters: frame.filters,
    fields: frame.fields,
    claims,
    notes: frame.notes,
    by: { field: by.name, label: by.label },
    order,
    entries,
    totalGroups: all.length,
    tiesAtCutoff,
    missing,
    change: {
      axis: { field: axis.name, label: axis.label, kind: axis.kind, ...(pair.grain !== undefined ? { grain: pair.grain } : {}) },
      prior,
      current,
    },
  };
  if (unreconciled.length > 0) result.control = unreconciled;
  return result;
}
