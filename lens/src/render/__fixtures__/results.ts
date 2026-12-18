/**
 * Hand-written operation results for the renderer tests. Each one satisfies the contract in
 * src/types.ts, with the arithmetic done by hand: the renderer is tested without the ops module.
 */
import type {
  Claim,
  CompareResult,
  ContributionGroup,
  ContributionResult,
  ControlCheck,
  DecimalString,
  FieldOption,
  IssueResult,
  MetricRef,
  Operand,
  OperationResult,
  RankResult,
  ResultField,
  Slice,
  SourceRef,
  SummaryResult,
  ToolName,
} from '../../types';

// ─── Builders ───────────────────────────────────────────────────────────────

export const row = (index: number, revision = 1): SourceRef => ({ kind: 'row', revision, row: index });

export const point = (
  index: number,
  seriesIndex: number,
  categoryIndex: number,
  series: string | undefined,
  category: string,
  revision = 1,
): SourceRef => ({ kind: 'point', revision, row: index, seriesIndex, categoryIndex, series, category });

export const operand = (key: string, value: DecimalString, sources: SourceRef[]): Operand => ({
  key,
  value,
  sources,
  aggregated: sources.length > 1,
});

interface ClaimContext {
  metric: MetricRef;
  tool: ToolName;
  revision: number;
  filters: Slice;
}

const claimsFor =
  (context: ClaimContext) =>
  (
    id: string,
    kind: Claim['kind'],
    value: DecimalString,
    observations: string[],
    sources: SourceRef[],
    extra: { subject?: string; unit?: string | null } = {},
  ): Claim => ({
    id,
    kind,
    metric: context.metric.field,
    unit: extra.unit === undefined ? context.metric.unit : extra.unit,
    operation: context.tool,
    subject: extra.subject ?? null,
    value,
    observations,
    filters: context.filters,
    sources,
    revision: context.revision,
  });

// ─── Fields, as a result describes them ─────────────────────────────────────

export const monthField: ResultField = { label: 'Month', kind: 'time', grain: 'month' };
export const dateField: ResultField = { label: 'Date', kind: 'time', grain: 'day' };
export const regionField: ResultField = { label: 'Region', kind: 'category' };

// ─── Metrics ────────────────────────────────────────────────────────────────

export const revenue: MetricRef = {
  field: 'revenue',
  label: 'Revenue',
  unit: 'USD',
  currency: 'USD',
  isRate: false,
  aggregation: 'sum',
};

export const tickets: MetricRef = {
  field: 'tickets',
  label: 'Tickets',
  unit: 'tickets',
  currency: null,
  isRate: false,
  aggregation: 'none',
};

export const conversion: MetricRef = {
  field: 'value',
  label: 'Conversion',
  unit: '%',
  currency: null,
  isRate: true,
  aggregation: 'none',
};

// ─── Contribution ───────────────────────────────────────────────────────────

export interface GroupInput {
  label: string;
  prior: DecimalString;
  current: DecimalString;
  change: DecimalString;
  priorSource: SourceRef;
  currentSource: SourceRef;
}

export interface ContributionInput {
  metric?: MetricRef;
  revision?: number;
  priorKey: string;
  currentKey: string;
  priorTotal: DecimalString;
  currentTotal: DecimalString;
  net: DecimalString;
  relative: ContributionResult['relative'];
  relativeWithheld?: ContributionResult['relativeWithheld'];
  groups: GroupInput[];
  control?: ControlCheck[];
  population?: ContributionResult['population'];
  partition?: FieldOption;
  notes?: string[];
}

export function contribution(input: ContributionInput): ContributionResult {
  const metric = input.metric ?? revenue;
  const revision = input.revision ?? 1;
  const netSign = input.net.startsWith('-') ? -1 : input.net === '0' ? 0 : 1;
  const direction = netSign < 0 ? 'down' : netSign > 0 ? 'up' : 'flat';
  const claim = claimsFor({ metric, tool: 'contribution', revision, filters: {} });
  const priorSources = input.groups.map((group) => group.priorSource);
  const currentSources = input.groups.map((group) => group.currentSource);
  const groups: ContributionGroup[] = input.groups.map((group) => {
    const sign = group.change.startsWith('-') ? -1 : group.change === '0' ? 0 : 1;
    return {
      label: group.label,
      prior: operand(input.priorKey, group.prior, [group.priorSource]),
      current: operand(input.currentKey, group.current, [group.currentSource]),
      change: group.change,
      direction: sign < 0 ? 'down' : sign > 0 ? 'up' : 'flat',
      role: sign === 0 || netSign === 0 ? 'flat' : sign === netSign ? 'driver' : 'offset',
    };
  });
  const control = input.control ?? [];
  const result: ContributionResult = {
    version: 1,
    revision,
    tool: 'contribution',
    status: 'ok',
    request: { tool: 'contribution', prior: input.priorKey, current: input.currentKey },
    metric,
    filters: {},
    claims: [
      claim('prior', 'value', input.priorTotal, [input.priorKey], priorSources),
      claim('current', 'value', input.currentTotal, [input.currentKey], currentSources),
      claim('net', 'change', input.net, [input.priorKey, input.currentKey], [...priorSources, ...currentSources]),
      ...(input.relative
        ? [
            claim('relative', 'relative-change', input.relative.percent, [input.priorKey, input.currentKey], [...priorSources, ...currentSources], {
              unit: '%',
            }),
          ]
        : []),
      ...input.groups.map((group) =>
        claim(`group:${group.label}`, 'change', group.change, [input.priorKey, input.currentKey], [group.priorSource, group.currentSource], {
          subject: group.label,
        }),
      ),
      claim('reconciliation', 'reconciliation', input.net, [input.priorKey, input.currentKey], [...priorSources, ...currentSources]),
      ...control.map((check) =>
        claim(`control:${check.period}`, 'control', check.residual, [check.period], check.period === input.priorKey ? priorSources : currentSources),
      ),
    ],
    notes: input.notes ?? [],
    period: { field: 'month', label: 'Month', grain: input.priorKey.length === 7 ? 'month' : 'day' },
    partition: input.partition ?? { field: 'region', label: 'Region' },
    prior: operand(input.priorKey, input.priorTotal, priorSources),
    current: operand(input.currentKey, input.currentTotal, currentSources),
    net: input.net,
    direction,
    relative: input.relative,
    groups,
    reconciliation: { sumOfChanges: input.net, net: input.net, residual: '0', reconciled: true },
    control,
    population: input.population ?? 'supplied-groups',
  };
  if (input.relativeWithheld) result.relativeWithheld = input.relativeWithheld;
  return result;
}

