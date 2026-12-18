/**
 * Statistics and estimates in the engine: which ones a view supports, binding a typed
 * question to a request, and answering one.
 *
 * The binding rule holds here as for the checks: a question is answered as asked, or
 * declined with a reason. A forecast for a period further ahead than Lens projects, a
 * projection asked for several groups at once, a cause, or a whole quarter are declined,
 * never answered with something nearby. A date the question leaves open is fixed to the
 * latest complete one, and the answer says so.
 */
import { compareTimeKeys, shiftPeriod } from '../core/time';
import { checkEstimates, estimateQuestion, localizeMessage, renderEstimate, runEstimate } from '../estimates';
import type { EstimateRenderOptions } from '../estimates';
import { ESTIMATE_IDS, ESTIMATE_KINDS, ESTIMATE_LABELS } from '../estimates/types';
import type { EstimateEligibility, EstimateId, EstimateRequest, EstimateResult, RenderedEstimate } from '../estimates/types';
import { getMeasure } from '../ops/shared';
import type { EstimateIntent, EstimateMenuItem, Formatter, NoticeView, RenderContext } from '../types';
import type { Analysis } from './index';
import { fieldOf } from './shared';

const cache = new WeakMap<Analysis, EstimateEligibility[]>();

/** Every statistic and estimate for this analysis, worked out on first use and kept with it. */
export function estimatesOf(analysis: Analysis): EstimateEligibility[] {
  let found = cache.get(analysis);
  if (!found) {
    const allow = analysis.input.estimates ?? ESTIMATE_IDS;
    try {
      found = analysis.input.blocked
        ? ESTIMATE_IDS.map((id) => ({ id, kind: ESTIMATE_KINDS[id], label: ESTIMATE_LABELS[id], eligible: false, code: 'blocked' as const, reason: analysis.input.blocked?.reason ?? 'Not available.' }))
        : checkEstimates(analysis.model, allow);
    } catch {
      found = ESTIMATE_IDS.map((id) => ({ id, kind: ESTIMATE_KINDS[id], label: ESTIMATE_LABELS[id], eligible: false, code: 'blocked' as const, reason: 'Lens could not work this out for this view.' }));
    }
    cache.set(analysis, found);
  }
  return found;
}

/** The methods for a menu: available ones first, then the rest with their reasons. Turned-off ones are left out. */
export function estimateMenu(analysis: Analysis, current: EstimateId | null): EstimateMenuItem[] {
  const entries = estimatesOf(analysis).filter((entry) => entry.code !== 'not-allowed');
  const item = (entry: EstimateEligibility): EstimateMenuItem => ({
    id: entry.id,
    kind: entry.kind,
    label: entry.label,
    question: entry.question ?? entry.label,
    available: entry.eligible,
    ...(entry.eligible ? {} : { reason: entry.reason ?? 'Not available for this view.' }),
    current: entry.id === current,
  });
  return [...entries.filter((entry) => entry.eligible).map(item), ...entries.filter((entry) => !entry.eligible).map(item)];
}

export function answerEstimate(
  analysis: Analysis,
  request: EstimateRequest,
  context: RenderContext,
  options: EstimateRenderOptions = {},
): { result: EstimateResult; rendered: RenderedEstimate } {
  const allow = analysis.input.estimates ?? ESTIMATE_IDS;
  const result: EstimateResult = analysis.input.blocked
    ? {
        version: 1, status: 'blocked', revision: analysis.model.revision, method: request.method, kind: ESTIMATE_KINDS[request.method] ?? 'estimate',
        request, code: 'blocked', message: analysis.input.blocked.reason, ...(analysis.input.blocked.hint ? { hint: analysis.input.blocked.hint } : {}),
      }
    : runEstimate(analysis.model, request, allow);
  return { result, rendered: renderEstimate(result, { locale: context.locale, origin: context.origin }, options) };
}

/** A request in the words a viewer would type. */
export function describeEstimate(analysis: Analysis, request: EstimateRequest, result?: EstimateResult): string {
  return estimateQuestion(analysis.model, request, result);
}

export type EstimateInterpretation =
  | { kind: 'estimate'; request: EstimateRequest; yesNo: boolean; notice?: NoticeView }
  | { kind: 'notice'; notice: NoticeView };

const quote = (words: readonly string[]): string => {
  const quoted = words.map((word) => `"${word}"`);
  return quoted.length <= 1 ? (quoted[0] ?? '') : `${quoted.slice(0, -1).join(', ')} and ${quoted[quoted.length - 1]}`;
};

/**
 * What a declined statistic or estimate offers instead: the checks this view can run. A
 * projection or a trend that cannot be made offers the comparisons of observed values.
 */
