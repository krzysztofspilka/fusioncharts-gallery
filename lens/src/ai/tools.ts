/**
 * The model's tool calls, checked and run exactly through the engine.
 *
 * A call is first held to its tool's shape: known options only, strings where strings
 * belong, a slice of field names to single values. Then two product rules:
 *   - the tool must be one this view may run (eligibility, the app's allowlist);
 *   - a category value may appear in a call only if the viewer named it: Lens never
 *     chooses a category for the viewer, and neither may the model on its behalf.
 * What passes goes to the same `answer()` the drawer uses. Whatever the engine says,
 * a result or a refusal, goes back to the model as typed claims and Lens's own sentences.
 */
import { answer, answerEstimate, describeEstimate, describeRequest, estimatesOf } from '../engine';
import type { Analysis } from '../engine';
import { fieldOf } from '../engine/shared';
import { Decimal } from '../core/decimal';
import type { EstimateFigure, EstimateId, EstimateRequest, EstimateResult, RenderedEstimate } from '../estimates/types';
import type {
  AiClaim, AiToolCall, AiToolResult, Claim, Formatter, MetricRef, OperationRequest, OperationResult, RenderedAnswer, Slice, ToolName,
} from '../types';
import { TOOL_NAMES } from '../types';
import { estimateIdOf } from './describe';

/** A call that ran in the engine. */
export interface Executed {
  callId: string;
  request: OperationRequest;
  result: OperationResult;
  rendered: RenderedAnswer;
  question: string;
}

/** A statistic or an estimate the model asked for, made in the engine. */
export interface ExecutedEstimate {
  callId: string;
  request: EstimateRequest;
  result: EstimateResult;
  rendered: RenderedEstimate;
  question: string;
}

export interface ToolContext {
  analysis: Analysis;
  formatter: Formatter;
  /** What the viewer typed for this question (and the one before it, for a follow-up). */
  asked: readonly string[];
}

const KEYS: Readonly<Record<ToolName, readonly string[]>> = {
  summary: ['measure', 'slice'],
  rank: ['measure', 'by', 'slice', 'order', 'limit', 'change'],
  compare: ['measure', 'axis', 'prior', 'current', 'slice'],
  contribution: ['prior', 'current'],
};
const MAX_STRING = 256;
const MAX_SLICE = 8;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

class Invalid extends Error {}

function text(input: Record<string, unknown>, key: string, required: boolean): string | undefined {
  const value = input[key];
  if (value === undefined) {
    if (required) throw new Invalid(`"${key}" is required.`);
    return undefined;
  }
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_STRING) throw new Invalid(`"${key}" must be a non-empty string.`);
  return value;
}

function sliceOf(input: Record<string, unknown>): Slice | undefined {
  const value = input.slice;
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new Invalid('"slice" must be an object of field names to values.');
  const entries = Object.entries(value);
  if (entries.length > MAX_SLICE) throw new Invalid(`"slice" may hold at most ${MAX_SLICE} fields.`);
  const slice: Slice = {};
  for (const [field, item] of entries) {
    if (typeof item !== 'string' || item.length === 0 || item.length > MAX_STRING) throw new Invalid(`"slice.${field}" must be one value, as a string.`);
    Object.defineProperty(slice, field, { value: item, enumerable: true, writable: true, configurable: true });
  }
  return entries.length > 0 ? slice : undefined;
}

