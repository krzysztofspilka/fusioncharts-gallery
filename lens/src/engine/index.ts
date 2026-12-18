/**
 * The engine joins the modules into one pipeline for a view:
 *
 *   analyse()    snapshot → model, eligibility, lexicon, suggestions, inspection
 *   interpret()  typed question → a request to run, or a notice explaining why not
 *   answer()     request → verified result → rendered answer
 *
 * Everything here is synchronous, deterministic and local. Nothing leaves the page.
 */
import { Decimal } from '../core/decimal';
import { periodKey } from '../core/time';
import { checkEligibility, runOperation } from '../ops';
import { profile } from '../profile';
import { buildLexicon, createParser, suggestQuestions } from '../intent';
import { renderAnswer } from '../render';
import { getFormatter } from '../render/format';
import type { LensFormatter } from '../render/format';
import { eligibilityOf, fieldOf, hasKey, lastTwo, settle, visibleFields } from './shared';

export { interpret } from './interpret';
export { answerEstimate, bindEstimateIntent, describeEstimate, estimateMenu, estimatesOf } from './estimate';
export type { EstimateInterpretation } from './estimate';
export { exportCsv, figures, fileSlug } from './figures';
export { comparesOverTime, isSequence, leadSuggestion } from './lead';
export type { Interpretation } from './interpret';
import type {
  AxisOption, CompareRequest, ContributionRequest, DataModel, DatasetOptions, Diagnostic, Eligibility,
  EvidenceTable, FieldHint, FieldProfile, FieldSpec, Formatter, Inspection, Intent, Lexicon, MetricRef,
  NoticeView, OperationRequest, OperationResult, OwnedChartData, RankRequest, RenderContext, RenderedAnswer,
  SelectionControl, SelectionOptions, Slice, SliceOption, Snapshot, Suggestion, SummaryRequest, ToolName,
} from '../types';
import { TOOL_NAMES } from '../types';
import type { EstimateId } from '../estimates/types';

export interface AnalysisInput {
  snapshot: Snapshot;
  dataset: DatasetOptions;
  adapterHints?: Readonly<Record<string, FieldHint>>;
  sessionMapping?: Readonly<Record<string, FieldHint>>;
  /** The app allowlist. */
  tools: readonly ToolName[];
  /** The statistics and estimates allowed (config `estimates`). Omitted: all of them. */
  estimates?: readonly EstimateId[];
  /** Set when no tool may run on this snapshot (for example visibility cannot be proven). */
  blocked?: { code: string; reason: string; hint?: string };
  /** Diagnostics from outside the engine (config, adapter) to include in the inspection. */
  diagnostics?: readonly Diagnostic[];
}

export interface Analysis {
  input: AnalysisInput;
  model: DataModel;
  eligibility: Eligibility[];
  lexicon: Lexicon;
  /** The local question parser for this lexicon, built once per analysis. */
  parse: (text: string) => Intent;
  suggestions: Suggestion[];
  inspection: Inspection;
}

export function analyse(input: AnalysisInput): Analysis {
  const model = profile({
    snapshot: input.snapshot,
    dataset: input.dataset,
    adapterHints: input.adapterHints,
    sessionMapping: input.sessionMapping,
  });
  let eligibility = checkEligibility(model, input.tools);
  const { blocked } = input;
  if (blocked) {
    eligibility = eligibility.map((entry) =>
      entry.code === 'not-allowed'
        ? entry
        : { tool: entry.tool, eligible: false, code: blocked.code, reason: blocked.reason, hint: blocked.hint },
    );
  }
  const lexicon = buildLexicon(model);
  let suggestions = suggestQuestions(eligibility, lexicon);
  // Where the host declared versions of the same figures (Budget and Actual), a tool may be
  // available only once the viewer has chosen one. It stays among the checks, where it asks
  // for that choice, but Lens does not suggest a question it would not answer as put.
  if (Object.values(model.fields).some((field) => field.additive === false)) {
    suggestions = suggestions.filter((suggestion) => {
      const result = runOperation(model, suggestion.request);
      return result.status === 'ok' || result.code !== 'not-additive';
    });
  }
  const inspection = inspect(model, eligibility, input.diagnostics ?? []);
  return { input, model, eligibility, lexicon, parse: createParser(lexicon), suggestions, inspection };
}

