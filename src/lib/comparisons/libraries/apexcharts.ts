import type { LibraryEntry } from "@/lib/comparisons/types";

const README = { name: "GitHub: ApexCharts README", url: "https://github.com/apexcharts/apexcharts.js" };
const LICENSE = { name: "GitHub: ApexCharts license", url: "https://github.com/apexcharts/apexcharts.js/blob/main/LICENSE.md" };
const PRICING = { name: "ApexCharts: pricing", url: "https://apexcharts.com/pricing/" };
const INSTALL = { name: "ApexCharts docs: installation", url: "https://apexcharts.com/docs/installation/" };
const TOOLBAR = { name: "ApexCharts docs: toolbar", url: "https://apexcharts.com/docs/options/chart/toolbar/" };
const ABOUT = { name: "ApexCharts: about us", url: "https://apexcharts.com/about-us/" };
const NPM = { name: "npm: apexcharts", url: "https://www.npmjs.com/package/apexcharts" };
const VERSIONS = { name: "npm: apexcharts versions", url: "https://www.npmjs.com/package/apexcharts?activeTab=versions" };
const SUPPORT_TERMS = { name: "ApexCharts: support terms", url: "https://apexcharts.com/support/" };
const ESCALATION = { name: "ApexCharts: support channels and escalation", url: "https://apexcharts.com/legal/sla/" };

export const library: LibraryEntry = {
  slug: "apexcharts",
  name: "ApexCharts",
  tagline: "Interactive SVG charts for the web",
  kind: "commercial",
  website: "https://apexcharts.com/",
  repo: "https://github.com/apexcharts/apexcharts.js",
  logo: "/brand/libraries/apexcharts.webp",
  intro:
    "We compare FusionCharts with ApexCharts. Although both offer commercial licenses and both draw interactive SVG charts, there are differences that matter when you choose. ApexCharts is known for its built-in toolbar and accessible defaults, while FusionCharts is known for its gauges and maps.",
  packages: { npm: ["apexcharts"], github: "apexcharts/apexcharts.js" },
  changelog: "https://apexcharts.com/blog/releases/",
  facts: {
    licence: {
      value: "Community or Commercial license",
      note: "Versions up to 5.0 were MIT-licensed, and later releases use this dual license.",
      sources: [LICENSE, VERSIONS],
    },
    cost: {
      value: "Free for small orgs, else paid",
      note: "Organizations under the yearly revenue limit on its pricing page use it free.",
      sources: [PRICING, LICENSE],
    },
    support: {
      value: "Incident support on Pro and above",
      note: "Paid plans open tickets in a private support portal, while Community users get help on GitHub.",
      sources: [SUPPORT_TERMS, PRICING],
    },
    extendedSupport: {
      value: "Up to 20 incidents a year on OEM",
      note: "Premium includes 10 incidents a year, and custom enterprise agreements come with an account manager.",
      sources: [SUPPORT_TERMS, ESCALATION],
    },
    securityFixes: {
      value: "Published security policy",
      note: "It commits to a status update on reports within four business days, and CodeQL checks every code change.",
      sources: [{ name: "ApexCharts: security", url: "https://apexcharts.com/legal/security/" }, SUPPORT_TERMS],
    },
    consulting: {
      value: "Custom development on request",
      note: "Its sales team takes inquiries for custom development or consulting, which support plans don't cover.",
      sources: [ESCALATION, SUPPORT_TERMS],
    },
    rendering: {
      value: "SVG; Canvas for dense series",
      note: "The opt-in auto renderer moves the series layer to Canvas above a point threshold, while axes and tooltips stay SVG.",
      sources: [README, INSTALL],
    },
    chartTypes: {
      value: "20+",
      note: "As its home page counts them, and its README counts 18+ in the default bundle.",
      sources: [{ name: "ApexCharts: home page", url: "https://apexcharts.com/" }, README],
    },
    maps: {
      value: "Separate product (ApexMaps)",
      note: "ApexMaps is in every plan, the free one included, and its advanced features need Premium.",
      sources: [{ name: "ApexCharts: ApexMaps", url: "https://apexcharts.com/apexmaps/" }, PRICING],
    },
    stock: {
      value: "Separate product (ApexStock)",
      note: "ApexStock needs the Premium plan, and core ApexCharts draws candlestick charts.",
      sources: [{ name: "ApexCharts: ApexStock", url: "https://apexcharts.com/apexstock/" }, PRICING],
    },
    gantt: {
      value: "Separate product (ApexGantt)",
      note: "ApexGantt needs the Premium plan, and core ApexCharts draws timeline charts.",
      sources: [{ name: "ApexCharts: ApexGantt", url: "https://apexcharts.com/apexgantt/" }, PRICING],
    },
    gauges: {
      value: "Built in (radial bar gauge)",
      note: "The gauge is drawn as a radial bar.",
      sources: [INSTALL],
    },
    frameworks: {
      value: "React, Vue and Angular",
      note: "Its installation docs list one official wrapper for each.",
      sources: [INSTALL, { name: "npm: react-apexcharts", url: "https://www.npmjs.com/package/react-apexcharts" }],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship with the package, so no @types install is needed.",
      sources: [README, NPM],
    },
    accessibility: {
      value: "Keyboard navigation and ARIA built in",
      note: "Keyboard navigation is on by default, and its makers publish a VPAT conformance report.",
      sources: [{ name: "ApexCharts docs: accessibility", url: "https://apexcharts.com/docs/accessibility/" }],
    },
    export: {
      value: "SVG, PNG and CSV from the toolbar",
      note: "The toolbar menu downloads the chart as an image and its data as CSV.",
      sources: [TOOLBAR],
    },
    since: {
      value: "2018",
      note: "It was released in July 2018 as an open-source project.",
      sources: [ABOUT, VERSIONS],
    },
    maker: {
      value: "ApexCharts, founded by Juned Chhipa",
      note: "Juned Chhipa founded the project and leads it, with help from over 100 contributors.",
      sources: [ABOUT, README],
    },
    largeData: {
      value: "Opt-in Canvas for dense series",
      note: "Its README says the auto renderer handles hundreds of thousands of points with the same config.",
      sources: [README, INSTALL],
    },
    size: {
      value: "304 KB min+gzip",
      note: "The whole package, measured by bundlejs, and importing only what you use can cut it.",
      sources: [{ name: "bundlejs: apexcharts size", url: "https://bundlejs.com/?q=apexcharts" }, README],
    },
    hosting: {
      value: "Self-hosted, with in-browser export",
      note: "The toolbar saves images and CSV in the browser, and server-side rendering runs in Node.js.",
      sources: [TOOLBAR, README],
    },
  },
  strengths: [
    "Keyboard navigation and ARIA support are built in and on by default.",
    "Its makers publish and maintain official wrappers for the main front-end frameworks.",
    "Small organizations can use it free, commercial use included.",
    "The built-in toolbar gives users zoom and download controls without extra code.",
  ],
  fusionFits: [
    "FusionCharts plans include Gantt charts, while ApexGantt needs the ApexCharts Premium plan.",
    "FusionCharts exports charts to PDF and their data to XLSX, right from the chart menu.",
    "FusionCharts offers dedicated gauge types, such as angular gauges and bullet graphs.",
  ],
  checked: "2026-12-24",
};
