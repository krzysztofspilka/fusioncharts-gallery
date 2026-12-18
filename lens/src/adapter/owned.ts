/**
 * Lens-owned charts: a plain line or bar drawn with the HOST's FusionCharts constructor.
 * The SDK never bundles or imports FusionCharts and never draws a chart any other way.
 *
 * Checked against fusioncharts 4.2.3:
 *   - `getDep(type, "chartapi")` is the registered chart type. With the standard
 *     `fusioncharts.js` bundle a type is registered lazily: the first chart constructed
 *     with it adds `getDep(type, "dependency")`, a promise that settles when the chart
 *     module has been loaded (resolved at once when `fusioncharts.charts.js` is already
 *     on the page). With `fusioncharts/core` there is no such promise: a type is either
 *     registered or not.
 *   - A theme is never named. The "fusion" theme adds a `<style>` element to the page
 *     and requests a font from another origin, which a strict Content-Security-Policy
 *     refuses. Everything about the look is set through chart attributes instead.
 *   - `render(element)` empties the element and appends one element whose id is the
 *     chart id. `dispose()` removes it again.
 *   - `setJSONData(data)` redraws with new data; `chartType(type, { dataSource })`
 *     switches type and data together.
 */
import type { ChartInstance, OwnedChartData } from '../types';
import { chartAppearance } from '../ui/tokens';
import type { ChartAppearance } from '../ui/tokens';
import type { FcChart, FcConstructor } from './fc-types';
import { asConstructor, isDisposed, isHtmlElement, isRecord } from './fc-types';
import { constructOwnedChart } from './owned-registry';

/** How long to wait for FusionCharts to finish loading a chart module it has started loading. */
export const CHART_MODULE_TIMEOUT_MS = 5000;
/** Used only when the target element has no height of its own. */
const FALLBACK_HEIGHT_PX = 300;

