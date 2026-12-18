/**
 * compare: current − prior for two matched observations, or for two host-attested
 * complete periods.
 *
 * Two sides are only compared when they are about the same thing: every other visible
 * dimension (or the rest of the declared row key) must agree between them. Rows are
 * added only where `addingVerdict` allows it: a flow over host-attested complete
 * periods, a balance at one date, and two categories of either when a unique row key or
 * a partition defines the grouping and one observation is in play. A total across the
 * whole partition must agree with the host's control total for its period.
 */
import type { Decimal } from '../core/decimal';
import { isAdjacentPeriod } from '../core/time';
import type {
  Claim, CompareRequest, CompareResult, ControlCheck, DataModel, IssueCode, IssueResult, OperationResult,
} from '../types';
import {
  addingVerdict, applySlice, checkCurrency, controlCheck, controlContext, directionOf, duplicateKeyIssue, echoSlice,
  getGroupField, getMeasure, getTimeField, grainNoun, identityFields, identityOf, isIssue, issue as plainIssue,
  listOf, makeClaim, makeOperand, missingSentence, newFrame, plural, registerField, relativeChange, resolvePair,
  resolveSlice, seriesIssue, sliceLabel, sliceWithout, sumRows, text, unknownMeasure, unmatched, versionsIssue,
  whyNotAdded, withinCompletePeriod,
} from './shared';
import type { Frame, IssueExtra, Missing, Raw } from './shared';

