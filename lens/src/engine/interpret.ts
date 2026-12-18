/**
 * Binding a typed question to a request.
 *
 * The rule: a question is either answered as asked, or the viewer is told what was not
 * used. Lens never returns the default answer to a question it only partly understood,
 * and never narrows an answer to one group without saying so.
 *
 *   run     a request to run, with a notice when the answer is narrower than the question
 *   notice  no answer: what was not understood or cannot be done, and what can be asked
 */
import { previousPeriod } from '../core/time';
import type {
  AxisOption, CompareRequest, ContributionRequest, Eligibility, Formatter, Intent, NoticeView,
  OperationRequest, RankRequest, SelectionOptions, Slice, SummaryRequest, ToolName,
} from '../types';
import type { Analysis } from './index';
import { bindEstimateIntent } from './estimate';
import type { EstimateRequest } from '../estimates/types';
import { eligibilityOf, fieldOf, hasKey, keyBefore, settle, validSlice, visibleFields } from './shared';
import { isSequence } from './lead';
import type { Settled } from './shared';

export type Interpretation =
  | { kind: 'run'; request: OperationRequest; notice?: NoticeView }
  /** A statistic or an estimate: answered by answerEstimate, labelled, kept apart from the checks. */
  | { kind: 'estimate'; request: EstimateRequest; yesNo: boolean; notice?: NoticeView }
  | { kind: 'notice'; notice: NoticeView };

type OperationIntent = Extract<Intent, { kind: 'operation' }>;

const quote = (words: readonly string[]): string => {
  const quoted = words.map((word) => `"${word}"`);
  return quoted.length <= 1 ? (quoted[0] ?? '') : `${quoted.slice(0, -1).join(', ')} and ${quoted[quoted.length - 1]}`;
};

function suggestionActions(analysis: Analysis, tools?: readonly ToolName[]): { id: string; label: string }[] {
  return analysis.suggestions
    .filter((suggestion) => !tools || tools.includes(suggestion.tool))
    .map((suggestion) => ({ id: `suggest:${suggestion.id}`, label: suggestion.text }));
}

const refuse = (analysis: Analysis, message: string, hint?: string, tone: NoticeView['tone'] = 'info'): Interpretation => ({
  kind: 'notice',
  notice: { tone, message, hint, actions: suggestionActions(analysis) },
});

const labelOf = (analysis: Analysis, field: string | undefined, fallback = 'the metric'): string =>
  (fieldOf(analysis.model, field)?.label ?? field ?? fallback).toLowerCase();

function valueLabel(analysis: Analysis, field: string, value: string, formatter: Formatter): string {
  const profile = fieldOf(analysis.model, field);
  return profile?.time ? formatter.timeKey(value, profile.time.grain, 'long') : value;
}

function describeSlice(analysis: Analysis, slice: Slice, formatter: Formatter): string {
  return Object.entries(slice)
    .map(([field, value]) => valueLabel(analysis, field, value, formatter))
    .join(', ');
}

/** What a question in this view can refer to, as one short line. */
function vocabulary(analysis: Analysis, formatter: Formatter): string {
  const parts: string[] = [];
  const measures = analysis.lexicon.measures.map((item) => item.label);
  if (measures.length > 0) parts.push(`${measures.length === 1 ? 'Metric' : 'Metrics'}: ${measures.slice(0, 4).join(', ')}`);
  for (const dimension of analysis.lexicon.dimensions.slice(0, 3)) {
    const values = dimension.values.slice(0, 5).join(', ');
    parts.push(`${dimension.label}: ${values}${dimension.values.length > 5 ? ', …' : ''}`);
  }
  const time = analysis.lexicon.axes.find((axis) => axis.kind === 'time' && axis.keys.length > 0);
  if (time?.grain) {
    const first = time.keys[0]?.key;
    const last = time.keys[time.keys.length - 1]?.key;
    if (first && last) {
      parts.push(`${time.label}: ${formatter.timeKey(first, time.grain, 'long')}${first === last ? '' : ` to ${formatter.timeKey(last, time.grain, 'long')}`}`);
    }
  }
  return parts.length > 0 ? `This view has: ${parts.join('. ')}.` : '';
}

