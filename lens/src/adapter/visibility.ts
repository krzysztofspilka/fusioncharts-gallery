/**
 * Which series a viewer can currently see.
 *
 * FusionCharts does not write a legend toggle back into the chart's JSON (checked in
 * 4.2.3), so the JSON alone only gives the starting state. Three sources are used, most
 * direct first:
 *
 *   1. The rendered chart's own series components: `getState("visible")` is the flag
 *      FusionCharts draws from. Internal, so every access is guarded and any surprise
 *      means "not available".
 *   2. Legend clicks observed by `watchCharts`, kept in a WeakMap keyed by the chart.
 *      Only trusted while a watcher has seen every click since the series were last
 *      configured.
 *   3. The JSON attributes `visible` and `initiallyHidden`, which FusionCharts applies
 *      whenever it configures the series.
 *
 * When none of them proves the current state, the verdict is "unknown": the caller
 * disables the affected tools instead of calculating from a guess.
 */
import type { FcChart, FcChartApi, FcDataset } from './fc-types';
import { hasDrawn, isObjectLike } from './fc-types';
import { attr, pluckNumber } from './json';

/** What the JSON says about one series. */
export interface SeriesFacts {
  /** `seriesname` as written, for a staleness check against the rendered series. */
  rawName: unknown;
  /** Visibility FusionCharts applies when it configures the series. */
  startsVisible: boolean;
  /** True when the series has a legend entry a viewer could click. */
  inLegend: boolean;
}

export function seriesFacts(dataset: unknown, chartAttributes: unknown, lineFamily: boolean): SeriesFacts {
  const rawName = attr(dataset, 'seriesname');
  // pluckNumber(visible, !Number(initiallyhidden), 1) === 1, as in the series' parseAttributes.
  let startsVisible =
    pluckNumber(attr(dataset, 'visible'), !Number(attr(dataset, 'initiallyhidden')), 1) === 1;
  if (lineFamily) {
    // Line series are also hidden when their line is switched off.
    const drawLine = pluckNumber(attr(dataset, 'drawline'), attr(chartAttributes, 'drawlines'), 1);
    startsVisible = startsVisible && Boolean(drawLine);
  }
  const inLegend = Boolean(pluckNumber(attr(dataset, 'includeinlegend'), rawName ? 1 : 0));
  return { rawName, startsVisible, inLegend };
}

/** True when a viewer could change series visibility by clicking the legend. */
export function legendCanToggle(chartAttributes: unknown, series: readonly SeriesFacts[]): boolean {
  if (pluckNumber(attr(chartAttributes, 'showlegend'), 1) === 0) return false;
  if (pluckNumber(attr(chartAttributes, 'interactivelegend'), 1) === 0) return false;
  return series.some((entry) => entry.inLegend);
}

// ─── Watcher bookkeeping ─────────────────────────────────────────────────────

/**
 * One per FusionCharts constructor. `epoch` moves on when the last watcher stops, which
 * retires every legend state recorded while it was watching: clicks made afterwards
 * would be missed.
 */
export interface WatchScope {
  active: number;
  epoch: number;
}

const watchScopes = new WeakMap<object, WatchScope>();

export function enterWatchScope(constructor: object): WatchScope {
  let scope = watchScopes.get(constructor);
  if (!scope) {
    scope = { active: 0, epoch: 0 };
    watchScopes.set(constructor, scope);
  }
  scope.active += 1;
  return scope;
}

export function leaveWatchScope(scope: WatchScope): void {
  scope.active -= 1;
  if (scope.active <= 0) {
    scope.active = 0;
    scope.epoch += 1;
  }
}

interface LegendState {
  scope: WatchScope;
  epoch: number;
  /** Every legend click since the series were last configured has been observed. */
  anchored: boolean;
  /** Visibility set by observed clicks, by series index. */
  overrides: Map<number, boolean>;
  /** A click could not be interpreted, so the overrides no longer prove anything. */
  uncertain: boolean;
  /**
   * Data or type changed and the redraw has not completed. `dataUpdated` fires while the
   * series of the previous data are still in place; until the redraw (or a legend click)
   * shows otherwise, the JSON is the better witness.
   */
  awaitingRender: boolean;
  /** The last legend event applied, so two watchers do not apply one click twice. */
  lastEventId: unknown;
}

/** Keyed by chart, held weakly: a disposed chart takes its legend state with it. */
const legendStates = new WeakMap<object, LegendState>();

function currentState(chart: object): LegendState | undefined {
  const state = legendStates.get(chart);
  if (!state) return undefined;
  return state.scope.active > 0 && state.scope.epoch === state.epoch ? state : undefined;
}

/** The state a watcher keeps for this chart, created the first time the chart is seen. */
function ensureState(chart: FcChart, scope: WatchScope): LegendState {
  const existing = legendStates.get(chart);
  if (existing && existing.scope === scope && existing.epoch === scope.epoch) return existing;
  const created: LegendState = {
    scope,
    epoch: scope.epoch,
    // A chart that has not drawn yet cannot have been clicked.
    anchored: !hasDrawn(chart),
    overrides: new Map(),
    uncertain: false,
    awaitingRender: false,
    lastEventId: undefined,
  };
  legendStates.set(chart, created);
  return created;
}

