import type { LibraryEntry } from "@/lib/comparisons/types";

const HOME = { name: "Vega-Lite: home page", url: "https://vega.github.io/vega-lite/" };
const REPO = { name: "GitHub: vega/vega-lite", url: "https://github.com/vega/vega-lite" };
const NPM = { name: "npm: vega-lite", url: "https://www.npmjs.com/package/vega-lite" };
const MARKS = { name: "Vega-Lite docs: marks", url: "https://vega.github.io/vega-lite/docs/mark.html" };
const EXAMPLES = { name: "Vega-Lite docs: example gallery", url: "https://vega.github.io/vega-lite/examples/" };
const EMBED = { name: "GitHub: vega/vega-embed", url: "https://github.com/vega/vega-embed" };

export const library: LibraryEntry = {
  slug: "vega-lite",
  name: "Vega-Lite",
  tagline: "A grammar for interactive graphics",
  kind: "open",
  website: "https://vega.github.io/vega-lite/",
  repo: "https://github.com/vega/vega-lite",
  logo: "/brand/libraries/vega-lite.webp",
  intro:
    "We compare FusionCharts with Vega-Lite. Although Vega-Lite is open source and FusionCharts is commercial, both describe charts in JSON, and they differ in ways that matter when you choose. Vega-Lite is known for its concise grammar of graphics, while FusionCharts is known for ready-made business charts and maps.",
  packages: { npm: ["vega-lite"], github: "vega/vega-lite" },
  changelog: "https://github.com/vega/vega-lite/releases",
  facts: {
    licence: {
      value: "BSD-3-Clause",
      sources: [REPO, NPM],
    },
    cost: {
      value: "Free",
      note: "The BSD-3-Clause license allows commercial use at no cost.",
      sources: [REPO],
    },
    support: {
      value: "Community on Stack Overflow and Slack",
      note: "Its home page sends questions to Stack Overflow or Slack, and bugs go to GitHub issues.",
      sources: [HOME, { name: "GitHub: Vega-Lite contributing guide", url: "https://github.com/vega/vega-lite/blob/main/CONTRIBUTING.md" }],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Its home page lists community help on Stack Overflow and Slack, with no paid plans.",
      sources: [HOME],
    },
    securityFixes: {
      value: "Private reports and GitHub advisories",
      note: "It follows the Vega project's policy, whose advisories name the fixed versions, at times for the previous major version too.",
      sources: [
        { name: "GitHub: Vega security policy", url: "https://github.com/vega/.github/blob/main/SECURITY.md" },
        { name: "GitHub: Vega security advisories", url: "https://github.com/vega/vega/security" },
        { name: "GitHub: Vega advisory GHSA-829q-m3qg-ph8r", url: "https://github.com/vega/vega/security/advisories/GHSA-829q-m3qg-ph8r" },
      ],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its makers share free learning material instead, such as a video series and a visualization curriculum.",
      sources: [HOME],
    },
    rendering: {
      value: "SVG or Canvas",
      note: "Vega-Embed renders with SVG by default and can switch to canvas.",
      sources: [EMBED],
    },
    chartTypes: {
      value: "17 mark types",
      note: "As listed in its docs, which build charts by combining marks rather than picking from fixed types.",
      sources: [MARKS],
    },
    maps: {
      value: "Built in (geoshape)",
      note: "Geoshape marks draw GeoJSON shapes through map projections.",
      sources: [{ name: "Vega-Lite docs: geoshape", url: "https://vega.github.io/vega-lite/docs/geoshape.html" }, EXAMPLES],
    },
    stock: {
      value: "Built from marks",
      note: "Its gallery shows a candlestick chart layered from basic marks.",
      sources: [EXAMPLES],
    },
    gantt: {
      value: "Built from marks",
      note: "Its gallery includes a Gantt chart made of ranged bars.",
      sources: [EXAMPLES],
    },
    gauges: {
      value: "Not included",
      note: "Its mark list and example gallery include no gauge.",
      sources: [MARKS, EXAMPLES],
    },
    frameworks: {
      value: "React (react-vega)",
      note: "react-vega lives in the Vega GitHub organization, and Vega-Embed works in any web page.",
      sources: [{ name: "GitHub: vega/react-vega", url: "https://github.com/vega/react-vega" }, EMBED],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package.",
      sources: [NPM, REPO],
    },
    accessibility: {
      value: "ARIA labels in SVG output",
      note: "A description property sets the aria-label for marks when rendering to SVG.",
      sources: [MARKS],
    },
    export: {
      value: "PNG and SVG via Vega-Embed",
      note: "The Vega-Embed actions menu offers both formats by default.",
      sources: [EMBED],
    },
    since: {
      value: "2015",
      note: "Its first npm release came in 2015, and version 1.0 followed in February 2016.",
      sources: [
        { name: "npm: vega-lite versions", url: "https://www.npmjs.com/package/vega-lite?activeTab=versions" },
        { name: "GitHub: Vega-Lite 1.0 release", url: "https://github.com/vega/vega-lite/releases/tag/v1.0.0" },
      ],
    },
    maker: {
      value: "UW Interactive Data Lab and community",
      note: "Members and alumni of the University of Washington Interactive Data Lab lead its development.",
      sources: [HOME, REPO],
    },
    largeData: {
      value: "Canvas option; VegaFusion for scale",
      note: "VegaFusion, from the Vega GitHub organization, scales the Vega charts that Vega-Lite compiles to.",
      sources: [
        { name: "GitHub: vega/vegafusion", url: "https://github.com/vega/vegafusion" },
        { name: "Vega docs: view renderer", url: "https://vega.github.io/vega/docs/api/view/" },
      ],
    },
    size: {
      value: "283 KB min+gzip",
      note: "The whole vega-lite 6.5.0 package with the Vega runtime it imports, measured by bundlejs.",
      sources: [{ name: "bundlejs: vega-lite size", url: "https://bundlejs.com/?q=vega-lite" }],
    },
    hosting: {
      value: "Runs in your app",
      note: "Vega-Embed's Open in Vega Editor action sends a chart's spec to the online editor when clicked, and you can hide it.",
      sources: [EMBED, { name: "Vega-Lite docs: embedding", url: "https://vega.github.io/vega-lite/usage/embed.html" }],
    },
  },
  strengths: [
    "A short JSON spec can describe a chart, including its interactions.",
    "Charts are built from marks and encodings, so unusual designs need no new chart type.",
    "Layered and multi-view displays, such as small multiples, are part of the grammar.",
    "It grew out of award-winning research and is free under the BSD-3-Clause license.",
  ],
  fusionFits: [
    "FusionCharts has ready-made gauges and stock charts, so there is no need to compose them from marks.",
    "FusionCharts comes with 2,000+ maps as its makers count them, while Vega-Lite draws GeoJSON you provide.",
    "Commercial support and built-in PDF export suit teams that send reports to clients.",
  ],
  checked: "2026-12-24",
};
