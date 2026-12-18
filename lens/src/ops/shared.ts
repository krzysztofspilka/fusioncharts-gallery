/**
 * Shared pieces of the four operations: validated access to the model, slice
 * resolution, the rules that decide whether two sets of rows are the same thing,
 * operands, claims, issues and the relative-change rule.
 *
 * Data is read only through `model.columns` (present for usable fields) and
 * `model.dataset`. Hidden fields are never measures, groupings or filters.
 */
import { Decimal, divide } from '../core/decimal';
import { RELATIVE_FRACTION_DIGITS } from '../core/limits';
import { isValidPeriodKey, periodKey } from '../core/time';
import type {
  Claim, Column, ControlCheck, DataModel, DecimalString, Direction, FieldOption, IssueCode, IssueResult, MetricRef,
  Operand, OperationRequest, RelativeChange, ResultField, Slice, SourceRef, TimeGrain, ToolName,
} from '../types';

export type Raw = Readonly<Record<string, unknown>>;
export type MeasureColumn = Extract<Column, { kind: 'measure' }>;

/** The two reasons quoted by the specification's inspect() excerpt. */
export const RANK_REASON = 'Select comparable categories at one observation.';
export const CONTRIBUTION_REASON = 'Add a complete partition of an additive measure.';
/** Why nothing that matches or adds rows runs while the declared row key repeats. */
export const DUPLICATE_KEY_REASON =
  'Some rows repeat the declared row key, so values cannot be matched or added without counting one twice.';

/** Joins several field values into one label: "2026-03, West". */
export const KEY_SEPARATOR = ', ';
/** Joins field values into a key for matching rows. No data value holds it, so two different rows never share a key. */
const MATCH_SEPARATOR = '\u001f';
/** Longest list of missing values carried by one issue; `missingCount` says how many there were. */
export const MAX_LISTED = 50;
/** Most addends listed on an aggregated operand; `sources` always lists every source. */
export const MAX_ADDENDS = 50;
/** Fraction digits a relative change may grow to so that a real change is never shown as zero. */
const MAX_RELATIVE_DIGITS = 40;

// ───────── Small guards ─────────

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A non-empty string, or null. */
export function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Own-property lookup, so a field called "constructor" or "toString" is just a field. */
export function own<T>(record: Readonly<Record<string, T>> | undefined | null, key: string): T | undefined {
  return record !== undefined && record !== null && Object.prototype.hasOwnProperty.call(record, key)
    ? record[key]
    : undefined;
}