export function trackChart(chart: FcChart, scope: WatchScope): void {
  ensureState(chart, scope);
}

/** New data or a new chart type: FusionCharts configures the series again from the JSON. */
export function noteReconfigured(chart: FcChart, scope: WatchScope): void {
  const state = ensureState(chart, scope);
  state.overrides.clear();
  state.uncertain = false;
  state.anchored = true;
  state.awaitingRender = true;
  state.lastEventId = undefined;
}

export function noteRendered(chart: FcChart, scope: WatchScope): void {
  ensureState(chart, scope).awaitingRender = false;
}

export function forgetChart(chart: object): void {
  legendStates.delete(chart);
}

/**
 * A `legendItemClicked` event. In 4.2.3 it fires before the series is toggled, and
 * `args.visible` is the state the series is about to take. The click is recorded only
 * when that matches a plain toggle of what this module believed; anything else marks
 * the state uncertain.
 */
export function noteLegendClick(
  chart: FcChart,
  scope: WatchScope,
  eventId: unknown,
  args: unknown,
  facts: { interactive: boolean; series: readonly SeriesFacts[] } | null,
): void {
  const state = ensureState(chart, scope);
  if (eventId !== undefined && eventId === state.lastEventId) return;
  state.lastEventId = eventId;
  // A legend that can be clicked belongs to series that have been configured: the
  // rendered chart is current again, even if its redraw has not been reported yet.
  state.awaitingRender = false;

  if (!facts) {
    state.uncertain = true;
    return;
  }
  // With interactiveLegend off the event still fires, but nothing is toggled.
  if (!facts.interactive) return;

  const index = attr(args, 'datasetindex');
  const after = attr(args, 'visible');
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= facts.series.length) {
    state.uncertain = true;
    return;
  }
  if (typeof after !== 'boolean') {
    state.uncertain = true;
    return;
  }
  const believed = state.overrides.has(index) ? state.overrides.get(index) === true : facts.series[index].startsVisible;
  if (after !== !believed) {
    state.uncertain = true;
    return;
  }
  state.overrides.set(index, after);
}

// ─── Reading the rendered chart ──────────────────────────────────────────────

/**
 * Series visibility straight from the rendered chart, by JSON series index. Null when
 * the internals are not there, do not line up with the JSON, or look stale.
 */
function liveVisibility(chart: FcChart, series: readonly SeriesFacts[]): boolean[] | null {
  try {
    const api = chart.apiInstance as FcChartApi | undefined;
    if (!isObjectLike(api) || typeof api.getDatasets !== 'function') return null;
    const datasets = api.getDatasets();
    if (!Array.isArray(datasets) || datasets.length !== series.length) return null;

    const visible: (boolean | undefined)[] = new Array(series.length).fill(undefined);
    for (const entry of datasets as FcDataset[]) {
      if (!isObjectLike(entry) || typeof entry.getJSONIndex !== 'function' || typeof entry.getState !== 'function') {
        return null;
      }
      const index = entry.getJSONIndex();
      if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= series.length) return null;
      if (visible[index] !== undefined) return null;
      const flag = entry.getState('visible');
      if (flag === undefined || flag === null) return null;
      // A different series name means the rendered series belong to older data.
      const renderedName = attr(attr(entry.config, 'jsondata'), 'seriesname');
      const expectedName = series[index].rawName;
      if (renderedName !== undefined && expectedName !== undefined && String(renderedName) !== String(expectedName)) {
        return null;
      }
      visible[index] = Boolean(flag);
    }
    return visible.every((flag) => flag !== undefined) ? (visible as boolean[]) : null;
  } catch {
    return null;
  }
}

export interface VisibilityVerdict {
  /** Parallel to the JSON series. When not proven, this is the JSON starting state. */
  visible: boolean[];
  proven: boolean;
}

export function resolveVisibility(
  chart: FcChart,
  series: readonly SeriesFacts[],
  chartAttributes: unknown,
  singleSeries: boolean,
): VisibilityVerdict {
  const starting = series.map((entry) => entry.startsVisible);
  // Single-series cartesian charts have no legend, so nothing can change after configuration.
  if (singleSeries) return { visible: starting, proven: true };

  const state = currentState(chart);
  // A data update is being drawn. The rendered series may still be those of the old
  // data, and FusionCharts configures the new ones from exactly these JSON attributes.
  if (state?.awaitingRender) return { visible: starting, proven: true };

  const live = liveVisibility(chart, series);
  if (live) return { visible: live, proven: true };

  if (!hasDrawn(chart)) return { visible: starting, proven: true };
  if (!legendCanToggle(chartAttributes, series)) return { visible: starting, proven: true };

  if (state && state.anchored && !state.uncertain) {
    return {
      visible: starting.map((flag, index) => (state.overrides.has(index) ? state.overrides.get(index) === true : flag)),
      proven: true,
    };
  }
  return { visible: starting, proven: false };
}

/** A compact form of a verdict, for noticing that it changed. */
export function fingerprint(verdict: VisibilityVerdict): string {
  return `${verdict.proven ? 'p' : 'u'}:${verdict.visible.map((flag) => (flag ? '1' : '0')).join('')}`;
}
