/**
 * FusionCharts adapter: the only module that touches FusionCharts.
 *
 *   readChart          a supported host chart as flat rows, locators, hints and a visibility verdict
 *   watchCharts        existing and future charts: render, change, dispose
 *   getChartContainer  the element a chart is rendered into
 *   buildOwnedChart    the FusionCharts constructor argument for a Lens-owned line or bar
 *   renderOwnedChart   draws it with the host's constructor, or resolves null
 *
 * Also exported for the SDK, outside the contract in src/types.ts:
 *   chartTypeOf           a chart's type alias in lower case, "" when unreadable; never throws
 *   isSupportedChartType  whether readChart supports that alias
 *   readingFingerprint    what a reading establishes, comparable, so a change that leaves
 *                         the rows, visibility and field hints alone starts no new revision
 *
 * The host passes its FusionCharts constructor in; nothing here imports the library.
 */
export { chartTypeOf, isSupportedChartType, readChart } from './read';
export { readingFingerprint } from './fingerprint';
export { getChartContainer, watchCharts } from './watch';
export { buildOwnedChart, renderOwnedChart } from './owned';
export type { FcChart, FcChartApi, FcConstructor, FcDataset, FcEvent, FcListener } from './fc-types';