/**
 * The specification's acceptance fixture, as four rows:
 *   0  2026-02  West  70000      2  2026-03  West  50000
 *   1  2026-02  East  50000      3  2026-03  East  55000
 */
const acceptanceGroups = (source: (index: number) => SourceRef): GroupInput[] => [
  { label: 'West', prior: '70000', current: '50000', change: '-20000', priorSource: source(0), currentSource: source(2) },
  { label: 'East', prior: '50000', current: '55000', change: '5000', priorSource: source(1), currentSource: source(3) },
];

const acceptanceRelative = { numerator: '-15000', denominator: '120000', fraction: '-0.125', percent: '-12.5', exact: true };

export const acceptance = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '120000',
  currentTotal: '105000',
  net: '-15000',
  relative: acceptanceRelative,
  groups: acceptanceGroups((index) => row(index)),
  notes: ['Totals are across the supplied Region groups only; no independent total was checked.'],
});

/** The same fixture read from a multi-series chart: series are regions, categories are months. */
export const acceptanceFromChart = contribution({
  revision: 4,
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '120000',
  currentTotal: '105000',
  net: '-15000',
  relative: acceptanceRelative,
  groups: acceptanceGroups((index) =>
    point(index, index % 2, index < 2 ? 0 : 1, index % 2 === 0 ? 'West' : 'East', index < 2 ? 'Feb' : 'Mar', 4),
  ),
});

/** Both period totals match host control totals, so the answer is about all regions. */
export const acceptanceControlVerified = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '120000',
  currentTotal: '105000',
  net: '-15000',
  relative: acceptanceRelative,
  groups: acceptanceGroups((index) => row(index)),
  control: [
    { period: '2026-02', declared: '120000', computed: '120000', residual: '0', matches: true },
    { period: '2026-03', declared: '105000', computed: '105000', residual: '0', matches: true },
  ],
  population: 'control-verified',
});

/** The same movement across a year boundary. */
export const acceptanceAcrossYears = contribution({
  priorKey: '2025-12',
  currentKey: '2026-01',
  priorTotal: '120000',
  currentTotal: '105000',
  net: '-15000',
  relative: acceptanceRelative,
  groups: acceptanceGroups((index) => row(index)),
});

/**
 * Seven regions. Changes, largest first: West −20000, North −8000, East +5000, South −3000,
 * Central +2000, Islands +1500, Export 0. Totals 225000 → 202500, net −22500 (−10%).
 * The four regions after the first three add up to +500.
 */
export const manyGroups = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '225000',
  currentTotal: '202500',
  net: '-22500',
  relative: { numerator: '-22500', denominator: '225000', fraction: '-0.1', percent: '-10', exact: true },
  groups: [
    { label: 'West', prior: '70000', current: '50000', change: '-20000', priorSource: row(0), currentSource: row(7) },
    { label: 'North', prior: '40000', current: '32000', change: '-8000', priorSource: row(1), currentSource: row(8) },
    { label: 'East', prior: '50000', current: '55000', change: '5000', priorSource: row(2), currentSource: row(9) },
    { label: 'South', prior: '30000', current: '27000', change: '-3000', priorSource: row(3), currentSource: row(10) },
    { label: 'Central', prior: '20000', current: '22000', change: '2000', priorSource: row(4), currentSource: row(11) },
    { label: 'Islands', prior: '10000', current: '11500', change: '1500', priorSource: row(5), currentSource: row(12) },
    { label: 'Export', prior: '5000', current: '5000', change: '0', priorSource: row(6), currentSource: row(13) },
  ],
});

/** Amounts with cents: 1200.50 → 1050.25 (West 700.50 → 500.25, East 500 → 550). */
export const withCents = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '1200.50',
  currentTotal: '1050.25',
  net: '-150.25',
  relative: { numerator: '-150.25', denominator: '1200.50', fraction: '-0.125156', percent: '-12.5156', exact: false },
  groups: [
    { label: 'West', prior: '700.50', current: '500.25', change: '-200.25', priorSource: row(0), currentSource: row(2) },
    { label: 'East', prior: '500', current: '550', change: '50', priorSource: row(1), currentSource: row(3) },
  ],
});

/** A prior total of zero: the change is given, a percentage is not. */
export const contributionFromZero = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '0',
  currentTotal: '500',
  net: '500',
  relative: null,
  relativeWithheld: 'zero-baseline',
  groups: [
    { label: 'West', prior: '0', current: '300', change: '300', priorSource: row(0), currentSource: row(2) },
    { label: 'East', prior: '0', current: '200', change: '200', priorSource: row(1), currentSource: row(3) },
  ],
});

/**
 * Four regions: West −20000, North −8000, East +5000, South +1000.
 * Totals 190000 → 168000, net −22000 (−22000 / 190000 does not terminate).
 */
export const fourGroups = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '190000',
  currentTotal: '168000',
  net: '-22000',
  relative: { numerator: '-22000', denominator: '190000', fraction: '-0.115789', percent: '-11.5789', exact: false },
  groups: [
    { label: 'West', prior: '70000', current: '50000', change: '-20000', priorSource: row(0), currentSource: row(4) },
    { label: 'North', prior: '40000', current: '32000', change: '-8000', priorSource: row(1), currentSource: row(5) },
    { label: 'East', prior: '50000', current: '55000', change: '5000', priorSource: row(2), currentSource: row(6) },
    { label: 'South', prior: '30000', current: '31000', change: '1000', priorSource: row(3), currentSource: row(7) },
  ],
});

/** Two regions that move by the same amount in opposite directions: no net change. */
export const offsettingGroups = contribution({
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '120000',
  currentTotal: '120000',
  net: '0',
  relative: { numerator: '0', denominator: '120000', fraction: '0', percent: '0', exact: true },
  groups: [
    { label: 'East', prior: '50000', current: '55000', change: '5000', priorSource: row(1), currentSource: row(3) },
    { label: 'West', prior: '70000', current: '65000', change: '-5000', priorSource: row(0), currentSource: row(2) },
  ],
});

