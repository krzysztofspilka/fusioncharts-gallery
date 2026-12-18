/**
 * contribution: for a declared partition of a flow or a balance and two complete
 * periods (for a balance: two closed snapshots), each group's signed change, reconciled
 * against the net movement at source precision.
 * Every group, and every finer combination inside a group, must be present in both
 * periods: an absent row is unknown, never zero. Control totals, when the host
 * supplies them, are checked before any breakdown.
 */
import { Decimal } from '../core/decimal';
import { compareTimeKeys, isAdjacentPeriod, isValidPeriodKey } from '../core/time';
import type {
  Claim, ContributionGroup, ContributionRequest, ContributionResult, ControlCheck, DataModel, IssueCode, IssueResult,
  Operand, OperationResult, PartitionSpec,
} from '../types';
import {
  CONTRIBUTION_REASON, checkCurrency, compareLabels, directionOf, duplicateKeyIssue, getGroupField, getMeasure,
  getTimeField, grainNoun, identityFields, isOrAre, issue as baseIssue, makeClaim, makeOperand, missingSentence,
  newFrame, own, periodKeysOf, periodOption, periodsOn, plural, relativeChange, sumRows, text, unmatched,
  versionFields, versionsIssue,
} from './shared';
import type { FieldInfo, IssueExtra, MeasureInfo, Missing, PeriodInfo, Raw } from './shared';

export type ContributionSetup =
  | {
      ok: true;
      measure: MeasureInfo;
      partition: FieldInfo;
      time: FieldInfo;
      periods: PeriodInfo;
      spec: PartitionSpec;
      /** The declared period each row falls in. */
      periodOfRow: (string | null)[];
    }
  | { ok: false; hint: string };

/** Everything the host must have declared for a breakdown, or what is missing. */
export function contributionSetup(model: DataModel): ContributionSetup {
  const spec = model.dataset.partition;
  const declared = model.dataset.periods;
  if (!spec || typeof spec.field !== 'string' || typeof spec.measure !== 'string') {
    return {
      ok: false,
      hint: 'Declare `partition` (the group field and an additive measure, exclusive and exhaustive) and `periods` with the complete periods.',
    };
  }
  if (spec.exclusive !== true || spec.exhaustive !== true) {
    return { ok: false, hint: 'The partition must be declared both exclusive and exhaustive.' };
  }
  if (!declared) {
    return { ok: false, hint: 'Declare `periods` (field, grain and the complete periods) so two complete periods can be compared.' };
  }
  const measure = getMeasure(model, spec.measure);
  if (!measure) return { ok: false, hint: `The partition measure "${spec.measure}" is not a usable measure in this view.` };
  if (measure.isRate) {
    return { ok: false, hint: `"${spec.measure}" is a rate. A breakdown needs a measure whose group values add up to the total.` };
  }
  if (!measure.additive && !measure.balance) {
    return {
      ok: false,
      hint: `Declare aggregation: 'sum' (a flow) or 'balance' (a stock at a date) on "${spec.measure}" if its group values add up to the total.`,
    };
  }
  const partition = getGroupField(model, spec.field);
  if (!partition) return { ok: false, hint: `The partition field "${spec.field}" is not a usable category in this view.` };
  if (versionFields(model).some((field) => field.name === partition.name)) {
    // The parts of a partition add up to the total; versions of the same figures do not.
    return {
      ok: false,
      hint: `The partition field "${spec.field}" is declared "additive": false: its values are versions of the same figures and cannot be the parts of a total. Declare the partition on a dimension whose values add up.`,
    };
  }
  const time = getTimeField(model, declared.field);
  if (!time) return { ok: false, hint: `The period field "${declared.field}" is not a usable time field in this view.` };
  const periods = periodsOn(model, time);
  if (!periods) {
    return { ok: false, hint: `The values of "${declared.field}" cannot be placed in the declared ${String(declared.grain)} periods.` };
  }
  return { ok: true, measure, partition, time, periods, spec, periodOfRow: periodKeysOf(time, periods) };
}

/** Complete periods that have rows in this view, in chronological order. */
export function completePeriodsPresent(setup: Extract<ContributionSetup, { ok: true }>): string[] {
  const present = new Set<string>();
  for (const key of setup.periodOfRow) if (key !== null && setup.periods.complete.has(key)) present.add(key);
  return [...present].sort(compareTimeKeys);
}