const mergeNotices = (first: NoticeView | undefined, second: NoticeView | undefined): NoticeView | undefined => {
  if (!first) return second;
  if (!second) return first;
  return {
    tone: first.tone === 'warning' || second.tone === 'warning' ? 'warning' : 'info',
    message: `${first.message} ${second.message}`,
    hint: first.hint ?? second.hint,
    actions: first.actions ?? second.actions,
  };
};

// ───────── compare ─────────

interface CompareBinding {
  settled?: Settled<CompareRequest>;
  /** Set when the question cannot be bound at all. */
  refusal?: Interpretation;
  /** A caveat about how the keys were chosen. */
  notice?: NoticeView;
  /** True when the question fixed no observations and the view has no time to move along. */
  snapshot?: boolean;
}

function bindCompare(analysis: Analysis, entry: Eligibility, intent: OperationIntent, formatter: Formatter): CompareBinding {
  const defaults = entry.defaults as CompareRequest;
  const options = entry.options as SelectionOptions;
  const measure = intent.measure && options.measures.some((item) => item.field === intent.measure) ? intent.measure : defaults.measure;

  const named = [intent.prior, intent.current].filter((key): key is string => key !== undefined);
  // With nothing named, a question about change is about time: prefer a time axis even when
  // the view's default comparison is between categories (for instance because only one
  // period is complete). The calculation then refuses honestly instead of Lens claiming
  // there is no earlier observation.
  const axis: AxisOption | undefined =
    options.axes.find((item) => item.field === intent.axis) ??
    (named.length > 0 ? options.axes.find((item) => named.every((key) => hasKey(item, key))) : undefined) ??
    (named.length === 0 ? options.axes.find((item) => item.kind === 'time') : undefined) ??
    options.axes.find((item) => item.field === defaults.axis) ??
    options.axes[0];
  if (!axis) return { refusal: refuse(analysis, entry.reason ?? 'There is nothing to compare in this view.') };

  let prior: string | undefined;
  let current: string | undefined;
  let notice: NoticeView | undefined;

  if (intent.prior !== undefined && intent.current !== undefined) {
    // Both observations were named: use them as typed and let the calculation accept or refuse them.
    prior = intent.prior;
    current = intent.current;
  } else if (named.length === 1) {
    const only = named[0] as string;
    if (!hasKey(axis, only)) {
      return {
        refusal: refuse(
          analysis,
          `Lens needs two observations to compare, and found only ${valueLabel(analysis, axis.field, only, formatter)} in the question.`,
          'Name both, for example "from February to March".',
        ),
      };
    }
    const before = keyBefore(axis, only);
    if (before === undefined) {
      return {
        refusal: refuse(analysis, `${valueLabel(analysis, axis.field, only, formatter)} is the first observation in this view, so there is nothing earlier to compare it with.`),
      };
    }
    prior = before;
    current = only;
  } else if (axis.kind === 'category' && !isSequence(axis.keys.map((item) => item.key))) {
    return { snapshot: true };
  } else if (axis.field === defaults.axis) {
    prior = defaults.prior;
    current = defaults.current;
  } else {
    prior = axis.keys[axis.keys.length - 2]?.key;
    current = axis.keys[axis.keys.length - 1]?.key;
  }
  if (prior === undefined || current === undefined) {
    return { refusal: refuse(analysis, 'There are not two observations to compare in this view.') };
  }

  if (intent.relative === 'previous-period' && axis.kind === 'time' && (axis.grain === 'day' || axis.grain === 'month')) {
    const previous = previousPeriod(current, axis.grain);
    if (previous && hasKey(axis, previous)) {
      prior = previous;
    } else if (previous) {
      notice = {
        tone: 'warning',
        message: `There is no value for ${formatter.timeKey(previous, axis.grain, 'long')}, the period before ${formatter.timeKey(current, axis.grain, 'long')}. This compares the observed dates instead.`,
        hint: 'Use Change selection to pick other dates.',
      };
    }
  }

  const slice = validSlice(options, intent.slice);
  delete slice[axis.field];
  const request: CompareRequest = { tool: 'compare', measure, axis: axis.field, prior, current };
  if (Object.keys(slice).length > 0) request.slice = slice;
  // If the view's own default pair is being compared, its default slice is a sensible preference.
  const preferred: Slice = { ...defaults.slice };
  if (axis.field !== defaults.axis && fieldOf(analysis.model, defaults.axis)?.time) preferred[defaults.axis] = defaults.current;
  return { settled: settle(analysis, request, options, preferred, [axis.field]), notice };
}

