/**
 * What a question can refer to in the current view: measures, dimensions and their
 * values, and the keys of every time or category axis. Built locally from the model.
 */
import { compareTimeKeys, formatTimeKey, periodKey } from '../core/time';
import type { BuildLexiconFn, DataModel, Lexicon, TimeGrain } from '../types';
import { fieldAliases, tokenize, unique } from './text';
import { MONTH_FORMS, MONTH_WORDS } from './vocabulary';

/** Most distinct values listed per dimension: the first seen. */
export const MAX_DIMENSION_VALUES = 200;
/**
 * Most keys kept per category axis: the last seen. A chart's category axis is often a
 * sequence (one label per day), and the latest labels are the ones a viewer compares.
 */
export const MAX_CATEGORY_KEYS = 2000;

/**
 * A measure entry, with what the parser needs to know about its kind: whether it is a
 * level at a point in time ("balance") or an additive flow ("sum"), and whether it is a
 * declared rate. The contract has no place for these yet; only this module reads them.
 */
export type KnownMeasure = Lexicon['measures'][number] & { aggregation?: 'sum' | 'balance'; isRate?: true };
type Measure = KnownMeasure;
type Dimension = Lexicon['dimensions'][number];
/**
 * An axis entry, with the other names of a time field when it has any (its label when that
 * is more than its field name, and names the host declared). The contract has no place for
 * them yet, so they ride along as an extra property that only this module reads.
 */
export type NamedAxis = Lexicon['axes'][number] & { aliases?: string[] };
type Axis = NamedAxis;
type AxisKey = Axis['keys'][number];

/**
 * The forms a viewer might type for one time key. The forms without a year ("feb",
 * "mar 2") are shared by every key that fits them; the parser decides which one a
 * question means, and says so when it cannot.
 */
function timeKeyAliases(key: string, grain: TimeGrain): string[] {
  if (grain === 'instant') {
    return unique([
      key.toLowerCase(),
      formatTimeKey(key, grain, 'en-US', 'long').toLowerCase(),
      formatTimeKey(key, grain, 'en-US', 'short').toLowerCase(),
    ]);
  }
  const year = key.slice(0, 4);
  const names = MONTH_FORMS[Number(key.slice(5, 7)) - 1];
  if (!names) return [key.toLowerCase()];
  if (grain === 'month') return unique([...names, ...names.map((name) => `${name} ${year}`), key]);
  const day = String(Number(key.slice(8, 10)));
  const [short, long] = names as [string, string];
  return unique([
    `${short} ${day}`, `${long} ${day}`, `${day} ${long}`, `${day} ${short}`,
    `${long} ${day} ${year}`, `${short} ${day} ${year}`, `${day} ${long} ${year}`, `${day} ${short} ${year}`,
    key,
  ]);
}

/** Chronological keys with their aliases. */
function timeAxisKeys(keys: Iterable<string | null>, grain: TimeGrain): AxisKey[] {
  const distinct = new Set<string>();
  for (const key of keys) if (key !== null && key !== undefined) distinct.add(key);
  return [...distinct].sort(compareTimeKeys).map((key) => ({ key, aliases: timeKeyAliases(key, grain) }));
}

const MAX_DATE_LABEL_LENGTH = 40;

/**
 * A category key aliases to its lower-cased label. A label that reads as a month or a
 * date ("Feb", "Nov 2", "February 2026", "2 Nov") also answers to the other spellings of
 * that month and, for a day, to the other word order.
 */
function categoryAliases(label: string): string[] {
  const lower = label.toLowerCase();
  const aliases = [lower];
  if (label.length > MAX_DATE_LABEL_LENGTH) return aliases;
  const tokens = tokenize(lower);
  if (tokens.length === 0 || tokens.length > 3) return aliases;
  const at = tokens.findIndex((token) => MONTH_WORDS.has(token.text));
  const names = at < 0 ? undefined : MONTH_FORMS.find((forms) => forms.includes((tokens[at] as { text: string }).text));
  if (!names || tokens.some((token, index) => index !== at && token.number === undefined)) return aliases;
  const texts = tokens.map((token) => token.text);
  for (const name of names) {
    const spelled = texts.map((text, index) => (index === at ? name : text));
    aliases.push(spelled.join(' '));
    // "Nov 2" is also "2 Nov".
    const other = tokens[1 - at]?.number;
    if (tokens.length === 2 && other !== undefined && other >= 1 && other <= 31) aliases.push([...spelled].reverse().join(' '));
  }
  return unique(aliases);
}

