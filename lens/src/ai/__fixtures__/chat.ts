/**
 * A small view for the chat tests: revenue by month and region, declared additive, with
 * complete periods and a partition, and a host the chat can talk to. A scripted transport
 * stands in for the model.
 */
import { vi } from 'vitest';
import { snapshotFromRows } from '../../core/snapshot';
import { analyse } from '../../engine';
import type { Analysis } from '../../engine';
import { createFormatter } from '../../render';
import type { AiPayload, AiResponse, DatasetOptions, OperationRequest } from '../../types';
import { TOOL_NAMES } from '../../types';
import { readResponse } from '../contract';
import type { ChatHost } from '../conversation';
import type { Transport } from '../transport';

export const ROWS = [
  { month: '2026-01', region: 'West', revenue: 64000 },
  { month: '2026-01', region: 'East', revenue: 48123 },
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

export const DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

export function makeHost(rows: readonly unknown[] = ROWS, dataset: DatasetOptions = DATASET) {
  let revision = 1;
  const build = (data: readonly unknown[]): Analysis =>
    analyse({ snapshot: snapshotFromRows(data, revision).snapshot, dataset, tools: TOOL_NAMES });
  let analysis = build(rows);
  const listeners = new Set<() => void>();
  const showWork = vi.fn<(request: OperationRequest, question: string, trigger: HTMLElement) => void>();
  const host: ChatHost = {
    analysis: () => analysis,
    get revision() {
      return revision;
    },
    formatter: createFormatter('en-US'),
    title: () => 'Revenue by month',
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    showWork,
  };
  return {
    host,
    showWork,
    change(next: readonly unknown[]) {
      revision += 1;
      analysis = build(next);
      for (const listener of [...listeners]) listener();
    },
  };
}

/** A scripted model: each call answers with the next response (or a function of the payload). */
export function scripted(...steps: (AiResponse | ((payload: AiPayload) => AiResponse | Promise<AiResponse>))[]) {
  const payloads: AiPayload[] = [];
  const transport: Transport = async (payload) => {
    payloads.push(JSON.parse(JSON.stringify(payload)) as AiPayload);
    const step = steps[Math.min(payloads.length - 1, steps.length - 1)];
    if (!step) throw new Error('no step');
    const response = typeof step === 'function' ? await step(payload) : step;
    const read = readResponse(response);
    if (!read) throw new Error('bad scripted response');
    return read;
  };
  return { transport, payloads };
}
