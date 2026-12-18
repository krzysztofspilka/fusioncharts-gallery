/**
 * The state of one question while it is read, and the alias index it is read against.
 *
 * A question is a list of tokens. Each token is either free, reserved by a fixed phrase
 * ("month over month", "top 5", a causal factor), or part of a mention: a span bound to
 * something in the lexicon.
 */
import type { Lexicon, TimeGrain } from '../types';
import { MAX_ALIAS_LENGTH, MAX_PHRASE_TOKENS, fieldAliases, tokenize } from './text';
import type { Token } from './text';
import {
  GENERIC_FIELD_WORDS, KEYWORDS, MOVEMENT, RATIO_NAME_WORDS, STOCK_NAME_WORDS, STOP, UNNAMED_MEASURE_WORDS, VERBS,
} from './vocabulary';

/** An axis entry. A time field may carry its other names (see lexicon.ts). */
export type Axis = Lexicon['axes'][number] & { aliases?: string[] };
/** A measure entry, with its kind when the lexicon was built from a model (see lexicon.ts). */
type Measure = Lexicon['measures'][number] & { aggregation?: 'sum' | 'balance'; isRate?: true };

/** What a measure is, as far as a question is concerned. */
export interface MeasureTraits {
  /** A level at a point in time: stock on hand, headcount, backlog. */
  stock: boolean;
  /** A ratio or a rate: cost per lead, conversion rate. */
  ratio: boolean;
}

/** A key on one time axis. `axis` indexes `Index.timeAxes`: two entries can share a field. */
export interface KeyRef { axis: number; key: string }
export interface ValueRef { field: string; value: string }

/** One span of the question bound to something in the lexicon. */
export interface Mention {
  from: number;
  to: number;
  /**
   * measure, dimension   a field of the view
   * axis                 a time axis named by its label or an alias ("posting date")
   * key                  a key on a time axis
   * value                a dimension value
   * shared               a name that two or more fields answer to: bound to none of them
   */
  kind: 'measure' | 'dimension' | 'axis' | 'key' | 'value' | 'shared';
  /** measure, dimension, axis: the field. */
  field?: string;
  /** shared: every field the name could mean. */
  fields?: string[];
  /** key: every time-axis key this span can stand for ("march" fits one key per year). */
  keys?: KeyRef[];
  /** value: the dimension values this span can stand for (one per field). */
  values?: ValueRef[];
  /** Part of a causal factor: named, but not something to bind. */
  inFactor?: boolean;
}

/** A half-open range of token positions. */
export type Span = [from: number, to: number];

type Raw<T> = T & { raw: string };
/** What one alias can mean. Lists are created on first use: most aliases mean one thing. */
interface Entry {
  measures?: Raw<{ field: string }>[];
  dimensions?: Raw<{ field: string }>[];
  /** Time axes named by this phrase. */
  axes?: Raw<{ field: string }>[];
  keys?: Raw<KeyRef>[];
  values?: Raw<ValueRef>[];
}

export interface WordHit { kind: 'measure' | 'dimension'; field: string }

export interface Index {
  /** Alias (as stems) → what it can mean. */
  phrases: Map<string, Entry>;
  /**
   * Values spelled like a grammar word ("US", "IT", "IN"), by their literal form. They are
   * matched only as typed, capitals included, so "us" and "it" stay ordinary words.
   */
  exact: Map<string, ValueRef[]>;
  maxTokens: number;
  /** A distinctive word of a field name → every field whose name has it. */
  words: Map<string, WordHit[]>;
  /** Words for movement that are part of a measure's name ("growth" in "growth rate") → those measures. */
  movementWords: Map<string, string[]>;
  /** Field → every word of its names, as stems. */
  fieldWords: Map<string, Set<string>>;
  traits: Map<string, MeasureTraits>;
  /** Dimension or category-axis field → its values. */
  valuesOf: Map<string, string[]>;
  timeAxes: Axis[];
  /** Fields that can serve as a category axis for a comparison. */
  categoryFields: Set<string>;
  labels: Map<string, string>;
  /** Stems that name a time axis itself: its label and its field name. */
  timeNames: Set<string>;
  /** The grains the rows are kept in, one per time field. */
  rowGrains: Set<TimeGrain>;
  /** Grains declared for periods that are coarser than the rows (daily rows, monthly periods). */
  periodGrains: Set<TimeGrain>;
  /** True when the view's only measure has no name of its own ("Value"). */
  unnamedMeasure: boolean;
}

