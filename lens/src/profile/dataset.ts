/**
 * The host declaration in force. A part that the data contradicts is dropped and
 * reported: periods on a field that is not a usable time column, a partition on a field
 * that is not a dimension or a measure that is not additive, a row key that repeats.
 */
import { Decimal } from '../core/decimal';
import { isValidPeriodKey, isValidTimeZone } from '../core/time';
import type {
  Column, DataModel, DatasetOptions, Diagnostic, FieldProfile, FieldSpec, PartitionSpec, PeriodsSpec, ToolName,
} from '../types';
import { isCurrencyCode } from './currency';
import { nameSignals } from './names';
import { isMissing } from './scan';
import type { Scan } from './scan';
import { describeValue, listAnd, own, plural, pointer, put, quantity, rowList } from './util';

/** Why a measure cannot be drawn as one comparable series, and what would fix it. */
export interface CurrencyBlock {
  reason: string;
  unlock: string;
}

export interface ResolvedDataset {
  dataset: DatasetOptions;
  rowKey: DataModel['rowKey'];
  /** Fields that verify a measure's currency. They are never offered as the category of a view. */
  currencyFields: ReadonlySet<string>;
  currencyBlocks: ReadonlyMap<string, CurrencyBlock>;
  /** See DataModel.inferredCurrencyField. */
  inferredCurrencyField?: string;
}

export interface DatasetInput {
  declared: DatasetOptions;
  rowCount: number;
  fieldOrder: readonly string[];
  fields: Record<string, FieldProfile>;
  columns: Record<string, Column>;
  scans: ReadonlyMap<string, Scan>;
  diagnostics: Diagnostic[];
}

function describeField(profile: FieldProfile | undefined): string {
  if (!profile) return 'it is not in the data';
  if (profile.status === 'needs-mapping') return 'it needs a mapping';
  if (profile.type === 'empty') return 'it has no values';
  if (profile.role === 'time') return 'it is read as a time field';
  if (profile.role === 'measure') return 'it is read as a measure';
  if (profile.role === 'dimension') return 'it is read as a dimension';
  if (profile.role === 'id') return 'it is read as an identifier';
  if (profile.role === 'ignore') return 'it is ignored';
  return 'it has no analytic role';
}

/** A measure's `currencyField`: expose the column, then check the codes on the rows that carry a value. */
function checkCurrencyField(
  input: DatasetInput,
  measureName: string,
  currencyField: string,
  currencyFields: Set<string>,
  blocks: Map<string, CurrencyBlock>,
): void {
  const { fields, columns, scans, diagnostics } = input;
  const profile = fields[measureName] as FieldProfile;
  if (own(columns, measureName)?.kind !== 'measure') return;
  const path = pointer(pointer('/fields', measureName), 'currencyField');
  const unverifiable = (reason: string, unlock: string): void => {
    blocks.set(measureName, { reason, unlock });
  };

  const scan = scans.get(currencyField);
  if (!scan) {
    diagnostics.push({
      code: 'unknown-field',
      severity: 'error',
      field: measureName,
      path,
      message: `"${measureName}" names "${currencyField}" as its currency field, but that field is not in the data, so the currency of each row cannot be verified.`,
    });
    unverifiable(
      `The currency of ${profile.label} cannot be verified: the currency field "${currencyField}" is not in the data.`,
      `Supply "${currencyField}" with a currency code on every row to see a chart.`,
    );
    return;
  }

  let column = own(columns, currencyField);
  if (column === undefined && scan.stored.other === 0) {
    // The field has no other role (ignored, hidden, an identifier): still expose it for verification.
    column = { kind: 'dimension', values: scan.values.map((value) => (isMissing(value) ? null : String(value))) };
    put(columns, currencyField, column);
  }
  if (column?.kind !== 'dimension') {
    const why = column ? `it is read as a ${column.kind} field` : 'its values are not text';
    diagnostics.push({
      code: 'currency-field-conflict',
      severity: 'error',
      field: measureName,
      path,
      message: `"${measureName}" names "${currencyField}" as its currency field, but ${why}, so it cannot verify the currency of each row.`,
    });
    unverifiable(
      `The currency of ${profile.label} cannot be verified: "${currencyField}" does not hold currency codes.`,
      `Supply "${currencyField}" with a currency code on every row to see a chart.`,
    );
    return;
  }

  currencyFields.add(currencyField);
  const currencyProfile = own(fields, currencyField);
  if (currencyProfile) {
    currencyProfile.evidence.push(`Named by "${measureName}" as its currency field: it verifies the currency of each contributing row.`);
  }
  auditCurrency(input, measureName, currencyField, column.values, blocks, true);
}

