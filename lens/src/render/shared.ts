/**
 * Pieces every tool renderer uses: one consistent way to print a metric within an answer,
 * time and category labels, scope lines, arithmetic expressions and evidence rows.
 */
import type {
  DecimalString,
  Direction,
  EvidenceRow,
  EvidenceTable,
  MetricRef,
  Operand,
  RelativeChange,
  RenderedSentence,
  ResultField,
  ScopeLine,
  Slice,
  SourceRef,
  TimeGrain,
  WorkStep,
} from '../types';
import { Decimal } from '../core/decimal';
import { isValidPeriodKey, yearOf } from '../core/time';
import type { LensFormatter, UnitDisplay } from './format';
import { EM_DASH, MINUS } from './format';
import { capitalize, joinList, sentenceCase } from './words';

/** What a result says about its fields: how each is named, and which of them hold dates. */
export interface FieldBook {
  /** The field's label, or a readable form of its id when the result does not name it. */
  label(field: string): string;
  /**
   * The grain of `value` when the result says the field holds time keys. null for a category
   * and for a field the result says nothing about: a value is never a date by its looks.
   */
  grain(field: string, value: string): TimeGrain | null;
}

export interface Env {
  f: LensFormatter;
  origin: 'rows' | 'chart';
  /**
   * True when the metric is a balance: a stock measured at a point in time. Its figures
   * are worded as what stood at each observation ("at the end of March"), never as what
   * happened during a period, and an increase "rose" where a flow "grew".
   */
  balance: boolean;
  fields: FieldBook;
  /**
   * Every key this answer has shown as a date, with its grain. A result note that names
   * one of these keys shows it the same way.
   */
  dates: Map<string, TimeGrain>;
}

/** What a tool renderer returns. The headline and the brief are derived from it. */
export interface Parts {
  sentences: RenderedSentence[];
  scope: ScopeLine[];
  work: WorkStep[];
  operands: EvidenceTable;
  notes: string[];
  /**
   * True for a note of the result that these parts already say in their own words, with
   * the figures formatted: it is left out so the caveat is not stated twice.
   */
  supersedes?: (note: string) => boolean;
}

// ─── Decimal strings ────────────────────────────────────────────────────────

/** The magnitude of a value, for sentences where the verb carries the direction. */
export function absolute(value: DecimalString): DecimalString {
  const parsed = Decimal.fromCanonical(value);
  return parsed ? parsed.abs().toString() : value.replace(/^-/, '');
}

export function isNegative(value: DecimalString): boolean {
  return Decimal.fromCanonical(value)?.isNegative() ?? value.startsWith('-');
}

export function isZero(value: DecimalString): boolean {
  return Decimal.fromCanonical(value)?.isZero() ?? false;
}

export function sameValue(a: DecimalString, b: DecimalString): boolean {
  const x = Decimal.fromCanonical(a);
  const y = Decimal.fromCanonical(b);
  return x && y ? x.eq(y) : a === b;
}

// ─── One metric, printed one way ────────────────────────────────────────────

export function metricName(metric: MetricRef): string {
  return metric.label.trim() || sentenceCase(metric.field) || 'Value';
}

/** True when saying the unit after the metric name would repeat it: "Tickets … 7 tickets". */
function unitRepeatsLabel(metric: MetricRef): boolean {
  const unit = metric.unit?.trim().toLowerCase() ?? '';
  if (unit.length === 0) return false;
  return metricName(metric).toLowerCase().split(/[^\p{L}\p{N}]+/u).includes(unit);
}

/** The metric with its unit, for scope lines and column headers: "Revenue (USD)". */
export function metricWithUnit(f: LensFormatter, metric: MetricRef, whenUnknown = ''): string {
  const name = metricName(metric);
  const kind = f.unitKind(metric);
  if (kind === 'rate') return `${name} (%)`;
  if (kind === 'none') return whenUnknown ? `${name} (${whenUnknown})` : name;
  if (unitRepeatsLabel(metric)) return name;
  return `${name} (${metric.currency ?? metric.unit?.trim() ?? ''})`;
}

/**
 * Every value of one metric in one answer is printed through this, at one number of
 * fraction digits, so "2.0%" and "2.5%" line up and an amount never changes precision
 * between the sentence and the arithmetic.
 */
