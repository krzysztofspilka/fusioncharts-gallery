import type { DatasetOptions, Lens, LensView } from "@lens/index";
import { loadFusion, loadTheme } from "@/lib/fusion";
import { chartSkin, type ChartMode } from "@/lib/skins";
import type { DecisionExample, ExampleEntry } from "./library";

/**
 * Everything here runs on demand in the browser. The Lens SDK, FusionCharts and each example's JSON are
 * fetched by import() the first time a component asks for them, so none of it is in the page's first bundle.
 */

type FusionLensApi = (typeof import("@lens/index"))["FusionLens"];

interface FcChart {
  render(): void;
  dispose(): void;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
  setChartAttribute(attributes: Record<string, string>): void;
  disposed?: boolean;
}
type FcConstructor = new (options: Record<string, unknown>) => FcChart;

interface LensKit {
  FusionLens: FusionLensApi;
  FusionCharts: FcConstructor;
}

let kit: Promise<LensKit> | null = null;

/** The Lens SDK and the site's own FusionCharts, with the module for the chart types Lens reads. */
export function loadLensKit(): Promise<LensKit> {
  kit ??= Promise.all([import("@lens/index"), loadFusion(["charts"]), loadTheme("fusion")])
    .then(([sdk, ReactFC]) => {
      // fcRoot keeps the core on the React wrapper. Lens must be given that same constructor, or it would
      // not recognise the charts the page draws with it.
      const core = (ReactFC as unknown as { fusionChartsCore?: FcConstructor }).fusionChartsCore;
      const FusionCharts = (window as unknown as { FusionCharts?: FcConstructor }).FusionCharts ?? core;
      if (!FusionCharts) throw new Error("FusionCharts did not load");
      return { FusionLens: sdk.FusionLens, FusionCharts };
    })
    .catch((error: unknown) => {
      kit = null;
      throw error;
    });
  return kit;
}

const examples = new Map<string, Promise<DecisionExample>>();

export function loadExample(entry: ExampleEntry): Promise<DecisionExample> {
  let found = examples.get(entry.id);
  if (!found) {
    found = entry.load().then((module) => module.default as DecisionExample);
    found.catch(() => examples.delete(entry.id));
    examples.set(entry.id, found);
  }
  return found;
}

/** A source on the page with Lens on it: a chart the page draws and attaches, or rows handed to explore(). */
export interface Mounted {
  view: LensView;
  /** Resolves once there is something to ask: after the chart's first draw, or at once for rows. */
  ready: Promise<void>;
  restyle(mode: ChartMode): void;
  destroy(): void;
}

type ChartSource = Extract<DecisionExample["source"], { kind: "chart" }>;
type Point = { label?: unknown; value?: unknown };
type ChartData = {
  chart?: Record<string, string>;
  data?: Point[];
  dataset?: unknown[];
  categories?: { category?: { label?: unknown }[] }[];
};

/**
 * The example's chart dressed in the site's chart skin, with its own caption and axis names. Values stay
 * in the tooltips where their labels would collide, and long category labels slant or step.
 */