// ───────── Inspection and the exportable mapping ─────────

/** The effective per-view mapping as schema-valid dataset options. */
export function exportMapping(model: DataModel): DatasetOptions {
  const entries: [string, FieldSpec][] = [];
  for (const name of model.fieldOrder) {
    const field = fieldOf(model, name);
    if (!field || !field.role) continue;
    const declaredFields = model.dataset.fields;
    const declared = declaredFields && Object.hasOwn(declaredFields, name) ? declaredFields[name] : undefined;
    const spec: FieldSpec = { role: field.role };
    if (declared?.label) spec.label = declared.label;
    if (field.role === 'time' && field.time) {
      spec.type = field.time.grain === 'instant' ? 'datetime' : 'date';
      spec.format = field.time.format;
    } else if (field.role === 'measure') {
      spec.type = 'number';
      const measure = field.measure;
      if (measure?.isRate) {
        spec.unit = '%';
        spec.percentScale = measure.percentScale ?? 'percent';
        spec.aggregation = 'none';
      } else {
        if (measure?.unit && measure.unit.length <= 32) spec.unit = measure.unit;
        spec.aggregation = measure?.aggregation ?? 'none';
        if (declared?.currencyField) spec.currencyField = declared.currencyField;
      }
    } else if (field.role === 'dimension' && (field.type === 'string' || field.type === 'boolean')) {
      spec.type = field.type;
    }
    entries.push([name, spec]);
  }
  // fromEntries defines own properties, so a column called "__proto__" is kept as data.
  const fields = Object.fromEntries(entries) as Record<string, FieldSpec>;
  const mapping: DatasetOptions = {};
  if (entries.length > 0) mapping.fields = fields;
  if (model.dataset.rowKey) mapping.rowKey = [...model.dataset.rowKey];
  if (model.dataset.periods) mapping.periods = { ...model.dataset.periods, complete: [...model.dataset.periods.complete] };
  if (model.dataset.partition && mapping.fields && mapping.periods) {
    mapping.partition = { ...model.dataset.partition };
  }
  return mapping;
}

function inspect(model: DataModel, eligibility: readonly Eligibility[], extra: readonly Diagnostic[]): Inspection {
  const fields: Inspection['fields'] = {};
  for (const name of model.fieldOrder) {
    const field = model.fields[name];
    if (!field) continue;
    fields[name] = {
      type: field.type,
      role: field.role,
      status: field.status,
      source: field.source,
      evidence: [...field.evidence],
      ...(field.measure?.unit ? { unit: field.measure.unit } : {}),
      ...(field.measure ? { aggregation: field.measure.aggregation } : {}),
    };
  }
  const disabled: Inspection['disabled'] = {};
  for (const entry of eligibility) {
    if (!entry.eligible) disabled[entry.tool] = entry.reason ?? 'Not available for this view.';
  }
  return {
    view: model.view.kind,
    revision: model.revision,
    fields,
    eligible: eligibility.filter((entry) => entry.eligible).map((entry) => entry.tool),
    disabled,
    diagnostics: [...extra, ...model.diagnostics],
    mapping: exportMapping(model),
  };
}

/** An inspection for a view that could not be analysed at all. */
export function emptyInspection(
  view: Inspection['view'],
  revision: number,
  reason: string,
  diagnostics: readonly Diagnostic[],
): Inspection {
  const disabled: Inspection['disabled'] = {};
  for (const tool of TOOL_NAMES) disabled[tool] = reason;
  return { view, revision, fields: {}, eligible: [], disabled, diagnostics: [...diagnostics], mapping: {} };
}

// ───────── Answering ─────────

export function answer(
  analysis: Analysis,
  request: OperationRequest,
  context: RenderContext,
): { result: OperationResult; rendered: RenderedAnswer } {
  const result = runOperation(analysis.model, request);
  return { result, rendered: renderAnswer(result, context) };
}