/** A unit that is a word and repeats the metric name: 35 → 42 tickets across two queues, by day. */
export const ticketsByQueue = contribution({
  metric: { ...tickets, aggregation: 'sum' },
  partition: { field: 'queue', label: 'Queue' },
  priorKey: '2026-03-02',
  currentKey: '2026-03-09',
  priorTotal: '35',
  currentTotal: '42',
  net: '7',
  relative: { numerator: '7', denominator: '35', fraction: '0.2', percent: '20', exact: true },
  groups: [
    { label: 'Billing', prior: '20', current: '25', change: '5', priorSource: row(0), currentSource: row(2) },
    { label: 'Support', prior: '15', current: '17', change: '2', priorSource: row(1), currentSource: row(3) },
  ],
});

// ─── Compare ────────────────────────────────────────────────────────────────

export interface CompareInput {
  metric: MetricRef;
  axis: CompareResult['axis'];
  mode?: CompareResult['mode'];
  prior: Operand;
  current: Operand;
  absolute: DecimalString;
  relative: CompareResult['relative'];
  relativeWithheld?: CompareResult['relativeWithheld'];
  filters?: Slice;
  fields?: Record<string, ResultField>;
  revision?: number;
  notes?: string[];
}

export function compare(input: CompareInput): CompareResult {
  const revision = input.revision ?? 1;
  const filters = input.filters ?? {};
  const claim = claimsFor({ metric: input.metric, tool: 'compare', revision, filters });
  const keys = [input.prior.key, input.current.key];
  const sources = [...input.prior.sources, ...input.current.sources];
  const sign = input.absolute.startsWith('-') ? -1 : input.absolute === '0' ? 0 : 1;
  const result: CompareResult = {
    version: 1,
    revision,
    tool: 'compare',
    status: 'ok',
    request: {
      tool: 'compare',
      measure: input.metric.field,
      axis: input.axis.field,
      prior: input.prior.key,
      current: input.current.key,
      ...(input.filters ? { slice: input.filters } : {}),
    },
    metric: input.metric,
    filters,
    claims: [
      claim('prior', 'value', input.prior.value, [input.prior.key], input.prior.sources),
      claim('current', 'value', input.current.value, [input.current.key], input.current.sources),
      claim('net', 'change', input.absolute, keys, sources, { unit: input.metric.isRate ? 'pp' : input.metric.unit }),
      ...(input.relative ? [claim('relative', 'relative-change', input.relative.percent, keys, sources, { unit: '%' })] : []),
    ],
    notes: input.notes ?? [],
    axis: input.axis,
    mode: input.mode ?? 'observations',
    prior: input.prior,
    current: input.current,
    absolute: input.absolute,
    direction: sign < 0 ? 'down' : sign > 0 ? 'up' : 'flat',
    relative: input.relative,
  };
  if (input.relativeWithheld) result.relativeWithheld = input.relativeWithheld;
  if (input.fields) result.fields = input.fields;
  return result;
}

const dateAxis: CompareResult['axis'] = { field: 'date', label: 'Date', kind: 'time', grain: 'day' };
const monthAxis: CompareResult['axis'] = { field: 'month', label: 'Month', kind: 'time', grain: 'month' };

/** The installation example: 35 tickets on 2 March, 42 on 9 March. +7, 20%. */
export const ticketsCompare = compare({
  metric: tickets,
  axis: dateAxis,
  prior: operand('2026-03-02', '35', [row(0)]),
  current: operand('2026-03-09', '42', [row(1)]),
  absolute: '7',
  relative: { numerator: '7', denominator: '35', fraction: '0.2', percent: '20', exact: true },
});

/** A declared rate on a single-series chart: 2.0% → 2.5% is 0.5 percentage points. */
export const conversionCompare = compare({
  metric: conversion,
  revision: 3,
  axis: { field: 'category', label: 'Month', kind: 'time', grain: 'month' },
  prior: operand('2026-01', '2', [point(0, 0, 0, undefined, 'Jan', 3)]),
  current: operand('2026-02', '2.5', [point(1, 0, 1, undefined, 'Feb', 3)]),
  absolute: '0.5',
  relative: null,
  relativeWithheld: 'rate',
});

/** Two complete months of one series, filtered to one region. */
export const revenueMonths = compare({
  metric: revenue,
  axis: monthAxis,
  mode: 'periods',
  filters: { region: 'West' },
  fields: { region: regionField },
  prior: operand('2026-02', '70000', [row(0)]),
  current: operand('2026-03', '50000', [row(2)]),
  absolute: '-20000',
  relative: { numerator: '-20000', denominator: '70000', fraction: '-0.285714', percent: '-28.5714', exact: false },
});

/** December to January: the labels need their years. */
export const revenueAcrossYears = compare({
  metric: revenue,
  axis: monthAxis,
  mode: 'periods',
  prior: operand('2025-12', '120000', [row(0), row(1)]),
  current: operand('2026-01', '105000', [row(2), row(3)]),
  absolute: '-15000',
  relative: { numerator: '-15000', denominator: '120000', fraction: '-0.125', percent: '-12.5', exact: true },
});

/** A zero baseline: no percentage. */
export const fromZero = compare({
  metric: revenue,
  axis: monthAxis,
  prior: operand('2026-02', '0', [row(0)]),
  current: operand('2026-03', '500', [row(1)]),
  absolute: '500',
  relative: null,
  relativeWithheld: 'zero-baseline',
});

export const profit: MetricRef = { field: 'profit', label: 'Profit', unit: 'USD', currency: 'USD', isRate: false, aggregation: 'sum' };

/** A negative baseline: no percentage, and the base value keeps its minus sign. */
export const fromNegative = compare({
  metric: profit,
  axis: monthAxis,
  prior: operand('2026-02', '-10000', [row(0)]),
  current: operand('2026-03', '20000', [row(1)]),
  absolute: '30000',
  relative: null,
  relativeWithheld: 'negative-baseline',
});

