/**
 * Rank by change: the groups in order of how much each moved between two observations.
 *
 * Each entry's figure is its own change (current − prior). The answer names the two
 * observations once, says who moved the most in the direction the ranking is about, and
 * says nothing about the changes adding up: that claim belongs to contribution.
 */
import type {
  DecimalString,
  Direction,
  EvidenceRow,
  EvidenceTable,
  Operand,
  RankEntry,
  RankResult,
  RenderedSentence,
  ScopeLine,
  WorkStep,
} from '../types';
import { Decimal } from '../core/decimal';
import { NAMED_TIES, SPOKEN_RANKS, WORK_ENTRIES, controlParts, coverageNotes, label, listNames, tiers } from './rank';
import type { Env, MetricText, PairText, Parts } from './shared';
import {
  asOfPair,
  countSources,
  describePair,
  differenceExpression,
  metricName,
  metricText,
  metricWithUnit,
  movementVerb,
  operandRows,
  operandValues,
  slicePhrase,
  sliceText,
  sourceLine,
} from './shared';
import { capitalize, countWord, joinList, lowerPhrase, ordinal, pluralize } from './words';

export type RankByChange = RankResult & { change: NonNullable<RankResult['change']> };

interface Wording {
  /** "customer" / "customers" */
  singular: string;
  plural: string;
  /** "60-day-plus receivables", as said inside a sentence. */
  metric: string;
  when: PairText;
  m: MetricText;
}

function directionOf(change: DecimalString): Direction {
  const sign = Decimal.fromCanonical(change)?.sign() ?? 0;
  return sign > 0 ? 'up' : sign < 0 ? 'down' : 'flat';
}

/**
 * "rose", "fell", "was unchanged" between two dates; "is up", "is down", "is unchanged"
 * between two categories, which are not a movement over time.
 */
function verb(env: Env, when: PairText, direction: Direction, several: boolean): string {
  if (when.grain === null) {
    const be = several ? 'are' : 'is';
    return direction === 'flat' ? `${be} unchanged` : `${be} ${direction === 'up' ? 'up' : 'down'}`;
  }
  if (direction === 'flat') return several ? 'were unchanged' : 'was unchanged';
  return movementVerb(env, direction);
}

/** Which end of the order comes first: a descending ranking leads with the largest rise. */
function orderWords(result: RankByChange): string {
  return result.order === 'asc' ? 'largest fall first' : 'largest rise first';
}

function sentences(result: RankByChange, env: Env, w: Wording): RenderedSentence[] {
  const { m, when } = w;
  const words = (count: number) => countWord(count, (n) => env.f.count(n));
  // The direction the ranking is about: the largest rise first, or the largest fall first.
  const framing: Direction = result.order === 'asc' ? 'down' : 'up';
  const slice = slicePhrase(env, result.filters);
  // "from February to March" for a flow; "from the end of February to the end of March" for a balance by month.
  const between = when.grain === null ? `comparing ${when.current} with ${when.prior}` : when.range;
  // The first sentence names the slice and the two observations, once.
  const lead = slice ? `${capitalize(slice)}, ${between}, ` : `${capitalize(between)}, `;

  return tiers(result.entries)
    .slice(0, SPOKEN_RANKS)
    .map((tier, index) => {
      const [first] = tier.entries;
      const several = tier.entries.length > 1;
      const counted = tier.entries.length > NAMED_TIES;
      const direction = first ? directionOf(first.operand.value) : 'flat';
      // A count that opens a sentence is capitalized; a group's own label is never recased.
      const count = index === 0 ? words(tier.entries.length) : capitalize(words(tier.entries.length));
      const names = counted ? `${count} ${w.plural}` : joinList(tier.entries.map(label));
      const including = counted ? `, including ${joinList(tier.entries.slice(0, 3).map(label))}` : '';
      // Only a movement in the ranked direction has a place in the order worth saying.
      const place = direction !== framing ? '' : tier.rank === 1 ? ' the most' : ` ${ordinal(tier.rank)} most`;
      const about = index === 0 ? ` on ${w.metric}` : '';
      const amount =
        direction === 'flat' || !first ? '' : `, by ${m.spokenDelta(first.operand.value)}${several ? ' each' : ''}`;
      // The two values behind the leading change, when one group leads alone.
      let values = '';
      if (index === 0 && !several && first?.prior && first.current && direction !== 'flat') {
        const [prior, current] = [m.spoken(first.prior.value), m.spoken(first.current.value)];
        values = when.grain === null ? ` (${current} against ${prior})` : ` (from ${prior} to ${current})`;
      }
      const body = `${names} ${verb(env, when, direction, several)}${place}${about}${amount}${values}${including}.`;
      return {
        text: index === 0 ? `${lead}${body}` : body,
        claims: tier.entries.flatMap((entry) => [`rank:${entry.operand.key}`, `change:${entry.operand.key}`]),
      };
    });
}

