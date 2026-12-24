import type { LibraryEntry } from "@/lib/comparisons/types";

const HOME = { name: "Matplotlib", url: "https://matplotlib.org/" };
const LICENSE = { name: "Matplotlib docs: license", url: "https://matplotlib.org/stable/project/license.html" };
const PYPI = { name: "PyPI: matplotlib files", url: "https://pypi.org/pypi/matplotlib/json" };
const BACKENDS = { name: "Matplotlib docs: backends", url: "https://matplotlib.org/stable/users/explain/figure/backends.html" };
const INSTALL = { name: "Matplotlib docs: installation", url: "https://matplotlib.org/stable/install/index.html" };
const PLOT_TYPES = { name: "Matplotlib docs: plot types", url: "https://matplotlib.org/stable/plot_types/index.html" };
const THIRD_PARTY = { name: "Matplotlib: third-party packages", url: "https://matplotlib.org/mpl-third-party/" };
const WEB_SERVER = {
  name: "Matplotlib docs: embedding in a web server",
  url: "https://matplotlib.org/stable/gallery/user_interfaces/web_application_server_sgskip.html",
};
const HISTORY = { name: "Matplotlib docs: history", url: "https://matplotlib.org/stable/project/history.html" };
const WIKIPEDIA = { name: "Wikipedia: Matplotlib", url: "https://en.wikipedia.org/wiki/Matplotlib" };
const SECURITY = { name: "GitHub: Matplotlib security policy", url: "https://github.com/matplotlib/matplotlib/security/policy" };