export function runContribution(model: DataModel, raw: Raw): OperationResult {
  const request: ContributionRequest = {
    tool: 'contribution',
    prior: text(raw.prior) ?? '',
    current: text(raw.current) ?? '',
  };
  const frame = newFrame(model, request, text(model.dataset.partition?.measure) ?? '');

  const setup = contributionSetup(model);
  if (!setup.ok) return baseIssue(frame, 'not-eligible', CONTRIBUTION_REASON, { hint: setup.hint });
  const { measure, partition, time, periods, spec, periodOfRow } = setup;
  frame.metric = measure.metric;
  const periodField: ContributionResult['period'] = periodOption(time, periods);
  const partitionField: ContributionResult['partition'] = { field: partition.name, label: partition.label };
  // An issue also says which breakdown it was about, so it can be worded like the answer.
  const issue = (at: typeof frame, code: IssueCode, message: string, extra: IssueExtra = {}): IssueResult =>
    baseIssue(at, code, message, { ...extra, period: periodField, partition: partitionField });

  const duplicated = duplicateKeyIssue(frame);
  if (duplicated) return { ...duplicated, period: periodField, partition: partitionField };

  if (!request.prior || !request.current) return issue(frame, 'invalid-request', 'Choose two complete periods to compare.');
  const rowsOf = (period: string): number[] => {
    const rows: number[] = [];
    periodOfRow.forEach((key, row) => {
      if (key === period) rows.push(row);
    });
    return rows;
  };
  for (const key of [request.prior, request.current]) {
    if (!isValidPeriodKey(key, periods.grain) || rowsOf(key).length === 0) {
      return issue(frame, 'unknown-key', `"${key}" is not a ${grainNoun(periods.grain, 1)} of ${time.label} in this view.`, {
        hint: `Use one of the complete ${grainNoun(periods.grain)} in this view, written like ${[...periods.complete][0] ?? (periods.grain === 'month' ? '2026-03' : '2026-03-31')}.`,
      });
    }
  }
  if (request.prior === request.current) {
    return issue(frame, 'invalid-request', `Both periods are ${request.prior}. Choose two different ${grainNoun(periods.grain)}.`);
  }
  if (compareTimeKeys(request.prior, request.current) > 0) {
    [request.prior, request.current] = [request.current, request.prior];
    frame.notes.push(`The two periods were put in chronological order: ${request.prior} to ${request.current}.`);
  }
  const { prior, current } = request;

  const incomplete = [prior, current].filter((key) => !periods.complete.has(key));
  if (incomplete.length > 0) {
    return issue(frame, 'period-incomplete', `${isOrAre(incomplete)} not declared complete, so a breakdown of the change could be misleading.`, {
      hint: 'Choose two complete periods. A developer adds a period to periods.complete once its data is final.',
      incomplete,
    });
  }

  const priorRows = rowsOf(prior);
  const currentRows = rowsOf(current);

  // The totals being explained would add versions of the same figures together. This
  // request has no slice to hold such a dimension, so the breakdown is not given.
  const versions = versionsIssue(frame, measure, [...priorRows, ...currentRows], new Set<string>(), (field, values) =>
    `A breakdown of a change over ${time.label} reads one ${field.label} only: supply the rows of one, or compare ${values.length === 2 ? 'the two' : 'two of them'}.`,
  );
  if (versions) return { ...versions, period: periodField, partition: partitionField };

  // Group rows by partition label, in source order of first appearance.
  const labels: string[] = [];
  const byGroup = new Map<string, { prior: number[]; current: number[] }>();
  let unlabelled = 0;
  for (const [side, rows] of [['prior', priorRows], ['current', currentRows]] as const) {
    for (const row of rows) {
      const label = partition.keys[row];
      if (label === null || label === undefined) {
        unlabelled += 1;
        continue;
      }
      let group = byGroup.get(label);
      if (!group) {
        group = { prior: [], current: [] };
        byGroup.set(label, group);
        labels.push(label);
      }
      group[side].push(row);
    }
  }
  if (unlabelled > 0) {
    return issue(frame, 'missing-value', `${plural(unlabelled, 'row has', 'rows have')} no ${partition.label} in the compared periods, so the groups would not account for every value.`, {
      hint: `Supply a ${partition.label} for every row.`,
    });
  }

  // A balance is a stock at a date: each group has one observation per compared key.
  // Balances from several dates inside one period are never added.
  if (measure.balance) {
    for (const label of labels) {
      const group = byGroup.get(label) as { prior: number[]; current: number[] };
      for (const [period, rows] of [[prior, group.prior], [current, group.current]] as const) {
        const dates = new Set<string>();
        for (const row of rows) {
          const key = time.keys[row];
          if (key !== null && key !== undefined) dates.add(key);
        }
        if (dates.size > 1) {
          return issue(frame, 'ambiguous-selection', `${measure.label} is a balance, and ${label} has values on ${plural(dates.size, `${time.label} value`)} within ${period}. A balance is not added across dates.`, {
            hint: `Supply one closed snapshot per ${grainNoun(periods.grain, 1)} (the ${periods.grain === 'month' ? 'month-end' : 'end-of-day'} balance), or declare periods at the grain of the snapshots.`,
          });
        }
      }
    }
  }

  // A group with no row, or a null, on either side is unknown: never treated as zero.
  // The same holds inside a group: when rows are finer than the partition (region by
  // segment), every combination must be present in both periods, or the group's change
  // would silently count the absent one as zero.
  const identity = identityFields(model, measure, time, new Set<string>());
  const missing: Missing[] = [];
  const values = new Map<string, { prior: Decimal; current: Decimal }>();
  for (const label of labels) {
    const group = byGroup.get(label) as { prior: number[]; current: number[] };
    const before = group.prior.length > 0 ? sumRows(measure.column, group.prior) : null;
    const after = group.current.length > 0 ? sumRows(measure.column, group.current) : null;
    if (before === null) missing.push({ group: label, period: prior });
    if (after === null) missing.push({ group: label, period: current });
    if (before === null || after === null) continue;
    values.set(label, { prior: before, current: after });
    missing.push(...unmatched(identity, { key: prior, rows: group.prior }, { key: current, rows: group.current }));
  }
  if (missing.length > 0) {
    return issue(frame, 'missing-value', `${missingSentence(missing, measure)}, so the breakdown cannot be completed.`, {
      hint: 'Supply the missing value (an explicit 0 if there was none), or choose periods where every group has a value.',
      missing,
    });
  }

  const currency = checkCurrency(model, measure, [...priorRows, ...currentRows]);
  if (!currency.ok) return issue(frame, currency.code, currency.message, { hint: currency.hint, status: currency.status });
  frame.metric = currency.metric;
  const unit = frame.metric.unit;

  // Period totals come straight from the rows, independently of the grouping.
  const priorTotal = sumRows(measure.column, priorRows) as Decimal;
  const currentTotal = sumRows(measure.column, currentRows) as Decimal;
  const priorOperand = makeOperand(model, measure.column, prior, priorTotal, priorRows);
  const currentOperand = makeOperand(model, measure.column, current, currentTotal, currentRows);
  const allSources = [...priorOperand.sources, ...currentOperand.sources];
  const totals: Claim[] = [
    makeClaim(frame, {
      id: 'prior', kind: 'value', unit, subject: null, value: priorOperand.value, observations: [prior],
      sources: priorOperand.sources,
    }),
    makeClaim(frame, {
      id: 'current', kind: 'value', unit, subject: null, value: currentOperand.value, observations: [current],
      sources: currentOperand.sources,
    }),
  ];

  // Reconcile each period against the host's independent total before explaining anything.
  const control: ControlCheck[] = [];
  const controlClaims: Claim[] = [];
  for (const [period, computed, operand] of [[prior, priorTotal, priorOperand], [current, currentTotal, currentOperand]] as const) {
    const stated = own(spec.controlTotals, period);
    if (stated === undefined) continue;
    const declared = Decimal.parse(stated);
    if (declared === null) {
      return issue(frame, 'not-eligible', `The control total declared for ${period} is not a decimal number, so the period cannot be checked.`, {
        hint: `Give partition.controlTotals["${period}"] as a plain decimal string in the unit of "${measure.name}".`,
      });
    }
    const residual = declared.sub(computed);
    control.push({
      period,
      declared: declared.toString(),
      computed: computed.toString(),
      residual: residual.toString(),
      matches: residual.isZero(),
    });
    controlClaims.push(
      makeClaim(frame, {
        id: `control:${period}`, kind: 'control', unit, subject: null, value: residual.toString(),
        observations: [period], sources: operand.sources,
      }),
    );
  }
  const failed = control.filter((check) => !check.matches);
  if (failed.length > 0) {
    const first = failed[0] as ControlCheck;
    return issue(frame, 'control-mismatch', `The supplied ${partition.label} groups add up to ${first.computed} for ${first.period}, but the control total is ${first.declared}: a gap of ${first.residual}. The breakdown is withheld until they agree.`, {
      hint: `Check that every ${partition.label} is supplied for ${first.period} and none is counted twice, or correct the control total.`,
      control: failed,
      claims: [...totals, ...controlClaims],
    });
  }

  const net = currentTotal.sub(priorTotal);
  const netSign = net.sign();
  let sumOfChanges = Decimal.ZERO;
  const groups: (ContributionGroup & { magnitude: Decimal })[] = [];
  for (const label of labels) {
    const rows = byGroup.get(label) as { prior: number[]; current: number[] };
    const value = values.get(label) as { prior: Decimal; current: Decimal };
    const change = value.current.sub(value.prior);
    sumOfChanges = sumOfChanges.add(change);
    const sign = change.sign();
    const before: Operand = makeOperand(model, measure.column, prior, value.prior, rows.prior);
    const after: Operand = makeOperand(model, measure.column, current, value.current, rows.current);
    groups.push({
      label,
      prior: before,
      current: after,
      change: change.toString(),
      direction: directionOf(change),
      // With no net movement nothing can move "with" it: every mover offsets another.
      role: sign === 0 ? 'flat' : netSign !== 0 && sign === netSign ? 'driver' : 'offset',
      magnitude: change.abs(),
    });
  }

  const residual = net.sub(sumOfChanges);
  const reconciliation = {
    sumOfChanges: sumOfChanges.toString(),
    net: net.toString(),
    residual: residual.toString(),
    reconciled: residual.isZero(),
  };
  if (!reconciliation.reconciled) {
    return issue(frame, 'unreconciled', `The group changes add up to ${reconciliation.sumOfChanges}, but the totals moved by ${reconciliation.net}: a gap of ${reconciliation.residual}. The breakdown is withheld.`, {
      hint: `Check that each row belongs to exactly one ${partition.label}.`,
      claims: [...totals, ...controlClaims],
    });
  }

  groups.sort((a, b) => b.magnitude.cmp(a.magnitude) || compareLabels(a.label, b.label));

  const relative = relativeChange(net, priorTotal);
  const verified = control.length === 2;
  if (!isAdjacentPeriod(prior, current, periods.grain)) {
    frame.notes.push(`${prior} and ${current} are not consecutive ${grainNoun(periods.grain)}.`);
  }
  // A control-verified population needs no caveat; anything less is across the supplied groups.
  if (control.length === 1) {
    frame.notes.push(`Totals are across the supplied ${partition.label} groups. Only ${(control[0] as ControlCheck).period} was checked against a control total.`);
  } else if (!verified) {
    frame.notes.push(`Totals are across the supplied ${partition.label} groups only; no independent total was checked.`);
  }
  const undated = periodOfRow.filter((key, row) => {
    const value = measure.column.values[row];
    return key === null && value !== null && value !== undefined;
  }).length;
  if (undated > 0) {
    frame.notes.push(`${plural(undated, 'row has', 'rows have')} no ${time.label} and ${undated === 1 ? 'is' : 'are'} in neither period.`);
  }
  if (labels.length >= 3) {
    const two = Decimal.of(2);
    for (const label of labels) {
      const value = values.get(label) as { prior: Decimal; current: Decimal };
      if (value.prior.isZero() && value.current.isZero()) continue;
      if (value.prior.mul(two).eq(priorTotal) && value.current.mul(two).eq(currentTotal)) {
        frame.notes.push(`"${label}" equals the sum of the other ${partition.label} groups in both periods. It may be a total series; if it is, exclude it from the supplied data, because it would count every value twice.`);
      }
    }
  }

  const claims: Claim[] = [
    ...totals,
    makeClaim(frame, {
      id: 'net', kind: 'change', unit, subject: null, value: net.toString(), observations: [prior, current],
      sources: allSources,
    }),
  ];
  if (relative.relative) {
    claims.push(
      makeClaim(frame, {
        id: 'relative', kind: 'relative-change', unit: '%', subject: null, value: relative.relative.percent,
        observations: [prior, current], sources: allSources,
      }),
    );
  }
  for (const group of groups) {
    claims.push(
      makeClaim(frame, {
        id: `group:${group.label}`, kind: 'change', unit, subject: group.label, value: group.change,
        observations: [prior, current], sources: [...group.prior.sources, ...group.current.sources],
      }),
    );
  }
  claims.push(
    makeClaim(frame, {
      id: 'reconciliation', kind: 'reconciliation', unit, subject: null, value: reconciliation.sumOfChanges,
      observations: [prior, current], sources: allSources,
    }),
    ...controlClaims,
  );

  const result: ContributionResult = {
    version: 1,
    revision: model.revision,
    tool: 'contribution',
    status: 'ok',
    request,
    metric: frame.metric,
    filters: frame.filters,
    fields: frame.fields,
    claims,
    notes: frame.notes,
    period: periodField,
    partition: partitionField,
    prior: priorOperand,
    current: currentOperand,
    net: net.toString(),
    direction: directionOf(net),
    relative: relative.relative,
    groups: groups.map(({ magnitude: _magnitude, ...group }) => group),
    reconciliation,
    control,
    population: verified ? 'control-verified' : 'supplied-groups',
  };
  if (relative.withheld) result.relativeWithheld = relative.withheld;
  return result;
}
