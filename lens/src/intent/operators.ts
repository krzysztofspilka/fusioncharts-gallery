/**
 * Operators Lens does not have. A question that asks for one of them must not be answered
 * as if the operator had not been typed, so each is recognized here and refused with a
 * message that says what Lens can do instead.
 */
import type { Index, Mention, Question } from './question';
import { pluralPhrase, tokenize } from './text';
import type { Token } from './text';
import {
  CLOCK_HEADS, CLOCK_TAIL, CLOCK_WORDS, MONTH_WORDS, NEGATION_MESSAGE, NEGATION_PHRASES, NEGATION_WORDS,
  NUMBER_WORDS, ORDINALS, PERIOD_UNITS, QUARTER_LABELS, RATE_HEADS, RATE_WORDS, RATIO_MESSAGE, RATIO_WORDS,
  SHARE_MESSAGE, SHARE_PHRASES, SHARE_WORDS, SIGNIFICANCE_MESSAGE, SIGNIFICANCE_PHRASES, SIGNIFICANCE_WORDS,
  SOFT_TARGET_WORDS, TARGET_LEADS, TARGET_NOUNS, TARGET_SIDES, TARGET_WORDS, THRESHOLD_MESSAGE, THRESHOLD_PHRASES,
  THRESHOLD_VERBS, THRESHOLD_VERB_PHRASES, THRESHOLD_WORDS, UNDER_WORDS, WEEKDAYS, WINDOW_EDGES, WINDOW_HEADS,
  WINDOW_MESSAGE, WINDOW_PHRASES, WINDOW_SPANS, WINDOW_WORDS, clockMessage, targetPointer,
} from './vocabulary';

/** True when a free token is a distinctive word of some field's name ("share" in "market share"). */
export function isFieldWord(q: Question, index: Index, at: number): boolean {
  return q.free(at) && index.words.has((q.tokens[at] as Token).stem);
}

/** A year between 1900 and 2100, typed as four digits. */
export function isYear(q: Question, at: number): boolean {
  if (!q.isNumber(at)) return false;
  const token = q.tokens[at] as Token;
  return token.text.length === 4 && (token.number as number) >= 1900 && (token.number as number) <= 2100;
}

/**
 * True for a free token that reads as a date: a month name, a year, a quarter label.
 * "may" counts only where it cannot be the verb: capitalized mid-sentence, or next to a number.
 */
export function isDateWord(q: Question, at: number): boolean {
  const text = q.word(at);
  if (!text) return false;
  if (QUARTER_LABELS.has(text) || isYear(q, at)) return true;
  if (!MONTH_WORDS.has(text)) return false;
  if (text !== 'may') return true;
  return (q.capitalized(at) && !q.opensSentence(at)) || q.isNumber(at + 1) || q.isNumber(at - 1);
}

const skipArticle = (q: Question, at: number): number => (q.word(at) === 'the' || q.word(at) === 'a' ? at + 1 : at);
const isCount = (q: Question, at: number): boolean => q.isNumber(at) || NUMBER_WORDS.has(q.word(at));

function asksShare(q: Question, index: Index): boolean {
  if (q.findPhrase(SHARE_PHRASES)) return true;
  for (let i = 0; i < q.length; i += 1) if (SHARE_WORDS.has(q.word(i)) && !isFieldWord(q, index, i)) return true;
  return false;
}

function asksSignificance(q: Question): boolean {
  return q.has(SIGNIFICANCE_WORDS) >= 0 || q.findPhrase(SIGNIFICANCE_PHRASES) !== null;
}

function asksRatio(q: Question, index: Index): boolean {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (RATIO_WORDS.has(word) && !isFieldWord(q, index, i)) return true;
    // "the overall rate", "a combined rate": one rate made out of several.
    if (RATE_HEADS.has(word) && RATE_WORDS.has(q.word(i + 1)) && !isFieldWord(q, index, i + 1)) return true;
  }
  return false;
}

