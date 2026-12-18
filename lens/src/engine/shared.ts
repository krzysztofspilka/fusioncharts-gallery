/** Helpers shared by question binding and the selection controls. */
import { runOperation } from '../ops';
import type {
  AxisOption, CompareRequest, DataModel, Eligibility, FieldProfile, OperationResult, RankRequest,
  SelectionOptions, Slice, SummaryRequest, ToolName,
} from '../types';
import type { Analysis } from './index';

export const eligibilityOf = (analysis: Analysis, tool: ToolName): Eligibility | undefined =>
  analysis.eligibility.find((entry) => entry.tool === tool);

/** Own-property lookup: a column named "constructor" must not resolve to Object.prototype. */
export function fieldOf(model: DataModel, name: string | undefined): FieldProfile | undefined {
  return name !== undefined && Object.hasOwn(model.fields, name) ? model.fields[name] : undefined;
}

export const visibleFields = (model: DataModel): FieldProfile[] =>
  model.fieldOrder
    .map((name) => fieldOf(model, name))
    .filter((field): field is FieldProfile => !!field && !field.hidden && field.role !== 'ignore' && field.role !== 'id');

export const hasKey = (axis: AxisOption, key: string | undefined): key is string =>
  key !== undefined && axis.keys.some((item) => item.key === key);

export function keyBefore(axis: AxisOption, key: string, completeOnly = false): string | undefined {
  const keys = completeOnly ? axis.keys.filter((item) => item.complete !== false) : axis.keys;
  const index = keys.findIndex((item) => item.key === key);
  return index > 0 ? keys[index - 1]?.key : undefined;
}

export function lastTwo(axis: AxisOption): [string, string] | null {
  const prior = axis.keys[axis.keys.length - 2]?.key;
  const current = axis.keys[axis.keys.length - 1]?.key;
  return prior !== undefined && current !== undefined ? [prior, current] : null;
}

/**
 * The filters a question named, as typed. Nothing is dropped here: a filter the
 * calculation cannot apply (a value that is not in the view, a field that cannot be
 * filtered for this tool) is refused by the calculation, with a reason the viewer sees.
 * Dropping it silently would answer a wider question than the one asked.
 */
export function validSlice(_options: SelectionOptions, slice: Slice | undefined): Slice {
  const kept: Slice = {};
  for (const [field, value] of Object.entries(slice ?? {})) {
    if (typeof value === 'string') kept[field] = value;
  }
  return kept;
}

function columnValue(model: DataModel, field: string, index: number): string | null {
  const column = Object.hasOwn(model.columns, field) ? model.columns[field] : undefined;
  if (!column || column.kind === 'measure') return null;
  return (column.kind === 'time' ? column.keys[index] : column.values[index]) ?? null;
}

/** The distinct values of `field` among the rows that match `fixed`, in source order. */
export function coOccurring(model: DataModel, field: string, fixed: Slice): string[] {
  const filters = Object.entries(fixed);
  const seen = new Set<string>();
  for (let index = 0; index < model.rowCount; index += 1) {
    if (filters.some(([name, value]) => columnValue(model, name, index) !== value)) continue;
    const value = columnValue(model, field, index);
    if (value !== null) seen.add(value);
  }
  return [...seen];
}

type SliceableRequest = SummaryRequest | RankRequest | CompareRequest;

export interface Settled<T extends SliceableRequest> {
  request: T;
  result: OperationResult;
  /** Time fields Lens fixed that the viewer did not specify, with the date it chose. */
  fixed: { field: string; value: string; kind: 'time' | 'category' }[];
}

const needsSelection = (result: OperationResult): boolean =>
  result.status !== 'ok' && result.code === 'ambiguous-selection';

const withSlice = <T extends SliceableRequest>(request: T, slice: Slice): T => {
  const next = { ...request };
  if (Object.keys(slice).length > 0) next.slice = slice;
  else delete next.slice;
  return next;
};

/**
 * Run a request exactly as specified. Only if it cannot be answered without fixing a
 * date, fix the fewest time fields that make it answerable (the preferred value, else the
 * latest), and report what was fixed. The answer names that date, so nothing is hidden.
 *
 * A category is never chosen on the viewer's behalf: if the values cannot be added across
 * groups, the result stays a request for input and the viewer picks the group. A request
 * that is answerable as asked is never narrowed.
 */
export function settle<T extends SliceableRequest>(
  analysis: Analysis,
  request: T,
  options: SelectionOptions,
  preferred: Slice | undefined,
  skip: readonly string[],
): Settled<T> {
  const { model } = analysis;
  let current = request;
  let result = runOperation(model, current);
  if (!needsSelection(result)) return { request: current, result, fixed: [] };

  const candidates = options.slices
    .filter((option) => option.kind === 'time')
    .filter((option) => !skip.includes(option.field) && !(current.slice && Object.hasOwn(current.slice, option.field)))
    .sort((a, b) => Number(b.required) - Number(a.required));
  const fixed: Settled<T>['fixed'] = [];

  for (const option of candidates) {
    if (!needsSelection(result)) break;
    const available = coOccurring(model, option.field, current.slice ?? {}).filter((value) => option.values.includes(value));
    if (available.length === 0) continue;
    const wanted = preferred?.[option.field];
    const value = wanted !== undefined && available.includes(wanted) ? wanted : [...available].sort()[available.length - 1];
    if (value === undefined) continue;
    current = withSlice(current, { ...current.slice, [option.field]: value });
    result = runOperation(model, current);
    fixed.push({ field: option.field, value, kind: option.kind });
  }

  // Drop anything that turned out not to be needed, so the answer is as wide as it can be.
  if (result.status === 'ok') {
    for (const entry of [...fixed]) {
      const slice = { ...current.slice };
      delete slice[entry.field];
      const trial = withSlice(current, slice);
      const trialResult = runOperation(model, trial);
      if (trialResult.status === 'ok') {
        current = trial;
        result = trialResult;
        fixed.splice(fixed.indexOf(entry), 1);
      }
    }
  }
  return { request: current, result, fixed };
}