/**
 * Check the currency codes on the rows where a measure has a value: one code, on every
 * such row, agreeing with a declared currency unit. Anything else is reported and keeps
 * the measure out of a chart. `declared` is false when the currency field was inferred.
 */
function auditCurrency(
  input: DatasetInput,
  measureName: string,
  currencyField: string,
  currencyValues: readonly (string | null)[],
  blocks: Map<string, CurrencyBlock>,
  declared: boolean,
): void {
  const { fields, columns, diagnostics, rowCount } = input;
  const profile = fields[measureName] as FieldProfile;
  const measureColumn = own(columns, measureName);
  if (measureColumn?.kind !== 'measure') return;

  const declaredCurrency = profile.measure?.currency;
  const codes = new Set<string>();
  const unlabelled: number[] = [];
  const notCodes: number[] = [];
  const mismatched: number[] = [];
  for (let row = 0; row < rowCount; row += 1) {
    if (measureColumn.values[row] === null) continue;
    const raw = currencyValues[row];
    if (raw === null || raw === undefined) {
      unlabelled.push(row);
      continue;
    }
    const code = raw.trim().toUpperCase();
    codes.add(code);
    if (!isCurrencyCode(code)) notCodes.push(row);
    if (declaredCurrency !== undefined && code !== declaredCurrency) mismatched.push(row);
  }
  const listed = [...codes].sort();

  if (notCodes.length > 0) {
    diagnostics.push({
      code: 'invalid-currency-code',
      severity: 'warning',
      field: currencyField,
      message: `"${currencyField}" holds values that are not ISO 4217 currency codes (${rowList(notCodes)}). Only a valid code can label the currency of "${measureName}".`,
    });
  }
  if (unlabelled.length > 0) {
    diagnostics.push({
      code: 'missing-currency-code',
      severity: 'warning',
      field: currencyField,
      message: `${plural(unlabelled.length, 'row has', 'rows have')} a "${measureName}" value but no currency code in "${currencyField}" (${rowList(unlabelled)}), so one currency cannot be confirmed for them.`,
    });
  }
  if (listed.length > 1) {
    diagnostics.push({
      code: 'mixed-currency',
      severity: 'warning',
      field: measureName,
      message: `"${measureName}" holds values in ${quantity(listed.length)} currencies (${listAnd(listed)}), according to "${currencyField}". Values are never compared or added across currencies.`,
    });
  }
  if (mismatched.length > 0) {
    // A declared currency field that contradicts the declared unit is the host's own conflict.
    // An inferred one is only a reading of the values, so it warns.
    diagnostics.push({
      code: 'currency-mismatch',
      severity: declared ? 'error' : 'warning',
      field: measureName,
      path: pointer(pointer('/fields', measureName), 'unit'),
      message: `"${measureName}" is declared in ${declaredCurrency}, but "${currencyField}" carries other currency codes (${rowList(mismatched)}).`,
    });
  }

  // An inferred currency field may be a coincidence of labels: say how to overrule it.
  const overrule = declared
    ? ''
    : ` If ${own(fields, currencyField)?.label ?? currencyField} is not the currency of ${profile.label}, declare it with the role "dimension".`;
  if (listed.length > 1) {
    blocks.set(measureName, {
      reason: `${profile.label} is recorded in ${quantity(listed.length)} currencies (${listAnd(listed)}).`,
      unlock: `Filter to one currency, or supply values converted to one currency, to see a chart.${overrule}`,
    });
  } else if (mismatched.length > 0) {
    blocks.set(measureName, {
      reason: `${profile.label} is declared in ${declaredCurrency}, but its rows carry the currency code ${listed[0]}.`,
      unlock: `Correct the declared unit or the currency codes to see a chart.${overrule}`,
    });
  } else if (unlabelled.length > 0) {
    blocks.set(measureName, {
      reason: `${plural(unlabelled.length, 'value')} of ${profile.label} ${unlabelled.length === 1 ? 'has' : 'have'} no currency code.`,
      unlock: `Supply a currency code for every value to see a chart.${overrule}`,
    });
  }
}

const RE_CURRENCY_SYMBOL = /[$\u20ac\u00a3\u00a5\u20b9\u20a9\u20bd\u20ba\u20aa\u20ab\u0e3f\u20b4\u20a6\u20b1]/;

