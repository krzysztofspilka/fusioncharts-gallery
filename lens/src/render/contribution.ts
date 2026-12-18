/**
 * Contribution: how each group of a declared partition moved between two complete periods,
 * and how those movements add up to the net change.
 */
import type {
  ContributionGroup,
  ContributionResult,
  DecimalString,
  EvidenceRow,
  EvidenceTable,
  RenderedSentence,
  ScopeLine,
  WorkStep,
} from '../types';
import { Decimal } from '../core/decimal';
import type { Env, MetricText, PairText, Parts } from './shared';
import {
  LISTED_ADDENDS,
  absolute,
  asOfPair,
  baseline,
  controlGap,
  countSources,
  describePair,
  differenceExpression,
  listedAddends,
  metricName,
  metricText,
  metricWithUnit,
  moved,
  operandRows,
  operandValues,
  relativeStep,
  showDate,
  slicePhrase,
  sliceText,
  sourceLine,
  sumExpression,
  zoneNote,
} from './shared';
import { capitalize, countWord, joinList, lowerPhrase, pluralize } from './words';

/** Largest movers named in the answer. The rest are summarized. */
const NAMED_GROUPS = 3;
/** Groups given their own line of work, largest movers first. Every group stays in the evidence table. */
const WORK_GROUPS = 50;

interface Wording {
  name: string;
  /** "region" / "regions" */
  singular: string;
  plural: string;
  when: PairText;
  m: MetricText;
}

function allValues(result: ContributionResult): DecimalString[] {
  return [
    result.prior.value,
    result.current.value,
    result.net,
    result.reconciliation.sumOfChanges,
    result.reconciliation.net,
    result.reconciliation.residual,
    ...result.groups.flatMap((group) => [
      ...operandValues(group.prior),
      ...operandValues(group.current),
      group.change,
    ]),
    ...result.control.flatMap((check) => [check.declared, check.computed, check.residual]),
  ];
}

function groupClause(env: Env, group: ContributionGroup, m: MetricText): string {
  return group.direction === 'flat'
    ? `${group.label} was unchanged`
    : `${group.label} ${moved(env, group.direction, m.spokenDelta(group.change), m.prefixed)}`;
}

function sentences(result: ContributionResult, env: Env, w: Wording): RenderedSentence[] {
  const { f } = env;
  const { m, when, plural, singular } = w;
  const out: RenderedSentence[] = [];
  const words = (count: number) => countWord(count, (n) => f.count(n));
  const netFlat = result.direction === 'flat';
  const netKind = result.direction === 'down' ? 'decline' : 'increase';

  // 1. The net movement.
  const slice = slicePhrase(env, result.filters);
  const metric = slice ? `${w.name} ${slice}` : w.name;
  const subject = result.population === 'supplied-groups' ? `${metric} across the supplied ${plural}` : metric;
  const { range } = when;
  if (netFlat) {
    out.push({
      text: `${subject} stayed at ${m.spoken(result.current.value)} ${range}.`,
      claims: ['prior', 'current', 'net'],
    });
  } else {
    const relative = result.relative ? ` (${f.percent(absolute(result.relative.percent))})` : '';
    out.push({
      text: `${subject} ${moved(env, result.direction, m.spokenDelta(result.net), m.prefixed)}${relative} ${range}.`,
      claims: result.relative ? ['net', 'relative'] : ['net'],
    });
  }

  // 2. The groups: the largest movers by name, the rest as one figure.
  const groups = result.groups;
  if (groups.length === 0) return out;
  const groupIds = (list: readonly ContributionGroup[]) => list.map((group) => `group:${group.label}`);
  if (groups.every((group) => group.direction === 'flat')) {
    const [only] = groups;
    const text =
      groups.length === 1 && only
        ? `${only.label} was unchanged.`
        : groups.length === 2
          ? `Neither ${singular} changed.`
          : `None of the ${words(groups.length)} ${plural} changed.`;
    out.push({ text, claims: groupIds(groups) });
    return out;
  }

  const named = groups.length <= NAMED_GROUPS ? groups : groups.slice(0, NAMED_GROUPS);
  const rest = groups.slice(named.length);
  out.push({ text: `${joinList(named.map((group) => groupClause(env, group, m)))}.`, claims: groupIds(named) });

  if (rest.length > 0) {
    // The one figure the renderer derives: the exact sum of the changes it does not name.
    const combined = Decimal.sum(rest.map((group) => Decimal.fromCanonical(group.change) ?? Decimal.ZERO));
    const combinedDirection = combined.isNegative() ? 'down' : combined.isPositive() ? 'up' : 'flat';
    const offsets = !netFlat && combinedDirection !== 'flat' && combinedDirection !== result.direction;
    const offsetting = offsets ? `, partly offsetting the ${netKind}` : '';
    const [last] = rest;
    let text: string;
    if (rest.length === 1 && last) {
      const what =
        last.direction === 'flat'
          ? 'was unchanged'
          : moved(env, last.direction, m.spokenDelta(last.change), m.prefixed);
      text = `The remaining ${singular}, ${last.label}, ${what}${offsetting}.`;
    } else {
      const others = `The other ${words(rest.length)} ${plural}`;
      if (rest.every((group) => group.direction === 'flat')) text = `${others} were unchanged.`;
      else if (combinedDirection === 'flat') text = `${others} together net to no change.`;
      else {
        const change = moved(env, combinedDirection, m.spokenDelta(combined.toString()), m.prefixed);
        text = `${others} together ${change}${offsetting}.`;
      }
    }
    out.push({ text, claims: groupIds(rest) });
  }

  // 3. The reconciliation.
  const movers = named.filter((group) => group.direction !== 'flat').length;
  const together =
    rest.length > 0
      ? `Together, the changes in all ${words(groups.length)} ${plural}`
      : movers === 1
        ? 'That change alone'
        : `Together those ${words(movers)} changes`;
  const plural3rd = rest.length === 0 && movers === 1 ? 's' : '';
  if (!result.reconciliation.reconciled) {
    // Not expected in an ok result, but never papered over if it arrives.
    const sum = m.delta(result.reconciliation.sumOfChanges);
    const gap = m.gap(result.reconciliation.residual);
    out.push({
      text: `The ${singular} changes add up to ${sum}, which differs from the net change by ${gap}.`,
      claims: ['reconciliation', 'net'],
    });
  } else if (netFlat) {
    out.push({
      text:
        rest.length === 0 && movers === 1
          ? 'That change leaves no net change.'
          : `${together} cancel out, leaving no net change.`,
      claims: ['reconciliation', 'net'],
    });
  } else {
    const amount = m.spokenDelta(result.net);
    const net = m.prefixed ? `the ${amount} net ${netKind}` : `the net ${netKind} of ${amount}`;
    out.push({ text: `${together} account${plural3rd} for ${net}.`, claims: ['reconciliation', 'net'] });
  }
  return out;
}

