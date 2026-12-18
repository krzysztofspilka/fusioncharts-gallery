/**
 * Two defects the site review found in Lens's own output.
 *
 *   A Lens-owned chart had no bottom margin, so the FusionCharts trial mark sat on the
 *   x-axis labels of a line and on the lowest bar of a bar chart.
 *
 *   A metric whose name starts with "on" ("on hand units", from ON_HAND_UNITS) made the
 *   ranking sentence read "ranks highest on on hand units".
 */
import { describe, expect, it } from 'vitest';
import { ownedChartAttributes } from '../src/adapter/owned';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, answer, interpret } from '../src/engine';
import { createFormatter } from '../src/render';
import { TOOL_NAMES } from '../src/types';

const appearance = {
  surface: '#ffffff', text: '#1a1a1a', textMuted: '#666666', grid: '#e5e5e5', baseline: '#999999',
  series: ['#2f6fb0'], tooltipSurface: '#1a1a1a', tooltipText: '#ffffff', font: 'system-ui',
} as unknown as Parameters<typeof ownedChartAttributes>[1];

describe('Lens-owned charts', () => {
  it('keep room under the axis for the trial mark, for lines and bars', () => {
    for (const kind of ['line', 'bar'] as const) {
      expect(Number(ownedChartAttributes(kind, appearance, 4).chartBottomMargin)).toBeGreaterThanOrEqual(24);
    }
  });
});

describe('the ranking sentence', () => {
  const rows = [
    { location: 'Rotterdam', ON_HAND_UNITS: 940 },
    { location: 'Antwerp', ON_HAND_UNITS: 610 },
    { location: 'Hamburg', ON_HAND_UNITS: 480 },
  ];

  it('never says "on on" when the metric itself starts with "on"', () => {
    const analysis = analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset: {}, tools: TOOL_NAMES });
    const interpretation = interpret(analysis, 'Which location has the highest on hand units?', createFormatter('en-US'));
    expect(interpretation.kind).toBe('run');
    if (interpretation.kind !== 'run') return;
    const { rendered } = answer(analysis, interpretation.request, { locale: 'en-US', origin: analysis.model.origin });
    expect(rendered.headline).not.toMatch(/\bon on\b/i);
    expect(rendered.headline).toMatch(/^Rotterdam ranks highest for on hand units, at 940\./i);
  });
});
