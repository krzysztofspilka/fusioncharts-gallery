/**
 * Review fix T12: two refusals read badly.
 *
 *   The forecast refusal ended its hint with "These comparisons of observed values are
 *   available:" and, where no comparison followed, nothing came after the colon. The
 *   message already offers the comparisons, and the actions are the comparisons where a
 *   surface lists them, so the line is gone.
 *
 *   The cause refusal said "The data says nothing about disputed invoice": the parser
 *   keeps the factor's own words, so the article the viewer used is given back to it.
 *
 * Both sentences are produced in src/engine/interpret.ts.
 */
import { describe, expect, it } from 'vitest';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, interpret } from '../src/engine';
import { withArticle } from '../src/engine/interpret';
import { createFormatter } from '../src/render';
import type { DatasetOptions } from '../src/types';
import { TOOL_NAMES } from '../src/types';

const formatter = createFormatter('en-US');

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

const OVERDUE_ROWS = [
  { balance_date: '2026-08', customer: 'Acme', overdue: 12000 },
  { balance_date: '2026-09', customer: 'Acme', overdue: 19500 },
];

function study(rows: readonly unknown[], dataset: DatasetOptions = {}, tools = TOOL_NAMES) {
  return analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset, tools });
}

function noticeOf(rows: readonly unknown[], dataset: DatasetOptions, question: string, tools = TOOL_NAMES) {
  const interpretation = interpret(study(rows, dataset, tools), question, formatter);
  const notice = interpretation.kind === 'run' ? interpretation.notice : interpretation.notice;
  if (!notice) throw new Error(`no notice for "${question}"`);
  return notice;
}

describe('the forecast refusal', () => {
  it('has no lead-in ending in a colon, with or without comparisons to offer', () => {
    for (const tools of [TOOL_NAMES, ['summary'] as const]) {
      for (const question of ['What will revenue be next month?', 'What if revenue doubles?', 'Forecast revenue for April']) {
        const notice = noticeOf(REGION_ROWS, REGION_DATASET, question, tools);
        expect(notice.message).toMatch(/forecast|what-if|observed/i);
        expect(notice.hint ?? '').not.toMatch(/:\s*$/);
        expect(notice.message).not.toMatch(/:\s*$/);
      }
    }
  });

  it('still offers the comparisons as actions where they exist, and none where they do not', () => {
    expect(noticeOf(REGION_ROWS, REGION_DATASET, 'What will revenue be next month?').actions?.length).toBeGreaterThan(0);
    expect(noticeOf(REGION_ROWS, REGION_DATASET, 'What will revenue be next month?', ['summary']).actions).toEqual([]);
  });
});

describe('the cause refusal', () => {
  it('gives the factor the article the viewer used: "the disputed invoice"', () => {
    const notice = noticeOf(OVERDUE_ROWS, {}, 'Did the disputed invoice cause the increase?');
    expect(notice.message).toBe(
      'This is the measured change. The data says nothing about the disputed invoice, so Lens cannot tell whether it caused the movement.',
    );
    expect(notice.hint).toBe('Add a field that records exposure to the disputed invoice to test that.');
  });

  it('keeps "a promotion", and a factor typed without an article as typed', () => {
    expect(noticeOf(REGION_ROWS, REGION_DATASET, 'Did a promotion cause the decline?').message).toContain('says nothing about a promotion,');
    expect(noticeOf(REGION_ROWS, REGION_DATASET, 'Did promotions cause the decline?').message).toContain('says nothing about promotions,');
  });

  it('turns a possessive into "the": Lens is not part of "our"', () => {
    expect(withArticle('Did our holiday campaign cause the increase in spend?', 'holiday campaign')).toBe('the holiday campaign');
    expect(withArticle('Did the Line 4 breakdown cause the increase?', 'Line 4 breakdown')).toBe('the Line 4 breakdown');
    expect(withArticle('Did Black Friday cause the spike?', 'Black Friday')).toBe('Black Friday');
    expect(withArticle('Was it because of an outage?', 'outage')).toBe('an outage');
  });
});