/** 3 → 4: the relative change is 1/3 and does not terminate. */
export const oneThird = compare({
  metric: tickets,
  axis: dateAxis,
  prior: operand('2026-03-02', '3', [row(0)]),
  current: operand('2026-03-09', '4', [row(1)]),
  absolute: '1',
  relative: { numerator: '1', denominator: '3', fraction: '0.333333', percent: '33.3333', exact: false },
});

/** Two filters at once: one region and one segment. */
export const revenueTwoFilters = compare({
  metric: revenue,
  axis: monthAxis,
  mode: 'periods',
  filters: { region: 'West', segment: 'Enterprise' },
  fields: { region: regionField, segment: { label: 'Segment', kind: 'category' } },
  prior: operand('2026-02', '40000', [row(0)]),
  current: operand('2026-03', '30000', [row(4)]),
  absolute: '-10000',
  relative: { numerator: '-10000', denominator: '40000', fraction: '-0.25', percent: '-25', exact: true },
});

/**
 * The integrator's undeclared case: rows of month, region and revenue with no dataset
 * declaration, so the metric has no unit, compared for one region.
 */
export const undeclaredWest = compare({
  metric: { field: 'revenue', label: 'Revenue', unit: null, currency: null, isRate: false, aggregation: 'none' },
  axis: monthAxis,
  filters: { region: 'West' },
  fields: { region: regionField },
  prior: operand('2026-02', '70000', [row(0)]),
  current: operand('2026-03', '50000', [row(2)]),
  absolute: '-20000',
  relative: { numerator: '-20000', denominator: '70000', fraction: '-0.285714', percent: '-28.5714', exact: false },
});

/** No movement between two days. */
export const unchanged = compare({
  metric: tickets,
  axis: dateAxis,
  prior: operand('2026-03-02', '35', [row(0)]),
  current: operand('2026-03-09', '35', [row(1)]),
  absolute: '0',
  relative: { numerator: '0', denominator: '35', fraction: '0', percent: '0', exact: true },
});

/** Two categories rather than two dates. */
export const eastAgainstWest = compare({
  metric: revenue,
  axis: { field: 'region', label: 'Region', kind: 'category' },
  filters: { month: '2026-02' },
  fields: { month: monthField },
  prior: operand('East', '50000', [row(1)]),
  current: operand('West', '70000', [row(0)]),
  absolute: '20000',
  relative: { numerator: '20000', denominator: '50000', fraction: '0.4', percent: '40', exact: true },
});

// ─── Rank ───────────────────────────────────────────────────────────────────

export const openTickets: MetricRef = {
  field: 'open_tickets',
  label: 'Open tickets',
  unit: 'tickets',
  currency: null,
  isRate: false,
  aggregation: 'none',
};

const queue: FieldOption = { field: 'queue', label: 'Queue' };

/**
 * Five queues with a value on 9 March (Billing 42, Sales 35, Support 35, Returns 20, Other 5)
 * and one without (Escalations). The top two were asked for; the tie at second place shows three.
 */
export const queueRank: RankResult = (() => {
  const filters: Slice = { date: '2026-03-09' };
  const claim = claimsFor({ metric: openTickets, tool: 'rank', revision: 2, filters });
  const entries = [
    { rank: 1, operand: operand('Billing', '42', [row(0, 2)]), tied: false },
    { rank: 2, operand: operand('Sales', '35', [row(3, 2)]), tied: true },
    { rank: 2, operand: operand('Support', '35', [row(1, 2)]), tied: true },
  ];
  return {
    version: 1,
    revision: 2,
    tool: 'rank',
    status: 'ok',
    request: { tool: 'rank', measure: 'open_tickets', by: 'queue', slice: filters, order: 'desc', limit: 2 },
    metric: openTickets,
    filters,
    claims: entries.flatMap((entry) => [
      claim(`rank:${entry.operand.key}`, 'rank', String(entry.rank), ['2026-03-09'], entry.operand.sources, {
        subject: entry.operand.key,
        unit: null,
      }),
      claim(`value:${entry.operand.key}`, 'value', entry.operand.value, ['2026-03-09'], entry.operand.sources, {
        subject: entry.operand.key,
      }),
    ]),
    notes: [],
    fields: { date: dateField },
    by: queue,
    order: 'desc',
    entries,
    totalGroups: 5,
    tiesAtCutoff: true,
    missing: ['Escalations'],
  };
})();

/** The same ranking for one site: a date filter and a category filter together. */
export const queueRankForSite: RankResult = (() => {
  const filters: Slice = { date: '2026-03-09', site: 'Berlin' };
  return {
    ...queueRank,
    request: { tool: 'rank', measure: 'open_tickets', by: 'queue', slice: filters, order: 'desc', limit: 2 },
    filters,
    fields: { date: dateField, site: { label: 'Site', kind: 'category' } },
    claims: queueRank.claims.map((claim) => ({ ...claim, filters })),
  };
})();

/** Every queue, lowest first, with no limit and no ties. */
export const queueRankAscending: RankResult = (() => {
  const claim = claimsFor({ metric: openTickets, tool: 'rank', revision: 2, filters: {} });
  const entries = [
    { rank: 1, operand: operand('Other', '5', [row(4, 2)]), tied: false },
    { rank: 2, operand: operand('Returns', '20', [row(2, 2)]), tied: false },
    { rank: 3, operand: operand('Billing', '42', [row(0, 2)]), tied: false },
  ];
  return {
    version: 1,
    revision: 2,
    tool: 'rank',
    status: 'ok',
    request: { tool: 'rank', measure: 'open_tickets', by: 'queue', order: 'asc' },
    metric: openTickets,
    filters: {},
    claims: entries.flatMap((entry) => [
      claim(`rank:${entry.operand.key}`, 'rank', String(entry.rank), [], entry.operand.sources, {
        subject: entry.operand.key,
        unit: null,
      }),
      claim(`value:${entry.operand.key}`, 'value', entry.operand.value, [], entry.operand.sources, {
        subject: entry.operand.key,
      }),
    ]),
    notes: [],
    by: queue,
    order: 'asc',
    entries,
    totalGroups: 3,
    tiesAtCutoff: false,
    missing: [],
  };
})();

// ─── Rank by change ─────────────────────────────────────────────────────────

