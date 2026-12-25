// Writes THIRD-PARTY-NOTICES.md: the software the built site sends to the browser, with each licence.
//
// It reads package.json and the installed packages in node_modules, so run it after `pnpm install`, whenever a
// production dependency is added, removed or updated:
//
//   node scripts/third-party-notices.mjs           rewrites THIRD-PARTY-NOTICES.md
//   node scripts/third-party-notices.mjs --check   exits with 1 when the file is out of date
//
// Every production dependency in package.json must be listed below, in BROWSER or in BUILD_ONLY, or the script stops.
// That way a new dependency gets a decision: does it reach visitors or not?
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "THIRD-PARTY-NOTICES.md");

/**
 * What the site sends to the browser. `walk` adds every runtime dependency the package declares, and theirs in turn.
 * Without it, only the package's own browser code ships, and its dependencies run at build time.
 */
const BROWSER = [
  { name: "astro", walk: false, use: "The script that starts each interactive part of a page" },
  { name: "@astrojs/react", walk: false, use: "The script that starts React in each interactive part" },
  { name: "react", walk: true, use: "The interactive parts" },
  { name: "react-dom", walk: true, use: "The interactive parts" },
  { name: "fusioncharts", walk: true, use: "Every chart and map" },
  { name: "react-fusioncharts", walk: true, use: "Every chart and map, in React" },
  { name: "lucide-react", walk: true, use: "Icons on the dashboards" },
  { name: "d3-geo", walk: true, use: "The globes and the home page's maps" },
  { name: "d3-hierarchy", walk: true, use: "Tree layouts in the chart demos" },
  { name: "d3-voronoi-treemap", walk: true, use: "The Voronoi treemap demo" },
  { name: "topojson-client", walk: true, use: "The globes and the home page's maps" },
  { name: "world-atlas", walk: true, use: "Country outlines for the globes" },
  { name: "@base-ui/react", walk: true, use: "The shadcn/ui integration" },
  { name: "@tanstack/react-query", walk: true, use: "The TanStack integration" },
  { name: "@tanstack/react-table", walk: true, use: "The TanStack integration" },
  { name: "zustand", walk: true, use: "The Zustand integration" },
  { name: "axios", walk: true, use: "The Axios integration" },
  { name: "@reduxjs/toolkit", walk: true, use: "The Redux Toolkit integration" },
  { name: "react-redux", walk: true, use: "The Redux Toolkit integration" },
  { name: "react-hook-form", walk: true, use: "The React Hook Form and Zod integration" },
  { name: "@hookform/resolvers", walk: true, use: "The React Hook Form and Zod integration" },
  { name: "zod", walk: true, use: "The React Hook Form and Zod integration" },
  { name: "nuqs", walk: true, use: "The nuqs integration" },
  { name: "@mui/material", walk: true, use: "The MUI integration" },
  { name: "@emotion/react", walk: true, use: "The MUI integration" },
  { name: "@emotion/styled", walk: true, use: "The MUI integration" },
  { name: "motion", walk: true, use: "The Motion integration" },
  { name: "@dnd-kit/core", walk: true, use: "The dnd-kit integration" },
  { name: "@dnd-kit/sortable", walk: true, use: "The dnd-kit integration" },
  { name: "@dnd-kit/utilities", walk: true, use: "The dnd-kit integration" },
  { name: "react-resizable-panels", walk: true, use: "The react-resizable-panels integration" },
  { name: "i18next", walk: true, use: "The i18next integration" },
  { name: "react-i18next", walk: true, use: "The i18next integration" },
  { name: "@fontsource/inter", walk: false, use: "The site's text font" },
  { name: "@fontsource/instrument-serif", walk: false, use: "The home page's serif font" },
  { name: "@fontsource-variable/bricolage-grotesque", walk: false, use: "The home page's display font" },
];

/** Production dependencies that never reach the browser, and what they do. */
const BUILD_ONLY = {
  sharp: "Draws the share images at build time",
};

