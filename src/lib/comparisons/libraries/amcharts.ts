import type { LibraryEntry } from "@/lib/comparisons/types";

const README = { name: "GitHub: amCharts 5 README", url: "https://github.com/amcharts/amcharts5" };
const LICENSE = { name: "GitHub: amCharts 5 license", url: "https://github.com/amcharts/amcharts5/blob/master/LICENSE" };
const PRICING = { name: "amCharts: pricing and licenses", url: "https://www.amcharts.com/pricing/" };
const ABOUT = { name: "amCharts: about", url: "https://www.amcharts.com/about/" };
const NPM = { name: "npm: @amcharts/amcharts5", url: "https://www.npmjs.com/package/@amcharts/amcharts5" };
const CHARTS = { name: "amCharts: JavaScript charts", url: "https://www.amcharts.com/javascript-charts/" };
const EXPORTING = { name: "amCharts docs: exporting", url: "https://docs.amcharts.com/v5/concepts/exporting/" };

export const library: LibraryEntry = {
  slug: "amcharts",
  name: "amCharts 5",
  tagline: "Charts and maps, free with a logo",
  kind: "commercial",
  website: "https://www.amcharts.com/",
  repo: "https://github.com/amcharts/amcharts5",
  logo: "/brand/libraries/amcharts.webp",
  intro:
    "We compare FusionCharts with amCharts 5. Although both are commercial and both have long histories, there are differences that matter when you choose. amCharts 5 is known for its free version and its stock chart, while FusionCharts is known for its range of chart types and maps.",
  packages: { npm: ["@amcharts/amcharts5"], github: "amcharts/amcharts5" },
  changelog: "https://github.com/amcharts/amcharts5/blob/master/packages/shared/CHANGELOG.md",
  facts: {
    licence: {
      value: "Free linkware or commercial",
      note: "The free license requires the amCharts branding link on every chart.",
      sources: [LICENSE, README],
    },
    cost: {
      value: "Free with logo; paid removes it",
      note: "A paid license removes the amCharts logo and adds support.",
      sources: [PRICING, LICENSE],
    },
    support: {
      value: "amPlus help desk, GitHub for all",
      note: "SaaS and OEM licenses include amPlus, and anyone can report bugs by email or on GitHub.",
      sources: [
        { name: "amCharts: getting support", url: "https://www.amcharts.com/support/support-info/get-support/" },
        { name: "amCharts: amPlus", url: "https://www.amcharts.com/amplus/" },
        README,
      ],
    },
    extendedSupport: {
      value: "More support hours on OEM licenses",
      note: "Yearly support hours grow from 12 on Basic and SaaS to 90 on Extended OEM.",
      sources: [
        { name: "amCharts: support guidelines", url: "https://www.amcharts.com/support/support-guidelines/" },
        { name: "amCharts: software support agreement", url: "https://www.amcharts.com/licenses/support-20240401/" },
      ],
    },
    securityFixes: {
      value: "Published policy, fixes in new releases",
      note: "Serious issues get their own patch release, and the fixing release's changelog has a Security line.",
      sources: [
        { name: "amCharts: report a vulnerability", url: "https://www.amcharts.com/report-vulnerability/" },
        { name: "GitHub: amCharts 5 security policy", url: "https://github.com/amcharts/amcharts5/blob/master/SECURITY.md" },
      ],
    },
    consulting: {
      value: "Pro Services: custom development",
      note: "The team that writes amCharts builds custom chart types and dashboards to a fixed-price quote.",
      sources: [{ name: "amCharts: Pro Services", url: "https://www.amcharts.com/pro-services/" }],
    },
    rendering: {
      value: "Canvas or SVG",
      note: "Charts draw on Canvas by default, and the SVG renderer is an option.",
      sources: [README, CHARTS],
    },
    chartTypes: {
      value: "60+",
      note: "As listed on its website.",
      sources: [CHARTS, PRICING],
    },
    maps: {
      value: "In the package; licensed separately",
      note: "Map files come in the @amcharts/amcharts5-geodata package, and Maps is sold as its own license.",
      sources: [README, PRICING],
    },
    stock: {
      value: "In the package; licensed separately",
      note: "The stock chart has over 30 indicators and drawing tools, and is sold as its own license.",
      sources: [README, PRICING],
    },
    gantt: {
      value: "In the package; licensed separately",
      note: "The Gantt chart is a module of the same package, sold as its own license.",
      sources: [{ name: "amCharts docs: Gantt", url: "https://docs.amcharts.com/v5/charts/gantt/" }, PRICING],
    },
    gauges: {
      value: "Built in (radar module)",
      note: "Gauges are built from radar chart components.",
      sources: [{ name: "amCharts docs: gauge charts", url: "https://docs.amcharts.com/v5/charts/radar-chart/gauge-charts/" }, README],
    },
    frameworks: {
      value: "React, Vue, Angular and Svelte",
      note: "Its makers also publish a React Native package.",
      sources: [README, { name: "npm: @amcharts/amcharts5-react", url: "https://www.npmjs.com/package/@amcharts/amcharts5-react" }],
    },
    typescript: {
      value: "Built in",
      note: "The library is written in TypeScript, and its types need TypeScript 5.0 or later.",
      sources: [README, NPM],
    },
    accessibility: {
      value: "Keyboard and screen reader support",
      note: "Chart elements can take focus with Tab and carry text for screen readers.",
      sources: [{ name: "amCharts docs: accessibility", url: "https://docs.amcharts.com/v5/concepts/accessibility/" }, README],
    },
    export: {
      value: "PNG, JPG, SVG, PDF, CSV, XLSX built in",
      note: "The bundled exporting plugin also saves JSON and HTML, and prints.",
      sources: [EXPORTING, README],
    },
    since: {
      value: "2006",
      note: "amCharts dates its charts from 2006, and amCharts 5 came out in 2021.",
      sources: [ABOUT, { name: "npm: @amcharts/amcharts5 versions", url: "https://www.npmjs.com/package/@amcharts/amcharts5?activeTab=versions" }],
    },
    maker: {
      value: "amCharts",
      note: "A small company in Vilnius, Lithuania, started by Antanas Marcelionis.",
      sources: [ABOUT, LICENSE],
    },
    largeData: {
      value: "Canvas, with dynamic data grouping",
      note: "Its docs say grouping lets a date-based chart handle hundreds of thousands of data items.",
      sources: [{ name: "amCharts docs: date axis", url: "https://docs.amcharts.com/v5/charts/xy-chart/axes/date-axis/" }, README],
    },
    size: {
      value: "139 KB min+gzip",
      note: "The core entry, measured by bundlejs, with each chart type as a module on top.",
      sources: [{ name: "bundlejs: @amcharts/amcharts5 size", url: "https://bundlejs.com/?q=@amcharts/amcharts5" }, README],
    },
    hosting: {
      value: "Self-hosted, with in-browser export",
      note: "Its exporting plugin works in the browser and loads its PDF and Excel code only when needed.",
      sources: [README, EXPORTING],
    },
  },
  strengths: [
    "The free version is the complete library, and its only condition is a small amCharts logo.",
    "Keyboard navigation and screen reader support are built in.",
    "Its stock chart brings over 30 indicators and drawing tools.",
    "Charts draw on Canvas, or switch to SVG with one setting.",
  ],
  fusionFits: [
    "One FusionCharts plan covers its maps and Gantt charts, while amCharts licenses each as its own product.",
    "FusionCharts counts over 100 chart types, against the 60+ amCharts lists.",
  ],
  checked: "2026-12-24",
};