function estimateActions(analysis: Analysis, method?: EstimateId): { id: string; label: string }[] {
  const overTime = method === 'forecast' || method === 'trend' || method === 'control-limits';
  return analysis.suggestions
    .filter((suggestion) => !overTime || suggestion.tool === 'compare' || suggestion.tool === 'contribution')
    .map((suggestion) => ({ id: `suggest:${suggestion.id}`, label: suggestion.text }));
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The key a forecast question's words point at, relative to the last period of the series. */
function targetOf(
  intent: EstimateIntent,
  last: string,
  grain: 'month' | 'day' | 'instant' | undefined,
  per: string,
  observed: readonly string[],
): { key: string } | { message: string } | null {
  const when = intent.when;
  if (!when) {
    const [only, second] = intent.keys ?? [];
    if (second !== undefined) return { message: 'A forecast is for one period ahead at a time; this question names two dates.' };
    if (only !== undefined) {
      if (observed.includes(only)) return { message: `${only} is already in the data, so there is nothing to forecast for it. You can ask for its value instead.` };
      return { key: only };
    }
    return null;
  }
  if ('span' in when) {
    return { message: `Lens projects one ${per} at a time; it does not total a projection over a whole ${when.span}. Ask about one ${per}, for example the next one.` };
  }
  if ('next' in when) {
    const unit = when.unit === 'period' ? per : when.unit;
    if (unit !== per) return { message: `This series is by ${per}, so Lens projects ${per}s, not a ${unit}.` };
    if (grain === 'month') {
      const key = shiftPeriod(last, 'month', when.next);
      return key ? { key } : null;
    }
    return { message: `next:${when.next}` };
  }
  if (grain !== 'month') return { message: `This series is by ${per}, so Lens projects ${per}s, not a whole month.` };
  const month = String(when.month).padStart(2, '0');
  if (when.year !== undefined) {
    const key = `${String(when.year).padStart(4, '0')}-${month}`;
    if (observed.includes(key)) return { message: `${MONTH_NAMES[when.month - 1]} ${when.year} is already in the data, so there is nothing to forecast for it. You can ask for its value instead.` };
    if (compareTimeKeys(key, last) <= 0) return { message: `${MONTH_NAMES[when.month - 1]} ${when.year} is before the last complete month in the data, so it is not a forecast.` };
    return { key };
  }
  // A month named without a year is the next one after the last complete month.
  for (let step = 1; step <= 12; step += 1) {
    const key = shiftPeriod(last, 'month', step);
    if (key && key.slice(5, 7) === month) return { key };
  }
  return null;
}

/** Bind a statistics or estimate question to a request, or say plainly why not. */
export function bindEstimateIntent(analysis: Analysis, intent: EstimateIntent, text: string, formatter: Formatter): EstimateInterpretation {
  const notice = (message: string, hint?: string, tone: NoticeView['tone'] = 'info'): EstimateInterpretation => ({
    kind: 'notice',
    notice: {
      tone,
      message: localizeMessage(message, formatter.locale),
      ...(hint ? { hint: localizeMessage(hint, formatter.locale) } : {}),
      actions: estimateActions(analysis, intent.method),
    },
  });
  if (intent.ambiguous && intent.ambiguous.length > 0) {
    const [first] = intent.ambiguous;
    const fields = (first?.fields ?? []).map((field) => fieldOf(analysis.model, field)?.label ?? field);
    const choices = fields.length <= 1 ? (fields[0] ?? '') : `${fields.slice(0, -1).join(', ')} or ${fields[fields.length - 1]}`;
    return notice(`"${first?.text}" could mean more than one thing in this view (${choices}), so Lens has not guessed.`, 'Ask again using the full name of the one you mean.');
  }
  if (intent.unbound && intent.unbound.length > 0) {
    return notice(`Lens did not find ${quote(intent.unbound)} in this view, so it has not answered: the answer would have left ${intent.unbound.length === 1 ? 'it' : 'them'} out.`);
  }
  if (intent.causal) {
    return notice(`Lens does not establish causes: the data says nothing about ${intent.causal.factor}, so no ${ESTIMATE_LABELS[intent.method].toLowerCase()} can say whether it made a difference.`);
  }
  const entry = estimatesOf(analysis).find((item) => item.id === intent.method);
  if (entry?.code === 'not-allowed') return notice(`${ESTIMATE_LABELS[intent.method]} is turned off in this app.`);

  const { model } = analysis;
  const defaults = entry?.defaults;
  const measure = intent.measure ?? defaults?.measure ?? model.fieldOrder.find((name) => getMeasure(model, name) !== null);
  if (!measure) return notice('This view has no measure Lens can use yet.');
  const request: EstimateRequest = { method: intent.method, measure };
  if (intent.focus) request.focus = intent.focus;
  if (intent.slice) request.slice = { ...intent.slice };
  if (intent.along) request.along = intent.along;
  else if (defaults?.along && defaults.measure === measure && !intent.slice && intent.method !== 'correlation') request.along = defaults.along;
  if (intent.method === 'correlation') {
    const others = model.fieldOrder.filter((name) => name !== measure && getMeasure(model, name) !== null);
    const versus = intent.versus ?? (defaults?.measure === measure ? defaults.versus : undefined) ?? (others.length === 1 ? others[0] : undefined);
    if (!versus) {
      return notice(
        others.length === 0 ? 'A correlation needs two measures, and this view has one.' : `A correlation needs two measures. Name the second one, for example "Do ${getMeasure(model, measure)?.label.toLowerCase()} and ${getMeasure(model, others[0] as string)?.label.toLowerCase()} move together?".`,
      );
    }
    request.versus = versus;
    if (!request.along && defaults?.along && defaults.measure === measure) request.along = defaults.along;
  }
  if ((intent.keys?.length ?? 0) >= 2 && intent.method !== 'forecast') {
    return notice('Lens works over every complete period in view, or across the groups at one date; it does not restrict a statistic or an estimate to a range of dates yet.');
  }
  const yesNo = intent.yesNo === true;
  const context = { locale: formatter.locale, origin: model.origin };
  // Several series at once ("for each region", "which queues"): if even one of them cannot be
  // read as a series, that is the reason; otherwise Lens asks for one.
  if (intent.perGroup) {
    const values = analysis.lexicon.dimensions.find((item) => item.field === intent.perGroup)?.values ?? [];
    const probe = values[0] !== undefined ? { ...request, slice: { ...(request.slice ?? {}), [intent.perGroup]: values[0] } } : request;
    const tried = answerEstimate(analysis, probe, context).result;
    if (tried.status !== 'ok' && tried.status !== 'needs-input') return notice(tried.message, tried.hint);
    const label = (fieldOf(model, intent.perGroup)?.label ?? intent.perGroup).toLowerCase();
    const what = intent.method === 'forecast' ? 'projects' : intent.method === 'trend' ? 'fits a trend line to' : 'sets control limits for';
    return notice(
      `Lens ${what} one ${label} at a time; it does not compare ${label} values by an estimate${intent.method === 'forecast' ? ' or say which will cross a line' : ''}. Ask about one ${label}${values[0] ? `, for example ${values[0]}` : ''}.`,
    );
  }
  if (intent.method !== 'forecast') {
    // What this data cannot support is said as a notice, as for a check that cannot run.
    const tried = answerEstimate(analysis, request, context).result;
    if (tried.status === 'ineligible' || tried.status === 'blocked') return notice(tried.message, tried.hint);
    return { kind: 'estimate', request, yesNo };
  }

  // ── Forecasts ──
  if (intent.threshold) request.threshold = { ...intent.threshold };
  const first = answerEstimate(analysis, request, context).result;
  if (first.status !== 'ok') {
    // A choice still to make is asked for in the answer; anything else is the reason.
    if (first.status === 'needs-input' && !intent.when && !intent.keys) return { kind: 'estimate', request, yesNo };
    return notice(first.message, first.hint);
  }
  if (first.method !== 'forecast') return { kind: 'estimate', request, yesNo };
  const keys = first.inputs.points.map((point) => point.key);
  const last = keys[keys.length - 1] as string;
  const observed = [...keys, ...first.inputs.excluded.filter((item) => item.reason === 'missing').map((item) => item.key)];
  const target = targetOf(intent, last, first.inputs.axis.grain, first.per, observed);
  if (target && 'message' in target) {
    if (target.message.startsWith('next:')) {
      const steps = Number(target.message.slice(5));
      const point = first.points[steps - 1];
      if (point) request.target = point.key;
      else return notice(`That is further ahead than Lens projects from ${keys.length} ${first.per}s: at most ${first.horizon} ${first.per}${first.horizon === 1 ? '' : 's'} ahead.`);
    } else {
      return notice(target.message);
    }
  } else if (target) {
    request.target = target.key;
  }
  void text;
  if (request.target !== undefined) {
    // A period beyond the horizon, or one already observed, is said plainly.
    const checked = answerEstimate(analysis, request, context).result;
    if (checked.status === 'ineligible' || checked.status === 'blocked') return notice(checked.message, checked.hint);
  }
  if (intent.line) {
    return {
      kind: 'estimate',
      request,
      yesNo,
      notice: { tone: 'info', message: `"${intent.line}" is not a line in this data, so Lens gives no verdict against it: this is the projection and its range only.` },
    };
  }
  return { kind: 'estimate', request, yesNo };
}
