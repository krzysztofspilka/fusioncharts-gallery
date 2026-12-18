/**
 * Issue results: a request that could not be answered in full. The headline is a complete
 * plain-language explanation built from the structured fields; codes without a template
 * fall back to the result's own message and hint.
 */
import type {
  Claim,
  ControlCheck,
  DecimalString,
  EvidenceRow,
  EvidenceTable,
  IssueResult,
  RenderedSentence,
  ScopeLine,
  TimeGrain,
  ToolName,
  WorkStep,
} from '../types';
import { compareTimeKeys, yearOf } from '../core/time';
import type { Env, MetricText, Parts } from './shared';
import {
  categoryLabel,
  controlGap,
  countSources,
  differenceExpression,
  evidenceRow,
  isNegative,
  keyGrain,
  metricName,
  metricText,
  metricWithUnit,
  showDate,
  sliceText,
  sourceLine,
  zoneNote,
} from './shared';
import { capitalize, countWord, joinList, lowerPhrase, pluralize } from './words';

/** Missing values spelled out one by one before the copy switches to examples. */
const LISTED_MISSING = 3;
/** Versions of the same figures named one by one before the rest are counted. */
const NAMED_VERSIONS = 6;

const WHAT = new Map<ToolName, string>([
  ['summary', 'summary'],
  ['rank', 'ranking'],
  ['compare', 'comparison'],
  ['contribution', 'breakdown'],
]);

const OPERATION = new Map<ToolName, string>([
  ['summary', 'Summary'],
  ['rank', 'Ranking'],
  ['compare', 'Change between two observations'],
  ['contribution', 'Contribution to change'],
]);

/** Claims that carry a value of the metric itself (not a count, a rank or a percent). */
function isMetricClaim(claim: Claim): boolean {
  return claim.kind === 'value' || claim.kind === 'change' || claim.kind === 'reconciliation' || claim.kind === 'control';
}

interface Wording {
  what: string;
  /** "regions" when the result says so, otherwise "groups". */
  plural: string;
  groupLabel: string;
  comparedKeys: [string, string] | null;
  /**
   * An observation key as said in a sentence: a date only when the result says its field
   * holds dates, and then without the year when the two compared keys share one.
   */
  period(key: string): string;
  periodFull(key: string): string;
  preposition(key: string): string;
  /** A key that is a declared period by definition: a control total's period, a period not attested complete. */
  declaredPeriod(key: string): { label: string; grain: TimeGrain | null };
  m: MetricText;
}

function wording(result: IssueResult, env: Env): Wording {
  const { f } = env;
  const request = result.request;
  // Which keys are dates. The result's own period field says so outright; a compare says
  // so through its axis field; and whatever a contribution compares is a declared period.
  const stated = result.period?.grain ?? null;
  const axisGrain = (key: string): TimeGrain | null =>
    request.tool === 'compare' ? env.fields.grain(request.axis, key) : null;
  const observedGrain = (key: string): TimeGrain | null =>
    stated ?? axisGrain(key) ?? (result.tool === 'contribution' ? keyGrain(key) : null);
  const periodGrain = (key: string): TimeGrain | null => stated ?? axisGrain(key) ?? keyGrain(key);

  let comparedKeys: [string, string] | null = null;
  if ((request.tool === 'compare' || request.tool === 'contribution') && request.prior && request.current) {
    const bothDates = observedGrain(request.prior) !== null && observedGrain(request.current) !== null;
    // Two dates are always described earlier first, however they were asked for.
    comparedKeys =
      bothDates && compareTimeKeys(request.prior, request.current) > 0
        ? [request.current, request.prior]
        : [request.prior, request.current];
  }
  const sameYear =
    comparedKeys !== null &&
    observedGrain(comparedKeys[0]) !== null &&
    observedGrain(comparedKeys[1]) !== null &&
    yearOf(comparedKeys[0]) === yearOf(comparedKeys[1]);
  const label = (key: string, style: 'bare' | 'long'): string => {
    const grain = observedGrain(key);
    return grain ? showDate(env, key, grain, style) : categoryLabel(key);
  };
  const partitionLabel = typeof result.partition?.label === 'string' ? result.partition.label.trim() : '';
  const singular = partitionLabel ? lowerPhrase(partitionLabel) : 'group';
  const values: DecimalString[] = [
    ...(result.control ?? []).flatMap((check) => [check.declared, check.computed, check.residual]),
    ...result.claims.filter(isMetricClaim).map((claim) => claim.value),
  ];
  return {
    what: WHAT.get(result.tool) ?? 'answer',
    plural: pluralize(singular),
    groupLabel: partitionLabel || 'Group',
    comparedKeys,
    period: (key) => label(key, sameYear ? 'bare' : 'long'),
    periodFull: (key) => label(key, 'long'),
    preposition: (key) => {
      const grain = observedGrain(key);
      return grain === null ? 'for' : grain === 'month' ? 'in' : 'on';
    },
    declaredPeriod: (key) => {
      const grain = periodGrain(key);
      return { label: grain ? showDate(env, key, grain, 'long') : categoryLabel(key), grain };
    },
    m: metricText(f, result.metric, values),
  };
}