/**
 * The distinct codes of a column that inference reads as ISO 4217 currency codes, or null.
 * Only an inferred text category qualifies: a field the host declared, the chart described
 * or the viewer mapped already has a stated meaning, and inference does not overrule it.
 * Codes are upper case; lower case is accepted only when the field name says "currency".
 */
function currencyCodesOf(name: string, profile: FieldProfile, scan: Scan): Set<string> | null {
  if (profile.source !== 'inferred' || profile.role !== 'dimension' || !profile.usable || profile.hidden) return null;
  if (scan.present.length === 0 || scan.stored.string !== scan.present.length) return null;
  const anyCase = nameSignals(name).currency;
  const codes = new Set<string>();
  for (const row of scan.present) {
    const text = (scan.values[row] as string).trim();
    const code = anyCase ? text.toUpperCase() : text;
    if (!isCurrencyCode(code)) return null;
    codes.add(code);
  }
  return codes;
}

/** A measure that may be money and has no currency field of its own. */
function needsCurrency(profile: FieldProfile, spec: FieldSpec | undefined): boolean {
  if (!profile.usable || profile.hidden || profile.role !== 'measure' || !profile.measure) return false;
  if (spec?.currencyField !== undefined || profile.measure.isRate) return false;
  const unit = profile.measure.unit;
  // A declared unit such as "tickets" says the values are not money.
  return unit === undefined || profile.measure.currency !== undefined || RE_CURRENCY_SYMBOL.test(unit);
}

/**
 * An inferred currency column (spec: "Block totals across multiple currencies"). With
 * exactly one, it becomes the currency of every money measure that has no currency
 * field of its own. With several, none is chosen and the developer is asked to declare one.
 */
function inferCurrencyField(
  input: DatasetInput,
  fieldOrder: readonly string[],
  currencyFields: Set<string>,
  blocks: Map<string, CurrencyBlock>,
): string | undefined {
  const { declared, fields, columns, scans, diagnostics } = input;
  const named = new Set<string>();
  for (const name of Object.keys(declared.fields ?? {})) {
    const currencyField = own(declared.fields, name)?.currencyField;
    if (currencyField !== undefined) named.add(currencyField);
  }

  const candidates: { name: string; codes: Set<string> }[] = [];
  for (const name of fieldOrder) {
    const profile = own(fields, name);
    const scan = scans.get(name);
    if (!profile || !scan || named.has(name)) continue;
    const codes = currencyCodesOf(name, profile, scan);
    if (codes === null) continue;
    candidates.push({ name, codes });
    profile.evidence.push('Every value is an ISO 4217 currency code.');
  }
  if (candidates.length === 0) return undefined;

  const measures = fieldOrder.filter((name) => {
    const profile = own(fields, name);
    return profile !== undefined && needsCurrency(profile, own(declared.fields, name));
  });
  if (measures.length === 0) return undefined;
  const quoted = (names: readonly string[]): string[] => names.map((name) => `"${name}"`);

  if (candidates.length > 1) {
    const names = candidates.map((candidate) => candidate.name);
    diagnostics.push({
      code: 'ambiguous-currency-field',
      severity: 'warning',
      message:
        `${listAnd(quoted(names))} all hold ISO 4217 currency codes, so none of them is used to keep currencies apart. ` +
        `Declare the one that holds the currency of ${listAnd(quoted(measures))} as its "currencyField".`,
    });
    if (candidates.some((candidate) => candidate.codes.size > 1)) {
      const labels = names.map((name) => own(fields, name)?.label ?? name);
      for (const measure of measures) {
        const label = own(fields, measure)?.label ?? measure;
        blocks.set(measure, {
          reason: `${plural(names.length, 'field')} hold currency codes (${listAnd(labels)}), so the currency of ${label} is not known.`,
          unlock: `Declare one of them as the currencyField of ${label} to see a chart.`,
        });
      }
    }
    return undefined;
  }

  const { name } = candidates[0] as { name: string };
  const column = own(columns, name);
  if (column?.kind !== 'dimension') return undefined;
  currencyFields.add(name);
  (own(fields, name) as FieldProfile).evidence.push(
    `Read as the currency of ${listAnd(quoted(measures))}: values in different currencies are not compared, ranked together or totalled.`,
  );
  diagnostics.push({
    code: 'inferred-currency-field',
    severity: 'info',
    field: name,
    message:
      `"${name}" holds ISO 4217 currency codes and no measure names it, so it is read as the currency of ${listAnd(quoted(measures))}. ` +
      `Declare it as "currencyField" to confirm that, or declare "${name}" with the role "dimension" if it is not the currency of those values.`,
  });
  for (const measure of measures) auditCurrency(input, measure, name, column.values, blocks, false);
  return name;
}

