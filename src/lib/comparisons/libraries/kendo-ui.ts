import type { LibraryEntry } from "@/lib/comparisons/types";

const NG_CHARTS = { name: "Kendo UI for Angular docs: Charts", url: "https://www.telerik.com/kendo-angular-ui/components/charts" };
const NG_PRODUCT = { name: "Telerik: Kendo UI for Angular Charts", url: "https://www.telerik.com/kendo-angular-ui/charts" };
const REACT_CHARTS = { name: "KendoReact docs: Charts", url: "https://www.telerik.com/kendo-react-ui/components/charts" };
const PRICING = { name: "Telerik: Kendo UI pricing", url: "https://www.telerik.com/purchase/kendo-ui" };
const NG_RENDER = { name: "Kendo UI for Angular docs: rendering modes", url: "https://www.telerik.com/kendo-angular-ui/components/charts/rendering" };
const REACT_RENDER = { name: "KendoReact docs: rendering modes", url: "https://www.telerik.com/kendo-react-ui/components/charts/chart/rendering" };
const NPM_NG = { name: "npm: @progress/kendo-angular-charts", url: "https://www.npmjs.com/package/@progress/kendo-angular-charts" };
const NPM_REACT = { name: "npm: @progress/kendo-react-charts", url: "https://www.npmjs.com/package/@progress/kendo-react-charts" };
const SECURITY = {
  name: "Kendo UI for Angular docs: security",
  url: "https://www.telerik.com/kendo-angular-ui/components/security/security-information",
};
const DISCLOSURE = { name: "Progress: vulnerability reporting policy", url: "https://www.progress.com/trust-center/vulnerability-reporting-policy" };
const SERVICES = { name: "Telerik: services", url: "https://www.telerik.com/services" };