function chartTypeFor(kind: unknown): 'line' | 'bar2d' {
  return kind === 'line' ? 'line' : 'bar2d';
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** More points than this and a number on every one stops being read: the axis carries them. */
const MAX_LABELLED_POINTS = 12;

/**
 * Text measures for the chart's 12 px system font, a little generous so that an estimate
 * errs towards fewer labels (measured in Chrome: "$436,120.50" 71 px, "May 2026" 57 px),
 * and the air two labels need between them. The chart is never measured after drawing:
 * the labels are decided before.
 */
const CHAR_PX = 7.2;
const NARROW_PX = 3.3;
const WIDE_PX = 9.5;
const LABEL_GAP_PX = 10;
/** The y axis' values and their gap to the plot, and the room FusionCharts keeps at the right. */
const AXIS_GAP_PX = 14;
const RIGHT_ROOM_PX = 12;
/** A bar row must be at least this tall for its value to be read beside it. */
const MIN_ROW_PX = 16;

/**
 * How the labels of a line or bar fit the width it is drawn at, in FusionCharts' own
 * attributes: the value on each mark only where the plot has room for it, and the x axis'
 * labels on one line, wrapped onto two, or every n-th one (`labelStep`) where even two
 * lines would collide. Never rotated: a time axis reads left to right.
 */
export interface ChartLayout {
  showValues: boolean;
  labelDisplay: 'none' | 'wrap';
  labelStep: number;
  /**
   * Bars only: how far the value axis reaches (`yAxisMaxValue`), so the value beside the
   * longest bar fits after it (FusionCharts would otherwise set it inside the bar, dark on
   * the bar's colour). Rounded up to four even, round steps (see niceCeiling).
   */
  axisMin?: number;
}

function textWidth(value: string): number {
  let width = 0;
  for (const char of value) width += /[\s.,:;'’|!il1]/.test(char) ? NARROW_PX : /[MWmw@%—]/.test(char) ? WIDE_PX : CHAR_PX;
  return width;
}

/** The wider of the two lines a label wraps onto at its most even space. */
function wrappedWidth(label: string): number {
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length < 2) return textWidth(label);
  let best = textWidth(label);
  for (let cut = 1; cut < words.length; cut += 1) {
    best = Math.min(best, Math.max(textWidth(words.slice(0, cut).join(' ')), textWidth(words.slice(cut).join(' '))));
  }
  return best;
}

/** The value axis' divisional lines (`numDivLines`): four even intervals from zero. */
const DIV_LINES = 3;

/**
 * The least axis maximum at or above `value` that splits into the chart's four even
 * intervals of a round size (1, 1.5, 2, 2.5, 3, 4, 5, 6 or 8 × 10ⁿ): 1,400 becomes 1,600
 * (steps of 400), not 1,500 (steps of 375).
 */
export function niceCeiling(value: number, intervals = DIV_LINES + 1): number {
  if (!(value > 0) || !Number.isFinite(value)) return value;
  const target = value / intervals;
  const power = 10 ** Math.floor(Math.log10(target));
  for (const step of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    const size = Number((step * power).toPrecision(12));
    if (size >= target) return Number((size * intervals).toPrecision(12));
  }
  return 10 * power * intervals;
}

/**
 * The layout for a chart `width` px wide and `height` px tall. A width of 0 (not laid out
 * yet, or hidden) keeps the point-count rule; the chart is fitted again once it has a size.
 */
export function chartLayout(kind: 'line' | 'bar', data: Pick<OwnedChartData, 'points' | 'numberPrefix' | 'numberSuffix'>, width: number, height = 0): ChartLayout {
  const points = Array.isArray(data?.points) ? data.points : [];
  const count = points.length;
  const values = points.map((point) =>
    typeof point?.display === 'string' && point.display !== ''
      ? point.display
      : typeof point?.value === 'number' && Number.isFinite(point.value)
        ? `${text(data.numberPrefix)}${point.value}${text(data.numberSuffix)}`
        : '',
  );
  const labels = points.map((point) => text(point?.label));
  const fallback: ChartLayout = { showValues: count <= MAX_LABELLED_POINTS, labelDisplay: 'wrap', labelStep: 1 };
  if (!(width > 0) || count === 0) return fallback;
  const widest = (list: readonly string[], measure: (value: string) => number): number => list.reduce((max, value) => Math.max(max, measure(value)), 0);
  const valueWidth = widest(values, textWidth);
  if (kind === 'bar') {
    // Horizontal bars: one row each, the value at the bar's end. A row too short for a line
    // of text, or a plot too narrow for the value beside its longest bar, leaves values to the tooltips.
    const labelWidth = Math.min(widest(labels, textWidth), width * 0.4);
    const plot = width - labelWidth - AXIS_GAP_PX - RIGHT_ROOM_PX;
    const rows = height > 0 ? height / count : Number.POSITIVE_INFINITY;
    const showValues = count <= MAX_LABELLED_POINTS && rows >= MIN_ROW_PX && plot >= valueWidth * 2.5;
    const numbers = points.map((point) => point?.value).filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const largest = numbers.length > 0 ? Math.max(...numbers) : 0;
    const layout: ChartLayout = { showValues, labelDisplay: 'wrap', labelStep: 1 };
    // Room after the longest bar for its value: the axis reaches far enough past it.
    if (showValues && largest > 0 && Math.min(...numbers) >= 0) {
      const share = (valueWidth + LABEL_GAP_PX) / plot;
      if (share < 0.6) layout.axisMin = niceCeiling(largest / (1 - share));
    }
    return layout;
  }
  // A line: the points share the plot evenly, and each label is centred on its point.
  const axis = valueWidth + AXIS_GAP_PX;
  const slot = Math.max(1, width - axis - RIGHT_ROOM_PX) / count;
  const showValues = count <= MAX_LABELLED_POINTS && slot >= valueWidth + LABEL_GAP_PX;
  const oneLine = widest(labels, textWidth);
  if (slot >= oneLine + LABEL_GAP_PX) return { showValues, labelDisplay: 'none', labelStep: 1 };
  const twoLines = widest(labels, wrappedWidth);
  if (slot >= twoLines + LABEL_GAP_PX) return { showValues, labelDisplay: 'wrap', labelStep: 1 };
  return { showValues, labelDisplay: 'none', labelStep: Math.max(2, Math.ceil((oneLine + LABEL_GAP_PX) / slot)) };
}

const hex = (color: string): string => color.replace(/^#/, '');

/**
 * How every Lens-owned chart is dressed, as FusionCharts chart attributes. The same look
 * in both themes: no frame, no background of its own, hairline gridlines one step off the
 * surface, thin marks in the first series colour, text in the interface's inks and system
 * font. The view that holds the chart states its title, so the chart carries no caption.
 */
export function ownedChartAttributes(kind: 'line' | 'bar', appearance: ChartAppearance, pointCount = 0, layout?: ChartLayout): Record<string, string> {
  const series = hex(appearance.series[0] ?? appearance.text);
  const attributes: Record<string, string> = {
    // Surface: the chart sits on whatever holds it.
    bgColor: hex(appearance.surface),
    bgAlpha: '0',
    canvasBgAlpha: '0',
    showBorder: '0',
    showCanvasBorder: '0',
    // Type
    baseFont: appearance.font,
    baseFontSize: '12',
    baseFontColor: hex(appearance.textMuted),
    labelFontColor: hex(appearance.text),
    // Marks: one series, one colour, flat.
    paletteColors: series,
    usePlotGradientColor: '0',
    showPlotBorder: '0',
    plotFillAlpha: '100',
    showShadow: '0',
    showLegend: '0',
    // Grid and axes: solid hairlines, recessive.
    numDivLines: String(DIV_LINES),
    divLineColor: hex(appearance.grid),
    divLineAlpha: '100',
    divLineThickness: '1',
    divLineDashed: '0',
    showAlternateHGridColor: '0',
    showAlternateVGridColor: '0',
    showXAxisLine: '1',
    xAxisLineColor: hex(appearance.baseline),
    xAxisLineThickness: '1',
    showYAxisLine: '0',
    zeroPlaneColor: hex(appearance.baseline),
    zeroPlaneAlpha: '100',
    zeroPlaneThickness: '1',
    // Values: on the marks while they can be read, in the primary ink.
    showValues: (layout ? layout.showValues : pointCount <= MAX_LABELLED_POINTS) ? '1' : '0',
    valueFontColor: hex(appearance.text),
    valueFontSize: '12',
    valueFontBold: '0',
    rotateValues: '0',
    placeValuesInside: '0',
    // Full numbers rather than "15K", so the chart agrees with the answer text.
    formatNumberScale: '0',
    // Tooltip
    showToolTip: '1',
    toolTipBgColor: hex(appearance.tooltipSurface),
    toolTipBgAlpha: '100',
    toolTipColor: hex(appearance.tooltipText),
    toolTipBorderColor: hex(appearance.tooltipSurface),
    toolTipBorderRadius: '4',
    toolTipPadding: '8',
    showToolTipShadow: '0',
    // Room: the chart lines up with the text around it.
    chartLeftMargin: '0',
    chartRightMargin: '12',
    chartTopMargin: '12',
    // Room under the axis for the FusionCharts trial mark, which must never sit on the
    // chart's own labels or bars.
    chartBottomMargin: '24',
    // No entry animation: nothing to fight a reduced-motion preference.
    animation: '0',
  };
  if (layout?.axisMin !== undefined) attributes.yAxisMaxValue = String(layout.axisMin);
  if (layout) {
    // The x axis' labels as fitted: one line, two, or every n-th; never over each other.
    // Their distance from the plot keeps the first one clear of the y axis' lowest value.
    Object.assign(attributes, {
      labelDisplay: layout.labelDisplay,
      labelStep: String(layout.labelStep),
      labelPadding: '10',
      useEllipsesWhenOverflow: '1',
    });
  }
  if (kind === 'line') {
    Object.assign(attributes, {
      lineThickness: '2',
      drawAnchors: '1',
      anchorRadius: '4',
      anchorSides: '0',
      anchorBgColor: series,
      anchorBgAlpha: '100',
      // A ring in the surface colour keeps a marker legible where it crosses the line.
      anchorBorderColor: hex(appearance.surface),
      anchorBorderThickness: '2',
    });
  } else {
    // Thin bars: the band's leftover is air.
    Object.assign(attributes, { maxBarHeight: '18', plotSpacePercent: '50' });
  }
  return attributes;
}

/**
 * A FusionCharts constructor argument for a Lens-owned line or bar. `appearance` is the
 * theme's chart tokens; the light ones are used when it is left out.
 */
export function buildOwnedChart(
  data: OwnedChartData,
  appearance: ChartAppearance = chartAppearance('light'),
  size: { width: number; height: number } = { width: 0, height: 0 },
): Record<string, unknown> {
  const points = Array.isArray(data?.points) ? data.points : [];
  const kind = data?.kind === 'line' ? 'line' : 'bar';
  const layout = chartLayout(kind, data, size.width, size.height);
  const chart: Record<string, unknown> = ownedChartAttributes(kind, appearance, points.length, layout);
  if (text(data?.numberPrefix) !== '') chart.numberPrefix = data.numberPrefix;
  if (text(data?.numberSuffix) !== '') chart.numberSuffix = data.numberSuffix;
  // Numbers as the answers write them: the same fraction digits on every value (and in the
  // tooltips), the locale's separators; the axis keeps its round values unpadded.
  const decimals = data?.decimals;
  if (typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0 && decimals <= 10) {
    Object.assign(chart, { decimals: String(decimals), forceDecimals: decimals > 0 ? '1' : '0', forceYAxisValueDecimals: '0' });
  }
  if (text(data?.decimalSeparator) !== '') chart.decimalSeparator = data.decimalSeparator;
  if (text(data?.thousandSeparator) !== '') chart.thousandSeparator = data.thousandSeparator;

  return {
    type: chartTypeFor(kind),
    width: '100%',
    height: '100%',
    dataFormat: 'json',
    // FusionCharts paints its container white unless told not to: the chart sits on the view's surface.
    containerBackgroundOpacity: '0',
    dataSource: {
      chart,
      // A point without a value is drawn as a gap.
      data: points.map((point) =>
        typeof point?.value === 'number' && Number.isFinite(point.value)
          ? { label: text(point.label), value: point.value, ...(text(point.display) !== '' ? { displayValue: point.display } : {}) }
          : { label: text(point?.label) },
      ),
    },
  };
}

function isTypeRegistered(constructor: FcConstructor, type: string): boolean {
  try {
    return typeof constructor.getDep === 'function' && Boolean(constructor.getDep(type, 'chartapi'));
  } catch {
    return false;
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (typeof value === 'object' || typeof value === 'function') && value !== null && typeof (value as { then?: unknown }).then === 'function';
}

/**
 * Resolves true once the chart type is registered. Must be called after a chart of that
 * type has been constructed, because that is what makes FusionCharts start loading it.
 */
function whenTypeAvailable(constructor: FcConstructor, type: string, timeoutMs: number): Promise<boolean> {
  if (isTypeRegistered(constructor, type)) return Promise.resolve(true);
  let loading: unknown;
  try {
    loading = constructor.getDep?.(type, 'dependency');
  } catch {
    loading = undefined;
  }
  if (!isThenable(loading)) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (available: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(available);
    };
    const timer = setTimeout(() => finish(isTypeRegistered(constructor, type)), timeoutMs);
    try {
      loading.then(
        () => finish(isTypeRegistered(constructor, type)),
        () => finish(false),
      );
    } catch {
      finish(false);
    }
  });
}

function hasOwnHeight(element: HTMLElement): boolean {
  return element.clientHeight > 0 || element.style.height !== '';
}

function sizeOf(element: HTMLElement): { width: number; height: number } {
  return { width: element.clientWidth, height: hasOwnHeight(element) ? element.clientHeight : FALLBACK_HEIGHT_PX };
}

function configFor(element: HTMLElement, data: OwnedChartData, appearance: ChartAppearance | undefined): Record<string, unknown> {
  const config = buildOwnedChart(data, appearance, sizeOf(element));
  if (!hasOwnHeight(element)) config.height = FALLBACK_HEIGHT_PX;
  return config;
}

/** A key for the layout at the element's current size: the chart is drawn again only when it changes. */
function layoutKey(element: HTMLElement, data: OwnedChartData): string {
  const { width, height } = sizeOf(element);
  return JSON.stringify(chartLayout(data?.kind === 'line' ? 'line' : 'bar', data, width, height));
}

/** How long a resize must settle before the labels are fitted again. */
const REFIT_DELAY_MS = 120;

function disposeQuietly(chart: FcChart): void {
  try {
    if (!isDisposed(chart) && typeof chart.dispose === 'function') chart.dispose();
  } catch {
    // The chart is gone as far as Lens is concerned.
  }
}

/** Removes whatever the chart added to the element, leaving nodes that were there before. */
function removeAddedNodes(element: HTMLElement, before: ReadonlySet<Node>): void {
  for (const node of Array.from(element.childNodes)) {
    if (!before.has(node)) element.removeChild(node);
  }
}

function removeChartElement(element: HTMLElement, chartId: unknown): void {
  if (typeof chartId !== 'string' || chartId === '') return;
  for (const child of Array.from(element.children)) {
    if (child.id === chartId) element.removeChild(child);
  }
}

/** A drawn chart. `update` redraws with new data, a new look, or both. */
export interface OwnedHandle {
  chart: ChartInstance;
  update(data: OwnedChartData, appearance?: ChartAppearance): void;
  dispose(): void;
}

async function start(FusionCharts: unknown, element: unknown, data: OwnedChartData, appearance?: ChartAppearance): Promise<OwnedHandle | null> {
  const constructor = asConstructor(FusionCharts);
  if (typeof constructor !== 'function' || typeof constructor.getDep !== 'function') return null;
  if (!isHtmlElement(element) || !isRecord(data)) return null;

  let currentType = chartTypeFor(data.kind);
  let owned: FcChart;
  try {
    // Not rendered yet: constructing is what lets FusionCharts resolve the chart type.
    const config = configFor(element, data, appearance);
    owned = constructOwnedChart(() => new constructor(config));
  } catch {
    return null;
  }
  const chartId = owned.id;

  const available = await whenTypeAvailable(constructor, currentType, CHART_MODULE_TIMEOUT_MS);
  if (!available || isDisposed(owned) || typeof owned.render !== 'function') {
    disposeQuietly(owned);
    return null;
  }

  const before = new Set<Node>(Array.from(element.childNodes));
  try {
    owned.render(element);
  } catch {
    disposeQuietly(owned);
    removeAddedNodes(element, before);
    return null;
  }

  let live = true;
  let look = appearance;
  let current: OwnedChartData = data;
  let fitted = layoutKey(element, data);
  // The labels are fitted to the width the chart is drawn at; when the element is resized
  // (a narrower window, a chat docked beside it) they are fitted again, once it settles.
  const view = element.ownerDocument.defaultView;
  let refit: ReturnType<typeof setTimeout> | null = null;
  let observer: ResizeObserver | null = null;
  const Observer = (view as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)?.ResizeObserver;
  if (typeof Observer === 'function') {
    try {
      observer = new Observer(() => {
        if (refit !== null) clearTimeout(refit);
        refit = setTimeout(() => {
          refit = null;
          if (!live || isDisposed(owned)) return;
          const key = layoutKey(element, current);
          if (key === fitted) return;
          handle.update(current, look);
        }, REFIT_DELAY_MS);
      });
      observer.observe(element);
    } catch {
      observer = null;
    }
  }
  const handle: OwnedHandle = {
    chart: owned as ChartInstance,
    update(next, nextAppearance) {
      if (!live || isDisposed(owned)) return;
      try {
        if (nextAppearance) look = nextAppearance;
        current = next;
        fitted = layoutKey(element, next);
        const config = configFor(element, next, look);
        const nextType = chartTypeFor(next?.kind);
        if (nextType !== currentType && isTypeRegistered(constructor, nextType) && typeof owned.chartType === 'function') {
          owned.chartType(nextType, { dataSource: config.dataSource, dataFormat: 'json' });
          currentType = nextType;
        } else if (typeof owned.setJSONData === 'function') {
          // Same type, or the other type is not registered: keep drawing with the one that is.
          owned.setJSONData(config.dataSource);
        }
      } catch {
        // The previous drawing stays; update never throws.
      }
    },
    dispose() {
      if (!live) return;
      live = false;
      if (refit !== null) clearTimeout(refit);
      try {
        observer?.disconnect();
      } catch {
        // Nothing to stop.
      }
      disposeQuietly(owned);
      try {
        removeChartElement(element, chartId);
      } catch {
        // Nothing left to clean.
      }
    },
  };
  return handle;
}

/**
 * Draws the chart with the host's constructor. Resolves null when the needed chart module
 * is not loaded, so the caller can fall back to the table. Never throws.
 */
export async function renderOwnedChart(
  FusionCharts: unknown,
  element: unknown,
  data: OwnedChartData,
  appearance?: ChartAppearance,
): Promise<OwnedHandle | null> {
  try {
    return await start(FusionCharts, element, data, appearance);
  } catch {
    return null;
  }
}
