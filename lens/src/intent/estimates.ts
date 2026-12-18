/**
 * Questions for statistics and estimates: averages, medians, distributions, trends,
 * forecasts, unusual values, control limits, correlations and spread.
 *
 * Read after the entities and before the four checks' families. The topic words are
 * reserved so they are never mistaken for a qualifier the view does not have. What a
 * topic cannot be (a what-if, a seasonal pattern, a percentile) is declined here with its
 * own message. The rest of the question is bound the way the checks bind it: the measure,
 * the values that filter it, a group the population runs across, a date, and a period a
 * forecast asks about. Whatever matches nothing is reported, never dropped.
 */
import type { EstimateIntent, EstimateWhen, Intent, Slice } from '../types';
import type { EstimateId, SpreadFocus, StatisticFocus } from '../estimates/types';
import { isTargetValue, operatorMessage } from './operators';
import type { Index, Mention, Question } from './question';
import type { Token } from './text';
import { findUnbound } from './unbound';
import {
  AUXILIARIES, CHANGE_VERBS, COMPARISON, EFFECT_VERBS, FACTOR_LEAD, FORECAST_MESSAGE, FUTURE, MONTH_FORMS, PERCENTILE_MESSAGE, SEASONAL_MESSAGE, WHEN_MESSAGE, MOVEMENT, NEXT, RANK_ASC, RANK_DESC, SUMMARY, NUMBER_WORDS, PERIOD_UNITS, QUARTER_LABELS, QUANTITY_HEADS, PER_WORDS,
  PERIOD_TAILS, SINGLE_PERIODS, SEVERAL_MEASURES_MESSAGE, TARGET_NOUNS, TARGET_SIDES, THRESHOLD_PHRASES, THRESHOLD_VERB_PHRASES,
  THRESHOLD_VERBS, THRESHOLD_WORDS, VARIANCE_CONTEXT, severalValuesMessage,
} from './vocabulary';

const words = (list: string): ReadonlySet<string> => new Set(list.split(/\s+/).filter(Boolean));
const phrases = (...list: string[]): readonly (readonly string[])[] => list.map((phrase) => phrase.split(' '));

// ───────── Vocabulary ─────────

export const WHAT_IF_PHRASES = phrases('what if', 'happens if', 'happen if', 'what would happen', 'would happen if', 'suppose', 'assuming');
/** A what-if is declined with the forecast category, in the words of FORECAST_MESSAGE. */
export const WHAT_IF_MESSAGE = FORECAST_MESSAGE;
export const SEASONAL_WORDS = words('seasonality seasonal seasonally deseasonalized deseasonalised');
export const PERCENTILE_WORDS = words('percentile percentiles quartile quartiles quantile quantiles decile deciles');
export const CLOCKED_FORECAST_WORDS = words('tomorrow tonight');

const FORECAST_WORDS = words(`
  forecast forecasts forecasted forecasting predict predicts predicted predicting prediction predictions
  projection projections project projected projecting extrapolate extrapolated extrapolation outlook whatll future heading
`);
const FORECAST_PHRASES = phrases('what will', 'going to', 'expected to', 'expect to', 'likely to', 'on track to', 'on course to', 'where is', 'where are');
const TREND_WORDS = words('trend trends trending trended trendline regression');
const TREND_PHRASES = phrases('over time', 'line of best fit', 'best fit');
const ANOMALY_WORDS = words('anomaly anomalies anomalous outlier outliers unusual abnormal atypical');
const ANOMALY_PHRASES = phrases('stand out', 'stands out', 'stood out', 'out of the ordinary');
const CORRELATION_WORDS = words('correlation correlations correlate correlates correlated correlating');
const CORRELATION_PHRASES = phrases(
  'move together', 'moves together', 'moved together', 'moving together', 'go together', 'goes together', 'went together',
  'track each other', 'tracks each other', 'relationship between', 'related to', 'relate to', 'relates to',
);
const DISTRIBUTION_WORDS = words('distribution distributions distributed histogram histograms');
const DISTRIBUTION_PHRASES = phrases('spread out', 'how spread');
const SPREAD_WORDS = words('variability volatility volatile stdev stddev deviation vary varies varied variation');
const SPREAD_PHRASES = phrases('standard deviation', 'std dev', 'how variable');
const VARIANCE_WORDS = words('variance variances');
const CONTROL_PHRASES = phrases('control limits', 'control limit', 'control chart', 'out of control', 'in control', 'within control', 'process control', 'statistical control');
const MEAN_WORDS = words('average averages averaged avg typical');
const MEDIAN_WORDS = words('median medians');
const MEAN_PHRASES = phrases('the mean', 'mean of', 'a mean', 'mean value', 'mean daily', 'mean monthly', 'mean weekly');
/** Small words a forecast question carries that are not qualifiers. */
const FORECAST_FILLER = words('will wont be end finish finished come continue continues stay remain look like reach');

