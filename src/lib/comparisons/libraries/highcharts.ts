import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "highcharts",
  name: "Highcharts",
  tagline: "Commercial SVG charts from Highsoft",
  website: "https://www.highcharts.com/",
  repo: "https://github.com/highcharts/highcharts",
  summary:
    "Highcharts is a commercial JavaScript charting library from Highsoft that draws in SVG. Highcharts Core covers the common chart types, and more specialized charts come as add-on products. It suits teams that want a mature library with strong accessibility support and are ready to pay per developer seat.",
  facts: {
    licence: {
      value: "Commercial",
      note: "Personal and educational use are free under its end user license agreement.",
      sources: [
        { name: "Highcharts: end user license agreement", url: "https://shop.highcharts.com/license-eula" },
        { name: "npm: highcharts", url: "https://www.npmjs.com/package/highcharts" },
      ],
    },
    cost: {
      value: "Paid license",
      note: "Its shop sells Highcharts Core per developer seat.",
      sources: [{ name: "Highcharts: shop", url: "https://shop.highcharts.com/" }],
    },
    rendering: {
      value: "SVG; WebGL boost module",
      note: "The boost module uses WebGL to draw thousands or millions of points.",
      sources: [
        { name: "Highcharts: Highcharts Core", url: "https://www.highcharts.com/products/highcharts/" },
        { name: "Highcharts docs: boost module", url: "https://www.highcharts.com/docs/advanced-chart-features/boost-module" },
      ],
    },
    chartTypes: {
      value: "30",
      note: "Its product pages say Core provides 30 chart types; its docs have guide pages for 50 chart and series types.",
      sources: [
        { name: "Highcharts: Highcharts Gantt", url: "https://www.highcharts.com/products/gantt/" },
        { name: "Highcharts docs: chart types", url: "https://www.highcharts.com/docs/chart-and-series-types/chart-types" },
      ],
    },
    maps: {
      value: "Separate product (Highcharts Maps)",
      note: "A paid add-on to Core, with a collection of hundreds of maps.",
      sources: [
        { name: "Highcharts: Highcharts Maps", url: "https://www.highcharts.com/products/maps/" },
        { name: "Highcharts: shop", url: "https://shop.highcharts.com/" },
      ],
    },
    stock: {
      value: "Separate product (Highcharts Stock)",
      note: "An add-on to Core with a navigator and over 40 technical indicators.",
      sources: [
        { name: "Highcharts: Highcharts Stock", url: "https://www.highcharts.com/products/stock/" },
        { name: "Highcharts: shop", url: "https://shop.highcharts.com/" },
      ],
    },
    gantt: {
      value: "Separate product (Highcharts Gantt)",
      note: "An add-on to Core with milestones and dependencies between tasks.",
      sources: [
        { name: "Highcharts: Highcharts Gantt", url: "https://www.highcharts.com/products/gantt/" },
        { name: "Highcharts: shop", url: "https://shop.highcharts.com/" },
      ],
    },
    gauges: {
      value: "Built in (Highcharts Core)",
      note: "Gauges and bullet charts are series types in Core; some need an extra module file.",
      sources: [
        { name: "Highcharts docs: angular gauges", url: "https://www.highcharts.com/docs/chart-and-series-types/angular-gauges" },
        { name: "Highcharts docs: bullet chart", url: "https://www.highcharts.com/docs/chart-and-series-types/bullet-chart" },
      ],
    },
    frameworks: {
      value: "React, Angular, Vue, Svelte and more",
      note: "Its official integrations also cover Flutter and Python.",
      sources: [
        { name: "Highcharts: integrations", url: "https://www.highcharts.com/integrations/all/" },
        { name: "npm: @highcharts/react", url: "https://www.npmjs.com/package/@highcharts/react" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the highcharts package.",
      sources: [
        { name: "Highcharts: TypeScript integration", url: "https://www.highcharts.com/integrations/typescript/" },
        { name: "npm: highcharts", url: "https://www.npmjs.com/package/highcharts" },
      ],
    },
    accessibility: {
      value: "Accessibility module, in every license",
      note: "Loading accessibility.js adds keyboard navigation and screen reader support.",
      sources: [{ name: "Highcharts docs: accessibility module", url: "https://www.highcharts.com/docs/accessibility/accessibility-module" }],
    },
    export: {
      value: "PNG, JPG, PDF, SVG, CSV, XLS built in",
      note: "The exporting modules save in the browser by default; PDF needs extra libraries or the export server.",
      sources: [{ name: "Highcharts docs: export module", url: "https://www.highcharts.com/docs/export-module/export-module-overview" }],
    },
    size: {
      value: "105 KB min+gzip",
      note: "The highcharts 13.1.1 main entry, measured by bundlejs; modules such as exporting load on top.",
      sources: [
        { name: "bundlejs: highcharts size", url: "https://bundlejs.com/?q=highcharts" },
        { name: "npm: highcharts", url: "https://www.npmjs.com/package/highcharts" },
      ],
    },
  },
  strengths: [
    "Its accessibility module, included in every license, adds keyboard navigation and screen reader support.",
    "Highcharts Stock brings over 40 technical indicators and a navigator for financial data.",
    "Highsoft builds and maintains official integrations for the major front-end frameworks.",
    "The WebGL boost module lets charts draw millions of points.",
  ],
  fusionFits: [
    "FusionCharts plans include its maps and Gantt charts, which Highcharts sells as add-ons to Core.",
    "FusionCharts plans cover a team of up to five or ten developers, while Highcharts prices each developer seat.",
    "FusionCharts lists over 2,000 maps, while the Highcharts map collection holds hundreds.",
  ],
  checked: "2026-12-24",
};
