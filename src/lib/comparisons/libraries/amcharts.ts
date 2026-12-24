import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "amcharts",
  name: "amCharts 5",
  tagline: "Charts and maps, free with a logo",
  website: "https://www.amcharts.com/",
  repo: "https://github.com/amcharts/amcharts5",
  summary:
    "amCharts 5 is a JavaScript charting library, written in TypeScript, that draws on Canvas or SVG. The free version is complete but shows a small amCharts logo, and a paid license removes it. It suits teams that want many chart types and accept the logo, or that will license each product they use.",
  facts: {
    licence: {
      value: "Free linkware or commercial",
      note: "The free license requires the amCharts branding link on every chart.",
      sources: [
        { name: "GitHub: amCharts 5 license", url: "https://github.com/amcharts/amcharts5/blob/master/LICENSE" },
        { name: "npm: @amcharts/amcharts5", url: "https://www.npmjs.com/package/@amcharts/amcharts5" },
      ],
    },
    cost: {
      value: "Free with logo; paid removes it",
      note: "A paid license removes the amCharts logo. Prices are on its online store.",
      sources: [
        { name: "amCharts: home page", url: "https://www.amcharts.com/" },
        { name: "amCharts: online store", url: "https://www.amcharts.com/online-store/" },
      ],
    },
    rendering: {
      value: "Canvas or SVG",
      note: "Charts draw on Canvas by default, and the SVG renderer is an option.",
      sources: [{ name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" }],
    },
    chartTypes: {
      value: "60+",
      note: "As listed on its website.",
      sources: [{ name: "amCharts: JavaScript charts", url: "https://www.amcharts.com/javascript-charts/" }],
    },
    maps: {
      value: "In the package; licensed separately",
      note: "Map files come in the @amcharts/amcharts5-geodata package, and Maps is sold as its own license.",
      sources: [
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
        { name: "amCharts: online store", url: "https://www.amcharts.com/online-store/" },
      ],
    },
    stock: {
      value: "In the package; licensed separately",
      note: "The stock chart has over 30 indicators and drawing tools, and is sold as its own license.",
      sources: [
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
        { name: "amCharts: online store", url: "https://www.amcharts.com/online-store/" },
      ],
    },
    gantt: {
      value: "In the package; licensed separately",
      note: "The Gantt chart is a module of the same package, sold as its own license.",
      sources: [
        { name: "amCharts docs: Gantt", url: "https://docs.amcharts.com/v5/charts/gantt/" },
        { name: "amCharts: online store", url: "https://www.amcharts.com/online-store/" },
      ],
    },
    gauges: {
      value: "Built in (radar module)",
      note: "Gauges are built from radar chart components.",
      sources: [{ name: "amCharts docs: gauge charts", url: "https://docs.amcharts.com/v5/charts/radar-chart/gauge-charts/" }],
    },
    frameworks: {
      value: "React, Vue, Angular and Svelte",
      note: "Its makers also publish a React Native package.",
      sources: [
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
        { name: "npm: @amcharts/amcharts5-react", url: "https://www.npmjs.com/package/@amcharts/amcharts5-react" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "The library is written in TypeScript, and its types need TypeScript 5.0 or later.",
      sources: [
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
        { name: "npm: @amcharts/amcharts5", url: "https://www.npmjs.com/package/@amcharts/amcharts5" },
      ],
    },
    accessibility: {
      value: "Keyboard and screen reader support",
      note: "Chart elements can take focus with Tab and carry text for screen readers.",
      sources: [{ name: "amCharts docs: accessibility", url: "https://docs.amcharts.com/v5/concepts/accessibility/" }],
    },
    export: {
      value: "PNG, JPG, SVG, PDF, CSV, XLSX built in",
      note: "The bundled exporting plugin also saves JSON and HTML, and prints.",
      sources: [
        { name: "amCharts docs: exporting", url: "https://docs.amcharts.com/v5/concepts/exporting/" },
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
      ],
    },
    size: {
      value: "139 KB min+gzip",
      note: "The core @amcharts/amcharts5 5.26.0 entry, measured by bundlejs; each chart type is a separate module on top.",
      sources: [
        { name: "bundlejs: @amcharts/amcharts5 size", url: "https://bundlejs.com/?q=@amcharts/amcharts5" },
        { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" },
      ],
    },
  },
  strengths: [
    "The free version has full functionality, and its only condition is a small amCharts logo.",
    "Keyboard navigation and screen reader support are built in.",
    "Its stock chart brings over 30 indicators and drawing tools.",
    "Charts draw on Canvas, or switch to SVG with one setting.",
  ],
  fusionFits: [
    "One FusionCharts plan covers its maps and Gantt charts, while amCharts licenses each as a separate product.",
    "FusionCharts plans cover a team of up to five or ten developers, while amCharts prices each developer seat.",
  ],
  checked: "2026-12-24",
};