export interface MetricText {
  /** True when amounts lead with a currency sign: "fell $15,000", not "fell by 7". */
  prefixed: boolean;
  /** "is" or "are" after an amount: "$5,000 is unaccounted for", "312 hours are unaccounted for". */
  verb(value: DecimalString): 'is' | 'are';
  /** A value with its unit: "$120,000", "42 tickets", "2.5%". */
  value(value: DecimalString): string;
  /** A value for a table cell or an expression: no unit word. */
  compact(value: DecimalString): string;
  /** The bare number. */
  bare(value: DecimalString): string;
  /** A value inside a sentence about this metric: the unit word is dropped when the name already says it. */
  spoken(value: DecimalString): string;
  /** A signed difference with its unit: "−$15,000", "+7 tickets", "+0.5 percentage points". */
  delta(value: DecimalString): string;
  /** An unsigned difference with its unit, for "$5,000 is unaccounted for". */
  gap(value: DecimalString): string;
  /** The size of a difference inside a sentence, without a sign: the verb carries the direction. */
  spokenDelta(value: DecimalString): string;
}

export function metricText(f: LensFormatter, metric: MetricRef, values: readonly DecimalString[]): MetricText {
  const fractionDigits = f.digitsFor(metric, values);
  const kind = f.unitKind(metric);
  const spokenUnit: UnitDisplay = kind === 'word' && unitRepeatsLabel(metric) ? 'compact' : 'full';
  return {
    prefixed: kind === 'currency' || kind === 'symbol',
    // A sum of money or a bare number is one amount; a count of named things is plural unless it is one.
    verb: (value) => (kind === 'word' && !sameValue(absolute(value), '1') ? 'are' : 'is'),
    value: (value) => f.measure(value, metric, { fractionDigits }),
    compact: (value) => f.measure(value, metric, { fractionDigits, unit: 'compact' }),
    bare: (value) => f.number(value, { fractionDigits }),
    spoken: (value) => f.measure(value, metric, { fractionDigits, unit: spokenUnit }),
    delta: (value) => f.change(value, metric, { fractionDigits, signed: true }),
    gap: (value) => f.change(absolute(value), metric, { fractionDigits }),
    spokenDelta: (value) => f.change(absolute(value), metric, { fractionDigits, unit: spokenUnit }),
  };
}

/** The verb for a movement: a flow "grew", a balance "rose"; both "fell". */
export function movementVerb(env: Env, direction: Direction): string {
  return direction === 'down' ? 'fell' : env.balance ? 'rose' : 'grew';
}

/** "fell $15,000", "grew by 7", "rose $60,000". Only for a direction that moved. */
export function moved(env: Env, direction: Direction, amount: string, prefixed: boolean): string {
  return `${movementVerb(env, direction)} ${prefixed ? '' : 'by '}${amount}`;
}

// ─── Time keys and category labels ──────────────────────────────────────────

const RE_MONTH_KEY = /^\d{4}-\d{2}$/;
const RE_DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const RE_INSTANT_KEY = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * The grain of a canonical time key, read from its shape. Only for a key already known to
 * be a time key (a time axis, a declared period, a field the result marks as time) whose
 * grain was not stated. It never decides whether a value is a date.
 */
export function keyGrain(key: string): TimeGrain | null {
  if (RE_MONTH_KEY.test(key)) return isValidPeriodKey(key, 'month') ? 'month' : null;
  if (RE_DAY_KEY.test(key)) return isValidPeriodKey(key, 'day') ? 'day' : null;
  if (RE_INSTANT_KEY.test(key)) return Number.isNaN(Date.parse(key)) ? null : 'instant';
  return null;
}

/** True for a value that has the shape of a time key, whatever its field is. */
function looksLikeTimeKey(value: string): boolean {
  return RE_MONTH_KEY.test(value) || RE_DAY_KEY.test(value) || RE_INSTANT_KEY.test(value);
}

export function categoryLabel(label: string): string {
  return label.trim().length > 0 ? label : '(blank)';
}

/**
 * The fields a result describes. `own` are the ones its typed shape carries (a compare
 * axis, a contribution period and partition, the field a ranking is by); `declared` is
 * `result.fields`, which covers filters and operand identities. Held in a Map, so a field
 * called "constructor" is just a field.
 */