/** The question text that stands for a request, phrased the way suggestions are. */
export function describeRequest(analysis: Analysis, request: OperationRequest): string | null {
  const entry = analysis.eligibility.find((item) => item.tool === request.tool);
  if (!entry?.eligible) return null;
  const [suggestion] = suggestQuestions([{ ...entry, defaults: request }], analysis.lexicon);
  return suggestion?.text ?? null;
}

// ───────── Change selection ─────────

const ALL = '\u0000all';
/** A choice the viewer has to make and has not made yet. Never a value of the data. */
const UNCHOSEN = '\u0000unchosen';

function keyLabel(key: string, option: { kind: 'time' | 'category'; grain?: AxisOption['grain'] }, formatter: Formatter): string {
  return option.kind === 'time' && option.grain ? formatter.timeKey(key, option.grain, 'long') : key;
}

function sliceControls(options: SelectionOptions, slice: Slice | undefined, skip: readonly string[], formatter: Formatter): SelectionControl[] {
  return options.slices
    .filter((option: SliceOption) => !skip.includes(option.field) && option.values.length > 0)
    .map((option) => ({
      id: `slice:${option.field}`,
      label: option.label,
      // A required field the request does not hold yet is shown as a choice still to make,
      // never as its first value: Lens does not choose a category for the viewer.
      value: slice?.[option.field] ?? (option.required ? UNCHOSEN : ALL),
      options: [
        ...(option.required
          ? slice?.[option.field] === undefined ? [{ value: UNCHOSEN, label: 'Choose\u2026' }] : []
          : [{ value: ALL, label: 'All' }]),
        ...option.values.map((value) => ({ value, label: keyLabel(value, option, formatter) })),
      ],
    }));
}

/** One control per thing the viewer may change about the current request. */
export function selectionControls(analysis: Analysis, request: OperationRequest, formatter: Formatter): SelectionControl[] {
  const entry = eligibilityOf(analysis, request.tool);
  const options = entry?.options;
  if (!entry?.eligible || !options) return [];
  const controls: SelectionControl[] = [];
  const measureControl = (value: string): void => {
    if (options.measures.length > 1) {
      controls.push({
        id: 'measure', label: 'Metric', value,
        options: options.measures.map((item) => ({ value: item.field, label: item.label })),
      });
    }
  };

  switch (request.tool) {
    case 'compare': {
      measureControl(request.measure);
      if (options.axes.length > 1) {
        controls.push({
          id: 'axis', label: 'Compare along', value: request.axis,
          options: options.axes.map((item) => ({ value: item.field, label: item.label })),
        });
      }
      const axis = options.axes.find((item) => item.field === request.axis);
      if (axis) {
        const keys = axis.keys.map((item) => ({ value: item.key, label: keyLabel(item.key, axis, formatter) }));
        controls.push({ id: 'prior', label: 'From', value: request.prior, options: keys });
        controls.push({ id: 'current', label: 'To', value: request.current, options: keys });
      }
      controls.push(...sliceControls(options, request.slice, [request.axis], formatter));
      break;
    }
    case 'contribution': {
      const axis = options.axes[0];
      if (axis) {
        const keys = axis.keys
          .filter((item) => item.complete !== false)
          .map((item) => ({ value: item.key, label: keyLabel(item.key, axis, formatter) }));
        controls.push({ id: 'prior', label: 'From', value: request.prior, options: keys });
        controls.push({ id: 'current', label: 'To', value: request.current, options: keys });
      }
      break;
    }
    case 'rank': {
      measureControl(request.measure);
      if (options.groupBy.length > 1) {
        controls.push({
          id: 'by', label: 'Rank', value: request.by,
          options: options.groupBy.map((item) => ({ value: item.field, label: item.label })),
        });
      }
      // A ranking can be of the values as they stand, or of how much each group changed.
      const changeAxes = options.axes.filter((item) => item.field !== request.by);
      if (changeAxes.length > 0) {
        controls.push({
          id: 'rankBy', label: 'Rank by', value: request.change ? 'change' : 'value',
          options: [{ value: 'value', label: 'Value' }, { value: 'change', label: 'Change between two observations' }],
        });
      }
      const changeAxis = request.change ? changeAxes.find((item) => item.field === request.change?.axis) : undefined;
      if (request.change && changeAxis) {
        const keys = changeAxis.keys.map((item) => ({ value: item.key, label: keyLabel(item.key, changeAxis, formatter) }));
        controls.push({ id: 'prior', label: 'From', value: request.change.prior, options: keys });
        controls.push({ id: 'current', label: 'To', value: request.change.current, options: keys });
      }
      controls.push({
        id: 'order', label: 'Order', value: request.order ?? 'desc',
        options: request.change
          ? [{ value: 'desc', label: 'Largest rise first' }, { value: 'asc', label: 'Largest fall first' }]
          : [{ value: 'desc', label: 'Largest first' }, { value: 'asc', label: 'Smallest first' }],
      });
      controls.push(...sliceControls(options, request.slice, [request.by, ...(request.change ? [request.change.axis] : [])], formatter));
      break;
    }
    case 'summary': {
      measureControl(request.measure);
      controls.push(...sliceControls(options, request.slice, [], formatter));
      break;
    }
  }
  return controls;
}

