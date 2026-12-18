/**
 * Runtime checks the JSON Schema cannot express: that the names a dataset declaration
 * refers to exist in the data, that referenced fields have compatible roles and
 * declarations that do not contradict each other, and that periods and the time zone are real.
 *
 * Call it with schema-valid options (the value returned by validateDataset) and the field
 * names present in the current snapshot. It still tolerates malformed input and never throws.
 * Like the validators it reads own properties only.
 */
import type { CheckDatasetReferencesFn, DatasetOptions, FieldSpec, ToolName } from '../types';
import { isValidPeriodKey, isValidTimeZone } from '../core/time';
import type { Sink } from './internal';
import { createSink, isArray, isObject, own, pointer, prop, quote, show } from './internal';

const RE_MONTH_SHAPE = /^[0-9]{4}-[0-9]{2}$/;
const RE_DAY_SHAPE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const GRAIN_FORMAT = { month: 'YYYY-MM', day: 'YYYY-MM-DD' } as const;

type Grain = 'day' | 'month';
const isGrain = (value: unknown): value is Grain => value === 'day' || value === 'month';

/** The declared role of a field, when it is declared. */
const roleOf = (spec: FieldSpec | undefined): FieldSpec['role'] | undefined =>
  spec === undefined ? undefined : prop(spec, 'role');

