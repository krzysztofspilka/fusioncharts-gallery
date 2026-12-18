/**
 * A dimension the host declared `additive: false`: its values are versions of the same
 * figures (Budget and Actual, scenarios, plan versions). The rule, which is the whole
 * feature: no figure Lens states may be a sum across more than one of them. A request
 * either holds the dimension to one value, or sets its values side by side.
 */
import { describe, expect, it } from 'vitest';
import type { DatasetOptions, Eligibility, IssueResult, OperationRequest, OperationResult, Row, ToolName } from '../types';
import { TOOL_NAMES } from '../types';
import { buildModel } from './__fixtures__/model';
import { checkEligibility, runOperation } from './index';

function refused(result: OperationResult): IssueResult {
  if (result.status === 'ok') throw new Error('expected a refusal, got an answer');
  return result;
}
function answered<T extends ToolName>(result: OperationResult, tool: T): Extract<OperationResult, { tool: T; status: 'ok' }> {
  if (result.status !== 'ok' || result.tool !== tool) {
    throw new Error(`expected a ${tool} answer, got ${result.status}: ${'message' in result ? result.message : ''}`);
  }
  return result as Extract<OperationResult, { tool: T; status: 'ok' }>;
}
const byTool = (entries: readonly Eligibility[]): Record<ToolName, Eligibility> =>
  Object.fromEntries(entries.map((entry) => [entry.tool, entry])) as Record<ToolName, Eligibility>;

const FIELDS: NonNullable<DatasetOptions['fields']> = {
  scenario: { role: 'dimension', additive: false },
  spend: { role: 'measure', unit: 'USD', aggregation: 'sum' },
};
const SCENARIO = { field: 'scenario', label: 'Scenario', values: ['Budget', 'Actual'] };
const MESSAGE = 'Budget and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or compare the two.';

/** Spend by department under two scenarios. No date at all. */
const FLAT: Row[] = [
  { department: 'Operations', scenario: 'Budget', spend: 1284000 },
  { department: 'Operations', scenario: 'Actual', spend: 1350000 },
  { department: 'Facilities', scenario: 'Budget', spend: 962500 },
  { department: 'Facilities', scenario: 'Actual', spend: 1005500 },
  { department: 'Grants', scenario: 'Budget', spend: 0 },
  { department: 'Grants', scenario: 'Actual', spend: 46000 },
];
const flat = () => buildModel({ rows: FLAT, dataset: { fields: FIELDS, rowKey: ['department', 'scenario'] } });

/** The same for two complete months, with departments declared a partition of spend. */
const MONTHLY: Row[] = ['2026-09', '2026-10'].flatMap((month, index) =>
  FLAT.map((item) => ({ month, ...item, spend: Number(item.spend) + index * 1000 })),
);
const MONTHLY_DATASET: DatasetOptions = {
  fields: FIELDS,
  rowKey: ['month', 'department', 'scenario'],
  periods: { field: 'month', grain: 'month', complete: ['2026-09', '2026-10'] },
  partition: { field: 'department', measure: 'spend', exclusive: true, exhaustive: true },
};
const monthly = () => buildModel({ rows: MONTHLY, dataset: MONTHLY_DATASET });