/** The request after the viewer changes one control. Unknown controls leave it unchanged. */
export function applySelection(
  analysis: Analysis,
  request: OperationRequest,
  controlId: string,
  value: string,
): OperationRequest {
  const options = eligibilityOf(analysis, request.tool)?.options;
  if (!options) return request;
  const next = { ...request, ...('slice' in request && request.slice ? { slice: { ...request.slice } } : {}) } as OperationRequest;

  if (controlId.startsWith('slice:') && next.tool !== 'contribution') {
    const field = controlId.slice('slice:'.length);
    const option = options.slices.find((item) => item.field === field);
    if (!option) return request;
    const slice: Slice = { ...next.slice };
    if (value === ALL && !option.required) delete slice[field];
    else if (option.values.includes(value)) slice[field] = value;
    else return request;
    if (Object.keys(slice).length > 0) next.slice = slice;
    else delete next.slice;
    return next;
  }

  switch (controlId) {
    case 'measure':
      if (next.tool !== 'contribution' && options.measures.some((item) => item.field === value)) next.measure = value;
      break;
    case 'axis': {
      const axis = options.axes.find((item) => item.field === value);
      const pair = axis ? lastTwo(axis) : null;
      if (next.tool === 'compare' && axis && pair) {
        // What was being compared along becomes a fixed observation: keep the one on screen.
        const previousAxis = next.axis;
        const preferred: Slice = { ...next.slice, [previousAxis]: next.current };
        next.axis = value;
        [next.prior, next.current] = pair;
        if (next.slice) {
          delete next.slice[value];
          if (Object.keys(next.slice).length === 0) delete next.slice;
        }
        return settle(analysis, next, options, preferred, [value]).request;
      }
      break;
    }
    case 'rankBy': {
      if (next.tool !== 'rank') break;
      if (value === 'value') {
        delete next.change;
        // A value ranking needs one observation fixed: take the one the change ended on.
        if (request.tool === 'rank' && request.change) {
          return settle(analysis, next, options, { ...next.slice, [request.change.axis]: request.change.current }, [next.by]).request;
        }
      } else if (value === 'change' && !next.change) {
        const axis = options.axes.find((item) => item.field !== next.by && item.kind === 'time') ?? options.axes.find((item) => item.field !== next.by);
        const pair = axis ? lastTwo(axis) : null;
        if (axis && pair) {
          next.change = { axis: axis.field, prior: pair[0], current: pair[1] };
          if (next.slice) {
            delete next.slice[axis.field];
            if (Object.keys(next.slice).length === 0) delete next.slice;
          }
        }
      }
      break;
    }
    case 'prior':
    case 'current': {
      if (next.tool === 'rank' && next.change) {
        const axis = options.axes.find((item) => item.field === next.change?.axis);
        if (axis && hasKey(axis, value)) next.change = { ...next.change, [controlId]: value };
        break;
      }
      if (next.tool !== 'compare' && next.tool !== 'contribution') break;
      const field = next.tool === 'compare' ? next.axis : options.axes[0]?.field;
      const axis = options.axes.find((item) => item.field === field);
      if (axis && hasKey(axis, value)) next[controlId] = value;
      break;
    }
    case 'by':
      if (next.tool === 'rank' && options.groupBy.some((item) => item.field === value)) {
        next.by = value;
        if (next.slice) {
          delete next.slice[value];
          if (Object.keys(next.slice).length === 0) delete next.slice;
        }
      }
      break;
    case 'order':
      if (next.tool === 'rank' && (value === 'asc' || value === 'desc')) next.order = value;
      break;
  }
  return next;
}