function check(dataset: DatasetOptions, fieldNames: readonly string[], sink: Sink): void {
  if (!isObject(dataset)) return;

  const present = new Set<string>();
  const presentList: string[] = [];
  if (isArray(fieldNames)) {
    for (const name of fieldNames) {
      if (typeof name === 'string' && !present.has(name)) {
        present.add(name);
        presentList.push(name);
      }
    }
  }
  const inData = presentList.length === 0
    ? 'The data has no fields.'
    : `Fields in the data: ${presentList.slice(0, 20).map((name) => quote(name)).join(', ')}${presentList.length > 20 ? ', …' : ''}.`;

  const rawFields = prop(dataset, 'fields');
  const fields: Readonly<Record<string, FieldSpec>> | undefined = isObject(rawFields) ? rawFields : undefined;
  const declared = (name: string): FieldSpec | undefined => {
    const spec = fields === undefined ? undefined : own(fields, name);
    return isObject(spec) ? spec : undefined;
  };

  /** Reports a reference to a field the data does not have. Returns true when the field exists. */
  const mustExist = (name: string, path: string, option: string, tool?: ToolName): boolean => {
    if (present.has(name)) return true;
    sink.add({
      code: 'unknown-field',
      path,
      field: name,
      message: `${option} names the field ${quote(name)}, which is not in the data. ${inData}`,
      ...(tool === undefined ? {} : { tool }),
    });
    return false;
  };

  // Declared fields and the currency fields they point to.
  if (fields !== undefined) {
    for (const name of Object.keys(fields)) {
      if (sink.full) break;
      const spec = declared(name);
      if (!present.has(name)) {
        sink.add({
          code: 'declared-field-absent',
          severity: 'warning',
          path: pointer('/fields', name),
          field: name,
          message: `Field ${quote(name)} is declared in "fields" but is not in the data, so its declaration has no effect. ${inData}`,
        });
      }
      const currencyField = spec === undefined ? undefined : prop(spec, 'currencyField');
      if (typeof currencyField === 'string' && !present.has(currencyField)) {
        sink.add({
          code: 'unknown-field',
          path: pointer(pointer('/fields', name), 'currencyField'),
          field: name,
          message: `Field ${quote(name)}: "currencyField" names the field ${quote(currencyField)}, which is not in the data, so the currency of each row cannot be verified. ${inData}`,
        });
      }
    }
  }

  // Row key.
  const rowKey = prop(dataset, 'rowKey');
  if (isArray(rowKey)) {
    rowKey.forEach((name, index) => {
      if (typeof name === 'string') mustExist(name, pointer('/rowKey', index), `"rowKey[${index}]"`);
    });
  }

  // Periods.
  const rawPeriods = prop(dataset, 'periods');
  const periods = isObject(rawPeriods) ? rawPeriods : undefined;
  const rawGrain = periods === undefined ? undefined : prop(periods, 'grain');
  const grain: Grain | undefined = isGrain(rawGrain) ? rawGrain : undefined;
  if (periods !== undefined) {
    const periodsField = prop(periods, 'field');
    if (typeof periodsField === 'string') {
      mustExist(periodsField, '/periods/field', '"periods.field"');
      const role = roleOf(declared(periodsField));
      if (role !== undefined && role !== 'time') {
        sink.add({
          code: 'incompatible-role',
          path: '/periods/field',
          field: periodsField,
          message: `"periods.field" names ${quote(periodsField)}, which is declared with role ${show(role)}. Periods need a time field: declare it with "role": "time".`,
        });
      }
    }
    const timeZone: unknown = prop(periods, 'timeZone');
    if (timeZone !== undefined && (typeof timeZone !== 'string' || !isValidTimeZone(timeZone))) {
      sink.add({
        code: 'invalid-time-zone',
        path: '/periods/timeZone',
        message: `"periods.timeZone" must be an IANA time zone name such as "UTC" or "Europe/Warsaw"; got ${show(timeZone)}.`,
      });
    }
    const complete = prop(periods, 'complete');
    if (grain !== undefined && isArray(complete)) {
      complete.forEach((key, index) => {
        if (typeof key === 'string' && !isValidPeriodKey(key, grain)) {
          sink.add({
            code: 'invalid-period',
            path: pointer('/periods/complete', index),
            message: `"periods.complete[${index}]" is ${quote(key)}, which is not a real calendar ${grain} written as ${GRAIN_FORMAT[grain]} (years 1000 to 9999).`,
          });
        }
      });
    }
  }

  // Partition: every problem here disables the contribution tool and nothing else.
  const rawPartition = prop(dataset, 'partition');
  const partition = isObject(rawPartition) ? rawPartition : undefined;
  if (partition !== undefined) {
    const tool: ToolName = 'contribution';
    const partitionField = prop(partition, 'field');
    if (typeof partitionField === 'string') {
      mustExist(partitionField, '/partition/field', '"partition.field"', tool);
      const spec = declared(partitionField);
      const role = roleOf(spec);
      if (role !== undefined && role !== 'dimension') {
        sink.add({
          code: 'incompatible-role',
          path: '/partition/field',
          field: partitionField,
          tool,
          message: `"partition.field" names ${quote(partitionField)}, which is declared with role ${show(role)}. The groups of a partition come from a dimension: declare it with "role": "dimension".`,
        });
      } else if (spec !== undefined && prop(spec, 'additive') === false) {
        // The two declarations contradict each other: a partition adds the measure across
        // these groups, and "additive": false says nothing is ever added across them.
        sink.add({
          code: 'dimension-not-additive',
          path: '/partition/field',
          field: partitionField,
          tool,
          message: `"partition.field" names ${quote(partitionField)}, which is declared with "additive": false. A partition says the measure adds up across the values of that field; "additive": false says they are alternative versions of the same figures (Budget and Actual, scenarios) and are never added. Partition by another dimension, or remove "additive": false if the values really do add up.`,
        });
      }
    }
    const measure = prop(partition, 'measure');
    if (typeof measure === 'string') {
      mustExist(measure, '/partition/measure', '"partition.measure"', tool);
      const spec = declared(measure);
      if (spec !== undefined) {
        const at = { path: '/partition/measure', field: measure, tool };
        const named = `"partition.measure" names ${quote(measure)}`;
        const role = roleOf(spec);
        if (role !== 'measure') {
          sink.add({ ...at, code: 'incompatible-role', message: `${named}, which is declared with role ${show(role)}. A partition divides a measure: declare it with "role": "measure" and "aggregation": "sum" or "balance".` });
        } else if (prop(spec, 'unit') === '%' || prop(spec, 'percentScale') !== undefined) {
          sink.add({ ...at, code: 'measure-is-rate', message: `${named}, which is declared as a rate (unit "%"). Rates are never summed, so they cannot be split into contributions.` });
        } else if (prop(spec, 'aggregation') !== 'sum' && prop(spec, 'aggregation') !== 'balance') {
          // A flow ("sum") and a stock ("balance") both add up across groups at one observation.
          sink.add({ ...at, code: 'measure-not-additive', message: `${named}, which is not declared additive across groups. Add "aggregation": "sum" (a flow such as revenue) or "aggregation": "balance" (a stock such as receivables at a date) to its declaration in "fields".` });
        }
      }
    }
    const totals: unknown = prop(partition, 'controlTotals');
    if (isObject(totals)) {
      for (const key of Object.keys(totals)) {
        if (sink.full) break;
        const keyGrain: Grain | undefined = RE_DAY_SHAPE.test(key) ? 'day' : RE_MONTH_SHAPE.test(key) ? 'month' : undefined;
        const path = pointer('/partition/controlTotals', key);
        if (keyGrain === undefined || !isValidPeriodKey(key, keyGrain)) {
          sink.add({
            code: 'invalid-period',
            path,
            tool,
            message: `"partition.controlTotals" has the key ${quote(key)}, which is not a real calendar period written as YYYY-MM or YYYY-MM-DD (years 1000 to 9999).`,
          });
        } else if (grain !== undefined && keyGrain !== grain) {
          sink.add({
            code: 'period-grain-mismatch',
            path,
            tool,
            message: `"partition.controlTotals" has the key ${quote(key)}, a ${keyGrain}, but "periods.grain" is "${grain}". Write control total periods as ${GRAIN_FORMAT[grain]}.`,
          });
        }
      }
    }
  }
}

export const checkDatasetReferences: CheckDatasetReferencesFn = (dataset, fieldNames) => {
  const sink = createSink();
  try {
    check(dataset, fieldNames, sink);
  } catch {
    sink.add({
      code: 'unreadable-option',
      path: '',
      message: 'The per-view options could not be read while checking field references. Pass the value returned by validateDataset.',
    });
  }
  return sink.list;
};