describe('versions: summary', () => {
  it('refuses the whole summary, not only its total, and names the choice', () => {
    const result = refused(runOperation(flat(), { tool: 'summary', measure: 'spend' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe(MESSAGE);
    expect(result.dimension).toEqual(SCENARIO);
    // Count, minimum and maximum across both scenarios mean nothing either.
    expect(result.claims).toEqual([]);
    expect(result.hint).toBeUndefined();
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('answers once the slice holds one scenario', () => {
    const actual = answered(runOperation(flat(), { tool: 'summary', measure: 'spend', slice: { scenario: 'Actual' } }), 'summary');
    expect(actual.count).toEqual({ valid: 3, missing: 0 });
    expect(actual.total?.value).toBe('2401500');
    expect(answered(runOperation(flat(), { tool: 'summary', measure: 'spend', slice: { scenario: 'Budget' } }), 'summary').total?.value).toBe('2246500');
  });

  it('has nothing to refuse when the rows hold one scenario, or the dimension is not declared', () => {
    const onlyActual = buildModel({ rows: FLAT.filter((item) => item.scenario === 'Actual'), dataset: { fields: FIELDS, rowKey: ['department', 'scenario'] } });
    expect(runOperation(onlyActual, { tool: 'summary', measure: 'spend' }).status).toBe('ok');
    const undeclared = buildModel({ rows: FLAT, dataset: { fields: { spend: FIELDS.spend as never }, rowKey: ['department', 'scenario'] } });
    expect(answered(runOperation(undeclared, { tool: 'summary', measure: 'spend' }), 'summary').total?.value).toBe('4648000');
    // A slice on another field that happens to leave one scenario is one scenario.
    const lopsided = buildModel({ rows: FLAT.slice(0, 3), dataset: { fields: FIELDS, rowKey: ['department', 'scenario'] } });
    expect(runOperation(lopsided, { tool: 'summary', measure: 'spend', slice: { department: 'Facilities' } }).status).toBe('ok');
    expect(refused(runOperation(lopsided, { tool: 'summary', measure: 'spend', slice: { department: 'Operations' } })).code).toBe('not-additive');
  });

  it('treats a row with no scenario as another version: it cannot be told from either', () => {
    const rows: Row[] = [...FLAT.filter((item) => item.scenario === 'Actual'), { department: 'Legal', scenario: null, spend: 5 }];
    const result = refused(runOperation(buildModel({ rows, dataset: { fields: FIELDS } }), { tool: 'summary', measure: 'spend' }));
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe('The Scenario values are versions of the same Spend, so they are not added together. Choose one Scenario, or compare two of them.');
    expect(result.dimension).toEqual({ field: 'scenario', label: 'Scenario', values: ['Actual'] });
  });
});

describe('versions: rank', () => {
  it('refuses a ranking by another dimension that does not hold the scenario', () => {
    const result = refused(runOperation(flat(), { tool: 'rank', measure: 'spend', by: 'department' }));
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe('Budget and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or rank by Scenario to set the two side by side.');
    expect(result.dimension).toEqual(SCENARIO);
    const held = answered(runOperation(flat(), { tool: 'rank', measure: 'spend', by: 'department', slice: { scenario: 'Actual' } }), 'rank');
    expect(held.entries.map((entry) => [entry.operand.key, entry.operand.value])).toEqual([['Operations', '1350000'], ['Facilities', '1005500'], ['Grants', '46000']]);
  });

  it('ranks the scenarios themselves: each is its own figure', () => {
    const result = answered(runOperation(flat(), { tool: 'rank', measure: 'spend', by: 'scenario' }), 'rank');
    expect(result.entries.map((entry) => [entry.rank, entry.operand.key, entry.operand.value])).toEqual([[1, 'Actual', '2401500'], [2, 'Budget', '2246500']]);
  });

  it('ranks the other dimension by the change between the two, and refuses a change over time that holds none', () => {
    const variance = answered(runOperation(flat(), { tool: 'rank', measure: 'spend', by: 'department', change: { axis: 'scenario', prior: 'Budget', current: 'Actual' } }), 'rank');
    expect(variance.entries.map((entry) => [entry.operand.key, entry.operand.value])).toEqual([['Operations', '66000'], ['Grants', '46000'], ['Facilities', '43000']]);

    const overTime = { tool: 'rank', measure: 'spend', by: 'department', change: { axis: 'month', prior: '2026-09', current: '2026-10' } } as const;
    const result = refused(runOperation(monthly(), overTime));
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe('Budget and Actual are versions of the same Spend, so they are not added together. Choose one Scenario, or rank the change between the two.');
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    expect(answered(runOperation(monthly(), { ...overTime, slice: { scenario: 'Actual' } }), 'rank').totalGroups).toBe(3);
    // Ranking the scenarios by their change over time is also fine: each scenario is its own figure.
    expect(answered(runOperation(monthly(), { ...overTime, by: 'scenario' }), 'rank').entries.map((entry) => [entry.rank, entry.operand.key, entry.operand.value]))
      .toEqual([[1, 'Actual', '3000'], [1, 'Budget', '3000']]);
  });
});

describe('versions: compare', () => {
  it('compares the two scenarios with each other', () => {
    const result = answered(runOperation(flat(), { tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual' }), 'compare');
    expect([result.prior.value, result.current.value, result.absolute]).toEqual(['2246500', '2401500', '155000']);
  });

  it('refuses a comparison along time or along another dimension that does not hold the scenario', () => {
    const overTime = { tool: 'compare', measure: 'spend', axis: 'month', prior: '2026-09', current: '2026-10' } as const;
    const result = refused(runOperation(monthly(), overTime));
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe(MESSAGE);
    expect(result.dimension).toEqual(SCENARIO);
    expect(result.claims).toEqual([]);
    expect(answered(runOperation(monthly(), { ...overTime, slice: { scenario: 'Actual' } }), 'compare').absolute).toBe('3000');

    const departments = { tool: 'compare', measure: 'spend', axis: 'department', prior: 'Facilities', current: 'Operations' } as const;
    expect(refused(runOperation(flat(), departments)).code).toBe('not-additive');
    expect(answered(runOperation(flat(), { ...departments, slice: { scenario: 'Budget' } }), 'compare').absolute).toBe('321500');
    // One department is not enough: both scenarios of it would still be on each side.
    expect(refused(runOperation(monthly(), { ...overTime, slice: { department: 'Grants' } })).code).toBe('not-additive');
  });
});

describe('versions: contribution', () => {
  it('refuses a breakdown over time whose totals would add the scenarios together', () => {
    const result = refused(runOperation(monthly(), { tool: 'contribution', prior: '2026-09', current: '2026-10' }));
    expect(result.status).toBe('needs-input');
    expect(result.code).toBe('not-additive');
    expect(result.message).toBe('Budget and Actual are versions of the same Spend, so they are not added together. A breakdown of a change over Month reads one Scenario only: supply the rows of one, or compare the two.');
    expect(result.dimension).toEqual(SCENARIO);
    expect(result.partition).toEqual({ field: 'department', label: 'Department' });
    expect(result.period).toEqual({ field: 'month', label: 'Month', grain: 'month' });
    expect(result.claims).toEqual([]);
  });

  it('answers when the view holds one scenario only', () => {
    const actual = buildModel({ rows: MONTHLY.filter((item) => item.scenario === 'Actual'), dataset: MONTHLY_DATASET });
    expect(answered(runOperation(actual, { tool: 'contribution', prior: '2026-09', current: '2026-10' }), 'contribution').net).toBe('3000');
  });

  it('treats a partition on the scenario itself as a contradiction', () => {
    // The parts of a partition add up to the total; versions of the same figures do not.
    const dataset: DatasetOptions = { ...MONTHLY_DATASET, partition: { field: 'scenario', measure: 'spend', exclusive: true, exhaustive: true } };
    const model = buildModel({ rows: MONTHLY, dataset });
    const result = refused(runOperation(model, { tool: 'contribution', prior: '2026-09', current: '2026-10' }));
    expect(result.status).toBe('ineligible');
    expect(result.code).toBe('not-eligible');
    expect(result.hint).toContain('"scenario" is declared "additive": false');
    const entry = byTool(checkEligibility(model, TOOL_NAMES)).contribution;
    expect(entry).toMatchObject({ eligible: false, code: 'no-partition', reason: 'Add a complete partition of an additive measure.' });
    expect(entry.hint).toContain('cannot be the parts of a total');
  });
});

describe('versions: more than one such dimension, and many values', () => {
  const rows: Row[] = ['v1', 'v2'].flatMap((plan_version) => FLAT.map((item) => ({ ...item, plan_version, spend: Number(item.spend) + (plan_version === 'v2' ? 10 : 0) })));
  const dataset: DatasetOptions = { fields: { ...FIELDS, plan_version: { role: 'dimension', label: 'Plan version', additive: false } } };
  const model = () => buildModel({ rows, dataset });

  it('checks each one independently', () => {
    const none = refused(runOperation(model(), { tool: 'summary', measure: 'spend' }));
    expect(none.dimension?.field).toBe('scenario');
    const one = refused(runOperation(model(), { tool: 'summary', measure: 'spend', slice: { scenario: 'Actual' } }));
    expect(one.code).toBe('not-additive');
    expect(one.dimension).toEqual({ field: 'plan_version', label: 'Plan version', values: ['v1', 'v2'] });
    expect(one.message).toBe('v1 and v2 are versions of the same Spend, so they are not added together. Choose one Plan version, or compare the two.');
    expect(runOperation(model(), { tool: 'summary', measure: 'spend', slice: { scenario: 'Actual', plan_version: 'v2' } }).status).toBe('ok');
    // Comparing the scenarios still has to hold the plan version, and the other way round.
    const scenarios = { tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual' } as const;
    expect(refused(runOperation(model(), { ...scenarios, slice: { department: 'Grants' } })).dimension?.field).toBe('plan_version');
    expect(answered(runOperation(model(), { ...scenarios, slice: { department: 'Grants', plan_version: 'v1' } }), 'compare').absolute).toBe('46000');
  });

  it('names the first five values and counts the rest', () => {
    const many: Row[] = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8'].map((plan_version, index) => ({ plan_version, spend: index }));
    const result = refused(runOperation(buildModel({ rows: many, dataset: { fields: { plan_version: { role: 'dimension', additive: false } } } }), { tool: 'summary', measure: 'spend' }));
    expect(result.message).toBe('v1, v2, v3, v4, v5 and 3 more are versions of the same Spend, so they are not added together. Choose one Plan version, or compare two of them.');
    expect(result.dimension?.values).toEqual(['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8']);
  });
});

describe('versions: eligibility never chooses one for the viewer', () => {
  const holdsNoVersion = (request: OperationRequest | undefined, names: readonly string[]): boolean =>
    request === undefined || !('slice' in request) || names.every((name) => !(name in (request.slice ?? {})));

  it('with exactly two: compares them, ranks the other dimension by the change between them, and leaves the summary to a choice', () => {
    const model = flat();
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    // Comparing Budget with Actual takes no choice.
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual', slice: {} });
    expect(runOperation(model, tools.compare.defaults as never)).toMatchObject({ status: 'ok', absolute: '155000' });
    // Nor does the variance by department.
    expect(tools.rank.defaults).toEqual({
      tool: 'rank', measure: 'spend', by: 'department', slice: {}, order: 'desc', change: { axis: 'scenario', prior: 'Budget', current: 'Actual' },
    });
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 3 });
    // A summary can only answer once the viewer has chosen: it is offered, its default is
    // the request without the choice, and the scenario is marked required.
    expect(tools.summary).toMatchObject({ eligible: true, defaults: { tool: 'summary', measure: 'spend', slice: {} } });
    expect(tools.summary.code).toBeUndefined();
    expect(runOperation(model, tools.summary.defaults as never)).toMatchObject({ status: 'needs-input', code: 'not-additive', dimension: SCENARIO });
    for (const tool of ['summary', 'rank', 'compare'] as const) {
      expect(tools[tool].options?.slices.find((option) => option.field === 'scenario'), tool).toMatchObject({ required: true, values: ['Budget', 'Actual'] });
      expect(holdsNoVersion(tools[tool].defaults, ['scenario']), tool).toBe(true);
    }
    // The scenario can still be named as what is ranked or compared.
    expect(tools.rank.options?.groupBy.map((option) => option.field)).toEqual(['department', 'scenario']);
    expect(tools.compare.options?.axes.map((axis) => axis.field)).toEqual(['department', 'scenario']);
  });

  it('with time in the view: fixes the date, not the scenario, and cannot offer a breakdown', () => {
    const model = monthly();
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual', slice: { month: '2026-10' } });
    expect(tools.rank.defaults).toMatchObject({ by: 'department', slice: { month: '2026-10' }, change: { axis: 'scenario', prior: 'Budget', current: 'Actual' } });
    for (const tool of ['rank', 'compare'] as const) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
    expect(runOperation(model, tools.summary.defaults as never)).toMatchObject({ status: 'needs-input', code: 'not-additive' });
    // A contribution request has no slice to hold the scenario.
    expect(tools.contribution).toMatchObject({ eligible: false, code: 'not-additive' });
    expect(tools.contribution.reason).toContain('Budget and Actual are versions of the same Spend');
    expect(tools.contribution.hint).toContain('has no slice');
  });

  it('with three: no pair is picked, so a change over time waits for the choice', () => {
    const rows: Row[] = MONTHLY.flatMap((item) => (item.scenario === 'Budget' ? [item, { ...item, scenario: 'Forecast', spend: Number(item.spend) + 5 }] : [item]));
    const { partition: _partition, ...dataset } = MONTHLY_DATASET;
    const model = buildModel({ rows, dataset });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.compare.defaults).toEqual({ tool: 'compare', measure: 'spend', axis: 'month', prior: '2026-09', current: '2026-10', slice: {} });
    const pending = runOperation(model, tools.compare.defaults as never);
    expect(pending).toMatchObject({ status: 'needs-input', code: 'not-additive', dimension: { field: 'scenario', values: ['Budget', 'Forecast', 'Actual'] } });
    expect(tools.compare.options?.slices.find((option) => option.field === 'scenario')?.required).toBe(true);
    // Once the viewer has chosen, the same request answers.
    expect(runOperation(model, { ...(tools.compare.defaults as OperationRequest), slice: { scenario: 'Forecast' } } as never).status).toBe('ok');
    // Ranking the three versions themselves needs no choice.
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'spend', by: 'scenario', slice: { month: '2026-10' }, order: 'desc' });
    expect(runOperation(model, tools.rank.defaults as never)).toMatchObject({ status: 'ok', totalGroups: 3 });
    for (const tool of ['summary', 'rank', 'compare'] as const) expect(holdsNoVersion(tools[tool].defaults, ['scenario']), tool).toBe(true);
  });

  it('does not offer a tool that could not answer even after the choice', () => {
    // Budget is supplied for one department and Actual for another: nothing is the same thing twice.
    const rows: Row[] = [{ department: 'Operations', scenario: 'Budget', spend: 1 }, { department: 'Facilities', scenario: 'Actual', spend: 2 }];
    const model = buildModel({ rows, dataset: { fields: { ...FIELDS, spend: { role: 'measure' } } } });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.summary.eligible).toBe(true);
    expect(tools.rank).toMatchObject({ eligible: false, reason: 'Select comparable categories at one observation.' });
    expect(tools.compare).toMatchObject({ eligible: false, reason: 'Select two comparable observations of one measure.' });
    // Budget for one department is not set against Actual for another, by comparing or by ranking.
    const compared = refused(runOperation(model, { tool: 'compare', measure: 'spend', axis: 'scenario', prior: 'Budget', current: 'Actual' }));
    expect(compared.code).toBe('missing-value');
    expect(compared.missing).toEqual([{ group: 'Operations', period: 'Actual' }, { group: 'Facilities', period: 'Budget' }]);
    const ranked = refused(runOperation(model, { tool: 'rank', measure: 'spend', by: 'scenario' }));
    expect(ranked.code).toBe('missing-value');
    expect(ranked.missing).toEqual([{ group: 'Facilities', period: 'Budget' }, { group: 'Operations', period: 'Actual' }]);
  });

  it('changes nothing for a view whose scenario has one value', () => {
    const model = buildModel({ rows: FLAT.filter((item) => item.scenario === 'Actual'), dataset: { fields: FIELDS, rowKey: ['department', 'scenario'] } });
    const tools = byTool(checkEligibility(model, TOOL_NAMES));
    expect(tools.summary.options?.slices.find((option) => option.field === 'scenario')?.required).toBe(false);
    expect(tools.rank.defaults).toEqual({ tool: 'rank', measure: 'spend', by: 'department', slice: {}, order: 'desc' });
    for (const tool of ['summary', 'rank', 'compare'] as const) expect(runOperation(model, tools[tool].defaults as never).status, tool).toBe('ok');
  });
});