// ───────── Tables and labels for the UI ─────────

export function metricOf(field: FieldProfile): MetricRef {
  return {
    field: field.name,
    label: field.label,
    unit: field.measure?.unit ?? null,
    currency: field.measure?.currency ?? null,
    isRate: field.measure?.isRate ?? false,
    aggregation: field.measure?.aggregation ?? 'none',
  };
}

/** The normalized value of one cell, for sorting. Falls back to null for fields with no usable column. */
function sortValue(model: DataModel, field: string, index: number): number | string | null {
  const column = Object.hasOwn(model.columns, field) ? model.columns[field] : undefined;
  if (!column) return null;
  if (column.kind === 'measure') return column.values[index]?.toNumber() ?? null;
  if (column.kind === 'time') return column.keys[index] ?? null;
  return column.values[index] ?? null;
}

/**
 * An array whose elements are built the first time they are read. A view of 10,000 rows
 * shows 50 at a time, and formatting all of them up front costs about a second, so rows
 * are formatted only when a page asks for them. `length`, index access, `slice` and
 * iteration all work; anything that walks the whole array formats the whole array.
 */
export function lazyRows<T extends object>(count: number, make: (index: number) => T): T[] {
  const cache = new Array<T | undefined>(count);
  const indexOf = (property: string | symbol): number => {
    if (typeof property !== 'string' || property === '' || property.length > 9) return -1;
    const index = Number(property);
    return Number.isInteger(index) && index >= 0 && index < count && String(index) === property ? index : -1;
  };
  return new Proxy(cache, {
    get(target, property, receiver) {
      const index = indexOf(property);
      if (index < 0) return Reflect.get(target, property, receiver);
      return (target[index] ??= make(index));
    },
    has(target, property) {
      return indexOf(property) >= 0 || Reflect.has(target, property);
    },
    getOwnPropertyDescriptor(target, property) {
      const index = indexOf(property);
      if (index < 0) return Reflect.getOwnPropertyDescriptor(target, property);
      return { value: (target[index] ??= make(index)), writable: true, enumerable: true, configurable: true };
    },
  }) as T[];
}

/** The authorized slice as a table: every source value the viewer may inspect. Rows are formatted on demand. */
export function evidenceTable(analysis: Analysis, formatter: Formatter): EvidenceTable {
  const { model } = analysis;
  const { snapshot } = analysis.input;
  const fields = visibleFields(model);
  return {
    caption: 'Source values',
    columns: fields.map((field) => ({ key: field.name, label: field.label, numeric: field.role === 'measure' })),
    rows: lazyRows(snapshot.rows.length, (index) => {
      const row = snapshot.rows[index] ?? {};
      const cells: Record<string, string> = {};
      const sort: Record<string, number | string | null> = {};
      for (const field of fields) {
        cells[field.name] = formatter.cell(row[field.name], field);
        sort[field.name] = sortValue(model, field.name, index);
      }
      const ref = snapshot.refs[index] ?? null;
      return { id: `r${index}`, cells, sort, source: ref ? formatter.sourceRef(ref) : '', ref };
    }),
  };
}

/** "4 values · 0 missing" for the primary measure, or a row count when there is none. */
export function evidenceSummary(analysis: Analysis): string {
  const { model } = analysis;
  const measure = model.view.measure ? model.fields[model.view.measure] : visibleFields(model).find((field) => field.role === 'measure');
  const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;
  if (!measure) return plural(model.rowCount, 'row');
  return `${plural(measure.counts.valid, 'value')} · ${measure.counts.missing.toLocaleString('en-US')} missing`;
}

