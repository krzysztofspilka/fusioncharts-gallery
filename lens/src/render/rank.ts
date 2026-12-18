/**
 * Rank: comparable values at one grain and one slice, in order. Equal values share a rank
 * and every entry tied at the cutoff is shown.
 */
import type {
  ControlCheck,
  EvidenceRow,
  EvidenceTable,
  RankEntry,
  RankResult,
  RenderedSentence,
  ScopeLine,
  WorkStep,
} from '../types';
import type { Env, MetricText, Parts } from './shared';
import {
  categoryLabel,
  controlGap,
  countSources,
  differenceExpression,
  isNegative,
  keyGrain,
  showDate,
  listedAddends,
  metricName,
  metricText,
  metricWithUnit,
  operandRows,
  operandValues,
  slicePhrase,
  sliceText,
  sourceLine,
  sumExpression,
  withSliceLead,
} from './shared';
import { capitalize, countWord, joinList, lowerPhrase, ordinal, pluralize } from './words';

/** Ranks said in the answer. Every shown entry is still in the work and the evidence table. */
export const SPOKEN_RANKS = 5;
/** Names listed for one tie before it is given as a count. */
export const NAMED_TIES = 5;
/** Entries written out as work steps. */
export const WORK_ENTRIES = 50;

export interface Tier {
  rank: number;
  entries: RankEntry[];
}

/** Entries that share a rank, in order. */
export function tiers(entries: readonly RankEntry[]): Tier[] {
  const out: Tier[] = [];
  for (const entry of entries) {
    const last = out[out.length - 1];
    if (last && last.rank === entry.rank) last.entries.push(entry);
    else out.push({ rank: entry.rank, entries: [entry] });
  }
  return out;
}

export const label = (entry: RankEntry): string => categoryLabel(entry.operand.key);

function sentences(result: RankResult, env: Env, m: MetricText, plural: string): RenderedSentence[] {
  const end = result.order === 'asc' ? 'lowest' : 'highest';
  const metric = lowerPhrase(metricName(result.metric));
  const slice = slicePhrase(env, result.filters);
  // The first sentence names the slice: "On March 9, 2026, Billing ranks highest …".
  const opening = (index: number, sentence: string): string =>
    index === 0 && slice ? withSliceLead(slice, sentence) : sentence;
  return tiers(result.entries)
    .slice(0, SPOKEN_RANKS)
    .map((tier, index) => {
      const position = tier.rank === 1 ? end : `${ordinal(tier.rank)} ${end}`;
      // "ranks highest on open tickets"; a metric that itself starts with "on" ("on hand
      // units") takes "for", so the sentence never reads "on on hand units".
      const about = index === 0 ? (/^on\s/i.test(metric) ? ` for ${metric}` : ` on ${metric}`) : '';
      const [first] = tier.entries;
      const value = first ? m.spoken(first.operand.value) : '';
      const claims = tier.entries.flatMap((entry) => [`rank:${entry.operand.key}`, `value:${entry.operand.key}`]);
      if (tier.entries.length === 1 && first) {
        return { text: opening(index, `${label(first)} ranks ${position}${about}, at ${value}.`), claims };
      }
      const counted = tier.entries.length > NAMED_TIES;
      const count = countWord(tier.entries.length, (n) => env.f.count(n));
      // A count that opens the sentence is capitalized; after "In March 2026, " it is not.
      const names = counted
        ? `${index === 0 && slice ? count : capitalize(count)} ${plural}`
        : joinList(tier.entries.map(label));
      const including = counted ? `, including ${joinList(tier.entries.slice(0, 3).map(label))}` : '';
      return { text: opening(index, `${names} tie for ${position}${about}, at ${value} each${including}.`), claims };
    });
}

