/**
 * summary: valid and missing counts, minimum and maximum with their source rows, and a
 * total only for an explicitly additive measure with a defined grouping that no
 * declaration contradicts. A flow is totalled over the slice; a balance only at one
 * observation.
 */
import { Decimal } from '../core/decimal';
import type { Claim, DataModel, Operand, OperationResult, SummaryRequest, SummaryResult } from '../types';
import {
  KEY_SEPARATOR, applySlice, checkCurrency, controlCheck, controlContext, echoSlice, fixedObservations, getMeasure,
  identifyingFields, issue, makeClaim, makeOperand, newFrame, own, plural, registerField, resolveSlice, rowIdentity,
  seriesIssue, sourcesOf, spreadOverTime, text, unknownMeasure, versionsIssue,
} from './shared';
import type { Frame, MeasureInfo, Raw } from './shared';

/** Why a total is not given, or null when one may be. */
function totalWithheld(model: DataModel, measure: MeasureInfo, valid: readonly number[], missing: number): string | null {
  if (measure.isRate) return `${measure.label} is a rate, and rates are not added.`;
  if (!measure.additive && !measure.balance) {
    return `${measure.label} is not declared additive (aggregation: 'sum'), so its values are not added.`;
  }
  if (model.rowKey && !model.rowKey.unique) {
    return 'Some rows repeat the declared row key, so a total could count a value twice.';
  }
  if (measure.balance) {
    // A stock adds up across groups at one observation only.
    const spread = spreadOverTime(model, valid, new Set<string>());
    if (spread) {
      return `${measure.label} is a balance, and a balance is not added across dates: this slice holds ${plural(spread.keys.length, `${spread.field.label} value`)}. Choose one ${spread.field.label} to see its total.`;
    }
  }
  if (missing > 0) {
    return `${plural(missing, 'value is', 'values are')} missing, and a missing value is unknown, not zero, so the total is unknown.`;
  }
  const partition = model.dataset.partition;
  const grouped = (partition !== undefined && partition.measure === measure.name) || model.rowKey?.unique === true;
  if (!grouped) return 'No unique row key or partition is declared, so a total could count a value twice.';

  // A total that covers a whole period must agree with the host's control total for it.
  const control = controlContext(model, measure);
  if (control) {
    const byPeriod = new Map<string, number[]>();
    for (const row of valid) {
      const period = control.periodOfRow[row];
      if (period === null || period === undefined) continue;
      const rows = byPeriod.get(period);
      if (rows) rows.push(row);
      else byPeriod.set(period, [row]);
    }
    for (const [period, rows] of byPeriod) {
      let computed = Decimal.ZERO;
      for (const row of rows) computed = computed.add(measure.column.values[row] as Decimal);
      const check = controlCheck(control, period, rows, computed);
      if (check === 'unreadable') return `The control total declared for ${period} is not a number, so the total cannot be checked.`;
      if (check && !check.matches) {
        return `The supplied values add up to ${check.computed} for ${period}, but the control total is ${check.declared}: a gap of ${check.residual}. No total is given until they agree.`;
      }
    }
  }
  return null;
}

