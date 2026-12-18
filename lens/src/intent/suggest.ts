/**
 * Suggested questions: one per eligible tool, built from the tool's default request and
 * the lexicon's labels. Each text is checked against the parser before it is offered, so
 * typing a suggestion gives the same request as choosing it.
 */
import { MAX_SUGGESTIONS } from '../core/limits';
import { formatTimeKey, yearOf } from '../core/time';
import type {
  CompareRequest, ContributionRequest, Eligibility, FieldOption, Lexicon, OperationRequest, RankRequest,
  Slice, SuggestQuestionsFn, Suggestion, SummaryRequest, TimeGrain, ToolName,
} from '../types';
import { createParser } from './parse';
import { pluralPhrase, splitWords } from './text';

/** Most useful first. */
const SUGGESTION_ORDER: readonly ToolName[] = ['contribution', 'compare', 'rank', 'summary'];

type Axis = Lexicon['axes'][number];
/** How a time key is written: "March", "March 2026", or the canonical "2026-03". */
type KeyStyle = 'bare' | 'long' | 'key';
const KEY_STYLES: readonly KeyStyle[] = ['bare', 'long', 'key'];
type NounStyle = 'plural' | 'singular';

const MONTH_KEY = /^\d{4}-\d{2}$/;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function guessGrain(key: string): TimeGrain | null {
  if (MONTH_KEY.test(key)) return 'month';
  if (DAY_KEY.test(key)) return 'day';
  return null;
}

function timeText(key: string, grain: TimeGrain, style: KeyStyle): string {
  if (style === 'key') return key;
  return formatTimeKey(key, grain, 'en-US', grain === 'instant' ? 'long' : style);
}

/** A label inside a sentence: "Open tickets" → "open tickets", "MRR" stays "MRR". */
function inline(label: string): string {
  return label
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 1 && word === word.toUpperCase() && word !== word.toLowerCase() ? word : word.toLowerCase()))
    .join(' ');
}

function labelOf(field: string, ...sources: (readonly FieldOption[] | undefined)[]): string {
  for (const source of sources) {
    const found = source?.find((item) => item.field === field);
    if (found && found.label.trim().length > 0) return inline(found.label);
  }
  return splitWords(field) || field;
}

/** Counted things read better with "most" ("the most open tickets"); amounts with "highest". */
function superlative(measure: string, order: 'asc' | 'desc'): string {
  const counted = measure.endsWith('s') && !measure.endsWith('ss') && !measure.endsWith('us') && !measure.endsWith('is');
  if (order === 'asc') return counted ? 'fewest' : 'lowest';
  return counted ? 'most' : 'highest';
}

const PERIOD_LABEL = /^(?:q[1-4]\b|h[12]\b|fy ?\d|week ?\d|wk ?\d|\d{4}$)/;

/**
 * True for a category label that names a period: a month ("Feb"), a quarter ("Q1 2026"),
 * a year. Charts often carry time as plain labels, and such labels read as a sequence.
 */
function isPeriodLabel(axis: Axis | undefined, key: string): boolean {
  if (axis?.kind !== 'category') return false;
  const aliases = axis.keys.find((item) => item.key === key)?.aliases ?? [];
  return aliases.length > 1 || PERIOD_LABEL.test(key.trim().toLowerCase());
}

/**
 * The grain a key on a time field is written at. A field can have two entries (daily rows
 * and declared monthly periods), so the grain is that of the entry that holds the key,
 * else what the key's own shape says.
 */
function grainOfKey(lexicon: Lexicon, field: string, key: string): TimeGrain | null {
  const entries = lexicon.axes.filter((axis) => axis.field === field);
  if (entries.some((axis) => axis.kind === 'category')) return null;
  const holder = entries.find((axis) => axis.keys.some((item) => item.key === key));
  return holder?.grain ?? guessGrain(key) ?? entries[0]?.grain ?? null;
}

function slicePhrase(slice: Slice | undefined, lexicon: Lexicon, style: KeyStyle): string {
  let phrase = '';
  for (const [field, value] of Object.entries(slice ?? {})) {
    const axis = lexicon.axes.find((item) => item.field === field);
    const grain = axis?.kind === 'time' ? grainOfKey(lexicon, field, value) : null;
    if (grain) {
      const preposition = grain === 'month' ? 'in' : grain === 'day' ? 'on' : 'at';
      phrase += ` ${preposition} ${timeText(value, grain, style)}`;
    } else {
      phrase += ` ${isPeriodLabel(axis, value) ? 'in' : 'for'} ${value}`;
    }
  }
  return phrase;
}

