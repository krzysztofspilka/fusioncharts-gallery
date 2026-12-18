/**
 * Structural types for the parts of FusionCharts this adapter touches.
 *
 * The rest of the SDK treats the constructor and its instances as opaque objects
 * (`ChartConstructor`, `ChartInstance`). Inside the adapter they are cast to the
 * shapes below. Every member is optional and every call is guarded, because a host
 * may hand over a different FusionCharts build, a disposed chart, or something that
 * is not a chart at all.
 *
 * Checked against fusioncharts 4.2.3:
 *   - `FusionCharts.items` is the id-keyed registry; a chart is added at construction
 *     and removed when it is disposed.
 *   - Static `addEventListener(type, listener)` subscribes to every chart; listeners are
 *     called with `(event, args)` and `event.sender` is the chart.
 *   - `getDep(name, type)` reads the dependency registry: chart types live under
 *     "chartapi", themes under "theme", a lazily loading chart module under "dependency".
 *   - A disposed chart keeps only `disposed: true`; its methods then throw.
 */
import type { ChartConstructor, ChartInstance } from '../types';

export interface FcEvent {
  type?: unknown;
  eventType?: unknown;
  /** Unique per dispatched event. */
  eventId?: unknown;
  /** The chart the event belongs to. */
  sender?: unknown;
}

export type FcListener = (event: FcEvent, args?: unknown) => void;

/** A plotted series inside a rendered chart (internal component, used read-only). */
export interface FcDataset {
  /** Index of the series in the JSON `dataset` array. */
  getJSONIndex?: () => unknown;
  /** `getState("visible")` is the flag FusionCharts itself draws from. */
  getState?: (name: string) => unknown;
  config?: unknown;
}

/** `chart.apiInstance`: the rendered chart type (internal, used read-only). */
export interface FcChartApi {
  getDatasets?: () => unknown;
}

export interface FcChart {
  id?: unknown;
  /** `true` once disposed. */
  disposed?: unknown;
  /** The constructor argument. `renderAt` is an element id or an element. */
  args?: unknown;
  /** `containerElement` is set by `render()`; `containerElementId` mirrors `renderAt` before that. */
  options?: unknown;
  /** The element FusionCharts creates inside the container (its id is the chart id). */
  ref?: unknown;
  /** `renderComplete` becomes `true` after the first `renderComplete` event. */
  __state?: unknown;
  apiInstance?: unknown;
  chartType?: (value?: string, options?: Record<string, unknown>) => unknown;
  getJSONData?: () => unknown;
  setJSONData?: (data: unknown) => void;
  hasRendered?: () => unknown;
  render?: (container?: string | Element) => unknown;
  dispose?: () => void;
}

export interface FcConstructor {
  new (options: Record<string, unknown>): FcChart;
  items?: unknown;
  options?: unknown;
  addEventListener?: (type: string | string[], listener: FcListener) => unknown;
  removeEventListener?: (type: string | string[], listener: FcListener) => unknown;
  getDep?: (name: string, type?: string) => unknown;
}

export type JsonObject = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isObjectLike(value: unknown): value is object {
  return (typeof value === 'object' && value !== null) || typeof value === 'function';
}

/** Any object can be probed as a chart; members are checked where they are used. */
export function asChart(chart: ChartInstance | unknown): FcChart | null {
  return isObjectLike(chart) ? (chart as FcChart) : null;
}

export function asConstructor(constructor: ChartConstructor | unknown): FcConstructor | null {
  return isObjectLike(constructor) ? (constructor as FcConstructor) : null;
}

export function isDisposed(chart: FcChart): boolean {
  try {
    return chart.disposed === true;
  } catch {
    return true;
  }
}

/** Duck-typed so that elements from another realm (an iframe, a test DOM) are accepted. */
export function isHtmlElement(value: unknown): value is HTMLElement {
  if (typeof value !== 'object' || value === null) return false;
  const node = value as { nodeType?: unknown; tagName?: unknown; style?: unknown };
  return node.nodeType === 1 && typeof node.tagName === 'string' && typeof node.style === 'object';
}

/**
 * True once the chart has drawn at least one frame of its real chart type. The public
 * `hasRendered()` turns true as soon as `render()` is called, while a chart may still be
 * loading its module; `__state.renderComplete` is set only after the `renderComplete` event.
 * When that internal flag is not present at all, `hasRendered()` is the only signal.
 */
export function hasCompletedRender(chart: FcChart): boolean {
  if (isDisposed(chart)) return false;
  try {
    if (typeof chart.hasRendered !== 'function' || chart.hasRendered() !== true) return false;
    const state = chart.__state;
    if (isRecord(state)) return state.renderComplete === true;
    return true;
  } catch {
    return false;
  }
}

/** True when the chart has a rendered chart-type instance, so a viewer may have interacted with it. */
export function hasDrawn(chart: FcChart): boolean {
  if (isDisposed(chart)) return false;
  try {
    if (isObjectLike(chart.apiInstance)) return true;
    return typeof chart.hasRendered === 'function' && chart.hasRendered() === true;
  } catch {
    return false;
  }
}
