/**
 * The mini chart of a trend line, a forecast or control limits, drawn with the host's
 * FusionCharts in Lens's own surfaces. It never touches a host chart.
 *
 *   actual values     a solid line in the first series colour, with markers
 *   fit or forecast   a dashed line in the second colour: an estimate, not a value
 *   range             two dotted lines in the muted ink (the 95% range, or the ±3σ limits)
 *   warning limits    dotted horizontal trend lines (control limits only)
 *
 * The chart type is `msline`, part of the core `fusioncharts.js` bundle. Like every
 * Lens-owned chart it names no theme (a theme would add a style element and a font from
 * another origin) and is constructed through the owned-chart registry, so the page watcher
 * leaves it alone.
 */
import { constructOwnedChart } from '../adapter/owned-registry';
import { ownedChartAttributes } from '../adapter/owned';
import type { EstimateChart } from '../estimates/types';
import { chartAppearance } from './tokens';
import type { ChartAppearance, ThemeName } from './tokens';

type Constructor = new (config: Record<string, unknown>) => {
  render?: (element: HTMLElement) => void;
  dispose?: () => void;
  setJSONData?: (data: unknown) => void;
  id?: string;
};

const constructors = new WeakMap<object, unknown>();

/** The FusionCharts constructor a session's surfaces draw with: the host's own. */
export function registerEstimateCharts(owner: object, FusionCharts: unknown): void {
  if (FusionCharts) constructors.set(owner, FusionCharts);
}

export function estimateChartsFor(owner: object): unknown {
  return constructors.get(owner) ?? null;
}

const hex = (color: string): string => color.replace(/^#/, '');
const point = (value: number | null | undefined): Record<string, string> =>
  typeof value === 'number' && Number.isFinite(value) ? { value: String(value) } : {};

/** The FusionCharts constructor argument for a mini chart. */
export function buildEstimateChart(chart: EstimateChart, appearance: ChartAppearance = chartAppearance('light')): Record<string, unknown> {
  const base = ownedChartAttributes('line', appearance, chart.labels.length);
  const actualColor = hex(appearance.series[0] ?? appearance.text);
  const lineColor = hex(appearance.series[1] ?? appearance.text);
  const rangeColor = hex(appearance.textMuted);
  const attributes: Record<string, string> = {
    ...base,
    showValues: '0',
    // The key is said in words under the chart (solid, dashed, dotted), where it can be read and translated.
    showLegend: '0',
    drawCrossLine: '0',
    paletteColors: [actualColor, lineColor, rangeColor, rangeColor].join(','),
    anchorRadius: '3',
    lineThickness: '2',
    labelDisplay: 'auto',
    labelStep: String(Math.max(1, Math.ceil(chart.labels.length / 8))),
    chartTopMargin: '8',
    // Room under the axis for the FusionCharts trial mark, as on every Lens-owned chart.
    chartBottomMargin: '24',
    numDivLines: '3',
    // The y axis carries the scale: the values are in the table, not on the marks.
    showYAxisValues: '1',
    yAxisValueFontColor: hex(appearance.textMuted),
    setAdaptiveYMin: '1',
  };
  if (chart.numberPrefix) attributes.numberPrefix = chart.numberPrefix;
  if (chart.numberSuffix) attributes.numberSuffix = chart.numberSuffix;
  const dataset: Record<string, unknown>[] = [
    { seriesname: 'Actual', color: actualColor, anchorBgColor: actualColor, data: chart.actual.map(point) },
    {
      seriesname: chart.lineLabel,
      color: lineColor,
      dashed: '1',
      dashLen: '6',
      dashGap: '4',
      drawAnchors: '0',
      data: chart.line.map(point),
    },
  ];
  if (chart.upper && chart.lower) {
    const range = { color: rangeColor, dashed: '1', dashLen: '2', dashGap: '3', lineThickness: '1', drawAnchors: '0' };
    dataset.push(
      { ...range, seriesname: `${chart.rangeLabel ?? 'Range'}, upper`, data: chart.upper.map(point) },
      { ...range, seriesname: `${chart.rangeLabel ?? 'Range'}, lower`, data: chart.lower.map(point), includeInLegend: '0' },
    );
  }
  const source: Record<string, unknown> = {
    chart: attributes,
    categories: [{ category: chart.labels.map((label) => ({ label })) }],
    dataset,
  };
  if (chart.limits && chart.limits.length > 0) {
    source.trendlines = [{
      line: chart.limits.map((limit) => ({
        startvalue: String(limit.value),
        color: rangeColor,
        dashed: '1',
        dashLen: '2',
        dashGap: '4',
        thickness: '1',
        displayvalue: limit.label,
        valueOnRight: '1',
      })),
    }];
  }
  return {
    type: 'msline',
    width: '100%',
    height: '100%',
    dataFormat: 'json',
    containerBackgroundOpacity: '0',
    dataSource: source,
  };
}

/**
 * Draw the chart into `element` with the host's constructor. Resolves null when there is no
 * constructor or the chart could not be drawn; the answer's words and table stand on their own.
 */
export async function drawEstimateChart(
  FusionCharts: unknown,
  element: HTMLElement,
  chart: EstimateChart,
  theme: ThemeName,
): Promise<{ dispose(): void } | null> {
  if (typeof FusionCharts !== 'function') return null;
  const make = FusionCharts as Constructor;
  let owned: InstanceType<Constructor>;
  try {
    owned = constructOwnedChart(() => new make(buildEstimateChart(chart, chartAppearance(theme))));
  } catch {
    return null;
  }
  // Constructing is what makes FusionCharts load the type's module, when it is loaded lazily.
  const ready = (FusionCharts as { getDep?: (type: string, kind: string) => unknown }).getDep?.('msline', 'dependency');
  if (ready && typeof (ready as PromiseLike<unknown>).then === 'function') {
    try {
      await Promise.race([ready as PromiseLike<unknown>, new Promise((resolve) => setTimeout(resolve, 5000))]);
    } catch {
      // Drawn below or not at all.
    }
  }
  try {
    owned.render?.(element);
  } catch {
    try {
      owned.dispose?.();
    } catch {
      // Nothing to clean.
    }
    return null;
  }
  return {
    dispose() {
      try {
        owned.dispose?.();
      } catch {
        // Already gone.
      }
    },
  };
}