/** The request a call stands for, or Invalid with the reason. Fields and keys are checked by the engine. */
function requestOf(name: ToolName, input: Record<string, unknown>): OperationRequest {
  const unknown = Object.keys(input).filter((key) => !KEYS[name].includes(key));
  if (unknown.length > 0) throw new Invalid(`Unknown option${unknown.length === 1 ? '' : 's'} for ${name}: ${unknown.join(', ')}.`);
  switch (name) {
    case 'summary': {
      const request: OperationRequest = { tool: 'summary', measure: text(input, 'measure', true) as string };
      const slice = sliceOf(input);
      if (slice) request.slice = slice;
      return request;
    }
    case 'compare': {
      const request: OperationRequest = {
        tool: 'compare',
        measure: text(input, 'measure', true) as string,
        axis: text(input, 'axis', true) as string,
        prior: text(input, 'prior', true) as string,
        current: text(input, 'current', true) as string,
      };
      const slice = sliceOf(input);
      if (slice) request.slice = slice;
      return request;
    }
    case 'contribution':
      return { tool: 'contribution', prior: text(input, 'prior', true) as string, current: text(input, 'current', true) as string };
    case 'rank': {
      const request: OperationRequest = { tool: 'rank', measure: text(input, 'measure', true) as string, by: text(input, 'by', true) as string };
      const slice = sliceOf(input);
      if (slice) request.slice = slice;
      const order = input.order;
      if (order !== undefined) {
        if (order !== 'asc' && order !== 'desc') throw new Invalid('"order" must be "desc" or "asc".');
        request.order = order;
      }
      const limit = input.limit;
      if (limit !== undefined) {
        if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 50) throw new Invalid('"limit" must be a whole number from 1 to 50.');
        request.limit = limit;
      }
      const change = input.change;
      if (change !== undefined) {
        if (!isRecord(change) || Object.keys(change).some((key) => !['axis', 'prior', 'current'].includes(key))) {
          throw new Invalid('"change" must be { "axis", "prior", "current" }.');
        }
        request.change = { axis: text(change, 'axis', true) as string, prior: text(change, 'prior', true) as string, current: text(change, 'current', true) as string };
      }
      return request;
    }
  }
}