const POSSESSIVES: ReadonlySet<string> = new Set(['the', 'a', 'an', 'their', 'its', 'our', 'his', 'her', 'my', 'your']);
const FALLING_SHORT: ReadonlySet<string> = new Set(['miss', 'misses', 'missed', 'short']);

/**
 * True when a value's name is a target noun: a scenario called "Budget", "Plan" or
 * "Forecast" is a target as much as the bare word is.
 */
export function isTargetValue(mention: Mention | null): mention is Mention {
  if (mention?.kind !== 'value') return false;
  return (mention.values ?? []).some((ref) => {
    const tokens = tokenize(ref.value);
    return tokens.length === 1 && TARGET_NOUNS.has((tokens[0] as Token).text);
  });
}

/**
 * The refusal for a question that checks values against a threshold or a target, or null.
 *
 *   a number       "above 90%", "over 60 minutes", "within the 3% tolerance"
 *   a target       "over budget", "below plan", "ahead of target", "hit quota"
 *   a verb         "beat quota", "missed plan", "fell short of the number"
 *
 * A target that is also a value of the view ("Budget" beside "Actual") is still a target
 * when it stands alone: "Which departments are over budget?" asks which ones exceed it. The
 * message then points at the form that works. With both sides named ("actual spend over
 * budget") the question compares two values and is left to the comparison.
 */
function thresholdMessage(q: Question, index: Index): string | null {
  const valueTarget = (at: number, lead: string): string | null | undefined => {
    const mention = q.mentionAt(at);
    if (!isTargetValue(mention)) return undefined;
    const ref = (mention.values ?? [])[0];
    if (!ref) return undefined;
    // The other side is named too: a comparison of two values, not a threshold.
    const others = q.mentions.some(
      (other) => other !== mention && other.kind === 'value' && (other.values ?? []).some((item) => item.field === ref.field && item.value !== ref.value),
    );
    if (others) return null;
    const sides = index.valuesOf.get(ref.field) ?? [];
    const other = sides.length === 2 ? sides.find((value) => value !== ref.value) : undefined;
    if (other === undefined) return THRESHOLD_MESSAGE;
    const group = q.mentions.find((item) => item.kind === 'dimension' && item.field !== ref.field);
    const groups = group?.field !== undefined ? pluralPhrase((index.labels.get(group.field) ?? group.field).toLowerCase()) : null;
    const verb = UNDER_WORDS.has(lead) || FALLING_SHORT.has(lead) ? 'fell' : 'rose';
    return `${THRESHOLD_MESSAGE} ${targetPointer(groups, verb, ref.value, other)}`;
  };
  const afterPossessive = (at: number): number => (POSSESSIVES.has(q.word(at)) ? at + 1 : at);
  const namesMeasure = (at: number): boolean =>
    q.owner(at)?.kind === 'measure' || (q.free(at) && (index.words.get((q.tokens[at] as Token).stem) ?? []).some((hit) => hit.kind === 'measure'));

  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!word) continue;
    if (THRESHOLD_WORDS.has(word) && q.isNumber(skipArticle(q, i + 1))) return THRESHOLD_MESSAGE;
    for (const phrase of THRESHOLD_PHRASES) {
      if (q.phraseAt(i, phrase) && q.isNumber(skipArticle(q, i + phrase.length))) return THRESHOLD_MESSAGE;
    }
    // "beat quota", "missed plan", "fell short of target", "hit 5 million".
    let object = THRESHOLD_VERBS.has(word) ? i + 1 : -1;
    let lead = word;
    for (const phrase of THRESHOLD_VERB_PHRASES) {
      if (!q.phraseAt(i, phrase)) continue;
      object = i + phrase.length;
      lead = 'short';
    }
    if (object >= 0) {
      const at = afterPossessive(object);
      const value = valueTarget(at, lead);
      if (value) return value;
      if (value === undefined && (TARGET_NOUNS.has(q.word(at)) || namesMeasure(at) || q.isNumber(at))) return THRESHOLD_MESSAGE;
    }
    // "over budget", "below plan", "ahead of target".
    if (TARGET_SIDES.has(word)) {
      const at = afterPossessive(q.word(i + 1) === 'of' ? i + 2 : i + 1);
      const value = valueTarget(at, word);
      if (value) return value;
      if (value === undefined && TARGET_NOUNS.has(q.word(at))) return THRESHOLD_MESSAGE;
    }
    if (isFieldWord(q, index, i)) continue;
    if (TARGET_WORDS.has(word)) return THRESHOLD_MESSAGE;
    if (SOFT_TARGET_WORDS.has(word)) {
      const before = q.word(i - 1) === 'the' ? q.word(i - 2) : q.word(i - 1);
      if (TARGET_LEADS.has(before)) return THRESHOLD_MESSAGE;
    }
  }
  return null;
}

