import { docHref } from "@/lib/docs/outline";
import { ROUTES } from "@/lib/routes";

/**
 * The FusionTime examples of the old fusioncharts.com, at /fusiontime/examples/<name>. One that shows a kind of chart
 * goes to that chart's demo, or to the demo of the same plot. One that shows a setting or an API call goes to
 * the page of the docs about it.
 *
 * A value is a demo's slug. One that starts with "/" is an address.
 */
const docs = (slug: string) => docHref("fusionstock", slug);
const LIVE = `${ROUTES.dataSources}/live-time-series`;

export const OLD_TIME_EXAMPLES: Record<string, string> = {
  // Lines
  "line-chart-with-time-axis": "time-series",
  "dashed-line-chart": "time-series",
  "plotting-multiple-series-on-time-axis": "performance-comparison",
  "spline-plot-with-time-axis": "spline",
  "step-line-chart-with-time-axis": "stepped-line",
  "log-axis-with-timeseries": "logarithmic-price",
  "log-axis-with-different-base": "logarithmic-price",
  "plotting-missing-data": "line-with-missing-data",
  "join-missing-data": "line-with-missing-data",
  "join-missing-data-with-styled-line": "line-with-missing-data",
  "time-series-chart-with-a-million-data-points": "half-a-million-points",

  // Areas and ranges
  "area-chart-with-time-axis": "area-chart",
  "customized-area-chart": "area-chart",
  "smooth-area-chart-with-time-axis": "spline-area",
  "stacked-area-chart-with-time-axis": "stacked-area",
  "overlapping-area-chart-with-time-axis": "multi-series-area",
  "area-range-chart": "area-range",
  "column-range-chart": "column-range",

  // Columns
  "column-chart-with-time-axis": "scroll-column",
  "grouped-column-chart": "multi-series-column",
  "stacked-column-chart-with-time-axis": "stacked-column",

  // Several measures
  "plotting-two-variables-measures": "multi-panel-time-series",
  "different-plot-type-for-each-variable-measure": "multi-panel-time-series",
  "column-and-line-combination-chart-on-time-axis": "multi-panel-time-series",
  "dual-y-axis": "multi-panel-time-series",
  "variable-canvas-height": "multi-panel-time-series",

  // Prices
  "interactive-candlestick-chart": "candlestick",
  "candlestick-chart-with-y-axis-on-right": "candlestick",
  "interactive-ohlc-chart": "ohlc-chart",
  "stock-chart-with-volume": "stock-chart-with-volume",
  "annotations-on-stock-chart": "stock-events-and-levels",
  "real-time-timeseries-candlestick": "real-time-candlestick",
  "real-time-timeseries-ohlc": "real-time-candlestick",

  // Points and events marked on the chart
  "annotating-single-data-point": "time-series-with-events",
  "annotating-multiple-data-points": "time-series-with-events",
  "annotating-on-multivariate-chart": "time-series-with-events",
  "annotations-with-pin-type-data-marker": "time-series-with-events",
  "single-event-overlay": "time-series-with-events",
  "single-event-overlay-in-multivariate": "time-series-with-events",
  "full-line-single-event-overlay": "time-series-with-events",
  "date-range-event-overlay": "yield-spread-and-recessions",
  "date-range-event-overlay-in-multivariate": "yield-spread-and-recessions",
  "full-band-date-range-event-overlay": "yield-spread-and-recessions",

  // Days grouped into weeks and longer spans
  "data-binning-on-time-axis": "weekly-data-grouping",
  "weekly-binning-on-time-axis": "weekly-data-grouping",

  // Data that keeps coming
  "add-data-in-real-time": LIVE,
  "update-data-in-real-time": LIVE,
  "real-time-chart-rest-API": LIVE,

  // Settings, in the docs
  "adding-a-reference-line": docs("markers-and-zones"),
  "dashed-reference-line": docs("markers-and-zones"),
  "multiple-reference-lines-on-same-chart": docs("markers-and-zones"),
  "reference-line-in-multivariate-chart": docs("markers-and-zones"),
  "adding-a-reference-zone": docs("markers-and-zones"),
  "multiple-reference-zones-on-same-chart": docs("markers-and-zones"),
  "reference-zone-in-multivariate-chart": docs("markers-and-zones"),
  "representing-predictive-data": docs("predictions"),
  "styled-standard-range-selector": docs("time-navigator"),
  "styled-custom-range-selector": docs("time-navigator"),
  "specify-initial-time-interval": docs("time-navigator"),
  "maximum-data-bin-on-time-axis": docs("grouping"),
  "minimum-data-bin-on-time-axis": docs("grouping"),
  "time-axis-clipping-single-value": docs("axes"),
  "auto-axis-clipping": docs("axes"),
  "clipping-weekend-data": docs("axes"),
  "time-format-on-time-axis": docs("axes"),
  "time-format-in-tooltip": docs("styles"),
  "disabling-time-navigator": docs("time-navigator"),
  "time-navigator-height": docs("time-navigator"),
  "y-axis-on-right-side": docs("axes"),
  "y-axis-on-right-side-of-one-canvas": docs("axes"),
  "enabling-grid-bands": docs("styles"),
  "round-off-data-values": docs("axes"),
  "see-unformatted-data-values": docs("axes"),
  "disabling-legend": docs("styles"),
  "inititally-hidden-legend-item": docs("styles"),
  "custom-legend-position": docs("styles"),
  "cutomize-caption-subcaption-position": docs("styles"),

  // Export, events and methods, also in the docs
  "timeseries-with-export-option": docs("export"),
  "export-chart-using-api-method": docs("export"),
  "data-plot-click-mouse-event": docs("events-and-methods"),
  "data-plot-hover-mouse-event": docs("events-and-methods"),
  "selection-change-event-on-ohlc-chart": docs("events-and-methods"),
  "selection-change-event-on-stacked-column-chart": docs("events-and-methods"),
  "binning-api-methods": docs("grouping"),
  "change-plot-properties-api": docs("events-and-methods"),
  "update-chart-using-api-methods": docs("events-and-methods"),
};