export interface ChangeRankInput {
  metric: MetricRef;
  by: FieldOption;
  axis: NonNullable<RankResult['change']>['axis'];
  prior: string;
  current: string;
  order?: 'desc' | 'asc';
  /** In ranked order: label, prior value, current value, change, rank. */
  entries: [label: string, prior: DecimalString, current: DecimalString, change: DecimalString, rank: number][];
  totalGroups?: number;
  missing?: string[];
  limit?: number;
  tiesAtCutoff?: boolean;
  filters?: Slice;
  fields?: Record<string, ResultField>;
  notes?: string[];
}

/** A ranking of groups by how much each changed between two observations. */
export function rankByChange(input: ChangeRankInput): RankResult {
  const filters = input.filters ?? {};
  const order = input.order ?? 'desc';
  const claim = claimsFor({ metric: input.metric, tool: 'rank', revision: 1, filters });
  const keys = [input.prior, input.current];
  const entries = input.entries.map(([label, prior, current, change, rank], index) => ({
    rank,
    tied: input.entries.filter((other) => other[4] === rank).length > 1,
    operand: operand(label, change, [row(index), row(index + input.entries.length)]),
    prior: operand(input.prior, prior, [row(index)]),
    current: operand(input.current, current, [row(index + input.entries.length)]),
  }));
  const result: RankResult = {
    version: 1,
    revision: 1,
    tool: 'rank',
    status: 'ok',
    request: {
      tool: 'rank',
      measure: input.metric.field,
      by: input.by.field,
      order,
      change: { axis: input.axis.field, prior: input.prior, current: input.current },
      ...(input.filters ? { slice: input.filters } : {}),
      ...(input.limit === undefined ? {} : { limit: input.limit }),
    },
    metric: input.metric,
    filters,
    claims: entries.flatMap((entry) => [
      claim(`rank:${entry.operand.key}`, 'rank', String(entry.rank), [], entry.operand.sources, {
        subject: entry.operand.key,
        unit: null,
      }),
      claim(`change:${entry.operand.key}`, 'change', entry.operand.value, keys, entry.operand.sources, {
        subject: entry.operand.key,
        unit: input.metric.isRate ? 'pp' : input.metric.unit,
      }),
    ]),
    notes: input.notes ?? [],
    by: input.by,
    order,
    entries,
    totalGroups: input.totalGroups ?? entries.length,
    tiesAtCutoff: input.tiesAtCutoff ?? false,
    missing: input.missing ?? [],
    change: { axis: input.axis, prior: input.prior, current: input.current },
  };
  if (input.fields) result.fields = input.fields;
  return result;
}

// ─── Balances: the product plan's receivables review ────────────────────────

/** A stock measured at a point in time: added across customers at one date, never across dates. */
export const receivables: MetricRef = {
  field: 'ar_over60_usd',
  label: '60-day-plus receivables',
  unit: 'USD',
  currency: 'USD',
  isRate: false,
  aggregation: 'balance',
};

export const customer: FieldOption = { field: 'customer', label: 'Customer' };

const sixth = { numerator: '60000', denominator: '360000', fraction: '0.166667', percent: '16.6667', exact: false };

/** Two closed snapshots, keyed by month: $360,000 then $420,000. */
export const receivablesByMonth = compare({
  metric: receivables,
  axis: { field: 'month', label: 'Month', kind: 'time', grain: 'month' },
  mode: 'periods',
  prior: operand('2026-02', '360000', [row(0), row(1), row(2)]),
  current: operand('2026-03', '420000', [row(3), row(4), row(5)]),
  absolute: '60000',
  relative: sixth,
});

/** The same two snapshots keyed by their dates. */
export const receivablesByDay = compare({
  metric: receivables,
  axis: { field: 'as_of', label: 'As of', kind: 'time', grain: 'day' },
  mode: 'periods',
  prior: operand('2026-02-28', '360000', [row(0), row(1), row(2)]),
  current: operand('2026-03-31', '420000', [row(3), row(4), row(5)]),
  absolute: '60000',
  relative: sixth,
});

const receivableGroups: GroupInput[] = [
  { label: 'Customer A', prior: '160000', current: '240000', change: '80000', priorSource: row(0), currentSource: row(3) },
  { label: 'Customer B', prior: '120000', current: '90000', change: '-30000', priorSource: row(1), currentSource: row(4) },
  { label: 'Customer C', prior: '80000', current: '90000', change: '10000', priorSource: row(2), currentSource: row(5) },
];

/** Which customers account for the rise: A +80,000, B −30,000, C +10,000. */
export const receivablesBreakdown = contribution({
  metric: receivables,
  partition: customer,
  priorKey: '2026-02',
  currentKey: '2026-03',
  priorTotal: '360000',
  currentTotal: '420000',
  net: '60000',
  relative: sixth,
  groups: receivableGroups,
});

export const receivablesBreakdownByDay = contribution({
  metric: receivables,
  partition: customer,
  priorKey: '2026-02-28',
  currentKey: '2026-03-31',
  priorTotal: '360000',
  currentTotal: '420000',
  net: '60000',
  relative: sixth,
  groups: receivableGroups,
});

/** The customers in order of how much each moved, largest rise first. */
export const receivablesByChange = rankByChange({
  metric: receivables,
  by: customer,
  axis: { field: 'month', label: 'Month', kind: 'time', grain: 'month' },
  prior: '2026-02',
  current: '2026-03',
  entries: [
    ['Customer A', '160000', '240000', '80000', 1],
    ['Customer C', '80000', '90000', '10000', 2],
    ['Customer B', '120000', '90000', '-30000', 3],
  ],
});