export function fieldBook(declared: unknown, own: readonly (readonly [string, ResultField])[]): FieldBook {
  const known = new Map<string, ResultField>();
  const add = (name: string, field: unknown): void => {
    if (typeof field !== 'object' || field === null) return;
    const { label, kind, grain } = field as Partial<ResultField>;
    if (kind !== 'time' && kind !== 'category') return;
    known.set(name, { label: typeof label === 'string' ? label : '', kind, ...(grain ? { grain } : {}) });
  };
  for (const [name, field] of own) add(name, field);
  if (typeof declared === 'object' && declared !== null) {
    for (const [name, field] of Object.entries(declared)) add(name, field);
  }
  return {
    label: (field) => known.get(field)?.label.trim() || sentenceCase(field),
    grain: (field, value) => {
      const entry = known.get(field);
      if (entry?.kind !== 'time') return null;
      // A time field's stated grain wins; a value that is not a key at all stays as written.
      const shape = keyGrain(value);
      return shape === null ? null : (entry.grain ?? shape);
    },
  };
}

/** A time key as a date. The answer remembers it, so notes can show the same key the same way. */
export function showDate(env: Env, key: string, grain: TimeGrain, style: 'bare' | 'long' | 'short' = 'long'): string {
  env.dates.set(key, grain);
  return env.f.timeKey(key, grain, style);
}

/** One value of a field: a date when the result says the field holds dates, otherwise as written. */
export function showValue(env: Env, field: string, value: string, style: 'bare' | 'long' | 'short' = 'long'): string {
  const grain = env.fields.grain(field, value);
  return grain ? showDate(env, value, grain, style) : categoryLabel(value);
}

/** How an observation made of several field values is written: "March 2026 · West". */
const KEY_SEPARATOR = ' · ';

/**
 * Where an operand sits. With an identity each part is shown by its own field; without
 * one the key is shown as written.
 */
export function operandLabel(env: Env, operand: Operand): string {
  const identity = Array.isArray(operand.identity) ? operand.identity : [];
  if (identity.length > 0) {
    return identity.map((part) => showValue(env, String(part.field), String(part.value))).join(KEY_SEPARATOR);
  }
  return operand.key;
}

/** A canonical month or day key standing on its own in running text, with the character before it. */
const RE_KEY_IN_TEXT = /(^|[^\w-])(\d{4}-\d{2}(?:-\d{2})?)(?![\w-])/g;

/**
 * Result notes are written without a locale, so they name periods by their canonical keys
 * ("2026-02 and 2026-04 are not consecutive months."). A key the answer itself has shown
 * as a date is shown the same way in a note. Any other value that merely looks like a
 * date, and anything in quotation marks, is left as written.
 */
export function localizeKeys(env: Env, text: string): string {
  return text.replace(RE_KEY_IN_TEXT, (match: string, before: string, key: string) => {
    if (before === '"' || before === "'" || before === '\u201c') return match;
    const grain = env.dates.get(key);
    return grain ? `${before}${env.f.timeKey(key, grain, 'long')}` : match;
  });
}

export interface PairText {
  grain: TimeGrain | null;
  /** True for a balance observed by month: each side is what stood at the end of that month. */
  closing: boolean;
  /** As said in a sentence: without the year when both sides share one. */
  prior: string;
  current: string;
  /** With the year, for the evidence table and captions. */
  priorFull: string;
  currentFull: string;
  /**
   * The observation as a thing with a name: "February" for a flow, "end of February" for a
   * balance by month, "February 28" for a day, "West" for a category. Sentence style.
   */
  priorPoint: string;
  currentPoint: string;
  /** The same with the year: "February 2026", "end of February 2026". For lines of work and scope. */
  priorPointFull: string;
  currentPointFull: string;
  /** After a value: "in February", "at the end of February", "on February 28", "for West". */
  priorAt: string;
  currentAt: string;
  /** What the change runs between: "from February to March", "from the end of February to the end of March". */
  range: string;
}