// ───────── contribution ─────────

function bindContribution(analysis: Analysis, entry: Eligibility, intent: OperationIntent): Interpretation {
  const defaults = entry.defaults as ContributionRequest;
  const options = entry.options as SelectionOptions;
  const axis = options.axes[0];
  const partition = analysis.model.dataset.partition;
  const measureLabel = labelOf(analysis, partition?.measure);
  const groupLabel = labelOf(analysis, partition?.field, 'group');
  const standard = suggestionActions(analysis, ['contribution', 'compare']);

  if (intent.measure && partition && intent.measure !== partition.measure) {
    return {
      kind: 'notice',
      notice: {
        tone: 'info',
        message: `The breakdown in this view is declared for ${measureLabel}, not ${labelOf(analysis, intent.measure)}, so Lens cannot say what contributed to a change in ${labelOf(analysis, intent.measure)}.`,
        actions: standard,
      },
    };
  }
  if (intent.groupBy && partition && intent.groupBy !== partition.field) {
    return {
      kind: 'notice',
      notice: {
        tone: 'info',
        message: `The breakdown in this view is declared by ${groupLabel}, not by ${labelOf(analysis, intent.groupBy)}. Only a declared complete, non-overlapping split can be used to explain a change.`,
        actions: standard,
      },
    };
  }
  const filtered = Object.entries(intent.slice ?? {}).filter(([field]) => field !== partition?.field);
  if (filtered.length > 0) {
    const what = filtered.map(([, value]) => value).join(', ');
    return {
      kind: 'notice',
      notice: {
        tone: 'info',
        message: `Lens cannot restrict the breakdown to ${what}: it is declared for all of ${measureLabel}.`,
        hint: `You can ask how ${measureLabel} changed for ${what}, or see the breakdown for all of it.`,
        actions: standard,
      },
    };
  }

  const request: ContributionRequest = { ...defaults };
  if (axis && intent.prior !== undefined && intent.current !== undefined) {
    // Named periods go through as typed: an incomplete or absent one is refused by the calculation, not swapped.
    request.prior = intent.prior;
    request.current = intent.current;
  } else if (axis && (intent.current ?? intent.prior) !== undefined) {
    const only = (intent.current ?? intent.prior) as string;
    const grain = axis.grain === 'day' || axis.grain === 'month' ? axis.grain : undefined;
    const before = keyBefore(axis, only, true) ?? (grain ? previousPeriod(only, grain) : undefined) ?? undefined;
    request.current = only;
    if (before !== undefined) request.prior = before;
  }

  const requested = intent.requestedBreakdown;
  if (requested && partition && !fieldOf(analysis.model, requested)) {
    return {
      kind: 'run',
      request,
      notice: {
        tone: 'info',
        message: `This view has no ${requested} breakdown. The breakdown shown is by ${groupLabel}.`,
        hint: `Add ${measureLabel} by ${requested} to see that breakdown.`,
      },
    };
  }
  return { kind: 'run', request };
}

