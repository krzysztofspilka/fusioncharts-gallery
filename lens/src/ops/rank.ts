/**
 * rank: one value per group within one slice, competition ranking (1, 1, 3), ties in
 * label order. Several rows per group are added only for an additive measure, and then
 * every group must have a value at every time key the slice leaves open: a group that
 * lacks one has an unknown total, and the ranking is not given.
 */
import type { Decimal } from '../core/decimal';
import type { Claim, DataModel, OperationResult, RankEntry, RankRequest, RankResult } from '../types';
import {
  KEY_SEPARATOR, applySlice, checkCurrency, distinctKeys, duplicateKeyIssue, echoSlice, fixedObservations,
  getGroupField, getMeasure, identityFields, identityKey, identityOf, issue, listSliceFields, makeClaim, makeOperand,
  missingSentence, newFrame, placeInOrder, plural, registerField, resolveSlice, seriesIssue, sliceWithout, sumRows,
  text, unknownMeasure, unreconciledNotes, unreconciledPeriods, varyingField, versionFields, versionsIssue,
  whyNotAdded,
} from './shared';
import { runRankChange } from './rank-change';
import type { FieldInfo, Missing, Raw } from './shared';

export function runRank(model: DataModel, raw: Raw): OperationResult {
  const measureName = text(raw.measure) ?? '';
  const byName = text(raw.by) ?? '';
  const request: RankRequest = { tool: 'rank', measure: measureName, by: byName, slice: echoSlice(raw.slice), order: 'desc' };
  const frame = newFrame(model, request, measureName);

  if (!measureName) return issue(frame, 'invalid-request', 'Choose a measure to rank.');
  const measure = getMeasure(model, measureName);
  if (!measure) return unknownMeasure(frame, measureName);
  frame.metric = measure.metric;

  if (!byName) return issue(frame, 'invalid-request', 'Choose the category to rank.');
  const by = getGroupField(model, byName);
  if (!by) {
    return issue(frame, 'unknown-field', `"${byName}" is not a category this view can be ranked by.`, {
      hint: 'Choose one of the category fields offered for this view.',
    });
  }

  if (raw.order !== undefined && raw.order !== null && raw.order !== 'desc' && raw.order !== 'asc') {
    return issue(frame, 'invalid-request', 'The order must be "desc" (largest first) or "asc" (smallest first).');
  }
  const order = raw.order === 'asc' ? 'asc' : 'desc';
  request.order = order;

  let limit: number | null = null;
  if (raw.limit !== undefined && raw.limit !== null) {
    if (typeof raw.limit !== 'number' || !Number.isSafeInteger(raw.limit) || raw.limit < 1) {
      return issue(frame, 'invalid-request', 'The limit must be a whole number of at least 1.');
    }
    limit = raw.limit;
    request.limit = limit;
  }

  const duplicated = duplicateKeyIssue(frame);
  if (duplicated) return duplicated;

  if (raw.change !== undefined && raw.change !== null) {
    return runRankChange({ model, raw, frame, request, measure, by, order, limit });
  }

  const given = sliceWithout(raw.slice, byName);
  const sliced = resolveSlice(model, given.slice);
  if (!sliced.ok) return issue(frame, sliced.code, sliced.message, { hint: sliced.hint });
  if (given.dropped) frame.notes.push(`The filter on ${by.label} was not applied, because ${by.label} is what is being ranked.`);
  request.slice = { ...sliced.slice };
  const refused = applySlice(frame, measure, sliced);
  if (refused) return refused;
  const observations = fixedObservations(model, sliced.slice);
  const fixed = new Set<string>([byName, ...Object.keys(sliced.slice)]);

  // Versions of the same figures are ranked against each other only when they are what
  // is ranked; otherwise the ranking must hold the dimension to one of them.
  const versions = versionsIssue(frame, measure, sliced.rows, new Set<string>([byName]), (field, values) =>
    `Choose one ${field.label}, or rank by ${field.label}${values.length === 2 ? ' to set the two side by side' : ''}.`,
  );
  if (versions) return versions;

  // Ranking the series themselves is the viewer's explicit choice; folding several
  // series into each ranked group is not.
  const mixedSeries = seriesIssue(frame, sliced.rows, fixed);
  if (mixedSeries) return mixedSeries;

  // Group rows by label, in source order of first appearance.
  const groups = new Map<string, number[]>();
  let unlabelled = 0;
  for (const row of sliced.rows) {
    const label = by.keys[row];
    if (label === null || label === undefined) {
      unlabelled += 1;
      continue;
    }
    const rows = groups.get(label);
    if (rows) rows.push(row);
    else groups.set(label, [row]);
  }
  if (groups.size === 0) {
    return issue(frame, 'no-data', `There are no ${by.label} values in this slice.`, { hint: 'Change the filters.' });
  }
  if (unlabelled > 0) {
    frame.notes.push(`${plural(unlabelled, 'row has', 'rows have')} no ${by.label} and ${unlabelled === 1 ? 'is' : 'are'} not ranked.`);
  }

  // Ranking versions of the same figures against each other (Budget, Forecast, Actual):
  // each must be a reading of the same things, or the larger one is only the fuller one.
  if (versionFields(model).some((field) => field.name === by.name) && groups.size > 1) {
    const identity = identityFields(model, measure, by, new Set<string>(Object.keys(sliced.slice)));
    if (identity.length > 0) {
      const members = new Map<string, Set<string>>();
      // Every member's matching key, with its label for messages.
      const everything = new Map<string, string>();
      for (const [label, rows] of groups) {
        const held = new Set<string>();
        for (const row of rows) {
          const key = identityKey(identity, row);
          held.add(key);
          if (!everything.has(key)) everything.set(key, identityOf(identity, row));
        }
        members.set(label, held);
      }
      const absent: Missing[] = [];
      for (const [label, held] of members) {
        for (const [member, name] of everything) if (!held.has(member)) absent.push({ group: name, period: label });
      }
      if (absent.length > 0) {
        return issue(frame, 'missing-value', `${missingSentence(absent, measure)}, so the ${by.label} values are not readings of the same things and are not ranked against each other.`, {
          hint: `Supply the missing values (an explicit 0 if there was none), or filter to what every ${by.label} has.`,
          missing: absent,
        });
      }
    }
  }

  // Time fields the slice leaves open, each with the keys found in this slice.
  const groupedRows = [...groups.values()].flat();
  const open: { field: FieldInfo; universe: string[] }[] = listSliceFields(model)
    .filter((field) => field.kind === 'time' && !fixed.has(field.name))
    .map((field) => ({ field, universe: distinctKeys(field, groupedRows) }))
    .filter((item) => item.universe.length > 1);
  const repeated = [...groups.values()].some((rows) => rows.length > 1);
  const [spread] = open;
  // A refusal about these keys names their field, so they can be shown as dates.
  for (const item of open) registerField(frame, item.field);

  // A flow is added across rows and dates. A balance is added across the finer rows of
  // one observation, never across dates. Anything else is never added.
  const addsRows = measure.additive || measure.balance;
  if ((!addsRows && repeated) || (!measure.additive && spread)) {
    const choose = spread ? spread.field : varyingField(model, [...groups.values()], fixed, 'time');
    const why = `${whyNotAdded(measure)}${measure.isRate || measure.balance ? '' : ', so its values are not added'}.`;
    const message = spread
      ? `This slice holds ${measure.label} at ${plural(spread.universe.length, `${spread.field.label} value`)}, so there is no single observation to rank. ${why}`
      : `Some ${by.label} values have more than one ${measure.label} value in this slice. ${why}`;
    const declare = measure.isRate || measure.balance
      ? ''
      : ` If these values can be added, a developer can declare aggregation: 'sum' on "${measure.name}".`;
    const hint = choose
      ? `Choose one ${choose.label} (field "${choose.name}") to rank a single observation.${declare}`
      : `Rows repeat for the same ${by.label}. Supply one row per ${by.label}, or a field that tells the rows apart.${declare}`;
    return issue(frame, 'ambiguous-selection', message, { hint });
  }

  // Adding across time keys: every group, and every finer combination inside it, needs a
  // value at every key the others have. An absent row and a null are both unknown, and an
  // unknown part makes the total unknown.
  if (open.length > 0) {
    const gaps: Missing[] = [];
    const sliceFixed = new Set<string>(Object.keys(sliced.slice));
    for (const { field, universe } of open) {
      const identity = identityFields(model, measure, field, sliceFixed);
      const members = new Map<string, Set<string>>();
      const names = new Map<string, string>();
      for (const [label, rows] of groups) {
        for (const row of rows) {
          const member = identity.length > 0 ? identityKey(identity, row) : label;
          let valued = members.get(member);
          if (!valued) {
            valued = new Set<string>();
            members.set(member, valued);
            names.set(member, identity.length > 0 ? identityOf(identity, row) : label);
          }
          const key = field.keys[row];
          const value = measure.column.values[row];
          if (key !== null && key !== undefined && value !== null && value !== undefined) valued.add(key);
        }
      }
      for (const [member, valued] of members) {
        for (const key of universe) if (!valued.has(key)) gaps.push({ group: names.get(member) as string, period: key });
      }
    }
    if (gaps.length > 0) {
      return issue(frame, 'missing-value', `${missingSentence(gaps, measure)}, so totals over this slice cannot be ranked against each other.`, {
        hint: `Supply the missing values (an explicit 0 if there was none), or choose one ${(spread as { field: FieldInfo }).field.label} where every ${by.label} has a value.`,
        missing: gaps,
      });
    }
  }

  // One value per group. A null leaves that group's value unknown: it is listed as
  // missing, never ranked as zero.
  const ranked: { label: string; value: Decimal; rows: number[] }[] = [];
  const missing: string[] = [];
  const gaps: Missing[] = [];
  const at = observations.join(KEY_SEPARATOR);
  for (const [label, rows] of groups) {
    const value = sumRows(measure.column, rows);
    if (value === null) {
      missing.push(label);
      gaps.push({ group: label, period: at });
      continue;
    }
    ranked.push({ label, value, rows });
  }
  if (ranked.length === 0) {
    return issue(
      frame,
      'missing-value',
      `No ${by.label} has a ${measure.label} value in this slice. A missing value is unknown, not zero.`,
      { hint: 'Supply the missing values, or choose a slice where each group has one.', missing: gaps },
    );
  }

  const currency = checkCurrency(model, measure, ranked.flatMap((group) => group.rows));
  if (!currency.ok) return issue(frame, currency.code, currency.message, { hint: currency.hint, status: currency.status });
  frame.metric = currency.metric;
  const unit = frame.metric.unit;

  const { placed, shown, tiesAtCutoff } = placeInOrder(ranked, order, limit);
  const all: RankEntry[] = placed.map(({ item, rank, tied }) => ({
    rank,
    operand: makeOperand(model, measure.column, item.label, item.value, item.rows),
    tied,
  }));
  const entries = all.slice(0, shown);

  if (entries.some((entry) => entry.operand.aggregated)) {
    frame.notes.push(`Each ${by.label} value adds the supplied rows for that ${by.label} in this slice.`);
  }
  // A ranking states no total, so a control total that disagrees does not block it,
  // but the viewer must know the groups do not reconcile.
  const unreconciled = unreconciledPeriods(model, measure, by, sliced.rows);
  frame.notes.push(...unreconciledNotes(unreconciled, by));

  const claims: Claim[] = [];
  for (const entry of entries) {
    const label = entry.operand.key;
    claims.push(
      makeClaim(frame, {
        id: `rank:${label}`, kind: 'rank', unit: null, subject: label, value: String(entry.rank),
        observations, sources: entry.operand.sources,
      }),
      makeClaim(frame, {
        id: `value:${label}`, kind: 'value', unit, subject: label, value: entry.operand.value,
        observations, sources: entry.operand.sources,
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
  };
  if (unreconciled.length > 0) result.control = unreconciled;
  return result;
}