/** Labels for the two sides of a comparison. Only a time axis makes them dates. */
export function describePair(
  env: Env,
  prior: string,
  current: string,
  axis: { kind: 'time' | 'category'; grain?: TimeGrain | null },
): PairText {
  let grain: TimeGrain | null = null;
  if (axis.kind === 'time') {
    const shape = keyGrain(prior);
    grain = axis.grain ?? (shape !== null && shape === keyGrain(current) ? shape : null);
  }
  if (grain === null) {
    const [priorLabel, currentLabel] = [categoryLabel(prior), categoryLabel(current)];
    return {
      grain,
      closing: false,
      prior: priorLabel,
      current: currentLabel,
      priorFull: priorLabel,
      currentFull: currentLabel,
      priorPoint: priorLabel,
      currentPoint: currentLabel,
      priorPointFull: priorLabel,
      currentPointFull: currentLabel,
      priorAt: `for ${priorLabel}`,
      currentAt: `for ${currentLabel}`,
      range: `from ${priorLabel} to ${currentLabel}`,
    };
  }
  const style = yearOf(prior) === yearOf(current) ? 'bare' : 'long';
  const sides = {
    prior: showDate(env, prior, grain, style),
    current: showDate(env, current, grain, style),
    priorFull: showDate(env, prior, grain, 'long'),
    currentFull: showDate(env, current, grain, 'long'),
  };
  // A balance keyed by month is the figure that stood when the month closed.
  const closing = env.balance && grain === 'month';
  const point = (label: string): string => (closing ? `end of ${label}` : label);
  const the = closing ? 'the ' : '';
  const at = closing ? 'at the ' : grain === 'month' ? 'in ' : 'on ';
  return {
    grain,
    closing,
    ...sides,
    priorPoint: point(sides.prior),
    currentPoint: point(sides.current),
    priorPointFull: point(sides.priorFull),
    currentPointFull: point(sides.currentFull),
    priorAt: `${at}${point(sides.prior)}`,
    currentAt: `${at}${point(sides.current)}`,
    range: `from ${the}${point(sides.prior)} to ${the}${point(sides.current)}`,
  };
}

/** The prior side's figure, named for a caveat: "the February value", "the total at the end of February". */
export function baseline(when: PairText, noun: 'value' | 'total'): string {
  return when.closing ? `the ${noun} at the ${when.priorPoint}` : `the ${when.prior} ${noun}`;
}

/** What was compared, for the scope line of a balance: "As of the end of February 2026 and the end of March 2026". */
export function asOfPair(when: PairText): string {
  const the = when.closing ? 'the ' : '';
  return `As of ${the}${when.priorPointFull} and ${the}${when.currentPointFull}`;
}

const UTC_NAMES = new Set(['utc', 'etc/utc', 'gmt', 'etc/gmt', 'universal', 'etc/universal', 'z']);

/**
 * ", America/New_York time" when periods were resolved in a zone other than UTC, for the
 * scope line that says what was compared. The contract does not carry the zone yet; this
 * reads `timeZone` from the result's period or axis for when it does, and says nothing
 * when it is not there.
 */
export function zoneNote(carrier: unknown): string {
  const zone = typeof carrier === 'object' && carrier !== null ? (carrier as { timeZone?: unknown }).timeZone : null;
  if (typeof zone !== 'string') return '';
  const name = zone.trim();
  return name.length === 0 || UTC_NAMES.has(name.toLowerCase()) ? '' : `, ${name} time`;
}

// ─── Scope ──────────────────────────────────────────────────────────────────

/** The filters in force, or what "no filters" means for this origin. */
export function sliceText(env: Env, filters: Slice): string {
  const entries = Object.entries(filters ?? {});
  if (entries.length === 0) return env.origin === 'chart' ? 'All plotted values' : 'All supplied rows';
  return entries
    .map(([field, value]) => `${env.fields.label(field)}: ${showValue(env, field, String(value))}`)
    .join('; ');
}

/**
 * True when a filter value says what it is without its field: "West" does; "true", "3"
 * and a release called "2024-06" do not.
 */
function speaksForItself(value: string): boolean {
  const text = value.trim();
  if (text.length === 0 || looksLikeTimeKey(text)) return false;
  if (/^(?:true|false|yes|no)$/i.test(text)) return false;
  return Decimal.fromCanonical(text) === null;
}