export interface EstimateTopic {
  method: EstimateId;
  focus?: StatisticFocus | SpreadFocus;
}

export type TopicReading = { kind: 'topic'; topic: EstimateTopic } | { kind: 'decline'; intent: Intent } | null;

function reservePhrase(q: Question, list: readonly (readonly string[])[]): boolean {
  let found = false;
  for (let i = 0; i < q.length; i += 1) {
    for (const phrase of list) {
      if (!q.phraseAt(i, phrase)) continue;
      let free = true;
      for (let j = i; j < i + phrase.length; j += 1) free &&= !q.owner(j) || q.owner(j)?.kind === 'key';
      if (!free) continue;
      q.reserve(i, i + phrase.length);
      found = true;
    }
  }
  return found;
}

function reserveWords(q: Question, set: ReadonlySet<string>): boolean {
  let found = false;
  for (let i = 0; i < q.length; i += 1) {
    if (!set.has(q.word(i)) || !q.free(i)) continue;
    q.reserve(i, i + 1);
    found = true;
  }
  return found;
}

/** True when the question asks about the future of something in the data ("Will revenue grow?"), not "will you help me". */
function asksFuture(q: Question): boolean {
  if (q.has(FUTURE) < 0) return false;
  return q.mentions.length > 0 || [MOVEMENT, COMPARISON, RANK_DESC, RANK_ASC, SUMMARY].some((set) => q.has(set) >= 0);
}

/** A variance against a plan is a difference, not the statistic. */
function planVariance(q: Question, index: Index): boolean {
  if (q.has(VARIANCE_CONTEXT) >= 0) return true;
  if (q.mentions.some((mention) => isTargetValue(mention))) return true;
  for (const [field, values] of index.valuesOf) {
    if (!index.categoryFields.has(field) || values.length !== 2) continue;
    if (values.some((value) => /^(budget|plan|target|forecast)$/i.test(value.trim()))) return true;
  }
  return false;
}

/** "How many sign-ups per day?", "What is revenue a month?": one figure per period is an average. */
function perPeriod(q: Question): boolean {
  const quantity = q.findPhrase(QUANTITY_HEADS) !== null || q.word(0) === 'whats';
  if (!quantity) return false;
  for (let i = 0; i < q.length; i += 1) {
    if (PER_WORDS.has(q.word(i)) && SINGLE_PERIODS.has(q.text(i + 1)) && !PERIOD_TAILS.has(q.text(i + 2)) && q.text(i + 2) !== 'ago') {
      q.reserve(i, i + 2);
      return true;
    }
  }
  return false;
}

/**
 * Read before causes: "Do spend and leads move together?" is a correlation, not a claim that
 * spend moved leads. Reserves the phrase and says whether there was one.
 */
export function prereadEstimate(q: Question): { correlation: boolean } {
  return { correlation: reservePhrase(q, CORRELATION_PHRASES) };
}

/**
 * The statistic or estimate the question asks for, or a decline for what Lens does not do.
 * Topic words are reserved. Null when the question asks for none of them.
 */
