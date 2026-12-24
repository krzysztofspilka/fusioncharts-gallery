import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = "https://nearform.com/open-source/victory/docs";
const SITE = { name: "Nearform: Victory", url: "https://nearform.com/open-source/victory/" };
const REPO = { name: "GitHub: FormidableLabs/victory", url: "https://github.com/FormidableLabs/victory" };
const LICENSE = { name: "GitHub: Victory license", url: "https://github.com/FormidableLabs/victory/blob/main/LICENSE.txt" };
const NPM = { name: "npm: victory", url: "https://www.npmjs.com/package/victory" };
const CHART_TYPES = { name: "Victory docs: chart types", url: `${DOCS}/charts/area` };
const API_DOCS = { name: "GitHub: Victory API docs", url: "https://github.com/FormidableLabs/victory/tree/main/website/docs/api" };

export const library: LibraryEntry = {
  slug: "victory",
  name: "Victory",
  tagline: "React and React Native chart components",
  kind: "open",
  website: "https://nearform.com/open-source/victory/",
  repo: "https://github.com/FormidableLabs/victory",
  logo: "/brand/libraries/victory.webp",
  intro:
    "We compare FusionCharts with Victory. Although Victory is open source and FusionCharts is commercial, both are mature, long-running projects that work well in React, and they differ in ways that matter when you choose. Victory is known for composable charts in React and React Native, while FusionCharts is known for business dashboards and maps.",
  packages: { npm: ["victory"], github: "FormidableLabs/victory" },
  changelog: "https://github.com/FormidableLabs/victory/releases",
  facts: {
    licence: {
      value: "MIT",
      sources: [LICENSE, NPM],
    },
    cost: {
      value: "Free",
      note: "The MIT license allows commercial use at no cost.",
      sources: [LICENSE],
    },
    support: {
      value: "Community on GitHub",
      note: "Its README marks it as actively maintained and welcomes bug reports and pull requests.",
      sources: [REPO, { name: "GitHub: Victory issues", url: "https://github.com/FormidableLabs/victory/issues" }],
    },
    extendedSupport: {
      value: "No published support plan",
      sources: [SITE, REPO],
    },
    securityFixes: {
      value: "No published security policy",
      note: "Its contributing guide has maintainers update dependencies whenever a security alert comes in.",
      sources: [
        { name: "GitHub: Victory security", url: "https://github.com/FormidableLabs/victory/security" },
        { name: "GitHub: Victory contributing guide", url: "https://github.com/FormidableLabs/victory/blob/main/CONTRIBUTING.md" },
      ],
    },
    consulting: {
      value: "Services through Nearform",
      note: "The Victory site invites teams to contact Nearform, which leads the project, about its services.",
      sources: [SITE, { name: "Nearform: open source", url: "https://nearform.com/open-source/" }],
    },
    rendering: {
      value: "SVG",
      note: "Charts render into responsive SVG containers.",
      sources: [{ name: "Victory docs: containers", url: `${DOCS}/guides/containers` }],
    },
    chartTypes: {
      value: "10 chart types in its docs",
      note: "The types compose freely, and a polar guide puts them on circular axes.",
      sources: [CHART_TYPES, { name: "Victory docs: polar charts", url: `${DOCS}/guides/polar-charts` }],
    },
    maps: {
      value: "Not included",
      note: "Its chart types and API docs list no map component.",
      sources: [CHART_TYPES, API_DOCS],
    },
    stock: {
      value: "Candlesticks, no stock module",
      note: "VictoryCandlestick draws price data, and a brush container can add a mini-map for zooming.",
      sources: [
        { name: "Victory docs: candlestick", url: `${DOCS}/charts/candlestick` },
        { name: "Victory docs: pan and zoom", url: `${DOCS}/guides/pan-and-zoom` },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its chart types list no Gantt chart.",
      sources: [CHART_TYPES, API_DOCS],
    },
    gauges: {
      value: "Not included",
      note: "One of its examples builds a circular progress bar from a pie chart.",
      sources: [CHART_TYPES, { name: "Victory docs: polar progress bar example", url: `${DOCS}/examples/polar-progress-bar` }],
    },
    frameworks: {
      value: "React and React Native",
      note: "Victory Native XL, a rewrite for React Native, ships as the victory-native package.",
      sources: [{ name: "Victory docs: React Native", url: `${DOCS}/introduction/native` }, REPO],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package beside its ESM and CommonJS builds.",
      sources: [NPM, { name: "GitHub: victory changelog", url: "https://github.com/FormidableLabs/victory/blob/main/packages/victory/CHANGELOG.md" }],
    },
    accessibility: {
      value: "ARIA props and keyboard focus",
      note: "Charts take descriptions and aria labels, and a tabIndex makes data points focusable.",
      sources: [
        { name: "Victory docs: accessibility", url: `${DOCS}/guides/accessibility` },
        { name: "GitHub: Victory accessibility guide", url: "https://github.com/FormidableLabs/victory/blob/main/website/docs/guides/accessibility.mdx" },
      ],
    },
    export: {
      value: "Not built in",
      note: "Its containerRef prop hands you the rendered chart, which your own code can save.",
      sources: [
        { name: "Victory docs: container props", url: `${DOCS}/api/victory-container-props` },
        { name: "GitHub: Victory issue 781", url: "https://github.com/FormidableLabs/victory/issues/781" },
      ],
    },
    since: {
      value: "2015",
      note: "Its license dates the project from 2015, and npm records its first version that July.",
      sources: [LICENSE, { name: "npm registry: victory publish dates", url: "https://registry.npmjs.org/victory" }],
    },
    maker: {
      value: "Nearform (formerly Formidable)",
      note: "Formidable created it, and Nearform acquired Formidable in 2023.",
      sources: [
        LICENSE,
        {
          name: "PR Newswire: Nearform acquires Formidable",
          url: "https://www.prnewswire.com/news-releases/nearform-acquires-formidable-to-expand-global-software-offering-301952631.html",
        },
        { name: "Nearform: Victory", url: "https://nearform.com/open-source/victory/" },
      ],
    },
    largeData: {
      value: "Zoom and downsampling guide",
      note: "Its guide draws only the visible points, sampled down, so zoomable charts stay fast.",
      sources: [
        { name: "Victory docs: zooming large data", url: `${DOCS}/guides/zoom-large-data` },
        { name: "GitHub: Victory large data guide", url: "https://github.com/FormidableLabs/victory/blob/main/website/docs/guides/zoom-large-data.mdx" },
      ],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole victory 38.2.1 package, so no size is given.",
      sources: [{ name: "bundlejs: victory size", url: "https://bundlejs.com/?q=victory" }, NPM],
    },
    hosting: {
      value: "Fully self-hosted",
      note: "It installs from npm into your app, and the MIT license lets you host every file.",
      sources: [NPM, LICENSE],
    },
  },
  strengths: [
    "Charts are built from composable React components, so they read like the rest of your JSX.",
    "Victory Native XL brings the same team's charts to iOS and Android apps built with React Native.",
    "Zoom and brush containers add rich interaction with very little code.",
    "It has been developed since 2015, with Nearform behind it.",
  ],
  fusionFits: [
    "FusionCharts includes ready-made maps and Gantt charts, which Victory doesn't offer.",
    "FusionCharts has built-in export to PDF and spreadsheets.",
    "Paid FusionCharts plans include technical support from its makers.",
  ],
  checked: "2026-12-24",
};
