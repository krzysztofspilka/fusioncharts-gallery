/**
 * The local question parser: typed English → one of the four operations.
 *
 * Deterministic and offline. A question is read in a fixed order:
 *
 *   1. tokens            letters and digits only; case and punctuation never matter
 *   2. fixed phrases     "month over month", "previous month", "top 5"
 *   3. entities          the longest lexicon alias at each position (measure, dimension,
 *                        axis key, dimension value)
 *   4. forecasts         projections and what-ifs stop here
 *   5. causal factor     "did <factor> cause…", "because of <factor>", "did <factor> improve <measure>"
 *   6. other requests    analyses and operators outside the four tools stop here, each
 *                        with a message of its own (averages, shares, thresholds, ranges,
 *                        exclusions, days that depend on the clock)
 *   7. breakdown nouns   "which <noun>", "by <noun>", "top 5 <noun>": a known dimension,
 *                        the time axis, or the word as typed when no field provides it
 *   8. family            contribution, rank, compare or summary, from the words left over
 *   9. binding           keys, slices, grouping, order and limit, from what was named
 *  10. what is left      qualifiers that matched nothing (`unbound`) and names that fit
 *                        more than one thing (`ambiguous`)
 *
 * Whatever the question does not say stays unset; the caller fills it from the tool's
 * defaults. What the question says and the view does not have is reported, never dropped.
 * Nothing here reads a clock, keeps state or touches the network.
 */
import { compareTimeKeys } from '../core/time';
import type { Intent, Lexicon, ParseQuestionFn, Slice, TimeGrain, ToolName } from '../types';
import { bindEstimate, prereadEstimate, readEstimateTopic } from './estimates';
import { isTargetValue, operatorMessage } from './operators';
import { Question, buildIndex, scanEntities } from './question';
import type { Axis, Index, Mention, Span, ValueRef } from './question';
import { MAX_QUESTION_LENGTH, pluralPhrase, singularize, tokenize } from './text';
import type { Token } from './text';
import { findUnbound } from './unbound';
import {
  AUXILIARIES, BASELINE_WORDS, CAUSAL_PREPOSITIONS, CAUSE_VERBS, CHANGE_VERBS, COMBINE_WORDS, COMPARE_PHRASES,
  COMPARISON, CONSTANT_RATE_MESSAGE, CONSTANT_RATE_PHRASES, CONTRIBUTION, CONTRIBUTION_PHRASES, COST_ADJECTIVES,
  DATA_NOUNS, DETERMINERS, DIRECTIONAL_LINKS, EFFECT_PHRASES, EFFECT_VERBS, EMPTY_FACTORS, FACTOR_LEAD, FACTOR_TRAIL,
  FALLING, FILLER, FORECAST, FORECAST_MESSAGE, FORECAST_PHRASES, FROM_WORDS, FUTURE, GENERIC_NOUNS, MAX_LIMIT,
  MOVEMENT, NEXT, NUMBER_WORDS, PAIR_LINKS, PAIR_PADDING, PERCENT_ADVERBS, PERCENT_NOUNS,
  PERCENT_PHRASES, PERCENT_RANK_MESSAGE, PERIOD_ABBREVIATIONS, PERIOD_LINKS, PERIOD_TAILS, PERIOD_UNITS, PER_WORDS,
  PREVIOUS, RANK_ASC, RANK_BY_HEADS, RANK_DESC, RANK_HEADS, RANK_NEUTRAL,
  RANK_PERIODS_BY_CHANGE_MESSAGE, RANK_PHRASES, RATIO_MESSAGE, RISING, SEVERAL_MEASURES_MESSAGE, SINGLE_PERIODS,
  SLOT_FILLERS, SMALLEST, SUMMARY, SUMMARY_MAX, SUMMARY_MIN, SUMMARY_PHRASES, TARGET_NOUNS, TOTAL_PHRASES, TOTAL_WORDS,
  UNDER_WORDS, UNPOLARIZED, WEAK_MOVEMENT, WINDOW_MESSAGE, WINDOW_SPANS,
  YEAR_OVER_YEAR_MESSAGE, countGroupsMessage, namePairMessage, periodMismatchMessage,
  rankAgainstMemberMessage, severalValuesMessage, timeNounMessage,
} from './vocabulary';
import type { PeriodUnit } from './vocabulary';

type OperationIntent = Extract<Intent, { kind: 'operation' }>;
type Ambiguity = NonNullable<OperationIntent['ambiguous']>[number];

const UNRECOGNIZED: Intent = Object.freeze({ kind: 'unrecognized' });
const WHEN: ReadonlySet<string> = new Set(['when']);
const SMALL_SIZES: ReadonlySet<string> = new Set(['low', 'little', 'small', 'poor', 'weak']);
const LARGE_SIZES: ReadonlySet<string> = new Set(['high', 'big', 'large', 'strong', 'good']);
/** Baseline words that only set two values side by side: "Email than Phone". */
const SAME_SIDE: ReadonlySet<string> = new Set(['than']);
const unsupported = (message: string): Intent => ({ kind: 'unsupported', category: 'other', message });

// ───────── 2. Fixed phrases ─────────

interface Relative { unit: PeriodUnit; from: number; to: number }

const isCount = (q: Question, at: number): boolean => q.isNumber(at) || NUMBER_WORDS.has(q.word(at));

/** "month over month", "the previous month", "the month before", "MoM". Reserves the phrase. */
function findRelative(q: Question, index: Index): Relative | null {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!word) continue;
    let found: Relative | null = null;
    const unit = PERIOD_UNITS.get(word);
    const abbreviation = PERIOD_ABBREVIATIONS.get(word);
    if (unit) {
      const next = q.word(i + 1);
      if (PERIOD_LINKS.has(next) && PERIOD_UNITS.get(q.word(i + 2)) === unit) found = { unit, from: i, to: i + 3 };
      else if (PERIOD_TAILS.has(next)) found = { unit, from: i, to: i + 2 };
    } else if (abbreviation) {
      found = { unit: abbreviation, from: i, to: i + 1 };
    } else if (PREVIOUS.has(word)) {
      const following = PERIOD_UNITS.get(q.word(i + 1));
      // "the previous 3 months" is a window of several periods, not the period before.
      const window = isCount(q, i + 1) || WINDOW_SPANS.has(q.word(i + 1));
      if (following) found = { unit: following, from: i, to: i + 2 };
      else if (!window && !index.phrases.has((q.tokens[i] as Token).stem)) found = { unit: 'period', from: i, to: i + 1 };
    }
    if (found) {
      q.reserve(found.from, found.to);
      return found;
    }
  }
  return null;
}

interface Limit { count: number; order: 'asc' | 'desc'; from: number; to: number }

function countAt(q: Question, index: number): number | null {
  if (!q.free(index)) return null;
  const token = q.tokens[index] as Token;
  const count = token.number ?? NUMBER_WORDS.get(token.text);
  return count !== undefined && count >= 1 && count <= MAX_LIMIT ? count : null;
}