/**
 * The filters in force as words for the answer itself, so a filtered answer is never
 * read as being about the whole metric. Every filter is named exactly once:
 *
 *   one category value          "for West"
 *   a value of a time field     "in March 2026", "on March 9, 2026"; for a balance "at the end of March 2026"
 *   both                        "for West in March 2026"
 *   a value that needs its field, or several values
 *                               "where Active is true", "where Region is West and Segment is Enterprise"
 *
 * Empty when nothing is filtered.
 */
export function slicePhrase(env: Env, filters: Slice): string {
  const dates: string[] = [];
  const values: { field: string; value: string; plain: boolean }[] = [];
  for (const [field, raw] of Object.entries(filters ?? {})) {
    const value = String(raw);
    const grain = env.fields.grain(field, value);
    if (grain) {
      const label = showDate(env, value, grain, 'long');
      // A balance filtered to a month is what stood when that month closed.
      dates.push(env.balance && grain === 'month' ? `at the end of ${label}` : `${grain === 'month' ? 'in' : 'on'} ${label}`);
    } else {
      values.push({ field: env.fields.label(field), value: categoryLabel(value), plain: speaksForItself(value) });
    }
  }
  const [only] = values;
  // Two values side by side could be read as two groups added together, so each then names its field.
  const categories =
    values.length === 1 && only?.plain
      ? `for ${only.value}`
      : values.length > 0
        ? `where ${joinList(values.map((entry) => `${entry.field} is ${entry.value}`))}`
        : '';
  return [categories, joinList(dates)].filter((part) => part.length > 0).join(' ');
}

/**
 * The observations a slice fixes, named for "as of": "March 31, 2026", "the end of March 2026".
 * Empty when no filter is on a time field.
 */
export function sliceObservations(env: Env, filters: Slice): string[] {
  const out: string[] = [];
  for (const [field, raw] of Object.entries(filters ?? {})) {
    const value = String(raw);
    const grain = env.fields.grain(field, value);
    if (grain) out.push(`${grain === 'month' ? 'the end of ' : ''}${showDate(env, value, grain, 'long')}`);
  }
  return out;
}

/** A sentence that opens by naming the slice: "For West, there are …". Unchanged when nothing is filtered. */
export function withSliceLead(slice: string, sentence: string): string {
  return slice.length > 0 ? `${capitalize(slice)}, ${sentence}` : capitalize(sentence);
}

function refIdentity(ref: SourceRef): string {
  return ref.kind === 'row' ? `row:${ref.row}` : `point:${ref.seriesIndex}:${ref.categoryIndex}:${ref.row}`;
}

export function countSources(groups: readonly (readonly SourceRef[])[]): number {
  const seen = new Set<string>();
  for (const refs of groups) for (const ref of refs) seen.add(refIdentity(ref));
  return seen.size;
}

export function sourceLine(env: Env, count: number, revision: number): ScopeLine {
  const from = env.origin === 'chart' ? 'the chart' : 'the supplied rows';
  if (count === 0) return { label: 'Source values', value: `None used from ${from}, revision ${revision}` };
  const noun = count === 1 ? 'value' : 'values';
  return { label: 'Source values', value: `${env.f.count(count)} ${noun} from ${from}, revision ${revision}` };
}

// ─── Arithmetic, written out ────────────────────────────────────────────────

/** "a + b − c": a negative addend is written as a subtraction. */
export function sumExpression(values: readonly DecimalString[], format: (value: DecimalString) => string): string {
  return values
    .map((value, index) => {
      if (index === 0) return format(value);
      return isNegative(value) ? ` ${MINUS} ${format(absolute(value))}` : ` + ${format(value)}`;
    })
    .join('');
}

/** "a − b", with a negative subtrahend in parentheses. */
export function differenceExpression(
  minuend: DecimalString,
  subtrahend: DecimalString,
  format: (value: DecimalString) => string,
): string {
  const right = isNegative(subtrahend) ? `(${format(subtrahend)})` : format(subtrahend);
  return `${format(minuend)} ${MINUS} ${right}`;
}

