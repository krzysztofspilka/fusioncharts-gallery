import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "apexcharts",
  name: "ApexCharts",
  tagline: "Interactive SVG charts for the web",
  website: "https://apexcharts.com/",
  repo: "https://github.com/apexcharts/apexcharts.js",
  summary:
    "ApexCharts is a JavaScript charting library that draws interactive charts in SVG. It is free for organizations under $2 million in annual revenue and needs a paid plan above that. Its makers also offer companion libraries, such as ApexGantt and ApexStock, under the same license key.",
  facts: {
    licence: {
      value: "Community or Commercial license",
      note: "Version 5.0 and earlier were MIT-licensed; later releases use this dual license.",
      sources: [
        { name: "GitHub: ApexCharts license", url: "https://github.com/apexcharts/apexcharts.js/blob/main/LICENSE.md" },
        { name: "npm: apexcharts", url: "https://www.npmjs.com/package/apexcharts" },
      ],
    },
    cost: {
      value: "Free under $2M revenue, else paid",
      note: "Above that, a paid plan is needed. Its makers say the free threshold drops to $1M after January 31, 2027.",
      sources: [
        { name: "ApexCharts: pricing", url: "https://apexcharts.com/pricing/" },
        { name: "GitHub: ApexCharts license", url: "https://github.com/apexcharts/apexcharts.js/blob/main/LICENSE.md" },
      ],
    },
    rendering: {
      value: "SVG; Canvas for dense series",
      note: "With the auto renderer, the series layer moves to Canvas above a point threshold while axes and tooltips stay SVG.",
      sources: [
        { name: "GitHub: ApexCharts README", url: "https://github.com/apexcharts/apexcharts.js" },
        { name: "ApexCharts docs: accessibility", url: "https://apexcharts.com/docs/accessibility/" },
      ],
    },
    chartTypes: {
      value: "20+",
      note: "As listed on its home page; its README counts 18+ in the default bundle, with more one import away.",
      sources: [
        { name: "ApexCharts: home page", url: "https://apexcharts.com/" },
        { name: "GitHub: ApexCharts README", url: "https://github.com/apexcharts/apexcharts.js" },
      ],
    },
    maps: {
      value: "Separate product (ApexMaps)",
      note: "ApexMaps is in every plan, the free Community plan included; its advanced features need Premium.",
      sources: [
        { name: "ApexCharts: ApexMaps", url: "https://apexcharts.com/apexmaps/" },
        { name: "ApexCharts: pricing", url: "https://apexcharts.com/pricing/" },
      ],
    },
    stock: {
      value: "Separate product (ApexStock)",
      note: "ApexStock needs the Premium plan; core ApexCharts draws candlestick charts.",
      sources: [
        { name: "ApexCharts: ApexStock", url: "https://apexcharts.com/apexstock/" },
        { name: "ApexCharts: pricing", url: "https://apexcharts.com/pricing/" },
      ],
    },
    gantt: {
      value: "Separate product (ApexGantt)",
      note: "ApexGantt needs the Premium plan; core ApexCharts draws timeline charts.",
      sources: [
        { name: "ApexCharts: ApexGantt", url: "https://apexcharts.com/apexgantt/" },
        { name: "ApexCharts: pricing", url: "https://apexcharts.com/pricing/" },
      ],
    },
    gauges: {
      value: "Built in (radial bar gauge)",
      note: "The gauge is drawn as a radial bar.",
      sources: [{ name: "ApexCharts docs: installation", url: "https://apexcharts.com/docs/installation/" }],
    },
    frameworks: {
      value: "React, Vue and Angular",
      note: "Its installation docs list one official wrapper for each.",
      sources: [
        { name: "ApexCharts docs: installation", url: "https://apexcharts.com/docs/installation/" },
        { name: "npm: react-apexcharts", url: "https://www.npmjs.com/package/react-apexcharts" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship with the package, so no @types install is needed.",
      sources: [
        { name: "GitHub: ApexCharts README", url: "https://github.com/apexcharts/apexcharts.js" },
        { name: "npm: apexcharts", url: "https://www.npmjs.com/package/apexcharts" },
      ],
    },
    accessibility: {
      value: "Keyboard navigation and ARIA built in",
      note: "Keyboard navigation is on by default, and its makers publish a VPAT conformance report.",
      sources: [{ name: "ApexCharts docs: accessibility", url: "https://apexcharts.com/docs/accessibility/" }],
    },
    export: {
      value: "SVG, PNG and CSV from the toolbar",
      note: "The toolbar menu downloads the chart as an image and its data as CSV.",
      sources: [{ name: "ApexCharts docs: toolbar", url: "https://apexcharts.com/docs/options/chart/toolbar/" }],
    },
    size: {
      value: "304 KB min+gzip",
      note: "The whole apexcharts 8.10.1 package, measured by bundlejs; it is tree-shakable, so importing only what you use can cut it.",
      sources: [
        { name: "bundlejs: apexcharts size", url: "https://bundlejs.com/?q=apexcharts" },
        { name: "GitHub: ApexCharts README", url: "https://github.com/apexcharts/apexcharts.js" },
      ],
    },
  },
  strengths: [
    "Keyboard navigation and ARIA support are built in and on by default.",
    "Its makers publish and maintain official wrappers for the main front-end frameworks.",
    "Organizations under $2 million in annual revenue can use it free, commercial use included.",
    "The built-in toolbar gives users zoom and download controls without extra code.",
  ],
  fusionFits: [
    "FusionCharts plans include Gantt charts, while ApexGantt needs the ApexCharts Premium plan.",
    "FusionCharts exports charts to PDF and their data to XLSX, which the ApexCharts toolbar does not offer.",
    "FusionCharts offers dedicated gauge types, such as angular gauges and bullet graphs.",
  ],
  checked: "2026-12-24",
};
