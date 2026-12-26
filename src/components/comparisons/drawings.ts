import { createElement, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { withBase } from "@/lib/base-path";
import { loadFusion } from "@/lib/fusion";

/*
 * How each half of a comparison's chart gets on the page. The files in `lib/comparisons/code/` hold the code readers see, and this
 * module runs those same files, each with its library in a chunk of its own, so a page fetches only what it draws.
 */

/** A chart in its box. `show` draws it in a theme, and draws it again when the theme changes. */
export interface Drawing {
  show: (dark: boolean) => void;
  dispose: () => void;
}
export type Drawer = (box: HTMLElement) => Drawing;

/**
 * Code that draws into an element it is given. Each draw gets a fresh one, and `clear` lets go of what the last one
 * returned. `redraw` is for a library that doesn't follow the width of its box by itself.
 */
function plain<Drawn>(
  { draw }: { draw: (element: never, dark: boolean) => Drawn },
  { clear, tag = "div", redraw = false }: { clear?: (drawn: Awaited<Drawn>) => void; tag?: "div" | "canvas"; redraw?: boolean } = {},
): Drawer {
  return (box) => {
    let wipe = () => {};
    let mode = false;
    let width = 0;
    const show = (dark: boolean) => {
      wipe();
      mode = dark;
      width = box.clientWidth;
      const element = document.createElement(tag);
      if (tag === "div") element.className = "size-full";
      box.append(element);
      const drawn = Promise.resolve(draw(element as never, dark));
      wipe = () => {
        element.remove();
        void drawn.then((chart) => clear?.(chart as Awaited<Drawn>));
      };
    };
    const observer = redraw ? new ResizeObserver(() => box.clientWidth !== width && show(mode)) : undefined;
    observer?.observe(box);
    return {
      show,
      dispose: () => {
        observer?.disconnect();
        wipe();
      },
    };
  };
}

/** A React component, in a root of its own, so it runs as it would in a reader's app. */
const react =
  ({ SolarChart }: { SolarChart: ComponentType<{ dark: boolean }> }): Drawer =>
  (box) => {
    const root = createRoot(box);
    return { show: (dark) => root.render(createElement(SolarChart, { dark })), dispose: () => queueMicrotask(() => root.unmount()) };
  };

/**
 * ngx-charts needs Angular, so `scripts/comparison-demos.mjs` builds its code to one file. The file defines an element
 * that holds the component.
 */
async function ngxCharts(): Promise<Drawer> {
  const name = "ngx-solar-chart";
  if (!customElements.get(name)) {
    await new Promise((resolve, reject) => {
      const script = Object.assign(document.createElement("script"), { type: "module", src: withBase("/comparisons/ngx-charts.js"), onload: resolve, onerror: reject });
      document.head.append(script);
    });
  }
  return plain({
    draw: (box: HTMLElement, dark: boolean) => {
      const chart = document.createElement(name);
      chart.toggleAttribute("dark", dark);
      box.append(chart);
    },
  }, { redraw: true });
}

/** The site's loader goes first: it sets the license key and gives every chart on the page one FusionCharts. */
const fusionCharts = () => loadFusion(["charts"]);

const DRAWERS = {
  fusioncharts: async () => {
    await fusionCharts();
    return plain(await import("@/lib/comparisons/code/fusioncharts.js"), { clear: (chart) => chart.dispose() });
  },
  "fusioncharts-react": async () => {
    await fusionCharts();
    return react(await import("@/lib/comparisons/code/fusioncharts-react.jsx"));
  },
  amcharts: async () => plain(await import("@/lib/comparisons/code/amcharts.js"), { clear: (root) => root.dispose() }),
  "ag-charts": async () => plain(await import("@/lib/comparisons/code/ag-charts.js"), { clear: (chart) => chart.destroy() }),
  "mui-x-charts": async () => react(await import("@/lib/comparisons/code/mui-x-charts.jsx")),
  "chart-js": async () => plain(await import("@/lib/comparisons/code/chart-js.js"), { tag: "canvas", clear: (chart) => chart.destroy() }),
  echarts: async () => plain(await import("@/lib/comparisons/code/echarts.js"), { redraw: true, clear: (chart) => chart.dispose() }),
  d3: async () => plain(await import("@/lib/comparisons/code/d3.js"), { redraw: true }),
  recharts: async () => react(await import("@/lib/comparisons/code/recharts.jsx")),
  plotly: async () => plain(await import("@/lib/comparisons/code/plotly.js")),
  "vega-lite": async () => plain(await import("@/lib/comparisons/code/vega-lite.js"), { clear: (chart) => chart.finalize() }),
  nivo: async () => react(await import("@/lib/comparisons/code/nivo.jsx")),
  visx: async () => react(await import("@/lib/comparisons/code/visx.jsx")),
  victory: async () => react(await import("@/lib/comparisons/code/victory.jsx")),
  "ngx-charts": ngxCharts,
  "antv-g2": async () => plain(await import("@/lib/comparisons/code/antv-g2.js"), { clear: (chart) => chart.destroy() }),
  bokeh: async () => plain(await import("@/lib/comparisons/code/bokeh.js")),
} satisfies Record<string, () => Promise<Drawer>>;

export type DrawerId = keyof typeof DRAWERS;

export const loadDrawer = (id: DrawerId): Promise<Drawer> => DRAWERS[id]();
