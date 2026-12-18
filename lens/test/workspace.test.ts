/**
 * The workspace controller: several sources side by side, how they line up, one brief.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { snapshotFromRows } from '../src/core/snapshot';
import { ViewSession } from '../src/sdk/session';
import type { SourceReading } from '../src/sdk/session';
import { Workspace } from '../src/sdk/workspace';
import type { WorkspaceEntry } from '../src/sdk/workspace';
import type { DatasetOptions } from '../src/types';

const settle = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

type TestSource = WorkspaceEntry & { rows: Record<string, unknown>[] };

function source(id: string, title: string, rows: Record<string, unknown>[], dataset: DatasetOptions = {}): TestSource {
  const holder: { rows: Record<string, unknown>[] } = { rows };
  const session = new ViewSession({
    tools: ['summary', 'rank', 'compare', 'contribution'],
    locale: 'en-US',
    source: {
      origin: 'rows',
      read: (revision: number): SourceReading => ({ snapshot: snapshotFromRows(holder.rows, revision).snapshot, title, dataset, diagnostics: [] }),
    },
  });
  return {
    id,
    kind: 'rows',
    session,
    get rows() { return holder.rows; },
    set rows(next: Record<string, unknown>[]) { holder.rows = next; },
  };
}

const revenue = () => source(
  'revenue', 'Monthly revenue',
  [
    { month: '2026-02', revenue: 120000 },
    { month: '2026-03', revenue: 105000 },
  ],
  { fields: { revenue: { role: 'measure', type: 'number', unit: 'USD' } } },
);

const byRegion = (march = 55000) => source(
  'region', 'Revenue by region',
  [
    { month: '2026-02', region: 'West', revenue: 70000 },
    { month: '2026-02', region: 'East', revenue: 50000 },
    { month: '2026-03', region: 'West', revenue: 50000 },
    { month: '2026-03', region: 'East', revenue: march },
  ],
  {
    fields: {
      month: { role: 'time', type: 'date', format: 'YYYY-MM' },
      region: { role: 'dimension', type: 'string' },
      revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['month', 'region'],
    periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
  },
);

const tickets = () => source('tickets', 'Open tickets by queue', [
  { queue: 'Billing', open_tickets: 42 },
  { queue: 'Onboarding', open_tickets: 35 },
]);

const deliveries = () => source('deliveries', 'Late deliveries', [
  { month: '2026-01', late_deliveries: 14 },
  { month: '2026-02', late_deliveries: 9 },
]);

let workspace: Workspace | undefined;
afterEach(() => {
  workspace?.destroy();
  workspace = undefined;
});

describe('a review across sources', () => {
  it('shows each source with what it covers and its most useful verified finding', () => {
    const entries = [revenue(), byRegion(), tickets()];
    workspace = new Workspace(() => entries);
    const state = workspace.getState();
    expect(state.limit).toBe(3);
    expect(state.sources.map((item) => [item.id, item.title, item.included, item.status])).toEqual([
      ['revenue', 'Monthly revenue', true, 'ready'],
      ['region', 'Revenue by region', true, 'ready'],
      ['tickets', 'Open tickets by queue', true, 'ready'],
    ]);
    const region = state.sources[1];
    expect(region?.finding?.tool).toBe('contribution');
    expect(region?.finding?.headline).toContain('West fell $20,000');
    expect(region?.facts).toContainEqual({ label: 'Current to', value: 'March 2026' });
    expect(state.sources[2]?.facts).toContainEqual({ label: 'Current to', value: 'One snapshot, no dates' });
    expect(state.activeId).toBeNull();
    expect(state.active).toBeNull();
  });

  it('says when two sources report the same metric and agree, and never adds them', () => {
    const entries = [revenue(), byRegion()];
    workspace = new Workspace(() => entries);
    const { coverage, brief } = workspace.getState();
    const text = coverage.join(' ');
    expect(text).toMatch(/report the same metric and agree/);
    expect(text).toContain('Count it once');
    // 105,000 from each source is never presented as 210,000.
    expect(`${text} ${brief}`).not.toMatch(/210,000/);
  });

  it('flags a disagreement between two sources of the same metric, with the difference', () => {
    const entries = [revenue(), byRegion(60000)];
    workspace = new Workspace(() => entries);
    const text = workspace.getState().coverage.join(' ');
    expect(text).toMatch(/disagree on its latest total/);
    expect(text).toMatch(/105,000/);
    expect(text).toMatch(/110,000/);
    expect(text).toMatch(/difference of \$?5,000/);
  });

  it('notes different cutoffs, undated snapshots and different units', () => {
    const entries = [revenue(), deliveries(), tickets()];
    workspace = new Workspace(() => entries);
    const text = workspace.getState().coverage.join(' ');
    expect(text).toMatch(/end on different dates/);
    expect(text).toContain('Monthly revenue is current to March 2026');
    expect(text).toContain('Late deliveries is current to February 2026');
    expect(text).toMatch(/single snapshot with no dates/);
  });

  it('limits a review to three sources and lets the viewer choose which', () => {
    const entries = [revenue(), byRegion(), tickets(), deliveries()];
    workspace = new Workspace(() => entries);
    let state = workspace.getState();
    expect(state.sources.map((item) => item.included)).toEqual([true, true, true, false]);
    expect(state.sources[3]?.canInclude).toBe(false);
    workspace.include('deliveries', true);
    expect(workspace.getState().sources[3]?.included).toBe(false);
    workspace.include('tickets', false);
    workspace.include('deliveries', true);
    state = workspace.getState();
    expect(state.sources.map((item) => item.included)).toEqual([true, true, false, true]);
    expect(state.brief).toContain('Not included in this review: Open tickets by queue.');
  });

  it('writes one brief with each finding, its scope and how the sources line up', () => {
    const entries = [byRegion(), tickets()];
    workspace = new Workspace(() => entries);
    const { brief } = workspace.getState();
    expect(brief.startsWith('Review brief')).toBe(true);
    expect(brief).toContain('1. Revenue by region');
    expect(brief).toContain('West fell $20,000 and East grew $5,000');
    expect(brief).toContain('2. Open tickets by queue');
    expect(brief).toContain('How the sources line up');
    expect(brief).not.toMatch(/[<>]/);
  });

  it('opens a source for investigation with its own session, one at a time', async () => {
    const entries = [revenue(), byRegion()];
    workspace = new Workspace(() => entries);
    expect(workspace.panel()).toBeNull();
    workspace.activate('region');
    expect(workspace.panel()).toBe(entries[1]?.session);
    const state = workspace.getState();
    expect(state.activeId).toBe('region');
    expect(state.active?.answer?.headline).toContain('West fell $20,000');
    workspace.activate('revenue');
    expect(workspace.panel()).toBe(entries[0]?.session);
    workspace.activate(null);
    expect(workspace.getState().activeId).toBeNull();
    await settle(10);
  });

  it('follows a source whose data changes, and sources that come and go', async () => {
    const region = byRegion();
    const entries = [revenue(), region];
    workspace = new Workspace(() => entries);
    const seen: string[] = [];
    workspace.subscribe((state) => seen.push(state.sources.map((item) => item.finding?.headline ?? '').join(' | ')));

    region.rows = region.rows.map((row) => (row.region === 'East' && row.month === '2026-03' ? { ...row, revenue: 65000 } : row));
    region.session.invalidate();
    await settle();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen[seen.length - 1]).toContain('East grew $15,000');

    entries.pop();
    workspace.refresh();
    expect(workspace.getState().sources.map((item) => item.id)).toEqual(['revenue']);
  });

  it('stops listening when destroyed', async () => {
    const region = byRegion();
    workspace = new Workspace(() => [region]);
    let calls = 0;
    workspace.subscribe(() => { calls += 1; });
    workspace.destroy();
    region.session.invalidate();
    await settle();
    expect(calls).toBe(0);
  });
});