/** "top 5", "bottom three". Reserves both words. */
function findTopLimit(q: Question): Limit | null {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (word !== 'top' && word !== 'bottom') continue;
    const count = countAt(q, i + 1);
    if (count === null) continue;
    q.reserve(i, i + 2);
    return { count, order: word === 'top' ? 'desc' : 'asc', from: i, to: i + 2 };
  }
  return null;
}

/** "5 highest", "worst three". Reserves the number; the superlative stays a keyword. */
function findCountedSuperlative(q: Question): Limit | null {
  const orderOf = (word: string): 'asc' | 'desc' | null => (RANK_DESC.has(word) ? 'desc' : RANK_ASC.has(word) ? 'asc' : null);
  for (let i = 0; i < q.length; i += 1) {
    const count = countAt(q, i);
    if (count === null) continue;
    const order = orderOf(q.word(i + 1)) ?? orderOf(q.word(i - 1));
    if (!order) continue;
    q.reserve(i, i + 1);
    return { count, order, from: i, to: i + 1 };
  }
  return null;
}

/** "most expensive", "least costly": the adjective belongs to the superlative. */
function reserveCostAdjectives(q: Question): void {
  for (let i = 1; i < q.length; i += 1) {
    const lead = q.word(i - 1);
    if (COST_ADJECTIVES.has(q.word(i)) && (lead === 'most' || lead === 'least' || lead === 'more' || lead === 'less')) q.reserve(i, i + 1);
  }
}

const ACCOUNT_FORMS: ReadonlySet<string> = new Set(['account', 'accounts', 'accounted', 'accounting']);
const ACCOUNT_PADDING: ReadonlySet<string> = new Set(['most', 'much', 'some', 'part', 'of']);

/**
 * "Which customers account for the rise?": the verb, even in a view where "account" is
 * another name for a field. Reserved before the lexicon is read, and only in front of a
 * movement ("account for March" stays a field and a date).
 */
function reserveAccountsFor(q: Question): boolean {
  for (let i = 0; i + 2 < q.length; i += 1) {
    if (!ACCOUNT_FORMS.has(q.word(i)) || q.word(i + 1) !== 'for') continue;
    let at = i + 2;
    while (DETERMINERS.has(q.word(at)) || ACCOUNT_PADDING.has(q.word(at))) at += 1;
    if (!MOVEMENT.has(q.word(at)) && !EMPTY_FACTORS.has(q.word(at))) continue;
    q.reserve(i, i + 2);
    return true;
  }
  return false;
}

// ───────── 4. Forecasts and other analyses ─────────

function isForecast(q: Question): boolean {
  if (q.has(FORECAST) >= 0 || q.findPhrase(FORECAST_PHRASES)) return true;
  // "next quarter" is a projection even when the view has a field called "Quarter".
  for (let i = 0; i + 1 < q.length; i += 1) {
    if (q.word(i) === NEXT && PERIOD_UNITS.has(q.text(i + 1))) return true;
  }
  // "Will revenue grow?" is a forecast; "will you help me" is not about the data at all.
  if (q.has(FUTURE) < 0) return false;
  return q.mentions.length > 0 || [MOVEMENT, COMPARISON, RANK_DESC, RANK_ASC, SUMMARY].some((set) => q.has(set) >= 0);
}

const VARIANCE: ReadonlySet<string> = new Set(['variance', 'variances']);
const ACTUAL: ReadonlySet<string> = new Set(['actual', 'actuals']);

/** True for a value called "Budget", "Plan", "Forecast" or "Actual": one side of a variance. */
function isScenarioValue(mention: Mention): boolean {
  const target: boolean = isTargetValue(mention);
  return target || (mention.kind === 'value' && (mention.values ?? []).some((ref) => ACTUAL.has(ref.value.trim().toLowerCase())));
}

/** The one field of the view that holds a plan beside one other value ("Budget" and "Actual"), with the plan first. */
function planField(index: Index): { field: string; plan: string; other: string } | null {
  let found: { field: string; plan: string; other: string } | null = null;
  for (const [field, sides] of index.valuesOf) {
    if (sides.length !== 2 || !index.categoryFields.has(field)) continue;
    const plans = sides.filter((value) => {
      const tokens = tokenize(value);
      return tokens.length === 1 && TARGET_NOUNS.has((tokens[0] as Token).text);
    });
    const [plan] = plans;
    if (plans.length !== 1 || plan === undefined) continue;
    if (found) return null;
    found = { field, plan, other: sides.find((value) => value !== plan) as string };
  }
  return found;
}

// ───────── 5. Causal factor ─────────

type Causal =
  /** A named factor: the question asks whether it caused a movement. */
  | { kind: 'factor'; from: number; to: number }
  /** A question about what moved the value, naming no outside factor. */
  | { kind: 'contribution'; mention?: Mention };

const FACTOR_STOPS: ReadonlySet<string> = new Set(['in', 'for', 'during', 'from', 'between', 'since', 'on', 'at']);
const WH_WORDS: ReadonlySet<string> = new Set(['what', 'which', 'who', 'whats']);

/** True when token `at` names a measure: part of a measure mention, or a distinctive word of one. */
function namesMeasure(q: Question, index: Index, at: number): boolean {
  if (q.owner(at)?.kind === 'measure') return true;
  return q.free(at) && (index.words.get((q.tokens[at] as Token).stem) ?? []).some((hit) => hit.kind === 'measure');
}

/**
 * The factor in tokens [from, to), or a contribution question when that range names
 * nothing outside the data ("what caused…", "did anything cause…", "does region explain…").
 * A value of the view named as a cause ("Did Paid cause the drop in Organic?") is still a
 * claimed cause: the data shows what moved, not why.
 */
function factorBetween(q: Question, from: number, to: number): Causal {
  let a = from;
  let b = to;
  while (a < b && FACTOR_LEAD.has(q.word(a))) a += 1;
  while (b > a && FACTOR_TRAIL.has(q.word(b - 1))) b -= 1;
  if (a >= b) return { kind: 'contribution' };
  let empty = true;
  for (let i = a; i < b && empty; i += 1) empty = EMPTY_FACTORS.has(q.word(i));
  if (empty) return { kind: 'contribution' };
  const only = q.mentionAt(a);
  if (only && only.to === b && only.kind === 'dimension') return { kind: 'contribution', mention: only };
  for (let i = a; i < b; i += 1) {
    const owner = q.owner(i);
    if (owner) owner.inFactor = true;
  }
  q.reserve(a, b);
  return { kind: 'factor', from: a, to: b };
}

/** Where a factor that follows "because of" / "due to" ends. */
function factorEnd(q: Question, from: number): number {
  for (let i = from; i < q.length; i += 1) {
    if (q.reserved(i)) return i;
    const owner = q.owner(i);
    if (owner?.kind === 'key') return i;
    if (owner) continue;
    const text = q.word(i);
    if (text === 'or') return i;
    if (FACTOR_STOPS.has(text)) {
      const next = q.word(i + 1) === 'the' ? i + 2 : i + 1;
      const mention = q.mentionAt(next);
      if (mention && (mention.kind === 'key' || mention.kind === 'value')) return i;
    }
  }
  return q.length;
}