/** For example "Visible series · 2 complete months". */
export function scopeLabel(analysis: Analysis, population?: string): string {
  const { model } = analysis;
  const origin = population ?? (model.origin === 'chart' ? 'Visible series' : 'Supplied rows');
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const periods = model.dataset.periods;
  const periodColumn = periods && Object.hasOwn(model.columns, periods.field) ? model.columns[periods.field] : undefined;
  if (periods && periodColumn?.kind === 'time') {
    // Count the complete periods that have data, not the ones merely declared.
    const present = new Set<string>();
    for (const key of periodColumn.keys) {
      const period = key == null ? null : periodKey(key, periodColumn.grain, periods.grain, periods.timeZone ?? 'UTC');
      if (period && periods.complete.includes(period)) present.add(period);
    }
    const unit = periods.grain === 'month' ? ['complete month', 'complete months'] : ['complete day', 'complete days'];
    return `${origin} · ${plural(present.size, unit[0] as string, unit[1] as string)}`;
  }
  const compare = eligibilityOf(analysis, 'compare')?.options?.axes[0];
  if (compare) {
    const count = compare.keys.length;
    if (compare.kind === 'time') {
      const unit = compare.grain === 'month' ? ['month', 'months'] : compare.grain === 'day' ? ['date', 'dates'] : ['observation', 'observations'];
      return `${origin} · ${plural(count, unit[0] as string, unit[1] as string)}`;
    }
    return `${origin} · ${plural(count, 'category', 'categories')}`;
  }
  return `${origin} · ${plural(model.rowCount, 'value', 'values')}`;
}

/** A display title for a rows view, which has no caption of its own. */
export function viewTitle(analysis: Analysis): string {
  const { model } = analysis;
  const measure = model.view.measure ? model.fields[model.view.measure] : undefined;
  const along = model.view.time ?? model.view.category;
  const alongLabel = along ? model.fields[along]?.label.toLowerCase() : undefined;
  if (measure && alongLabel) return `${measure.label} by ${alongLabel}`;
  return measure?.label ?? 'Data';
}

/** Group values by period: one row per group, one column per period. */
export function groupedTable(analysis: Analysis, formatter: Formatter): EvidenceTable | null {
  const { model } = analysis;
  const { partition, periods } = model.dataset;
  if (!partition || !periods) return null;
  const groups = model.columns[partition.field];
  const values = model.columns[partition.measure];
  const time = model.columns[periods.field];
  const measure = model.fields[partition.measure];
  const groupField = model.fields[partition.field];
  if (groups?.kind !== 'dimension' || values?.kind !== 'measure' || time?.kind !== 'time' || !measure || !groupField) return null;
  const metric = metricOf(measure);
  // null marks a cell with at least one missing value: unknown, never a partial sum.
  const cells = new Map<string, Map<string, Decimal | null>>();
  const periodKeys = new Set<string>();
  for (let index = 0; index < model.rowCount; index += 1) {
    const group = groups.values[index];
    const value = values.values[index];
    const key = time.keys[index];
    if (group == null || key == null) continue;
    const period = periodKey(key, time.grain, periods.grain, periods.timeZone ?? 'UTC');
    if (!period) continue;
    periodKeys.add(period);
    const row = cells.get(group) ?? new Map<string, Decimal | null>();
    const sofar = row.get(period);
    row.set(period, value == null || sofar === null ? null : (sofar ?? Decimal.ZERO).add(value));
    cells.set(group, row);
  }
  const ordered = [...periodKeys].sort();
  return {
    caption: `${measure.label} by ${groupField.label.toLowerCase()} and period`,
    columns: [
      { key: 'group', label: groupField.label, numeric: false },
      ...ordered.map((period) => ({ key: period, label: formatter.timeKey(period, periods.grain, 'short'), numeric: true })),
    ],
    rows: [...cells.entries()].map(([group, row], index) => {
      const rendered: Record<string, string> = { group };
      const sort: Record<string, number | string | null> = { group };
      for (const period of ordered) {
        const value = row.get(period);
        rendered[period] = value ? formatter.measure(value.toString(), metric) : '—';
        sort[period] = value?.toNumber() ?? null;
      }
      return { id: `g${index}`, cells: rendered, sort, source: '', ref: null };
    }),
  };
}

