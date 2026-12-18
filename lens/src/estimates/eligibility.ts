/**
 * Which statistics and estimates a view can support, each with the request behind its
 * default question, or the reason it cannot, in plain words. Like the checks' eligibility,
 * every method is listed, available or not.
 *
 * Defaults. The measure is the view's own, else the first usable one. A method that needs
 * time runs along the view's time axis. One that does not runs along time when the series
 * is long enough for it, else across the groups of the view at its latest observation.
 * A method that can run once the viewer chooses a group (one Region of several, when a
 * rate is never added) stays available: its answer asks for that choice and offers the values.
 */
import { formatTimeKey } from '../core/time';
import { getMeasure, listSliceFields, getGroupField } from '../ops/shared';
import type { DataModel } from '../types';
import { runEstimate } from './run';
import { defaultGroupField, defaultTimeField, stepNoun, perAdjective } from './series';
import { ESTIMATE_IDS, ESTIMATE_KINDS, ESTIMATE_LABELS, MINIMUM_POINTS } from './types';
import type { EstimateEligibility, EstimateId, EstimateRequest, EstimateResult } from './types';

const lower = (text: string): string => (/^[A-Z](?:[a-z]|\s)/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

function primaryMeasure(model: DataModel): string | null {
  if (model.view.measure && getMeasure(model, model.view.measure)) return model.view.measure;
  for (const name of model.fieldOrder) if (getMeasure(model, name)) return name;
  return null;
}

function measures(model: DataModel): string[] {
  return model.fieldOrder.filter((name) => getMeasure(model, name) !== null);
}

function pluralLabel(label: string): string {
  const word = lower(label);
  if (/(s|x|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

/** The question a request stands for, in words a viewer would type. */
export function estimateQuestion(model: DataModel, request: EstimateRequest, result?: EstimateResult): string {
  const measure = getMeasure(model, request.measure);
  const name = measure ? lower(measure.label) : request.measure;
  const along = request.along ? (getGroupField(model, request.along) ?? null) : null;
  const time = request.along && !along ? listSliceFields(model).find((field) => field.name === request.along) ?? null : null;
  const parts: string[] = [];
  const dates: string[] = [];
  for (const [field, raw] of Object.entries(request.slice ?? {})) {
    const info = listSliceFields(model).find((item) => item.name === field);
    if (info?.kind === 'time' && info.grain) {
      const grain = /^\d{4}-\d{2}$/.test(raw) ? 'month' : info.grain;
      dates.push(`${grain === 'month' ? 'in' : 'on'} ${formatTimeKey(raw, grain, 'en-US', 'long')}`);
    } else parts.push(raw);
  }
  const forWhat = `${parts.length > 0 ? ` for ${parts.join(', ')}` : ''}${dates.length > 0 ? ` ${dates.join(' ')}` : ''}`;
  const per = result && result.status === 'ok' ? stepNoun(result.inputs.axis) : time?.grain === 'month' ? 'month' : time?.grain === 'day' ? 'day' : 'period';
  switch (request.method) {
    case 'statistics':
      if (along) return `What is the average ${name} across ${pluralLabel(along.label)}${forWhat}?`;
      return measure?.balance ? `What is the average ${name}${forWhat}?` : `What is the average ${perAdjective(per) === per ? '' : `${perAdjective(per)} `}${name}${forWhat}?`.replace('  ', ' ');
    case 'distribution':
      return `How are ${name} values distributed${forWhat}?`;
    case 'trend':
      return `What is the trend in ${name}${forWhat}?`;
    case 'forecast': {
      if (request.target) return `What will ${name} be in ${request.target}${forWhat}?`;
      const horizon = result && result.status === 'ok' && result.method === 'forecast' ? result.horizon : null;
      return horizon ? `Where is ${name} heading over the next ${horizon === 1 ? per : `${horizon} ${per}s`}${forWhat}?` : `Forecast ${name}${forWhat}`;
    }
    case 'anomalies':
      return `Are any ${name} values unusual${forWhat}?`;
    case 'control-limits':
      return `Is ${name} within its control limits${forWhat}?`;
    case 'correlation': {
      const other = request.versus ? getMeasure(model, request.versus) : null;
      return `Do ${name} and ${other ? lower(other.label) : 'the second measure'} move together${forWhat}?`;
    }
    case 'spread':
      return `How much does ${name} vary${forWhat}?`;
  }
}

function attempt(model: DataModel, request: EstimateRequest): EstimateResult {
  try {
    return runEstimate(model, request);
  } catch {
    return { version: 1, status: 'ineligible', revision: model.revision, method: request.method, kind: ESTIMATE_KINDS[request.method], request, code: 'invalid-request', message: 'Lens could not work this out for this view.' };
  }
}

/** Long enough along time, else across groups: the population a method that needs no time reads by default. */
function populationRequest(model: DataModel, method: EstimateId, measure: string): { request: EstimateRequest; result: EstimateResult } {
  const time = defaultTimeField(model);
  const need = MINIMUM_POINTS[method];
  const overTime: EstimateRequest = { method, measure, ...(time ? { along: time.name } : {}) };
  const timed = time ? attempt(model, overTime) : null;
  if (timed && (timed.status === 'ok' || timed.status === 'needs-input')) {
    const count = timed.status === 'ok' ? timed.inputs.points.length : need;
    if (count >= Math.max(need, 3)) return { request: overTime, result: timed };
  }
  const group = defaultGroupField(model, new Set(time ? [time.name] : []));
  if (group) {
    const across: EstimateRequest = { method, measure, along: group.name };
    const result = attempt(model, across);
    if (result.status === 'ok' || result.status === 'needs-input' || !timed) return { request: result.request.along ? { ...across, ...(result.request.slice ? { slice: result.request.slice } : {}) } : across, result };
  }
  if (timed) return { request: overTime, result: timed };
  const plain: EstimateRequest = { method, measure };
  return { request: plain, result: attempt(model, plain) };
}

export function checkEstimates(model: DataModel, allow: readonly EstimateId[] = ESTIMATE_IDS): EstimateEligibility[] {
  const measure = primaryMeasure(model);
  return ESTIMATE_IDS.map((id): EstimateEligibility => {
    const base = { id, kind: ESTIMATE_KINDS[id], label: ESTIMATE_LABELS[id] };
    if (!allow.includes(id)) return { ...base, eligible: false, code: 'not-allowed', reason: 'Turned off in this app.' };
    if (!measure) return { ...base, eligible: false, code: 'no-measure', reason: 'Needs a number to work with, and this view has none Lens can use yet.' };
    let request: EstimateRequest;
    let result: EstimateResult;
    if (id === 'correlation') {
      const others = measures(model).filter((name) => name !== measure);
      if (others.length === 0) return { ...base, eligible: false, code: 'no-pairs', reason: 'Needs two measures, and this view has one.' };
      const time = defaultTimeField(model);
      request = { method: id, measure, versus: others[0] as string, ...(time ? { along: time.name } : {}) };
      result = attempt(model, request);
      if (result.status !== 'ok' && result.status !== 'needs-input' && time) {
        const group = defaultGroupField(model, new Set([time.name]));
        if (group) {
          const across: EstimateRequest = { method: id, measure, versus: others[0] as string, along: group.name };
          const second = attempt(model, across);
          if (second.status === 'ok' || second.status === 'needs-input') {
            request = across;
            result = second;
          }
        }
      }
    } else if (id === 'trend' || id === 'forecast' || id === 'control-limits') {
      request = { method: id, measure };
      result = attempt(model, request);
    } else {
      ({ request, result } = populationRequest(model, id, measure));
    }
    if (result.status === 'needs-input' && result.choice && result.choice.values.length > 0) {
      // Available only if a choice can make it work: tried with the first value, never chosen.
      const tried = attempt(model, { ...request, slice: { ...(request.slice ?? {}), [result.choice.field]: result.choice.values[0] as string } });
      if (tried.status === 'ineligible' || tried.status === 'blocked') {
        return { ...base, eligible: false, code: tried.code, reason: `Even for one ${lower(result.choice.label)}: ${lower(tried.message)}`, ...(tried.hint ? { hint: tried.hint } : {}) };
      }
    }
    if (result.status === 'ok' || result.status === 'needs-input') {
      const defaults: EstimateRequest = { ...request };
      if (result.status === 'ok' && result.request.slice) defaults.slice = { ...result.request.slice };
      if (result.status === 'ok' && result.request.along && !defaults.along) defaults.along = result.request.along;
      // A choice the viewer has to make is asked for, never made for them.
      let question = estimateQuestion(model, defaults, result);
      if (result.status === 'needs-input' && result.choice) {
        // A choice still to make is named in the question, never made: "… for one segment?".
        const asks = question.endsWith('?');
        question = `${asks ? question.slice(0, -1) : question} for one ${lower(result.choice.label)}${asks ? '?' : ''}`;
      }
      if (id === 'forecast' && result.status === 'ok' && result.method === 'forecast') {
        const per = stepNoun(result.inputs.axis);
        question = `Where is ${lower(getMeasure(model, measure)?.label ?? measure)} heading over the next ${result.horizon === 1 ? per : `${result.horizon} ${per}s`}?`;
      }
      return { ...base, eligible: true, defaults, question };
    }
    return { ...base, eligible: false, code: result.code, reason: result.message, ...(result.hint ? { hint: result.hint } : {}) };
  });
}