function work(result: ContributionResult, env: Env, w: Wording): WorkStep[] {
  const { f } = env;
  const { m, when, plural } = w;
  const steps: WorkStep[] = [];
  const many = result.groups.length > LISTED_ADDENDS;
  const counted = `${f.count(result.groups.length)} ${plural}`;

  // Each period total with its addends.
  for (const side of ['prior', 'current'] as const) {
    const addends = result.groups.map((group) => group[side].value);
    steps.push({
      label: `${capitalize(side === 'prior' ? when.priorPoint : when.currentPoint)} total`,
      expression: many || addends.length === 0 ? `Sum of ${counted}` : sumExpression(addends, m.compact),
      result: m.value(result[side].value),
    });
  }
  steps.push({
    label: 'Change',
    expression: differenceExpression(result.current.value, result.prior.value, m.compact),
    result: m.delta(result.net),
  });
  if (result.relative) {
    steps.push(relativeStep(f, m, result.relative));
  } else if (result.relativeWithheld) {
    const why = result.relativeWithheld === 'zero-baseline' ? 'zero' : 'negative';
    steps.push({
      label: 'Relative change',
      expression: `${capitalize(baseline(when, 'total'))} is ${why}`,
      result: 'Not given',
    });
  }
  // Each group's pair of values and their difference. A group value made of several
  // source values is first shown as the sum it is.
  for (const group of result.groups.slice(0, WORK_GROUPS)) {
    for (const side of ['prior', 'current'] as const) {
      const addends = listedAddends(group[side]);
      if (addends) {
        steps.push({
          label: `${group.label}, ${side === 'prior' ? when.priorPoint : when.currentPoint}`,
          expression: sumExpression(addends, m.compact),
          result: m.value(group[side].value),
        });
      }
    }
    steps.push({
      label: group.label,
      expression: differenceExpression(group.current.value, group.prior.value, m.compact),
      result: m.delta(group.change),
    });
  }
  if (result.groups.length > WORK_GROUPS) {
    steps.push({
      label: `Other ${plural}`,
      expression: 'Both values of each are listed in the source values table',
      result: `${f.count(result.groups.length - WORK_GROUPS)} more`,
    });
  }
  // The reconciliation line.
  const changes = result.groups.map((group) => group.change);
  const sum = m.compact(result.reconciliation.sumOfChanges);
  steps.push({
    label: 'Reconciliation',
    expression:
      many || changes.length === 0
        ? `Sum of ${f.count(result.groups.length)} ${w.singular} changes = ${sum}`
        : `${sumExpression(changes, m.compact)} = ${sum}`,
    result: result.reconciliation.reconciled
      ? 'Matches the change'
      : `Differs from the change by ${m.gap(result.reconciliation.residual)}`,
  });
  // Control totals, when the host supplied any.
  for (const check of result.control) {
    steps.push({
      label: `${showDate(env, check.period, result.period.grain)} control total`,
      expression: differenceExpression(check.declared, check.computed, m.compact),
      result: check.matches ? 'Matches' : controlGap(check.residual, m),
    });
  }
  return steps;
}

