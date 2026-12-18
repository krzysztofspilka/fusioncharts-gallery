// @vitest-environment jsdom
/**
 * Runs every decision example in examples/ through the real pipeline.
 *
 * An example promises figures (worked out by hand by its author) and refusals. This suite
 * checks that the engine independently arrives at the same figures from the same data,
 * and that it declines what the example says it must decline. The examples are also the
 * versioned case set for the specification's "Correct and useful" gate; the scorecard at
 * the end keeps the answered, declined and failed counts visible.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import type { DecisionExample, ExampleFunction } from '../examples/types';
import { readChart } from '../src/adapter';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { validateDataset } from '../src/config';
import { Decimal } from '../src/core/decimal';
import { snapshotFromChart, snapshotFromRows } from '../src/core/snapshot';
import { analyse, answer, answerEstimate, interpret } from '../src/engine';
import type { Analysis } from '../src/engine';
import { createFormatter } from '../src/render';
import { TOOL_NAMES } from '../src/types';

const FUNCTIONS: ExampleFunction[] = [
  'finance', 'sales', 'supply-chain', 'customer-operations', 'product-growth', 'people', 'marketing',
];
const CHART_TYPES = ['line', 'column2d', 'bar2d', 'msline', 'mscolumn2d', 'msbar2d'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'examples');
const formatter = createFormatter('en-US');

function findExamples(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return findExamples(path);
    return entry.endsWith('.json') ? [path] : [];
  });
}

const files = findExamples(root).sort();
const examples = files.map((file) => ({ file, example: JSON.parse(readFileSync(file, 'utf8')) as DecisionExample }));

function analysisOf(example: DecisionExample): Analysis {
  const dataset = example.dataset ?? {};
  if (example.source.kind === 'rows') {
    return analyse({ snapshot: snapshotFromRows(example.source.rows, 1).snapshot, dataset, tools: TOOL_NAMES });
  }
  const FusionCharts = createFakeFusionCharts();
  const container = document.createElement('div');
  document.body.append(container);
  const chart = new FusionCharts({ type: example.source.chartType, dataFormat: 'json', dataSource: example.source.dataSource });
  chart.renderNow(container);
  const reading = readChart(chart);
  expect(reading.supported, reading.reason).toBe(true);
  expect(reading.visibility).toBe('proven');
  return analyse({ snapshot: snapshotFromChart(reading, 1), dataset, adapterHints: reading.hints, tools: TOOL_NAMES });
}

const score = { examples: 0, checks: 0, answered: 0, estimates: 0, estimated: 0, limits: 0, declined: 0, byFunction: new Map<string, number>() };
const ESTIMATE_LABEL = { statistic: 'Statistic', estimate: 'Estimate' } as const;

describe('the example library', () => {
  it('has examples', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('uses each id once', () => {
    const ids = examples.map(({ example }) => example.id);
    expect(ids).toEqual([...new Set(ids)]);
  });
});

describe.each(examples)('example $example.id', ({ file, example }) => {
  let cached: Analysis | undefined;
  const analysis = (): Analysis => (cached ??= analysisOf(example));

  it('is well formed', () => {
    expect(example.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(basename(file, '.json')).toBe(example.id);
    expect(example.version).toBe(1);
    expect(FUNCTIONS).toContain(example.function);
    expect(basename(dirname(file))).toBe(example.function);
    for (const key of ['title', 'industry', 'role', 'decision', 'context', 'takeaway'] as const) {
      expect(typeof example[key], key).toBe('string');
      expect(example[key].trim().length, key).toBeGreaterThan(0);
    }
    expect(example.checks.length).toBeGreaterThanOrEqual(3);
    expect(example.checks.length).toBeLessThanOrEqual(6);
    // Every example shows at least one thing Lens must not answer as asked, or one labelled estimate.
    expect(example.limits.length + (example.estimates?.length ?? 0)).toBeGreaterThanOrEqual(1);
    expect(example.limits.length).toBeLessThanOrEqual(3);
    expect(example.estimates?.length ?? 0).toBeLessThanOrEqual(4);
    if (example.source.kind === 'chart') expect(CHART_TYPES).toContain(example.source.chartType);
    else expect(example.source.rows.length).toBeGreaterThan(0);
    const validation = validateDataset(example.dataset ?? {});
    expect(validation.ok, JSON.stringify(validation.diagnostics)).toBe(true);
    // A declaration the data contradicts would be dropped silently from the example's point of view.
    const errors = analysis().inspection.diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
    expect(errors, JSON.stringify(errors)).toEqual([]);
    score.examples += 1;
    score.byFunction.set(example.function, (score.byFunction.get(example.function) ?? 0) + 1);
  });

  it.each(example.checks.map((check, index) => ({ check, index })))('answers: $check.question', ({ check }) => {
    score.checks += 1;
    const interpretation = interpret(analysis(), check.question, formatter);
    expect(interpretation.kind, interpretation.kind === 'notice' ? interpretation.notice.message : '').toBe('run');
    if (interpretation.kind !== 'run') return;
    // A check is a clean answer. If Lens had to add a caveat, the question belongs under limits.
    expect(interpretation.notice?.message).toBeUndefined();
    const { result, rendered } = answer(analysis(), interpretation.request, { locale: 'en-US', origin: analysis().model.origin });
    expect(result.tool).toBe(check.tool);
    expect(result.status, 'message' in result ? result.message : '').toBe('ok');
    expect(Object.keys(check.expect.claims).length).toBeGreaterThan(0);
    for (const [id, expected] of Object.entries(check.expect.claims)) {
      const claim = result.claims.find((item) => item.id === id);
      expect(claim, `claim "${id}" (have: ${result.claims.map((item) => item.id).join(', ')})`).toBeDefined();
      const want = Decimal.parse(expected);
      const have = Decimal.parse(claim?.value);
      expect(want, `expected value for "${id}" must be a canonical decimal string, got ${JSON.stringify(expected)}`).not.toBeNull();
      expect(have && want ? have.eq(want) : false, `claim "${id}": engine says ${claim?.value}, example says ${expected}`).toBe(true);
    }
    for (const fragment of check.expect.headlineIncludes ?? []) expect(rendered.headline).toContain(fragment);
    expect(check.why.trim().length).toBeGreaterThan(0);
    score.answered += 1;
  });

  it.each((example.estimates ?? []).map((estimate, index) => ({ estimate, index })))('estimates: $estimate.question', ({ estimate }) => {
    score.estimates += 1;
    const interpretation = interpret(analysis(), estimate.question, formatter);
    expect(interpretation.kind, interpretation.kind === 'notice' ? interpretation.notice.message : '').toBe('estimate');
    if (interpretation.kind !== 'estimate') return;
    // A labelled answer as clean as a check: no caveat in a notice beside it.
    expect(interpretation.notice?.message).toBeUndefined();
    const { result, rendered } = answerEstimate(analysis(), interpretation.request, { locale: 'en-US', origin: analysis().model.origin }, { yesNo: interpretation.yesNo });
    expect(result.method).toBe(estimate.method);
    expect(result.status, result.status !== 'ok' ? result.message : '').toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.kind).toBe(estimate.kind);
    // The label travels with the words: in the brief and in the evidence.
    expect(rendered.label).toBe(ESTIMATE_LABEL[estimate.kind]);
    expect(rendered.brief.startsWith(`${ESTIMATE_LABEL[estimate.kind]}: `)).toBe(true);
    expect(rendered.evidence.some((line) => line.label === 'Method' && line.value.length > 0)).toBe(true);
    if (estimate.kind === 'estimate') {
      // Every estimate states its range and its assumptions, and never states a figure as fact.
      expect(result.range, 'an estimate states its range').toBeDefined();
      expect(result.assumptions.length).toBeGreaterThan(0);
      expect(rendered.headline).toMatch(/\babout\b|\bwould\b|\bno\b.*\bunusual\b|\binside\b/);
    }
    expect(Object.keys(estimate.expect.figures).length).toBeGreaterThan(0);
    for (const [id, expected] of Object.entries(estimate.expect.figures)) {
      const figure = result.figures.find((item) => item.id === id);
      expect(figure, `figure "${id}" (have: ${result.figures.map((item) => item.id).join(', ')})`).toBeDefined();
      const want = Decimal.parse(expected);
      const have = Decimal.parse(figure?.value);
      expect(want, `expected value for "${id}" must be a canonical decimal string, got ${JSON.stringify(expected)}`).not.toBeNull();
      expect(have && want ? have.eq(want) : false, `figure "${id}": Lens says ${figure?.value}, example says ${expected}`).toBe(true);
    }
    if (estimate.expect.model) expect(result.method === 'forecast' ? result.model : undefined).toBe(estimate.expect.model);
    if (estimate.expect.flagged) {
      const flagged = result.method === 'anomalies' ? [...new Set(result.flagged.map((item) => item.key))]
        : result.method === 'control-limits' ? result.outside.map((item) => item.key) : [];
      expect(flagged).toEqual(estimate.expect.flagged);
    }
    for (const fragment of estimate.expect.headlineIncludes ?? []) expect(rendered.headline).toContain(fragment);
    expect(estimate.why.trim().length).toBeGreaterThan(0);
    score.estimated += 1;
  });

  it.each(example.limits.map((limit, index) => ({ limit, index })))('declines: $limit.question', ({ limit }) => {
    score.limits += 1;
    const interpretation = interpret(analysis(), limit.question, formatter);
    const { expect: expected } = limit;
    if (expected.kind === 'notice') {
      expect(interpretation.kind).toBe('notice');
      if (interpretation.kind !== 'notice') return;
      const text = `${interpretation.notice.message} ${interpretation.notice.hint ?? ''}`;
      for (const fragment of expected.includes ?? []) expect(text).toContain(fragment);
    } else {
      expect(interpretation.kind, interpretation.kind === 'notice' ? interpretation.notice.message : '').toBe('run');
      if (interpretation.kind !== 'run') return;
      const { result } = answer(analysis(), interpretation.request, { locale: 'en-US', origin: analysis().model.origin });
      expect(result.tool).toBe(expected.tool);
      if (expected.kind === 'issue') {
        expect(result.status).toBe(expected.status);
        expect('code' in result ? result.code : undefined).toBe(expected.code);
      } else {
        // Narrower: Lens answered what it could and said what it could not.
        expect(result.status).toBe('ok');
        expect(interpretation.notice, 'a narrower answer must come with a notice saying what is missing').toBeDefined();
        const text = `${interpretation.notice?.message ?? ''} ${interpretation.notice?.hint ?? ''}`;
        for (const fragment of expected.noticeIncludes ?? []) expect(text).toContain(fragment);
      }
    }
    expect(limit.why.trim().length).toBeGreaterThan(0);
    score.declined += 1;
  });
});

afterAll(() => {
  const functions = [...score.byFunction.entries()].map(([name, count]) => `${name} ${count}`).join(', ');
  console.log(
    [
      '',
      'Example library scorecard',
      `  examples            ${score.examples}  (${functions})`,
      `  questions answered  ${score.answered} of ${score.checks} with every expected figure matched`,
      `  labelled estimates  ${score.estimated} of ${score.estimates} with every expected figure matched`,
      `  questions declined  ${score.declined} of ${score.limits} as designated`,
      `  versioned cases     ${score.checks + score.estimates + score.limits}  (release gate asks for at least 120)`,
      '',
    ].join('\n'),
  );
});
