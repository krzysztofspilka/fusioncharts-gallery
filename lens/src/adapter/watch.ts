/**
 * watchCharts and getChartContainer: discovery and lifecycle of host charts.
 *
 * Checked against fusioncharts 4.2.3:
 *   - `FusionCharts.items` holds every live chart by id.
 *   - Static `addEventListener` / `removeEventListener` subscribe to all charts at once.
 *   - `renderComplete` fires after each completed draw of a ready chart (first render,
 *     data update, resize). `dataUpdated` fires synchronously inside `setChartData`, when
 *     `getJSONData()` already returns the new data; the constructor fires it too, before
 *     the chart is in the registry. `disposed` fires while the chart still has its
 *     properties; they are deleted right after.
 *   - `legendItemClicked` fires before the series is toggled, so the change is reported
 *     one microtask later, when the chart is in its new state.
 *   - `chartTypeChanged` fires when a chart switches to another registered type.
 *
 * Only static listeners are added, so nothing is ever attached to a host chart.
 * Setup is all or nothing: watchCharts either returns a working stop function or throws
 * with none of its listeners left on the constructor.
 */
import type { ChartInstance, ChartWatchCallbacks, GetChartContainerFn, WatchChartsFn } from '../types';
import type { FcChart, FcConstructor, FcEvent, FcListener } from './fc-types';
import { asChart, asConstructor, hasCompletedRender, isDisposed, isHtmlElement, isRecord } from './fc-types';
import { isOwnedChart } from './owned-registry';
import { legendFacts, visibilityFingerprint } from './read';
import {
  enterWatchScope,
  forgetChart,
  leaveWatchScope,
  noteLegendClick,
  noteReconfigured,
  noteRendered,
  trackChart,
} from './visibility';

const EVENTS = ['renderComplete', 'dataUpdated', 'chartTypeChanged', 'legendItemClicked', 'disposed'] as const;
type WatchedEvent = (typeof EVENTS)[number];

const defer: (task: () => void) => void =
  typeof queueMicrotask === 'function'
    ? (task) => queueMicrotask(task)
    : (task) => {
        void Promise.resolve().then(task);
      };

/** A failing callback must not stop the other charts or FusionCharts' own dispatch. */
function rethrowLater(error: unknown): void {
  setTimeout(() => {
    throw error;
  }, 0);
}

