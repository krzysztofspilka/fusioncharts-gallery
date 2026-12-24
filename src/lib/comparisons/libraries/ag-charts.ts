import type { Library } from "@/lib/comparisons/types";

const PRICING = { name: "AG Charts: license and pricing", url: "https://www.ag-grid.com/charts/license-pricing/" };
const EDITIONS = { name: "AG Charts docs: Community vs Enterprise", url: "https://www.ag-grid.com/charts/javascript/community-vs-enterprise/" };
const REPO = { name: "GitHub: ag-grid/ag-charts", url: "https://github.com/ag-grid/ag-charts" };
const FEATURES = { name: "AG Charts docs: key features", url: "https://www.ag-grid.com/charts/javascript/key-features/" };

export const library: Library = {
  slug: "ag-charts",
  name: "AG Charts",
  tagline: "Canvas charts from the makers of AG Grid",
  website: "https://www.ag-grid.com/charts/",
  repo: "https://github.com/ag-grid/ag-charts",
  summary:
    "AG Charts is a canvas-based charting library from the company behind AG Grid. A free MIT edition covers the core charts, and a paid Enterprise edition adds advanced chart types and features. It suits teams building data-heavy business apps, especially those already using AG Grid.",
  facts: {
    licence: {
      value: "MIT core, commercial Enterprise",
      sources: [PRICING, { name: "npm: ag-charts-enterprise", url: "https://www.npmjs.com/package/ag-charts-enterprise" }],
    },
    cost: {
      value: "Free core, paid Enterprise",
      note: "Enterprise prices appear only after you configure a license on its pricing page.",
      sources: [PRICING],
    },
    rendering: {
      value: "Canvas",
      note: "Its docs and README describe it as a canvas-based charting library.",
      sources: [{ name: "AG Charts docs: quick start", url: "https://www.ag-grid.com/charts/javascript/quick-start/" }, REPO],
    },
    chartTypes: {
      value: "30+ in Enterprise",
      note: "As its docs count them, on top of basic types such as bar and pie in the free edition.",
      sources: [EDITIONS],
    },
    maps: {
      value: "Enterprise edition",
      note: "Its docs say AG Charts does not provide map or topology files, so you supply them.",
      sources: [{ name: "AG Charts docs: maps", url: "https://www.ag-grid.com/charts/javascript/maps/" }],
    },
    stock: {
      value: "Enterprise edition",
      note: "Financial Charts add candlestick and OHLC views with drawing tools.",
      sources: [{ name: "AG Charts docs: financial charts", url: "https://www.ag-grid.com/charts/javascript/financial-charts/" }, PRICING],
    },
    gantt: {
      value: "Not included",
      note: "Its docs list no gantt series, and AG Grid's FAQ points to a partner, Bryntum Gantt.",
      sources: [FEATURES, { name: "AG Grid: FAQ", url: "https://www.ag-grid.com/" }],
    },
    gauges: {
      value: "Enterprise edition",
      note: "Radial and linear gauges need an Enterprise license.",
      sources: [{ name: "AG Charts docs: radial gauge", url: "https://www.ag-grid.com/charts/javascript/radial-gauge/" }, FEATURES],
    },
    frameworks: {
      value: "React, Angular, Vue",
      note: "Each wrapper is an npm package from AG Grid, such as ag-charts-react.",
      sources: [
        REPO,
        { name: "AG Charts docs: Vue installation", url: "https://www.ag-grid.com/charts/vue/installation/" },
        { name: "npm: ag-charts-react", url: "https://www.npmjs.com/package/ag-charts-react" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm packages.",
      sources: [{ name: "npm: ag-charts-community", url: "https://www.npmjs.com/package/ag-charts-community" }],
    },
    accessibility: {
      value: "Keyboard and screen reader support",
      note: "Its docs also publish a VPAT accessibility conformance report.",
      sources: [{ name: "AG Charts docs: accessibility", url: "https://www.ag-grid.com/charts/javascript/accessibility/" }, EDITIONS],
    },
    export: {
      value: "PNG built in",
      note: "The download API is in the free edition, while the right-click download menu needs Enterprise.",
      sources: [EDITIONS, { name: "AG Charts docs: context menu", url: "https://www.ag-grid.com/charts/javascript/context-menu/" }],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole ag-charts-community 15.0.0 package, so no size is given.",
      sources: [
        { name: "bundlejs: ag-charts-community size", url: "https://bundlejs.com/?q=ag-charts-community" },
        { name: "npm: ag-charts-community", url: "https://www.npmjs.com/package/ag-charts-community" },
      ],
    },
  },
  strengths: [
    "The free edition already handles large datasets and high-frequency updates.",
    "Keyboard navigation and screen reader support are built in, backed by a published VPAT report.",
    "It pairs with AG Grid, whose Integrated Charts run on AG Charts.",
    "Enterprise financial charts include drawing tools such as trend lines.",
  ],
  fusionFits: [
    "FusionCharts includes gantt charts, which AG Charts leaves to a partner product.",
    "FusionCharts comes with 2,000+ maps as its makers count them, while AG Charts asks you to supply map files.",
    "FusionCharts has built-in export to PDF and spreadsheets.",
  ],
  checked: "2026-12-24",
};