/** The relative change as a fraction and as the percent the sentence shows. */
export function relativeStep(f: LensFormatter, m: MetricText, relative: RelativeChange): WorkStep {
  const fraction = Decimal.fromCanonical(relative.fraction)?.normalize().toString() ?? relative.fraction;
  const percent = Decimal.fromCanonical(relative.percent);
  // "≈" wherever the printed figure is not the exact one: a rounded quotient, or a percent cut to one decimal.
  const shownExactly = relative.exact && (percent ? percent.round(1).eq(percent) : true);
  const quotient = `${m.bare(relative.numerator)} / ${m.bare(relative.denominator)}`;
  return {
    label: 'Relative change',
    expression: `${quotient} ${relative.exact ? '=' : '≈'} ${f.number(fraction)}`,
    result: `${shownExactly ? '' : '≈ '}${f.percent(relative.percent, { signed: true })}`,
  };
}

/** declared − computed: positive means the supplied groups fall short of the control total. */
export function controlGap(residual: DecimalString, m: MetricText): string {
  return isNegative(residual) ? `${m.gap(residual)} over the control total` : `${m.gap(residual)} unaccounted for`;
}

/** Addends written out in one line of work. Beyond this the line says how many there are. */
export const LISTED_ADDENDS = 12;

/** An operand's value and, when the result lists them, the values added to make it. */
export function operandValues(operand: Operand): DecimalString[] {
  return [operand.value, ...(operand.addends ?? []).map((addend) => addend.value)];
}

/**
 * The values added to make an operand, when the result lists every one of them and they
 * fit on one line of work. null otherwise.
 */
export function listedAddends(operand: Operand): DecimalString[] | null {
  const addends = operand.addends ?? [];
  if (addends.length < 2 || addends.length > LISTED_ADDENDS || addends.length !== operand.sources.length) return null;
  return addends.map((addend) => addend.value);
}

/** How an operand was formed: its addends when they are listed, otherwise a count and its locators. */
export function operandExpression(f: LensFormatter, operand: Operand, format: (value: DecimalString) => string): string {
  const addends = listedAddends(operand);
  if (addends) return sumExpression(addends, format);
  const sources = sourceText(f, operand.sources);
  const count = operand.sources.length;
  return operand.aggregated ? `Sum of ${f.count(count)} ${count === 1 ? 'value' : 'values'} (${sources})` : sources;
}

// ─── Evidence ───────────────────────────────────────────────────────────────

/** Where an operand came from. More than three locators are counted, not listed. */
export function sourceText(f: LensFormatter, sources: readonly SourceRef[]): string {
  if (sources.length === 0) return EM_DASH;
  if (sources.length <= 3) return sources.map((ref) => f.sourceRef(ref)).join(', ');
  const [first] = sources;
  return first ? `${f.sourceRef(first)} and ${f.count(sources.length - 1)} more` : EM_DASH;
}

/** One evidence row. A value made of several source values has no single point to highlight. */
export function evidenceRow(
  f: LensFormatter,
  id: string,
  cells: Record<string, string>,
  sources: readonly SourceRef[],
): EvidenceRow {
  const [only] = sources;
  return { id, cells, source: sourceText(f, sources), ref: sources.length === 1 && only ? only : null };
}

/**
 * The evidence rows for one operand. When the result lists the values that were added,
 * each gets its own row with its own locator and point to highlight; otherwise the
 * operand is one row. `cells` builds a row's cells from the formatted value.
 */
export function operandRows(
  f: LensFormatter,
  id: string,
  operand: Operand,
  format: (value: DecimalString) => string,
  cells: (value: string) => Record<string, string>,
): EvidenceRow[] {
  const addends = operand.addends ?? [];
  if (addends.length < 2) return [evidenceRow(f, id, cells(format(operand.value)), operand.sources)];
  const rows: EvidenceRow[] = addends.map((addend, index) => ({
    id: `${id}:${index + 1}`,
    cells: cells(format(addend.value)),
    source: f.sourceRef(addend.source),
    ref: addend.source,
  }));
  const unlisted = operand.sources.length - addends.length;
  if (unlisted > 0) {
    rows.push({
      id: `${id}:more`,
      cells: cells(EM_DASH),
      source: `${f.count(unlisted)} more ${unlisted === 1 ? 'value' : 'values'} not listed`,
      ref: null,
    });
  }
  return rows;
}

export function emptyEvidence(): EvidenceTable {
  return { caption: 'No source values', columns: [], rows: [] };
}
