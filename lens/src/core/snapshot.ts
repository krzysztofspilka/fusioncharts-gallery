/**
 * Snapshots: one immutable revision of the viewer's current slice.
 * Rows are copied on the way in, so a host that later mutates its own array cannot
 * change the values an answer was computed from.
 */
import type { ChartReading, Diagnostic, Row, Snapshot, SourceRef } from '../types';
import { MAX_FIELDS, MAX_ROWS } from './limits';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fieldOrderOf(rows: readonly Row[]): string[] {
  const seen = new Set<string>();
  for (const row of rows) for (const key of Object.keys(row)) seen.add(key);
  return [...seen];
}

export function snapshotFromRows(
  input: readonly unknown[],
  revision: number,
): { snapshot: Snapshot; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];
  const rows: Row[] = [];
  const refs: SourceRef[] = [];
  let rejected = 0;
  input.forEach((entry, index) => {
    if (isRecord(entry)) {
      rows.push(Object.freeze({ ...entry }));
    } else {
      rows.push(Object.freeze({}));
      rejected += 1;
    }
    refs.push({ kind: 'row', revision, row: index });
  });
  if (rejected > 0) {
    diagnostics.push({
      code: 'row-not-object',
      severity: 'warning',
      message: `${rejected} of ${input.length} rows are not flat objects and were treated as empty.`,
    });
  }
  return {
    snapshot: { revision, origin: 'rows', rows, refs, fieldOrder: fieldOrderOf(rows) },
    diagnostics,
  };
}

export function snapshotFromChart(reading: ChartReading, revision: number): Snapshot {
  const rows = reading.rows.map((row) => Object.freeze({ ...row }));
  const refs: SourceRef[] = reading.points.map((point, row) => ({ kind: 'point', revision, row, ...point }));
  return { revision, origin: 'chart', rows, refs, fieldOrder: fieldOrderOf(rows) };
}

/** Counts for the "ask for a smaller authorized slice" prompt, or null when within limits. */
export function oversize(snapshot: Snapshot): { rows: number; fields: number } | null {
  const rows = snapshot.rows.length;
  const fields = snapshot.fieldOrder.length;
  return rows > MAX_ROWS || fields > MAX_FIELDS ? { rows, fields } : null;
}