function operands(result: ContributionResult, env: Env, w: Wording): EvidenceTable {
  const { f } = env;
  const rows: EvidenceRow[] = [];
  const periods = { prior: w.when.priorFull, current: w.when.currentFull };
  for (const side of ['prior', 'current'] as const) {
    for (const group of result.groups) {
      rows.push(
        ...operandRows(f, `${side}:${group.label}`, group[side], w.m.compact, (value) => ({
          group: group.label,
          period: periods[side],
          value,
        })),
      );
    }
  }
  for (const check of result.control) {
    rows.push({
      id: `control:${check.period}`,
      cells: {
        group: 'Control total',
        period: showDate(env, check.period, result.period.grain),
        value: w.m.compact(check.declared),
      },
      source: 'Declared by the host',
      ref: null,
    });
  }
  return {
    caption: `${w.name} by ${w.singular}, ${periods.prior} and ${periods.current}`,
    columns: [
      { key: 'group', label: result.partition.label, numeric: false },
      { key: 'period', label: result.period.label, numeric: false },
      { key: 'value', label: metricWithUnit(f, result.metric), numeric: true },
    ],
    rows,
  };
}

function scope(result: ContributionResult, env: Env, w: Wording): ScopeLine[] {
  const { f } = env;
  const count = `${f.count(result.groups.length)} ${result.groups.length === 1 ? w.singular : w.plural}`;
  const checked = result.control.map((check) => showDate(env, check.period, result.period.grain));
  const wasChecked = `only ${joinList(checked)} ${checked.length === 1 ? 'was' : 'were'} checked against a control total`;
  const population =
    result.population === 'control-verified'
      ? `All ${w.plural} (${count}): each period total matches the host's control total`
      : checked.length > 0
        ? `The supplied ${w.plural} only (${count}); ${wasChecked}`
        : `The supplied ${w.plural} only (${count}); no control total checks coverage`;
  // Whole periods depend on where the day starts, so a zone other than UTC is part of what was compared.
  // A balance has no "complete month": what the host attests is a closed snapshot.
  const attested = env.balance ? 'closed snapshots' : `complete ${result.period.grain === 'day' ? 'days' : 'months'}`;
  const periods = `${attested}${zoneNote(result.period)}`;
  const compared = env.balance ? asOfPair(w.when) : `${w.when.priorFull} to ${w.when.currentFull}`;
  return [
    { label: 'Metric', value: metricWithUnit(f, result.metric, 'unit not declared') },
    {
      label: 'Operation',
      value: `Contribution to change by ${w.singular}: each ${w.singular}'s current value minus its prior value`,
    },
    {
      label: 'Compared',
      value: `${compared} (${periods})`,
    },
    { label: 'Slice', value: sliceText(env, result.filters) },
    { label: 'Population', value: population },
    sourceLine(
      env,
      countSources(result.groups.flatMap((group) => [group.prior.sources, group.current.sources])),
      result.revision,
    ),
  ];
}

export function renderContribution(result: ContributionResult, env: Env): Parts {
  // The operands carry the periods as compared (in chronological order).
  const asked = result.request.tool === 'contribution' ? result.request : null;
  const priorKey = result.prior.key || asked?.prior || '';
  const currentKey = result.current.key || asked?.current || '';
  const singular = lowerPhrase(result.partition.label) || 'group';
  const w: Wording = {
    name: metricName(result.metric),
    singular,
    plural: pluralize(singular),
    when: describePair(env, priorKey, currentKey, { kind: 'time', grain: result.period.grain }),
    m: metricText(env.f, result.metric, allValues(result)),
  };
  const notes: string[] = [];
  if (!result.relative && result.relativeWithheld) {
    const why = result.relativeWithheld === 'zero-baseline' ? 'zero' : 'negative';
    notes.push(`No percentage change is given because ${baseline(w.when, 'total')} is ${why}.`);
  }
  return {
    sentences: sentences(result, env, w),
    scope: scope(result, env, w),
    work: work(result, env, w),
    operands: operands(result, env, w),
    notes,
  };
}