/** A breakdown was asked for where none can be given: show the change if there is one, and say what is missing. */
function withoutBreakdown(analysis: Analysis, entry: Eligibility | undefined, intent: OperationIntent, formatter: Formatter): Interpretation {
  const compare = eligibilityOf(analysis, 'compare');
  const measureField = intent.measure ?? (compare?.defaults as CompareRequest | undefined)?.measure;
  const metric = labelOf(analysis, measureField);
  const isRate = fieldOf(analysis.model, measureField)?.measure?.isRate ?? false;
  const groups = visibleFields(analysis.model).filter((field) => field.role === 'dimension' && field.usable);
  const breakdown = intent.requestedBreakdown;

  let message: string;
  let hint: string | undefined;
  if (entry?.code === 'not-allowed') {
    message = 'Breakdowns of a change are turned off in this app.';
  } else if (isRate) {
    message = `A rate cannot be split into contributions, so Lens cannot say what contributed to a change in ${metric}.`;
    hint = groups.length > 0 ? `You can compare ${metric} for one ${groups[0]?.label.toLowerCase()} at a time, or rank them.` : undefined;
  } else if (entry?.code === 'no-complete-periods') {
    message = `Lens cannot break down this change: ${entry.reason ?? 'two complete periods are needed.'}`;
    hint = entry.hint;
  } else if (breakdown && !fieldOf(analysis.model, breakdown)) {
    message = `This view has no ${breakdown} breakdown, so Lens cannot say which ${breakdown} contributed.`;
    hint = `Add ${metric} by ${breakdown} to see the breakdown.`;
  } else if (groups.length > 0) {
    const named = groups.map((field) => field.label.toLowerCase()).slice(0, 2).join(' and ');
    message = `Lens cannot say what contributed: the ${named} values in this view are not declared as a complete, non-overlapping split of ${metric}.`;
    hint = entry?.hint ?? 'A developer can declare the partition and its complete periods to unlock the breakdown.';
  } else {
    message = 'This view has the total but not the groups behind it, so Lens cannot say what contributed to a change.';
    hint = `Add ${metric} by a dimension such as region to see the breakdown.`;
  }

  if (compare?.eligible) {
    const bound = bindCompare(analysis, compare, intent, formatter);
    const settled = bound.settled;
    // Show the change only when it is the change that was asked about: the whole metric
    // over time, or a slice the viewer named. An arbitrary single group would mislead.
    if (settled && settled.result.status === 'ok') {
      const axis = (compare.options as SelectionOptions).axes.find((item) => item.field === settled.request.axis);
      if (axis?.kind === 'time') {
        return {
          kind: 'run',
          request: settled.request,
          notice: mergeNotices({ tone: 'info', message: `${message} This is the measured change.`, hint }, bound.notice),
        };
      }
    }
  }
  return { kind: 'notice', notice: { tone: 'info', message, hint, actions: suggestionActions(analysis) } };
}

// ───────── rank and summary ─────────

function timeSlice(analysis: Analysis, options: SelectionOptions, intent: OperationIntent): { slice: Slice; range: boolean } {
  const slice = validSlice(options, intent.slice);
  const keys = [intent.prior, intent.current].filter((key): key is string => key !== undefined);
  if (keys.length === 2) return { slice, range: true };
  const [key] = keys;
  if (key !== undefined) {
    const field = intent.axis ?? options.slices.find((option) => option.kind === 'time' && option.values.includes(key))?.field
      ?? options.slices.find((option) => option.kind === 'time')?.field;
    // Passed through as typed: a date that is not in the view is refused by the calculation.
    if (field) slice[field] = key;
  }
  return { slice, range: false };
}

/** Articles a question may put before a causal factor; the parser keeps only the factor's own words. */
const FACTOR_ARTICLES: ReadonlySet<string> = new Set(['a', 'an', 'the', 'this', 'that', 'these', 'those', 'some', 'any']);
/** Lens is not part of "our": a possessive becomes "the". */
const FACTOR_POSSESSIVES: ReadonlySet<string> = new Set(['our', 'my', 'your', 'their', 'its', 'his', 'her']);

/**
 * The causal factor with the article the viewer gave it: "Did the disputed invoice cause
 * the increase?" is about "the disputed invoice", not "disputed invoice". A factor typed
 * without one ("Did promotions cause…", "Did Black Friday cause…") is kept as typed.
 */
export function withArticle(question: string, factor: string): string {
  const at = question.toLowerCase().indexOf(factor.toLowerCase());
  if (at < 0) return factor;
  const before = /([A-Za-z]+)\s+$/.exec(question.slice(0, at))?.[1]?.toLowerCase();
  if (before === undefined) return factor;
  if (FACTOR_ARTICLES.has(before)) return `${before} ${factor}`;
  if (FACTOR_POSSESSIVES.has(before)) return `the ${factor}`;
  return factor;
}

const RANGE_REFUSAL = 'Lens cannot summarize or rank across a range of dates yet. Ask about one date or period, or about everything in view.';

// ───────── interpret ─────────