export const library: LibraryEntry = {
  slug: "matplotlib",
  name: "Matplotlib",
  tagline: "Python's classic plotting library",
  kind: "open",
  website: "https://matplotlib.org/",
  repo: "https://github.com/matplotlib/matplotlib",
  logo: "/brand/libraries/matplotlib.webp",
  intro:
    "We compare FusionCharts with Matplotlib. Although Matplotlib is a Python library and FusionCharts is a JavaScript one, both are mature and widely trusted, and they differ in ways that matter when you choose. Matplotlib is a long-standing standard for publication-quality plots in Python, while FusionCharts is built for interactive charts in web apps.",
  packages: { pypi: "matplotlib", github: "matplotlib/matplotlib" },
  changelog: "https://matplotlib.org/stable/users/release_notes.html",
  facts: {
    licence: {
      value: "Matplotlib license, BSD-compatible",
      note: "Its license is based on the Python Software Foundation license.",
      sources: [LICENSE, PYPI],
    },
    cost: {
      value: "Free",
      note: "The license grants royalty-free use, including distribution and derivative works.",
      sources: [LICENSE],
    },
    support: {
      value: "Community forum and Stack Overflow",
      note: "Its Discourse forum is the place for help, while bug reports go to GitHub.",
      sources: [HOME, { name: "Matplotlib Discourse", url: "https://discourse.matplotlib.org/" }],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "It is a community project, maintained for and by its users.",
      sources: [HOME],
    },
    securityFixes: {
      value: "Published policy, reports via Tidelift",
      note: "Its policy lists the supported release lines, and Tidelift coordinates each fix and its disclosure.",
      sources: [SECURITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Free tutorials and cheat sheets on its site help teams learn it.",
      sources: [
        { name: "Matplotlib docs: tutorials", url: "https://matplotlib.org/stable/tutorials/index.html" },
        { name: "Matplotlib cheat sheets", url: "https://matplotlib.org/cheatsheets/" },
      ],
    },
    rendering: {
      value: "Agg raster, plus vector backends",
      note: "Agg draws PNG images, while vector backends write files such as PDF and SVG.",
      sources: [BACKENDS, INSTALL],
    },
    chartTypes: {
      value: "Wide range, no official count",
      note: "Its plot types page sorts them into five families, from pairwise data to 3D.",
      sources: [PLOT_TYPES],
    },
    maps: {
      value: "Through Cartopy, a separate package",
      note: "Cartopy builds on Matplotlib to draw maps, and Matplotlib lists it among third-party packages.",
      sources: [{ name: "Cartopy docs", url: "https://cartopy.readthedocs.io/stable/" }, THIRD_PARTY],
    },
    stock: {
      value: "Through mplfinance, a separate package",
      note: "mplfinance, kept under the Matplotlib GitHub organization, draws OHLC and candlestick charts.",
      sources: [{ name: "GitHub: matplotlib/mplfinance", url: "https://github.com/matplotlib/mplfinance" }, THIRD_PARTY],
    },
    gantt: {
      value: "Not built in",
      note: "Its broken_barh function draws rows of time bars, as its timing diagram example shows.",
      sources: [
        { name: "Matplotlib docs: broken_barh example", url: "https://matplotlib.org/stable/gallery/lines_bars_and_markers/broken_barh.html" },
        PLOT_TYPES,
      ],
    },
    gauges: {
      value: "Not built in",
      note: "Its plot types page lists no gauge or dial chart.",
      sources: [PLOT_TYPES],
    },
    frameworks: {
      value: "Jupyter and Python GUI toolkits",
      note: "It also renders charts inside web servers such as Flask, and in AI code sandboxes.",
      sources: [
        BACKENDS,
        WEB_SERVER,
        { name: "Claude docs: code execution tool", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool" },
        { name: "Google AI Studio docs: code execution", url: "https://aistudio.google.com/docs/code-execution" },
      ],
    },
    typescript: {
      value: "Not applicable, Python",
      note: "Since version 3.8, it ships type hints for most public APIs.",
      sources: [{ name: "Matplotlib docs: what's new in 3.8", url: "https://matplotlib.org/3.9.0/users/prev_whats_new/whats_new_3.8.0.html" }],
    },
    accessibility: {
      value: "Accessible color cycles",
      note: "Its petroff10 style, added in version 3.10, was built to be colorblind accessible.",
      sources: [
        { name: "Matplotlib docs: what's new in 3.10", url: "https://matplotlib.org/3.10.0/users/prev_whats_new/whats_new_3.10.0.html" },
        { name: "Matplotlib docs: Petroff style sheets", url: "https://matplotlib.org/stable/gallery/style_sheets/petroff10.html" },
      ],
    },
    export: {
      value: "PNG and SVG, plus PDF",
      note: "It also writes PostScript and PGF vector files.",
      sources: [BACKENDS, INSTALL],
    },
    since: {
      value: "2003",
      note: "John D. Hunter wrote it, and its original logo dates from 2003.",
      sources: [WIKIPEDIA, HISTORY],
    },
    maker: {
      value: "Matplotlib development team",
      note: "John D. Hunter started it, and NumFOCUS fiscally sponsors the project.",
      sources: [HISTORY, HOME, WIKIPEDIA],
    },
    largeData: {
      value: "Line simplification and chunking",
      note: "Its fast style sets both to speed up plotting large amounts of data.",
      sources: [{ name: "Matplotlib docs: performance", url: "https://matplotlib.org/stable/users/explain/artists/performance.html" }],
    },
    size: {
      value: "9 to 11 MB per wheel",
      note: "PyPI has a wheel for each platform, and those for version 3.11.2 range from 9.0 to 11.0 MB.",
      sources: [PYPI],
    },
    hosting: {
      value: "Runs wherever your Python runs",
      note: "It installs with pip or conda and renders charts locally, even inside a web server.",
      sources: [INSTALL, WEB_SERVER],
    },
  },
  strengths: [
    "It saves charts as vector PDF and SVG files, ready for papers and reports.",
    "Its plot types run from simple line charts to 3D surfaces.",
    "AI assistants chart with it, as Gemini's code execution renders graphs with Matplotlib and Claude's comes with it installed.",
    "It is free under a BSD-compatible license, and NumFOCUS sponsors it.",
  ],
  fusionFits: [
    "FusionCharts draws interactive charts right in the browser, which suits JavaScript web apps and dashboards.",
    "Gantt charts and gauges come ready-made in the FusionCharts package.",
    "Paid FusionCharts plans include technical support and a year of updates.",
  ],
  checked: "2026-12-24",
};
