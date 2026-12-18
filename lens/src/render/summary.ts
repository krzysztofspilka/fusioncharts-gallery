/**
 * Summary: how many values there are, the lowest and the highest, and a total only when
 * the result carries one.
 */
import type {
  EvidenceRow,
  EvidenceTable,
  Operand,
  RenderedSentence,
  ScopeLine,
  SummaryResult,
  WorkStep,
} from '../types';
import type { Env, MetricText, Parts } from './shared';
import {
  evidenceRow,
  metricName,
  metricText,
  metricWithUnit,
  operandExpression,
  operandLabel,
  operandRows,
  operandValues,
  sameValue,
  sliceObservations,
  slicePhrase,
  sliceText,
  sourceLine,
  sourceText,
  withSliceLead,
} from './shared';
import { joinList, lowerPhrase } from './words';

/**
 * Where an extreme value sits: its identifying values, each shown by its own field. A key
 * that is only a row position ("row 3", used when the slice already fixes every
 * identifying field) is left to the source locator in the work and the evidence table.
 */
function where(operand: Operand, env: Env): string {
  const label = operandLabel(env, operand).trim();
  return /^row \d+$/i.test(label) ? '' : label;
}

/**
 * True when a balance is summarized over more than one date: the lowest or highest value
 * is identified by a time field, so the slice does not fix the observation. Such a view
 * has no total whatever else is true of it.
 */
function acrossDates(result: SummaryResult, env: Env): boolean {
  if (!env.balance || result.total) return false;
  return [result.min, result.max].some((operand) =>
    (operand.identity ?? []).some((part) => env.fields.grain(String(part.field), String(part.value)) !== null),
  );
}

function sentences(result: SummaryResult, env: Env, m: MetricText, has: (id: string) => boolean): RenderedSentence[] {
  const { f } = env;
  const { valid, missing } = result.count;
  const metric = lowerPhrase(metricName(result.metric));
  const out: RenderedSentence[] = [];

  const slice = slicePhrase(env, result.filters);
  const counted = withSliceLead(
    slice,
    `there ${valid === 1 ? 'is' : 'are'} ${f.count(valid)} ${valid === 1 ? 'value' : 'values'} for ${metric}`,
  );
  if (has('missing')) {
    const gaps = missing === 0 ? 'none are missing' : `${f.count(missing)} ${missing === 1 ? 'is' : 'are'} missing`;
    out.push({ text: `${counted}; ${gaps}.`, claims: ['count', 'missing'] });
  } else {
    out.push({ text: `${counted}.`, claims: ['count'] });
  }

  const at = (operand: Operand) => {
    const label = where(operand, env);
    return label ? ` (${label})` : '';
  };
  const lowest = m.spoken(result.min.value);
  const highest = m.spoken(result.max.value);
  if (valid === 1) {
    out.push({ text: `The only value is ${lowest}${at(result.min)}.`, claims: ['min', 'max'] });
  } else if (sameValue(result.min.value, result.max.value)) {
    out.push({ text: `Every value is ${lowest}.`, claims: ['min', 'max'] });
  } else {
    out.push({
      text: `The lowest is ${lowest}${at(result.min)} and the highest is ${highest}${at(result.max)}.`,
      claims: ['min', 'max'],
    });
  }

  if (result.total) {
    // A balance is only ever added at one observation, and the total says which.
    const asOf = env.balance ? sliceObservations(env, result.filters) : [];
    const when = asOf.length > 0 ? ` as of ${joinList(asOf)}` : '';
    out.push({ text: `The total${when} is ${m.spoken(result.total.value)}.`, claims: ['total'] });
  }
  return out;
}