function keyText(value: unknown): string {
  if (isMissing(value)) return '\u0000';
  const text = typeof value === 'string' ? value : describeValue(value);
  return `${text.length}:${text}`;
}

function resolveRowKey(input: DatasetInput, inForce: DatasetOptions): DataModel['rowKey'] {
  const { declared, scans, diagnostics, rowCount } = input;
  if (!declared.rowKey) return null;
  const names = [...declared.rowKey];
  let known = true;
  names.forEach((name, index) => {
    if (scans.has(name)) return;
    known = false;
    diagnostics.push({
      code: 'unknown-field',
      severity: 'error',
      field: name,
      path: pointer('/rowKey', String(index)),
      message: `The declared row key names "${name}", which is not in the data. The key is not in force, and tools that need one observation per key are affected.`,
    });
  });
  if (!known) return { fields: names, unique: false };

  const keyScans = names.map((name) => scans.get(name) as Scan);
  const seen = new Map<string, number>();
  let repeats = 0;
  let example: [number, number] | null = null;
  for (let row = 0; row < rowCount; row += 1) {
    let key = '';
    for (const scan of keyScans) key += `${keyText(scan.values[row])}|`;
    const earlier = seen.get(key);
    if (earlier === undefined) {
      seen.set(key, row);
    } else {
      repeats += 1;
      if (example === null) example = [earlier, row];
    }
  }
  inForce.rowKey = names;
  if (example !== null) {
    diagnostics.push({
      code: 'duplicate-row-key',
      severity: 'error',
      path: '/rowKey',
      message:
        `The declared row key (${names.join(', ')}) is not unique in this snapshot: ` +
        `${plural(repeats, 'row repeats', 'rows repeat')} an earlier key, first at ${rowList(example)}. ` +
        'Rows are never merged or dropped: until each key identifies one row, comparison, ranking and contribution are not offered, and a summary gives no total.',
    });
  }
  return { fields: names, unique: example === null };
}

/**
 * A balance is one value per key at one date. With a declared row key, a second valued
 * row for the same key and date would be counted twice when the groups of that date are
 * added up, so it is reported like a duplicate key.
 */
function checkBalanceObservations(input: DatasetInput, rowKey: DataModel['rowKey'], periods: PeriodsSpec | undefined): void {
  const { fields, columns, scans, diagnostics, rowCount, fieldOrder } = input;
  if (!rowKey) return;
  const keyScans: Scan[] = [];
  for (const name of rowKey.fields) {
    const scan = scans.get(name);
    if (!scan) return; // An absent key field was reported with the row key.
    keyScans.push(scan);
  }

  // The date of an observation: the declared period field, else the only time field.
  const timeFields = fieldOrder.filter((name) => {
    const profile = own(fields, name);
    return profile !== undefined && profile.usable && profile.role === 'time';
  });
  const dateField = periods?.field ?? (timeFields.length === 1 ? timeFields[0] : undefined);
  const dateColumn = dateField === undefined || rowKey.fields.includes(dateField) ? undefined : own(columns, dateField);
  const dates = dateColumn?.kind === 'time' ? dateColumn.keys : null;
  const identity = `row key (${rowKey.fields.join(', ')})${dates ? ` and date ("${dateField}")` : ''}`;

  for (const name of fieldOrder) {
    const profile = own(fields, name);
    const column = own(columns, name);
    if (!profile?.usable || profile.measure?.aggregation !== 'balance' || column?.kind !== 'measure') continue;
    const seen = new Map<string, number>();
    let repeats = 0;
    let example: [number, number] | null = null;
    for (let row = 0; row < rowCount; row += 1) {
      if (column.values[row] === null) continue;
      let key = dates ? `${dates[row] ?? '\u0000'}|` : '';
      for (const scan of keyScans) key += `${keyText(scan.values[row])}|`;
      const earlier = seen.get(key);
      if (earlier === undefined) {
        seen.set(key, row);
      } else {
        repeats += 1;
        if (example === null) example = [earlier, row];
      }
    }
    if (example === null) continue;
    diagnostics.push({
      code: 'duplicate-balance-observation',
      severity: 'error',
      field: name,
      path: '/rowKey',
      message:
        `"${name}" is declared a balance, and ${plural(repeats, 'row repeats', 'rows repeat')} the same ${identity}, ` +
        `first at ${rowList(example)}. A balance is one value per key at one date, so these rows would be counted twice ` +
        'when groups are added up. Rows are never merged or dropped: supply one row per key and date.',
    });
  }
}

