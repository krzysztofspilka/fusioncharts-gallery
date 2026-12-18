import { describe, expect, it } from 'vitest';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, evidenceTable, lazyRows } from '../src/engine';
import { createFormatter } from '../src/render';
import { TOOL_NAMES } from '../src/types';

describe('lazyRows', () => {
  it('builds each element once, on first read', () => {
    const built: number[] = [];
    const rows = lazyRows(1000, (index) => {
      built.push(index);
      return { index };
    });
    expect(rows.length).toBe(1000);
    expect(Array.isArray(rows)).toBe(true);
    expect(built).toEqual([]);
    expect(rows[7]).toEqual({ index: 7 });
    expect(rows[7]).toBe(rows[7]);
    expect(rows.slice(50, 53)).toEqual([{ index: 50 }, { index: 51 }, { index: 52 }]);
    expect(built).toEqual([7, 50, 51, 52]);
    expect(rows[1000]).toBeUndefined();
    expect(rows[-1]).toBeUndefined();
    expect(built.length).toBe(4);
  });

  it('behaves like an array when walked', () => {
    const rows = lazyRows(4, (index) => ({ index }));
    expect(rows.map((row) => row.index)).toEqual([0, 1, 2, 3]);
    expect([...rows].length).toBe(4);
    expect(rows.some((row) => row.index === 2)).toBe(true);
    expect(JSON.parse(JSON.stringify(rows))).toEqual([{ index: 0 }, { index: 1 }, { index: 2 }, { index: 3 }]);
    expect(lazyRows(0, () => ({}))).toEqual([]);
  });
});

describe('the largest supported input: 10,000 rows by 20 fields', () => {
  const regions = ['West', 'East', 'North', 'South', 'Central'];
  const rows: Record<string, unknown>[] = [];
  for (let day = 0; day < 2000; day += 1) {
    const date = new Date(Date.UTC(2021, 0, 1 + day)).toISOString().slice(0, 10);
    for (const region of regions) {
      const row: Record<string, unknown> = { date, region, revenue: 1000 + ((day * 37 + region.length * 91) % 900), units: (day * 13) % 70 };
      for (let extra = 0; extra < 16; extra += 1) row[`m${extra}`] = ((day + 1) * (extra + 3)) % 1000;
      rows.push(row);
    }
  }

  it('is analysed, and a page of evidence is ready, without formatting every row', () => {
    const formatter = createFormatter('en-US');
    const started = performance.now();
    const analysis = analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset: {}, tools: TOOL_NAMES });
    const analysed = performance.now();
    const table = evidenceTable(analysis, formatter);
    const page = table.rows.slice(0, 50);
    const paged = performance.now();

    expect(analysis.model.rowCount).toBe(10_000);
    expect(table.rows.length).toBe(10_000);
    expect(page.length).toBe(50);
    expect(page[0]?.cells.region).toBe('West');
    expect(table.rows[9_999]?.id).toBe('r9999');
    console.log(`10,000 × 20: analyse ${(analysed - started).toFixed(0)} ms, evidence table + first page ${(paged - analysed).toFixed(1)} ms`);
    // Generous bounds so a loaded machine does not fail the suite; the printed line is the measurement.
    expect(analysed - started).toBeLessThan(2000);
    expect(paged - analysed).toBeLessThan(200);
  });
});
