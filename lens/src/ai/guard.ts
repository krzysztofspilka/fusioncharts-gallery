/**
 * The number guard: the model's words may carry no figure Lens did not compute.
 *
 * Every number, percentage, money amount and date in a reply is read out of it and must
 * match a value present in the claims of this conversation's checks, in any of the forms
 * Lens writes that value: the exact decimal, the formatted measure or change, the signed or
 * unsigned percentage, the dates of the observations. Lens's own sentences count as
 * claims, since every figure in them comes from one.
 *
 * A sentence with a figure that matches nothing, or a change stated in the wrong direction
 * ("rose by $15,000" when it fell), is replaced by one of the engine's own sentences, or
 * removed when there is none left to use, and the reply is marked corrected.
 *
 * Names that merely contain digits (a category "Store 12", a metric "AR over 60") are taken
 * out before reading, so they are not mistaken for figures.
 *
 * Estimates. The figures of an estimate (a forecast, a trend, a range, a correlation) and a
 * statistic that is not exact (a mean that does not terminate) may be quoted, but only in a
 * sentence that says so: "about", "roughly", "approximately", "estimate", "would be". A
 * sentence that states one as fact is replaced by Lens's own sentence for it.
 */
import type { EstimateResult, RenderedEstimate } from '../estimates/types';
import type { Claim, Formatter, MetricRef } from '../types';
import { formatClaim, formatFigure } from './tools';

type DateParts = { year?: number; month?: number; day?: number };

export interface FigureToken {
  text: string;
  kind: 'number' | 'percent' | 'date' | 'year';
  /** Normalized absolute decimal, for number, percent and year. */
  value?: string;
  /** Possible readings of a date (a numeric date may be day-first or month-first). */
  dates?: DateParts[];
}

export interface AllowedFigures {
  numbers: Set<string>;
  percents: Set<string>;
  dates: DateParts[];
  /** Signed change values, for the direction check: absolute value to the signs seen. */
  changes: Map<string, Set<'up' | 'down'>>;
  /** Estimate figures: allowed only in a sentence that carries a hedge. */
  hedged: { numbers: Set<string>; percents: Set<string> };
}

/** Words that mark a figure as an estimate in the sentence that quotes it. */
export const HEDGE = /\b(about|around|roughly|approximately|approx|estimated?|estimates?|estimating|would|projected|projection|forecasts?|forecasted|likely range|range)\b|~|≈/i;

export const hasHedge = (sentence: string): boolean => HEDGE.test(sentence);

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** Month names as written in English prose: capitalized, full or abbreviated. */
const MONTH_PATTERN = '(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)';

function monthNumber(name: string): number {
  const lower = name.toLowerCase();
  return MONTHS.findIndex((month) => month.startsWith(lower.slice(0, 3))) + 1;
}

/** "0012.500" → "12.5"; "-15000" → "15000" (absolute). Input: digits with an optional fraction. */
export function normalizeDecimal(integer: string, fraction = ''): string {
  const int = integer.replace(/^0+(?=\d)/, '') || '0';
  const frac = fraction.replace(/0+$/, '');
  return frac === '' ? int : `${int}.${frac}`;
}

function absDecimal(value: string): string | null {
  const match = /^[-+]?(\d+)(?:\.(\d+))?$/.exec(value.trim());
  return match ? normalizeDecimal(match[1] as string, match[2] ?? '') : null;
}

/** Multiply a decimal by 10^places. */
function shift(integer: string, fraction: string, places: number): string {
  const digits = integer + fraction.padEnd(places, '0');
  const point = integer.length + places;
  return normalizeDecimal(digits.slice(0, point), digits.slice(point));
}

const separatorCache = new Map<string, { group: string; decimal: string }>();