/**
 * "Did the redesign improve conversion?": a change verb with an object, and a subject that
 * is not the measure. "Did conversion improve?" and "Did West increase revenue?" are plain
 * questions about the measure and are left alone.
 */
function findChangeFactor(q: Question, index: Index): Causal | null {
  const auxiliary = q.word(0) !== 'how' ? 0 : q.word(1) === 'much' ? 2 : 1;
  if (!AUXILIARIES.has(q.word(auxiliary))) return null;
  for (let v = auxiliary + 2; v < q.length; v += 1) {
    if (!CHANGE_VERBS.has(q.word(v))) continue;
    let object = v + 1;
    while (DETERMINERS.has(q.word(object))) object += 1;
    const hasObject = namesMeasure(q, index, object) || q.plain(object) || q.mentionAt(object)?.kind === 'value';
    // "Did the price change reduce revenue?": the verb is the one with something after it.
    if (!hasObject) continue;
    // The subject: is it the measure itself, or one value of the view?
    let aboutMeasure = true;
    for (let i = auxiliary + 1; i < v && aboutMeasure; i += 1) {
      const word = q.word(i);
      aboutMeasure = namesMeasure(q, index, i) || DETERMINERS.has(word) || GENERIC_NOUNS.has(word) || FILLER.has(word) || word === 'of';
    }
    const subject = q.mentionAt(auxiliary + 1 + (DETERMINERS.has(q.word(auxiliary + 1)) ? 1 : 0));
    if (aboutMeasure || (subject?.kind === 'value' && subject.to === v)) return null;
    const found = factorBetween(q, auxiliary + 1, v);
    return found.kind === 'factor' ? found : null;
  }
  return null;
}

function findCausal(q: Question, index: Index): Causal | null {
  for (const phrase of CAUSAL_PREPOSITIONS) {
    const found = q.findPhrase([phrase]);
    if (!found) continue;
    const start = found.at + phrase.length;
    return factorBetween(q, start, factorEnd(q, start));
  }
  let auxiliary = -1;
  let asksWhat = false;
  for (let v = 0; v < q.length; v += 1) {
    const word = q.word(v);
    if (!word) continue;
    if (CAUSE_VERBS.has(word)) {
      // "what caused…", "which region caused…", "what is the root cause…": about the data itself.
      return asksWhat ? { kind: 'contribution' } : factorBetween(q, auxiliary >= 0 ? auxiliary + 1 : 0, v);
    }
    const opens = auxiliary === 0 || (auxiliary === 1 && q.word(0) === 'how');
    if (opens && (EFFECT_VERBS.has(word) || EFFECT_PHRASES.some((phrase) => q.phraseAt(v, phrase)))) {
      // "Did the promotion hurt revenue?" names a factor; "Can you explain the drop?" does not.
      const found = factorBetween(q, auxiliary + 1, v);
      return found.kind === 'factor' || found.mention ? found : null;
    }
    if (auxiliary < 0 && AUXILIARIES.has(word)) auxiliary = v;
    if (WH_WORDS.has(word)) asksWhat = true;
  }
  return findChangeFactor(q, index);
}

// ───────── 7. Breakdown nouns ─────────

interface Slots {
  /** A known dimension named in a breakdown position. */
  dimension?: Mention;
  /** A noun in a breakdown position that no field provides (token range). */
  breakdown?: Span;
  /** The time axis itself was asked about, at the grain its rows are kept in: "which month…". */
  time: boolean;
  /** A period the rows are not kept in was asked about: "which quarter…" on monthly rows. */
  mismatch?: { unit: string; declared: boolean };
  /** "which <noun>" or "what <noun>" was resolved. */
  wh: boolean;
  /** "per shipment": a ratio to something the view does not count. */
  ratio: boolean;
  /** "…by sales" after a ranking: a measure the view does not have. */
  unknownMeasures: Span[];
}

const BY_TRIGGERS: ReadonlySet<string> = new Set(['by', 'per', 'across', 'each', 'every', 'among']);
const looksLikeVerb = (text: string): boolean => text.length > 4 && (text.endsWith('ed') || text.endsWith('ing'));

/**
 * How a word for a stretch of time relates to the view: "row" when the rows are kept at
 * that grain (or the word is the axis's own name), a mismatch when they are not, and null
 * when the word is not about time or the view has no time axis.
 */
function timeNoun(q: Question, index: Index, at: number): 'row' | { unit: string; declared: boolean } | null {
  if (!q.free(at) || index.timeAxes.length === 0) return null;
  const token = q.tokens[at] as Token;
  if (index.timeNames.has(token.stem)) return 'row';
  const unit = PERIOD_UNITS.get(token.text) ?? (token.text === 'date' || token.text === 'dates' ? 'day' : undefined);
  if (!unit) return null;
  if (unit === 'period') return 'row';
  if (index.rowGrains.has(unit as TimeGrain)) return 'row';
  return { unit, declared: index.periodGrains.has(unit as TimeGrain) };
}