const LICENCE_FILE = /^(licen[cs]e|copying|notice)(\..*)?$/i;

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/** Finds an installed package the way Node does: in node_modules folders from `from` upwards. */
function locate(name, from) {
  let dir = from;
  for (;;) {
    if (!dir.endsWith("/node_modules")) {
      const candidate = join(dir, "node_modules", name);
      if (existsSync(join(candidate, "package.json"))) return realpathSync(candidate);
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

const isFusionCharts = (name) => name === "fusioncharts" || name.startsWith("@fusioncharts/");

function licenceOf(pkg) {
  if (isFusionCharts(pkg.name)) return "Commercial";
  const value = pkg.license ?? pkg.licenses;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map((item) => item.type ?? item).join(" OR ");
  if (value && typeof value === "object") return value.type ?? "Unknown";
  return "Unknown";
}

function licenceText(dir) {
  const files = readdirSync(dir).filter((file) => LICENCE_FILE.test(file)).sort();
  return files.map((file) => readFileSync(join(dir, file), "utf8").replace(/\r\n?/g, "\n").trim()).join("\n\n");
}

function collect() {
  const root = readJson(join(ROOT, "package.json"));
  const declared = Object.keys(root.dependencies ?? {});
  const browserNames = new Set(BROWSER.map((entry) => entry.name));
  const missing = declared.filter((name) => !browserNames.has(name) && !(name in BUILD_ONLY));
  const stale = [...browserNames, ...Object.keys(BUILD_ONLY)].filter((name) => !declared.includes(name));
  if (missing.length > 0 || stale.length > 0) {
    const lines = [
      ...missing.map((name) => `  ${name} is a production dependency: add it to BROWSER or BUILD_ONLY.`),
      ...stale.map((name) => `  ${name} is no longer a production dependency: remove it from the script.`),
    ];
    throw new Error(`scripts/third-party-notices.mjs is out of step with package.json:\n${lines.join("\n")}`);
  }

  const packages = new Map();
  const visit = (name, from, via, use, walk) => {
    const dir = locate(name, from);
    if (!dir) throw new Error(`${name} is not installed. Run pnpm install first.`);
    const pkg = readJson(join(dir, "package.json"));
    const key = `${pkg.name}@${pkg.version}`;
    const known = packages.get(key);
    if (known) {
      if (via) known.via.add(via);
      return;
    }
    packages.set(key, {
      name: pkg.name,
      version: pkg.version,
      licence: licenceOf(pkg),
      text: isFusionCharts(pkg.name) ? "" : licenceText(dir),
      use,
      via: new Set(via ? [via] : []),
    });
    if (!walk) return;
    for (const dependency of Object.keys(pkg.dependencies ?? {}).sort()) visit(dependency, dir, pkg.name, null, true);
  };
  for (const entry of BROWSER) visit(entry.name, ROOT, null, entry.use, entry.walk);
  return [...packages.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

function render(packages) {
  const fusion = packages.filter((pkg) => isFusionCharts(pkg.name));
  const fonts = packages.filter((pkg) => pkg.licence === "OFL-1.1");
  const open = packages.filter((pkg) => !isFusionCharts(pkg.name) && pkg.licence !== "OFL-1.1");
  const row = (pkg) => {
    const why = pkg.use ?? `Used by ${[...pkg.via].sort().join(", ")}`;
    return `| \`${pkg.name}\` | ${pkg.version} | ${pkg.licence} | ${why} |`;
  };
  const table = (list) => ["| Package | Version | Licence | Why it ships |", "| --- | --- | --- | --- |", ...list.map(row)];

  // Packages whose licence files say exactly the same thing share one copy of the text.
  const groups = new Map();
  for (const pkg of open) {
    const text = pkg.text || `No licence file comes with this package. Its package.json names the ${pkg.licence} licence.`;
    const group = groups.get(text) ?? [];
    group.push(pkg);
    groups.set(text, group);
  }
  const texts = [...groups.entries()]
    .map(([text, list]) => ({ text, list }))
    .sort((a, b) => a.list[0].name.localeCompare(b.list[0].name));

  const lines = [
    "# Third-party notices",
    "",
    "The FusionCharts website sends the software below to visitors' browsers. This file lists each package with its licence, and reproduces the copyright and licence notices that the open-source licences ask for.",
    "",
    "`scripts/third-party-notices.mjs` writes this file from `package.json` and the installed packages. Run `node scripts/third-party-notices.mjs` after any change to a production dependency. Don't edit it by hand.",
    "",
    "The list follows each package's declared runtime dependencies. It can include a few that the bundler leaves out, such as a command-line helper.",
    "",
    "## FusionCharts",
    "",
    "FusionCharts is commercial software by FusionCharts, Inc. It is not open source. The site uses it under a FusionCharts licence. The terms are at https://www.ideracorp.com/legal/FusionCharts, and licences at https://www.fusioncharts.com/buy/. Without a licence key at build time, every chart carries the FusionCharts trial mark.",
    "",
    ...table(fusion),
    "",
    "## Fonts",
    "",
    "The fonts are served from the site itself, under the SIL Open Font License 1.1. Their notices follow in full.",
    "",
    ...table(fonts),
    "",
    ...fonts.flatMap((pkg) => [`### ${pkg.name} ${pkg.version}`, "", "```text", pkg.text, "```", ""]),
    "## Open-source packages",
    "",
    ...table(open),
    "",
    "## Licence texts",
    "",
    "Each text below covers the packages named above it.",
    "",
    ...texts.flatMap(({ text, list }) => [
      `### ${list.map((pkg) => `${pkg.name} ${pkg.version}`).join(", ")}`,
      "",
      "```text",
      text,
      "```",
      "",
    ]),
    "## Used only to build the site",
    "",
    "These production dependencies run while the site is built. None of their code reaches visitors.",
    "",
    "| Package | Licence | What it does |",
    "| --- | --- | --- |",
    ...Object.entries(BUILD_ONLY)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, use]) => {
        const dir = locate(name, ROOT);
        return `| \`${name}\` | ${dir ? licenceOf(readJson(join(dir, "package.json"))) : "Unknown"} | ${use} |`;
      }),
    "| `astro`, `@astrojs/react` | MIT | Build the pages. Only their small start-up scripts, listed above, reach visitors |",
    "",
  ];
  return lines.join("\n");
}

const output = render(collect());
if (process.argv.includes("--check")) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== output) {
    console.error("THIRD-PARTY-NOTICES.md is out of date. Run node scripts/third-party-notices.mjs.");
    process.exit(1);
  }
  console.log("THIRD-PARTY-NOTICES.md is up to date.");
} else {
  writeFileSync(OUT, output);
  console.log(`Wrote THIRD-PARTY-NOTICES.md with ${output.split("\n").length} lines.`);
}