export const watchCharts: WatchChartsFn = (FusionCharts, callbacks) => {
  const constructor = asConstructor(FusionCharts);
  if (
    !constructor ||
    typeof constructor.addEventListener !== 'function' ||
    typeof constructor.removeEventListener !== 'function'
  ) {
    throw new TypeError('watchCharts needs the FusionCharts constructor (with addEventListener and removeEventListener).');
  }

  const scope = enterWatchScope(constructor);
  let stopped = false;
  /** Charts already reported as rendered in the current tick. Emptied by a microtask. */
  const renderedThisTick = new Set<object>();
  let tickScheduled = false;
  /** Series visibility as this watcher last reported it, to notice a change after a redraw. */
  const reported = new WeakMap<object, string | undefined>();

  const call = (name: keyof ChartWatchCallbacks, chart: FcChart): void => {
    if (stopped) return;
    const callback = callbacks?.[name];
    if (typeof callback !== 'function') return;
    try {
      callback.call(callbacks, chart as ChartInstance);
    } catch (error) {
      rethrowLater(error);
    }
  };

  const reportRender = (chart: FcChart): void => {
    if (renderedThisTick.has(chart)) return;
    renderedThisTick.add(chart);
    if (!tickScheduled) {
      tickScheduled = true;
      defer(() => {
        tickScheduled = false;
        renderedThisTick.clear();
      });
    }
    call('onRender', chart);
  };

  const reportChange = (chart: FcChart): void => {
    // A render after this change is a new render, even in the same tick.
    renderedThisTick.delete(chart);
    reported.set(chart, visibilityFingerprint(chart));
    call('onChange', chart);
  };

  const handlers: Record<WatchedEvent, (chart: FcChart, event: FcEvent, args: unknown) => void> = {
    renderComplete(chart) {
      noteRendered(chart, scope);
      // A change is reported from the JSON before the redraw. If the finished drawing
      // shows other series than were last reported, say so before reporting the render.
      const before = reported.get(chart);
      const after = visibilityFingerprint(chart);
      if (before !== undefined && after !== undefined && before !== after) reportChange(chart);
      else reported.set(chart, after);
      reportRender(chart);
    },
    dataUpdated(chart) {
      noteReconfigured(chart, scope);
      // The constructor sets the initial data before the chart joins the registry.
      // That is not a change to anything a caller could have seen.
      if (isInRegistry(constructor, chart)) reportChange(chart);
    },
    chartTypeChanged(chart) {
      noteReconfigured(chart, scope);
      reportChange(chart);
    },
    legendItemClicked(chart, event, args) {
      noteLegendClick(chart, scope, event.eventId, args, legendFacts(chart));
      defer(() => {
        if (stopped || isDisposed(chart)) return;
        reportChange(chart);
      });
    },
    disposed(chart) {
      renderedThisTick.delete(chart);
      reported.delete(chart);
      forgetChart(chart);
      call('onDispose', chart);
    },
  };

  const listeners: [WatchedEvent, FcListener][] = EVENTS.map((name) => [
    name,
    (event, args) => {
      if (stopped) return;
      const chart = asChart(isRecord(event) ? event.sender : undefined);
      if (!chart || isOwnedChart(chart)) return;
      // After `disposed` the chart is an empty shell; only that event itself may pass.
      if (name !== 'disposed' && isDisposed(chart)) return;
      if (name !== 'disposed') trackChart(chart, scope);
      try {
        handlers[name](chart, event, args);
      } catch (error) {
        rethrowLater(error);
      }
    },
  ]);

  /** Every listener this call has tried to add, so that all of them can be taken back. */
  const added: [WatchedEvent, FcListener][] = [];
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    for (const [name, listener] of added.splice(0)) {
      try {
        constructor.removeEventListener?.(name, listener);
      } catch {
        // Nothing else to do: the listener is inert once `stopped` is set.
      }
    }
    renderedThisTick.clear();
    leaveWatchScope(scope);
  };

  // Setup is all or nothing: if it fails, no listener stays behind and the error is rethrown.
  try {
    // Read the registry first. If it cannot be read, nothing has been subscribed yet.
    const existing = existingCharts(constructor.items);

    for (const entry of listeners) {
      // Recorded before the call, so a listener that was half added is removed as well.
      added.push(entry);
      constructor.addEventListener(entry[0], entry[1]);
    }

    // Charts that exist already: the script may have loaded after they rendered.
    for (const chart of existing) {
      if (stopped) break;
      try {
        if (isOwnedChart(chart) || isDisposed(chart)) continue;
        trackChart(chart, scope);
        if (hasCompletedRender(chart)) {
          reported.set(chart, visibilityFingerprint(chart));
          reportRender(chart);
        }
      } catch (error) {
        // One unreadable chart must not cost the others their watcher.
        rethrowLater(error);
      }
    }
  } catch (error) {
    stop();
    throw error;
  }

  return stop;
};

/** False only when the registry is readable and does not hold this chart under its id. */
function isInRegistry(constructor: FcConstructor, chart: FcChart): boolean {
  try {
    const items = constructor.items;
    if (!isRecord(items) || typeof chart.id !== 'string') return true;
    return items[chart.id] === chart;
  } catch {
    return true;
  }
}

function existingCharts(items: unknown): FcChart[] {
  if (!isRecord(items)) return [];
  const charts: FcChart[] = [];
  const seen = new Set<object>();
  for (const key of Object.keys(items)) {
    let chart: FcChart | null = null;
    try {
      chart = asChart(items[key]);
    } catch {
      chart = null;
    }
    if (chart && !seen.has(chart)) {
      seen.add(chart);
      charts.push(chart);
    }
  }
  return charts;
}

/**
 * The element the host rendered the chart into (its `renderAt` container). After
 * `render()` this is `options.containerElement`; before that it is whatever `renderAt`
 * resolves to, if anything. Null for a disposed chart or one without a container.
 */
export const getChartContainer: GetChartContainerFn = (chart) => {
  const instance = asChart(chart);
  if (!instance || isDisposed(instance)) return null;
  try {
    const options = isRecord(instance.options) ? instance.options : {};
    if (isHtmlElement(options.containerElement)) return options.containerElement;

    // The element FusionCharts creates sits directly inside the container.
    const inner = instance.ref;
    if (isHtmlElement(inner) && isHtmlElement(inner.parentNode)) return inner.parentNode;

    const args = isRecord(instance.args) ? instance.args : {};
    for (const candidate of [options.containerElementId, args.renderAt]) {
      if (isHtmlElement(candidate)) return candidate;
      if (typeof candidate === 'string' && candidate !== '' && typeof document !== 'undefined') {
        const found = document.getElementById(candidate);
        if (isHtmlElement(found)) return found;
      }
    }
  } catch {
    // An unreadable chart has no container as far as the SDK is concerned.
  }
  return null;
};