/** "February to March" when both keys share a year and the style allows, else with years. */
function periodPair(prior: string, current: string, grain: TimeGrain, style: KeyStyle): [string, string] {
  const each = style === 'bare' && yearOf(prior) !== yearOf(current) ? 'long' : style;
  return [timeText(prior, grain, each), timeText(current, grain, each)];
}

function timeAxisFor(lexicon: Lexicon, keys: readonly string[], field?: string): Axis | undefined {
  return lexicon.axes.find(
    (axis) =>
      axis.kind === 'time' && (field === undefined || axis.field === field) &&
      keys.every((key) => axis.keys.some((item) => item.key === key)),
  );
}

type Wording = (style: KeyStyle, noun: NounStyle) => string;

function summaryWording(request: SummaryRequest, entry: Eligibility, lexicon: Lexicon): Wording {
  const measure = labelOf(request.measure, lexicon.measures, entry.options?.measures);
  return (style) => `Summarize ${measure}${slicePhrase(request.slice, lexicon, style)}`;
}

function rankWording(request: RankRequest, entry: Eligibility, lexicon: Lexicon): Wording {
  const measure = labelOf(request.measure, lexicon.measures, entry.options?.measures);
  const dimension = labelOf(request.by, lexicon.dimensions, entry.options?.groupBy);
  const order = request.order ?? 'desc';
  const change = request.change;
  const changeAxis = change ? lexicon.axes.find((item) => item.field === change.axis) : undefined;
  const changeGrain = change && changeAxis?.kind !== 'category' ? grainOfKey(lexicon, change.axis, change.current) : null;
  return (style, noun) => {
    const where = slicePhrase(request.slice, lexicon, style);
    const group = noun === 'plural' ? pluralPhrase(dimension) : dimension;
    if (change) {
      // A ranking by change: the groups ordered by how much each moved between two observations.
      const [prior, current] = changeGrain ? periodPair(change.prior, change.current, changeGrain, style) : [change.prior, change.current];
      const between = ` from ${prior} to ${current}`;
      if (request.limit !== undefined && request.limit > 0) {
        return `What are the top ${request.limit} ${group} by ${order === 'asc' ? 'decrease' : 'increase'} in ${measure}${between}${where}?`;
      }
      return `Which ${group} had the largest ${order === 'asc' ? 'fall' : 'rise'} in ${measure}${between}${where}?`;
    }
    if (request.limit !== undefined && request.limit > 0) {
      return `What are the ${order === 'asc' ? 'bottom' : 'top'} ${request.limit} ${group} by ${measure}${where}?`;
    }
    return `Which ${group} ${noun === 'plural' ? 'have' : 'has'} the ${superlative(measure, order)} ${measure}${where}?`;
  };
}

function compareWording(request: CompareRequest, entry: Eligibility, lexicon: Lexicon): Wording {
  const measure = labelOf(request.measure, lexicon.measures, entry.options?.measures);
  const axis = lexicon.axes.find((item) => item.field === request.axis);
  const option = entry.options?.axes.find((item) => item.field === request.axis);
  const kind = axis?.kind ?? option?.kind;
  // Period keys are written at the period's grain, whatever grain the rows are kept in.
  const held = grainOfKey(lexicon, request.axis, request.current);
  const shape = guessGrain(request.prior) === guessGrain(request.current) ? guessGrain(request.prior) : null;
  const grain = kind === 'category' ? null : axis ? held : shape ?? option?.grain ?? null;
  // Month or quarter labels on a category axis are a sequence: the question is still about a change.
  const sequence = isPeriodLabel(axis, request.prior) && isPeriodLabel(axis, request.current);
  return (style) => {
    const where = slicePhrase(request.slice, lexicon, style);
    if (grain) {
      const [prior, current] = periodPair(request.prior, request.current, grain, style);
      return `How much did ${measure} change from ${prior} to ${current}${where}?`;
    }
    if (sequence) return `How much did ${measure} change from ${request.prior} to ${request.current}${where}?`;
    return `What is the difference in ${measure} between ${request.prior} and ${request.current}${where}?`;
  };
}

