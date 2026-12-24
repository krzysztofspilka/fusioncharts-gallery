import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = "https://g2.antv.antgroup.com/en";
const README = { name: "GitHub: G2 README", url: "https://github.com/antvis/G2" };
const LICENSE = { name: "GitHub: G2 license", url: "https://github.com/antvis/G2/blob/v5/LICENSE" };
const NPM = { name: "npm: @antv/g2", url: "https://www.npmjs.com/package/@antv/g2" };
const GALLERY = { name: "G2 docs: chart gallery", url: `${DOCS}/charts/overview/` };
const RENDERER = { name: "G2 docs: renderer", url: `${DOCS}/manual/extra-topics/plugin/renderer/` };
const SECURITY = { name: "GitHub: G2 security policy", url: "https://github.com/antvis/G2/security/policy" };
const ANTV_SECURITY = { name: "GitHub: AntV security policy", url: "https://github.com/antvis/.github/blob/master/SECURITY.md" };

export const library: LibraryEntry = {
  slug: "antv-g2",
  name: "AntV G2",
  tagline: "Ant Group's grammar-of-graphics charts",
  kind: "open",
  website: "https://g2.antv.antgroup.com/en",
  repo: "https://github.com/antvis/G2",
  logo: "/brand/libraries/antv-g2.webp",
  intro:
    "We compare FusionCharts with AntV G2. Although G2 is open source and FusionCharts is commercial, both are mature libraries with a wide range of chart types, and they differ in ways that matter when you choose. G2 shines at composing custom charts from a grammar of graphics, while FusionCharts offers ready-made charts and maps.",
  packages: { npm: ["@antv/g2"], github: "antvis/G2" },
  changelog: "https://github.com/antvis/G2/releases",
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
      note: "Questions go to its GitHub issues and discussions.",
      sources: [
        { name: "GitHub: G2 issues", url: "https://github.com/antvis/G2/issues" },
        { name: "GitHub: G2 discussions", url: "https://github.com/antvis/G2/discussions" },
      ],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Beside GitHub, its README points to DingTalk chat groups for discussion.",
      sources: [README],
    },
    securityFixes: {
      value: "AntV policy, private GitHub reporting",
      note: "Reports are acknowledged within 24 hours, and confirmed issues get a GitHub security advisory.",
      sources: [SECURITY, ANTV_SECURITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its docs site and chart gallery help teams learn it on their own.",
      sources: [{ name: "G2 docs", url: DOCS }, GALLERY],
    },
    rendering: {
      value: "Canvas by default",
      note: "Renderers from AntV G, the engine underneath, switch it to SVG or WebGL.",
      sources: [RENDERER, README],
    },
    chartTypes: {
      value: "43 in its chart gallery",
      note: "G2 composes charts from marks rather than fixed types, so many more are possible.",
      sources: [GALLERY, README],
    },
    maps: {
      value: "Geo marks; you load map data",
      note: "Its geoPath mark draws regions from map files you load, such as TopoJSON.",
      sources: [{ name: "G2 docs: choropleth map", url: `${DOCS}/charts/choropleth-map/` }, GALLERY],
    },
    stock: {
      value: "Candlesticks, built from marks",
      note: "Its K-chart guide draws candlesticks by combining marks in one view.",
      sources: [{ name: "G2 docs: K-chart", url: `${DOCS}/charts/k-chart/` }],
    },
    gantt: {
      value: "Gantt charts, built from bars",
      note: "Its chart guide draws each task as a bar between its start and end times.",
      sources: [{ name: "G2 docs: Gantt chart", url: `${DOCS}/charts/gantt/` }],
    },
    gauges: {
      value: "Built in, gauge and bullet",
      note: "Its gauge mark draws a dial with a pointer, and the guide adds bullet charts.",
      sources: [
        { name: "G2 docs: gauge chart", url: `${DOCS}/charts/gauge/` },
        { name: "G2 docs: bullet chart", url: `${DOCS}/charts/bullet/` },
      ],
    },
    frameworks: {
      value: "React, through Ant Design Charts",
      note: "G2 itself is plain JavaScript, and Ant Design Charts wraps it for React.",
      sources: [README, { name: "GitHub: Ant Design Charts", url: "https://github.com/ant-design/ant-design-charts" }],
    },
    typescript: {
      value: "Built in",
      note: "It is written in TypeScript, and its types ship in the npm package.",
      sources: [NPM, README],
    },
    accessibility: {
      value: "Text search plugin",
      note: "The a11y plugin copies chart text out of the canvas so browser search can find it.",
      sources: [
        { name: "G2 docs: a11y plugin", url: `${DOCS}/manual/extra-topics/plugin/a11y/` },
        { name: "npm: @antv/g-plugin-a11y", url: "https://www.npmjs.com/package/@antv/g-plugin-a11y" },
      ],
    },
    export: {
      value: "Images via server rendering",
      note: "Its SSR guide draws charts in Node.js and streams them out as PNG or JPEG.",
      sources: [
        { name: "G2 docs: server-side rendering", url: `${DOCS}/manual/extra-topics/ssr/` },
        { name: "npm: @antv/g2-ssr", url: "https://www.npmjs.com/package/@antv/g2-ssr" },
      ],
    },
    since: {
      value: "2017",
      note: "Version 3.0, its first official open-source release, came out in November 2017.",
      sources: [
        { name: "DEV Community: G2 4.0 released", url: "https://dev.to/simaq/g2-4-0-released-3l0e" },
        { name: "npm registry: @antv/g2 publish dates", url: "https://registry.npmjs.org/@antv/g2" },
      ],
    },
    maker: {
      value: "Ant Group (AntV team)",
      note: "AntV also builds AI tools, such as GPT-Vis on top of G2 and an MCP server that lets AI agents draw charts.",
      sources: [
        { name: "AntV: home", url: "https://antv.antgroup.com/en" },
        { name: "GPT-Vis: home", url: "https://gpt-vis.antv.vision/" },
        { name: "GitHub: AntV MCP chart server", url: "https://github.com/antvis/mcp-server-chart" },
      ],
    },
    largeData: {
      value: "Built-in sampling transform",
      note: "The sample transform thins dense series, with LTTB among its six strategies.",
      sources: [{ name: "G2 docs: sample transform", url: `${DOCS}/manual/core/transform/sample/` }],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole @antv/g2 5.4.9 package, and G2 supports tree shaking to ship only the marks you use.",
      sources: [
        { name: "bundlejs: @antv/g2 size", url: "https://bundlejs.com/?q=@antv/g2" },
        { name: "G2 docs: new version features", url: `${DOCS}/manual/whats-new/new-version-features/` },
      ],
    },
    hosting: {
      value: "Fully self-hosted",
      note: "It installs from npm into your app and draws in the browser.",
      sources: [NPM, README],
    },
  },
  strengths: [
    "Its grammar of graphics composes charts from marks and transforms, so unusual charts are within reach.",
    "Its chart gallery reaches past business charts to candlesticks and Gantt charts.",
    "A built-in sampling transform keeps dense line and scatter charts fast.",
    "AntV's GPT-Vis and its MCP chart server help AI agents turn answers into charts.",
  ],
  fusionFits: [
    "FusionCharts ships over 2,000 ready-made maps, so there are no map files to source.",
    "FusionCharts has built-in export to PDF and spreadsheets in the browser.",
    "FusionCharts publishes official wrappers for many frameworks, backed by commercial support.",
  ],
  checked: "2026-12-24",
};
