import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "d3",
  name: "D3",
  tagline: "Low-level toolkit for custom visuals",
  website: "https://d3js.org/",
  repo: "https://github.com/d3/d3",
  summary:
    "D3 (D3.js) is a free, open-source JavaScript toolkit for building data visualizations from low-level parts. It has no ready-made chart types, so you compose each chart from its modules in your own code. It suits teams that need fully custom visuals and have the time to build them.",
  facts: {
    licence: {
      value: "ISC",
      sources: [
        { name: "GitHub: D3 license", url: "https://github.com/d3/d3/blob/main/LICENSE" },
        { name: "npm: d3", url: "https://www.npmjs.com/package/d3" },
      ],
    },
    cost: {
      value: "Free",
      note: "The ISC license allows commercial use at no cost.",
      sources: [{ name: "GitHub: D3 license", url: "https://github.com/d3/d3/blob/main/LICENSE" }],
    },
    rendering: {
      value: "SVG or Canvas, your choice",
      note: "D3 works directly with web standards such as SVG and Canvas rather than a renderer of its own.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    chartTypes: {
      value: "None; you build each chart",
      note: "Its docs say D3 has no concept of charts, and point to Observable Plot for ready-made ones.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    maps: {
      value: "Built in (d3-geo); you supply data",
      note: "The d3-geo module offers many map projections and draws GeoJSON that you provide.",
      sources: [{ name: "D3 docs: d3-geo", url: "https://d3js.org/d3-geo" }],
    },
    stock: {
      value: "Not included",
      note: "There are no ready-made financial charts; you build them from its modules.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    gantt: {
      value: "Not included",
      note: "There is no ready-made Gantt chart; you build one from its modules.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    gauges: {
      value: "Not included",
      note: "There are no ready-made gauges; you build them from its modules.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    frameworks: {
      value: "None; docs show React and Svelte use",
      note: "Its getting-started guide shows patterns for using D3 inside these frameworks.",
      sources: [{ name: "D3 docs: getting started", url: "https://d3js.org/getting-started" }],
    },
    typescript: {
      value: "Via @types/d3",
      note: "Its docs point to the declarations on DefinitelyTyped.",
      sources: [
        { name: "D3 docs: getting started", url: "https://d3js.org/getting-started" },
        { name: "npm: @types/d3", url: "https://www.npmjs.com/package/@types/d3" },
      ],
    },
    accessibility: {
      value: "Left to you",
      note: "D3 has no default presentation of data, so accessibility depends on the code you write.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    export: {
      value: "Not included",
      note: "Saving a chart as an image or a file is left to your own code.",
      sources: [{ name: "D3 docs: what is D3?", url: "https://d3js.org/what-is-d3" }],
    },
    size: {
      value: "96 KB min+gzip",
      note: "The whole d3 7.9.2 bundle, measured by bundlejs; its modules can also be installed one by one.",
      sources: [
        { name: "bundlejs: d3 size", url: "https://bundlejs.com/?q=d3" },
        { name: "D3 docs: getting started", url: "https://d3js.org/getting-started" },
      ],
    },
  },
  strengths: [
    "It gives full control over every mark, so almost any visual design is possible.",
    "It is free for any use under the ISC license.",
    "Its modules work on their own, so a project can take only the parts it needs.",
    "Its d3-geo module supports a wide variety of map projections.",
  ],
  fusionFits: [
    "FusionCharts offers over 100 ready-made chart types, while each D3 chart is built by hand.",
    "FusionCharts ships ready-made maps, while D3 needs geographic data you supply.",
    "FusionCharts has an accessibility extension and built-in export, which D3 leaves to your code.",
  ],
  checked: "2026-12-24",
};