function resolvePeriods(input: DatasetInput): PeriodsSpec | undefined {
  const { declared, fields, columns, scans, diagnostics } = input;
  const spec = declared.periods;
  if (!spec) return undefined;
  // Without periods, contribution cannot run at all; compare falls back to two observations.
  const tool: ToolName = declared.partition ? 'contribution' : 'compare';
  const profile = own(fields, spec.field);
  const column = own(columns, spec.field);
  const dropped = ' The declared periods are not in force.';

  let problem: { code: string; path: string; message: string } | null = null;
  if (!scans.has(spec.field)) {
    problem = {
      code: 'unknown-field',
      path: '/periods/field',
      message: `"periods.field" names "${spec.field}", which is not in the data.${dropped}`,
    };
  } else if (!profile?.usable || profile.role !== 'time' || column?.kind !== 'time') {
    problem = {
      code: 'periods-conflict',
      path: '/periods/field',
      message: `"periods.field" names "${spec.field}", which is not a usable time field: ${describeField(profile)}.${dropped}`,
    };
  } else if (column.grain === 'month' && spec.grain === 'day') {
    problem = {
      code: 'periods-conflict',
      path: '/periods/grain',
      message: `"${spec.field}" holds months, which cannot be split into the declared "day" periods.${dropped}`,
    };
  } else if (spec.timeZone !== undefined && !isValidTimeZone(spec.timeZone)) {
    problem = {
      code: 'invalid-time-zone',
      path: '/periods/timeZone',
      message: `"periods.timeZone" is "${spec.timeZone}", which is not an IANA time zone name.${dropped}`,
    };
  }
  if (problem) {
    diagnostics.push({ ...problem, severity: 'error', field: spec.field, tool });
    return undefined;
  }

  const complete: string[] = [];
  spec.complete.forEach((key, index) => {
    if (isValidPeriodKey(key, spec.grain)) {
      complete.push(key);
      return;
    }
    diagnostics.push({
      code: 'invalid-period',
      severity: 'error',
      field: spec.field,
      path: pointer('/periods/complete', String(index)),
      tool,
      message: `"periods.complete" lists "${key}", which is not a real calendar ${spec.grain}. It is not treated as a complete period.`,
    });
  });
  return { ...spec, complete };
}

function resolvePartition(input: DatasetInput, periods: PeriodsSpec | undefined): PartitionSpec | undefined {
  const { declared, fields, columns, scans, diagnostics } = input;
  const spec = declared.partition;
  if (!spec) return undefined;
  const tool: ToolName = 'contribution';
  const dropped = ' The declared partition is not in force, so the contribution question is not offered.';
  const group = own(fields, spec.field);
  const measure = own(fields, spec.measure);

  let problem: { code: string; path: string; field: string; message: string } | null = null;
  if (!periods) {
    problem = {
      code: 'partition-conflict',
      path: '/partition',
      field: spec.field,
      message: `A partition needs declared periods, and none are in force.${dropped}`,
    };
  } else if (!scans.has(spec.field)) {
    problem = {
      code: 'unknown-field',
      path: '/partition/field',
      field: spec.field,
      message: `"partition.field" names "${spec.field}", which is not in the data.${dropped}`,
    };
  } else if (!group?.usable || group.role !== 'dimension' || own(columns, spec.field)?.kind !== 'dimension') {
    problem = {
      code: 'partition-conflict',
      path: '/partition/field',
      field: spec.field,
      message: `"partition.field" names "${spec.field}", which is not a usable dimension: ${describeField(group)}.${dropped}`,
    };
  } else if (group.additive === false) {
    // The parts of a partition add up to the total; versions of the same figures do not.
    problem = {
      code: 'partition-conflict',
      path: '/partition/field',
      field: spec.field,
      message:
        `"partition.field" names "${spec.field}", which is declared "additive": false: its values are versions of the same figures, ` +
        `so they cannot be the parts of a total.${dropped}`,
    };
  } else if (!scans.has(spec.measure)) {
    problem = {
      code: 'unknown-field',
      path: '/partition/measure',
      field: spec.measure,
      message: `"partition.measure" names "${spec.measure}", which is not in the data.${dropped}`,
    };
  } else if (!measure?.usable || measure.role !== 'measure' || own(columns, spec.measure)?.kind !== 'measure') {
    problem = {
      code: 'partition-conflict',
      path: '/partition/measure',
      field: spec.measure,
      message: `"partition.measure" names "${spec.measure}", which is not a usable measure: ${describeField(measure)}.${dropped}`,
    };
  } else if (measure.measure?.isRate === true || measure.measure?.aggregation === 'none' || measure.measure === undefined) {
    // A flow ("sum") and a stock ("balance") are both added across the groups of one period.
    const why = measure.measure?.isRate === true
      ? 'is a rate, and rates are never summed'
      : 'is not declared additive (aggregation: "sum" or "balance")';
    problem = {
      code: 'partition-conflict',
      path: '/partition/measure',
      field: spec.measure,
      message: `"partition.measure" names "${spec.measure}", which ${why}. Group changes can only be added up for an additive measure.${dropped}`,
    };
  }
  if (problem || !periods) {
    if (problem) diagnostics.push({ ...problem, severity: 'error', tool });
    return undefined;
  }

  const partition: PartitionSpec = { field: spec.field, measure: spec.measure, exclusive: true, exhaustive: true };
  if (spec.controlTotals) {
    const totals: Record<string, string> = {};
    let kept = 0;
    for (const key of Object.keys(spec.controlTotals)) {
      const value = own(spec.controlTotals, key);
      const validKey = isValidPeriodKey(key, periods.grain);
      if (validKey && typeof value === 'string' && Decimal.fromCanonical(value) !== null) {
        put(totals, key, value);
        kept += 1;
        continue;
      }
      diagnostics.push({
        code: 'control-total-conflict',
        severity: 'error',
        field: spec.measure,
        path: pointer('/partition/controlTotals', key),
        tool,
        message: validKey
          ? `The control total for "${key}" is not a plain decimal string, so it is not checked.`
          : `The control total for "${key}" does not name a real calendar ${periods.grain}, the grain of the declared periods, so it is not checked.`,
      });
    }
    if (kept > 0) partition.controlTotals = totals;
  }
  return partition;
}

