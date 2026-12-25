import { timeSeriesLook, type ChartTheme } from "./chart-theme";

export interface Selected {
  /** The area's id, on a map. */
  id?: string;
  label: string;
  /** The plot's place in the data, on a chart. */
  index: number;
}

export interface Source {
  chart?: Record<string, unknown>;
  /** Rows and columns for a time series, which FusionCharts turns into a table of its own. */
  table?: { schema: { name: string; type: string; format?: string }[]; rows: (string | number)[][] };
  yAxis?: Record<string, unknown>[];
  /** The series of a chart that has several. */
  dataset?: Record<string, unknown>[];
  [part: string]: unknown;
}

interface Drawn {
  render: () => void;
  dispose: () => void;
  setChartData: (source: unknown, format: "json") => void;
}
interface Core {
  new (options: Record<string, unknown>): Drawn;
  DataStore: new () => { createDataTable: (rows: unknown, schema: unknown) => unknown };
}

let library: Promise<Core> | undefined;
const maps = new Map<string, Promise<void>>();

/** Bundlers wrap these CommonJS packages in one `default` or in two. */
function unwrap<T>(module: { default: unknown }): T {
  const inner = module.default as { default?: T };
  return inner.default ?? (inner as T);
}

/** FusionCharts needs a browser, so it loads after the page does. That keeps this file safe on a server too. */
function loadLibrary() {
  library ??= Promise.all([
    import("fusioncharts"),
    import("fusioncharts/fusioncharts.charts"),
    import("fusioncharts/fusioncharts.powercharts"),
    import("fusioncharts/fusioncharts.widgets"),
    import("fusioncharts/fusioncharts.maps"),
    import("fusioncharts/fusioncharts.timeseries"),
    import("fusioncharts/themes/fusioncharts.theme.fusion"),
  ]).then(([fusion, ...modules]) => {
    const core = unwrap<Core>(fusion);
    for (const module of modules) unwrap<(core: Core) => void>(module)(core);
    return core;
  });
  return library;
}

/** A map's shapes come from the FusionCharts CDN, one small file per map. */
function loadMap(name: string, core: Core) {
  let map = maps.get(name);
  if (!map) {
    map = new Promise((resolve, reject) => {
      Object.assign(window, { FusionCharts: core });
      const script = document.createElement("script");
      script.src = `https://cdn.fusioncharts.com/fusioncharts/latest/maps/fusioncharts.${name}.js`;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`The map "${name}" did not load`));
      document.head.append(script);
    });
    maps.set(name, map);
  }
  return map;
}

function toDataSource(core: Core, settings: string) {
  const { table, ...source } = JSON.parse(settings) as Source;
  return table ? { ...source, data: new core.DataStore().createDataTable(table.rows, table.schema) } : source;
}

/** A chart's own settings on top of the page's theme, as text, so the same settings twice draw once. */
export function chartSettings(type: string, theme: ChartTheme, source: Source): string {
  if (type !== "timeseries") {
    // A line's markers, and its dot in the legend, take the color of the line.
    const colors = theme.paletteColors.split(",");
    const dataset = source.dataset?.map((series, i) => ({ anchorBgColor: series.color ?? colors[i % colors.length], ...series }));
    return JSON.stringify({ ...source, dataset, chart: { ...theme, ...source.chart } });
  }
  const { axis, ...look } = timeSeriesLook(theme);
  return JSON.stringify({ ...look, xAxis: { style: axis }, ...source, chart: { ...theme, ...look.chart, ...source.chart }, yAxis: source.yAxis?.map((own) => ({ style: axis, ...own })) });
}

/** Draws a chart in a box once it has settings, and keeps it up to date until it is disposed. */
export function drawChart(box: HTMLElement, type: string, onSelect: (item: Selected) => void) {
  let core: Core | undefined;
  let chart: Drawn | undefined;
  let wanted = "";
  let shown = "";
  let gone = false;

  const show = () => {
    if (!core || gone || wanted === shown) return;
    shown = wanted;
    const dataSource = toDataSource(core, wanted);
    if (chart) return chart.setChartData(dataSource, "json");
    chart = new core({
      type,
      renderAt: box,
      width: "100%",
      height: "100%",
      dataFormat: "json",
      dataSource,
      events: {
        // The drawing sits on a white sheet. Take it away, so the card shows through at the edges.
        renderComplete: () => box.querySelector("svg")?.style.removeProperty("background-color"),
        dataPlotClick: (_: unknown, plot: { categoryLabel?: string; dataIndex?: number }) => onSelect({ label: String(plot.categoryLabel ?? ""), index: plot.dataIndex ?? 0 }),
        entityClick: (_: unknown, area: { id?: string; label?: string }) => onSelect({ id: area.id, label: String(area.label ?? ""), index: 0 }),
      },
    });
    chart.render();
  };

  loadLibrary()
    .then(async (loaded) => {
      if (type.startsWith("maps/")) await loadMap(type.slice(5), loaded);
      core = loaded;
      show();
    })
    .catch(() => {
      if (!gone) box.textContent = "The chart did not load";
    });

  return {
    update(settings: string) {
      wanted = settings;
      show();
    },
    dispose() {
      gone = true;
      chart?.dispose();
    },
  };
}
