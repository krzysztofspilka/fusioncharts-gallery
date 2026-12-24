import type { LibraryEntry } from "@/lib/comparisons/types";

const WHAT_IS = { name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" };
const GETTING_STARTED = { name: "D3 docs: getting started", url: "https://d3js.org/getting-started" };
const LICENSE = { name: "GitHub: D3 license", url: "https://github.com/d3/d3/blob/main/LICENSE" };
const WIKIPEDIA = { name: "Wikipedia: D3.js", url: "https://en.wikipedia.org/wiki/D3.js" };
const COMMUNITY = { name: "D3 docs: community", url: "https://d3js.org/community" };
const DISCUSSIONS = { name: "GitHub: D3 discussions", url: "https://github.com/d3/d3/discussions" };
const SECURITY = { name: "GitHub: D3 security", url: "https://github.com/d3/d3/security" };

export const library: LibraryEntry = {
  slug: "d3",
  name: "D3",
  tagline: "Low-level toolkit for custom visuals",
  kind: "open",
  website: "https://d3js.org/",
  repo: "https://github.com/d3/d3",
  logo: "/brand/libraries/d3.webp",
  intro:
    "We compare FusionCharts with D3. Although D3 is an open-source toolkit and FusionCharts is a commercial chart library, both are mature and widely used, and they differ in ways that matter when you choose. D3 suits fully custom visuals built from scratch, while FusionCharts gives teams over 100 ready-made chart types.",
  packages: { npm: ["d3"], github: "d3/d3" },
  changelog: "https://github.com/d3/d3/releases",
  statNotes: {
    downloads: "Counts the d3 bundle only, while its modules can also be installed one by one.",
  },
  facts: {
    licence: {
      value: "ISC",
      sources: [LICENSE, { name: "npm: d3", url: "https://www.npmjs.com/package/d3" }],
    },
    cost: {
      value: "Free",
      note: "The ISC license allows commercial use at no cost.",
      sources: [LICENSE],
    },
    support: {
      value: "Community on GitHub Discussions",
      note: "Its community page recommends GitHub Discussions for help and GitHub issues for bugs.",
      sources: [COMMUNITY, DISCUSSIONS],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Its community page points to GitHub Discussions and the Observable forum for help.",
      sources: [COMMUNITY],
    },
    securityFixes: {
      value: "No published security policy",
      note: "Its community page sends bug reports to GitHub issues.",
      sources: [SECURITY, COMMUNITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its community page offers help through GitHub Discussions and the Observable community.",
      sources: [COMMUNITY, DISCUSSIONS],
    },
    rendering: {
      value: "SVG or Canvas, your choice",
      note: "D3 works directly with web standards such as SVG and Canvas rather than a renderer of its own.",
      sources: [WHAT_IS],
    },
    chartTypes: {
      value: "None; you build each chart",
      note: "Its docs say D3 has no concept of charts, and point to Observable Plot for ready-made ones.",
      sources: [WHAT_IS],
    },
    maps: {
      value: "Built in (d3-geo); you supply data",
      note: "The d3-geo module offers many map projections and draws GeoJSON that you provide.",
      sources: [{ name: "D3 docs: d3-geo", url: "https://d3js.org/d3-geo" }],
    },
    stock: {
      value: "Not included",
      note: "There are no ready-made financial charts; you build them from its modules.",
      sources: [WHAT_IS],
    },
    gantt: {
      value: "Not included",
      note: "There is no ready-made Gantt chart; you build one from its modules.",
      sources: [WHAT_IS],
    },
    gauges: {
      value: "Not included",
      note: "There are no ready-made gauges; you build them from its modules.",
      sources: [WHAT_IS],
    },
    frameworks: {
      value: "None; docs show React and Svelte use",
      note: "Its getting-started guide shows patterns for using D3 inside these frameworks.",
      sources: [GETTING_STARTED],
    },
    typescript: {
      value: "Via @types/d3",
      note: "Its docs point to the declarations on DefinitelyTyped.",
      sources: [GETTING_STARTED, { name: "npm: @types/d3", url: "https://www.npmjs.com/package/@types/d3" }],
    },
    accessibility: {
      value: "Left to you",
      note: "D3 has no default presentation of data, so accessibility depends on the code you write.",
      sources: [WHAT_IS],
    },
    export: {
      value: "Not included",
      note: "Saving a chart as an image or a file is left to your own code.",
      sources: [WHAT_IS],
    },
    since: {
      value: "2011",
      note: "Mike Bostock created D3 in 2011.",
      sources: [WHAT_IS, WIKIPEDIA],
    },
    maker: {
      value: "Mike Bostock and Observable",
      note: "Its docs say Mike Bostock and Philippe Rivière maintain it at Observable.",
      sources: [WHAT_IS, WIKIPEDIA],
    },
    largeData: {
      value: "Up to your code, in Canvas or SVG",
      note: "Its docs say D3's direct control of the page allows very fast updates.",
      sources: [WHAT_IS],
    },
    size: {
      value: "96 KB min+gzip",
      note: "The whole d3 7.9.2 bundle, measured by bundlejs; its modules can also be installed one by one.",
      sources: [{ name: "bundlejs: d3 size", url: "https://bundlejs.com/?q=d3" }, GETTING_STARTED],
    },
    hosting: {
      value: "Runs in your app",
      note: "It installs from npm or loads from a CDN you choose, and works in any JavaScript environment.",
      sources: [GETTING_STARTED],
    },
  },
  strengths: [
    "It gives full control over every mark, so almost any visual design is possible.",
    "It is free for any use under the ISC license.",
    "Its modules work on their own, so a project can take only the parts it needs.",
    "Its d3-geo module supports a wide variety of map projections.",
  ],
  fusionFits: [
    "FusionCharts offers over 100 ready-made chart types, while D3 charts are composed in your own code.",
    "FusionCharts ships ready-made maps, while D3 draws geographic data you supply.",
    "FusionCharts has an accessibility extension and built-in export, which D3 leaves to your code.",
  ],
  checked: "2026-12-24",
};