export const isGrammarWord = (text: string): boolean => STOP.has(text) || KEYWORDS.has(text);

type AliasWord = Pick<Token, 'text' | 'stem' | 'number'>;
/** Aliases that are already lower-case words and digits take a shortcut past the tokenizer. */
const SIMPLE_ALIAS = /^[a-z0-9 -]+$/;
const SIMPLE_SEPARATORS = /[ -]/;
const LOWER_CASE_LETTER = /\p{Ll}/u;
const UPPER_CASE_LETTER = /\p{Lu}/u;
const SENTENCE_END = /[.!?:;]/;

export function buildIndex(lexicon: Lexicon): Index {
  const phrases = new Map<string, Entry>();
  const exact = new Map<string, ValueRef[]>();
  const words = new Map<string, WordHit[]>();
  const movementWords = new Map<string, string[]>();
  const fieldWords = new Map<string, Set<string>>();
  const traits = new Map<string, MeasureTraits>();
  const valuesOf = new Map<string, string[]>();
  const labels = new Map<string, string>();
  const timeNames = new Set<string>();
  let maxTokens = 1;

  // Aliases repeat the same few words ("march", "2026"), so each word is normalized once.
  const wordCache = new Map<string, AliasWord | null>();
  const aliasWords = (alias: string): AliasWord[] => {
    if (!SIMPLE_ALIAS.test(alias)) return tokenize(alias);
    const out: AliasWord[] = [];
    for (const part of alias.split(SIMPLE_SEPARATORS)) {
      if (part.length === 0) continue;
      let word = wordCache.get(part);
      if (word === undefined) {
        word = tokenize(part)[0] ?? null;
        wordCache.set(part, word);
      }
      if (word) out.push(word);
    }
    return out;
  };

  const entryFor = (alias: string): { entry: Entry; raw: string; tokens: AliasWord[] } | null => {
    if (typeof alias !== 'string' || alias.length === 0 || alias.length > MAX_ALIAS_LENGTH) return null;
    const tokens = aliasWords(alias);
    if (tokens.length === 0 || tokens.length > MAX_PHRASE_TOKENS) return null;
    const first = tokens[0] as AliasWord;
    // A lone grammar word never names anything.
    if (tokens.length === 1 && STOP.has(first.text)) return null;
    let key = first.stem;
    let raw = first.text;
    for (let i = 1; i < tokens.length; i += 1) {
      const token = tokens[i] as AliasWord;
      key += ` ${token.stem}`;
      raw += ` ${token.text}`;
    }
    let entry = phrases.get(key);
    if (!entry) {
      entry = {};
      phrases.set(key, entry);
    }
    if (tokens.length > maxTokens) maxTokens = tokens.length;
    return { entry, raw, tokens };
  };

  let namedMeasureWords = 0;
  const addField = (kind: 'measure' | 'dimension', field: string, aliases: readonly string[]): void => {
    for (const alias of aliases) {
      const found = entryFor(alias);
      if (!found) continue;
      const list = kind === 'measure' ? (found.entry.measures ??= []) : (found.entry.dimensions ??= []);
      if (!list.some((hit) => hit.field === field && hit.raw === found.raw)) list.push({ field, raw: found.raw });
      const own = fieldWords.get(field) ?? new Set<string>();
      fieldWords.set(field, own);
      for (const token of found.tokens) {
        own.add(token.stem);
        if (kind === 'measure' && token.number === undefined && !UNNAMED_MEASURE_WORDS.has(token.text)) namedMeasureWords += 1;
        if (kind === 'measure' && MOVEMENT.has(token.text)) {
          const fields = movementWords.get(token.text) ?? [];
          if (!fields.includes(field)) fields.push(field);
          movementWords.set(token.text, fields);
        }
        if (token.number !== undefined || token.text.length < 3) continue;
        if (isGrammarWord(token.text) || GENERIC_FIELD_WORDS.has(token.text)) continue;
        const known = words.get(token.stem) ?? [];
        if (!known.some((hit) => hit.kind === kind && hit.field === field)) known.push({ kind, field });
        words.set(token.stem, known);
      }
    }
  };

  const addExact = (field: string, value: string): void => {
    if (value.length > MAX_ALIAS_LENGTH) return;
    const tokens = tokenize(value);
    const token = tokens[0];
    if (tokens.length !== 1 || !token || !STOP.has(token.text)) return;
    const literal = value.slice(token.start, token.end);
    if (literal === literal.toLowerCase()) return;
    const list = exact.get(literal) ?? [];
    if (!list.some((hit) => hit.field === field)) list.push({ field, value });
    exact.set(literal, list);
  };

  // A value that is also a keyword ("Forecast", "Lost") is still a value: the data comes first.
  const addValue = (field: string, value: string, alias: string): void => {
    const found = entryFor(alias);
    if (!found) {
      addExact(field, value);
      return;
    }
    // The first value of a field to claim a form keeps it.
    const list = (found.entry.values ??= []);
    if (!list.some((hit) => hit.field === field && hit.raw === found.raw)) list.push({ field, value, raw: found.raw });
  };

  for (const measure of lexicon.measures as readonly Measure[]) {
    labels.set(measure.field, measure.label);
    addField('measure', measure.field, measure.aliases);
    // What the model says about the measure wins; without it, its names are the only clue.
    const named = (set: ReadonlySet<string>): boolean => measure.aliases.some((alias) => tokenize(alias).some((token) => set.has(token.text)));
    traits.set(measure.field, {
      stock: measure.aggregation === 'balance' || (measure.aggregation === undefined && named(STOCK_NAME_WORDS)),
      ratio: measure.isRate === true || (measure.aggregation !== 'sum' && named(RATIO_NAME_WORDS)),
    });
  }
  for (const dimension of lexicon.dimensions) {
    labels.set(dimension.field, dimension.label);
    addField('dimension', dimension.field, dimension.aliases);
  }
  const noteValue = (field: string, value: string): void => {
    const list = valuesOf.get(field) ?? [];
    if (!list.includes(value)) list.push(value);
    valuesOf.set(field, list);
  };
  for (const dimension of lexicon.dimensions) {
    for (const value of dimension.values) {
      addValue(dimension.field, value, value);
      noteValue(dimension.field, value);
    }
  }

  const timeAxes: Axis[] = [];
  const categoryFields = new Set<string>();
  const rowGrains = new Set<TimeGrain>();
  const periodGrains = new Set<TimeGrain>();
  const timeFields = new Set<string>();
  for (const axis of lexicon.axes as readonly Axis[]) {
    if (!labels.has(axis.field)) labels.set(axis.field, axis.label);
    if (axis.kind === 'category') {
      categoryFields.add(axis.field);
      for (const item of axis.keys) {
        noteValue(axis.field, item.key);
        for (const alias of item.aliases) addValue(axis.field, item.key, alias);
      }
      continue;
    }
    const position = timeAxes.length;
    timeAxes.push(axis);
    // The first entry for a field is the grain its rows are kept in; a later one is its declared periods.
    if (axis.grain) (timeFields.has(axis.field) ? periodGrains : rowGrains).add(axis.grain);
    timeFields.add(axis.field);
    for (const item of axis.keys) {
      for (const alias of item.aliases) {
        const found = entryFor(alias);
        if (!found) continue;
        const list = (found.entry.keys ??= []);
        if (!list.some((hit) => hit.axis === position && hit.key === item.key)) {
          list.push({ axis: position, key: item.key, raw: found.raw });
        }
      }
    }
    // One word names the axis wherever a time noun can stand ("which week…"). A longer name
    // ("posting date", "as of date") is matched as a phrase, like any other field name.
    for (const alias of axis.aliases ?? fieldAliases(axis.field, axis.label)) {
      const tokens = tokenize(alias);
      if (tokens.length === 1) {
        timeNames.add((tokens[0] as Token).stem);
        continue;
      }
      const found = entryFor(alias);
      if (!found) continue;
      const list = (found.entry.axes ??= []);
      if (!list.some((hit) => hit.field === axis.field && hit.raw === found.raw)) list.push({ field: axis.field, raw: found.raw });
    }
  }

  return {
    phrases, exact, maxTokens, words, movementWords, fieldWords, traits, valuesOf, timeAxes, categoryFields, labels, timeNames,
    rowGrains, periodGrains,
    unnamedMeasure: lexicon.measures.length === 1 && namedMeasureWords === 0,
  };
}