function chartAttributes(source: ChartSource, mode: ChartMode, width: number): Record<string, string> {
  const data = source.dataSource as ChartData;
  const own = data.chart ?? {};
  const type = source.chartType;
  const series = Array.isArray(data.dataset) ? data.dataset.length : 1;
  const labels = Array.isArray(data.data)
    ? data.data.map((point) => String(point.label ?? ""))
    : (data.categories?.[0]?.category ?? []).map((category) => String(category.label ?? ""));
  const bars = type.includes("bar");
  const values = Array.isArray(data.data) ? data.data.map((point) => Number(point.value)) : [];
  const fractions = values.length > 0 && values.every((value) => Math.abs(value) < 1) && !own.numberSuffix;
  const crowded = bars ? width < 560 : labels.length > 0 && width / labels.length < 64;
  const showValues = series > 1 || crowded || fractions ? "0" : "1";

  const fit: Record<string, string> = {};
  if (!bars && labels.length > 0 && width > 0) {
    const longest = Math.max(...labels.map((label) => label.length)) * 7 + 10;
    const slot = (width - 70) / labels.length;
    if (slot < longest) {
      const dates = labels.every((label) => /^\d{4}-\d{2}(-\d{2})?$/.test(label) || /\d{4}$/.test(label));
      Object.assign(fit, dates ? { labelDisplay: "none", labelStep: String(Math.ceil(longest / slot)) } : { labelDisplay: "rotate", slantLabel: "1" });
    }
  }

  const attrs: Record<string, string> = {
    ...chartSkin(mode),
    ...own,
    bgAlpha: "0",
    canvasBgAlpha: "0",
    animation: "0",
    showValues,
    showLegend: series > 1 ? "1" : "0",
    captionFontSize: "14",
    captionFontBold: "1",
    subCaptionFontSize: "12",
    captionAlignment: "left",
    alignCaptionWithCanvas: "0",
    chartTopMargin: "4",
    chartBottomMargin: "16",
    ...(bars ? { canvasRightPadding: "48" } : {}),
    ...fit,
  };
  // FusionCharts fetches its Excel export module for any chart that names this setting, even as "0", from a file the
  // bundle doesn't have.
  delete attrs.exportEnabled;
  return attrs;
}

/** Tall enough on wide screens for the chat Lens docks beside the chart. */
const CHART_BOX = "fc-canvas h-[320px] sm:h-[380px] lg:h-[440px]";

/**
 * Put an example on the page with Lens on it. A chart example is drawn with FusionCharts as a host app would,
 * then handed to lens.attach; a rows example goes to lens.explore. destroy() takes Lens off first, then the
 * chart, and empties the slot.
 */
export function mountExample(lens: Lens, FusionCharts: FcConstructor, example: DecisionExample, slot: HTMLElement, mode: ChartMode): Mounted {
  const dataset = example.dataset as DatasetOptions | undefined;
  const box = document.createElement("div");
  slot.replaceChildren(box);

  if (example.source.kind === "rows") {
    const view = lens.explore(box, example.source.rows, dataset);
    return {
      view,
      ready: Promise.resolve(),
      restyle() {},
      destroy() {
        view.destroy();
        slot.replaceChildren();
      },
    };
  }

  const source = example.source;
  box.className = CHART_BOX;
  const chart = new FusionCharts({
    type: source.chartType,
    renderAt: box,
    width: "100%",
    height: "100%",
    dataFormat: "json",
    containerBackgroundOpacity: "0",
    dataSource: { ...source.dataSource, chart: chartAttributes(source, mode, box.clientWidth) },
  });
  const ready = new Promise<void>((resolve) => {
    const done = () => {
      chart.removeEventListener("renderComplete", done);
      resolve();
    };
    chart.addEventListener("renderComplete", done);
  });
  chart.render();
  const view = lens.attach(chart, dataset);
  return {
    view,
    ready,
    restyle(next) {
      if (!chart.disposed) chart.setChartAttribute(chartAttributes(source, next, box.clientWidth));
    },
    destroy() {
      view.destroy();
      if (!chart.disposed) chart.dispose();
      slot.replaceChildren();
    },
  };
}

/**
 * Hand focus back after Lens moved it to the chat's question field: to the control the visitor used, or,
 * when nothing had focus, to the top of the page, so the first Tab still starts there.
 */
export function giveFocusBack(control: Element | null) {
  if (control instanceof HTMLElement && control !== document.body && control.isConnected) {
    control.focus({ preventScroll: true });
    return;
  }
  const body = document.body;
  const stated = body.getAttribute("tabindex");
  body.setAttribute("tabindex", "-1");
  body.focus({ preventScroll: true });
  if (stated === null) body.removeAttribute("tabindex");
  else body.setAttribute("tabindex", stated);
}
