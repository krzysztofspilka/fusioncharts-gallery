/**
 * Words of a question that read as a qualifier but matched nothing in the view.
 *
 * A qualifier is a filter value ("for South"), a date ("in 2025"), a counterpart
 * ("versus Germany") or a metric ("How much did profit change?"). When the view has no
 * such thing, answering anyway would answer a different question, so the words are
 * reported and the caller declines. Filler is not reported: politeness, hedges, words for
 * the screen, adjectives of size, and words for "what happened" ("the backlog").
 *
 * Only tokens that are still free can be reported, with one exception: "days of stock"
 * names a metric of its own even though "stock" is the measure. A causal factor, a
 * requested breakdown and every fixed phrase were reserved earlier and are never candidates.
 */
import { isDateWord, isYear } from './operators';
import { isGrammarWord } from './question';
import type { Index, Mention, Question, Span } from './question';
import type { Token } from './text';
import {
  COMPARISON, CONTRIBUTION, COVERAGE_UNITS, DATA_NOUNS, DETERMINERS, FILLER, GENERIC_NOUNS, IMPERATIVES, MAGNITUDE,
  MOVEMENT, NUMBER_WORDS, PERIOD_UNITS, PREPOSITIONS, QUANTITY_VERBS, RANK_ASC, RANK_DESC, SITUATION, SUMMARY,
  UNPOLARIZED, VERBS, WEAK_MOVEMENT,
} from './vocabulary';

export interface UnboundContext {
  /** True when the question names a measure of the view. */
  measureBound: boolean;
  /** "…by sales" after a ranking: a measure the view does not have. */
  unknownMeasures: readonly Span[];
  /** Mentions that matched the lexicon but could not be used (a third date, say). */
  unused: readonly Mention[];
  /** Positions of words that several measures share ("incidents"): known, though not bound. */
  known: readonly number[];
  /** True when the measure asked about is a level at a point in time (stock on hand, headcount). */
  stock: boolean;
  /** Every word of that measure's names, as stems. */
  measureWords: ReadonlySet<string>;
}

const INNER_LINKS: ReadonlySet<string> = new Set(['to', 'of', 'per']);
const JOINERS: ReadonlySet<string> = new Set(['and', 'or', 'vs', 'versus']);
const TO_LEADS: ReadonlySet<string> = new Set(['compared', 'relative', 'happened']);
const BE: ReadonlySet<string> = new Set(['is', 'was', 'are', 'were']);
const METRIC_HEADS: ReadonlySet<string> = new Set([...SUMMARY, 'compare', 'comparing']);
const MAX_PHRASE = 4;