export function readEstimateTopic(q: Question, index: Index, pre: { correlation: boolean } = { correlation: false }): TopicReading {
  const decline = (message: string, category: 'forecast' | 'other' = 'other'): TopicReading => ({ kind: 'decline', intent: { kind: 'unsupported', category, message } });
  if (q.findPhrase(WHAT_IF_PHRASES)) return decline(WHAT_IF_MESSAGE, 'forecast');
  if (q.has(SEASONAL_WORDS) >= 0) return decline(SEASONAL_MESSAGE);
  if (q.has(PERCENTILE_WORDS) >= 0) return decline(PERCENTILE_MESSAGE);

  if (reservePhrase(q, CONTROL_PHRASES)) return { kind: 'topic', topic: { method: 'control-limits' } };
  const correlationWords = reserveWords(q, CORRELATION_WORDS);
  if (pre.correlation || reservePhrase(q, CORRELATION_PHRASES) || correlationWords) return { kind: 'topic', topic: { method: 'correlation' } };
  if (reservePhrase(q, SPREAD_PHRASES) || reserveWords(q, SPREAD_WORDS)) return { kind: 'topic', topic: { method: 'spread', focus: 'sd' } };
  if (q.has(VARIANCE_WORDS) >= 0 && !planVariance(q, index)) {
    reserveWords(q, VARIANCE_WORDS);
    return { kind: 'topic', topic: { method: 'spread', focus: 'variance' } };
  }
  const distributionWords = reserveWords(q, DISTRIBUTION_WORDS);
  if (reservePhrase(q, DISTRIBUTION_PHRASES) || distributionWords) return { kind: 'topic', topic: { method: 'distribution' } };
  const anomalyWords = reserveWords(q, ANOMALY_WORDS);
  if (reservePhrase(q, ANOMALY_PHRASES) || anomalyWords) return { kind: 'topic', topic: { method: 'anomalies' } };

  // A scenario called "Forecast" is a value of the view, not a request for one.
  let forecast = false;
  for (let i = 0; i < q.length; i += 1) {
    if (!FORECAST_WORDS.has(q.word(i)) || !q.free(i)) continue;
    q.reserve(i, i + 1);
    forecast = true;
  }
  if (q.has(CLOCKED_FORECAST_WORDS) >= 0 && (forecast || asksFuture(q))) return null;
  for (let i = 0; i + 1 < q.length; i += 1) {
    if (q.word(i) === NEXT && (PERIOD_UNITS.has(q.text(i + 1)) || ((q.isNumber(i + 1) || NUMBER_WORDS.has(q.word(i + 1))) && PERIOD_UNITS.has(q.text(i + 2))))) forecast = true;
  }
  if (q.findPhrase(FORECAST_PHRASES) && (forecast || q.has(FUTURE) >= 0 || q.findPhrase(phrases('going to', 'expected to', 'likely to', 'on track to', 'what will')) !== null)) forecast = true;
  if (!forecast && asksFuture(q)) forecast = true;
  const trendWords = reserveWords(q, TREND_WORDS);
  const trend = reservePhrase(q, TREND_PHRASES) || trendWords;
  if (forecast) {
    if (q.word(0) === 'when') return decline(WHEN_MESSAGE, 'forecast');
    reserveWords(q, FUTURE);
    reservePhrase(q, FORECAST_PHRASES);
    return { kind: 'topic', topic: { method: 'forecast' } };
  }
  if (trend) return { kind: 'topic', topic: { method: 'trend' } };

  const median = reserveWords(q, MEDIAN_WORDS);
  const mean = reserveWords(q, MEAN_WORDS) || reservePhrase(q, MEAN_PHRASES);
  let meanWord = false;
  for (let i = 0; i < q.length; i += 1) {
    if (q.word(i) === 'mean' && q.free(i) && q.mentionAt(i + 1)?.kind === 'measure') {
      q.reserve(i, i + 1);
      meanWord = true;
    }
  }
  if (median) return { kind: 'topic', topic: { method: 'statistics', focus: 'median' } };
  if (mean || meanWord || perPeriod(q)) return { kind: 'topic', topic: { method: 'statistics', focus: 'mean' } };
  return null;
}

// ───────── When a forecast asks about ─────────

const MONTH_NUMBER = new Map<string, number>(MONTH_FORMS.flatMap((forms, index) => forms.map((form): [string, number] => [form, index + 1])));
const isYearAt = (q: Question, at: number): boolean => {
  if (!q.isNumber(at)) return false;
  const token = q.tokens[at] as Token;
  return token.text.length === 4 && (token.number as number) >= 1900 && (token.number as number) <= 2100;
};