/** The three balances at one date: A 240,000, B 90,000, C 90,000. */
export const receivablesAtMarchEnd: SummaryResult = (() => {
  const filters: Slice = { as_of: '2026-03-31' };
  const claim = claimsFor({ metric: receivables, tool: 'summary', revision: 1, filters });
  const all = [row(3), row(4), row(5)];
  const min: Operand = { ...operand('Customer B', '90000', [row(4)]), identity: [{ field: 'customer', value: 'Customer B' }] };
  const max: Operand = { ...operand('Customer A', '240000', [row(3)]), identity: [{ field: 'customer', value: 'Customer A' }] };
  const total = operand('total', '420000', all);
  return {
    version: 1,
    revision: 1,
    tool: 'summary',
    status: 'ok',
    request: { tool: 'summary', measure: receivables.field, slice: filters },
    metric: receivables,
    filters,
    fields: { as_of: { label: 'As of', kind: 'time', grain: 'day' }, customer: { label: 'Customer', kind: 'category' } },
    claims: [
      claim('count', 'count', '3', ['2026-03-31'], all, { unit: null }),
      claim('missing', 'count', '0', ['2026-03-31'], [], { unit: null }),
      claim('min', 'value', min.value, ['2026-03-31'], min.sources),
      claim('max', 'value', max.value, ['2026-03-31'], max.sources),
      claim('total', 'value', total.value, ['2026-03-31'], all),
    ],
    notes: [],
    count: { valid: 3, missing: 0 },
    min,
    max,
    total,
  };
})();

/** Both snapshots in view: six balances, and no total, because a balance is not added across dates. */
export const receivablesAcrossDates: SummaryResult = (() => {
  const claim = claimsFor({ metric: receivables, tool: 'summary', revision: 1, filters: {} });
  const all = [row(0), row(1), row(2), row(3), row(4), row(5)];
  const at = (date: string, who: string) => [
    { field: 'as_of', value: date },
    { field: 'customer', value: who },
  ];
  const min: Operand = { ...operand('2026-02-28 · Customer C', '80000', [row(2)]), identity: at('2026-02-28', 'Customer C') };
  const max: Operand = { ...operand('2026-03-31 · Customer A', '240000', [row(3)]), identity: at('2026-03-31', 'Customer A') };
  return {
    version: 1,
    revision: 1,
    tool: 'summary',
    status: 'ok',
    request: { tool: 'summary', measure: receivables.field },
    metric: receivables,
    filters: {},
    fields: { as_of: { label: 'As of', kind: 'time', grain: 'day' }, customer: { label: 'Customer', kind: 'category' } },
    claims: [
      claim('count', 'count', '6', [], all, { unit: null }),
      claim('missing', 'count', '0', [], [], { unit: null }),
      claim('min', 'value', min.value, [min.key], min.sources),
      claim('max', 'value', max.value, [max.key], max.sources),
    ],
    notes: [],
    count: { valid: 6, missing: 0 },
    min,
    max,
    total: null,
    totalWithheld: '60-day-plus receivables is a balance: its values are added at one date only.',
  };
})();

// ─── Summary ────────────────────────────────────────────────────────────────

/** Four months of one additive series: 110000, 120000, 105000, 130000. Total 465000. */
export const revenueSummary: SummaryResult = (() => {
  const claim = claimsFor({ metric: revenue, tool: 'summary', revision: 1, filters: {} });
  const all = [row(0), row(1), row(2), row(3)];
  const min: Operand = { ...operand('2026-03', '105000', [row(2)]), identity: [{ field: 'month', value: '2026-03' }] };
  const max: Operand = { ...operand('2026-04', '130000', [row(3)]), identity: [{ field: 'month', value: '2026-04' }] };
  const total = operand('total', '465000', all);
  return {
    version: 1,
    revision: 1,
    tool: 'summary',
    status: 'ok',
    request: { tool: 'summary', measure: 'revenue' },
    metric: revenue,
    filters: {},
    fields: { month: monthField },
    claims: [
      claim('count', 'count', '4', [], all, { unit: null }),
      claim('missing', 'count', '0', [], [], { unit: null }),
      claim('min', 'value', min.value, [min.key], min.sources),
      claim('max', 'value', max.value, [max.key], max.sources),
      claim('total', 'value', total.value, [], all),
    ],
    notes: ['The total adds the 4 supplied values in this slice only.'],
    count: { valid: 4, missing: 0 },
    min,
    max,
    total,
  };
})();

/** The West rows of the acceptance fixture: 70000 in February, 50000 in March. */
export const revenueSummaryWest: SummaryResult = (() => {
  const filters: Slice = { region: 'West' };
  const claim = claimsFor({ metric: revenue, tool: 'summary', revision: 1, filters });
  const all = [row(0), row(2)];
  const min: Operand = { ...operand('2026-03', '50000', [row(2)]), identity: [{ field: 'month', value: '2026-03' }] };
  const max: Operand = { ...operand('2026-02', '70000', [row(0)]), identity: [{ field: 'month', value: '2026-02' }] };
  const total = operand('total', '120000', all);
  return {
    version: 1,
    revision: 1,
    tool: 'summary',
    status: 'ok',
    request: { tool: 'summary', measure: 'revenue', slice: filters },
    metric: revenue,
    filters,
    fields: { region: regionField, month: monthField },
    claims: [
      claim('count', 'count', '2', [], all, { unit: null }),
      claim('missing', 'count', '0', [], [], { unit: null }),
      claim('min', 'value', min.value, [min.key], min.sources),
      claim('max', 'value', max.value, [max.key], max.sources),
      claim('total', 'value', total.value, [], all),
    ],
    notes: [],
    count: { valid: 2, missing: 0 },
    min,
    max,
    total,
  };
})();

/** A snapshot measure: 35, 42, 38 and one missing day. It is never added up. */
export const ticketsSummary: SummaryResult = (() => {
  const claim = claimsFor({ metric: tickets, tool: 'summary', revision: 1, filters: {} });
  const valid = [row(0), row(1), row(2)];
  const min: Operand = { ...operand('2026-03-02', '35', [row(0)]), identity: [{ field: 'date', value: '2026-03-02' }] };
  const max: Operand = { ...operand('2026-03-09', '42', [row(1)]), identity: [{ field: 'date', value: '2026-03-09' }] };
  return {
    version: 1,
    revision: 1,
    tool: 'summary',
    status: 'ok',
    request: { tool: 'summary', measure: 'tickets' },
    metric: tickets,
    filters: {},
    fields: { date: dateField },
    claims: [
      claim('count', 'count', '3', [], valid, { unit: null }),
      claim('missing', 'count', '1', [], [row(3)], { unit: null }),
      claim('min', 'value', min.value, [min.key], min.sources),
      claim('max', 'value', max.value, [max.key], max.sources),
    ],
    notes: [],
    count: { valid: 3, missing: 1 },
    min,
    max,
    total: null,
    totalWithheld: 'Tickets is not declared additive, so no total is shown.',
  };
})();