const words = (value: string): string =>
  ` ${value.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

/** True when `value` occurs in what the viewer typed, as whole words, ignoring case and punctuation. */
export function named(value: string, asked: readonly string[]): boolean {
  const needle = words(value);
  if (needle.trim() === '') return false;
  return asked.some((question) => words(question).includes(needle));
}

/** The category values a request fixes or compares: each must have been named by the viewer. */
function categoryChoices(analysis: Analysis, request: OperationRequest): { field: string; value: string }[] {
  const { model } = analysis;
  const isCategory = (field: string): boolean => Object.hasOwn(model.columns, field) && model.columns[field]?.kind === 'dimension';
  const out: { field: string; value: string }[] = [];
  if ('slice' in request && request.slice) {
    for (const [field, value] of Object.entries(request.slice)) if (isCategory(field)) out.push({ field, value });
  }
  if (request.tool === 'compare' && isCategory(request.axis)) {
    out.push({ field: request.axis, value: request.prior }, { field: request.axis, value: request.current });
  }
  if (request.tool === 'rank' && request.change && isCategory(request.change.axis)) {
    out.push({ field: request.change.axis, value: request.change.prior }, { field: request.change.axis, value: request.change.current });
  }
  return out;
}

/** A claim's value written the way Lens writes it. */
export function formatClaim(claim: Claim, metric: MetricRef, formatter: Formatter): string {
  try {
    switch (claim.kind) {
      case 'relative-change':
        return formatter.percent(claim.value, { signed: true });
      case 'change':
      case 'reconciliation':
      case 'control':
        return formatter.change(claim.value, metric, { signed: true });
      case 'rank':
      case 'count':
        return formatter.number(claim.value);
      default:
        return formatter.measure(claim.value, metric);
    }
  } catch {
    return claim.value;
  }
}

function claimsFor(result: OperationResult, formatter: Formatter): AiClaim[] {
  return result.claims.map((claim) => ({
    id: claim.id,
    kind: claim.kind,
    metric: result.metric.label,
    subject: claim.subject,
    value: claim.value,
    formatted: formatClaim(claim, result.metric, formatter),
    unit: claim.unit,
    observations: [...claim.observations],
    filters: { ...claim.filters },
  }));
}

const ESTIMATE_KEYS = ['measure', 'along', 'slice', 'versus', 'target', 'focus'];
const FOCUS: Readonly<Partial<Record<EstimateId, readonly string[]>>> = {
  statistics: ['mean', 'median', 'min', 'max', 'count'],
  spread: ['sd', 'variance'],
};

function estimateRequestOf(method: EstimateId, input: Record<string, unknown>): EstimateRequest {
  const unknown = Object.keys(input).filter((key) => !ESTIMATE_KEYS.includes(key));
  if (unknown.length > 0) throw new Invalid(`Unknown option${unknown.length === 1 ? '' : 's'}: ${unknown.join(', ')}.`);
  const request: EstimateRequest = { method, measure: text(input, 'measure', true) as string };
  const along = text(input, 'along', false);
  if (along) request.along = along;
  const slice = sliceOf(input);
  if (slice) request.slice = slice;
  const versus = text(input, 'versus', method === 'correlation');
  if (versus !== undefined) {
    if (method !== 'correlation') throw new Invalid('"versus" is only for correlation.');
    request.versus = versus;
  }
  const target = text(input, 'target', false);
  if (target !== undefined) {
    if (method !== 'forecast') throw new Invalid('"target" is only for forecast.');
    request.target = target;
  }
  const focus = text(input, 'focus', false);
  if (focus !== undefined) {
    if (!(FOCUS[method] ?? []).includes(focus)) throw new Invalid(`"focus" must be one of ${(FOCUS[method] ?? []).join(', ') || 'nothing for this tool'}.`);
    request.focus = focus as EstimateRequest['focus'];
  }
  return request;
}

/** An estimate figure written the way Lens writes it. */
export function formatFigure(figure: EstimateFigure, metric: MetricRef, formatter: Formatter): string {
  const digits = Math.min(Decimal.parse(figure.value)?.normalize().scale ?? 0, figure.exact ? 12 : 6);
  try {
    switch (figure.kind) {
      case 'count':
        return formatter.number(figure.value);
      case 'ratio':
        return formatter.number(figure.value, { fractionDigits: digits });
      case 'change':
        return formatter.change(figure.value, metric, { signed: false });
      default:
        return formatter.measure(figure.value, metric);
    }
  } catch {
    return figure.value;
  }
}

function runEstimateCall(method: EstimateId, call: AiToolCall, context: ToolContext): { output: AiToolResult; estimate?: ExecutedEstimate } {
  const { analysis, formatter } = context;
  const base = { callId: call.id, tool: call.name };
  const entry = estimatesOf(analysis).find((item) => item.id === method);
  if (!entry || entry.code === 'not-allowed') return { output: { ...base, status: 'refused', reason: 'This is turned off in this app.' } };
  let request: EstimateRequest;
  try {
    request = estimateRequestOf(method, isRecord(call.input) ? call.input : {});
  } catch (error) {
    return { output: { ...base, status: 'invalid', reason: error instanceof Invalid ? error.message : 'The call could not be read.' } };
  }
  const { model } = analysis;
  const isCategory = (field: string): boolean => Object.hasOwn(model.columns, field) && model.columns[field]?.kind === 'dimension';
  const chosen = Object.entries(request.slice ?? {}).filter(([field, value]) => isCategory(field) && !named(value, context.asked));
  if (chosen.length > 0) {
    const listed = chosen.map(([field, value]) => `"${value}" (${fieldOf(model, field)?.label ?? field})`).join(', ');
    return { output: { ...base, status: 'invalid', reason: `The viewer did not name ${listed}. Lens does not choose a category for the viewer: ask which one they mean.` } };
  }
  let ran: { result: EstimateResult; rendered: RenderedEstimate };
  try {
    ran = answerEstimate(analysis, request, { locale: formatter.locale, origin: model.origin });
  } catch {
    return { output: { ...base, status: 'refused', reason: 'Lens could not work this out.' } };
  }
  const { result, rendered } = ran;
  const question = describeEstimate(analysis, result.request, result);
  const estimate: ExecutedEstimate = { callId: call.id, request: result.request, result, rendered, question };
  if (result.status !== 'ok') {
    return { estimate, output: { ...base, status: 'refused', question, reason: result.message, ...(result.hint ? { hint: result.hint } : {}), label: result.kind } };
  }
  return {
    estimate,
    output: {
      ...base,
      status: 'ok',
      question,
      label: result.kind,
      sentences: rendered.sentences.map((sentence) => ({ text: sentence.text, claims: [...sentence.figures] })),
      figures: result.figures.map((figure) => ({ id: figure.id, value: figure.value, formatted: formatFigure(figure, result.metric, formatter), exact: figure.exact })),
      evidence: rendered.evidence.map((line) => ({ ...line })),
      ...(rendered.notes.length > 0 ? { notes: [...rendered.notes] } : {}),
    },
  };
}

/** Check one call and run it. Never throws. */
export function runToolCall(call: AiToolCall, context: ToolContext): { output: AiToolResult; executed?: Executed; estimate?: ExecutedEstimate } {
  const { analysis, formatter } = context;
  const base = { callId: call.id, tool: call.name };
  const estimateId = estimateIdOf(call.name);
  if (estimateId) return runEstimateCall(estimateId, call, context);
  if (!(TOOL_NAMES as readonly string[]).includes(call.name)) {
    return { output: { ...base, status: 'invalid', reason: `There is no check called "${call.name}". The checks are ${TOOL_NAMES.join(', ')}; the statistics and estimates are listed with the tools.` } };
  }
  const name = call.name as ToolName;
  const entry = analysis.eligibility.find((item) => item.tool === name);
  if (!entry?.eligible) {
    const reason = entry?.code === 'not-allowed' ? 'This check is turned off in this app.' : (entry?.reason ?? 'This check is not available for this view.');
    return { output: { ...base, status: 'refused', reason, ...(entry?.hint ? { hint: entry.hint } : {}) } };
  }
  let request: OperationRequest;
  try {
    request = requestOf(name, isRecord(call.input) ? call.input : {});
  } catch (error) {
    const reason = error instanceof Invalid ? error.message : 'The call could not be read.';
    return { output: { ...base, status: 'invalid', reason } };
  }
  const chosen = categoryChoices(analysis, request).filter((choice) => !named(choice.value, context.asked));
  if (chosen.length > 0) {
    const listed = chosen.map((choice) => `"${choice.value}" (${fieldOf(analysis.model, choice.field)?.label ?? choice.field})`).join(', ');
    return {
      output: {
        ...base,
        status: 'invalid',
        reason: `The viewer did not name ${listed}. Lens does not choose a category for the viewer: ask which one they mean.`,
      },
    };
  }
  let ran: { result: OperationResult; rendered: RenderedAnswer };
  try {
    ran = answer(analysis, request, { locale: formatter.locale, origin: analysis.model.origin });
  } catch {
    return { output: { ...base, status: 'refused', reason: 'Lens could not run this check.' } };
  }
  const { result, rendered } = ran;
  const question = describeRequest(analysis, result.request) ?? rendered.headline;
  const executed: Executed = { callId: call.id, request: result.request, result, rendered, question };
  if (result.status !== 'ok') {
    return {
      executed,
      output: {
        ...base,
        status: 'refused',
        question,
        reason: rendered.headline || result.message,
        ...(result.hint ? { hint: result.hint } : {}),
      },
    };
  }
  return {
    executed,
    output: {
      ...base,
      status: 'ok',
      question,
      sentences: rendered.sentences.map((sentence) => ({ text: sentence.text, claims: [...sentence.claims] })),
      claims: claimsFor(result, formatter),
      ...(rendered.notes.length > 0 ? { notes: [...rendered.notes] } : {}),
    },
  };
}