/** "in April", "at the end of April 2027", "next month", "the next 3 months", "this year", "Q4". Reserves what it reads. */
function readWhen(q: Question): EstimateWhen | undefined {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (word === NEXT) {
      const count = q.isNumber(i + 1) ? ((q.tokens[i + 1] as Token).number as number) : NUMBER_WORDS.get(q.word(i + 1));
      const unitAt = count !== undefined ? i + 2 : i + 1;
      const unit = PERIOD_UNITS.get(q.text(unitAt));
      if (unit) {
        q.reserve(i, unitAt + 1);
        if (unit === 'quarter' || unit === 'year') return { span: unit };
        return { next: count ?? 1, unit };
      }
    }
    if (QUARTER_LABELS.has(word) && q.free(i)) {
      q.reserve(i, i + 1);
      return { span: 'quarter' };
    }
    if ((word === 'year' || word === 'quarter') && (q.word(i - 1) === 'the' || q.word(i - 1) === 'this') && q.free(i)) {
      q.reserve(i, i + 1);
      return { span: word };
    }
    const month = MONTH_NUMBER.get(word);
    if (month !== undefined && q.free(i) && (word !== 'may' || q.capitalized(i))) {
      const year = isYearAt(q, i + 1) ? ((q.tokens[i + 1] as Token).number as number) : undefined;
      q.reserve(i, year !== undefined ? i + 2 : i + 1);
      return year !== undefined ? { month, year } : { month };
    }
  }
  return undefined;
}

// ───────── Binding ─────────

export interface EstimateBindingHelpers {
  readValues(mentions: readonly Mention[]): { byField: Map<string, { value: string; mention: Mention }[]>; ambiguous: { mention: Mention; fields: string[] }[] };
  bindLooseWords(): { at: number; fields: string[] }[];
}

const unsupported = (message: string): Intent => ({ kind: 'unsupported', category: 'other', message });

/** A version value named beside a side word: "over budget", "below plan". */
function thresholdOf(q: Question): EstimateIntent['threshold'] {
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!TARGET_SIDES.has(word)) continue;
    let at = q.word(i + 1) === 'of' ? i + 2 : i + 1;
    if (q.word(at) === 'the' || q.word(at) === 'our') at += 1;
    const mention = q.mentionAt(at);
    if (!isTargetValue(mention)) continue;
    const ref = (mention.values ?? [])[0];
    if (!ref) continue;
    const side = word === 'under' || word === 'below' || word === 'behind' ? 'under' : 'over';
    q.reserve(i, i + 1);
    return { field: ref.field, value: ref.value, side };
  }
  return undefined;
}

const LINE_LEADS = words('the our a an of');
const TOPIC_LINKS = words('the of in for our a an my');

/**
 * "the average profit", "the trend in margin": the noun where the metric goes, when it names
 * no measure of the view. Reported as unbound, so the question is not answered for another metric.
 */
function unknownMetrics(q: Question, index: Index): [number, number][] {
  const spans: [number, number][] = [];
  for (let i = 0; i < q.length; i += 1) {
    if (!q.reserved(i)) continue;
    let at = i + 1;
    while (q.reserved(at)) at += 1;
    while (TOPIC_LINKS.has(q.word(at))) at += 1;
    if (at >= q.length || !q.plain(at)) continue;
    const stem = (q.tokens[at] as Token).stem;
    if ((index.words.get(stem) ?? []).length > 0) continue;
    spans.push([at, at + 1]);
  }
  return spans;
}

/** "Will the promotion lift revenue?": something that is not the measure, said to move it. A claimed cause. */
function forecastFactor(q: Question): [number, number] | null {
  const opener = q.text(0);
  if (!FUTURE.has(opener) && opener !== 'would' && opener !== 'could') return null;
  for (let v = 2; v < q.length; v += 1) {
    if (!CHANGE_VERBS.has(q.text(v)) && !EFFECT_VERBS.has(q.text(v))) continue;
    // The verb is the one whose object is the measure: "the price change lift revenue".
    let object = v + 1;
    while (LINE_LEADS.has(q.text(object))) object += 1;
    if (q.owner(object)?.kind !== 'measure') continue;
    let from = 1;
    while (FACTOR_LEAD.has(q.word(from))) from += 1;
    if (from >= v) return null;
    for (let i = from; i < v; i += 1) if (q.owner(i)?.kind === 'measure' || q.owner(i)?.kind === 'value') return null;
    if (!q.plain(from)) return null;
    q.reserve(from, v + 1);
    return [from, v];
  }
  return null;
}