/** Distinct non-missing values in first-seen order. */
function distinctValues(column: readonly (string | null)[]): string[] {
  const seen = new Set<string>();
  for (const value of column) {
    if (value === null || value === undefined || value.trim() === '') continue;
    seen.add(value);
  }
  return [...seen];
}

/**
 * The declared periods of a field whose rows are finer than those periods (daily rows,
 * monthly periods): the keys a viewer means by "February" when every row is a day.
 */
function periodKeys(model: DataModel, name: string, keys: readonly (string | null)[], grain: TimeGrain): { grain: 'day' | 'month'; keys: string[] } | null {
  const spec = model.dataset.periods;
  if (!spec || spec.field !== name || (spec.grain !== 'day' && spec.grain !== 'month')) return null;
  if (grain === spec.grain || grain === 'month') return null;
  const zone = typeof spec.timeZone === 'string' && spec.timeZone.length > 0 ? spec.timeZone : 'UTC';
  const periods = new Set<string>();
  const seen = new Set<string>();
  for (const key of keys) {
    if (key === null || key === undefined || seen.has(key)) continue;
    seen.add(key);
    const period = periodKey(key, grain, spec.grain, zone);
    if (period !== null) periods.add(period);
  }
  return periods.size > 0 ? { grain: spec.grain, keys: [...periods] } : null;
}

function fieldNames(model: DataModel): string[] {
  return unique([...model.fieldOrder, ...Object.keys(model.fields)]);
}

export const buildLexicon: BuildLexiconFn = (model) => {
  const measures: Measure[] = [];
  const dimensions: Dimension[] = [];
  const timeAxes: Axis[] = [];
  const categoryAxes: Axis[] = [];

  for (const name of fieldNames(model)) {
    const field = model.fields[name];
    if (!field || !field.usable || field.hidden) continue;
    const column = model.columns[name];
    // Names the host declared for the field, beside its label and its own name.
    const declared = Array.isArray(field.aliases) ? field.aliases : [];
    if (field.role === 'measure') {
      const entry: Measure = { field: name, label: field.label, aliases: fieldAliases(name, field.label, declared) };
      const aggregation = field.measure?.aggregation;
      if (aggregation === 'sum' || aggregation === 'balance') entry.aggregation = aggregation;
      if (field.measure?.isRate) entry.isRate = true;
      measures.push(entry);
    } else if (field.role === 'time' && column?.kind === 'time') {
      const named = declared.length > 0 ? { aliases: fieldAliases(name, field.label, declared) } : {};
      timeAxes.push({
        field: name,
        label: field.label,
        kind: 'time',
        grain: column.grain,
        keys: timeAxisKeys(column.keys, column.grain),
        ...named,
      });
      // A second entry for the same field, at the grain the host declared its periods in.
      const periods = periodKeys(model, name, column.keys, column.grain);
      if (periods) {
        timeAxes.push({
          field: name,
          label: field.label,
          kind: 'time',
          grain: periods.grain,
          keys: timeAxisKeys(periods.keys, periods.grain),
          ...named,
        });
      }
    } else if (field.role === 'dimension' && column?.kind === 'dimension') {
      const values = distinctValues(column.values);
      dimensions.push({
        field: name,
        label: field.label,
        aliases: fieldAliases(name, field.label, declared),
        values: values.slice(0, MAX_DIMENSION_VALUES),
      });
      categoryAxes.push({
        field: name,
        label: field.label,
        kind: 'category',
        keys: values.slice(-MAX_CATEGORY_KEYS).map((value) => ({ key: value, aliases: categoryAliases(value) })),
      });
    }
  }

  return { measures, dimensions, axes: [...timeAxes, ...categoryAxes] };
};