function findSlots(q: Question, index: Index, limit: Limit | null): Slots {
  const slots: Slots = { time: false, wh: false, ratio: false, unknownMeasures: [] };

  const aboutTime = (at: number): boolean => {
    const noun = timeNoun(q, index, at);
    if (noun === null) return false;
    if (noun === 'row') slots.time = true;
    else slots.mismatch ??= noun;
    return true;
  };

  const consider = (start: number, trigger: string, type: 'which' | 'what' | 'by' | 'top', measureExpected: boolean): void => {
    const wh = type === 'which' || type === 'what';
    // "across all campaigns" means over every campaign, not campaign by campaign.
    if ((trigger === 'across' || trigger === 'among') && q.word(start) === 'all') return;
    let j = start;
    while (SLOT_FILLERS.has(q.word(j))) j += 1;
    const direct = q.mentionAt(j);
    if (direct) {
      if (direct.kind === 'dimension' && !direct.inFactor) {
        slots.dimension ??= direct;
        slots.wh ||= wh;
      } else if (direct.kind === 'axis') {
        // "which posting date…": the time axis by one of its names.
        slots.time = true;
        slots.wh ||= wh;
      }
      return;
    }
    // "which month": the time axis itself, or (with no such axis) a breakdown nobody supplied.
    if (aboutTime(j)) {
      slots.wh ||= wh;
      return;
    }
    const period = PERIOD_UNITS.has(q.word(j));
    // "What exactly…", "Which of these numbers…": filler, not a noun.
    if (!period && (!q.plain(j) || FILLER.has(q.word(j)))) return;
    // "which sales region": a qualifier in front of a known dimension.
    const qualified = q.mentionAt(j + 1);
    if (qualified?.kind === 'dimension' && !qualified.inFactor) {
      slots.dimension ??= qualified;
      slots.wh ||= wh;
      return;
    }
    let end = j + 1;
    if (!period && q.plain(end) && !looksLikeVerb(q.word(end)) && !q.plain(end + 1) && !q.mentionAt(end + 1)) end += 1;
    if (end - 1 > j && aboutTime(end - 1)) {
      slots.wh ||= wh;
      return;
    }
    const head = q.tokens[end - 1] as Token;
    for (let k = end - 1; k >= j; k -= 1) {
      const hits = index.words.get((q.tokens[k] as Token).stem) ?? [];
      const hit = hits.length === 1 ? hits[0] : undefined;
      if (hit?.kind !== 'dimension') continue;
      slots.dimension ??= q.take({ from: k, to: k + 1, kind: 'dimension', field: hit.field });
      slots.wh ||= wh;
      return;
    }
    // "which <noun>" always asks for a breakdown; the other positions can also name a measure.
    if (type !== 'which') {
      const hits = index.words.get(head.stem) ?? [];
      const hit = hits.length === 1 ? hits[0] : undefined;
      if (hit?.kind === 'measure') {
        q.take({ from: end - 1, to: end, kind: 'measure', field: hit.field });
        return;
      }
    }
    // "revenue per shipment" divides by something the view does not count.
    if (trigger === 'per') {
      slots.ratio = true;
      return;
    }
    // "which one", "what factors": no breakdown is named. "which ad group" names one.
    let generic = true;
    for (let k = j; k < end && generic; k += 1) generic = GENERIC_NOUNS.has(q.word(k));
    if (generic) return;
    // "…by sales" after a ranking or another breakdown names a measure the view does not have.
    if ((type === 'by' || type === 'top') && (measureExpected || slots.dimension || slots.breakdown)) {
      if (type === 'by') slots.unknownMeasures.push([j, end]);
      return;
    }
    if (slots.breakdown) return;
    slots.breakdown = [j, end];
    slots.wh ||= wh;
    q.reserve(j, end);
  };

  let rankHeadSeen = false;
  for (let i = 0; i < q.length; i += 1) {
    if (limit && i === limit.from) {
      rankHeadSeen = true;
      consider(limit.to, 'top', 'top', false);
      continue;
    }
    const word = q.word(i);
    if (!word) continue;
    if (word === 'which' || word === 'what') consider(i + 1, word, word, false);
    else if (BY_TRIGGERS.has(word)) consider(i + 1, word, 'by', word === 'by' && rankHeadSeen);
    else if (RANK_HEADS.has(word)) consider(i + 1, word, 'top', false);
    // "the best month", "the worst week": a superlative about the time axis.
    else if (RANK_DESC.has(word) || RANK_ASC.has(word)) {
      if (q.mentionAt(i + 1)?.kind === 'axis') slots.time = true;
      else aboutTime(i + 1);
    }
    if (RANK_BY_HEADS.has(word)) rankHeadSeen = true;
  }
  return slots;
}

/**
 * A leftover word that belongs to exactly one field stands for it: "conversion" →
 * conversion_rate. A word that belongs to several ("revenue" with net and gross revenue)
 * is returned so that the caller can ask which one.
 */
function bindLooseWords(q: Question, index: Index): { at: number; fields: string[] }[] {
  const shared: { at: number; fields: string[] }[] = [];
  for (let i = 0; i < q.length; i += 1) {
    // `words` holds no grammar words, so any free token found there is a field's own word.
    const hits = q.free(i) ? index.words.get((q.tokens[i] as Token).stem) : undefined;
    if (!hits || hits.length === 0) continue;
    const [hit] = hits;
    if (hits.length === 1 && hit) q.take({ from: i, to: i + 1, kind: hit.kind, field: hit.field });
    else if (hits.every((item) => item.kind === 'measure')) shared.push({ at: i, fields: hits.map((item) => item.field) });
  }
  return shared;
}

/**
 * "Which regions have the highest growth?" in a view whose measure is "Growth rate": the
 * movement word is the measure's own name, not a request to rank by change. Only when the
 * question names no measure otherwise.
 */
function bindMovementNames(q: Question, index: Index): void {
  if (index.movementWords.size === 0 || q.mentions.some((mention) => mention.kind === 'measure' && !mention.inFactor)) return;
  const fields = new Set<string>();
  const at: number[] = [];
  for (let i = 0; i < q.length; i += 1) {
    const named = MOVEMENT.has(q.word(i)) ? index.movementWords.get(q.word(i)) : undefined;
    if (named === undefined) continue;
    for (const field of named) fields.add(field);
    at.push(i);
  }
  const [field] = fields;
  if (fields.size !== 1 || field === undefined) return;
  for (const i of at) q.take({ from: i, to: i + 1, kind: 'measure', field });
}

// ───────── 9. Binding helpers ─────────

interface NamedKey { key: string; mention: Mention }

interface TimeReading {
  axis: Axis;
  /** Resolved keys in the order typed: none, one or two. */
  keys: NamedKey[];
  /** How many keys the question names on this axis, resolved or not. */
  named: number;
  /** Names that fit more than one key and could not be told apart ("January" with two Januaries). */
  ambiguous: Mention[];
  /** Key mentions that were named and not used: a third date, a date at another grain. */
  unused: Mention[];
}

/**
 * The time axis the question names keys on, and what those names mean.
 *
 * One name alone stands for the latest key it fits. Two names are read together: when a
 * name fits several keys ("January" in a view with two Januaries), "from A to B" takes the
 * one pair in which A comes before B, and any other wording needs the pair to be the only
 * one. More than one reading is reported, not chosen between.
 */
function readTimeKeys(q: Question, mentions: readonly Mention[], index: Index): TimeReading | null {
  const keyMentions = mentions.filter((mention) => mention.kind === 'key');
  if (keyMentions.length === 0) return null;
  let best: { position: number; named: { mention: Mention; candidates: string[] }[] } | null = null;
  index.timeAxes.forEach((_axis, position) => {
    const named: { mention: Mention; candidates: string[] }[] = [];
    for (const mention of keyMentions) {
      const candidates = [...new Set((mention.keys ?? []).filter((ref) => ref.axis === position).map((ref) => ref.key))].sort(compareTimeKeys);
      if (candidates.length > 0) named.push({ mention, candidates });
    }
    if (named.length > (best?.named.length ?? 0)) best = { position, named };
  });
  const chosen = best as { position: number; named: { mention: Mention; candidates: string[] }[] } | null;
  if (!chosen) return null;
  const axis = index.timeAxes[chosen.position] as Axis;
  const [first, second] = chosen.named;
  const used = new Set<Mention>(chosen.named.slice(0, 2).map((item) => item.mention));
  const reading: TimeReading = {
    axis, keys: [], named: chosen.named.length, ambiguous: [], unused: keyMentions.filter((mention) => !used.has(mention)),
  };
  if (!first) return reading;
  const latest = (candidates: string[]): string => candidates[candidates.length - 1] as string;
  if (!second) {
    reading.keys.push({ key: latest(first.candidates), mention: first.mention });
    return reading;
  }

  const pairs: [string, string][] = [];
  for (const a of first.candidates) for (const b of second.candidates) if (a !== b) pairs.push([a, b]);
  if (pairs.length === 0) {
    // The same period named twice.
    reading.keys.push({ key: latest(first.candidates), mention: first.mention });
    return reading;
  }
  let pair: [string, string] | undefined;
  if (pairs.length === 1) {
    pair = pairs[0];
  } else {
    let directional = false;
    for (let i = first.mention.to; i < second.mention.from; i += 1) directional ||= DIRECTIONAL_LINKS.has(q.word(i));
    if (directional) {
      const forward = pairs.filter(([a, b]) => compareTimeKeys(a, b) < 0);
      const backward = pairs.filter(([a, b]) => compareTimeKeys(a, b) > 0);
      if (forward.length === 1) pair = forward[0];
      else if (forward.length === 0 && backward.length === 1) pair = backward[0];
    }
  }
  if (!pair) {
    for (const item of [first, second]) if (item.candidates.length > 1) reading.ambiguous.push(item.mention);
    // The side that has one reading is still known.
    for (const item of [first, second]) if (item.candidates.length === 1) reading.keys.push({ key: latest(item.candidates), mention: item.mention });
    return reading;
  }
  reading.keys.push({ key: pair[0], mention: first.mention }, { key: pair[1], mention: second.mention });
  return reading;
}