function separators(locale: string): { group: string; decimal: string } {
  let found = separatorCache.get(locale);
  if (!found) {
    found = { group: ',', decimal: '.' };
    try {
      for (const part of new Intl.NumberFormat(locale, { useGrouping: true }).formatToParts(1234567.5)) {
        if (part.type === 'group') found.group = part.value;
        if (part.type === 'decimal') found.decimal = part.value;
      }
    } catch {
      /* keep the English separators */
    }
    separatorCache.set(locale, found);
  }
  return found;
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function numberPattern(locale: string): RegExp {
  const { group, decimal } = separators(locale);
  // Grouping characters a reply may use: the locale's, a comma when the decimal is a point,
  // and the no-break spaces numbers are written with.
  const groups = new Set([group, ' ', ' ']);
  if (decimal !== ',') groups.add(',');
  const g = `[${[...groups].map(escape).join('')}]`;
  const d = escape(decimal);
  return new RegExp(
    `(?<![\\p{L}\\p{N}_])(\\d{1,3}(?:${g}\\d{3})+|\\d+)(?:${d}(\\d+))?` +
      '(?:(st|nd|rd|th)(?![\\p{L}])|\\s?(k|K|m|M|bn|BN)(?![\\p{L}])|\\s(thousand|million|billion)\\b)?' +
      '(\\s?(?:%|percent\\b|per cent\\b|percentage points?\\b|pp\\b))?' +
      '(?![\\p{L}\\p{N}_])',
    'gu',
  );
}

const MULTIPLIER: Readonly<Record<string, number>> = { k: 3, thousand: 3, m: 6, million: 6, bn: 9, billion: 9 };

const blank = (text: string, start: number, length: number): string =>
  text.slice(0, start) + ' '.repeat(length) + text.slice(start + length);

/** Every figure in `text`. `masks` are names that may contain digits and are not figures. */
export function figuresIn(input: string, locale: string, masks: readonly string[] = []): FigureToken[] {
  let text = input;
  // Longest names first, so "Store 12 North" is taken out before "Store 12".
  for (const mask of [...masks].filter((item) => /\d/.test(item)).sort((a, b) => b.length - a.length)) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(mask)}(?![\\p{L}\\p{N}])`, 'giu');
    text = text.replace(pattern, (found) => ' '.repeat(found.length));
  }
  const tokens: FigureToken[] = [];
  const take = (pattern: RegExp, read: (match: RegExpExecArray) => FigureToken | null): void => {
    for (const match of [...text.matchAll(pattern)]) {
      const token = read(match);
      if (!token) continue;
      tokens.push(token);
      text = blank(text, match.index ?? 0, match[0].length);
    }
  };

  // ISO dates and months: 2026-03, 2026-03-31.
  take(/(?<![\w-])(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?(?![\w-])/g, (m) => ({
    text: m[0],
    kind: 'date',
    dates: [{ year: Number(m[1]), month: Number(m[2]), ...(m[3] ? { day: Number(m[3]) } : {}) }],
  }));
  // Numeric dates: 3/31/2026 or 31/3/2026.
  take(/(?<![\w/])(\d{1,2})[/.](\d{1,2})[/.](\d{4})(?![\w/])/g, (m) => {
    const [a, b, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dates: DateParts[] = [];
    if (a <= 12 && b <= 31) dates.push({ year, month: a, day: b });
    if (b <= 12 && a <= 31) dates.push({ year, month: b, day: a });
    return dates.length > 0 ? { text: m[0], kind: 'date', dates } : null;
  });
  // Day first: 31 March 2026, 2nd Feb.
  take(new RegExp(`(?<![\\w])(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_PATTERN}\\.?(?:,?\\s+(\\d{4}))?(?![\\w])`, 'g'), (m) => ({
    text: m[0],
    kind: 'date',
    dates: [{ day: Number(m[1]), month: monthNumber(m[2] as string), ...(m[3] ? { year: Number(m[3]) } : {}) }],
  }));
  // Month first: March 2026, Mar 31, 2026, March 31, March.
  take(new RegExp(`(?<![\\w])${MONTH_PATTERN}\\.?(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d]))?(?:,?\\s+(\\d{4}))?(?![\\w])`, 'g'), (m) => ({
    text: m[0],
    kind: 'date',
    dates: [{ month: monthNumber(m[1] as string), ...(m[2] ? { day: Number(m[2]) } : {}), ...(m[3] ? { year: Number(m[3]) } : {}) }],
  }));
  // A year on its own: a date if a check covers that year, else read as a number.
  take(/(?<![\p{L}\p{N}_.,$€£¥-])((?:19|20)\d{2})(?![\p{L}\p{N}_%]|[.,]\d)/gu, (m) => ({ text: m[0], kind: 'year', value: m[1] as string }));

  take(numberPattern(locale), (m) => {
    const { group, decimal } = separators(locale);
    const integer = (m[1] as string).split('').filter((char) => /\d/.test(char)).join('');
    void group;
    void decimal;
    const fraction = m[2] ?? '';
    const multiplier = (m[4] ?? m[5] ?? '').toLowerCase();
    const places = MULTIPLIER[multiplier] ?? 0;
    const value = places > 0 ? shift(integer, fraction, places) : normalizeDecimal(integer, fraction);
    return { text: m[0], kind: m[6] ? 'percent' : 'number', value };
  });
  return tokens;
}

function keyDate(key: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(key);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), ...(match[3] ? { day: Number(match[3]) } : {}) };
}

export function emptyAllowed(): AllowedFigures {
  return { numbers: new Set(), percents: new Set(), dates: [], changes: new Map(), hedged: { numbers: new Set(), percents: new Set() } };
}

function addToken(allowed: AllowedFigures, token: FigureToken): void {
  if (token.kind === 'date' && token.dates) allowed.dates.push(...token.dates);
  else if (token.kind === 'year' && token.value) {
    allowed.numbers.add(token.value);
    allowed.dates.push({ year: Number(token.value) });
  } else if (token.value) {
    allowed.numbers.add(token.value);
    if (token.kind === 'percent') allowed.percents.add(token.value);
  }
}

/** Add one claim to the figures a reply may use: its value, and every form Lens writes it in. */
export function allowClaim(allowed: AllowedFigures, claim: Claim, metric: MetricRef, formatter: Formatter, masks: readonly string[]): void {
  const value = absDecimal(claim.value);
  if (value !== null) {
    allowed.numbers.add(value);
    if (claim.unit === '%' || claim.unit === 'pp' || claim.kind === 'relative-change') allowed.percents.add(value);
    if (claim.kind === 'change' && /^-?\d/.test(claim.value) && value !== '0') {
      const signs = allowed.changes.get(value) ?? new Set();
      signs.add(claim.value.trim().startsWith('-') ? 'down' : 'up');
      allowed.changes.set(value, signs);
    }
  }
  const forms = [formatClaim(claim, metric, formatter)];
  try {
    forms.push(formatter.number(claim.value));
    if (claim.kind === 'relative-change') forms.push(formatter.percent(claim.value));
    else if (claim.kind === 'change') forms.push(formatter.change(claim.value, metric));
    else if (claim.kind === 'value') forms.push(formatter.measure(claim.value, metric));
  } catch {
    /* the exact value is enough */
  }
  for (const form of forms) for (const token of figuresIn(form, formatter.locale, masks)) addToken(allowed, token);
  for (const key of [...claim.observations, ...Object.values(claim.filters)]) {
    const date = keyDate(key);
    if (date) allowed.dates.push(date);
  }
}

function addHedged(allowed: AllowedFigures, token: FigureToken): void {
  if (token.kind === 'date' && token.dates) allowed.dates.push(...token.dates);
  else if (token.value) {
    allowed.hedged.numbers.add(token.value);
    if (token.kind === 'percent') allowed.hedged.percents.add(token.value);
  }
}

/**
 * Add a statistic or an estimate. Exact figures (a count, a median, a mean that terminates,
 * the lowest and highest) count like claims. Everything else may be quoted only with a hedge.
 */
export function allowEstimate(allowed: AllowedFigures, result: EstimateResult, rendered: RenderedEstimate, formatter: Formatter, masks: readonly string[]): void {
  if (result.status !== 'ok') return;
  for (const figure of result.figures) {
    const forms = [figure.value, formatFigure(figure, result.metric, formatter)];
    for (const form of forms) {
      for (const token of figuresIn(form, formatter.locale, masks)) {
        if (figure.exact && figure.kind !== 'ratio') addToken(allowed, token);
        else addHedged(allowed, token);
      }
    }
    if (figure.key) {
      const date = keyDate(figure.key);
      if (date) allowed.dates.push(date);
    }
  }
  for (const point of result.inputs.points) {
    const date = keyDate(point.key);
    if (date) allowed.dates.push(date);
  }
  // Lens's own sentences: every figure in them is an estimate's or a statistic's, said with its hedge.
  for (const sentence of rendered.sentences) {
    for (const token of figuresIn(sentence.text, formatter.locale, masks)) {
      if (token.kind === 'date' || token.kind === 'year') addToken(allowed, token);
      else addHedged(allowed, token);
    }
  }
}

function hedgedAllowed(allowed: AllowedFigures, token: FigureToken): boolean {
  if (token.kind === 'percent') return allowed.hedged.percents.has(token.value ?? '');
  if (token.kind === 'number') return allowed.hedged.numbers.has(token.value ?? '');
  return false;
}

/** Add the figures of one of Lens's own sentences. */
export function allowSentence(allowed: AllowedFigures, text: string, locale: string, masks: readonly string[]): void {
  for (const token of figuresIn(text, locale, masks)) addToken(allowed, token);
}

function dateAllowed(allowed: AllowedFigures, parts: DateParts): boolean {
  return allowed.dates.some((date) =>
    (parts.year === undefined || date.year === parts.year) &&
    (parts.month === undefined || date.month === parts.month) &&
    (parts.day === undefined || date.day === parts.day) &&
    // A date that names a day must not match a key that has none, and the other way round.
    (parts.day === undefined || date.day !== undefined));
}

/** Whether one figure is in the claims. */
export function tokenAllowed(allowed: AllowedFigures, token: FigureToken): boolean {
  switch (token.kind) {
    case 'date':
      return (token.dates ?? []).some((parts) => dateAllowed(allowed, parts));
    case 'year':
      return dateAllowed(allowed, { year: Number(token.value) }) || allowed.numbers.has(token.value ?? '');
    case 'percent':
      return allowed.percents.has(token.value ?? '');
    default:
      return allowed.numbers.has(token.value ?? '');
  }
}

const UP = /\b(rose|rise|risen|rising|grew|grow|grown|growing|increased?|increasing|gained?|climbed?|up|higher|jumped?)\b/i;
const DOWN = /\b(fell|fall|fallen|falling|dropped?|dropping|declined?|declining|decreased?|decreasing|lost|lower|down|shrank|shrunk|slipped?)\b/i;

/** A change stated against its sign: "rose by $15,000" when every claim of $15,000 is a fall. */
function wrongDirection(allowed: AllowedFigures, sentence: string, tokens: readonly FigureToken[]): boolean {
  const up = UP.test(sentence);
  const down = DOWN.test(sentence);
  if (up === down) return false;
  const said = up ? 'up' : 'down';
  return tokens.some((token) => {
    if (token.kind !== 'number' || !token.value) return false;
    const signs = allowed.changes.get(token.value);
    return signs !== undefined && !signs.has(said);
  });
}

/** "Revenue will reach $108,000": an estimate's figure said as what will happen. */
const WILL = /\b(will|won't|wont|is going to|are going to|is set to|guaranteed|definitely|certainly)\b/i;
function statesFuture(sentence: string, tokens: readonly FigureToken[], allowed: AllowedFigures): boolean {
  if (!WILL.test(sentence)) return false;
  return tokens.some((token) => hedgedAllowed(allowed, token) && !tokenAllowed(allowed, token));
}

/** Sentences of a reply. Decimal points and abbreviations like "e.g." stay inside a sentence. */
export function sentencesOf(text: string): string[] {
  const cleaned = text
    .replace(/\*\*|__|`/g, '')
    .replace(/^\s*(?:[-*•]|\d+[.)]|#+)\s+/gm, '')
    .trim();
  const out: string[] = [];
  for (const line of cleaned.split(/\n+/)) {
    let start = 0;
    const pattern = /[.!?]+["”’)]?(?=\s+|$)/g;
    for (const match of line.matchAll(pattern)) {
      const end = (match.index ?? 0) + match[0].length;
      const before = line.slice(Math.max(0, (match.index ?? 0) - 4), match.index ?? 0);
      if (/\b(e\.g|i\.e|vs|etc)$/i.test(before)) continue;
      const sentence = line.slice(start, end).trim();
      if (sentence) out.push(sentence);
      start = end;
    }
    const rest = line.slice(start).trim();
    if (rest) out.push(rest);
  }
  return out;
}

export interface GuardedReply {
  sentences: { text: string; source: 'ai' | 'lens' }[];
  /** True when at least one sentence was replaced or removed. */
  corrected: boolean;
  /** The sentences that were replaced or removed, for tests and diagnostics. Never shown. */
  rejected: string[];
}

/**
 * Hold a reply to the figures in `allowed`. A failing sentence is replaced by the first of
 * `engine` (Lens's own sentences for this question) that the reply does not already use,
 * preferring one that shares a figure with it; when none is left it is removed.
 */
export function guardReply(
  reply: string,
  allowed: AllowedFigures,
  engine: readonly string[],
  locale: string,
  masks: readonly string[] = [],
): GuardedReply {
  const out: GuardedReply['sentences'] = [];
  const rejected: string[] = [];
  const used = new Set<string>();
  const engineTokens = engine.map((sentence) => figuresIn(sentence, locale, masks));
  for (const sentence of sentencesOf(reply)) {
    const tokens = figuresIn(sentence, locale, masks);
    const hedge = hasHedge(sentence);
    const ok =
      tokens.every((token) => tokenAllowed(allowed, token) || (hedge && hedgedAllowed(allowed, token))) &&
      !wrongDirection(allowed, sentence, tokens) &&
      !statesFuture(sentence, tokens, allowed);
    if (ok) {
      out.push({ text: sentence, source: 'ai' });
      continue;
    }
    rejected.push(sentence);
    const shared = (index: number): boolean =>
      (engineTokens[index] ?? []).some((token) => tokens.some((mine) => mine.value !== undefined && mine.value === token.value));
    let pick = engine.findIndex((candidate, index) => !used.has(candidate) && shared(index));
    if (pick < 0) pick = engine.findIndex((candidate) => !used.has(candidate));
    if (pick >= 0) {
      const text = engine[pick] as string;
      used.add(text);
      out.push({ text, source: 'lens' });
    }
  }
  return { sentences: out, corrected: rejected.length > 0, rejected };
}
