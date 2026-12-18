/**
 * Two things the calculation reports that the renderer has to say plainly:
 *
 *   not-additive   a request would have added versions of the same figures together
 *                  (Budget and Actual). The answer names the versions and states no figure.
 *   control        a ranking over a declared partition whose groups do not add up to the
 *                  host's control total. The ranking is given; the shortfall is stated once.
 */
import { describe, expect, it } from 'vitest';
import type { IssueResult, OperationResult, RankResult, RenderContext, RenderedAnswer, WorkStep } from '../types';
import { renderAnswer } from './index';
import {
  breakdownAcrossScenarios,
  changeAcrossVersions,
  devicesByChange,
  devicesInOctober,
  queueRank,
  rankAcrossScenarios,
  spendAcrossManyVersions,
  spendAcrossScenarios,
} from './__fixtures__/results';

const rows: RenderContext = { locale: 'en-US', origin: 'rows' };
const render = (result: OperationResult): RenderedAnswer => renderAnswer(result, rows);
const step = (answer: RenderedAnswer, label: string): WorkStep | undefined => answer.work.find((entry) => entry.label === label);
const scopeOf = (answer: RenderedAnswer, label: string): string | undefined =>
  answer.scope.find((line) => line.label === label)?.value;

describe('not-additive: versions of the same figures are not added together', () => {
  it('names the two versions and offers the two ways on', () => {
    const answer = render(spendAcrossScenarios);
    expect(answer.headline).toBe(
      'Budget and Actual are versions of the same spend, so they are not added together. Choose one scenario, or compare the two.',
    );
    expect(answer.sentences.map((sentence) => sentence.claims)).toEqual([[], []]);
    expect(scopeOf(answer, 'Operation')).toBe('Summary (waiting for input)');
    expect(scopeOf(answer, 'Metric')).toBe('Spend (USD)');
    // Nothing was calculated: no figure, no work, no source values.
    expect(answer.headline).not.toMatch(/\d/);
    expect(answer.work).toEqual([]);
    expect(answer.operands.rows).toEqual([]);
    expect(answer.brief.split('\n')[0]).toBe(answer.headline);
  });

  it('says the same for a ranking, in the same words', () => {
    const answer = render(rankAcrossScenarios);
    expect(answer.headline).toBe(
      'Budget and Actual are versions of the same spend, so they are not added together. Choose one scenario, or compare the two.',
    );
    expect(scopeOf(answer, 'Operation')).toBe('Ranking (waiting for input)');
  });

  it('offers a pair when there are more than two versions, and shows the dates that were asked for', () => {
    const answer = render(changeAcrossVersions);
    expect(answer.headline).toBe(
      'Budget, Forecast and Actual are versions of the same spend, so they are not added together. Choose one scenario, or compare two of them.',
    );
    expect(scopeOf(answer, 'Compared')).toBe('September 2026 to October 2026');
  });

  it('points a breakdown to the comparison, because a breakdown has nowhere to hold the choice', () => {
    const answer = render(breakdownAcrossScenarios);
    expect(answer.headline).toBe(
      'Budget and Actual are versions of the same spend, so they are not added together. A breakdown reads one scenario only: compare the two instead.',
    );
    expect(scopeOf(answer, 'Operation')).toBe('Contribution to change (waiting for input)');
  });

  it('names six versions and counts the rest', () => {
    const answer = render(spendAcrossManyVersions);
    expect(answer.sentences[0]?.text).toBe(
      'v1, v2, v3, v4, v5, v6 and 3 more are versions of the same spend, so they are not added together.',
    );
    expect(answer.sentences[1]?.text).toBe('Choose one plan version, or compare two of them.');
    const seven: IssueResult = {
      ...spendAcrossManyVersions,
      dimension: { field: 'plan_version', label: 'Plan version', values: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'] },
    };
    expect(render(seven).sentences[0]?.text).toContain('v1, v2, v3, v4, v5, v6 and 1 more are versions');
  });

  it('shows a version as it is written, never as a date or recased', () => {
    const versions: IssueResult = {
      ...spendAcrossScenarios,
      dimension: { field: 'plan', label: 'Plan', values: ['2026-03', 'FY26 reforecast'] },
    };
    expect(render(versions).sentences[0]?.text).toBe(
      '2026-03 and FY26 reforecast are versions of the same spend, so they are not added together.',
    );
  });

  it('falls back to the result\'s own message when it does not say which values', () => {
    const { dimension: _dimension, ...bare } = spendAcrossScenarios;
    expect(render(bare).headline).toBe(spendAcrossScenarios.message);
    const single: IssueResult = { ...spendAcrossScenarios, dimension: { field: 'scenario', label: 'Scenario', values: ['Budget'] } };
    expect(render(single).headline).toBe(spendAcrossScenarios.message);
    const malformed = { ...spendAcrossScenarios, dimension: { field: 'scenario', label: 'Scenario', values: 'Budget' } } as unknown as IssueResult;
    expect(render(malformed).headline).toBe(spendAcrossScenarios.message);
  });
});

describe('a ranking whose groups do not add up to the control total', () => {
  const NOTE =
    'October 2026: the supplied devices add up to 20,668 orders, 312 orders short of the control total of 20,980 orders. One or more devices may be incomplete, so this ranking may not show the whole picture.';

  it('still gives the ranking, and says once that the groups do not reconcile', () => {
    const answer = render(devicesInOctober);
    expect(answer.headline).toMatch(/^In October 2026, Mobile web ranks highest on completed orders, at 7,860\./);
    // The calculation's own note, with its unformatted figures, is replaced, not repeated.
    expect(answer.notes).toEqual([NOTE]);
    expect(answer.notes.join(' ')).not.toContain('20668');
    expect(answer.brief).toContain(`Note: ${NOTE}`);
  });

  it('shows the check in the work, beside the source values and in the scope', () => {
    const answer = render(devicesInOctober);
    expect(step(answer, 'October 2026 control total')).toEqual({
      label: 'October 2026 control total',
      expression: '20,980 − 20,668',
      result: '312 orders unaccounted for',
    });
    expect(answer.work[answer.work.length - 1]?.label).toBe('October 2026 control total');
    expect(answer.operands.rows[answer.operands.rows.length - 1]).toEqual({
      id: 'control:2026-10',
      cells: { rank: '', group: 'Control total, October 2026', value: '20,980' },
      source: 'Declared by the host',
      ref: null,
    });
    expect(scopeOf(answer, 'Population')).toBe(
      '4 devices with a value; the devices do not add up to the control total for October 2026',
    );
  });

  it('does the same for a ranking by change, at whichever observation fails', () => {
    const answer = render(devicesByChange);
    expect(answer.headline).toMatch(/^From September to October, Mobile web fell the most on completed orders, by 750/);
    expect(answer.notes).toEqual([NOTE]);
    expect(step(answer, 'October 2026 control total')?.result).toBe('312 orders unaccounted for');
    expect(answer.operands.rows[answer.operands.rows.length - 1]).toEqual({
      id: 'control:2026-10',
      cells: { rank: '', group: 'Control total', observation: 'October 2026', value: '20,980' },
      source: 'Declared by the host',
      ref: null,
    });
    expect(scopeOf(answer, 'Population')).toContain('the devices do not add up to the control total for October 2026');
  });

  it('names both observations when both fail, and says "more than" when the groups exceed the total', () => {
    const both: RankResult = {
      ...devicesByChange,
      notes: [],
      control: [
        { period: '2026-09', declared: '20800', computed: '20900', residual: '-100', matches: false },
        { period: '2026-10', declared: '20980', computed: '20668', residual: '312', matches: false },
      ],
    };
    const answer = render(both);
    expect(answer.notes).toEqual([
      'September 2026: the supplied devices add up to 20,900 orders, 100 orders more than the control total of 20,800 orders. One or more devices may be counted twice, so this ranking may not show the whole picture.',
      NOTE,
    ]);
    expect(step(answer, 'September 2026 control total')?.result).toBe('100 orders over the control total');
    expect(scopeOf(answer, 'Population')).toContain('for September 2026 and October 2026');
  });

  it('adds nothing when no control total fails, and keeps every other note', () => {
    const matched: RankResult = {
      ...devicesInOctober,
      notes: ['Each Device value adds the supplied rows for that Device in this slice.'],
      control: [{ period: '2026-10', declared: '20668', computed: '20668', residual: '0', matches: true }],
    };
    const answer = render(matched);
    expect(answer.notes).toEqual(['Each Device value adds the supplied rows for that Device in this slice.']);
    expect(answer.work.some((entry) => entry.label.includes('control total'))).toBe(false);
    expect(scopeOf(answer, 'Population')).toBe('4 devices with a value');
    // A ranking with no control checks at all is rendered exactly as before.
    expect(render(queueRank).notes.join(' ')).not.toContain('control total');
    // A note about something else survives beside the control note.
    const two: RankResult = { ...devicesInOctober, notes: [...devicesInOctober.notes, 'Each Device value adds the supplied rows for that Device in this slice.'] };
    expect(render(two).notes).toEqual(['Each Device value adds the supplied rows for that Device in this slice.', NOTE]);
  });
});