/** Bind a typed question to a request, or explain in plain language why it cannot run. */
export function interpret(analysis: Analysis, text: string, formatter: Formatter): Interpretation {
  const intent = analysis.parse(text);

  if (intent.kind === 'unrecognized') {
    return refuse(
      analysis,
      'Lens could not match that to a question it can check. It can report a change between two observations, a ranking, a summary, or a breakdown of a change.',
      vocabulary(analysis, formatter) || undefined,
    );
  }

  if (intent.kind === 'unsupported') {
    const forecast = intent.category === 'forecast';
    return {
      kind: 'notice',
      notice: {
        tone: 'info',
        message: intent.message,
        // No lead-in line: the message already offers the comparisons, and the actions are
        // the comparisons themselves where a surface lists them. A colon with nothing after
        // it is what a surface without actions would otherwise show.
        actions: suggestionActions(analysis, forecast ? ['compare', 'contribution'] : undefined),
      },
    };
  }

  if (intent.kind === 'estimate') return bindEstimateIntent(analysis, intent, text, formatter);

  if (intent.ambiguous && intent.ambiguous.length > 0) {
    const [first] = intent.ambiguous;
    const fields = (first?.fields ?? []).map((field) => fieldOf(analysis.model, field)?.label ?? field);
    const choices = fields.length <= 1 ? (fields[0] ?? '') : `${fields.slice(0, -1).join(', ')} or ${fields[fields.length - 1]}`;
    return refuse(
      analysis,
      `"${first?.text}" could mean more than one thing in this view (${choices}), so Lens has not guessed.`,
      'Ask again using the full name of the one you mean.',
    );
  }

  if (intent.unbound && intent.unbound.length > 0) {
    return refuse(
      analysis,
      `Lens did not find ${quote(intent.unbound)} in this view, so it has not answered: the answer would have left ${intent.unbound.length === 1 ? 'it' : 'them'} out.`,
      vocabulary(analysis, formatter) || undefined,
    );
  }

  const entry = eligibilityOf(analysis, intent.tool);

  if (intent.tool === 'contribution') {
    return entry?.eligible ? bindContribution(analysis, entry, intent) : withoutBreakdown(analysis, entry, intent, formatter);
  }

  if (!entry?.eligible) {
    return {
      kind: 'notice',
      notice: {
        tone: 'warning',
        message: entry?.reason ?? 'That question is not available for this view.',
        hint: entry?.hint,
        actions: suggestionActions(analysis),
      },
    };
  }
  const options = entry.options as SelectionOptions;

  switch (intent.tool) {
    case 'compare': {
      const bound = bindCompare(analysis, entry, intent, formatter);
      if (bound.refusal) return bound.refusal;
      if (bound.snapshot || !bound.settled) {
        const dimension = labelOf(analysis, (entry.defaults as CompareRequest).axis, 'category');
        return {
          kind: 'notice',
          notice: {
            tone: 'info',
            message: `This view is a single snapshot by ${dimension}: there is no earlier observation, so there is no change over time to report.`,
            hint: `You can compare two ${dimension} values, or rank them.`,
            actions: suggestionActions(analysis),
          },
        };
      }
      let notice = bound.notice;
      if (intent.causal) {
        const factor = withArticle(text, intent.causal.factor);
        notice = mergeNotices(
          {
            tone: 'info',
            message: `This is the measured change. The data says nothing about ${factor}, so Lens cannot tell whether it caused the movement.`,
            hint: `Add a field that records exposure to ${factor} to test that.`,
          },
          notice,
        );
      }
      return { kind: 'run', request: bound.settled.request, ...(notice ? { notice } : {}) };
    }

    case 'rank': {
      const defaults = entry.defaults as RankRequest;
      const request: RankRequest = { tool: 'rank', measure: defaults.measure, by: defaults.by, order: defaults.order };
      if (defaults.limit !== undefined) request.limit = defaults.limit;
      if (intent.measure && options.measures.some((item) => item.field === intent.measure)) request.measure = intent.measure;
      if (intent.groupBy && options.groupBy.some((item) => item.field === intent.groupBy)) request.by = intent.groupBy;
      if (intent.order) request.order = intent.order;
      if (intent.limit && intent.limit > 0) request.limit = intent.limit;

      if (intent.rankBy === 'change') {
        // "Which customers rose the most": rank the groups by their change between two
        // observations. Here two named dates are the two sides, not a range.
        const slice = validSlice(options, intent.slice);
        delete slice[request.by];
        const candidates = [...options.axes, ...analysis.lexicon.axes].filter((item) => item.field !== request.by);
        const axis =
          candidates.find((item) => item.field === intent.axis) ??
          (intent.axis === undefined ? candidates.find((item) => item.kind === 'time') : undefined);
        const axisField = intent.axis ?? axis?.field;
        if (axisField === undefined || axisField === request.by) {
          const others = candidates.filter((item) => item.kind === 'category' && item.keys.length >= 2);
          const example = others[0];
          return refuse(
            analysis,
            `This view has no dates to rank a change across, so Lens needs to know which two values to compare for each ${labelOf(analysis, request.by, 'group')}.`,
            example ? `Name them, for example "from ${example.keys[0]?.key} to ${example.keys[1]?.key}".` : undefined,
          );
        }
        let prior = intent.prior;
        let current = intent.current;
        if (prior === undefined || current === undefined) {
          // Periods the host has not attested complete are not a default: the comparison's
          // own options know which ones are.
          const attested = [options, eligibilityOf(analysis, 'compare')?.options]
            .flatMap((item) => item?.axes ?? [])
            .find((item) => item.field === axisField && item.keys.some((key) => key.complete !== undefined));
          const incomplete = new Set((attested?.keys ?? []).filter((item) => item.complete === false).map((item) => item.key));
          const keys = (axis?.keys ?? []).map((item) => item.key).filter((key) => !incomplete.has(key));
          if (axis?.kind === 'time') keys.sort();
          const only = current ?? prior;
          if (only !== undefined) {
            const index = keys.indexOf(only);
            prior = index > 0 ? keys[index - 1] : undefined;
            current = only;
          } else if (axis?.kind === 'time') {
            prior = keys[keys.length - 2];
            current = keys[keys.length - 1];
          } else {
            return refuse(
              analysis,
              `Lens needs to know which two ${labelOf(analysis, axisField, 'observation')} values to rank the change between.`,
              keys.length >= 2 ? `Name them, for example "from ${keys[0]} to ${keys[1]}".` : undefined,
            );
          }
        }
        if (prior === undefined || current === undefined || prior === current) {
          return refuse(analysis, 'There are not two observations to rank a change between in this view.');
        }
        delete slice[axisField];
        request.change = { axis: axisField, prior, current };
        if (Object.keys(slice).length > 0) request.slice = slice;
        let notice: NoticeView | undefined;
        if (intent.requestedBreakdown && !intent.groupBy) {
          notice = { tone: 'info', message: `This view has no ${intent.requestedBreakdown} field, so this ranks by ${labelOf(analysis, request.by)} instead.` };
        }
        return { kind: 'run', request, ...(notice ? { notice } : {}) };
      }

      const { slice, range } = timeSlice(analysis, options, intent);
      if (range) return refuse(analysis, RANGE_REFUSAL);
      delete slice[request.by];
      if (Object.keys(slice).length > 0) request.slice = slice;
      const settled = settle(analysis, request, options, defaults.slice, [request.by]);
      let notice: NoticeView | undefined;
      if (intent.requestedBreakdown && !intent.groupBy) {
        notice = { tone: 'info', message: `This view has no ${intent.requestedBreakdown} field, so this ranks by ${labelOf(analysis, request.by)} instead.` };
      }
      return { kind: 'run', request: settled.request, ...(notice ? { notice } : {}) };
    }

    case 'summary': {
      const defaults = entry.defaults as SummaryRequest;
      const { slice, range } = timeSlice(analysis, options, intent);
      if (range) return refuse(analysis, RANGE_REFUSAL);
      const request: SummaryRequest = { tool: 'summary', measure: defaults.measure };
      if (intent.measure && options.measures.some((item) => item.field === intent.measure)) request.measure = intent.measure;
      if (Object.keys(slice).length > 0) request.slice = slice;
      const settled = settle(analysis, request, options, defaults.slice, []);
      let notice: NoticeView | undefined;
      const { result } = settled;
      if (intent.wantsTotal && result.status === 'ok' && result.tool === 'summary' && result.total === null) {
        notice = mergeNotices(
          {
            tone: 'warning',
            message: `A total is not shown. ${result.totalWithheld ?? `${labelOf(analysis, request.measure)} is not declared as something that can be added up.`}`,
          },
          notice,
        );
      }
      return { kind: 'run', request: settled.request, ...(notice ? { notice } : {}) };
    }
  }
}

export { describeSlice };