function work(result: SummaryResult, env: Env, m: MetricText): WorkStep[] {
  const { f } = env;
  const metric = lowerPhrase(metricName(result.metric));
  const extreme = (label: string, operand: Operand): WorkStep => ({
    label,
    expression: where(operand, env) || sourceText(f, operand.sources),
    result: m.value(operand.value),
  });
  const steps: WorkStep[] = [
    {
      label: 'Valid values',
      expression: `Observations with a value for ${metric}`,
      result: f.count(result.count.valid),
    },
    {
      label: 'Missing values',
      expression: 'Observations with no value; left out, not treated as zero',
      result: f.count(result.count.missing),
    },
    extreme('Lowest', result.min),
    extreme('Highest', result.max),
  ];
  if (result.total) {
    const count = result.total.sources.length;
    steps.push({
      label: 'Total',
      // The addends when the result lists them; otherwise how many values and where they are.
      expression: result.total.aggregated
        ? operandExpression(f, result.total, m.compact)
        : `Sum of ${f.count(count)} ${count === 1 ? 'value' : 'values'} (${sourceText(f, result.total.sources)})`,
      result: m.value(result.total.value),
    });
  } else {
    steps.push({
      label: 'Total',
      expression: acrossDates(result, env)
        ? 'A balance is not added across dates'
        : result.totalWithheld?.trim() || 'Not available for this measure',
      result: 'Not shown',
    });
  }
  return steps;
}

function operands(result: SummaryResult, env: Env, m: MetricText): EvidenceTable {
  const row = (id: string, role: string, operand: Operand, observation: string): EvidenceRow =>
    evidenceRow(env.f, id, { role, observation, value: m.compact(operand.value) }, operand.sources);
  const rows = [
    row('min', 'Lowest', result.min, where(result.min, env)),
    row('max', 'Highest', result.max, where(result.max, env)),
  ];
  if (result.total) {
    const count = result.total.sources.length;
    const counted = `${env.f.count(count)} ${count === 1 ? 'value' : 'values'}`;
    const listed = (result.total.addends ?? []).length >= 2;
    // One row per value added, when the result lists them; otherwise the total as one row.
    rows.push(
      ...operandRows(env.f, 'total', result.total, m.compact, (value) => ({
        role: listed ? 'Added to the total' : 'Total',
        observation: listed ? '' : counted,
        value,
      })),
    );
  }
  return {
    caption: `${metricName(result.metric)}: lowest${result.total ? ', highest and total' : ' and highest'}`,
    columns: [
      { key: 'role', label: 'Figure', numeric: false },
      { key: 'observation', label: 'Observation', numeric: false },
      { key: 'value', label: metricWithUnit(env.f, result.metric), numeric: true },
    ],
    rows,
  };
}

function scope(result: SummaryResult, env: Env): ScopeLine[] {
  const { f } = env;
  const { valid, missing } = result.count;
  return [
    { label: 'Metric', value: metricWithUnit(f, result.metric, 'unit not declared') },
    { label: 'Operation', value: `Summary: count, lowest and highest value${result.total ? ', and total' : ''}` },
    { label: 'Slice', value: sliceText(env, result.filters) },
    {
      label: 'Population',
      value: `${f.count(valid)} valid ${valid === 1 ? 'value' : 'values'}; ${f.count(missing)} missing`,
    },
    sourceLine(env, valid, result.revision),
  ];
}

export function renderSummary(result: SummaryResult, env: Env, has: (id: string) => boolean): Parts {
  const m = metricText(env.f, result.metric, [
    result.min.value,
    result.max.value,
    ...(result.total ? operandValues(result.total) : []),
  ]);
  const notes: string[] = [];
  if (!result.total) {
    if (acrossDates(result, env)) {
      const metric = lowerPhrase(metricName(result.metric));
      notes.push(`A balance such as ${metric} is not added across dates. Choose one date to see its total.`);
    } else if (result.totalWithheld?.trim()) {
      notes.push(result.totalWithheld.trim());
    }
  }
  return {
    sentences: sentences(result, env, m, has),
    scope: scope(result, env),
    work: work(result, env, m),
    operands: operands(result, env, m),
    notes,
  };
}
