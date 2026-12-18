/**
 * A dimension declared `additive: false` (Budget and Actual) end to end through the engine:
 * what Lens offers first, what it refuses, and how the viewer makes the choice it asks for.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { snapshotFromRows } from '../src/core/snapshot';
import {
  analyse, answer, applySelection, figures, interpret, leadSuggestion, selectionControls,
} from '../src/engine';
import { createFormatter } from '../src/render';
import { TOOL_NAMES } from '../src/types';
import type { DatasetOptions, OperationRequest } from '../src/types';

const example = JSON.parse(
  readFileSync(new URL('../examples/finance/october-spend-against-budget-by-department.json', import.meta.url), 'utf8'),
) as { source: { rows: Record<string, unknown>[] }; dataset: DatasetOptions };

const formatter = createFormatter('en-US');
const analysis = analyse({ snapshot: snapshotFromRows(example.source.rows, 1).snapshot, dataset: example.dataset, tools: TOOL_NAMES });
const run = (request: OperationRequest) => answer(analysis, request, { locale: 'en-US', origin: 'rows' });
const ask = (question: string) => {
  const interpretation = interpret(analysis, question, formatter);
  if (interpretation.kind !== 'run') throw new Error(`not run: ${interpretation.notice?.message}`);
  return { request: interpretation.request, ...run(interpretation.request) };
};

describe('Budget and Actual declared as versions of the same figures', () => {
  it('carries the declaration into the model', () => {
    expect(analysis.model.fields.scenario?.additive).toBe(false);
    expect(analysis.model.fields.dept_name?.additive).toBeUndefined();
  });

  it('never states a figure that adds the two together', () => {
    for (const question of ['What is total spend?', 'Summarize spend', 'Which departments have the highest spend?']) {
      const { result, rendered } = ask(question);
      expect(result.status, question).toBe('needs-input');
      expect('code' in result ? result.code : undefined, question).toBe('not-additive');
      expect(result.claims, question).toEqual([]);
      const text = rendered.sentences.map((sentence) => sentence.text).join(' ');
      expect(text, question).toContain('Budget and Actual are versions of the same spend, so they are not added together.');
      expect(text, question).not.toMatch(/6,958,400|\$6\.9/);
    }
  });

  it('shows the choice as one still to make, and answers once the viewer makes it', () => {
    const { request, result } = ask('What is total spend?');
    expect(result.status).toBe('needs-input');
    const control = selectionControls(analysis, request, formatter).find((item) => item.id === 'slice:scenario');
    expect(control?.options.map((option) => option.label)).toEqual(['Choose\u2026', 'Budget', 'Actual']);
    expect(control?.options.some((option) => option.value === control.value && option.label === 'Choose\u2026')).toBe(true);

    const chosen = applySelection(analysis, request, 'slice:scenario', 'Actual');
    const after = run(chosen);
    expect(after.result.status).toBe('ok');
    expect(after.result.claims.find((claim) => claim.id === 'total')?.value).toBe('3556700');
    // Once chosen there is no way back to "all": the choice can change, not be removed.
    const settled = selectionControls(analysis, chosen, formatter).find((item) => item.id === 'slice:scenario');
    expect(settled?.value).toBe('Actual');
    expect(settled?.options.map((option) => option.label)).toEqual(['Budget', 'Actual']);
    // Leaving the placeholder selected changes nothing.
    expect(applySelection(analysis, request, 'slice:scenario', control?.value ?? '')).toEqual(request);
  });

  it('answers the questions that set the two side by side', () => {
    const total = ask('What is the difference in spend between Budget and Actual?');
    expect(total.result.status).toBe('ok');
    expect(total.result.claims.find((claim) => claim.id === 'net')?.value).toBe('155000');
    const ranked = ask('Which departments rose the most from Budget to Actual?');
    expect(ranked.result.status).toBe('ok');
    expect(ranked.result.claims.find((claim) => claim.id === 'change:Food and beverage')?.value).toBe('85800');
  });

  it('opens on a question that needs no choice, and offers only verified figures', () => {
    const lead = leadSuggestion(analysis);
    expect(lead).toBeDefined();
    if (!lead) return;
    const first = run(lead.request);
    expect(first.result.status).toBe('ok');
    expect(analysis.suggestions.map((suggestion) => suggestion.text)).toEqual([
      'What is the difference in spend between Budget and Actual?',
      'Which departments had the largest rise in spend from Budget to Actual?',
    ]);
    for (const suggestion of analysis.suggestions) {
      expect(run(suggestion.request).result.status, suggestion.text).toBe('ok');
    }
    const tiles = figures(analysis, formatter);
    expect(tiles.map((tile) => [tile.id, tile.label, tile.value, tile.detail])).toEqual([
      ['latest', 'Spend', '$3,556,700', 'Actual'],
      ['change', 'Difference', '+$155,000 (+4.6%)', 'against Budget'],
      ['leader', 'Largest rise', 'Food and beverage', '+$85,800 \u00b7 Budget to Actual'],
    ]);
    for (const tile of tiles) {
      expect(run(tile.request).result.status, tile.id).toBe('ok');
      expect(`${tile.value} ${tile.label} ${tile.detail ?? ''}`, tile.id).not.toMatch(/6,958,400/);
    }
  });
});