// ─── Issues ─────────────────────────────────────────────────────────────────

/** QA counterexample: East has no March row. */
export const missingEast: IssueResult = {
  version: 1,
  revision: 1,
  tool: 'contribution',
  status: 'needs-input',
  code: 'missing-value',
  request: { tool: 'contribution', prior: '2026-02', current: '2026-03' },
  metric: revenue,
  filters: {},
  claims: [],
  notes: [],
  message:
    'East has no Revenue value for 2026-03. A missing value is unknown, not zero, so the breakdown cannot be completed.',
  hint: 'Supply the missing value (an explicit 0 if there was none), or choose periods where every group has a value.',
  missing: [{ group: 'East', period: '2026-03' }],
};

/** QA counterexample: the host's March control total is 110000 but the regions add up to 105000. */
export const controlMismatch: IssueResult = (() => {
  const claim = claimsFor({ metric: revenue, tool: 'contribution', revision: 1, filters: {} });
  const check: ControlCheck = { period: '2026-03', declared: '110000', computed: '105000', residual: '5000', matches: false };
  return {
    version: 1,
    revision: 1,
    tool: 'contribution',
    status: 'blocked',
    code: 'control-mismatch',
    request: { tool: 'contribution', prior: '2026-02', current: '2026-03' },
    metric: revenue,
    filters: {},
    claims: [
      claim('prior', 'value', '120000', ['2026-02'], [row(0), row(1)]),
      claim('current', 'value', '105000', ['2026-03'], [row(2), row(3)]),
      claim('control:2026-03', 'control', '5000', ['2026-03'], [row(2), row(3)]),
    ],
    notes: [],
    message:
      'The supplied Region groups add up to 105000 for 2026-03, but the control total is 110000: a gap of 5000. The breakdown is withheld until they agree.',
    hint: 'Check that every Region is supplied for 2026-03 and none is counted twice, or correct the control total.',
    control: [check],
  };
})();

/** The same mismatch from a result that also says which partition and period field it was about. */
export const controlMismatchWithPartition: IssueResult = {
  ...controlMismatch,
  partition: { field: 'region', label: 'Region' },
  period: { field: 'month', label: 'Month', grain: 'month' },
};