function work(result: RankByChange, env: Env, w: Wording): WorkStep[] {
  const { f } = env;
  const { m } = w;
  const steps: WorkStep[] = [
    {
      label: 'Compared',
      expression: `${capitalize(w.plural)} with a value for ${w.metric} on both sides`,
      result: f.count(result.totalGroups),
    },
  ];
  if (result.missing.length > 0) {
    steps.push({
      label: 'Left out',
      expression: `No value on one or both sides: ${listNames(result.missing, f.count)}`,
      result: f.count(result.missing.length),
    });
  }
  steps.push({
    label: 'Order',
    expression: `By change in ${w.metric}, ${orderWords(result)}; equal changes share a rank`,
    result: `${f.count(result.entries.length)} shown`,
  });
  // One line per entry: current − prior = change.
  for (const entry of result.entries.slice(0, WORK_ENTRIES)) {
    const pair =
      entry.prior && entry.current
        ? `: ${differenceExpression(entry.current.value, entry.prior.value, m.compact)}`
        : '';
    steps.push({
      label: `Rank ${f.count(entry.rank)}${entry.tied ? ' (tied)' : ''}`,
      expression: `${label(entry)}${pair}`,
      result: m.delta(entry.operand.value),
    });
  }
  if (result.entries.length > WORK_ENTRIES) {
    steps.push({
      label: 'Further ranks',
      expression: 'Listed in the source values table',
      result: `${f.count(result.entries.length - WORK_ENTRIES)} more`,
    });
  }
  return steps;
}

/** Both values of every ranked group: the prior one, then the current one. */
function operands(result: RankByChange, env: Env, w: Wording): EvidenceTable {
  const side = (entry: RankEntry, id: 'prior' | 'current', operand: Operand | undefined, observation: string): EvidenceRow[] =>
    operand
      ? operandRows(env.f, `${id}:${entry.operand.key}`, operand, w.m.compact, (value) => ({
          rank: env.f.count(entry.rank),
          group: label(entry),
          observation,
          value,
        }))
      : [];
  return {
    caption: `${metricName(result.metric)} by ${w.singular}, ${w.when.priorFull} and ${w.when.currentFull}`,
    columns: [
      { key: 'rank', label: 'Rank', numeric: true },
      { key: 'group', label: result.by.label, numeric: false },
      { key: 'observation', label: result.change.axis.label, numeric: false },
      { key: 'value', label: metricWithUnit(env.f, result.metric), numeric: true },
    ],
    rows: result.entries.flatMap((entry) => [
      ...side(entry, 'prior', entry.prior, w.when.priorFull),
      ...side(entry, 'current', entry.current, w.when.currentFull),
    ]),
  };
}

function scope(result: RankByChange, env: Env, w: Wording): ScopeLine[] {
  const { f } = env;
  const { when } = w;
  const limit = result.request.tool === 'rank' ? result.request.limit : undefined;
  const shown = `${f.count(result.entries.length)} of ${f.count(result.totalGroups)} ${w.plural} shown`;
  const asked = limit === undefined ? '' : `top ${f.count(limit)} requested; `;
  const compared =
    when.grain === null
      ? `${when.priorFull} (prior) and ${when.currentFull} (current)`
      : env.balance
        ? asOfPair(when)
        : `${when.priorFull} to ${when.currentFull}`;
  const noun = result.totalGroups === 1 ? w.singular : w.plural;
  const groups = `${f.count(result.totalGroups)} ${noun} with a value on both sides`;
  const leftOut = result.missing.length > 0 ? `; ${f.count(result.missing.length)} left out` : '';
  const unit = f.unitKind(result.metric) === 'rate' ? ', in percentage points' : '';
  return [
    { label: 'Metric', value: metricWithUnit(f, result.metric, 'unit not declared') },
    {
      label: 'Operation',
      value: `Ranking by change: ${w.plural} by current minus prior${unit}, ${orderWords(result)}; equal changes share a rank`,
    },
    { label: 'Compared', value: `${compared}; ${asked}${shown}` },
    { label: 'Slice', value: sliceText(env, result.filters) },
    { label: 'Population', value: `${groups}${leftOut}` },
    sourceLine(
      env,
      countSources(result.entries.flatMap((entry) => [entry.prior?.sources ?? [], entry.current?.sources ?? []])),
      result.revision,
    ),
  ];
}

export function renderRankByChange(result: RankByChange, env: Env): Parts {
  const singular = lowerPhrase(result.by.label) || 'group';
  const plural = pluralize(singular);
  const w: Wording = {
    singular,
    plural,
    metric: lowerPhrase(metricName(result.metric)),
    when: describePair(env, result.change.prior, result.change.current, result.change.axis),
    m: metricText(
      env.f,
      result.metric,
      result.entries.flatMap((entry) => [
        ...operandValues(entry.operand),
        ...(entry.prior ? operandValues(entry.prior) : []),
        ...(entry.current ? operandValues(entry.current) : []),
      ]),
    ),
  };
  const said = sentences(result, env, w);
  // Control totals the ranked groups do not add up to, at either observation.
  const control = controlParts(result, env, w.m, plural);
  const table = operands(result, env, w);
  const parts: Parts = {
    sentences:
      said.length > 0 ? said : [{ text: `No ${plural} have a value on both sides to rank.`, claims: [] }],
    scope: scope(result, env, w).map((line) =>
      line.label === 'Population' ? { ...line, value: `${line.value}${control.population}` } : line,
    ),
    work: [...work(result, env, w), ...control.steps],
    operands: {
      ...table,
      rows: [...table.rows, ...control.rows((period, value) => ({ rank: '', group: 'Control total', observation: period, value }))],
    },
    notes: [...control.notes, ...coverageNotes(result, env, plural, 'no value on one or both sides')],
  };
  if (control.supersedes) parts.supersedes = control.supersedes;
  return parts;
}