const CURRENCY_SYMBOLS = ['$', '€', '£', '¥'];

/** What the host's FusionCharts needs to draw the first view as a line or a bar. */
export function ownedChartData(analysis: Analysis, formatter: Formatter): OwnedChartData | null {
  const { model } = analysis;
  const { view } = model;
  if (view.kind !== 'line' && view.kind !== 'bar') return null;
  const along = view.kind === 'line' ? view.time : view.category;
  const measure = view.measure ? model.fields[view.measure] : undefined;
  const alongField = along ? model.fields[along] : undefined;
  const values = view.measure ? model.columns[view.measure] : undefined;
  const labels = along ? model.columns[along] : undefined;
  if (!measure || !alongField || values?.kind !== 'measure' || !labels) return null;

  type Point = { label: string; value: number | null; order: string; exact: Decimal | null };
  const points: Point[] = [];
  for (let index = 0; index < model.rowCount; index += 1) {
    const value = values.values[index] ?? null;
    if (labels.kind === 'time') {
      const key = labels.keys[index];
      if (key == null) continue;
      points.push({ label: formatter.timeKey(key, labels.grain, 'short'), value: value?.toNumber() ?? null, order: key, exact: value });
    } else if (labels.kind === 'dimension') {
      const label = labels.values[index];
      if (label == null) continue;
      points.push({ label, value: value?.toNumber() ?? null, order: label, exact: value });
    }
  }
  if (view.kind === 'line') {
    points.sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0));
  } else {
    // Ordered by value, largest first; missing values last.
    points.sort((a, b) => (a.exact && b.exact ? b.exact.cmp(a.exact) : a.exact ? -1 : b.exact ? 1 : 0));
  }

  const unit = measure.measure?.unit;
  // The chart writes its numbers as the answers do: the same digits for the unit (money shows
  // cents only when a value has them, and then on every value), the same sign or symbol.
  const lens = getFormatter(formatter.locale);
  const metric = metricOf(measure);
  const exact = points.flatMap((point) => (point.exact ? [point.exact.toString()] : []));
  const decimals = lens.digitsFor(metric, exact);
  const display = (value: Decimal): string => lens.measure(value.toString(), metric, { fractionDigits: decimals, unit: 'compact' });
  const data: OwnedChartData = {
    kind: view.kind,
    title: viewTitle(analysis),
    categoryLabel: alongField.label,
    measureLabel: unit && !measure.measure?.isRate && !CURRENCY_SYMBOLS.includes(unit) ? `${measure.label} (${unit})` : measure.label,
    points: points.map(({ label, value, exact: at }) => (at && value !== null ? { label, value, display: display(at) } : { label, value })),
    decimals,
    ...numberSeparators(lens.locale),
  };
  Object.assign(data, unitAffixes(lens, metric));
  return data;
}

/** The text before and after the digits when the formatter writes this metric compactly: "$", "%", " €". */
function unitAffixes(lens: LensFormatter, metric: MetricRef): { numberPrefix?: string; numberSuffix?: string } {
  const written = lens.measure('1', metric, { fractionDigits: 0, unit: 'compact' });
  const one = lens.number('1');
  const at = written.indexOf(one);
  if (at < 0) return {};
  const prefix = written.slice(0, at);
  const suffix = written.slice(at + one.length);
  return { ...(prefix ? { numberPrefix: prefix } : {}), ...(suffix ? { numberSuffix: suffix } : {}) };
}

/** The locale's decimal and grouping separators, read from Intl, for FusionCharts' own formatting. */
function numberSeparators(locale: string): { decimalSeparator?: string; thousandSeparator?: string } {
  try {
    const parts = new Intl.NumberFormat(locale).formatToParts(1234567.5);
    const decimal = parts.find((part) => part.type === 'decimal')?.value;
    const group = parts.find((part) => part.type === 'group')?.value;
    return { ...(decimal ? { decimalSeparator: decimal } : {}), ...(group ? { thousandSeparator: group } : {}) };
  } catch {
    return {};
  }
}