export function resolveDataset(input: DatasetInput): ResolvedDataset {
  const { declared, fields, diagnostics, rowCount } = input;
  const currencyFields = new Set<string>();
  const currencyBlocks = new Map<string, CurrencyBlock>();

  if (rowCount === 0) {
    // Nothing contradicts the declaration, but there is no column for any part of it to
    // rest on. One note replaces a diagnostic per declared field.
    diagnostics.push({
      code: 'no-rows',
      severity: 'info',
      message: 'The snapshot has no rows, so no field could be recognized and no part of the declaration is in force for this revision.',
    });
    return {
      dataset: {},
      rowKey: declared.rowKey ? { fields: [...declared.rowKey], unique: true } : null,
      currencyFields,
      currencyBlocks,
    };
  }

  const inForce: DatasetOptions = {};

  if (declared.fields) {
    const kept: Record<string, FieldSpec> = {};
    for (const name of Object.keys(declared.fields)) {
      const spec = own(declared.fields, name) as FieldSpec;
      const profile = own(fields, name);
      if (!profile) {
        diagnostics.push({
          code: 'declared-field-absent',
          severity: 'warning',
          field: name,
          path: pointer('/fields', name),
          message: `"${name}" is declared in "fields" but is not in the data, so its declaration has no effect.`,
        });
        continue;
      }
      // A declaration the data contradicts was reported with the field and is not in force.
      if (profile.status === 'needs-mapping') continue;
      const copy: FieldSpec = { ...spec };
      if (spec.aliases) copy.aliases = [...spec.aliases];
      put(kept, name, copy);
      if (spec.currencyField !== undefined && profile.usable && profile.role === 'measure') {
        checkCurrencyField(input, name, spec.currencyField, currencyFields, currencyBlocks);
      }
    }
    if (Object.keys(kept).length > 0) inForce.fields = kept;
  }

  const inferredCurrencyField = inferCurrencyField(input, input.fieldOrder, currencyFields, currencyBlocks);

  const rowKey = resolveRowKey(input, inForce);
  const periods = resolvePeriods(input);
  if (periods) inForce.periods = periods;
  const partition = resolvePartition(input, periods);
  if (partition) inForce.partition = partition;
  checkBalanceObservations(input, rowKey, periods);

  const resolved: ResolvedDataset = { dataset: inForce, rowKey, currencyFields, currencyBlocks };
  if (inferredCurrencyField !== undefined) resolved.inferredCurrencyField = inferredCurrencyField;
  return resolved;
}