function contributionWording(request: ContributionRequest, entry: Eligibility, lexicon: Lexicon): Wording {
  // The request carries only the two periods. The measure and the partition are named when
  // the options or the lexicon leave no doubt about them, and left out otherwise.
  const measures = entry.options?.measures ?? [];
  const groups = entry.options?.groupBy ?? [];
  const measureOption = measures.length === 1 ? measures[0] : lexicon.measures.length === 1 ? lexicon.measures[0] : undefined;
  const groupOption = groups.length === 1 ? groups[0] : lexicon.dimensions.length === 1 ? lexicon.dimensions[0] : undefined;
  const measure = measureOption ? labelOf(measureOption.field, lexicon.measures, measures) : null;
  const group = groupOption ? labelOf(groupOption.field, lexicon.dimensions, groups) : null;
  const option = entry.options?.axes[0];
  const axis = timeAxisFor(lexicon, [request.prior, request.current], option?.field) ?? timeAxisFor(lexicon, [request.prior, request.current]);
  const grain: TimeGrain = axis?.grain ?? guessGrain(request.current) ?? option?.grain ?? 'month';
  return (style) => {
    const [prior, current] = periodPair(request.prior, request.current, grain, style);
    const change = measure ? `the change in ${measure}` : 'the change';
    return group
      ? `Which ${group} contributed most to ${change} from ${prior} to ${current}?`
      : `What drove ${change} from ${prior} to ${current}?`;
  };
}

function sameSlice(a: Slice | undefined, b: Slice | undefined): boolean {
  const left = Object.entries(a ?? {});
  const right = new Map(Object.entries(b ?? {}));
  return left.length === right.size && left.every(([field, value]) => right.get(field) === value);
}

type Parse = ReturnType<typeof createParser>;

/** True when the parser reads `text` back as `request`: same tool, measure, keys, slice and grouping. */
function roundTrips(text: string, request: OperationRequest, parse: Parse): boolean {
  const intent = parse(text);
  if (intent.kind !== 'operation' || intent.tool !== request.tool) return false;
  // A reading with loose ends would be declined, not answered.
  if (intent.unbound !== undefined || intent.ambiguous !== undefined) return false;
  switch (request.tool) {
    case 'summary':
      return intent.measure === request.measure && sameSlice(intent.slice, request.slice);
    case 'rank':
      if (request.change) {
        if (intent.rankBy !== 'change' || intent.axis !== request.change.axis) return false;
        if (intent.prior !== request.change.prior || intent.current !== request.change.current) return false;
      } else if (intent.rankBy === 'change') {
        return false;
      }
      return (
        intent.measure === request.measure && intent.groupBy === request.by && sameSlice(intent.slice, request.slice) &&
        (intent.order ?? 'desc') === (request.order ?? 'desc') && intent.limit === (request.limit && request.limit > 0 ? request.limit : undefined)
      );
    case 'compare':
      return (
        intent.measure === request.measure && intent.axis === request.axis && intent.prior === request.prior &&
        intent.current === request.current && sameSlice(intent.slice, request.slice)
      );
    case 'contribution':
      return intent.prior === request.prior && intent.current === request.current;
  }
}

function wordingFor(request: OperationRequest, entry: Eligibility, lexicon: Lexicon): Wording {
  switch (request.tool) {
    case 'summary': return summaryWording(request, entry, lexicon);
    case 'rank': return rankWording(request, entry, lexicon);
    case 'compare': return compareWording(request, entry, lexicon);
    case 'contribution': return contributionWording(request, entry, lexicon);
  }
}

/**
 * The plainest wording the parser reads back correctly: month names without the year
 * first, then with the year, then canonical keys. When none reads back (a label made of
 * grammar words, say) the plainest wording is still offered; its `request` is what runs.
 */
function describe(request: OperationRequest, entry: Eligibility, lexicon: Lexicon, parse: Parse): string {
  const wording = wordingFor(request, entry, lexicon);
  const tried = new Set<string>();
  let first: string | undefined;
  for (const noun of ['plural', 'singular'] as const) {
    for (const style of KEY_STYLES) {
      const text = wording(style, noun);
      if (tried.has(text)) continue;
      tried.add(text);
      first ??= text;
      if (roundTrips(text, request, parse)) return text;
    }
  }
  return first as string;
}

function copyRequest(request: OperationRequest): OperationRequest {
  return 'slice' in request && request.slice ? { ...request, slice: { ...request.slice } } : { ...request };
}

export const suggestQuestions: SuggestQuestionsFn = (eligibility, lexicon) => {
  const suggestions: Suggestion[] = [];
  const parse = createParser(lexicon);
  for (const tool of SUGGESTION_ORDER) {
    if (suggestions.length >= MAX_SUGGESTIONS) break;
    const entry = eligibility.find((item) => item.tool === tool && item.eligible && item.defaults?.tool === tool);
    const request = entry?.defaults;
    if (!entry || !request) continue;
    suggestions.push({ id: tool, tool, text: describe(request, entry, lexicon, parse), request: copyRequest(request) });
  }
  return suggestions;
};
