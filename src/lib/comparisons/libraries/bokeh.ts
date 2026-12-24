import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = { name: "Bokeh docs", url: "https://docs.bokeh.org/en/latest/" };
const REPO = { name: "GitHub: bokeh/bokeh", url: "https://github.com/bokeh/bokeh" };
const PYPI = { name: "PyPI: bokeh", url: "https://pypi.org/project/bokeh/" };
const WEBGL = { name: "Bokeh docs: WebGL acceleration", url: "https://docs.bokeh.org/en/latest/docs/user_guide/output/webgl.html" };
const EXPORT = { name: "Bokeh docs: PNG and SVG export", url: "https://docs.bokeh.org/en/latest/docs/user_guide/output/export.html" };
const EMBED = { name: "Bokeh docs: web pages", url: "https://docs.bokeh.org/en/latest/docs/user_guide/output/embed.html" };
const GALLERY = { name: "Bokeh docs: gallery", url: "https://docs.bokeh.org/en/latest/docs/gallery.html" };
const COMMUNITY = { name: "Bokeh: community", url: "https://bokeh.org/community/" };
const SECURITY = { name: "GitHub: Bokeh security policy", url: "https://github.com/bokeh/bokeh/security/policy" };

export const library: LibraryEntry = {
  slug: "bokeh",
  name: "Bokeh",
  tagline: "Interactive browser charts from Python",
  kind: "open",
  website: "https://bokeh.org/",
  repo: "https://github.com/bokeh/bokeh",
  logo: "/brand/libraries/bokeh.webp",
  intro:
    "We compare FusionCharts with Bokeh. Although Bokeh is built for Python developers and FusionCharts for JavaScript ones, both draw interactive charts in the browser and both are mature, and they differ in ways that matter when you choose. Bokeh suits Python teams building interactive dashboards, while FusionCharts suits JavaScript teams who want ready-made charts and maps.",
  packages: { pypi: "bokeh", github: "bokeh/bokeh" },
  changelog: "https://docs.bokeh.org/en/latest/docs/releases.html",
  facts: {
    licence: {
      value: "BSD-3-Clause",
      sources: [REPO, PYPI],
    },
    cost: {
      value: "Free",
      note: "It is open source under the BSD-3-Clause license.",
      sources: [REPO, PYPI],
    },
    support: {
      value: "Community support on GitHub",
      note: "Questions go to GitHub Discussions, and an older Discourse forum is kept as an archive.",
      sources: [
        { name: "GitHub: Bokeh discussions", url: "https://github.com/bokeh/bokeh/discussions" },
        { name: "Bokeh Discourse archive", url: "https://discourse.bokeh.org/" },
      ],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Its team helps as volunteers, and answers questions only on public forums.",
      sources: [COMMUNITY],
    },
    securityFixes: {
      value: "Published policy and GitHub advisories",
      note: "Reports go through Tidelift, and at least the two newest minor versions are supported.",
      sources: [
        SECURITY,
        { name: "GitHub: Bokeh security advisory", url: "https://github.com/bokeh/bokeh/security/advisories/GHSA-793v-589g-574v" },
      ],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its free tutorials run as live Jupyter notebooks, ready to learn from.",
      sources: [REPO, { name: "GitHub: Bokeh tutorial", url: "https://github.com/bokeh/tutorial" }],
    },
    rendering: {
      value: "Canvas, with SVG and WebGL options",
      note: "BokehJS draws each chart in the browser, on HTML canvas by default.",
      sources: [WEBGL, EXPORT],
    },
    chartTypes: {
      value: "Wide range, no official count",
      note: "Its topic guides add contour plots and network graphs to the common chart types.",
      sources: [{ name: "Bokeh docs: topic guides", url: "https://docs.bokeh.org/en/latest/docs/user_guide/topics.html" }, GALLERY],
    },
    maps: {
      value: "Tile maps and GeoJSON",
      note: "It also plots data over Google Maps, which needs a Google API key.",
      sources: [{ name: "Bokeh docs: geographical data", url: "https://docs.bokeh.org/en/latest/docs/user_guide/topics/geo.html" }],
    },
    stock: {
      value: "Candlesticks by example",
      note: "Its gallery builds candlesticks from bars and segments, and a range tool steers a stock chart.",
      sources: [
        { name: "Bokeh docs: candlestick example", url: "https://docs.bokeh.org/en/latest/docs/examples/topics/timeseries/candlestick.html" },
        GALLERY,
      ],
    },
    gantt: {
      value: "Not built in",
      note: "Its gallery has no Gantt chart example.",
      sources: [GALLERY],
    },
    gauges: {
      value: "Not built in",
      note: "A gauge example in its repo draws a dial from arcs and rays.",
      sources: [
        { name: "GitHub: Bokeh gauge example", url: "https://github.com/bokeh/bokeh/blob/branch-3.10/examples/models/gauges.py" },
        GALLERY,
      ],
    },
    frameworks: {
      value: "Jupyter and Python web apps",
      note: "Plots embed in Flask pages, and the Bokeh server runs apps backed by Python code.",
      sources: [
        { name: "Bokeh docs: Jupyter notebooks", url: "https://docs.bokeh.org/en/latest/docs/user_guide/output/jupyter.html" },
        EMBED,
        { name: "Bokeh docs: Bokeh server", url: "https://docs.bokeh.org/en/latest/docs/user_guide/server.html" },
      ],
    },
    typescript: {
      value: "Python API; BokehJS ships types",
      note: "BokehJS, its browser half, is on npm with TypeScript definitions and its own JavaScript API.",
      sources: [
        { name: "Bokeh docs: BokehJS", url: "https://docs.bokeh.org/en/latest/docs/user_guide/advanced/bokehjs.html" },
        { name: "npm registry: @bokeh/bokehjs", url: "https://registry.npmjs.org/@bokeh/bokehjs/latest" },
      ],
    },
    accessibility: {
      value: "CZI-funded accessibility audit",
      note: "A 2025 audit, under a grant for accessible Bokeh charts, sets out where to improve.",
      sources: [{ name: "Bokeh accessibility audit", url: "https://bokeh-a11y-audit.readthedocs.io/" }],
    },
    export: {
      value: "PNG and SVG, plus HTML",
      note: "Image export runs through a headless browser such as Playwright, while HTML files save directly.",
      sources: [EXPORT, { name: "Bokeh docs: displaying and exporting", url: "https://docs.bokeh.org/en/latest/docs/first_steps/first_steps_7.html" }],
    },
    since: {
      value: "2013",
      note: "Its release notes date version 0.1.0 to April 2013.",
      sources: [{ name: "Bokeh docs: 0.1.0 release notes", url: "https://docs.bokeh.org/en/0.12.1/docs/releases/0.1.0.html" }, PYPI],
    },
    maker: {
      value: "Bokeh team, a NumFOCUS project",
      note: "Its present and past funders include NumFOCUS and Anaconda.",
      sources: [REPO, DOCS],
    },
    largeData: {
      value: "WebGL for large datasets",
      note: "Its docs suggest WebGL above 25,000 points, where it is usually noticeably faster.",
      sources: [WEBGL],
    },
    size: {
      value: "6.7 MB wheel",
      note: "PyPI lists one wheel for every platform, 6.7 MB for version 3.10.2.",
      sources: [PYPI],
    },
    hosting: {
      value: "Self-hosted; BokehJS local or CDN",
      note: "Pages load BokehJS from your servers or Bokeh's CDN, and the Bokeh server runs on your own network.",
      sources: [EMBED, { name: "Bokeh docs: deployment scenarios", url: "https://docs.bokeh.org/en/latest/docs/user_guide/server/deploy.html" }],
    },
  },
  strengths: [
    "It builds interactive charts for the browser straight from Python code.",
    "The Bokeh server connects charts to live Python code, which suits interactive web apps.",
    "Its WebGL backend keeps charts with many thousands of points responsive.",
    "It is free under the BSD-3-Clause license, and NumFOCUS sponsors it.",
  ],
  fusionFits: [
    "JavaScript teams get official FusionCharts wrappers for React and Vue, among other frameworks.",
    "Gauges and Gantt charts come ready-made in the FusionCharts package.",
    "FusionCharts exports charts to PDF and their data to spreadsheets, which helps with client reports.",
  ],
  checked: "2026-12-24",
};