interface NamedValue { value: string; mention: Mention }

interface ValueReading {
  byField: Map<string, NamedValue[]>;
  /** Values that exist in more than one field and that nothing in the question attributes. */
  ambiguous: { mention: Mention; fields: string[] }[];
}

/**
 * Dimension values by field, in the order typed. A value that exists in several fields
 * ("Other" as a region and as a segment) goes to the field named beside it ("Other
 * segment"), else to the field of the value it is compared with, else to the one field
 * that is not already filtered. When none of these settles it, it is reported as ambiguous.
 */
function readValues(q: Question, mentions: readonly Mention[]): ValueReading {
  const byField = new Map<string, NamedValue[]>();
  const ambiguous: { mention: Mention; fields: string[] }[] = [];
  const place = (field: string, value: string, mention: Mention): void => {
    const list = byField.get(field) ?? [];
    if (!list.some((item) => item.value === value)) list.push({ value, mention });
    byField.set(field, list);
  };
  const beside = (mention: Mention): Mention | null => {
    for (const at of [mention.to, mention.from - 1]) {
      const neighbour = q.owner(at);
      if (neighbour?.kind === 'dimension') return neighbour;
    }
    return null;
  };

  const settled = new Map<Mention, ValueRef>();
  const open: Mention[] = [];
  for (const mention of mentions) {
    if (mention.kind !== 'value') continue;
    const refs = mention.values ?? [];
    const named = beside(mention)?.field;
    const chosen = refs.length === 1 ? refs[0] : refs.find((ref) => ref.field === named);
    if (chosen) settled.set(mention, chosen);
    else open.push(mention);
  }
  for (const mention of open) {
    const refs = mention.values ?? [];
    // "Other vs Enterprise": the value it is set against says which field is meant.
    let partner: ValueRef | undefined;
    for (const [other, ref] of settled) {
      const [left, right] = other.from < mention.from ? [other, mention] : [mention, other];
      let linked = false;
      let clean = right.from > left.to;
      for (let i = left.to; i < right.from && clean; i += 1) {
        linked ||= PAIR_LINKS.has(q.word(i));
        clean = PAIR_LINKS.has(q.word(i)) || PAIR_PADDING.has(q.word(i));
      }
      if (linked && clean && refs.some((item) => item.field === ref.field)) partner = refs.find((item) => item.field === ref.field);
    }
    // "Other in West": a field that already has its value cannot be the one meant.
    const taken = new Set([...settled.values()].map((ref) => ref.field));
    const remaining = refs.filter((ref) => !taken.has(ref.field));
    const chosen = partner ?? (remaining.length === 1 && remaining.length < refs.length ? remaining[0] : undefined);
    if (chosen) settled.set(mention, chosen);
    else ambiguous.push({ mention, fields: refs.map((ref) => ref.field) });
  }
  for (const mention of mentions) {
    const ref = settled.get(mention);
    if (ref) place(ref.field, ref.value, mention);
  }
  return { byField, ambiguous };
}

type RelativeOutcome =
  | { kind: 'previous' }
  | { kind: 'pair'; axis: string; prior: string; current: string }
  | { kind: 'unsupported'; message: string };

const grainName = (grain: TimeGrain | undefined): string => (grain === 'month' || grain === 'day' ? grain : 'observation time');

/**
 * What "month over month" or "the previous month" can mean on this view. A period that
 * is neither the grain of the rows nor the grain of the declared periods is never
 * silently read as "the previous observation".
 */
function resolveRelative(unit: PeriodUnit, index: Index, named: TimeReading | null): RelativeOutcome {
  const axes = index.timeAxes;
  if (unit === 'period' || axes.length === 0) return { kind: 'previous' };
  if (axes.some((axis) => axis.grain === unit)) return { kind: 'previous' };
  if (unit === 'year') {
    const axis = named?.axis ?? axes.find((item) => item.grain === 'month' || item.grain === 'day');
    const current = named?.keys[0]?.key ?? axis?.keys[axis.keys.length - 1]?.key;
    if (axis && current && (axis.grain === 'month' || axis.grain === 'day')) {
      const prior = `${String(Number(current.slice(0, 4)) - 1).padStart(4, '0')}${current.slice(4)}`;
      if (axis.keys.some((item) => item.key === prior)) return { kind: 'pair', axis: axis.field, prior, current };
    }
    return { kind: 'unsupported', message: YEAR_OVER_YEAR_MESSAGE };
  }
  return { kind: 'unsupported', message: periodMismatchMessage(unit, grainName(axes[0]?.grain)) };
}

/** Sets an own property even for a field called "__proto__", which plain assignment would lose. */
function setSlice(slice: Slice, field: string, value: string): void {
  Object.defineProperty(slice, field, { value, enumerable: true, writable: true, configurable: true });
}

/** The word before a mention, skipping "the". */
function wordBefore(q: Question, mention: Mention): string {
  const before = q.word(mention.from - 1);
  return before === 'the' ? q.word(mention.from - 2) : before;
}

/** A total asked for by name: "total", "sum", "combined", "in all", "overall revenue". */
function asksTotal(q: Question): boolean {
  if (q.has(TOTAL_WORDS) >= 0 || q.findPhrase(TOTAL_PHRASES)) return true;
  for (let i = 0; i < q.length; i += 1) {
    if (q.word(i) === 'overall' && q.owner(i + 1)?.kind === 'measure') return true;
  }
  return false;
}

// ───────── The parser ─────────

/**
 * A parser bound to one lexicon. The alias index is built on the first question and
 * reused, which matters when many questions are read against the same view.
 */
export function createParser(lexicon: Lexicon): (text: string) => Intent {
  let index: Index | undefined;
  return (text) => {
    if (typeof text !== 'string') return UNRECOGNIZED;
    const q = new Question(text.length > MAX_QUESTION_LENGTH ? text.slice(0, MAX_QUESTION_LENGTH) : text);
    if (q.length === 0) return UNRECOGNIZED;
    index ??= buildIndex(lexicon);
    return read(q, index);
  };
}

