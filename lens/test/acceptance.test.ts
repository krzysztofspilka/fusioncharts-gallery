/**
 * End-to-end acceptance for the local path, through the real modules:
 * rows → profile → eligibility → question → operation → rendered answer.
 *
 * The fixture, the expected answer and the counterexamples come from the specification,
 * section "Calculation contract and worked acceptance case".
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { validateDataset } from '../src/config';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, answer, interpret } from '../src/engine';
import type { Analysis, Interpretation } from '../src/engine';
import { createFormatter } from '../src/render';
import type {
  CompareResult, ContributionResult, DatasetOptions, IssueResult, OperationResult, RankResult, RenderedAnswer,
  ToolName,
} from '../src/types';
import { TOOL_NAMES } from '../src/types';

const formatter = createFormatter('en-US');
const context = { locale: 'en-US', origin: 'rows' as const };

const REGION_ROWS = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

const REGION_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

const EXPECTED_ANSWER =
  'Revenue across the supplied regions fell $15,000 (12.5%) from February to March. ' +
  'West fell $20,000 and East grew $5,000. ' +
  'Together those two changes account for the $15,000 net decline.';

function study(rows: readonly unknown[], dataset: DatasetOptions = {}, tools: readonly ToolName[] = TOOL_NAMES): Analysis {
  const { snapshot } = snapshotFromRows(rows, 1);
  return analyse({ snapshot, dataset, tools });
}

function ask(analysis: Analysis, question: string): { interpretation: Interpretation; result?: OperationResult; rendered?: RenderedAnswer } {
  const interpretation = interpret(analysis, question, formatter);
  if (interpretation.kind !== 'run') return { interpretation };
  return { interpretation, ...answer(analysis, interpretation.request, context) };
}

function runSuggestion(analysis: Analysis, tool: ToolName): { result: OperationResult; rendered: RenderedAnswer } {
  const suggestion = analysis.suggestions.find((item) => item.tool === tool);
  if (!suggestion) throw new Error(`no ${tool} suggestion; eligible: ${analysis.inspection.eligible.join(', ')}`);
  return answer(analysis, suggestion.request, context);
}

const claim = (result: OperationResult, id: string) => result.claims.find((item) => item.id === id);
const workText = (rendered: RenderedAnswer) => rendered.work.map((step) => `${step.label}: ${step.expression} → ${step.result}`).join('\n');

describe('acceptance fixture: revenue by region', () => {
  const analysis = study(REGION_ROWS, REGION_DATASET);

  it('recognizes the declared fields and enables contribution', () => {
    expect(analysis.inspection.fields.month).toMatchObject({ role: 'time', status: 'confirmed' });
    expect(analysis.inspection.fields.region).toMatchObject({ role: 'dimension', status: 'confirmed' });
    expect(analysis.inspection.fields.revenue).toMatchObject({ role: 'measure', status: 'confirmed', unit: 'USD', aggregation: 'sum' });
    expect(analysis.inspection.eligible).toContain('contribution');
    expect(analysis.inspection.eligible).toContain('compare');
    expect(analysis.inspection.view).toBe('grouped-table');
  });

  it('gives exactly the expected answer', () => {
    const { result, rendered } = runSuggestion(analysis, 'contribution');
    expect(result.status).toBe('ok');
    expect(rendered.headline).toBe(EXPECTED_ANSWER);
  });

  it('gets every figure, sign, entity and source right', () => {
    const { result } = runSuggestion(analysis, 'contribution');
    const contribution = result as ContributionResult;
    expect(contribution.prior.value).toBe('120000');
    expect(contribution.current.value).toBe('105000');
    expect(contribution.net).toBe('-15000');
    expect(contribution.direction).toBe('down');
    expect(contribution.relative).toMatchObject({ numerator: '-15000', denominator: '120000', fraction: '-0.125', percent: '-12.5', exact: true });
    expect(contribution.groups.map((group) => [group.label, group.change, group.role])).toEqual([
      ['West', '-20000', 'driver'],
      ['East', '5000', 'offset'],
    ]);
    expect(contribution.reconciliation).toMatchObject({ sumOfChanges: '-15000', net: '-15000', residual: '0', reconciled: true });
    expect(contribution.population).toBe('supplied-groups');
    expect(contribution.metric).toMatchObject({ field: 'revenue', unit: 'USD', currency: 'USD', isRate: false });

    // Every claim resolves to a metric, unit, operation, observations, sources and revision.
    for (const item of contribution.claims) {
      expect(item.metric).toBe('revenue');
      expect(item.operation).toBe('contribution');
      expect(item.revision).toBe(1);
      expect(item.sources.length).toBeGreaterThan(0);
    }
    expect(claim(result, 'net')).toMatchObject({ value: '-15000', unit: 'USD', observations: ['2026-02', '2026-03'] });
    expect(claim(result, 'group:West')).toMatchObject({ value: '-20000', subject: 'West' });
    expect(claim(result, 'group:East')).toMatchObject({ value: '5000', subject: 'East' });
    // West's change comes from rows 0 (February) and 2 (March), and nothing else.
    expect(claim(result, 'group:West')?.sources.map((source) => source.row).sort()).toEqual([0, 2]);
    expect(claim(result, 'group:East')?.sources.map((source) => source.row).sort()).toEqual([1, 3]);
  });

  it('shows the work: both totals, the fraction, and each group pair', () => {
    const { rendered } = runSuggestion(analysis, 'contribution');
    const work = workText(rendered);
    expect(work).toContain('$120,000');
    expect(work).toContain('$105,000');
    expect(work).toContain('−15,000 / 120,000 = −0.125');
    expect(work).toContain('−12.5%');
    for (const figure of ['70,000', '50,000', '55,000']) expect(work).toContain(figure);
    // Four source values entered the calculation.
    expect(rendered.operands.rows.length).toBeGreaterThanOrEqual(4);
    expect(rendered.brief).toContain(EXPECTED_ANSWER);
    expect(rendered.brief).toMatch(/2026/);
    expect(rendered.brief).toMatch(/USD|\$/);
  });

  it('answers the typed question the same way', () => {
    const { result, rendered } = ask(analysis, 'Which region contributed most to the decline?');
    expect(result?.tool).toBe('contribution');
    expect(rendered?.headline).toBe(EXPECTED_ANSWER);
  });

  it('is deterministic', () => {
    const first = runSuggestion(analysis, 'contribution');
    const second = runSuggestion(study(REGION_ROWS, REGION_DATASET), 'contribution');
    expect(second).toEqual(first);
  });

  it('exports a mapping that the schema accepts', () => {
    const schema = JSON.parse(readFileSync(fileURLToPath(new URL('../FusionLens-Config.schema.json', import.meta.url)), 'utf8'));
    const validate = new Ajv2020({ allErrors: true, strict: false }).compile({ $schema: schema.$schema, $ref: '#/$defs/dataset', $defs: schema.$defs });
    for (const mapping of [analysis.inspection.mapping, study(REGION_ROWS).inspection.mapping]) {
      expect(validate(mapping), JSON.stringify(validate.errors)).toBe(true);
      expect(validateDataset(mapping).ok).toBe(true);
    }
    expect(analysis.inspection.mapping.partition).toEqual(REGION_DATASET.partition);
  });
});

describe('counterexamples for QA', () => {
  it('asks for the missing value when East has no March row', () => {
    const analysis = study(REGION_ROWS.slice(0, 3), REGION_DATASET);
    const { result, rendered } = ask(analysis, 'Which region contributed most to the decline?');
    const issue = result as IssueResult;
    expect(issue.status).toBe('needs-input');
    expect(issue.code).toBe('missing-value');
    expect(issue.missing).toEqual([{ group: 'East', period: '2026-03' }]);
    expect(rendered?.headline).toMatch(/East/);
    expect(rendered?.headline).toMatch(/March/);
    // No breakdown figure may be stated.
    expect(rendered?.headline).not.toMatch(/20,000/);
  });

  it('treats an explicit zero as a value, not as missing', () => {
    const rows = [...REGION_ROWS.slice(0, 3), { month: '2026-03', region: 'East', revenue: 0 }];
    const { result } = ask(study(rows, REGION_DATASET), 'Which region contributed most to the decline?');
    expect(result?.status).toBe('ok');
    expect((result as ContributionResult).net).toBe('-70000');
  });

  it('shows the residual and blocks the breakdown when a control total disagrees', () => {
    const dataset: DatasetOptions = {
      ...REGION_DATASET,
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-03': '110000' } },
    };
    const { result, rendered } = ask(study(REGION_ROWS, dataset), 'Which region contributed most to the decline?');
    const issue = result as IssueResult;
    expect(issue.status).toBe('blocked');
    expect(issue.code).toBe('control-mismatch');
    expect(issue.control).toEqual([{ period: '2026-03', declared: '110000', computed: '105000', residual: '5000', matches: false }]);
    expect(rendered?.headline).toContain('$5,000');
    expect(rendered?.headline).not.toContain('West fell');
  });

  it('verifies the population when control totals match', () => {
    const dataset: DatasetOptions = {
      ...REGION_DATASET,
      partition: {
        field: 'region', measure: 'revenue', exclusive: true, exhaustive: true,
        controlTotals: { '2026-02': '120000', '2026-03': '105000' },
      },
    };
    const { result } = ask(study(REGION_ROWS, dataset), 'Which region contributed most to the decline?');
    expect(result?.status).toBe('ok');
    expect((result as ContributionResult).population).toBe('control-verified');
  });

  it('warns when a total series is mixed into the regions', () => {
    const rows = [
      ...REGION_ROWS,
      { month: '2026-02', region: 'Central', revenue: 10000 },
      { month: '2026-03', region: 'Central', revenue: 10000 },
      { month: '2026-02', region: 'Total', revenue: 130000 },
      { month: '2026-03', region: 'Total', revenue: 115000 },
    ];
    const { result, rendered } = ask(study(rows, REGION_DATASET), 'Which region contributed most to the decline?');
    expect(result?.status).toBe('ok');
    expect([...(result?.notes ?? []), ...(rendered?.notes ?? [])].join(' ')).toMatch(/Total/);
  });

  it('answers a forecast request with the supported comparison choices', () => {
    const { interpretation } = ask(study(REGION_ROWS, REGION_DATASET), 'What will revenue be next month?');
    expect(interpretation.kind).toBe('notice');
    if (interpretation.kind !== 'notice') return;
    expect(interpretation.notice.message).toMatch(/forecast/i);
    expect(interpretation.notice.actions?.length).toBeGreaterThan(0);
  });

  it('returns the measured movement for a causal question and says what is missing', () => {
    const { interpretation, result } = ask(study(REGION_ROWS, REGION_DATASET), 'Did a promotion cause the decline?');
    expect(interpretation.kind).toBe('run');
    if (interpretation.kind !== 'run') return;
    expect(interpretation.notice?.message).toMatch(/promotion/);
    expect(result?.status).toBe('ok');
    expect(result?.tool).toBe('compare');
    expect((result as CompareResult).absolute).toBe('-15000');
  });
});

describe('a total with no breakdown', () => {
  const analysis = study([
    { month: '2026-02', revenue: 120000 },
    { month: '2026-03', revenue: 105000 },
  ]);

  it('still gives the change and names the breakdown that is missing', () => {
    const { interpretation, result, rendered } = ask(analysis, 'Which region contributed most to the decline?');
    expect(interpretation.kind).toBe('run');
    if (interpretation.kind !== 'run') return;
    expect(result?.tool).toBe('compare');
    expect((result as CompareResult).absolute).toBe('-15000');
    expect((result as CompareResult).relative?.percent).toBe('-12.5');
    expect(interpretation.notice?.hint).toBe('Add revenue by region to see the breakdown.');
    expect(rendered?.headline).toMatch(/15,000/);
    expect(rendered?.headline).toMatch(/12\.5%/);
  });

  it('does not offer contribution', () => {
    expect(analysis.inspection.eligible).not.toContain('contribution');
    expect(analysis.inspection.disabled.contribution).toBe('Add a complete partition of an additive measure.');
  });
});

describe('the installation example: two ticket rows', () => {
  const analysis = study([
    { date: '2026-03-02', tickets: 35 },
    { date: '2026-03-09', tickets: 42 },
  ]);

  it('matches the inspect() excerpt in the specification', () => {
    const { inspection } = analysis;
    expect(inspection.view).toBe('line');
    expect(inspection.fields.date).toMatchObject({ type: 'date', role: 'time', status: 'inferred' });
    expect(inspection.fields.tickets).toMatchObject({ type: 'number', role: 'measure', status: 'inferred' });
    expect(inspection.eligible).toEqual(['summary', 'compare']);
    expect(inspection.disabled).toEqual({
      rank: 'Select comparable categories at one observation.',
      contribution: 'Add a complete partition of an additive measure.',
    });
  });

  it('compares the two observations: +7 tickets, +20%', () => {
    const { result, rendered } = ask(analysis, 'How much did tickets change?');
    const compare = result as CompareResult;
    expect(compare.status).toBe('ok');
    expect(compare.absolute).toBe('7');
    expect(compare.relative?.percent).toBe('20');
    expect(compare.mode).toBe('observations');
    expect(rendered?.headline).toMatch(/7/);
    expect(rendered?.headline).toMatch(/20%/);
  });
});

describe('a declared rate', () => {
  const analysis = study(
    [
      { month: '2026-02', conversion: 0.02 },
      { month: '2026-03', conversion: 0.025 },
    ],
    { fields: { conversion: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } } },
  );

  it('reports a change in percentage points and no relative percent', () => {
    const { result, rendered } = ask(analysis, 'Did conversion improve?');
    const compare = result as CompareResult;
    expect(compare.status).toBe('ok');
    expect(compare.absolute).toBe('0.5');
    expect(compare.relative).toBeNull();
    expect(compare.relativeWithheld).toBe('rate');
    expect(rendered?.headline).toMatch(/0\.5 percentage points/);
    expect(rendered?.headline).toMatch(/2(\.0)?%/);
    expect(rendered?.headline).toMatch(/2\.5%/);
  });
});

describe('a backlog snapshot', () => {
  const analysis = study([
    { queue: 'Billing', open_tickets: 42 },
    { queue: 'Onboarding', open_tickets: 35 },
    { queue: 'Integrations', open_tickets: 35 },
    { queue: 'Security', open_tickets: 12 },
  ]);

  it('ranks queues and shares a rank between ties', () => {
    const { result } = ask(analysis, 'Which queues have the most open tickets?');
    const rank = result as RankResult;
    expect(rank.status).toBe('ok');
    expect(rank.entries.map((entry) => [entry.rank, entry.operand.key, entry.tied])).toEqual([
      [1, 'Billing', false],
      [2, 'Integrations', true],
      [2, 'Onboarding', true],
      [4, 'Security', false],
    ]);
  });

  it('does not total a measure that was not declared additive', () => {
    const { result } = runSuggestion(analysis, 'summary');
    expect(result.status).toBe('ok');
    if (result.status === 'ok' && result.tool === 'summary') expect(result.total).toBeNull();
  });
});

describe('unsafe inputs block the unsafe operation', () => {
  it('keeps an identifier out of measures and groupings', () => {
    const analysis = study([
      { order_id: '10041', region: 'West', bookings: 18200, margin: 4100 },
      { order_id: '10042', region: 'East', bookings: 9400, margin: 2300 },
    ]);
    expect(analysis.inspection.fields.order_id).toMatchObject({ role: 'id' });
    for (const entry of analysis.eligibility) {
      expect(entry.options?.measures.map((item) => item.field) ?? []).not.toContain('order_id');
      expect(entry.options?.groupBy.map((item) => item.field) ?? []).not.toContain('order_id');
    }
  });

  it('does not read an ambiguous slash date as time', () => {
    const analysis = study([
      { day: '03/04/2026', sales: 10 },
      { day: '05/06/2026', sales: 12 },
    ]);
    expect(analysis.inspection.fields.day?.role).not.toBe('time');
    expect(analysis.inspection.fields.day?.status).toBe('needs-mapping');
  });

  it('respects the app allowlist', () => {
    const analysis = study(REGION_ROWS, REGION_DATASET, ['summary']);
    expect(analysis.inspection.eligible).toEqual(['summary']);
    expect(interpret(analysis, 'Which region contributed most to the decline?', formatter).kind).toBe('notice');
  });

  it('leaves only the evidence when the allowlist is empty', () => {
    const analysis = study(REGION_ROWS, REGION_DATASET, []);
    expect(analysis.inspection.eligible).toEqual([]);
    expect(analysis.suggestions).toEqual([]);
  });
});

describe('ranking by change', () => {
  const analysis = study(
    [
      { as_of: '2026-02', customer: 'Customer A', overdue: 160000 },
      { as_of: '2026-02', customer: 'Customer B', overdue: 120000 },
      { as_of: '2026-02', customer: 'Customer C', overdue: 80000 },
      { as_of: '2026-03', customer: 'Customer A', overdue: 240000 },
      { as_of: '2026-03', customer: 'Customer B', overdue: 90000 },
      { as_of: '2026-03', customer: 'Customer C', overdue: 90000 },
    ],
    {
      fields: {
        as_of: { role: 'time', type: 'date', format: 'YYYY-MM' },
        customer: { role: 'dimension' },
        overdue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'balance' },
      },
      rowKey: ['as_of', 'customer'],
    },
  );

  it.each([
    'Which customers rose the most?',
    'Which customers rose the most from February to March?',
    'Which customers rose the most since February?',
  ])('ranks the groups by their change: %s', (question) => {
    const { interpretation, result, rendered } = ask(analysis, question);
    expect(interpretation.kind).toBe('run');
    const rank = result as RankResult;
    expect(rank.status).toBe('ok');
    expect(rank.change).toMatchObject({ prior: '2026-02', current: '2026-03' });
    expect(rank.entries.map((entry) => [entry.operand.key, entry.operand.value])).toEqual([
      ['Customer A', '80000'],
      ['Customer C', '10000'],
      ['Customer B', '-30000'],
    ]);
    expect(claim(rank, 'change:Customer A')).toMatchObject({ value: '80000', observations: ['2026-02', '2026-03'] });
    expect(rendered?.headline).toContain('Customer A rose the most');
    // A change ranking makes no claim about a total.
    expect(rendered?.headline).not.toMatch(/account for|net/);
  });

  it('puts the largest fall first when asked', () => {
    const { result } = ask(analysis, 'Which customers fell the most since February?');
    expect((result as RankResult).entries[0]?.operand).toMatchObject({ key: 'Customer B', value: '-30000' });
  });

  it('needs the two sides named when there are no dates to move along', () => {
    const snapshot = study([
      { line: 'Salaries', scenario: 'Budget', amount: 100 },
      { line: 'Salaries', scenario: 'Actual', amount: 120 },
      { line: 'Travel', scenario: 'Budget', amount: 40 },
      { line: 'Travel', scenario: 'Actual', amount: 25 },
    ]);
    const unnamed = ask(snapshot, 'Which lines rose the most?');
    expect(unnamed.interpretation.kind).toBe('notice');
    const named = ask(snapshot, 'Which lines rose the most from Budget to Actual?');
    expect(named.interpretation.kind).toBe('run');
    const rank = named.result as RankResult;
    expect(rank.status).toBe('ok');
    expect(rank.entries.map((entry) => [entry.operand.key, entry.operand.value])).toEqual([
      ['Salaries', '20'],
      ['Travel', '-15'],
    ]);
  });
});
