/**
 * renderAnswer: deterministic text from a verified result.
 *
 * Calculation is finished before this runs. The renderer formats and arranges figures
 * that are already in the result. Its output depends only on its two arguments: no clock,
 * no randomness, no reading of the environment beyond Intl data for the given locale.
 */
import type {
  OkResult,
  OperationResult,
  RenderAnswerFn,
  RenderedAnswer,
  ResultField,
  ScopeLine,
  TimeGrain,
} from '../types';
import { renderCompare } from './compare';
import { renderContribution } from './contribution';
import { getFormatter } from './format';
import { renderIssue } from './issue';
import { renderRank } from './rank';
import { renderRankByChange } from './rank-change';
import type { Env, Parts } from './shared';
import { emptyEvidence, fieldBook, localizeKeys, metricWithUnit, sliceText, sourceLine } from './shared';
import { renderSummary } from './summary';

/** Scope lines repeated in the copyable brief, in this order. */
const BRIEF_LINES = ['Metric', 'Compared', 'Slice', 'Population'];

/**
 * The claims an answer must be able to cite before any of its figures is stated.
 * A result that lacks one of them is not rendered as an answer.
 */
function requiredClaims(result: OkResult): string[] {
  switch (result.tool) {
    case 'summary':
      return ['count', 'min', 'max', ...(result.total ? ['total'] : [])];
    case 'rank': {
      // A ranking by change states each group's change, not its value.
      const figure = result.change ? 'change' : 'value';
      return result.entries.flatMap((entry) => [`rank:${entry.operand.key}`, `${figure}:${entry.operand.key}`]);
    }
    case 'compare':
      return ['prior', 'current', 'net', ...(result.relative && !result.metric.isRate ? ['relative'] : [])];
    case 'contribution':
      return [
        'prior',
        'current',
        'net',
        ...(result.relative ? ['relative'] : []),
        ...result.groups.map((group) => `group:${group.label}`),
        'reconciliation',
      ];
  }
}

function basicScope(result: OperationResult, env: Env): ScopeLine[] {
  return [
    { label: 'Metric', value: metricWithUnit(env.f, result.metric, 'unit not declared') },
    { label: 'Slice', value: sliceText(env, result.filters ?? {}) },
    sourceLine(env, 0, result.revision),
  ];
}

/** What is shown instead of an answer whose figures cannot be traced to claims. */
function unverifiable(result: OperationResult, env: Env, note: string): Parts {
  let scope: ScopeLine[] = [];
  try {
    scope = basicScope(result, env);
  } catch {
    scope = [];
  }
  return {
    sentences: [{ text: 'This answer could not be checked against its source values, so it is not shown.', claims: [] }],
    scope,
    work: [],
    operands: emptyEvidence(),
    notes: [note],
  };
}

function build(result: OperationResult, env: Env, has: (id: string) => boolean): Parts {
  if (result.status !== 'ok') return renderIssue(result, env);
  const missing = requiredClaims(result).filter((id) => !has(id));
  if (missing.length > 0) {
    return unverifiable(result, env, `The result has no claim for: ${missing.join(', ')}.`);
  }
  switch (result.tool) {
    case 'summary':
      return renderSummary(result, env, has);
    case 'rank':
      return result.change ? renderRankByChange({ ...result, change: result.change }, env) : renderRank(result, env);
    case 'compare':
      return renderCompare(result, env);
    case 'contribution':
      return renderContribution(result, env);
  }
}

function unique(items: readonly string[]): string[] {
  return [...new Set(items)];
}

/**
 * The fields a result describes through its own typed shape, beside `result.fields`: the
 * axis of a comparison, the period and partition of a breakdown, what a ranking is by.
 */
function ownFields(result: OperationResult): [string, ResultField][] {
  const out: [string, ResultField][] = [];
  const add = (field: unknown, label: unknown, kind: ResultField['kind'], grain?: TimeGrain): void => {
    if (typeof field !== 'string' || field.length === 0) return;
    out.push([field, { label: typeof label === 'string' ? label : '', kind, ...(grain ? { grain } : {}) }]);
  };
  if (result.status !== 'ok') {
    if (result.period) add(result.period.field, result.period.label, 'time', result.period.grain);
    if (result.partition) add(result.partition.field, result.partition.label, 'category');
    return out;
  }
  switch (result.tool) {
    case 'compare':
      add(result.axis.field, result.axis.label, result.axis.kind, result.axis.grain);
      break;
    case 'rank':
      add(result.by.field, result.by.label, 'category');
      if (result.change) {
        add(result.change.axis.field, result.change.axis.label, result.change.axis.kind, result.change.axis.grain);
      }
      break;
    case 'contribution':
      add(result.period.field, result.period.label, 'time', result.period.grain);
      add(result.partition.field, result.partition.label, 'category');
      break;
    case 'summary':
      break;
  }
  return out;
}

function createEnv(result: OperationResult, context: { locale: string; origin: string }): Env {
  let own: [string, ResultField][] = [];
  try {
    own = ownFields(result);
  } catch {
    own = []; // A malformed result is reported by the renderer proper.
  }
  return {
    f: getFormatter(context.locale),
    origin: context.origin === 'chart' ? 'chart' : 'rows',
    balance: result.metric?.aggregation === 'balance',
    fields: fieldBook(result.fields, own),
    dates: new Map(),
  };
}

export const renderAnswer: RenderAnswerFn = (result, context): RenderedAnswer => {
  const env = createEnv(result, context);
  const claimIds = new Set((Array.isArray(result.claims) ? result.claims : []).map((claim) => claim.id));
  const has = (id: string): boolean => claimIds.has(id);

  let parts: Parts;
  try {
    parts = build(result, env, has);
  } catch {
    parts = unverifiable(result, env, 'The result does not have the expected shape.');
  }

  // A sentence only ever cites claims the result actually carries.
  const sentences = parts.sentences.map((sentence) => ({
    text: sentence.text,
    claims: unique(sentence.claims.filter(has)),
  }));
  const headline = sentences.map((sentence) => sentence.text).join(' ');
  const briefLines = BRIEF_LINES.flatMap((label) =>
    parts.scope.filter((line) => line.label === label).map((line) => `${line.label}: ${line.value}`),
  );
  // The result's notes are read last, so every key the answer showed as a date is known by then.
  const ownNotes = (Array.isArray(result.notes) ? result.notes : [])
    .map((note) => String(note))
    .filter((note) => parts.supersedes?.(note) !== true)
    .map((note) => localizeKeys(env, note));
  const notes = unique([...ownNotes, ...parts.notes].map((note) => note.trim()).filter((note) => note.length > 0));
  return {
    headline,
    sentences,
    scope: parts.scope,
    work: parts.work,
    operands: parts.operands,
    // A copied answer keeps its caveats: every note travels with the brief.
    brief: [headline, ...briefLines, ...notes.map((note) => `Note: ${note}`)].join('\n'),
    notes,
  };
};
