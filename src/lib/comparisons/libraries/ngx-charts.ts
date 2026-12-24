import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = "https://swimlane.gitbook.io/ngx-charts";
const README = { name: "GitHub: ngx-charts README", url: "https://github.com/swimlane/ngx-charts" };
const FEATURES = { name: "ngx-charts docs: features", url: `${DOCS}/features` };
const CHANGELOG = { name: "GitHub: ngx-charts changelog", url: "https://github.com/swimlane/ngx-charts/blob/master/docs/changelog.md" };
const NPM = { name: "npm: @swimlane/ngx-charts", url: "https://www.npmjs.com/package/@swimlane/ngx-charts" };
const DEMO = { name: "ngx-charts demo", url: "https://swimlane.github.io/ngx-charts/" };
const DEMO_LIST = { name: "GitHub: ngx-charts demo chart list", url: "https://github.com/swimlane/ngx-charts/blob/master/src/app/chartTypes.ts" };
const SECURITY = { name: "GitHub: ngx-charts security policy", url: "https://github.com/swimlane/ngx-charts/security/policy" };
const CUSTOM = { name: "GitHub: ngx-charts custom charts guide", url: "https://github.com/swimlane/ngx-charts/blob/master/docs/custom-charts.md" };

export const library: LibraryEntry = {
  slug: "ngx-charts",
  name: "ngx-charts",
  tagline: "Swimlane's SVG charts for Angular",
  kind: "open",
  website: "https://swimlane.github.io/ngx-charts/",
  repo: "https://github.com/swimlane/ngx-charts",
  logo: "/brand/libraries/ngx-charts.webp",
  intro:
    "We compare FusionCharts with ngx-charts. Although ngx-charts is open source and FusionCharts is commercial, both draw SVG charts that fit naturally into Angular apps, and they differ in ways that matter when you choose. ngx-charts feels native in Angular, since Angular renders each chart, while FusionCharts works across frameworks and adds ready-made maps.",
  packages: { npm: ["@swimlane/ngx-charts"], github: "swimlane/ngx-charts" },
  changelog: "https://github.com/swimlane/ngx-charts/blob/master/docs/changelog.md",
  facts: {
    licence: {
      value: "MIT",
      sources: [{ name: "GitHub: ngx-charts license", url: "https://github.com/swimlane/ngx-charts/blob/master/LICENSE" }, NPM],
    },
    cost: {
      value: "Free",
      note: "The MIT license allows commercial use at no cost.",
      sources: [{ name: "ngx-charts docs: license", url: `${DOCS}/license` }],
    },
    support: {
      value: "Community on GitHub",
      note: "Questions go to GitHub issues, and the README links a Gitter chat room.",
      sources: [README, { name: "GitHub: ngx-charts issues", url: "https://github.com/swimlane/ngx-charts/issues" }],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Swimlane shares it as a free, MIT-licensed project, with help from the community.",
      sources: [README, { name: "GitHub: ngx-charts license", url: "https://github.com/swimlane/ngx-charts/blob/master/LICENSE" }],
    },
    securityFixes: {
      value: "Published policy, newest major patched",
      note: "Reports go to a Swimlane security email, which promises a reply within 72 hours.",
      sources: [SECURITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its demo app and custom charts guide help teams build on it themselves.",
      sources: [DEMO, CUSTOM],
    },
    rendering: {
      value: "SVG",
      note: "Angular renders the SVG elements, and d3 supplies the math and scales.",
      sources: [README, { name: "ngx-charts docs: introduction", url: DOCS }],
    },
    chartTypes: {
      value: "25 in its demo app",
      note: "The count includes variants such as grouped and stacked bars, beside gauges and a Sankey chart.",
      sources: [DEMO, DEMO_LIST],
    },
    maps: {
      value: "Not included",
      note: "Its list of chart types has no map.",
      sources: [README, FEATURES],
    },
    stock: {
      value: "Not included",
      note: "Line and area charts offer a timeline filter, but there is no candlestick chart.",
      sources: [{ name: "ngx-charts docs: line chart", url: `${DOCS}/examples/line-area-charts/line-chart` }, DEMO_LIST],
    },
    gantt: {
      value: "Not included",
      note: "Its list of chart types has no Gantt chart.",
      sources: [README, FEATURES],
    },
    gauges: {
      value: "Built in, radial and linear",
      note: "A percent gauge joins them in its demo app.",
      sources: [
        { name: "ngx-charts docs: gauge chart", url: `${DOCS}/examples/gauge-chart` },
        { name: "ngx-charts docs: linear gauge chart", url: `${DOCS}/examples/linear-gauge-chart` },
        DEMO_LIST,
      ],
    },
    frameworks: {
      value: "Angular (built for it)",
      note: "Each major version follows Angular's own, and charts render on the server too.",
      sources: [CHANGELOG, README],
    },
    typescript: {
      value: "Built in",
      note: "It is written in TypeScript, and its types ship in the npm package.",
      sources: [NPM, README],
    },
    accessibility: {
      value: "ARIA labels on bars",
      note: "Each bar carries a label with its name and value, a feature added in version 10.",
      sources: [
        CHANGELOG,
        { name: "ngx-charts docs: changelog", url: `${DOCS}/changelog` },
        {
          name: "GitHub: ngx-charts bar series source",
          url: "https://github.com/swimlane/ngx-charts/blob/master/projects/swimlane/ngx-charts/src/lib/bar-chart/series-vertical.component.ts",
        },
      ],
    },
    export: {
      value: "Not built in",
      note: "An open request on GitHub asks for chart export.",
      sources: [{ name: "GitHub: ngx-charts issue 1906", url: "https://github.com/swimlane/ngx-charts/issues/1906" }, FEATURES],
    },
    since: {
      value: "2016",
      note: "It first shipped as ng2d3, and version 3.0 renamed it ngx-charts.",
      sources: [CHANGELOG, { name: "npm: ng2d3", url: "https://www.npmjs.com/package/ng2d3" }],
    },
    maker: {
      value: "Swimlane",
      note: "Swimlane, a security automation company, shares it as an open-source project.",
      sources: [README, { name: "ngx-charts docs: credits", url: `${DOCS}/contributing/credits` }],
    },
    largeData: {
      value: "Not documented",
      note: "Its features page lists real-time data support, and animations can be switched off.",
      sources: [FEATURES, README],
    },
    size: {
      value: "304 KB min+gzip",
      note: "The whole @swimlane/ngx-charts 25.0.4 package, measured by bundlejs.",
      sources: [{ name: "bundlejs: @swimlane/ngx-charts size", url: "https://bundlejs.com/?q=@swimlane/ngx-charts" }, NPM],
    },
    hosting: {
      value: "Fully self-hosted",
      note: "It installs from npm, and Angular renders it inside your own app.",
      sources: [NPM, README],
    },
  },
  strengths: [
    "Angular does all the rendering, so charts work with ahead-of-time builds and server-side rendering.",
    "Ready-made gauges and number cards suit dashboard summaries.",
    "Every style can be customized through CSS.",
    "New major versions keep pace with new Angular releases.",
  ],
  fusionFits: [
    "FusionCharts includes ready-made maps and Gantt charts, which ngx-charts doesn't offer.",
    "FusionCharts has built-in export to PDF and spreadsheets.",
    "Teams that also build in React or Vue can use FusionCharts' official wrappers there too.",
  ],
  checked: "2026-12-24",
};