export const library: LibraryEntry = {
  slug: "kendo-ui",
  name: "Kendo UI Charts",
  tagline: "Telerik charts for Angular and React",
  kind: "commercial",
  website: "https://www.telerik.com/kendo-ui",
  logo: "/brand/libraries/kendo-ui.webp",
  intro:
    "We compare FusionCharts with Kendo UI Charts. Although both are commercial and both have been around for over a decade, there are differences that matter when you choose. Kendo UI Charts suits teams already building with Telerik's UI components, while FusionCharts specializes in charts and maps.",
  packages: { npm: ["@progress/kendo-angular-charts", "@progress/kendo-react-charts"] },
  changelog: "https://www.telerik.com/kendo-angular-ui/components/changelogs/kendo-angular-ui",
  facts: {
    licence: {
      value: "Commercial",
      note: "The open-source Kendo UI Core leaves out the charts, which need a commercial or trial license.",
      sources: [{ name: "GitHub: kendo-ui-core", url: "https://github.com/telerik/kendo-ui-core" }, REACT_CHARTS],
    },
    cost: {
      value: "Commercial license with free trial",
      note: "Licenses are per developer per year, and the 30-day trial includes technical support.",
      sources: [PRICING, NG_CHARTS],
    },
    support: {
      value: "Ticket support in every license",
      note: "The entry Lite plan includes support tickets, and the community forums are open to everyone.",
      sources: [PRICING, NG_CHARTS],
    },
    extendedSupport: {
      value: "Priority and Ultimate plans",
      note: "Priority Support promises a reply within 24 hours, and Ultimate Support adds phone and remote web help.",
      sources: [PRICING],
    },
    securityFixes: {
      value: "Fix targets set by severity",
      note: "Its docs commit to resolving critical issues within 30 days, and researchers report through a Bugcrowd program.",
      sources: [SECURITY, DISCLOSURE],
    },
    consulting: {
      value: "Consulting and custom development",
      note: "Telerik's services team offers Kendo UI consulting and instructor-led training.",
      sources: [SERVICES, NG_CHARTS],
    },
    rendering: {
      value: "SVG by default, or Canvas",
      note: "Canvas suits large dashboards and charts that refresh often.",
      sources: [NG_RENDER, REACT_RENDER],
    },
    chartTypes: {
      value: "19 on its chart list",
      note: "Its Angular product page lists 19 chart types, and the docs add a Sankey diagram.",
      sources: [NG_PRODUCT, NG_CHARTS],
    },
    maps: {
      value: "Map component, tile and GeoJSON layers",
      note: "It shows raster tiles from online providers or vector shapes you load from GeoJSON.",
      sources: [
        { name: "Kendo UI for Angular docs: Map", url: "https://www.telerik.com/kendo-angular-ui/components/map" },
        { name: "KendoReact docs: Map", url: "https://www.telerik.com/kendo-react-ui/components/map" },
      ],
    },
    stock: {
      value: "StockChart component",
      note: "It adds a navigator pane for browsing long time periods.",
      sources: [{ name: "Kendo UI for Angular docs: StockChart", url: "https://www.telerik.com/kendo-angular-ui/components/charts/stock-chart" }, NG_PRODUCT],
    },
    gantt: {
      value: "Separate Gantt component",
      note: "It shows tasks and their dependencies on a timeline, for Angular and React.",
      sources: [
        { name: "Kendo UI for Angular docs: Gantt", url: "https://www.telerik.com/kendo-angular-ui/components/gantt" },
        { name: "KendoReact docs: Gantt", url: "https://www.telerik.com/kendo-react-ui/components/gantt" },
      ],
    },
    gauges: {
      value: "Separate gauges package",
      note: "Four gauge types share one package, and the bullet chart is a chart series.",
      sources: [
        { name: "Kendo UI for Angular docs: Gauges", url: "https://www.telerik.com/kendo-angular-ui/components/gauges" },
        { name: "npm: @progress/kendo-angular-gauges", url: "https://www.npmjs.com/package/@progress/kendo-angular-gauges" },
        NG_CHARTS,
      ],
    },
    frameworks: {
      value: "Angular, React, Vue, jQuery",
      note: "Each framework gets its own native library, and the Kendo UI bundle covers all four.",
      sources: [PRICING, { name: "Kendo UI for Vue docs: Charts", url: "https://www.telerik.com/kendo-vue-ui/components/charts" }],
    },
    typescript: {
      value: "Built in",
      note: "The Angular and React packages ship their own type definitions.",
      sources: [NPM_NG, NPM_REACT],
    },
    accessibility: {
      value: "WCAG 2.2 AA and Section 508",
      note: "Its docs say the charts support keyboard navigation and are tested with the JAWS and NVDA screen readers.",
      sources: [
        { name: "Kendo UI for Angular docs: Chart accessibility", url: "https://www.telerik.com/kendo-angular-ui/components/charts/accessibility" },
        NG_CHARTS,
      ],
    },
    export: {
      value: "PNG, SVG, PDF built in",
      note: "Export runs in the browser, with the help of the Kendo UI Drawing package.",
      sources: [{ name: "Kendo UI for Angular docs: export options", url: "https://www.telerik.com/kendo-angular-ui/components/charts/export-options" }, NG_PRODUCT],
    },
    since: {
      value: "2011",
      note: "Telerik's release history lists Kendo UI charts in its November 2011 release.",
      sources: [
        {
          name: "Telerik: Kendo UI Web 2011.3.1129 release notes",
          url: "https://www.telerik.com/support/whats-new/release-history/release-notes/kendouiwebgpl/kendo-ui-web-gpl-2011-31129",
        },
        {
          name: "Telerik: Kendo UI DataViz Q1 2012 release notes",
          url: "https://www.telerik.com/support/whats-new/release-history/kendo-ui-dataviz/q1-2012-kendouidataviz-2012-1-322",
        },
      ],
    },
    maker: {
      value: "Progress Software (Telerik)",
      note: "Telerik builds Kendo UI and has been part of Progress since 2014.",
      sources: [{ name: "Wikipedia: Telerik", url: "https://en.wikipedia.org/wiki/Telerik" }, PRICING],
    },
    largeData: {
      value: "Canvas mode for busy charts",
      note: "Its docs suggest Canvas for faster updates and lower memory use in large dashboards.",
      sources: [NG_RENDER, REACT_RENDER],
    },
    size: {
      value: "539 KB min+gzip",
      note: "The @progress/kendo-angular-charts 27.0.0 main entry, measured by bundlejs with the Angular code it uses.",
      sources: [{ name: "bundlejs: @progress/kendo-angular-charts size", url: "https://bundlejs.com/?q=@progress/kendo-angular-charts" }, NPM_NG],
    },
    hosting: {
      value: "Self-hosted, license checked offline",
      note: "A license key activates the packages at build time, and validation runs offline with no network requests.",
      sources: [
        { name: "Kendo UI for Angular docs: license key", url: "https://www.telerik.com/kendo-angular-ui/components/my-license/" },
        { name: "Kendo UI for Angular docs: licensing FAQ", url: "https://www.telerik.com/kendo-angular-ui/components/licensing/faq" },
        { name: "KendoReact docs: license key FAQ", url: "https://www.telerik.com/kendo-react-ui/components/my-license/faq" },
      ],
    },
  },
  statNotes: {
    stars: "Kendo UI Core is open source, but the charts' source isn't public.",
    downloads: "Adds up the Angular and React packages.",
  },
  strengths: [
    "Each framework gets its own natively built library, Angular and React included.",
    "Its docs say the charts meet WCAG 2.2 AA and Section 508.",
    "Gantt and map components come under the same license as the charts.",
    "License validation runs offline, which suits locked-down networks.",
  ],
  fusionFits: [
    "FusionCharts comes with over 2,000 ready-made maps, so there are no map files to source.",
    "FusionCharts counts over 100 chart types, gauges and Gantt charts included.",
    "FusionCharts exports chart data to XLSX and CSV, beside images and PDF.",
  ],
  checked: "2026-12-24",
};
