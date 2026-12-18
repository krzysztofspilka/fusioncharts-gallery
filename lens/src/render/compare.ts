/**
 * Compare: the change between two matched observations or two complete periods.
 * A rate is compared in percentage points and never gets a relative percent.
 */
import type { CompareResult, EvidenceTable, Operand, RenderedSentence, ScopeLine, WorkStep } from '../types';
import type { Env, MetricText, PairText, Parts } from './shared';
import {
  absolute,
  asOfPair,
  baseline,
  countSources,
  describePair,
  differenceExpression,
  metricName,
  metricText,
  metricWithUnit,
  moved,
  operandExpression,
  operandRows,
  operandValues,
  relativeStep,
  slicePhrase,
  sliceText,
  sourceLine,
  zoneNote,
} from './shared';
import { capitalize, lowerPhrase } from './words';

interface Wording {
  name: string;
  /** The metric with the slice it is filtered to: "Revenue for West". Just the metric when unfiltered. */
  subject: string;
  when: PairText;
  m: MetricText;
  isRate: boolean;
  /** The relative change, when the answer may print it. */
  relative: CompareResult['relative'];
}

function sentence(result: CompareResult, env: Env, w: Wording): RenderedSentence {
  const { m, when } = w;
  const prior = m.spoken(result.prior.value);
  const current = m.spoken(result.current.value);
  const amount = m.spokenDelta(result.absolute);
  const relative = w.relative ? ` (${env.f.percent(absolute(w.relative.percent))})` : '';
  const claims = w.relative ? ['net', 'relative', 'prior', 'current'] : ['net', 'prior', 'current'];

  if (when.grain === null) {
    // Two categories are not a movement over time, so nothing "fell" or "grew".
    if (result.direction === 'flat') {
      return {
        text: `${w.subject}: ${when.current} and ${when.prior} are the same (${current}).`,
        claims: ['net', 'prior', 'current'],
      };
    }
    const side = result.direction === 'up' ? 'higher' : 'lower';
    return {
      text: `${w.subject}: ${when.current} is ${amount}${relative} ${side} than ${when.prior} (${current} against ${prior}).`,
      claims,
    };
  }
  if (result.direction === 'flat') {
    return {
      text: `${w.subject} stayed at ${current} ${when.range}.`,
      claims: ['net', 'prior', 'current'],
    };
  }
  // Each side is placed where it was observed: "in February" for a flow, "at the end of February" for a balance.
  const change = `${moved(env, result.direction, amount, m.prefixed)}${relative}`;
  return {
    text: `${w.subject} ${change}, from ${prior} ${when.priorAt} to ${current} ${when.currentAt}.`,
    claims,
  };
}

/** One side of the comparison: its addends when the result lists them, otherwise where it came from. */
function operandStep(label: string, operand: Operand, env: Env, m: MetricText): WorkStep {
  return { label, expression: operandExpression(env.f, operand, m.compact), result: m.value(operand.value) };
}

function work(result: CompareResult, env: Env, w: Wording): WorkStep[] {
  const { m, when } = w;
  const steps: WorkStep[] = [
    operandStep(capitalize(when.priorPointFull), result.prior, env, m),
    operandStep(capitalize(when.currentPointFull), result.current, env, m),
    {
      label: 'Change',
      expression: differenceExpression(result.current.value, result.prior.value, m.compact),
      result: m.delta(result.absolute),
    },
  ];
  if (w.relative) {
    steps.push(relativeStep(env.f, m, w.relative));
  } else {
    const why = w.isRate
      ? 'Rates are compared in percentage points'
      : result.relativeWithheld === 'zero-baseline'
        ? `${capitalize(baseline(when, 'value'))} is zero`
        : result.relativeWithheld === 'negative-baseline'
          ? `${capitalize(baseline(when, 'value'))} is negative`
          : null;
    if (why) steps.push({ label: 'Relative change', expression: why, result: 'Not given' });
  }
  return steps;
}