function asksWindow(q: Question, index: Index): boolean {
  if (q.findPhrase(WINDOW_PHRASES)) return true;
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!word) continue;
    if (WINDOW_WORDS.has(word) && !isFieldWord(q, index, i)) return true;
    const next = q.text(i + 1);
    // "last 3 months", "past few weeks", "recent months".
    if (WINDOW_HEADS.has(word)) {
      const counted = isCount(q, i + 1) || WINDOW_SPANS.has(q.word(i + 1));
      if (counted && (PERIOD_UNITS.has(q.text(i + 2)) || PERIOD_UNITS.has(q.text(i + 3)))) return true;
      if (word === 'recent' && PERIOD_UNITS.has(next)) return true;
    }
    // "the first quarter", "second half".
    if (ORDINALS.has(word) && (next === 'half' || (PERIOD_UNITS.has(next) && PERIOD_UNITS.get(next) !== 'period'))) return true;
    // "after Oct 5", "before March", "through 2025". Not "from February through March": that names two periods.
    if (WINDOW_EDGES.has(word) && q.owner(i - 1)?.kind !== 'key') {
      const at = skipArticle(q, i + 1);
      if (q.mentionAt(at)?.kind === 'key' || isDateWord(q, at) || q.isNumber(at)) return true;
    }
  }
  return false;
}

function asksNegation(q: Question): boolean {
  return q.has(NEGATION_WORDS) >= 0 || q.findPhrase(NEGATION_PHRASES) !== null;
}

/** The phrase that depends on today's date ("last week", "Tuesday"), or null. */
function clockPhrase(q: Question): string | null {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!word) continue;
    if (CLOCK_WORDS.has(word) || WEEKDAYS.has(word)) return q.span(i, i + 1);
    const unit = PERIOD_UNITS.get(q.text(i + 1));
    if (CLOCK_HEADS.has(word) && unit && unit !== 'period') return q.span(i, i + 2);
    if (word === CLOCK_TAIL) {
      let from = i;
      while (from > 0 && i - from < 3 && (PERIOD_UNITS.has(q.text(from - 1)) || isCount(q, from - 1) || q.word(from - 1) === 'a')) from -= 1;
      return q.span(from, i + 1);
    }
  }
  return null;
}

/**
 * The refusal for an operator the question asks for, or null when it asks for none.
 * `thresholds: false` leaves thresholds and targets to the caller (a forecast question).
 */
export function operatorMessage(q: Question, index: Index, options: { thresholds?: boolean } = {}): string | null {
  if (asksShare(q, index)) return SHARE_MESSAGE;
  if (asksSignificance(q)) return SIGNIFICANCE_MESSAGE;
  if (asksRatio(q, index)) return RATIO_MESSAGE;
  // A forecast question may name a threshold: it is answered with the projection and its range,
  // and judged against the threshold only where the threshold is in the data.
  const threshold = options.thresholds === false ? null : thresholdMessage(q, index);
  if (threshold) return threshold;
  if (asksWindow(q, index)) return WINDOW_MESSAGE;
  if (asksNegation(q)) return NEGATION_MESSAGE;
  const clock = clockPhrase(q);
  return clock === null ? null : clockMessage(clock);
}