function work(result: RankResult, env: Env, m: MetricText, plural: string): WorkStep[] {
  const { f } = env;
  const metric = lowerPhrase(metricName(result.metric));
  const direction = result.order === 'asc' ? 'lowest first' : 'highest first';
  const steps: WorkStep[] = [
    {
      label: 'Compared',
      expression: `${capitalize(plural)} with a value for ${metric}`,
      result: f.count(result.totalGroups),
    },
  ];
  if (result.missing.length > 0) {
    steps.push({
      label: 'Left out',
      expression: `No value: ${listNames(result.missing, f.count)}`,
      result: f.count(result.missing.length),
    });
  }
  steps.push({
    label: 'Order',
    expression: `By ${metric}, ${direction}; equal values share a rank`,
    result: `${f.count(result.entries.length)} shown`,
  });
  for (const entry of result.entries.slice(0, WORK_ENTRIES)) {
    // A group's value made of several source values is shown as the sum it is.
    const addends = listedAddends(entry.operand);
    steps.push({
      label: `Rank ${f.count(entry.rank)}${entry.tied ? ' (tied)' : ''}`,
      expression: addends ? `${label(entry)}: ${sumExpression(addends, m.compact)}` : label(entry),
      result: m.value(entry.operand.value),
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

export function listNames(names: readonly string[], count: (n: number) => string): string {
  const shown = names.slice(0, NAMED_TIES).map(categoryLabel);
  return names.length > NAMED_TIES ? `${shown.join(', ')} and ${count(names.length - NAMED_TIES)} more` : joinList(shown);
}

function operands(result: RankResult, env: Env, m: MetricText): EvidenceTable {
  const metric = metricName(result.metric);
  return {
    caption: `${metric} by ${lowerPhrase(result.by.label)}, ${result.order === 'asc' ? 'lowest' : 'highest'} first`,
    columns: [
      { key: 'rank', label: 'Rank', numeric: true },
      { key: 'group', label: result.by.label, numeric: false },
      { key: 'value', label: metricWithUnit(env.f, result.metric), numeric: true },
    ],
    rows: result.entries.flatMap((entry) =>
      operandRows(env.f, `value:${entry.operand.key}`, entry.operand, m.compact, (value) => ({
        rank: env.f.count(entry.rank),
        group: label(entry),
        value,
      })),
    ),
  };
}

function scope(result: RankResult, env: Env, singular: string, plural: string): ScopeLine[] {
  const { f } = env;
  const limit = result.request.tool === 'rank' ? result.request.limit : undefined;
  const metric = lowerPhrase(metricName(result.metric));
  const end = result.order === 'asc' ? 'lowest' : 'highest';
  const shown = `${f.count(result.entries.length)} of ${f.count(result.totalGroups)} ${plural} shown`;
  const groups = `${f.count(result.totalGroups)} ${result.totalGroups === 1 ? singular : plural} with a value`;
  const leftOut = result.missing.length > 0 ? `; ${f.count(result.missing.length)} left out with no value` : '';
  return [
    { label: 'Metric', value: metricWithUnit(f, result.metric, 'unit not declared') },
    {
      label: 'Operation',
      value: `Ranking of ${plural} by ${metric}, ${end} first; equal values share a rank`,
    },
    { label: 'Compared', value: limit === undefined ? shown : `Top ${f.count(limit)} requested; ${shown}` },
    { label: 'Slice', value: sliceText(env, result.filters) },
    { label: 'Population', value: `${groups}${leftOut}` },
    sourceLine(env, countSources(result.entries.map((entry) => entry.operand.sources)), result.revision),
  ];
}

/**
 * What a ranking shows and leaves out: the cutoff and its ties, the groups that could not
 * be ranked (`lacking` says what they lack), and how far the spoken answer goes.
 */
export function coverageNotes(result: RankResult, env: Env, plural: string, lacking: string): string[] {
  const { f } = env;
  const notes: string[] = [];
  const limit = result.request.tool === 'rank' ? result.request.limit : undefined;
  const one = result.entries.length === 1;
  const shown = `${f.count(result.entries.length)} of ${f.count(result.totalGroups)} ${plural} ${one ? 'is' : 'are'} shown`;
  if (result.tiesAtCutoff) {
    const asked = limit === undefined ? '' : `The top ${f.count(limit)} ${limit === 1 ? 'was' : 'were'} requested; `;
    notes.push(`${asked}${shown} because of a tie at the cutoff.`);
  } else if (result.entries.length < result.totalGroups) {
    notes.push(`${shown}.`);
  }
  if (result.missing.length > 0) {
    const names = listNames(result.missing, f.count);
    notes.push(
      result.missing.length === 1
        ? `${names} has ${lacking} and is not ranked.`
        : `${names} have ${lacking} and are not ranked.`,
    );
  }
  const spoken = tiers(result.entries).slice(0, SPOKEN_RANKS).reduce((sum, tier) => sum + tier.entries.length, 0);
  if (spoken < result.entries.length) {
    const ranks = countWord(SPOKEN_RANKS, f.count);
    const all = f.count(result.entries.length);
    notes.push(`The answer names the first ${ranks} ranks; all ${all} shown entries are listed under Show work.`);
  }
  return notes;
}

/**
 * A ranking over a declared partition whose groups do not add up to the host's control
 * total. The ranking is still given: it states no total. What the viewer must know is
 * that the groups do not reconcile, so the order may not be the whole picture. Said once,
 * with the figures formatted, and shown in the work and beside the source values.
 */
export interface ControlParts {
  steps: WorkStep[];
  /** One evidence row per control total; `cells` places the label, the period and the value. */
  rows(cells: (period: string, value: string) => Record<string, string>): EvidenceRow[];
  notes: string[];
  /** Appended to the Population line. Empty when every control total is matched. */
  population: string;
  /** The result's own plain-text note about the same thing, which `notes` replaces. */
  supersedes?: (note: string) => boolean;
}

export function controlParts(result: RankResult, env: Env, m: MetricText, plural: string): ControlParts {
  const failed = (Array.isArray(result.control) ? result.control : []).filter(
    (check): check is ControlCheck => typeof check === 'object' && check !== null && check.matches === false,
  );
  // A control total's period is a declared period, so it is a date whatever else is known.
  const period = (check: ControlCheck): string => {
    const grain = keyGrain(check.period);
    return grain ? showDate(env, check.period, grain) : categoryLabel(check.period);
  };
  if (failed.length === 0) return { steps: [], rows: () => [], notes: [], population: '' };
  return {
    steps: failed.map((check) => ({
      label: `${period(check)} control total`,
      expression: differenceExpression(check.declared, check.computed, m.compact),
      result: controlGap(check.residual, m),
    })),
    rows: (cells) =>
      failed.map((check) => ({
        id: `control:${check.period}`,
        cells: cells(period(check), m.compact(check.declared)),
        source: 'Declared by the host',
        ref: null,
      })),
    notes: failed.map((check) => {
      const over = isNegative(check.residual);
      const stated = `${capitalize(period(check))}: the supplied ${plural} add up to ${m.value(check.computed)}, ${m.gap(check.residual)} ${over ? 'more than' : 'short of'} the control total of ${m.value(check.declared)}.`;
      return `${stated} One or more ${plural} may be ${over ? 'counted twice' : 'incomplete'}, so this ranking may not show the whole picture.`;
    }),
    population: `; the ${plural} do not add up to the control total for ${joinList(failed.map(period))}`,
    supersedes: (note) => note.includes('control total'),
  };
}

export function renderRank(result: RankResult, env: Env): Parts {
  const { f } = env;
  const singular = lowerPhrase(result.by.label) || 'group';
  const plural = pluralize(singular);
  const m = metricText(
    f,
    result.metric,
    result.entries.flatMap((entry) => operandValues(entry.operand)),
  );
  const control = controlParts(result, env, m, plural);
  const notes = [...control.notes, ...coverageNotes(result, env, plural, 'no value')];
  const said = sentences(result, env, m, plural);
  const table = operands(result, env, m);
  const parts: Parts = {
    sentences: said.length > 0 ? said : [{ text: `No ${plural} have a value to rank.`, claims: [] }],
    scope: scope(result, env, singular, plural).map((line) =>
      line.label === 'Population' ? { ...line, value: `${line.value}${control.population}` } : line,
    ),
    work: [...work(result, env, m, plural), ...control.steps],
    operands: {
      ...table,
      rows: [...table.rows, ...control.rows((period, value) => ({ rank: '', group: `Control total, ${period}`, value }))],
    },
    notes,
  };
  if (control.supersedes) parts.supersedes = control.supersedes;
  return parts;
}