export function findUnbound(q: Question, index: Index, context: UnboundContext): Span[] {
  const spans: Span[] = [];
  const n = q.length;
  const known = new Set(context.known);
  const text = (at: number): string => q.word(at);
  /** The hyphenated word a free token is part of: "sell-through" is one noun, whatever its halves are. */
  const compound = (at: number): Span | null => (q.free(at) ? q.compound(at) : null);
  const verbForm = (word: string): boolean => VERBS.has(word) && (word.endsWith('ed') || word.endsWith('ing'));

  /**
   * A free word that can be a noun where a noun is expected. Words that are verbs elsewhere
   * ("costs", "leads", "records") count: after "summarize" or "the most" they name a metric.
   */
  const nounish = (at: number): boolean => {
    if (known.has(at)) return false;
    if (compound(at)) return true;
    const word = text(at);
    return word.length >= 2 && (q.tokens[at] as Token).number === undefined && !isGrammarWord(word) && !verbForm(word);
  };
  /** A free token that could be part of a name: a noun or a number. */
  const nameWord = (at: number): boolean => nounish(at) || (q.isNumber(at) && !known.has(at)) || isDateWord(q, at);
  /**
   * A name word that is not filler: something the question asks for. A bare count ("the 2
   * regions") asks for nothing; a year does.
   */
  const asks = (at: number): boolean => {
    if (isDateWord(q, at) || isYear(q, at)) return true;
    if (compound(at)) return true;
    const word = text(at);
    if (!nounish(at) || NUMBER_WORDS.has(word)) return false;
    return !FILLER.has(word) && !MAGNITUDE.has(word) && !IMPERATIVES.has(word) && !SITUATION.has(word) && !GENERIC_NOUNS.has(word);
  };
  const qualifies = ([from, to]: Span): boolean => {
    for (let i = from; i < to; i += 1) if (asks(i)) return true;
    return false;
  };
  /** A span widened so that it never cuts a hyphenated word in two. */
  const whole = ([from, to]: Span): Span => [compound(from)?.[0] ?? from, compound(to - 1)?.[1] ?? to];
  /**
   * A number where a date or a value is expected ("on the 15th", "from 100 to 120") fits no
   * key either. A count of things ("for 2 regions", "in 3 months") is not a qualifier.
   */
  const namesNumber = ([from, to]: Span): boolean => {
    for (let i = from; i < to; i += 1) if (!q.isNumber(i)) return false;
    const next = q.owner(to);
    return next?.kind !== 'dimension' && !GENERIC_NOUNS.has(text(to)) && !PERIOD_UNITS.has(q.text(to));
  };
  const add = (span: Span | null, numbers = false): boolean => {
    if (!span || span[1] <= span[0] || !(qualifies(span) || (numbers && namesNumber(span)))) return false;
    spans.push(whole(span));
    return true;
  };

  /** The noun phrase that starts at `at`, after its determiners. `links` lets "time to hire" through. */
  const phraseAt = (at: number, links: boolean): Span | null => {
    let start = at;
    while (DETERMINERS.has(text(start))) start += 1;
    let end = start;
    while (end < n && end - start < MAX_PHRASE) {
      if (nameWord(end)) end += 1;
      else if (links && end > start && INNER_LINKS.has(text(end)) && nameWord(end + 1)) end += 2;
      else break;
    }
    return end > start ? [start, end] : null;
  };
  /** The noun phrase that ends just before `at`, behind any light verb ("did costs go up"). */
  const phraseBefore = (at: number): Span | null => {
    let end = at;
    while (end > 0 && VERBS.has(text(end - 1)) && !compound(end - 1)) end -= 1;
    let start = end;
    while (start > 0 && end - start < MAX_PHRASE && nameWord(start - 1)) start -= 1;
    return start < end ? [start, end] : null;
  };

  // ── Dates that fit no key: "in April" when April is absent, "in 2025" on a monthly axis ──
  for (let i = 0; i < n; i += 1) {
    if (!isDateWord(q, i)) continue;
    let from = i;
    let to = i + 1;
    if (q.isNumber(from - 1) && !isDateWord(q, from - 1)) from -= 1;
    while (to < n && (isDateWord(q, to) || q.isNumber(to))) to += 1;
    spans.push([from, to]);
    i = to - 1;
  }

  // ── Objects of a preposition: "for South", "in Germany", "versus plan", "since launch" ──
  let fromSeen = false;
  let betweenSeen = false;
  for (let i = 0; i < n; i += 1) {
    const word = text(i);
    if (!word || compound(i)) continue;
    if (word === 'from') fromSeen = true;
    if (word === 'between') betweenSeen = true;
    const before = q.owner(i - 1);
    const afterName = before?.kind === 'key' || before?.kind === 'value' || isDateWord(q, i - 1) || q.isNumber(i - 1);
    const isPreposition =
      PREPOSITIONS.has(word) ||
      (word === 'to' && (fromSeen || afterName || TO_LEADS.has(text(i - 1)))) ||
      (word === 'and' && betweenSeen);
    if (!isPreposition) continue;
    let object = phraseAt(i + 1, false);
    // "South vs West": the side before the word is a counterpart too.
    if (word === 'vs' || word === 'versus') add(phraseBefore(i));
    // "for South and North": each name after the first.
    while (object) {
      add(object, true);
      const next = object[1];
      object = JOINERS.has(text(next)) ? phraseAt(next + 1, false) : null;
    }
  }

  // ── A proper noun in the middle of a sentence: "Did Germany improve?" ──
  if (q.mixedCase) {
    let capitals = 0;
    for (let i = 0; i < n; i += 1) if (q.capitalized(i)) capitals += 1;
    const titleCase = n >= 4 && capitals / n >= 0.6;
    for (let i = 0; !titleCase && i < n; i += 1) {
      if (!q.plain(i) || known.has(i) || !q.capitalized(i) || q.opensSentence(i) || !asks(i)) continue;
      let to = i + 1;
      while (to < n && q.capitalized(to) && !known.has(to) && (q.plain(to) || q.isNumber(to))) to += 1;
      spans.push(whole([i, to]));
      i = to - 1;
    }
  }

  // ── A metric after a superlative or an adjective of size: "the highest profit", "high sell-through" ──
  // This holds even when another measure is named: "little stock and high sell-through" asks for both.
  if (!index.unnamedMeasure) {
    for (let i = 0; i < n; i += 1) {
      const word = text(i);
      if (RANK_DESC.has(word) || RANK_ASC.has(word) || MAGNITUDE.has(word)) add(phraseAt(i + 1, true));
    }
  }

  // ── A metric the view does not have ──
  if (!context.measureBound && !index.unnamedMeasure) {
    for (let i = 0; i < n; i += 1) {
      const word = text(i);
      if (!word || compound(i)) continue;
      // "Which plan converts best?": the verb is the metric.
      if ((RANK_DESC.has(word) || RANK_ASC.has(word)) && !nameWord(i + 1)) {
        const at = text(i - 1) === 'the' ? i - 2 : i - 1;
        if (q.plain(at) && !known.has(at)) add([at, at + 1]);
      }
      // "How much did profit change?", "Did margin improve?", "profit growth".
      if (MOVEMENT.has(word) || WEAK_MOVEMENT.has(word)) add(phraseBefore(i));
      // "the change of headcount", "sum of costs", "a breakdown of profit".
      if (text(i + 1) === 'of' && (MOVEMENT.has(word) || COMPARISON.has(word) || SUMMARY.has(word) || word === 'breakdown')) {
        add(phraseAt(i + 2, true));
      }
      // "Summarize costs", "total headcount", "compare profit".
      if (METRIC_HEADS.has(word)) add(phraseAt(i + 1, true));
      // "How many contacts…", "How much profit…".
      if (word === 'how' && (text(i + 1) === 'many' || text(i + 1) === 'much')) add(phraseAt(i + 2, true));
      // "What is the time to hire…".
      if (word === 'whats' || (word === 'what' && BE.has(text(i + 1)))) add(phraseAt(word === 'whats' ? i + 1 : i + 2, true));
      if (word === 'happened' && (text(i + 1) === 'to' || text(i + 1) === 'with')) add(phraseAt(i + 2, true));
      // "contributed most to profit", "what drove profit".
      if (CONTRIBUTION.has(word)) {
        let at = i + 1;
        while (text(at) === 'the' || text(at) === 'most' || text(at) === 'least') at += 1;
        add(phraseAt(text(at) === 'to' ? at + 1 : at, true));
      }
    }
    for (const span of context.unknownMeasures) add(span);
  }

  // ── A word in front of the measure that narrows it: "net revenue", "breached incidents" ──
  if (!index.unnamedMeasure) {
    const anchors = [...context.known];
    for (const mention of q.mentions) if (mention.kind === 'measure' && !mention.inFactor) anchors.push(mention.from);
    for (const anchor of anchors) {
      let from = anchor;
      while (from > 0 && anchor - from < 2 && q.plain(from - 1) && !known.has(from - 1) && asks(from - 1)) from -= 1;
      if (from < anchor) spans.push(whole([from, anchor]));
    }
  }

  // ── A verb that names a quantity of its own, asked of a level: "sold the most units" of stock on hand ──
  if (context.stock && !index.unnamedMeasure) {
    for (let i = 0; i < n; i += 1) {
      if (!QUANTITY_VERBS.has(text(i)) || compound(i)) continue;
      if (!context.measureWords.has((q.tokens[i] as Token).stem)) spans.push([i, i + 1]);
    }
  }

  // ── How long a level lasts: "days of cover", "weeks of supply", "days of stock" ──
  for (let i = 0; i + 2 < n; i += 1) {
    if (!COVERAGE_UNITS.has(text(i)) || text(i + 1) !== 'of' || DATA_NOUNS.has(q.text(i + 2))) continue;
    const named = q.mentionAt(i + 2);
    const noun = named ? ([i + 2, named.to] as Span) : phraseAt(i + 2, false);
    if (noun) spans.push([i, noun[1]]);
  }

  // ── Superlatives with no direction of their own: "fastest", "most efficient" ──
  for (let i = 0; i < n; i += 1) {
    if (!UNPOLARIZED.has(text(i))) continue;
    const lead = text(i - 1);
    spans.push([lead === 'most' || lead === 'least' ? i - 1 : i, i + 1]);
  }

  for (const mention of context.unused) spans.push([mention.from, mention.to]);
  return merge(spans);
}

/** In reading order, without repeats, and without spans that lie inside another. */
function merge(spans: Span[]): Span[] {
  const sorted = [...spans].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const out: Span[] = [];
  for (const span of sorted) {
    const last = out[out.length - 1];
    if (last && span[0] >= last[0] && span[1] <= last[1]) continue;
    if (last && span[0] < last[1]) {
      last[1] = Math.max(last[1], span[1]);
      continue;
    }
    out.push([span[0], span[1]]);
  }
  return out;
}