/** A code with no template: the message and hint are shown as they are. */
export const unknownKey: IssueResult = {
  version: 1,
  revision: 1,
  tool: 'compare',
  status: 'needs-input',
  code: 'unknown-key',
  request: { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-05' },
  metric: revenue,
  filters: {},
  claims: [],
  notes: [],
  message: '"2026-05" is not a Month value in this view.',
  hint: 'Use one of the Month keys in this view, written like 2026-02.',
};

// ─── Versions of the same figures: a dimension declared `additive: false` ────

export const spend: MetricRef = {
  field: 'amount_usd',
  label: 'Spend',
  unit: 'USD',
  currency: 'USD',
  isRate: false,
  aggregation: 'sum',
};

const scenarios = { field: 'scenario', label: 'Scenario', values: ['Budget', 'Actual'] };

/** "What is total spend?" over rows that hold both Budget and Actual: the two are never added together. */
export const spendAcrossScenarios: IssueResult = {
  version: 1,
  revision: 1,
  tool: 'summary',
  status: 'needs-input',
  code: 'not-additive',
  request: { tool: 'summary', measure: 'amount_usd', slice: {} },
  metric: spend,
  filters: {},
  fields: {},
  claims: [],
  notes: [],
  message:
    'Budget and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or compare the two.',
  dimension: scenarios,
};

/** The same refusal from a ranking of departments that holds no scenario. */
export const rankAcrossScenarios: IssueResult = {
  ...spendAcrossScenarios,
  tool: 'rank',
  request: { tool: 'rank', measure: 'amount_usd', by: 'dept_name', slice: {}, order: 'desc' },
  message:
    'Budget and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or rank by Scenario to set the two side by side.',
};

/** A change over time for a view that holds three plan versions and names none. */
export const changeAcrossVersions: IssueResult = {
  ...spendAcrossScenarios,
  tool: 'compare',
  request: { tool: 'compare', measure: 'amount_usd', axis: 'month', prior: '2026-09', current: '2026-10', slice: {} },
  fields: { month: monthField },
  message:
    'Budget, Forecast and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or compare two of them.',
  dimension: { field: 'scenario', label: 'Scenario', values: ['Budget', 'Forecast', 'Actual'] },
};

/** A breakdown over time has no slice to hold the scenario. */
export const breakdownAcrossScenarios: IssueResult = {
  ...spendAcrossScenarios,
  tool: 'contribution',
  request: { tool: 'contribution', prior: '2026-09', current: '2026-10' },
  message:
    'Budget and Actual are versions of the same Spend, so they are not added together. A breakdown of a change over Month reads one Scenario only: supply the rows of one, or compare the two.',
  partition: { field: 'dept_name', label: 'Department' },
  period: { field: 'month', label: 'Month', grain: 'month' },
};

/** Nine plan versions: more than are worth naming one by one. */
export const spendAcrossManyVersions: IssueResult = {
  ...spendAcrossScenarios,
  message:
    'v1, v2, v3, v4, v5 and 4 more are versions of the same Spend, so they are not added together. Choose one Plan version, or compare two of them.',
  dimension: { field: 'plan_version', label: 'Plan version', values: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'] },
};

// ─── Rankings over a partition that does not add up to its control total ────

export const completedOrders: MetricRef = {
  field: 'completed_orders',
  label: 'Completed orders',
  unit: 'orders',
  currency: null,
  isRate: false,
  aggregation: 'sum',
};

const device: FieldOption = { field: 'device', label: 'Device' };
const octoberShort: ControlCheck = { period: '2026-10', declared: '20980', computed: '20668', residual: '312', matches: false };
/** The note the calculation itself attaches, with unformatted figures. */
const octoberShortNote =
  'The supplied Device groups add up to 20668 for 2026-10, but the control total is 20980: a gap of 312. One or more groups may be incomplete, so this ranking may not show the whole picture.';

/** Devices by completed orders in October, when October's rows are 312 short of the host's control total. */
export const devicesInOctober: RankResult = (() => {
  const filters: Slice = { month: '2026-10' };
  const claim = claimsFor({ metric: completedOrders, tool: 'rank', revision: 1, filters });
  const entries = [
    { rank: 1, operand: operand('Mobile web', '7860', [row(4)]), tied: false },
    { rank: 2, operand: operand('Desktop', '7590', [row(5)]), tied: false },
    { rank: 3, operand: operand('App', '4120', [row(6)]), tied: false },
    { rank: 4, operand: operand('Tablet', '1098', [row(7)]), tied: false },
  ];
  return {
    version: 1,
    revision: 1,
    tool: 'rank',
    status: 'ok',
    request: { tool: 'rank', measure: 'completed_orders', by: 'device', slice: filters, order: 'desc' },
    metric: completedOrders,
    filters,
    fields: { month: monthField },
    claims: entries.flatMap((entry) => [
      claim(`rank:${entry.operand.key}`, 'rank', String(entry.rank), ['2026-10'], entry.operand.sources, {
        subject: entry.operand.key,
        unit: null,
      }),
      claim(`value:${entry.operand.key}`, 'value', entry.operand.value, ['2026-10'], entry.operand.sources, {
        subject: entry.operand.key,
      }),
    ]),
    notes: [octoberShortNote],
    by: device,
    order: 'desc',
    entries,
    totalGroups: 4,
    tiesAtCutoff: false,
    missing: [],
    control: [octoberShort],
  };
})();

/** "Which devices fell the most?" from September to October, with the same shortfall in October. */
export const devicesByChange: RankResult = {
  ...rankByChange({
    metric: completedOrders,
    by: device,
    axis: { field: 'month', label: 'Month', kind: 'time', grain: 'month' },
    prior: '2026-09',
    current: '2026-10',
    order: 'asc',
    entries: [
      ['Mobile web', '8610', '7860', '-750', 1],
      ['Tablet', '1105', '1098', '-7', 2],
      ['Desktop', '7530', '7590', '60', 3],
      ['App', '3655', '4120', '465', 4],
    ],
    fields: { month: monthField },
    notes: [octoberShortNote],
  }),
  control: [octoberShort],
};

/** Every fixture with the context it is rendered in. */
export const ALL: { name: string; result: OperationResult; origin: 'rows' | 'chart' }[] = [
  { name: 'acceptance', result: acceptance, origin: 'rows' },
  { name: 'acceptanceFromChart', result: acceptanceFromChart, origin: 'chart' },
  { name: 'acceptanceControlVerified', result: acceptanceControlVerified, origin: 'rows' },
  { name: 'acceptanceAcrossYears', result: acceptanceAcrossYears, origin: 'rows' },
  { name: 'manyGroups', result: manyGroups, origin: 'rows' },
  { name: 'withCents', result: withCents, origin: 'rows' },
  { name: 'contributionFromZero', result: contributionFromZero, origin: 'rows' },
  { name: 'fourGroups', result: fourGroups, origin: 'rows' },
  { name: 'offsettingGroups', result: offsettingGroups, origin: 'rows' },
  { name: 'ticketsByQueue', result: ticketsByQueue, origin: 'rows' },
  { name: 'ticketsCompare', result: ticketsCompare, origin: 'rows' },
  { name: 'conversionCompare', result: conversionCompare, origin: 'chart' },
  { name: 'revenueMonths', result: revenueMonths, origin: 'rows' },
  { name: 'revenueAcrossYears', result: revenueAcrossYears, origin: 'rows' },
  { name: 'revenueTwoFilters', result: revenueTwoFilters, origin: 'rows' },
  { name: 'undeclaredWest', result: undeclaredWest, origin: 'rows' },
  { name: 'fromZero', result: fromZero, origin: 'rows' },
  { name: 'fromNegative', result: fromNegative, origin: 'rows' },
  { name: 'oneThird', result: oneThird, origin: 'rows' },
  { name: 'unchanged', result: unchanged, origin: 'rows' },
  { name: 'eastAgainstWest', result: eastAgainstWest, origin: 'rows' },
  { name: 'receivablesByMonth', result: receivablesByMonth, origin: 'rows' },
  { name: 'receivablesByDay', result: receivablesByDay, origin: 'rows' },
  { name: 'receivablesBreakdown', result: receivablesBreakdown, origin: 'rows' },
  { name: 'receivablesBreakdownByDay', result: receivablesBreakdownByDay, origin: 'rows' },
  { name: 'receivablesByChange', result: receivablesByChange, origin: 'rows' },
  { name: 'receivablesAtMarchEnd', result: receivablesAtMarchEnd, origin: 'rows' },
  { name: 'receivablesAcrossDates', result: receivablesAcrossDates, origin: 'rows' },
  { name: 'queueRank', result: queueRank, origin: 'rows' },
  { name: 'queueRankForSite', result: queueRankForSite, origin: 'rows' },
  { name: 'queueRankAscending', result: queueRankAscending, origin: 'rows' },
  { name: 'revenueSummary', result: revenueSummary, origin: 'rows' },
  { name: 'revenueSummaryWest', result: revenueSummaryWest, origin: 'rows' },
  { name: 'ticketsSummary', result: ticketsSummary, origin: 'rows' },
  { name: 'missingEast', result: missingEast, origin: 'rows' },
  { name: 'controlMismatch', result: controlMismatch, origin: 'rows' },
  { name: 'controlMismatchWithPartition', result: controlMismatchWithPartition, origin: 'rows' },
  { name: 'unknownKey', result: unknownKey, origin: 'rows' },
  { name: 'spendAcrossScenarios', result: spendAcrossScenarios, origin: 'rows' },
  { name: 'rankAcrossScenarios', result: rankAcrossScenarios, origin: 'rows' },
  { name: 'changeAcrossVersions', result: changeAcrossVersions, origin: 'rows' },
  { name: 'breakdownAcrossScenarios', result: breakdownAcrossScenarios, origin: 'rows' },
  { name: 'spendAcrossManyVersions', result: spendAcrossManyVersions, origin: 'rows' },
  { name: 'devicesInOctober', result: devicesInOctober, origin: 'rows' },
  { name: 'devicesByChange', result: devicesByChange, origin: 'rows' },
];