export const parseQuestion: ParseQuestionFn = (text, lexicon) => createParser(lexicon)(text);

function read(q: Question, index: Index): Intent {
  const relative = findRelative(q, index);
  const topLimit = findTopLimit(q);
  const accountsFor = reserveAccountsFor(q);
  scanEntities(q, index);
  const limit = topLimit ?? findCountedSuperlative(q);
  reserveCostAdjectives(q);

  // "Do spend and leads move together?" is a correlation, read before any cause.
  const pre = prereadEstimate(q);
  // The factor is read first: "due to seasonality" asks about a cause, not for a seasonality analysis.
  const causal = findCausal(q, index);
  // Statistics and estimates (averages, trends, forecasts, unusual values …) are bound on
  // their own path, and come back labelled. What-ifs and seasonal patterns are declined there.
  const estimate = readEstimateTopic(q, index, pre);
  if (estimate?.kind === 'decline') return estimate.intent;
  if (estimate) {
    if (q.findPhrase(CONSTANT_RATE_PHRASES)) return unsupported(CONSTANT_RATE_MESSAGE);
    return bindEstimate(q, index, estimate.topic, causal?.kind === 'factor' ? causal : null, {
      readValues: (mentions) => readValues(q, mentions),
      bindLooseWords: () => bindLooseWords(q, index),
    });
  }
  if (isForecast(q)) return { kind: 'unsupported', category: 'forecast', message: FORECAST_MESSAGE };
  // "at constant exchange rates": the same figures restated, which no tool here does.
  if (q.findPhrase(CONSTANT_RATE_PHRASES)) return unsupported(CONSTANT_RATE_MESSAGE);
  const operator = operatorMessage(q, index);
  if (operator) return unsupported(operator);

  const slots = findSlots(q, index, limit);
  if (slots.ratio) return unsupported(RATIO_MESSAGE);
  if (slots.mismatch) {
    const [grain] = index.rowGrains;
    const declared = slots.mismatch.declared ? slots.mismatch.unit : null;
    return unsupported(timeNounMessage(slots.mismatch.unit, grain === 'month' || grain === 'day' ? grain : 'observation', declared));
  }
  const sharedWords = bindLooseWords(q, index);
  if (sharedWords.length === 0) bindMovementNames(q, index);

  const mentions = q.mentions.filter((mention) => !mention.inFactor).sort((a, b) => a.from - b.from);
  // A name that several fields answer to ("receivables" declared for two measures) binds none of them.
  const sharedNames = mentions.filter((mention) => mention.kind === 'shared');
  const measures = mentions.filter((mention) => mention.kind === 'measure');
  if (new Set(measures.map((mention) => mention.field)).size > 1) return unsupported(SEVERAL_MEASURES_MESSAGE);
  const measure = measures[0];

  const time = readTimeKeys(q, mentions, index);
  const timeKeys = time?.keys ?? [];
  const values = readValues(q, mentions);

  // A dimension named next to one of its own values ("the West region") describes the value.
  const describesValue = (mention: Mention): boolean =>
    [q.owner(mention.from - 1), q.owner(mention.to)].some(
      (owner) => owner?.kind === 'value' && (owner.values ?? []).some((ref) => ref.field === mention.field),
    );
  const causalGroup = causal?.kind === 'contribution' ? causal.mention : undefined;
  const group: Mention | undefined =
    slots.dimension ?? causalGroup ?? mentions.find((mention) => mention.kind === 'dimension' && !describesValue(mention));
  const groupField = group?.field;
  const asksBreakdown = groupField !== undefined || slots.breakdown !== undefined;
  const inBreakdownPosition = slots.dimension !== undefined || slots.breakdown !== undefined;

  // "What is the budget variance?": the difference between the plan and the other side of
  // the same field, when that field has exactly two values.
  const variance = q.has(VARIANCE) >= 0;
  if (variance) {
    for (const [field, list] of values.byField) {
      const [named] = list;
      if (list.length !== 1 || !named || !isScenarioValue(named.mention) || !index.categoryFields.has(field)) continue;
      const sides = index.valuesOf.get(field) ?? [];
      const others = sides.filter((value) => value !== named.value);
      const [other] = others;
      if (other === undefined) continue;
      if (others.length > 1) return unsupported(namePairMessage((index.labels.get(field) ?? field).toLowerCase(), named.value, other));
      // The plan is the baseline whichever side was typed.
      const plan: boolean = isTargetValue(named.mention);
      list.splice(0, 1, ...(plan ? [named, { value: other, mention: named.mention }] : [{ value: other, mention: named.mention }, named]));
    }
    // "What is the spend variance?" in a view that holds a plan beside the actuals: those two sides.
    const sides = planField(index);
    if (sides && !values.byField.has(sides.field)) {
      const at = q.has(VARIANCE);
      const mention: Mention = { from: at, to: at + 1, kind: 'value', values: [] };
      values.byField.set(sides.field, [{ value: sides.plan, mention }, { value: sides.other, mention }]);
    }
  }

  let pairField: string | undefined;
  for (const [field, list] of values.byField) {
    if (list.length >= 2 && index.categoryFields.has(field)) {
      pairField = field;
      break;
    }
  }

  // ── 8. Family ──
  // "is revenue up", "how is revenue doing": everyday words that only count next to something named.
  const named = mentions.length > 0;
  const movement = q.has(MOVEMENT) >= 0 || (named && q.has(WEAK_MOVEMENT) >= 0);
  const descAt = q.has(RANK_DESC);
  const ascAt = q.has(RANK_ASC);
  const unpolarized = q.has(UNPOLARIZED) >= 0;
  const ranking =
    descAt >= 0 || ascAt >= 0 || unpolarized || limit !== null || q.has(RANK_NEUTRAL) >= 0 || q.findPhrase(RANK_PHRASES) !== null;
  const summarizing = q.has(SUMMARY) >= 0 || q.findPhrase(SUMMARY_PHRASES) !== null;
  const twoPeriods = (time?.named ?? 0) >= 2 || relative !== null;

  // "How far is Haddad behind Novak?": between two named values, "behind" sets them side by side.
  let contributionWords = 0;
  let baseline = -1;
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (CONTRIBUTION.has(word) && !(word === 'behind' && pairField)) contributionWords += 1;
    if (baseline < 0 && BASELINE_WORDS.has(word) && pairField) baseline = i;
  }
  const contribution =
    causal?.kind === 'contribution' || accountsFor || contributionWords > 0 || q.findPhrase(CONTRIBUTION_PHRASES) !== null;
  const comparison = q.has(COMPARISON) >= 0 || baseline >= 0 || variance || (named && q.findPhrase(COMPARE_PHRASES) !== null);

  let tool: ToolName;
  let byChange = false;
  if (causal?.kind === 'factor') {
    tool = 'compare';
  } else if (contribution && pairField !== undefined && pairField !== groupField && (time?.named ?? 0) < 2) {
    // "Which departments explain actual spend above budget?": between two values of a field
    // there are no periods to break a change down over. The groups are ranked by how far
    // apart the two sides are.
    tool = 'rank';
    byChange = true;
  } else if (contribution) {
    tool = 'contribution';
  } else if (pairField !== undefined && baseline >= 0 && slots.wh && groupField !== undefined && pairField !== groupField && !SAME_SIDE.has(q.word(baseline))) {
    // "Which departments have actual spend above budget?": the groups, by how far one side is from the other.
    tool = 'rank';
    byChange = true;
  } else if (movement && (ranking || slots.wh)) {
    // "Which stage grew the most?", "Which plans are losing revenue?": the groups, ranked by
    // how much each changed. "Which month had the biggest drop?" would rank periods instead.
    if ((slots.time && !asksBreakdown) || q.has(WHEN) >= 0) return unsupported(RANK_PERIODS_BY_CHANGE_MESSAGE);
    tool = 'rank';
    byChange = true;
  } else if (movement && asksBreakdown) {
    tool = 'contribution';
  } else if (ranking) {
    const range = descAt >= 0 && ascAt >= 0;
    tool = !asksBreakdown && (slots.time || range || q.has(WHEN) >= 0) ? 'summary' : 'rank';
  } else if (movement) {
    tool = 'compare';
  } else if (comparison || relative !== null) {
    if (asksBreakdown && twoPeriods) tool = 'contribution';
    else if (inBreakdownPosition && !pairField) tool = 'rank';
    else tool = 'compare';
  } else if (summarizing) {
    tool = inBreakdownPosition ? 'rank' : 'summary';
  } else if ((time?.named ?? 0) >= 2 || pairField) {
    tool = 'compare';
  } else if (groupField !== undefined || (slots.breakdown && mentions.length > 0)) {
    tool = 'rank';
  } else if (mentions.length > 0) {
    tool = 'summary';
  } else {
    return UNRECOGNIZED;
  }

  // ── What the tools cannot express ──
  const plural = (field: string): string => pluralPhrase((index.labels.get(field) ?? field).toLowerCase());
  // "How many regions are there?" counts groups; a summary counts observations of a measure.
  const many = q.findPhrase([['how', 'many'], ['number', 'of']]);
  if (many) {
    let at = many.at + many.length;
    while (SLOT_FILLERS.has(q.word(at)) || q.word(at) === 'different' || q.word(at) === 'distinct' || q.word(at) === 'unique') at += 1;
    const counted = q.mentionAt(at);
    if (counted?.kind === 'dimension' && counted.field !== undefined && !measure) return unsupported(countGroupsMessage(plural(counted.field)));
    // "How many months of data do we have?" counts periods.
    // "How many days of cover…" asks for a metric (reported as unbound), not for a count of days.
    const unit = q.free(at) ? PERIOD_UNITS.get(q.word(at)) : undefined;
    const coverage = q.word(at + 1) === 'of' && !DATA_NOUNS.has(q.text(at + 2));
    if (unit && !measure && !coverage) return unsupported(countGroupsMessage(`${unit}s`));
  }
  // "Which locations fell the most in percentage terms?": a ranking is by size.
  if (tool === 'rank' || tool === 'contribution') {
    let percent = q.has(PERCENT_ADVERBS) >= 0 || q.findPhrase(PERCENT_PHRASES) !== null;
    for (let i = 0; i < q.length && !percent; i += 1) percent = PERCENT_NOUNS.has(q.word(i)) && MOVEMENT.has(q.word(i + 1));
    if (percent) return unsupported(PERCENT_RANK_MESSAGE);
  }
  // "the combined cost per lead", "cost per lead across all campaigns": one ratio made out of every group's.
  if (measure?.field !== undefined && index.traits.get(measure.field)?.ratio) {
    const everyGroup = q.findPhrase([['across', 'all'], ['for', 'all'], ['over', 'all'], ['among', 'all']]) !== null;
    if (everyGroup || q.has(COMBINE_WORDS) >= 0) return unsupported(RATIO_MESSAGE);
  }
  // "Which rep is ahead of Novak?" ranks against one member, which a ranking of all members is not.
  if (tool === 'rank' && groupField !== undefined) {
    const member = values.byField.get(groupField)?.[0];
    if (member) {
      return unsupported(rankAgainstMemberMessage(plural(groupField), (index.labels.get(groupField) ?? groupField).toLowerCase(), member.value));
    }
  }
  // Two values of one field are the two sides of a comparison, or of a ranking by change
  // ("Which lines rose the most from Budget to Actual?"), unless that field is what is ranked.
  const comparesPair = pairField !== undefined && timeKeys.length < 2 && (tool === 'compare' || (byChange && pairField !== groupField));
  for (const [field, list] of values.byField) {
    const allowed = comparesPair && field === pairField ? 2 : 1;
    const [first, second] = list;
    if (list.length > allowed && first && second) {
      return unsupported(severalValuesMessage((index.labels.get(field) ?? field).toLowerCase(), first.value, second.value));
    }
  }
  const only = timeKeys.length === 1 ? timeKeys[0] : undefined;
  // A ranking by change moves between two observations, like a comparison.
  const changes = tool === 'compare' || tool === 'contribution' || byChange;
  // A summary or ranking covers one period or all of them: "from A to B" and "since A" are ranges.
  if (!changes && ((time?.named ?? 0) >= 2 || (only && FROM_WORDS.has(wordBefore(q, only.mention))))) return unsupported(WINDOW_MESSAGE);

  // ── 9. Binding ──
  const intent: OperationIntent = { kind: 'operation', tool, matched: [] };
  const spans: Span[] = [];
  const bound = (from: number, to: number): void => {
    spans.push([from, to]);
  };

  if (measure?.field !== undefined) {
    intent.measure = measure.field;
    bound(measure.from, measure.to);
  }

  const slice: Slice = {};
  const usedValues = new Set<Mention>();

  if (timeKeys.length >= 2 && time) {
    const [first, second] = timeKeys as [NamedKey, NamedKey];
    const [prior, current] = compareTimeKeys(first.key, second.key) <= 0 ? [first, second] : [second, first];
    intent.axis = time.axis.field;
    intent.prior = prior.key;
    intent.current = current.key;
    bound(first.mention.from, first.mention.to);
    bound(second.mention.from, second.mention.to);
  } else if (comparesPair && pairField !== undefined) {
    const [first, second] = values.byField.get(pairField) as [NamedValue, NamedValue];
    // "A than B", "A behind B": the side after the word is the baseline.
    const swap = baseline >= 0 && second.mention.from > baseline && first.mention.from < baseline;
    const [prior, current] = swap ? [second, first] : [first, second];
    intent.axis = pairField;
    intent.prior = prior.value;
    intent.current = current.value;
    usedValues.add(first.mention).add(second.mention);
    bound(first.mention.from, first.mention.to);
    bound(second.mention.from, second.mention.to);
    if (only && time) {
      setSlice(slice, time.axis.field, only.key);
      bound(only.mention.from, only.mention.to);
    }
  } else if (changes) {
    let relativeBound = false;
    if (relative) {
      const outcome = resolveRelative(relative.unit, index, time);
      if (outcome.kind === 'unsupported') return unsupported(outcome.message);
      bound(relative.from, relative.to);
      if (outcome.kind === 'pair') {
        intent.axis = outcome.axis;
        intent.prior = outcome.prior;
        intent.current = outcome.current;
        relativeBound = true;
      } else {
        intent.relative = 'previous-period';
      }
    }
    if (only && time) {
      bound(only.mention.from, only.mention.to);
      if (!relativeBound) {
        intent.axis = time.axis.field;
        const latest = time.axis.keys[time.axis.keys.length - 1]?.key;
        if (!relative && FROM_WORDS.has(wordBefore(q, only.mention))) {
          // "since February": from that key to the latest observation.
          intent.prior = only.key;
          if (latest !== undefined && latest !== only.key) intent.current = latest;
        } else {
          intent.current = only.key;
        }
      }
    } else if (tool === 'compare' && !relativeBound && group?.field !== undefined && index.categoryFields.has(group.field)) {
      // "compare regions": the dimension is the axis; the caller chooses which two.
      intent.axis = group.field;
      bound(group.from, group.to);
    }
  } else if (only && time) {
    // A ranking or summary "in March" is a slice at that key.
    setSlice(slice, time.axis.field, only.key);
    bound(only.mention.from, only.mention.to);
  }

  for (const [field, list] of values.byField) {
    const item = list.find((candidate) => !usedValues.has(candidate.mention));
    if (!item || field === intent.axis) continue;
    setSlice(slice, field, item.value);
    bound(item.mention.from, item.mention.to);
  }
  if (Object.keys(slice).length > 0) intent.slice = slice;

  if ((tool === 'rank' || tool === 'contribution') && groupField !== undefined) {
    intent.groupBy = groupField;
    if (group) bound(group.from, group.to);
  }
  if (slots.breakdown) {
    const [from, to] = slots.breakdown;
    const words = q.span(from, to);
    const last = q.tokens[to - 1] as Token;
    const head = q.source.slice(last.start, last.end);
    intent.requestedBreakdown = `${words.slice(0, words.length - head.length)}${singularize(head)}`;
    bound(from, to);
  }

  if (tool === 'rank') {
    if (limit) {
      intent.limit = limit.count;
      bound(limit.from, limit.to);
    }
    const minAt = q.has(SUMMARY_MIN);
    const maxAt = q.has(SUMMARY_MAX);
    const hints: [number, 'asc' | 'desc'][] = [];
    if (descAt >= 0) hints.push([descAt, 'desc']);
    if (ascAt >= 0) hints.push([ascAt, 'asc']);
    if (minAt >= 0) hints.push([minAt, 'asc']);
    if (maxAt >= 0) hints.push([maxAt, 'desc']);
    // "Which locations have low stock?": an adjective of size in front of the measure says which end is meant.
    if (measure && hints.length === 0) {
      const size = q.word(measure.from - 1);
      if (SMALL_SIZES.has(size)) hints.push([measure.from - 1, 'asc']);
      else if (LARGE_SIZES.has(size)) hints.push([measure.from - 1, 'desc']);
    }
    hints.sort((a, b) => a[0] - b[0]);
    const hint = hints[0];
    if (byChange) {
      // Rising words put the largest rise first, falling words the largest fall; "largest
      // change" alone reads as the largest rise. "Smallest" and "bottom" turn the list over.
      intent.rankBy = 'change';
      // "actual spend below budget": the side before the word is the smaller one.
      let direction: 'asc' | 'desc' = baseline >= 0 && UNDER_WORDS.has(q.word(baseline)) ? 'asc' : 'desc';
      for (let i = 0; i < q.length; i += 1) {
        const word = q.word(i);
        if (!RISING.has(word) && !FALLING.has(word)) continue;
        direction = FALLING.has(word) ? 'asc' : 'desc';
        bound(i, i + 1);
        break;
      }
      const smallest = q.has(SMALLEST) >= 0 || (topLimit !== null && topLimit.order === 'asc');
      intent.order = smallest ? (direction === 'asc' ? 'desc' : 'asc') : direction;
      if (hint) bound(hint[0], hint[0] + 1);
    } else if (limit && topLimit) {
      intent.order = limit.order;
    } else if (hint && !unpolarized) {
      intent.order = hint[1];
      bound(hint[0], hint[0] + 1);
    }
  }

  if (causal?.kind === 'factor') {
    intent.causal = { factor: q.span(causal.from, causal.to) };
    bound(causal.from, causal.to);
  }
  if (asksTotal(q)) intent.wantsTotal = true;

  // ── 10. What is left ──
  // The measure the question is about: the one it names, the ones a shared word could mean,
  // or the view's only one.
  const candidates = measure?.field !== undefined
    ? [measure.field]
    : sharedWords.length > 0
      ? [...new Set(sharedWords.flatMap((word) => word.fields))]
      : index.traits.size === 1 ? [...index.traits.keys()] : [];
  const measureWords = new Set<string>();
  for (const field of candidates) for (const word of index.fieldWords.get(field) ?? []) measureWords.add(word);
  const unbound = findUnbound(q, index, {
    measureBound: measure !== undefined || sharedWords.length > 0 || sharedNames.length > 0,
    unknownMeasures: slots.unknownMeasures,
    unused: time?.unused ?? [],
    known: measure ? [] : sharedWords.map((word) => word.at),
    stock: candidates.length > 0 && candidates.every((field) => index.traits.get(field)?.stock === true),
    measureWords,
  });
  if (unbound.length > 0) intent.unbound = unbound.map(([from, to]) => q.span(from, to));

  // In the order typed.
  const doubts: { at: number; item: Ambiguity }[] = [];
  for (const mention of time?.ambiguous ?? []) {
    doubts.push({ at: mention.from, item: { text: q.span(mention.from, mention.to), fields: [(time as TimeReading).axis.field] } });
  }
  for (const { mention, fields } of values.ambiguous) doubts.push({ at: mention.from, item: { text: q.span(mention.from, mention.to), fields } });
  for (const word of measure ? [] : sharedWords) {
    // "breached incidents": the word in front says which incidents, and the view has none such.
    // That is the unknown part; asking which of the known ones was meant would miss the point.
    if (unbound.some((span) => span[1] === word.at)) continue;
    doubts.push({ at: word.at, item: { text: q.span(word.at, word.at + 1), fields: word.fields } });
  }
  for (const mention of sharedNames) doubts.push({ at: mention.from, item: { text: q.span(mention.from, mention.to), fields: mention.fields ?? [] } });
  if (doubts.length > 0) intent.ambiguous = doubts.sort((a, b) => a.at - b.at).map((doubt) => doubt.item);

  spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const seen = new Set<string>();
  for (const [from, to] of spans) {
    const id = `${from}:${to}`;
    if (seen.has(id)) continue;
    seen.add(id);
    intent.matched.push(q.span(from, to));
  }
  return intent;
}