/** "over budget", "above 120000", "more than 5%", "beat quota", "run out": a line the projection is asked against. Reserved. */
function lineOf(q: Question): string | undefined {
  const isLine = (at: number): boolean => q.isNumber(at) || TARGET_NOUNS.has(q.word(at));
  for (let i = 0; i < q.length; i += 1) {
    const word = q.word(i);
    if (!word) continue;
    let end = -1;
    if (THRESHOLD_WORDS.has(word) || TARGET_SIDES.has(word) || THRESHOLD_VERBS.has(word)) {
      let at = i + 1;
      while (LINE_LEADS.has(q.word(at))) at += 1;
      if (isLine(at)) end = at + 1;
    }
    for (const phrase of [...THRESHOLD_PHRASES, ...THRESHOLD_VERB_PHRASES]) {
      if (!q.phraseAt(i, phrase)) continue;
      let at = i + phrase.length;
      while (LINE_LEADS.has(q.word(at))) at += 1;
      if (isLine(at)) end = at + 1;
    }
    if ((word === 'run' || word === 'runs') && q.word(i + 1) === 'out') end = q.word(i + 2) === 'first' || q.word(i + 2) === 'last' ? i + 3 : i + 2;
    if (end > i) {
      const text = q.span(i, end);
      q.reserve(i, end);
      return text;
    }
  }
  return undefined;
}