// ───────── The question being read ─────────

export class Question {
  readonly tokens: Token[];
  /** Parallel to `tokens`: the mention a token belongs to, "reserved", or null while free. */
  readonly taken: (Mention | 'reserved' | null)[];
  readonly mentions: Mention[] = [];
  /** False for a question typed entirely in capitals, where spelling cannot tell "IT" from "it". */
  readonly mixedCase: boolean;

  constructor(readonly source: string) {
    this.tokens = tokenize(source);
    this.taken = this.tokens.map(() => null);
    this.mixedCase = LOWER_CASE_LETTER.test(source);
  }

  get length(): number {
    return this.tokens.length;
  }

  free(index: number): boolean {
    return index >= 0 && index < this.tokens.length && this.taken[index] === null;
  }

  /** The token's text while it is free, otherwise "". */
  word(index: number): string {
    return this.free(index) ? (this.tokens[index] as Token).text : '';
  }

  /** The token's text whatever its state, or "" out of range. */
  text(index: number): string {
    return index >= 0 && index < this.tokens.length ? (this.tokens[index] as Token).text : '';
  }

  isNumber(index: number): boolean {
    return this.free(index) && (this.tokens[index] as Token).number !== undefined;
  }

  /** Free, and a content word: not grammar, not a keyword, not a number. */
  plain(index: number): boolean {
    const text = this.word(index);
    if (text.length < 2) return false;
    return (this.tokens[index] as Token).number === undefined && !isGrammarWord(text) && !VERBS.has(text);
  }