function missingValueSentences(result: IssueResult, env: Env, w: Wording): RenderedSentence[] {
  // One entry per group and period, however many source rows were empty.
  const seen = new Set<string>();
  const missing = (result.missing ?? []).filter(({ group, period }) => {
    const id = JSON.stringify([group, period]);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const consequence = `so the ${w.what} cannot be completed.`;
  const remedy = missing.length === 1 ? 'Supply it, or an explicit zero.' : 'Supply them, or explicit zeros.';
  const named = (period: string): string => (period.trim().length > 0 ? `${w.period(period)} ` : '');
  let text: string;
  if (missing.length <= LISTED_MISSING) {
    const clauses = missing.map(({ group, period }) =>
      group.trim().length > 0 ? `${group} has no ${named(period)}value` : `there is no ${named(period)}value`,
    );
    text = `${capitalize(joinList(clauses))}, ${consequence}`;
  } else {
    const examples = missing.slice(0, LISTED_MISSING - 1).map(({ group, period }) => {
      const who = group.trim().length > 0 ? group : 'the data';
      return period.trim().length > 0 ? `${who} ${w.preposition(period)} ${w.period(period)}` : who;
    });
    // The list may be cut short. Only a result that says how many there are in all gets a count.
    const total = result.missingCount;
    const counted = typeof total === 'number' && Number.isSafeInteger(total) && total >= missing.length;
    text = counted
      ? `${capitalize(countWord(total, (n) => env.f.count(n)))} values are missing, including ${joinList(examples)}, ${consequence}`
      : `Values are missing for ${examples.join(', ')} and others, ${consequence}`;
  }
  return [
    { text, claims: [] },
    { text: remedy, claims: [] },
  ];
}

function controlSentences(result: IssueResult, failed: readonly ControlCheck[], w: Wording): RenderedSentence[] {
  const out: RenderedSentence[] = [];
  failed.forEach((check, index) => {
    // The period total is cited when the result established it as a claim.
    const total = result.claims.find(
      (claim) =>
        claim.kind === 'value' &&
        claim.subject === null &&
        claim.observations.length === 1 &&
        claim.observations[0] === check.period,
    );
    const control = `control:${check.period}`;
    const supplied = w.m.value(check.computed);
    const declared = w.m.value(check.declared);
    // A control total's period is a declared period, so it is a date whatever else is known.
    const period = w.comparedKeys?.includes(check.period) ? w.period(check.period) : w.declaredPeriod(check.period).label;
    out.push({
      text: `${capitalize(period)}: the supplied ${w.plural} add up to ${supplied} but the control total is ${declared}.`,
      claims: total ? [control, total.id] : [control],
    });
    const gap = w.m.gap(check.residual);
    const finding = isNegative(check.residual)
      ? `That is ${gap} more than the control total`
      : `${gap} ${w.m.verb(check.residual)} unaccounted for`;
    const last = index === failed.length - 1;
    out.push({ text: last ? `${finding}, so the ${w.what} is not shown.` : `${finding}.`, claims: [control] });
  });
  return out;
}

/**
 * A period the host has not attested complete cannot stand for the whole month or day.
 * Built from the keys alone: no figures.
 */
function incompleteSentences(keys: readonly string[], env: Env, w: Wording): RenderedSentence[] {
  const periods = keys.map((key) => w.declaredPeriod(key));
  const grains = new Set(periods.map((period) => period.grain));
  const [grain] = grains;
  const unit = grains.size === 1 && (grain === 'month' || grain === 'day') ? grain : 'period';
  const names = joinList(periods.map((period) => period.label));
  if (env.balance) {
    // A balance has no full month to be complete: what is missing is a closed snapshot.
    const first =
      periods.length === 1
        ? `${capitalize(names)} is not marked as a closed snapshot, so it is not compared as one.`
        : `${capitalize(names)} are not marked as closed snapshots, so they are not compared as such.`;
    return [
      { text: first, claims: [] },
      { text: 'Compare two closed snapshots, or choose observed dates.', claims: [] },
    ];
  }
  const first =
    periods.length === 1
      ? `${capitalize(names)} is not marked complete, so it is not compared as a full ${unit}.`
      : `${capitalize(names)} are not marked complete, so they are not compared as full ${unit}s.`;
  return [
    { text: first, claims: [] },
    { text: `Compare two complete ${unit}s, or choose observed dates.`, claims: [] },
  ];
}

/**
 * A dimension whose values are versions of the same figures (Budget and Actual): the
 * request would have added them together. Names the values, so the choice is in front
 * of the viewer, and states no figure. null when the result does not say which values.
 */
function notAdditiveSentences(result: IssueResult, env: Env): RenderedSentence[] | null {
  const dimension = result.dimension;
  const values = (Array.isArray(dimension?.values) ? dimension.values : []).filter(
    (value): value is string => typeof value === 'string' && value.trim().length > 0,
  );
  if (!dimension || values.length < 2) return null;
  const label = typeof dimension.label === 'string' ? dimension.label.trim() : '';
  const singular = label ? lowerPhrase(label) : 'version';
  const metric = lowerPhrase(metricName(result.metric)) || 'figures';
  const shown = values.slice(0, NAMED_VERSIONS).map(categoryLabel);
  const names =
    values.length > NAMED_VERSIONS
      ? `${shown.join(', ')} and ${env.f.count(values.length - NAMED_VERSIONS)} more`
      : joinList(shown);
  const pair = values.length === 2 ? 'the two' : 'two of them';
  const first = `${names} are versions of the same ${metric}, so they are not added together.`;
  // A breakdown of a change has nowhere to hold the choice: the way on is the comparison.
  const second =
    result.tool === 'contribution'
      ? `A breakdown reads one ${singular} only: compare ${pair} instead.`
      : `Choose one ${singular}, or compare ${pair}.`;
  return [
    { text: first, claims: [] },
    { text: second, claims: [] },
  ];
}

function fallbackSentences(result: IssueResult): RenderedSentence[] {
  const out: RenderedSentence[] = [];
  const message = result.message.trim();
  const hint = result.hint?.trim() ?? '';
  out.push({ text: message || 'This question cannot be answered from the current data.', claims: [] });
  if (hint && hint !== message) out.push({ text: hint, claims: [] });
  return out;
}

function work(result: IssueResult, w: Wording): WorkStep[] {
  return (result.control ?? []).map((check) => ({
    label: `${w.declaredPeriod(check.period).label} control total`,
    expression: differenceExpression(check.declared, check.computed, w.m.compact),
    result: check.matches ? 'Matches' : controlGap(check.residual, w.m),
  }));
}

function operands(result: IssueResult, env: Env, w: Wording): EvidenceTable {
  const rows: EvidenceRow[] = result.claims
    .filter((claim) => claim.kind === 'value')
    .map((claim) =>
      evidenceRow(
        env.f,
        `claim:${claim.id}`,
        {
          group: claim.subject === null ? `All ${w.plural}` : categoryLabel(claim.subject),
          observation: claim.observations.map((key) => w.periodFull(key)).join(' to '),
          value: w.m.compact(claim.value),
        },
        claim.sources,
      ),
    );
  for (const check of result.control ?? []) {
    rows.push({
      id: `control:${check.period}`,
      cells: {
        group: 'Control total',
        observation: w.declaredPeriod(check.period).label,
        value: w.m.compact(check.declared),
      },
      source: 'Declared by the host',
      ref: null,
    });
  }
  return {
    caption:
      rows.length > 0
        ? `${metricName(result.metric)}: the values established before the ${w.what} stopped`
        : 'No source values',
    columns: [
      { key: 'group', label: w.groupLabel, numeric: false },
      { key: 'observation', label: 'Observation', numeric: false },
      { key: 'value', label: metricWithUnit(env.f, result.metric), numeric: true },
    ],
    rows,
  };
}

function scope(result: IssueResult, env: Env, w: Wording): ScopeLine[] {
  const lines: ScopeLine[] = [];
  if (result.metric.label.trim() || result.metric.field.trim()) {
    lines.push({ label: 'Metric', value: metricWithUnit(env.f, result.metric, 'unit not declared') });
  }
  const state =
    result.status === 'blocked' ? 'blocked' : result.status === 'needs-input' ? 'waiting for input' : 'not available';
  lines.push({ label: 'Operation', value: `${OPERATION.get(result.tool) ?? 'Question'} (${state})` });
  if (w.comparedKeys) {
    const zone = zoneNote(result.period);
    lines.push({
      label: 'Compared',
      value: `${w.periodFull(w.comparedKeys[0])} to ${w.periodFull(w.comparedKeys[1])}${zone ? ` (${zone.slice(2)})` : ''}`,
    });
  }
  lines.push({ label: 'Slice', value: sliceText(env, result.filters) });
  const sources = result.claims.filter((claim) => claim.kind === 'value').map((claim) => claim.sources);
  lines.push(sourceLine(env, countSources(sources), result.revision));
  return lines;
}

export function renderIssue(result: IssueResult, env: Env): Parts {
  const w = wording(result, env);
  const failed = (result.control ?? []).filter((check) => !check.matches);
  const incomplete = [...new Set((result.incomplete ?? []).filter((key) => typeof key === 'string' && key.trim()))];
  let sentences: RenderedSentence[];
  if (result.code === 'missing-value' && (result.missing?.length ?? 0) > 0) {
    sentences = missingValueSentences(result, env, w);
  } else if (result.code === 'control-mismatch' && failed.length > 0) {
    sentences = controlSentences(result, failed, w);
  } else if (result.code === 'period-incomplete' && incomplete.length > 0) {
    sentences = incompleteSentences(incomplete, env, w);
  } else {
    sentences = (result.code === 'not-additive' ? notAdditiveSentences(result, env) : null) ?? fallbackSentences(result);
  }
  return {
    sentences,
    scope: scope(result, env, w),
    work: work(result, w),
    operands: operands(result, env, w),
    notes: [],
  };
}