export function bindEstimate(
  q: Question,
  index: Index,
  topic: EstimateTopic,
  claimedCause: { from: number; to: number } | null,
  helpers: EstimateBindingHelpers,
): Intent {
  let causal = claimedCause;
  const method = topic.method;
  const intent: EstimateIntent = { kind: 'estimate', method, matched: [] };
  if (topic.focus) intent.focus = topic.focus;
  if (AUXILIARIES.has(q.text(0)) || FUTURE.has(q.text(0))) intent.yesNo = true;

  if (method === 'forecast') {
    const when = readWhen(q);
    if (when) intent.when = when;
    const threshold = thresholdOf(q);
    if (threshold) intent.threshold = threshold;
    else {
      const line = lineOf(q);
      if (line) intent.line = line;
    }
    reserveWords(q, FORECAST_FILLER);
    const factor = forecastFactor(q);
    if (factor && !causal) causal = { from: factor[0], to: factor[1] };
  }
  // What Lens cannot do stays declined: shares, significance, ratios, thresholds that are not
  // in the data, ranges of dates, exclusions, days that depend on the clock.
  const operator = operatorMessage(q, index, { thresholds: method !== 'forecast' });
  if (operator) return unsupported(operator);

  const shared = helpers.bindLooseWords();
  const mentions = q.mentions.filter((mention) => !mention.inFactor).sort((a, b) => a.from - b.from);
  const spans: [number, number][] = [];
  const bound = (mention: Mention): void => {
    spans.push([mention.from, mention.to]);
  };

  // Measures: one, or two for a correlation.
  const measures = [...new Map(mentions.filter((mention) => mention.kind === 'measure' && mention.field !== undefined).map((mention) => [mention.field as string, mention])).values()];
  if (method === 'correlation') {
    if (measures.length > 2) return unsupported('Lens correlates two measures at a time. Name two.');
    const [first, second] = measures;
    if (first) {
      intent.measure = first.field as string;
      bound(first);
    }
    if (second) {
      intent.versus = second.field as string;
      bound(second);
    }
  } else {
    if (measures.length > 1) return unsupported(SEVERAL_MEASURES_MESSAGE);
    const [only] = measures;
    if (only) {
      intent.measure = only.field as string;
      bound(only);
    }
  }

  // Values that filter, one per field.
  const values = helpers.readValues(mentions);
  const slice: Slice = {};
  for (const [field, list] of values.byField) {
    if (intent.threshold && field === intent.threshold.field) {
      const others = list.filter((item) => item.value !== intent.threshold?.value);
      for (const item of list) if (item.value === intent.threshold.value) bound(item.mention);
      const [other] = others;
      if (other) {
        Object.defineProperty(slice, field, { value: other.value, enumerable: true, writable: true, configurable: true });
        bound(other.mention);
      }
      continue;
    }
    const [first, second] = list;
    if (second && first) return unsupported(severalValuesMessage((index.labels.get(field) ?? field).toLowerCase(), first.value, second.value));
    if (first) {
      Object.defineProperty(slice, field, { value: first.value, enumerable: true, writable: true, configurable: true });
      bound(first.mention);
    }
  }

  // Dates named: one fixes an observation (or, for a forecast, names one already observed); two are a range.
  // In a forecast a month named without its year is the next one after the data ("in February"), not an observed February.
  const consumed = new Set<Mention>();
  if (method === 'forecast' && !intent.when) {
    for (const mention of mentions) {
      if (mention.kind !== 'key') continue;
      const typed = q.span(mention.from, mention.to);
      const month = MONTH_NUMBER.get(typed.toLowerCase().replace(/[^a-z]/g, ''));
      if (month === undefined || /\d/.test(typed)) continue;
      intent.when = { month };
      bound(mention);
      consumed.add(mention);
    }
  }
  const keyMentions = mentions.filter((mention) => mention.kind === 'key' && !consumed.has(mention));
  const keys: string[] = [];
  let keyField: string | undefined;
  for (const mention of keyMentions) {
    const refs = mention.keys ?? [];
    const latest = [...refs].sort((a, b) => (a.key < b.key ? -1 : 1)).pop();
    if (!latest) continue;
    const axis = index.timeAxes[latest.axis];
    if (!axis) continue;
    keyField ??= axis.field;
    keys.push(latest.key);
    bound(mention);
  }
  if (keys.length > 0) {
    intent.keys = keys;
    if (keys.length === 1 && keyField && method !== 'forecast') Object.defineProperty(slice, keyField, { value: keys[0] as string, enumerable: true, writable: true, configurable: true });
  }
  if (Object.keys(slice).length > 0) intent.slice = slice;

  // The field the population runs along: a dimension named ("across regions"), or a time axis ("by week").
  const describesValue = (mention: Mention): boolean =>
    [q.owner(mention.from - 1), q.owner(mention.to)].some((owner) => owner?.kind === 'value' && (owner.values ?? []).some((ref) => ref.field === mention.field));
  const dimension = mentions.find((mention) => mention.kind === 'dimension' && !describesValue(mention) && mention.field !== intent.threshold?.field);
  const axis = mentions.find((mention) => mention.kind === 'axis');
  if (dimension?.field !== undefined) {
    bound(dimension);
    // A series over time is one series: "for each region", "which queues" ask for several at once.
    const overTime = method === 'forecast' || method === 'trend' || method === 'control-limits';
    if (overTime) intent.perGroup = dimension.field;
    else if (!Object.hasOwn(slice, dimension.field)) intent.along = dimension.field;
  } else if (axis?.field !== undefined) {
    bound(axis);
    intent.along = axis.field;
  }

  if (causal) {
    intent.causal = { factor: q.span(causal.from, causal.to) };
    spans.push([causal.from, causal.to]);
  }

  // What is left: qualifiers that matched nothing, and names that fit more than one thing.
  const candidates = intent.measure ? [intent.measure] : shared.length > 0 ? [...new Set(shared.flatMap((word) => word.fields))] : index.traits.size === 1 ? [...index.traits.keys()] : [];
  const measureWords = new Set<string>();
  for (const field of candidates) for (const word of index.fieldWords.get(field) ?? []) measureWords.add(word);
  const unbound = findUnbound(q, index, {
    measureBound: intent.measure !== undefined || shared.length > 0,
    unknownMeasures: intent.measure === undefined && shared.length === 0 ? unknownMetrics(q, index) : [],
    unused: [],
    known: intent.measure ? [] : shared.map((word) => word.at),
    stock: candidates.length > 0 && candidates.every((field) => index.traits.get(field)?.stock === true),
    measureWords,
  });
  if (unbound.length > 0) intent.unbound = unbound.map(([from, to]) => q.span(from, to));
  const doubts: { at: number; item: { text: string; fields: string[] } }[] = [];
  for (const { mention, fields } of values.ambiguous) doubts.push({ at: mention.from, item: { text: q.span(mention.from, mention.to), fields } });
  if (!intent.measure && method !== 'correlation') {
    for (const word of shared) doubts.push({ at: word.at, item: { text: q.span(word.at, word.at + 1), fields: word.fields } });
  }
  for (const mention of mentions.filter((item) => item.kind === 'shared')) {
    doubts.push({ at: mention.from, item: { text: q.span(mention.from, mention.to), fields: mention.fields ?? [] } });
  }
  if (doubts.length > 0) intent.ambiguous = doubts.sort((a, b) => a.at - b.at).map((doubt) => doubt.item);

  spans.sort((a, b) => a[0] - b[0]);
  intent.matched = [...new Set(spans.map(([from, to]) => q.span(from, to)))];
  return intent;
}