  mentionAt(index: number): Mention | null {
    const owner = index >= 0 && index < this.tokens.length ? this.taken[index] : null;
    return owner !== null && owner !== undefined && owner !== 'reserved' && owner.from === index ? owner : null;
  }

  /** The mention that token `index` belongs to, if any. */
  owner(index: number): Mention | null {
    const owner = index >= 0 && index < this.tokens.length ? this.taken[index] : null;
    return owner !== null && owner !== undefined && owner !== 'reserved' ? owner : null;
  }

  reserved(index: number): boolean {
    return index >= 0 && index < this.tokens.length && this.taken[index] === 'reserved';
  }

  reserve(from: number, to: number): void {
    for (let i = from; i < to; i += 1) if (this.taken[i] === null) this.taken[i] = 'reserved';
  }

  take(mention: Mention): Mention {
    for (let i = mention.from; i < mention.to; i += 1) this.taken[i] = mention;
    this.mentions.push(mention);
    return mention;
  }

  /** Index of the first free token in `set`, or -1. */
  has(set: ReadonlySet<string>): number {
    for (let i = 0; i < this.tokens.length; i += 1) if (this.taken[i] === null && set.has((this.tokens[i] as Token).text)) return i;
    return -1;
  }

  phraseAt(index: number, phrase: readonly string[]): boolean {
    for (let k = 0; k < phrase.length; k += 1) if (this.word(index + k) !== phrase[k]) return false;
    return true;
  }

  /** Where the first of `list` starts on free tokens, with its length, or null. */
  findPhrase(list: readonly (readonly string[])[]): { at: number; length: number } | null {
    for (let i = 0; i < this.tokens.length; i += 1) {
      if (this.taken[i] !== null) continue;
      for (const phrase of list) if (this.phraseAt(i, phrase)) return { at: i, length: phrase.length };
    }
    return null;
  }

  /** The literal text from token `from` up to (not including) token `to`. */
  span(from: number, to: number): string {
    return this.source.slice((this.tokens[from] as Token).start, (this.tokens[to - 1] as Token).end);
  }