export function runCompare(model: DataModel, raw: Raw): OperationResult {
  const measureName = text(raw.measure) ?? '';
  const axisName = text(raw.axis) ?? '';
  const request: CompareRequest = {
    tool: 'compare',
    measure: measureName,
    axis: axisName,
    prior: text(raw.prior) ?? '',
    current: text(raw.current) ?? '',
    slice: echoSlice(raw.slice),
  };
  const frame = newFrame(model, request, measureName);

  if (!measureName) return plainIssue(frame, 'invalid-request', 'Choose a measure to compare.');
  const measure = getMeasure(model, measureName);
  if (!measure) return unknownMeasure(frame, measureName);
  frame.metric = measure.metric;

  if (!axisName) return plainIssue(frame, 'invalid-request', 'Choose the field along which to compare.');
  const axis = getTimeField(model, axisName) ?? getGroupField(model, axisName);
  if (!axis) {
    return plainIssue(frame, 'unknown-field', `"${axisName}" is not a time or category field this view can be compared along.`, {
      hint: 'Choose one of the fields offered for this view.',
    });
  }
  // The axis is named on every result, refusals included, so its keys can be shown as dates.
  registerField(frame, axis);
  if (!request.prior || !request.current) {
    return plainIssue(frame, 'invalid-request', `Choose two ${axis.label} values to compare.`);
  }

  const duplicated = duplicateKeyIssue(frame);
  if (duplicated) return duplicated;

  const given = sliceWithout(raw.slice, axisName);
  const sliced = resolveSlice(model, given.slice);
  if (!sliced.ok) return plainIssue(frame, sliced.code, sliced.message, { hint: sliced.hint });
  if (given.dropped) frame.notes.push(`The filter on ${axis.label} was not applied, because ${axis.label} is what is being compared.`);
  request.slice = { ...sliced.slice };
  const refused = applySlice(frame, measure, sliced);
  if (refused) return refused;
  const fixed = new Set<string>(Object.keys(sliced.slice));

  const pair = resolvePair(frame, axis, request.prior, request.current, (prior, current) => {
    request.prior = prior;
    request.current = current;
  });
  if (isIssue(pair)) return pair;
  const { prior, current, kind, periods, asPeriods, matchKeys, period } = pair;
  // From here on a refusal about periods says which period field and grain it concerns.
  const issue = (at: Frame, code: IssueCode, message: string, extra: IssueExtra = {}): IssueResult =>
    plainIssue(at, code, message, period ? { ...extra, period } : extra);

  const priorRows = sliced.rows.filter((row) => matchKeys[row] === prior);
  const currentRows = sliced.rows.filter((row) => matchKeys[row] === current);
  const subject = sliceLabel(sliced.slice, measure.label);
  const emptySides = [prior, current].filter((_, index) => (index === 0 ? priorRows : currentRows).length === 0);
  if (emptySides.length > 0) {
    return issue(frame, 'missing-value', `There is no ${measure.label} value for ${subject} at ${listOf(emptySides)}. A missing value is unknown, not zero.`, {
      hint: `Choose ${axis.label} values that both have a value in this slice.`,
      missing: emptySides.map((key) => ({ group: subject, period: key })),
    });
  }

  // Versions of the same figures are set side by side only as the two sides of the
  // comparison; along any other axis the dimension must be held to one of them.
  const versions = versionsIssue(frame, measure, [...priorRows, ...currentRows], new Set<string>([axisName]));
  if (versions) return period ? { ...versions, period } : versions;

  // Comparing two named series is the viewer's explicit choice; folding several series
  // of an undescribed chart into one side is not.
  const mixedSeries = seriesIssue(frame, [...priorRows, ...currentRows], new Set<string>([axisName, ...fixed]));
  if (mixedSeries) return mixedSeries;

  const several = priorRows.length > 1 || currentRows.length > 1;
  if (kind === 'period' && !measure.additive) {
    // A period key over finer rows always stands for the whole period, which is a sum
    // across its dates: never taken for a balance, a rate or an undeclared measure.
    const grain = grainNoun(periods?.grain ?? 'month', 1);
    const message = measure.balance
      ? `${measure.label} is a balance, and a balance is not added across the dates in a period, so ${prior} and ${current} are not compared as ${grain} totals.`
      : `${whyNotAdded(measure)}, so its values within ${prior} and ${current} are not combined into ${grain} totals.`;
    return issue(frame, 'ambiguous-selection', message, {
      hint: `Choose two observed ${axis.label} values to compare point to point.`,
    });
  }
  // Several rows on a side are added only where the measure and the declarations allow it.
  if (kind !== 'period' && several) {
    const verdict = addingVerdict({
      model, measure, axis, periods, asPeriods,
      withinPeriod: withinCompletePeriod(model, sliced),
      sides: [priorRows, currentRows],
      apart: new Set<string>([axisName, ...fixed]),
    });
    if (!verdict.adds) {
      const crowded = priorRows.length > 1 ? { key: prior, rows: priorRows } : { key: current, rows: currentRows };
      const hint = verdict.choose
        ? `Choose one ${verdict.choose.label} (field "${verdict.choose.name}") to compare two observations.${verdict.why}`
        : `Rows repeat for the same ${axis.label}. Supply one row per ${axis.label}, or a field that tells the rows apart.${verdict.why}`;
      return issue(frame, 'ambiguous-selection', `${measure.label} has ${plural(crowded.rows.length, 'value')} at ${crowded.key} in this slice, so there is no single pair of observations to compare.`, {
        hint,
      });
    }
  }

  // The two sides must be about the same thing, whether one row each or many.
  const identity = identityFields(model, measure, axis, fixed, several);
  const nulls: Missing[] = [];
  for (const [period, rows] of [[prior, priorRows], [current, currentRows]] as const) {
    for (const row of rows) {
      const value = measure.column.values[row];
      if (value !== null && value !== undefined) continue;
      nulls.push({ group: identity.length > 0 ? identityOf(identity, row) : subject, period });
    }
  }
  if (nulls.length > 0) {
    return issue(frame, 'missing-value', `${missingSentence(nulls, measure)}.`, {
      hint: 'Supply the missing value (an explicit 0 if there was none), or choose observations that both have a value.',
      missing: nulls,
    });
  }
  const absent = unmatched(identity, { key: prior, rows: priorRows }, { key: current, rows: currentRows });
  if (absent.length > 0) {
    const names = identity.map((field) => field.label);
    return issue(frame, 'missing-value', `${missingSentence(absent, measure)}, so the two sides are not about the same ${listOf(names)} and are not compared.`, {
      hint: several
        ? 'Supply the missing value (an explicit 0 if there was none), or filter to groups present on both sides.'
        : `Choose two ${axis.label} values that have a value for the same ${listOf(names)}, or filter to one.`,
      missing: absent,
    });
  }

  const currency = checkCurrency(model, measure, [...priorRows, ...currentRows]);
  if (!currency.ok) return issue(frame, currency.code, currency.message, { hint: currency.hint, status: currency.status });
  frame.metric = currency.metric;
  const unit = frame.metric.unit;

  const priorValue = sumRows(measure.column, priorRows) as Decimal;
  const currentValue = sumRows(measure.column, currentRows) as Decimal;
  const priorOperand = makeOperand(model, measure.column, prior, priorValue, priorRows);
  const currentOperand = makeOperand(model, measure.column, current, currentValue, currentRows);
  const sides: Claim[] = [
    makeClaim(frame, {
      id: 'prior', kind: 'value', unit, subject: axis.kind === 'category' ? prior : null, value: priorOperand.value,
      observations: [prior], sources: priorOperand.sources,
    }),
    makeClaim(frame, {
      id: 'current', kind: 'value', unit, subject: axis.kind === 'category' ? current : null, value: currentOperand.value,
      observations: [current], sources: currentOperand.sources,
    }),
  ];

  // A total across the whole partition must agree with the host's control total for its period.
  const control = asPeriods ? controlContext(model, measure) : null;
  let verified = false;
  if (control && control.time.name === axis.name) {
    const checks: ControlCheck[] = [];
    const checkClaims: Claim[] = [];
    for (const [period, rows, value, operand] of [
      [prior, priorRows, priorValue, priorOperand],
      [current, currentRows, currentValue, currentOperand],
    ] as const) {
      const check = controlCheck(control, period, rows, value);
      if (check === null) continue;
      if (check === 'unreadable') {
        return issue(frame, 'not-eligible', `The control total declared for ${period} is not a decimal number, so the period cannot be checked.`, {
          hint: `Give partition.controlTotals["${period}"] as a plain decimal string in the unit of "${measure.name}".`,
        });
      }
      checks.push(check);
      checkClaims.push(
        makeClaim(frame, {
          id: `control:${period}`, kind: 'control', unit, subject: null, value: check.residual,
          observations: [period], sources: operand.sources,
        }),
      );
    }
    const failed = checks.filter((check) => !check.matches);
    const [first] = failed;
    if (first) {
      return issue(frame, 'control-mismatch', `The supplied values add up to ${first.computed} for ${first.period}, but the control total is ${first.declared}: a gap of ${first.residual}. The change is withheld until they agree.`, {
        hint: `Check that every group is supplied for ${first.period} and none is counted twice, or correct the control total. One group on its own can still be compared.`,
        control: failed,
        claims: [...sides, ...checkClaims],
      });
    }
    verified = checks.length === 2;
  }

  const net: Decimal = currentValue.sub(priorValue);
  const mode: CompareResult['mode'] = asPeriods ? 'periods' : 'observations';
  const relative = measure.isRate ? null : relativeChange(net, priorValue);

  if (periods !== null && asPeriods && !isAdjacentPeriod(prior, current, periods.grain)) {
    frame.notes.push(`${prior} and ${current} are not consecutive ${grainNoun(periods.grain)}.`);
  }
  if (priorOperand.aggregated || currentOperand.aggregated) {
    // Totals that match the host's control totals cover everything; others cover what was supplied.
    frame.notes.push(
      verified
        ? `Each side adds the supplied rows in this slice (${priorRows.length} and ${currentRows.length}); both totals match the host's control totals.`
        : `Each side adds the supplied rows in this slice (${priorRows.length} and ${currentRows.length}); groups that were not supplied are not included.`,
    );
    const undated = sliced.rows.filter((row) => {
      const value = measure.column.values[row];
      return (matchKeys[row] ?? null) === null && value !== null && value !== undefined;
    }).length;
    if (undated > 0) {
      frame.notes.push(`${plural(undated, 'row has', 'rows have')} no ${axis.label} and ${undated === 1 ? 'is' : 'are'} on neither side.`);
    }
  }

  const bothSources = [...priorOperand.sources, ...currentOperand.sources];
  const claims: Claim[] = [
    ...sides,
    makeClaim(frame, {
      id: 'net', kind: 'change', unit: measure.isRate ? 'pp' : unit, subject: null, value: net.toString(),
      observations: [prior, current], sources: bothSources,
    }),
  ];
  if (relative?.relative) {
    claims.push(
      makeClaim(frame, {
        id: 'relative', kind: 'relative-change', unit: '%', subject: null, value: relative.relative.percent,
        observations: [prior, current], sources: bothSources,
      }),
    );
  }

  const { grain } = pair;
  const result: CompareResult = {
    version: 1,
    revision: model.revision,
    tool: 'compare',
    status: 'ok',
    request,
    metric: frame.metric,
    filters: frame.filters,
    fields: frame.fields,
    claims,
    notes: frame.notes,
    axis: {
      field: axis.name,
      label: axis.label,
      kind: axis.kind,
      ...(grain !== undefined ? { grain } : {}),
      ...(period?.timeZone !== undefined ? { timeZone: period.timeZone } : {}),
    },
    mode,
    prior: priorOperand,
    current: currentOperand,
    absolute: net.toString(),
    direction: directionOf(net),
    relative: relative?.relative ?? null,
  };
  if (measure.isRate) result.relativeWithheld = 'rate';
  else if (relative?.withheld) result.relativeWithheld = relative.withheld;
  return result;
}