function operands(result: CompareResult, env: Env, w: Wording): EvidenceTable {
  const rows = (id: string, label: string, operand: Operand) =>
    operandRows(env.f, id, operand, w.m.compact, (value) => ({ observation: label, value }));
  return {
    caption: `${w.name}, ${w.when.priorFull} and ${w.when.currentFull}`,
    columns: [
      { key: 'observation', label: result.axis.label, numeric: false },
      { key: 'value', label: metricWithUnit(env.f, result.metric), numeric: true },
    ],
    rows: [...rows('prior', w.when.priorFull, result.prior), ...rows('current', w.when.currentFull, result.current)],
  };
}

function scope(result: CompareResult, env: Env, w: Wording): ScopeLine[] {
  const { when } = w;
  const periods = result.mode === 'periods' && when.grain !== null && when.grain !== 'instant';
  // A balance has no "complete month": what the host attests is a closed snapshot.
  const whole = env.balance ? 'closed snapshots' : `complete ${when.grain === 'day' ? 'days' : 'months'}`;
  const kind = periods ? whole : 'two observations';
  const between = !periods ? 'two observations' : env.balance ? 'two closed snapshots' : 'two complete periods';
  // Whole periods depend on where the day starts, so a zone other than UTC is part of what was compared.
  const zone = periods ? zoneNote(result.axis) : '';
  const unit = w.isRate ? ', in percentage points' : '';
  const aggregated = result.prior.aggregated || result.current.aggregated;
  return [
    { label: 'Metric', value: metricWithUnit(env.f, result.metric, 'unit not declared') },
    {
      label: 'Operation',
      value: `Change between ${between}: current minus prior${unit}`,
    },
    {
      label: 'Compared',
      value:
        when.grain === null
          ? `${when.priorFull} (prior) and ${when.currentFull} (current), ${kind} of ${lowerPhrase(result.axis.label)}`
          : env.balance
            ? `${asOfPair(when)} (${kind}${zone})`
            : `${when.priorFull} to ${when.currentFull} (${kind}${zone})`,
    },
    { label: 'Slice', value: sliceText(env, result.filters) },
    {
      label: 'Population',
      value: aggregated
        ? 'Each side is the sum of the supplied values for that observation'
        : 'One supplied value on each side',
    },
    sourceLine(env, countSources([result.prior.sources, result.current.sources]), result.revision),
  ];
}

export function renderCompare(result: CompareResult, env: Env): Parts {
  const isRate = env.f.unitKind(result.metric) === 'rate';
  // The operands carry the two sides as compared (in chronological order for a time axis).
  const asked = result.request.tool === 'compare' ? result.request : null;
  const priorKey = result.prior.key || asked?.prior || '';
  const currentKey = result.current.key || asked?.current || '';
  const name = metricName(result.metric);
  const slice = slicePhrase(env, result.filters);
  const w: Wording = {
    name,
    subject: slice ? `${name} ${slice}` : name,
    when: describePair(env, priorKey, currentKey, result.axis),
    m: metricText(env.f, result.metric, [
      ...operandValues(result.prior),
      ...operandValues(result.current),
      result.absolute,
    ]),
    isRate,
    relative: isRate ? null : result.relative,
  };
  const notes: string[] = [];
  if (!w.relative) {
    if (isRate) {
      notes.push('A rate is compared in percentage points, so no percentage change is given.');
    } else if (result.relativeWithheld === 'zero-baseline') {
      notes.push(`No percentage change is given because ${baseline(w.when, 'value')} is zero.`);
    } else if (result.relativeWithheld === 'negative-baseline') {
      notes.push(`No percentage change is given because ${baseline(w.when, 'value')} is negative.`);
    }
  }
  return {
    sentences: [sentence(result, env, w)],
    scope: scope(result, env, w),
    work: work(result, env, w),
    operands: operands(result, env, w),
    notes,
  };
}