export function runSummary(model: DataModel, raw: Raw): OperationResult {
  const measureName = text(raw.measure) ?? '';
  const request: SummaryRequest = { tool: 'summary', measure: measureName, slice: echoSlice(raw.slice) };
  const frame: Frame = newFrame(model, request, measureName);

  if (!measureName) return issue(frame, 'invalid-request', 'Choose a measure to summarize.');
  const measure = getMeasure(model, measureName);
  if (!measure) return unknownMeasure(frame, measureName);
  frame.metric = measure.metric;

  const sliced = resolveSlice(model, raw.slice);
  if (!sliced.ok) return issue(frame, sliced.code, sliced.message, { hint: sliced.hint });
  request.slice = { ...sliced.slice };
  const refused = applySlice(frame, measure, sliced);
  if (refused) return refused;
  const fixed = new Set(Object.keys(sliced.slice));

  // Count, minimum, maximum and total across Budget and Actual together mean nothing:
  // the whole summary is refused, not only its total.
  const versions = versionsIssue(frame, measure, sliced.rows, new Set<string>());
  if (versions) return versions;

  const mixedSeries = seriesIssue(frame, sliced.rows, fixed);
  if (mixedSeries) return mixedSeries;

  const valid: number[] = [];
  const missing: number[] = [];
  for (const row of sliced.rows) {
    const value = measure.column.values[row];
    if (value === null || value === undefined) missing.push(row);
    else valid.push(row);
  }
  const observations = fixedObservations(model, sliced.slice);
  const counts = (): Claim[] => [
    makeClaim(frame, {
      id: 'count', kind: 'count', unit: null, subject: null, value: String(valid.length),
      observations, sources: sourcesOf(model, valid),
    }),
    makeClaim(frame, {
      id: 'missing', kind: 'count', unit: null, subject: null, value: String(missing.length),
      observations, sources: sourcesOf(model, missing),
    }),
  ];

  if (sliced.rows.length === 0) return issue(frame, 'no-data', 'There are no rows in this view.');
  if (valid.length === 0) {
    return issue(frame, 'no-data', `${measure.label} has no values in this slice.`, {
      hint: 'Change the filters, or supply values for this measure.',
      claims: counts(),
    });
  }

  const currency = checkCurrency(model, measure, valid);
  if (!currency.ok) {
    return issue(frame, currency.code, currency.message, { hint: currency.hint, status: currency.status, claims: counts() });
  }
  frame.metric = currency.metric;
  const unit = frame.metric.unit;

  // First occurrence wins a tie, so the operand always names one real source row.
  let minRow = valid[0] as number;
  let maxRow = minRow;
  let minTies = 0;
  let maxTies = 0;
  let total = Decimal.ZERO;
  for (const row of valid) {
    const value = measure.column.values[row] as Decimal;
    total = total.add(value);
    const low = value.cmp(measure.column.values[minRow] as Decimal);
    if (low < 0) {
      minRow = row;
      minTies = 1;
    } else if (low === 0) minTies += 1;
    const high = value.cmp(measure.column.values[maxRow] as Decimal);
    if (high > 0) {
      maxRow = row;
      maxTies = 1;
    } else if (high === 0) maxTies += 1;
  }

  // A period slice fixes the period, not the observation: the day still identifies the row.
  const identifying = identifyingFields(model);
  const settled = new Set([...fixed].filter((name) => !sliced.periodSlices.some((item) => item.field.name === name)));
  const extreme = (row: number): Operand => {
    const parts = rowIdentity(identifying, row, settled);
    const key = parts.length > 0 ? parts.map((part) => part.value).join(KEY_SEPARATOR) : `row ${row + 1}`;
    const operand = makeOperand(model, measure.column, key, measure.column.values[row] as Decimal, [row]);
    if (parts.length > 0) {
      operand.identity = parts.map((part) => ({ field: part.field.name, value: part.value }));
      // A field has one entry: under a period slice the filter's grain stays, and the
      // day inside it is shown as written.
      for (const part of parts) if (own(frame.fields, part.field.name) === undefined) registerField(frame, part.field);
    }
    return operand;
  };
  const min = extreme(minRow);
  const max = extreme(maxRow);
  if (valid.length > 1 && minRow !== maxRow) {
    if (minTies > 1) frame.notes.push(`The minimum occurs at ${minTies} observations; the first in source order is shown.`);
    if (maxTies > 1) frame.notes.push(`The maximum occurs at ${maxTies} observations; the first in source order is shown.`);
  } else if (valid.length > 1) {
    frame.notes.push(`All ${valid.length} values are equal.`);
  }

  const claims = counts();
  claims.push(
    makeClaim(frame, {
      id: 'min', kind: 'value', unit, subject: null, value: min.value, observations: [min.key], sources: min.sources,
    }),
    makeClaim(frame, {
      id: 'max', kind: 'value', unit, subject: null, value: max.value, observations: [max.key], sources: max.sources,
    }),
  );

  const withheld = totalWithheld(model, measure, valid, missing.length);
  let totalOperand: Operand | null = null;
  if (withheld === null) {
    totalOperand = makeOperand(model, measure.column, 'total', total, valid);
    claims.push(
      makeClaim(frame, {
        id: 'total', kind: 'value', unit, subject: null, value: totalOperand.value, observations, sources: totalOperand.sources,
      }),
    );
    frame.notes.push(`The total adds the ${plural(valid.length, 'supplied value')} in this slice only.`);
  }

  const result: SummaryResult = {
    version: 1,
    revision: model.revision,
    tool: 'summary',
    status: 'ok',
    request,
    metric: frame.metric,
    filters: frame.filters,
    fields: frame.fields,
    claims,
    notes: frame.notes,
    count: { valid: valid.length, missing: missing.length },
    min,
    max,
    total: totalOperand,
  };
  if (withheld !== null) result.totalWithheld = withheld;
  return result;
}