  /** True when the token is typed with a capital first letter. */
  capitalized(index: number): boolean {
    const token = this.tokens[index];
    return token !== undefined && UPPER_CASE_LETTER.test(this.source.charAt(token.start));
  }

  /** True when tokens `index` and `index + 1` are written as one hyphenated word: "sell-through". */
  joined(index: number): boolean {
    const left = this.tokens[index];
    const right = this.tokens[index + 1];
    if (!left || !right) return false;
    const between = this.source.slice(left.end, right.start);
    return between === '-' || between === '\u2011';
  }

  /**
   * The hyphenated word that token `index` is part of, when every part of it is still free
   * and it is not made of grammar words alone ("sell-through", not "up-to").
   */
  compound(index: number): Span | null {
    let from = index;
    let to = index + 1;
    while (from > 0 && this.joined(from - 1)) from -= 1;
    while (to < this.tokens.length && this.joined(to - 1)) to += 1;
    if (to - from < 2) return null;
    let content = false;
    for (let i = from; i < to; i += 1) {
      if (!this.free(i)) return null;
      content ||= !isGrammarWord((this.tokens[i] as Token).text);
    }
    return content ? [from, to] : null;
  }

  /** True for the first word of the question or of a sentence in it. */
  opensSentence(index: number): boolean {
    if (index <= 0) return true;
    const previous = this.tokens[index - 1] as Token;
    const token = this.tokens[index] as Token;
    return SENTENCE_END.test(this.source.slice(previous.end, token.start));
  }
}

// ───────── Entities ─────────

function resolveEntry(entry: Entry, raw: string, from: number, to: number): Mention {
  const exact = <T extends { raw: string }>(hits: T[]): T[] => {
    const same = hits.filter((hit) => hit.raw === raw);
    return same.length > 0 ? same : hits;
  };
  // A name that two fields answer to is bound to neither.
  const named = exact([...(entry.measures ?? []), ...(entry.dimensions ?? []), ...(entry.axes ?? [])]);
  const fields = [...new Set(named.map((hit) => hit.field))];
  if (fields.length > 1) return { from, to, kind: 'shared', fields };
  if (entry.measures?.length) return { from, to, kind: 'measure', field: (exact(entry.measures)[0] as { field: string }).field };
  if (entry.dimensions?.length) return { from, to, kind: 'dimension', field: (exact(entry.dimensions)[0] as { field: string }).field };
  if (entry.axes?.length) return { from, to, kind: 'axis', field: (exact(entry.axes)[0] as { field: string }).field };
  if (entry.keys?.length) return { from, to, kind: 'key', keys: exact(entry.keys).map(({ axis, key }) => ({ axis, key })) };
  return { from, to, kind: 'value', values: exact(entry.values ?? []).map(({ field, value }) => ({ field, value })) };
}

/** Bind the longest alias at each position, left to right. */
export function scanEntities(q: Question, index: Index): void {
  const n = q.length;
  let i = 0;
  while (i < n) {
    let advanced = 1;
    if (q.free(i)) {
      const longest = Math.min(index.maxTokens, n - i);
      let stems = '';
      let raws = '';
      const candidates: { key: string; raw: string }[] = [];
      for (let size = 1; size <= longest && q.free(i + size - 1); size += 1) {
        const token = q.tokens[i + size - 1] as Token;
        stems = size === 1 ? token.stem : `${stems} ${token.stem}`;
        raws = size === 1 ? token.text : `${raws} ${token.text}`;
        candidates.push({ key: stems, raw: raws });
      }
      for (let size = candidates.length; size >= 1; size -= 1) {
        const candidate = candidates[size - 1] as { key: string; raw: string };
        const entry = index.phrases.get(candidate.key);
        if (!entry) continue;
        q.take(resolveEntry(entry, candidate.raw, i, i + size));
        advanced = size;
        break;
      }
      const sameSpelling = q.free(i) && index.exact.size > 0 && q.mixedCase ? index.exact.get(q.span(i, i + 1)) : undefined;
      if (sameSpelling) q.take({ from: i, to: i + 1, kind: 'value', values: sameSpelling.map(({ field, value }) => ({ field, value })) });
    }
    i += advanced;
  }
}