/** Locale-independent order (UTF-16 code units), so rankings are the same in every browser. */
export function compareLabels(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "a", "a and b", "a, b and c". */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

// ───────── Fields ─────────

export interface MeasureInfo {
  name: string;
  label: string;
  column: MeasureColumn;
  metric: MetricRef;
  isRate: boolean;
  /** A flow: declared `aggregation: 'sum'` and not a rate. Added across groups and across time. */
  additive: boolean;
  /**
   * A stock: declared `aggregation: 'balance'` and not a rate. Added across groups at one
   * observation, never across time: two dates are compared point to point.
   */
  balance: boolean;
  /**
   * The field holding each row's currency code: the one the host declared for this
   * measure, else the single currency column the profiler recognized. null when neither.
   */
  currencyField: string | null;
  /** True when the host declared `currencyField` (so the code may also label the answer). */
  currencyDeclared: boolean;
}

/** The currency symbols the profiler recognizes in a unit ("$", "US$", "€"). */
const CURRENCY_SYMBOL = /[$\u20ac\u00a3\u00a5\u20b9\u20a9\u20bd\u20ba\u20aa\u20ab\u0e3f\u20b4\u20a6\u20b1]/;

/** A usable, visible measure. Anything else (hidden, id, unmapped, a dimension) is null. */
export function getMeasure(model: DataModel, name: string): MeasureInfo | null {
  const profile = own(model.fields, name);
  const column = own(model.columns, name);
  if (!profile || !column || column.kind !== 'measure') return null;
  if (!profile.usable || profile.hidden || profile.role !== 'measure') return null;
  const meta = profile.measure;
  const isRate = meta?.isRate === true;
  const aggregation = meta?.aggregation === 'sum' || meta?.aggregation === 'balance' ? meta.aggregation : 'none';
  const declared = text(own(model.dataset.fields, name)?.currencyField);
  const inferred = text(model.inferredCurrencyField);
  // An inferred currency column speaks only for measures that could be money: not a rate,
  // and no unit, a currency code or a currency symbol. A unit such as "tickets" says otherwise.
  const couldBeMoney =
    !isRate && (meta?.unit === undefined || meta.currency !== undefined || CURRENCY_SYMBOL.test(meta.unit));
  const usesInferred =
    declared === null && inferred !== null && couldBeMoney && own(model.columns, inferred)?.kind === 'dimension';
  return {
    name,
    label: profile.label,
    column,
    isRate,
    additive: aggregation === 'sum' && !isRate,
    balance: aggregation === 'balance' && !isRate,
    currencyField: declared ?? (usesInferred ? inferred : null),
    currencyDeclared: declared !== null,
    metric: {
      field: name,
      label: profile.label,
      unit: meta?.unit ?? null,
      currency: meta?.currency ?? null,
      isRate,
      aggregation,
    },
  };
}

/** A time or category field as the operations see it: one key per row, null when missing. */
export interface FieldInfo {
  name: string;
  label: string;
  kind: 'time' | 'category';
  grain?: TimeGrain;
  keys: readonly (string | null)[];
}

/** A visible time or dimension column: something a slice may filter on. */
export function getSliceField(model: DataModel, name: string): FieldInfo | null {
  const profile = own(model.fields, name);
  const column = own(model.columns, name);
  if (!profile || !column || profile.hidden) return null;
  if (column.kind === 'time') return { name, label: profile.label, kind: 'time', grain: column.grain, keys: column.keys };
  if (column.kind === 'dimension') return { name, label: profile.label, kind: 'category', keys: column.values };
  return null;
}

/** A usable, visible dimension: something values may be grouped by. */
export function getGroupField(model: DataModel, name: string): FieldInfo | null {
  const profile = own(model.fields, name);
  const field = getSliceField(model, name);
  return field && field.kind === 'category' && profile?.usable === true && profile.role === 'dimension' ? field : null;
}

/** A usable, visible time field. */
export function getTimeField(model: DataModel, name: string): FieldInfo | null {
  const profile = own(model.fields, name);
  const field = getSliceField(model, name);
  return field && field.kind === 'time' && profile?.usable === true && profile.role === 'time' ? field : null;
}

/** Every field a slice may use, in source field order. */
export function listSliceFields(model: DataModel): FieldInfo[] {
  const names = new Set<string>(model.fieldOrder);
  for (const name of Object.keys(model.columns)) names.add(name);
  const fields: FieldInfo[] = [];
  for (const name of names) {
    const field = getSliceField(model, name);
    if (field) fields.push(field);
  }
  return fields;
}

/** Distinct keys of a field over some rows: chronological for time, source order for categories. */
export function distinctKeys(field: FieldInfo, rows?: Iterable<number>): string[] {
  const seen = new Set<string>();
  if (rows) {
    for (const row of rows) {
      const key = field.keys[row];
      if (key !== null && key !== undefined) seen.add(key);
    }
  } else {
    for (const key of field.keys) if (key !== null && key !== undefined) seen.add(key);
  }
  const keys = [...seen];
  return field.kind === 'time' ? keys.sort(compareLabels) : keys;
}

/**
 * The first field whose value differs inside one of the row sets: the thing a viewer
 * has to choose for the rows to become one observation. `prefer` decides which kind
 * of field is looked at first.
 */
export function varyingField(
  model: DataModel,
  rowSets: readonly (readonly number[])[],
  exclude: ReadonlySet<string>,
  prefer: 'time' | 'category',
): FieldInfo | null {
  const fields = listSliceFields(model).filter((field) => !exclude.has(field.name));
  const ordered = [...fields.filter((field) => field.kind === prefer), ...fields.filter((field) => field.kind !== prefer)];
  for (const field of ordered) {
    for (const rows of rowSets) {
      if (rows.length < 2) continue;
      const first = field.keys[rows[0] as number];
      if (rows.some((row) => field.keys[row] !== first)) return field;
    }
  }
  return null;
}

/** Why this measure's values are not added: "Open is not declared additive". */
export function whyNotAdded(measure: MeasureInfo): string {
  if (measure.isRate) return `${measure.label} is a rate, and rates are not added`;
  if (measure.balance) return `${measure.label} is a balance, and a balance is not added across dates`;
  return `${measure.label} is not declared additive`;
}

/**
 * Several dates in play: the first visible time field, other than those in `skip`, that
 * has more than one key among the rows. A balance is only ever added at one observation.
 */
export function spreadOverTime(
  model: DataModel,
  rows: Iterable<number>,
  skip: ReadonlySet<string>,
): { field: FieldInfo; keys: string[] } | null {
  const list = [...rows];
  for (const field of listSliceFields(model)) {
    if (field.kind !== 'time' || skip.has(field.name)) continue;
    const keys = distinctKeys(field, list);
    if (keys.length > 1) return { field, keys };
  }
  return null;
}

// ───────── Declared periods ─────────

export interface PeriodInfo {
  grain: 'day' | 'month';
  timeZone: string;
  /** Host-attested complete periods, as valid keys of `grain`. A period not listed is incomplete. */
  complete: ReadonlySet<string>;
}

/** The host's period declaration when it is on this field and the field can express its grain. */
export function periodsOn(model: DataModel, field: FieldInfo): PeriodInfo | null {
  const spec = model.dataset.periods;
  if (!spec || field.kind !== 'time' || spec.field !== field.name) return null;
  const grain = spec.grain;
  if (grain !== 'day' && grain !== 'month') return null;
  // Month keys cannot be refined into days.
  if (field.grain === 'month' && grain === 'day') return null;
  const complete = new Set<string>();
  if (Array.isArray(spec.complete)) {
    for (const key of spec.complete) if (typeof key === 'string' && isValidPeriodKey(key, grain)) complete.add(key);
  }
  return { grain, timeZone: text(spec.timeZone) ?? 'UTC', complete };
}

/** The declared period each row falls in. */
export function periodKeysOf(field: FieldInfo, periods: PeriodInfo): (string | null)[] {
  const grain = field.grain ?? periods.grain;
  if (grain === periods.grain) return field.keys.map((key) => key ?? null);
  const cache = new Map<string, string | null>();
  return field.keys.map((key) => {
    if (key === null || key === undefined) return null;
    let period = cache.get(key);
    if (period === undefined) {
      period = periodKey(key, grain, periods.grain, periods.timeZone);
      cache.set(key, period);
    }
    return period;
  });
}

export const grainNoun = (grain: 'day' | 'month', count = 2): string =>
  count === 1 ? grain : `${grain}s`;

const UTC_ZONE = /^(?:etc\/)?(?:utc|gmt|uct|zulu)$/i;

/** The period field of a result: its grain, and its time zone when that is not UTC. */
export function periodOption(field: FieldInfo, periods: PeriodInfo): FieldOption & { grain: 'day' | 'month'; timeZone?: string } {
  const option: FieldOption & { grain: 'day' | 'month'; timeZone?: string } = {
    field: field.name,
    label: field.label,
    grain: periods.grain,
  };
  if (!UTC_ZONE.test(periods.timeZone)) option.timeZone = periods.timeZone;
  return option;
}

/** "2026-04 is" / "2026-04 and 2026-05 are". */
export function isOrAre(keys: readonly string[]): string {
  return `${listOf(keys)} ${keys.length === 1 ? 'is' : 'are'}`;
}

// ───────── Results ─────────

/** What every result of one run shares. Filled in as the request is understood. */
export interface Frame {
  model: DataModel;
  tool: ToolName;
  request: OperationRequest;
  metric: MetricRef;
  filters: Slice;
  /** Every field named in `filters` or an operand's `identity`. */
  fields: Record<string, ResultField>;
  notes: string[];
}

export function placeholderMetric(field: string): MetricRef {
  return { field, label: field, unit: null, currency: null, isRate: false, aggregation: 'none' };
}

export function newFrame(model: DataModel, request: OperationRequest, measure: string): Frame {
  return { model, tool: request.tool, request, metric: placeholderMetric(measure), filters: {}, fields: {}, notes: [] };
}

/** Record how a field's values are to be read. `grain` overrides the column's for a period key. */
export function registerField(frame: Frame, field: FieldInfo, grain?: TimeGrain): void {
  const entry: ResultField = { label: field.label, kind: field.kind };
  const shown = grain ?? field.grain;
  if (field.kind === 'time' && shown !== undefined) entry.grain = shown;
  Object.defineProperty(frame.fields, field.name, { value: entry, enumerable: true, writable: true, configurable: true });
}

const STATUS: Record<IssueCode, IssueResult['status']> = {
  'invalid-request': 'needs-input',
  'not-eligible': 'ineligible',
  'unknown-field': 'needs-input',
  'unknown-key': 'needs-input',
  'ambiguous-selection': 'needs-input',
  'no-data': 'needs-input',
  'missing-value': 'needs-input',
  'mixed-units': 'needs-input',
  'mixed-currency': 'needs-input',
  'period-incomplete': 'needs-input',
  'period-gap': 'needs-input',
  'control-mismatch': 'blocked',
  unreconciled: 'blocked',
  'not-additive': 'needs-input',
};

export type Missing = { group: string; period: string };

export interface IssueExtra {
  hint?: string;
  status?: IssueResult['status'];
  /** Every missing value found; the result carries the first MAX_LISTED and the full count. */
  missing?: Missing[];
  control?: ControlCheck[];
  incomplete?: string[];
  partition?: FieldOption;
  period?: FieldOption & { grain: 'day' | 'month'; timeZone?: string };
  dimension?: FieldOption & { values: string[] };
  claims?: Claim[];
}

export function issue(frame: Frame, code: IssueCode, message: string, extra: IssueExtra = {}): IssueResult {
  const result: IssueResult = {
    version: 1,
    revision: frame.model.revision,
    tool: frame.tool,
    request: frame.request,
    metric: frame.metric,
    filters: frame.filters,
    fields: frame.fields,
    claims: extra.claims ?? [],
    notes: frame.notes,
    status: extra.status ?? STATUS[code],
    code,
    message,
  };
  if (extra.hint !== undefined) result.hint = extra.hint;
  if (extra.missing !== undefined) {
    result.missing = extra.missing.slice(0, MAX_LISTED);
    if (extra.missing.length > MAX_LISTED) result.missingCount = extra.missing.length;
  }
  if (extra.control !== undefined) result.control = extra.control;
  if (extra.incomplete !== undefined) result.incomplete = extra.incomplete;
  if (extra.partition !== undefined) result.partition = extra.partition;
  if (extra.period !== undefined) result.period = extra.period;
  if (extra.dimension !== undefined) result.dimension = extra.dimension;
  return result;
}

export function unknownMeasure(frame: Frame, name: string): IssueResult {
  return issue(frame, 'unknown-field', `"${name}" is not a measure in this view.`, {
    hint: 'Choose one of the measures offered for this view.',
  });
}

/** "East has no Revenue value at 2026-03, and 2 other values are missing." */
export function missingSentence(missing: readonly Missing[], measure: MeasureInfo): string {
  const first = missing[0] as Missing;
  const who = first.group.length > 0 ? first.group : measure.label;
  const where = first.period.length > 0 ? ` at ${first.period}` : '';
  const more = missing.length > 1 ? `, and ${plural(missing.length - 1, 'other value is', 'other values are')} missing` : '';
  return `${who} has no ${measure.label} value${where}${more}. A missing value is unknown, not zero`;
}

export interface ClaimInit {
  id: string;
  kind: Claim['kind'];
  unit: string | null;
  subject: string | null;
  value: DecimalString;
  observations: string[];
  sources: SourceRef[];
}

export function makeClaim(frame: Frame, init: ClaimInit): Claim {
  return {
    id: init.id,
    kind: init.kind,
    metric: frame.metric.field,
    unit: init.unit,
    operation: frame.tool,
    subject: init.subject,
    value: init.value,
    observations: init.observations,
    filters: frame.filters,
    sources: init.sources,
    revision: frame.model.revision,
  };
}

export function sourcesOf(model: DataModel, rows: readonly number[]): SourceRef[] {
  const refs: SourceRef[] = [];
  for (const row of rows) {
    const ref = model.refs[row];
    if (ref) refs.push(ref);
  }
  return refs;
}

/**
 * One value that entered a calculation. More than one row means the value is their sum,
 * and the first MAX_ADDENDS source values are listed so the work can be shown.
 */
export function makeOperand(
  model: DataModel,
  column: MeasureColumn,
  key: string,
  value: Decimal,
  rows: readonly number[],
): Operand {
  const operand: Operand = { key, value: value.toString(), sources: sourcesOf(model, rows), aggregated: rows.length > 1 };
  if (rows.length > 1) {
    const addends: NonNullable<Operand['addends']> = [];
    for (const row of rows) {
      if (addends.length >= MAX_ADDENDS) break;
      const part = column.values[row];
      const source = model.refs[row];
      if (part !== null && part !== undefined && source) addends.push({ value: part.toString(), source });
    }
    operand.addends = addends;
  }
  return operand;
}

/** The exact sum of a measure over rows, or null when any of them is missing. */
export function sumRows(column: MeasureColumn, rows: readonly number[]): Decimal | null {
  let total = Decimal.ZERO;
  for (const row of rows) {
    const value = column.values[row];
    if (value === null || value === undefined) return null;
    total = total.add(value);
  }
  return total;
}

export function directionOf(change: Decimal): Direction {
  const sign = change.sign();
  return sign > 0 ? 'up' : sign < 0 ? 'down' : 'flat';
}

/** Decimal places down to the first significant digit of |a / b| (0 when |a| ≥ |b|). */
function leadingPlaces(a: Decimal, b: Decimal): number {
  const numerator = (a.coef < 0n ? -a.coef : a.coef) * 10n ** BigInt(b.scale);
  const denominator = (b.coef < 0n ? -b.coef : b.coef) * 10n ** BigInt(a.scale);
  if (numerator === 0n || denominator === 0n) return 0;
  let places = Math.max(0, denominator.toString().length - numerator.toString().length);
  if (numerator * 10n ** BigInt(places) < denominator) places += 1;
  return places;
}

/**
 * (current − prior) / prior, only for a positive prior. A zero or negative baseline
 * has no meaningful percentage, so the absolute change stands alone.
 *
 * The quotient keeps RELATIVE_FRACTION_DIGITS digits. A real change too small to show
 * at that precision keeps digits down to its first significant one instead, because a
 * non-zero change must never be reported as 0%.
 */
export function relativeChange(
  net: Decimal,
  prior: Decimal,
): { relative: RelativeChange; withheld?: undefined } | { relative: null; withheld: 'zero-baseline' | 'negative-baseline' } {
  if (prior.isZero()) return { relative: null, withheld: 'zero-baseline' };
  if (prior.isNegative()) return { relative: null, withheld: 'negative-baseline' };
  let quotient = divide(net, prior, RELATIVE_FRACTION_DIGITS);
  if (!quotient) return { relative: null, withheld: 'zero-baseline' };
  let fraction = quotient.value;
  let exact = quotient.exact;
  if (fraction.isZero() && !net.isZero()) {
    const digits = Math.min(MAX_RELATIVE_DIGITS, leadingPlaces(net, prior));
    quotient = divide(net, prior, digits);
    fraction = quotient?.value ?? fraction;
    // Shown to one significant digit, so never claimed as the exact quotient.
    exact = false;
    // Past the cap the change is still not zero: show the smallest step, with its sign.
    if (fraction.isZero()) fraction = Decimal.of(net.isNegative() ? -1n : 1n, MAX_RELATIVE_DIGITS);
  }
  return {
    relative: {
      numerator: net.toString(),
      denominator: prior.toString(),
      fraction: fraction.normalize().toString(),
      percent: fraction.shift(2).normalize().toString(),
      exact,
    },
  };
}

// ───────── Ranking ─────────

/**
 * Order ranked figures and assign competition ranks (1, 1, 3): a figure's rank is one
 * more than the number of figures ahead of it. Ties are in label order. With a limit,
 * every figure tied at the cutoff is kept.
 */
export function placeInOrder<T extends { label: string; value: Decimal }>(
  items: readonly T[],
  order: 'desc' | 'asc',
  limit: number | null,
): { placed: { item: T; rank: number; tied: boolean }[]; shown: number; tiesAtCutoff: boolean } {
  const direction = order === 'desc' ? -1 : 1;
  const sorted = [...items].sort((a, b) => direction * a.value.cmp(b.value) || compareLabels(a.label, b.label));
  const placed: { item: T; rank: number; tied: boolean }[] = [];
  sorted.forEach((item, index) => {
    const previous = index > 0 ? sorted[index - 1] : undefined;
    const next = sorted[index + 1];
    const tiedWithPrevious = previous !== undefined && previous.value.eq(item.value);
    const tiedWithNext = next !== undefined && next.value.eq(item.value);
    const rank = tiedWithPrevious ? (placed[index - 1] as { rank: number }).rank : index + 1;
    placed.push({ item, rank, tied: tiedWithPrevious || tiedWithNext });
  });
  let shown = placed.length;
  let tiesAtCutoff = false;
  if (limit !== null && limit < placed.length) {
    shown = limit;
    const cutoff = (placed[limit - 1] as { rank: number }).rank;
    while (shown < placed.length && (placed[shown] as { rank: number }).rank === cutoff) shown += 1;
    tiesAtCutoff = shown > limit;
  }
  return { placed, shown, tiesAtCutoff };
}

// ───────── Slices ─────────

/** A slice value that names a declared period over finer rows ("2026-02" on daily rows). */
export interface PeriodSlice {
  field: FieldInfo;
  key: string;
  periods: PeriodInfo;
}

export type SliceOutcome =
  | { ok: true; slice: Slice; rows: number[]; fields: FieldInfo[]; periodSlices: PeriodSlice[] }
  | { ok: false; code: IssueCode; message: string; hint?: string };

/**
 * Apply equality filters. Every field must be filterable and every value must occur.
 * On the declared period field a value may also be a period key of the declared grain,
 * which selects the finer rows that fall in that period.
 */
export function resolveSlice(model: DataModel, raw: unknown): SliceOutcome {
  const rowCount = Math.max(0, model.rowCount);
  let rows = Array.from({ length: rowCount }, (_, index) => index);
  if (raw === undefined || raw === null) return { ok: true, slice: {}, rows, fields: [], periodSlices: [] };
  if (!isRecord(raw)) {
    return { ok: false, code: 'invalid-request', message: 'The slice must be a set of field and value pairs.' };
  }
  const entries: [string, string][] = [];
  for (const [name, value] of Object.entries(raw)) {
    if (typeof value !== 'string') {
      return { ok: false, code: 'invalid-request', message: `The slice value for "${name}" must be text.` };
    }
    entries.push([name, value]);
  }
  const fields: FieldInfo[] = [];
  const periodSlices: PeriodSlice[] = [];
  for (const [name, value] of entries) {
    const field = getSliceField(model, name);
    if (!field) {
      return {
        ok: false,
        code: 'unknown-field',
        message: `"${name}" is not a field this view can be filtered by.`,
        hint: 'Filter by one of the time or category fields offered for this view.',
      };
    }
    fields.push(field);
    let keys: readonly (string | null)[] = field.keys;
    if (!field.keys.includes(value)) {
      const periods = periodsOn(model, field);
      const asPeriods =
        periods !== null && field.grain !== periods.grain && isValidPeriodKey(value, periods.grain)
          ? periodKeysOf(field, periods)
          : null;
      if (periods === null || asPeriods === null || !asPeriods.includes(value)) {
        return {
          ok: false,
          code: 'unknown-key',
          message: `"${value}" is not a ${field.label} value in this view.`,
          hint:
            field.kind === 'time'
              ? `Use one of the ${field.label} keys in this view, written like ${distinctKeys(field)[0] ?? 'the source'}.`
              : `Choose one of the ${field.label} values in this view.`,
        };
      }
      keys = asPeriods;
      periodSlices.push({ field, key: value, periods });
    }
    const match = keys;
    rows = rows.filter((row) => match[row] === value);
  }
  const slice: Slice = Object.fromEntries(entries);
  if (rows.length === 0 && entries.length > 0) {
    const described = entries.map(([name, value]) => `${name} = ${value}`).join(', ');
    return {
      ok: false,
      code: 'no-data',
      message: `No rows match ${described}.`,
      hint: 'Change one of the filters.',
    };
  }
  return { ok: true, slice, rows, fields, periodSlices };
}

type Sliced = Extract<SliceOutcome, { ok: true }>;

/**
 * Put a resolved slice in force on the frame and check what a period slice needs:
 * a period over finer rows is a sum, so the period must be complete and the measure
 * additive. A same-grain key of an undeclared-complete period is one observation as
 * supplied, and is noted as such. Returns the refusal, or null to go on.
 */
export function applySlice(frame: Frame, measure: MeasureInfo, sliced: Sliced): IssueResult | null {
  frame.filters = sliced.slice;
  for (const field of sliced.fields) {
    const asPeriod = sliced.periodSlices.find((item) => item.field.name === field.name);
    registerField(frame, field, asPeriod?.periods.grain);
  }
  const incomplete = sliced.periodSlices.filter((item) => !item.periods.complete.has(item.key));
  const [first] = incomplete;
  if (first) {
    const keys = incomplete.map((item) => item.key);
    return issue(frame, 'period-incomplete', `${isOrAre(keys)} not declared complete, so ${keys.length === 1 ? 'its' : 'their'} values are not added into a ${grainNoun(first.periods.grain, 1)} total.`, {
      hint: `Choose a complete ${grainNoun(first.periods.grain, 1)} or one observed ${first.field.label}.`,
      incomplete: keys,
    });
  }
  const [period] = sliced.periodSlices;
  if (period && !measure.additive) {
    const message = measure.balance
      ? `${measure.label} is a balance, and a balance is not added across the dates in ${period.key}.`
      : `${whyNotAdded(measure)}, so its values within ${period.key} are not combined.`;
    return issue(frame, 'ambiguous-selection', message, { hint: `Choose one observed ${period.field.label}.` });
  }
  for (const field of sliced.fields) {
    const periods = periodsOn(frame.model, field);
    const key = own(sliced.slice, field.name);
    if (!periods || key === undefined || field.grain !== periods.grain || periods.complete.has(key)) continue;
    frame.notes.push(`${key} is not declared complete, so its values may still change.`);
  }
  return null;
}

/**
 * True when the slice fixes one host-attested complete period on the declared period
 * field: a period key over finer rows, or a same-grain key listed as complete. Inside
 * it the rows of a flow may be added.
 */
export function withinCompletePeriod(model: DataModel, sliced: Sliced): boolean {
  if (sliced.periodSlices.length > 0) return true;
  return sliced.fields.some((field) => {
    const declared = periodsOn(model, field);
    const key = own(sliced.slice, field.name);
    return declared !== null && field.grain === declared.grain && key !== undefined && declared.complete.has(key);
  });
}

/**
 * A slice without the field that is itself being compared or ranked. Fixing that field
 * as well would leave nothing to compare, so the choice of axis or grouping wins.
 */
export function sliceWithout(raw: unknown, name: string): { slice: unknown; dropped: boolean } {
  if (!isRecord(raw) || own(raw, name) === undefined) return { slice: raw, dropped: false };
  return { slice: Object.fromEntries(Object.entries(raw).filter(([key]) => key !== name)), dropped: true };
}

/** The slice as given, when it has the right shape; used to echo a request that failed. */
export function echoSlice(raw: unknown): Slice {
  if (!isRecord(raw)) return {};
  const entries = Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
  return Object.fromEntries(entries);
}

/** Time keys the slice fixes: the observation a ranked or summarized value belongs to. */
export function fixedObservations(model: DataModel, slice: Slice): string[] {
  const keys: string[] = [];
  for (const [name, value] of Object.entries(slice)) {
    if (getSliceField(model, name)?.kind === 'time') keys.push(value);
  }
  return keys;
}

/** Names a slice for a message: its values, or the fallback when nothing is filtered. */
export function sliceLabel(slice: Slice, fallback: string): string {
  const values = Object.values(slice);
  return values.length > 0 ? values.join(KEY_SEPARATOR) : fallback;
}

// ───────── Versions of the same figures ─────────

/** Values of a dimension named in a message before the rest are counted. */
const NAMED_VERSIONS = 5;

/**
 * Dimensions the host declared `additive: false`: Budget and Actual, scenarios, plan
 * versions. Their values are versions of the same figures, so no figure Lens states may
 * be a sum across more than one of them.
 */
export function versionFields(model: DataModel): FieldInfo[] {
  return listSliceFields(model).filter(
    (field) => field.kind === 'category' && own(model.fields, field.name)?.additive === false,
  );
}

/** "Budget and Actual", or the first few and a count. */
export function namedVersions(values: readonly string[]): string {
  return values.length <= NAMED_VERSIONS
    ? listOf(values)
    : `${values.slice(0, NAMED_VERSIONS).join(', ')} and ${values.length - NAMED_VERSIONS} more`;
}

/**
 * Refuse a request that would read more than one version of the same figures.
 *
 * `rows` are the rows the request reads. `apart` names the fields that already keep the
 * versions apart: the `by` of a ranking, the axis of a comparison or of a ranking by
 * change. (A slice entry holds the dimension to one value, so its rows carry only one.)
 * A row with no version at all cannot be told from either, so it counts as another.
 */
export function versionsIssue(
  frame: Frame,
  measure: MeasureInfo,
  rows: Iterable<number>,
  apart: ReadonlySet<string>,
  remedy?: (field: FieldInfo, values: readonly string[]) => string,
): IssueResult | null {
  const read = [...rows];
  for (const field of versionFields(frame.model)) {
    if (apart.has(field.name)) continue;
    const present = distinctKeys(field, read);
    const blank = read.some((row) => field.keys[row] === null || field.keys[row] === undefined);
    if (present.length + (blank ? 1 : 0) < 2) continue;
    const values = distinctKeys(field);
    const what =
      values.length >= 2
        ? `${namedVersions(values)} are versions of the same ${measure.label}, so they are not added together.`
        : `The ${field.label} values are versions of the same ${measure.label}, so they are not added together.`;
    const next = remedy
      ? remedy(field, values)
      : `Choose one ${field.label}, or compare ${values.length === 2 ? 'the two' : 'two of them'}.`;
    return issue(frame, 'not-additive', `${what} ${next}`, {
      dimension: { field: field.name, label: field.label, values },
    });
  }
  return null;
}

// ───────── Adding rows ─────────

/** A unique declared row key, or a declared partition of this measure: what makes a total safe from double counting. */
export function definedGrouping(model: DataModel, measure: MeasureInfo): boolean {
  const partition = model.dataset.partition;
  return (partition !== undefined && partition.measure === measure.name) || model.rowKey?.unique === true;
}

export interface AddingVerdict {
  /** True when the several rows on a side may be added into one value. */
  adds: boolean;
  /** When they may not: the field to choose so that each side is one value, if there is one. */
  choose: FieldInfo | null;
  /** When they may not: why, or what a developer could declare. Starts with a space, or is empty. */
  why: string;
}

/**
 * May the rows on each side of a comparison be added? (Keys that name a period over
 * finer rows are decided before this: they always need a flow.)
 *
 *   along time         a flow, on a declared period axis whose keys are complete periods,
 *                      or inside a complete period fixed by the slice;
 *                      a balance, when each side sits on one date.
 *   across categories  a flow inside a complete period fixed by the slice; or a flow or a
 *                      balance with a defined grouping (unique row key or partition) when
 *                      one observation is in play: no time field, or every one at one key.
 *
 * A rate and a measure that is not declared additive are never added.
 */
export function addingVerdict(input: {
  model: DataModel;
  measure: MeasureInfo;
  axis: FieldInfo;
  periods: PeriodInfo | null;
  asPeriods: boolean;
  withinPeriod: boolean;
  /** The row sets that would each become one value. */
  sides: readonly (readonly number[])[];
  /** Fields that already tell the sides apart or are fixed: never offered as the thing to choose. */
  apart: ReadonlySet<string>;
}): AddingVerdict {
  const { model, measure, axis, periods, asPeriods, withinPeriod, sides, apart } = input;
  const yes: AddingVerdict = { adds: true, choose: null, why: '' };
  const pick = (): FieldInfo | null => varyingField(model, sides, apart, 'category');
  if (measure.isRate) return { adds: false, choose: pick(), why: ` ${whyNotAdded(measure)}.` };

  if (axis.kind === 'time') {
    const withinSide = sides.map((rows) => spreadOverTime(model, rows, new Set<string>([axis.name]))).find((item) => item !== null) ?? null;
    if (measure.additive && (asPeriods || withinPeriod)) return yes;
    if (measure.balance) {
      return withinSide === null ? yes : { adds: false, choose: withinSide.field, why: ` ${whyNotAdded(measure)}.` };
    }
    let why = '';
    if (!measure.additive) {
      why = ` To compare totals instead, a developer can declare aggregation: 'sum' on "${measure.name}" and complete periods on "${axis.name}".`;
    } else if (periods === null) {
      why = ` To compare totals instead, a developer can declare complete periods on "${axis.name}".`;
    }
    return { adds: false, choose: pick(), why };
  }

  if (!measure.additive && !measure.balance) return { adds: false, choose: pick(), why: '' };
  if (measure.additive && withinPeriod) return yes;
  const dates = spreadOverTime(model, sides.flat(), new Set<string>());
  if (dates !== null) {
    // Several dates in play: totals of two categories are compared at one of them.
    const why = measure.balance ? ` ${whyNotAdded(measure)}.` : '';
    return { adds: false, choose: dates.field, why };
  }
  if (definedGrouping(model, measure)) return yes;
  return {
    adds: false,
    choose: pick(),
    why: ` To compare totals instead, a developer can declare a unique rowKey, or a partition of "${measure.name}", so that no value is counted twice.`,
  };
}

/**
 * Control totals that the supplied groups do not match, for the periods a ranking over
 * the partition reads whole. A ranking states no total, so it is not blocked, but the
 * viewer is told that the groups do not reconcile.
 */
export function unreconciledPeriods(model: DataModel, measure: MeasureInfo, by: FieldInfo, used: readonly number[]): ControlCheck[] {
  if (model.dataset.partition?.field !== by.name) return [];
  const context = controlContext(model, measure);
  if (!context) return [];
  const byPeriod = new Map<string, number[]>();
  for (const row of used) {
    const period = context.periodOfRow[row];
    if (period === null || period === undefined || own(context.totals, period) === undefined) continue;
    const rows = byPeriod.get(period);
    if (rows) rows.push(row);
    else byPeriod.set(period, [row]);
  }
  const failed: ControlCheck[] = [];
  for (const [period, rows] of [...byPeriod].sort((a, b) => compareLabels(a[0], b[0]))) {
    const computed = sumRows(measure.column, rows);
    if (computed === null) continue;
    const check = controlCheck(context, period, rows, computed);
    if (check !== null && check !== 'unreadable' && !check.matches) failed.push(check);
  }
  return failed;
}

/** The caveat a ranking carries for each period whose groups do not add up to its control total. */
export function unreconciledNotes(checks: readonly ControlCheck[], by: FieldInfo): string[] {
  return checks.map(
    (check) =>
      `The supplied ${by.label} groups add up to ${check.computed} for ${check.period}, but the control total is ${check.declared}: a gap of ${check.residual}. One or more groups may be incomplete, so this ranking may not show the whole picture.`,
  );
}

// ───────── Two keys on an axis ─────────

export interface Pair {
  prior: string;
  current: string;
  /** `period` when the keys name declared periods over finer rows (months over daily rows). */
  kind: 'observation' | 'period';
  periods: PeriodInfo | null;
  /** True when both keys are periods of the declared grain, which are then both complete. */
  asPeriods: boolean;
  /** Per row, the key that is matched against `prior` and `current`. */
  matchKeys: readonly (string | null)[];
  /** The grain of the two keys. */
  grain?: TimeGrain;
  /** Set when the keys are declared periods: named on any later refusal. */
  period?: FieldOption & { grain: 'day' | 'month'; timeZone?: string };
}

/**
 * Resolve the two keys of a comparison on an axis.
 *
 * A key is an observation when it occurs in the column; on a declared period axis with
 * finer rows it may instead name a period. Time keys are put in chronological order
 * (`reorder` is told, and a note says so). With periods declared on the axis, a key of
 * the period grain is a period, and a period the host has not listed as complete is
 * incomplete: its figure may still move, so it is refused before anything else. Keys
 * finer than the period grain stay point-to-point observations.
 */
export function resolvePair(
  frame: Frame,
  axis: FieldInfo,
  priorIn: string,
  currentIn: string,
  reorder: (prior: string, current: string) => void,
): Pair | IssueResult {
  const { model } = frame;
  if (priorIn === currentIn) {
    return issue(frame, 'invalid-request', `Both sides are ${priorIn}. Choose two different ${axis.label} values.`);
  }
  const periods = periodsOn(model, axis);
  const finer = periods !== null && axis.grain !== periods.grain;
  const periodKeys = periods !== null && finer ? periodKeysOf(axis, periods) : null;
  const observed = new Set(distinctKeys(axis));
  const observedPeriods = new Set<string>();
  if (periodKeys) for (const key of periodKeys) if (key !== null) observedPeriods.add(key);
  const kindOf = (key: string): 'observation' | 'period' | null =>
    observed.has(key) ? 'observation' : observedPeriods.has(key) ? 'period' : null;

  for (const key of [priorIn, currentIn]) {
    if (kindOf(key) === null) {
      return issue(frame, 'unknown-key', `"${key}" is not a ${axis.label} value in this view.`, {
        hint:
          axis.kind === 'time'
            ? `Use one of the ${axis.label} keys in this view, written like ${distinctKeys(axis)[0] ?? 'the source'}.`
            : `Choose one of the ${axis.label} values in this view.`,
      });
    }
  }
  const kind = kindOf(priorIn) as 'observation' | 'period';
  if (kind !== kindOf(currentIn)) {
    return issue(frame, 'invalid-request', `${priorIn} and ${currentIn} are not the same kind of ${axis.label} value: one is a period and the other a single observation.`, {
      hint: 'Choose two periods or two observed values.',
    });
  }

  let prior = priorIn;
  let current = currentIn;
  if (axis.kind === 'time' && compareLabels(prior, current) > 0) {
    [prior, current] = [current, prior];
    reorder(prior, current);
    frame.notes.push(`The two sides were put in chronological order: ${prior} to ${current}.`);
  }
  if (kind === 'period' && periods) registerField(frame, axis, periods.grain);

  const asPeriods = periods !== null && (kind === 'period' || !finer);
  const pair: Pair = {
    prior,
    current,
    kind,
    periods,
    asPeriods,
    matchKeys: kind === 'period' && periodKeys ? periodKeys : axis.keys,
  };
  const grain = kind === 'period' && periods ? periods.grain : axis.grain;
  if (grain !== undefined) pair.grain = grain;
  if (periods !== null && asPeriods) {
    pair.period = periodOption(axis, periods);
    const incomplete = [prior, current].filter((key) => !periods.complete.has(key));
    if (incomplete.length > 0) {
      return issue(frame, 'period-incomplete', `${isOrAre(incomplete)} not declared complete, so ${incomplete.length === 1 ? 'it' : 'they'} cannot be compared as ${incomplete.length === 1 ? `a whole ${grainNoun(periods.grain, 1)}` : `whole ${grainNoun(periods.grain)}`}.`, {
        hint: finer
          ? `Choose two complete ${grainNoun(periods.grain)} or two observed ${axis.label} values. A developer adds a period to periods.complete once its data is final.`
          : `Choose two complete ${grainNoun(periods.grain)}. A developer adds a period to periods.complete once its data is final.`,
        incomplete,
        period: pair.period,
      });
    }
  }
  return pair;
}

/** Narrows the outcome of `resolvePair`. */
export const isIssue = (value: Pair | IssueResult): value is IssueResult => 'status' in value;

// ───────── Guards that make a tool refuse ─────────

/**
 * A declared row key that does not identify each row once. Nothing that matches or adds
 * rows may run: a repeated row would be counted twice.
 */
export function duplicateKeyIssue(frame: Frame): IssueResult | null {
  const key = frame.model.rowKey;
  if (!key || key.unique) return null;
  return issue(frame, 'not-eligible', DUPLICATE_KEY_REASON, { hint: duplicateKeyHint(frame.model) });
}

export function duplicateKeyHint(model: DataModel): string {
  const names = (model.rowKey?.fields ?? []).map((name) => `"${name}"`);
  return `Supply one row per ${listOf(names)}, or correct rowKey. The diagnostics name the repeated rows.`;
}

/**
 * The "series" field of a chart the host has not described. Its series may be different
 * metrics (Revenue beside Margin %), so values from more than one series never go into
 * one figure: every summary, every side of a comparison and every ranked group reads one
 * series. (Comparing or ranking the series themselves stays the viewer's explicit choice.)
 * A declaration of the field, or a partition on it, says the series are groups of one metric.
 */
export function unmappedSeries(model: DataModel): FieldInfo | null {
  if (model.origin !== 'chart') return null;
  if (own(model.dataset.fields, 'series') !== undefined || model.dataset.partition?.field === 'series') return null;
  const field = getSliceField(model, 'series');
  return field && field.kind === 'category' ? field : null;
}

/**
 * Refuse when the rows about to be used come from more than one unmapped series.
 * `apart` holds the fields that already keep the series apart (the slice, the axis, the grouping).
 */
export function seriesIssue(frame: Frame, rows: Iterable<number>, apart: ReadonlySet<string>): IssueResult | null {
  const series = unmappedSeries(frame.model);
  if (!series || apart.has(series.name) || distinctKeys(series, rows).length < 2) return null;
  return issue(frame, 'ambiguous-selection', `This chart has more than one ${series.label}, and nothing says they measure the same thing, so their values are not put together.`, {
    hint: `Choose one ${series.label} (field "${series.name}"). If the series are groups of one metric, a developer can declare the "${series.name}" field for this chart.`,
  });
}

// ───────── Currency ─────────

export type CurrencyOutcome =
  | { ok: true; metric: MetricRef }
  | { ok: false; code: IssueCode; status: IssueResult['status']; message: string; hint: string };

const ISO_CURRENCY = /^[A-Z]{3}$/;

/**
 * With a currency field (declared for the measure, or the one currency column the
 * profiler recognized), every contributing row must carry the same code. A declared
 * code must also agree with a declared currency unit, and a row with a value and no
 * code cannot be verified, so it fails too.
 */
export function checkCurrency(model: DataModel, measure: MeasureInfo, rows: Iterable<number>): CurrencyOutcome {
  const name = measure.currencyField;
  if (name === null) return { ok: true, metric: measure.metric };
  const column = own(model.columns, name);
  if (!column || column.kind !== 'dimension') {
    if (!measure.currencyDeclared) return { ok: true, metric: measure.metric };
    return {
      ok: false,
      code: 'not-eligible',
      status: 'ineligible',
      message: `The currency of ${measure.label} cannot be verified because the currency field "${name}" is not usable in this view.`,
      hint: `Supply "${name}" with one currency code per row, or remove currencyField from "${measure.name}".`,
    };
  }
  const codes = new Set<string>();
  let unlabelled = 0;
  for (const row of rows) {
    const value = measure.column.values[row];
    if (value === null || value === undefined) continue;
    const code = column.values[row];
    if (code === null || code === undefined || code.trim() === '') unlabelled += 1;
    else codes.add(code.trim().toUpperCase());
  }
  const hint = `Filter "${name}" to one currency, or supply values converted to a common currency.`;
  if (codes.size > 1) {
    const listed = [...codes].sort(compareLabels);
    return {
      ok: false,
      code: 'mixed-currency',
      status: 'needs-input',
      message: `${measure.label} values here are in more than one currency (${listOf(listed)}), so they are not compared or added.`,
      hint,
    };
  }
  if (unlabelled > 0 && (measure.currencyDeclared || codes.size > 0)) {
    return {
      ok: false,
      code: 'mixed-currency',
      status: 'needs-input',
      message: `${plural(unlabelled, `${measure.label} value has`, `${measure.label} values have`)} no currency code in "${name}", so a single currency cannot be confirmed.`,
      hint: `Supply a currency code in "${name}" for every value.`,
    };
  }
  const [code] = [...codes];
  if (code === undefined || !measure.currencyDeclared) return { ok: true, metric: measure.metric };
  const declared = measure.metric.currency;
  if (declared !== null && declared.toUpperCase() !== code) {
    return {
      ok: false,
      code: 'mixed-currency',
      status: 'blocked',
      message: `${measure.label} is declared in ${declared}, but its rows carry the currency code ${code}.`,
      hint: `Correct the unit declared for "${measure.name}" or the codes in "${name}".`,
    };
  }
  if (measure.metric.unit === null) {
    return { ok: true, metric: { ...measure.metric, unit: code, currency: ISO_CURRENCY.test(code) ? code : null } };
  }
  return { ok: true, metric: measure.metric };
}

// ───────── Matching: are two sets of rows the same thing? ─────────

/**
 * The fields that must agree between two sides for them to be about the same thing,
 * apart from one field (the axis of a comparison, the period of a breakdown).
 *
 * A unique declared row key that contains the field is the host's own answer: the rest
 * of the key. Without one:
 *   along time       every visible dimension must agree: the same entity at two times.
 *                    Other time fields are not asked to agree; time is what differs.
 *   across categories the time must agree: two categories read at one observation.
 *                    With one row a side their other dimensions may differ, because
 *                    they describe the categories themselves (a country's currency, a
 *                    product's family). When rows are added on each side (`adding`), the
 *                    finer combinations must match too: every other visible dimension.
 *   across versions  Budget and Actual are two readings of the same thing, as two dates
 *                    are: every other visible field must agree, time included.
 * The measure's currency field is left to the currency rule.
 */
export function identityFields(
  model: DataModel,
  measure: MeasureInfo,
  apart: FieldInfo,
  fixed: ReadonlySet<string>,
  adding = false,
): FieldInfo[] {
  const skip = (name: string): boolean => name === apart.name || fixed.has(name) || name === measure.currencyField;
  const key = model.rowKey;
  if (key && key.unique && key.fields.includes(apart.name)) {
    const fields = key.fields.filter((name) => name !== apart.name).map((name) => getSliceField(model, name));
    if (fields.every((field) => field !== null)) return (fields as FieldInfo[]).filter((field) => !skip(field.name));
  }
  const acrossVersions = own(model.fields, apart.name)?.additive === false;
  return listSliceFields(model).filter((field) => {
    if (skip(field.name)) return false;
    if (apart.kind === 'time') return field.kind === 'category';
    return field.kind === 'time' || adding || acrossVersions;
  });
}

/** A row's identity as a label, for messages: "2026-03, West". Never match rows by it: use identityKey. */
export const identityOf = (fields: readonly FieldInfo[], row: number): string =>
  fields.map((field) => field.keys[row] ?? '').join(KEY_SEPARATOR);

/** A row's identity for matching rows across groups or sides. Never shown: use identityOf for the label. */
export const identityKey = (fields: readonly FieldInfo[], row: number): string =>
  fields.map((field) => field.keys[row] ?? '').join(MATCH_SEPARATOR);

/**
 * Entities present on one side and absent on the other. Each is reported against the
 * side it is missing from: a group with no row there is unknown, never zero.
 */
export function unmatched(
  identity: readonly FieldInfo[],
  a: { key: string; rows: readonly number[] },
  b: { key: string; rows: readonly number[] },
): Missing[] {
  if (identity.length === 0) return [];
  const labels = new Map<string, string>();
  const keysOf = (rows: readonly number[]): Set<string> =>
    new Set(
      rows.map((row) => {
        const key = identityKey(identity, row);
        if (!labels.has(key)) labels.set(key, identityOf(identity, row));
        return key;
      }),
    );
  const inA = keysOf(a.rows);
  const inB = keysOf(b.rows);
  const missing: Missing[] = [];
  for (const key of inA) if (!inB.has(key)) missing.push({ group: labels.get(key) as string, period: b.key });
  for (const key of inB) if (!inA.has(key)) missing.push({ group: labels.get(key) as string, period: a.key });
  return missing;
}

// ───────── Control totals ─────────

export interface ControlContext {
  time: FieldInfo;
  periods: PeriodInfo;
  /** The declared period each row falls in. */
  periodOfRow: (string | null)[];
  totals: Readonly<Record<string, string>>;
}

/** The host's independent period totals, when they are about this measure. */
export function controlContext(model: DataModel, measure: MeasureInfo): ControlContext | null {
  const partition = model.dataset.partition;
  const declared = model.dataset.periods;
  if (!partition || partition.measure !== measure.name || !isRecord(partition.controlTotals) || !declared) return null;
  const time = getTimeField(model, declared.field);
  const periods = time ? periodsOn(model, time) : null;
  if (!time || !periods) return null;
  return { time, periods, periodOfRow: periodKeysOf(time, periods), totals: partition.controlTotals };
}

/**
 * Check a total against the control total of its period. Only a total across the whole
 * partition can be checked: `rows` must be every row of the period. Returns null when
 * there is nothing to check, and 'unreadable' for a control total that is not a number.
 */
export function controlCheck(
  context: ControlContext,
  period: string,
  rows: readonly number[],
  computed: Decimal,
): ControlCheck | 'unreadable' | null {
  const stated = own(context.totals, period);
  if (stated === undefined) return null;
  let inPeriod = 0;
  for (const key of context.periodOfRow) if (key === period) inPeriod += 1;
  if (rows.length !== inPeriod || rows.some((row) => context.periodOfRow[row] !== period)) return null;
  const declared = Decimal.parse(stated);
  if (declared === null) return 'unreadable';
  const residual = declared.sub(computed);
  return {
    period,
    declared: declared.toString(),
    computed: computed.toString(),
    residual: residual.toString(),
    matches: residual.isZero(),
  };
}

// ───────── Labelling one source row ─────────

/** Fields that tell one observation from another, for labelling a single source row. */
export function identifyingFields(model: DataModel): FieldInfo[] {
  const declared = model.rowKey?.fields ?? [];
  const keyed = declared.map((name) => getSliceField(model, name));
  if (keyed.length > 0 && keyed.every((field) => field !== null)) return keyed as FieldInfo[];
  return listSliceFields(model);
}

/** One row's identifying values, leaving out the fields the slice already fixes. */
export function rowIdentity(fields: readonly FieldInfo[], row: number, exclude: ReadonlySet<string>): { field: FieldInfo; value: string }[] {
  const parts: { field: FieldInfo; value: string }[] = [];
  for (const field of fields) {
    if (exclude.has(field.name)) continue;
    const value = field.keys[row];
    if (value !== null && value !== undefined) parts.push({ field, value });
  }
  return parts;
}
