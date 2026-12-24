import type { LibraryEntry } from "@/lib/comparisons/types";

const SHOP = { name: "Highcharts: shop", url: "https://shop.highcharts.com/" };
const EULA = { name: "Highcharts: end user license agreement", url: "https://shop.highcharts.com/license-eula" };
const NPM = { name: "npm: highcharts", url: "https://www.npmjs.com/package/highcharts" };
const ABOUT = { name: "Highcharts: about us", url: "https://www.highcharts.com/about/" };
const SUPPORT = { name: "Highcharts: support", url: "https://www.highcharts.com/support/" };
const CORE = { name: "Highcharts: Highcharts Core", url: "https://www.highcharts.com/products/highcharts/" };
const GANTT = { name: "Highcharts: Highcharts Gantt", url: "https://www.highcharts.com/products/gantt/" };
const BOOST = { name: "Highcharts docs: boost module", url: "https://www.highcharts.com/docs/advanced-chart-features/boost-module" };
const EXPORT = { name: "Highcharts docs: export module", url: "https://www.highcharts.com/docs/export-module/export-module-overview" };

export const library: LibraryEntry = {
  slug: "highcharts",
  name: "Highcharts",
  tagline: "Commercial charts from Highsoft",
  kind: "commercial",
  website: "https://www.highcharts.com/",
  repo: "https://github.com/highcharts/highcharts",
  logo: "/brand/libraries/highcharts.webp",
  intro:
    "We compare FusionCharts with Highcharts. Although both are commercial and both are mature, there are differences that matter when you choose. Highcharts is known for its accessibility module and stock charts, while FusionCharts is known for its range of chart types and maps.",
  packages: { npm: ["highcharts"], github: "highcharts/highcharts" },
  changelog: "https://www.highcharts.com/blog/changelog/",
  facts: {
    licence: {
      value: "Commercial",
      note: "Personal and educational use are free under its end user license agreement.",
      sources: [EULA, NPM],
    },
    cost: {
      value: "Paid license per developer seat",
      note: "Its shop sells Core and each add-on product per developer seat.",
      sources: [SHOP, EULA],
    },
    support: {
      value: "Advantage support in every license",
      note: "Advantage includes 10 hours of tech support per developer, and its forums are open to everyone.",
      sources: [SUPPORT, SHOP],
    },
    extendedSupport: {
      value: "Advantage Plus, dedicated engineer",
      note: "Advantage Plus halves the guaranteed response time and doubles the support hours.",
      sources: [SUPPORT],
    },
    securityFixes: {
      value: "Security policy and GitHub advisories",
      note: "Reports go to a dedicated security address, and customers get an emailed advisory within 24 hours of a confirmed issue.",
      sources: [
        { name: "GitHub: Highcharts security policy", url: "https://github.com/highcharts/highcharts/blob/master/SECURITY.md" },
        { name: "GitHub: Highcharts security advisories", url: "https://github.com/highcharts/highcharts/security/advisories" },
      ],
    },
    consulting: {
      value: "Custom Projects from its experts",
      note: "Its dataviz experts scope and build custom Highcharts solutions, from proof of concept to integration.",
      sources: [{ name: "Highcharts: Custom Projects", url: "https://www.highcharts.com/products/custom-projects/" }],
    },
    rendering: {
      value: "SVG; WebGL boost module",
      note: "The boost module uses WebGL to draw thousands or millions of points.",
      sources: [CORE, BOOST],
    },
    chartTypes: {
      value: "30 in Core",
      note: "Its Gantt page counts 30 in Core, and its docs have guides for about 50 series types.",
      sources: [GANTT, { name: "Highcharts docs: chart types", url: "https://www.highcharts.com/docs/chart-and-series-types/chart-types" }],
    },
    maps: {
      value: "Separate product (Highcharts Maps)",
      note: "A paid add-on to Core, with a collection of hundreds of maps.",
      sources: [{ name: "Highcharts: Highcharts Maps", url: "https://www.highcharts.com/products/maps/" }, SHOP],
    },
    stock: {
      value: "Separate product (Highcharts Stock)",
      note: "An add-on to Core with a navigator and over 40 technical indicators.",
      sources: [{ name: "Highcharts: Highcharts Stock", url: "https://www.highcharts.com/products/stock/" }, SHOP],
    },
    gantt: {
      value: "Separate product (Highcharts Gantt)",
      note: "An add-on to Core with milestones and dependencies between tasks.",
      sources: [GANTT, SHOP],
    },
    gauges: {
      value: "Built in (Highcharts Core)",
      note: "Gauges and bullet charts are series types in Core, and some need an extra module file.",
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
      sources: [{ name: "Highcharts: TypeScript integration", url: "https://www.highcharts.com/integrations/typescript/" }, NPM],
    },
    accessibility: {
      value: "Accessibility module, in every license",
      note: "Loading accessibility.js adds keyboard navigation and screen reader support.",
      sources: [{ name: "Highcharts docs: accessibility module", url: "https://www.highcharts.com/docs/accessibility/accessibility-module" }],
    },
    export: {
      value: "PNG, JPG, PDF, SVG, CSV, XLS built in",
      note: "Images export in the browser by default, and PDF needs extra libraries or an export server.",
      sources: [EXPORT, { name: "Highcharts docs: client-side export", url: "https://www.highcharts.com/docs/export-module/client-side-export" }],
    },
    since: {
      value: "2009",
      note: "Torstein Hønsi released version 1.0 in November 2009, first built to chart snow depths online.",
      sources: [
        { name: "Highcharts blog: fifth anniversary", url: "https://www.highcharts.com/blog/news/146-highcharts-5th-anniversary/" },
        ABOUT,
      ],
    },
    maker: {
      value: "Highsoft AS",
      note: "Highsoft is based in Vik i Sogn, Norway.",
      sources: [ABOUT, EULA],
    },
    largeData: {
      value: "WebGL boost for millions of points",
      note: "The boost module switches a series to a WebGL canvas once it passes a point threshold.",
      sources: [BOOST, CORE],
    },
    size: {
      value: "105 KB min+gzip",
      note: "The main entry, measured by bundlejs, with modules such as exporting loading on top.",
      sources: [{ name: "bundlejs: highcharts size", url: "https://bundlejs.com/?q=highcharts" }, NPM],
    },
    hosting: {
      value: "Self-hosted, with in-browser export",
      note: "Image exports run in the browser, while PDFs use Highcharts' export server unless you add the PDF libraries or host your own.",
      sources: [EXPORT, { name: "Highcharts docs: setting up the export server", url: "https://www.highcharts.com/docs/export-module/setting-up-the-server" }],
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
    "FusionCharts plans cover a team of five or ten developers, while Highcharts prices each developer seat.",
    "FusionCharts lists over 2,000 maps, while the Highcharts map collection holds hundreds.",
  ],
  checked: "2026-12-24",
};
