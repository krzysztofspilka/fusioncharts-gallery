import { CDN, isBundledMap } from "@/lib/cdn";
import type { DocFramework } from "@/lib/docs/frameworks";
import { parseLiteral, type Literal } from "@/lib/docs/literal";
import { linkedTypes, needsOf } from "@/lib/docs/packs";
import { mapModuleName, PACK_MODULE, THEME_MODULE } from "@/lib/fusion-modules";
import { postInNewTab } from "@/lib/post-form";
import { REACT_FC_GUARD, REACT_FC_IMPORT } from "@/lib/react-snippet";
import type { CodeFile } from "@/lib/snippet-files";

/**
 * Writes an example of the docs out as a working program in each framework. An example is one object literal: the
 * options FusionCharts takes, plus three the docs add. `schema` and `data` describe a FusionTime table, and `actions`
 * holds buttons, each a function that gets the drawn chart. The program keeps the example's own text, comments included.
 */
export interface ExampleSource {
  title: string;
  /** The object literal. */
  source: string;
  height: number;
  /** Set for a FusionGrid, whose options are `schema`, `data` and the grid's own settings. */
  grid?: boolean;
  /** Rows of a data file the example names in `data`, for a project that has to bring the file along. */
  rows?: unknown[];
}

const EXTRA = new Set(["type", "width", "height", "dataFormat", "dataSource", "events", "link", "schema", "data", "actions", "renderAt"]);

/** Text cut out of indented code, moved to the left edge, with the braces of a block back under its first line. */
function dedent(text: string): string {
  const lines = text.split("\n");
  const depth = Math.min(...lines.slice(1).filter((line) => line.trim()).map((line) => line.search(/\S/)));
  return Number.isFinite(depth) ? lines.map((line, i) => (i ? line.slice(depth) : line)).join("\n") : text;
}

const indent = (text: string, by: number) => text.split("\n").map((line) => (line ? " ".repeat(by) + line : line)).join("\n");

/** A function's source as an expression: a method such as `click(chart) { … }` becomes `function click(chart) { … }`. */
function asExpression(code: string): string {
  if (/^(?:async\s+)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/.test(code)) return code;
  const [, wait = "", params] = /^(async\s+)?(?:"[^"]*"|'[^']*'|[\w$]+)\s*(\([\s\S]*)$/.exec(code) ?? [];
  return params ? `${wait}function ${params}` : code;
}

interface Program {
  type: string;
  height: string;
  imports: { name: string; path: string }[];
  /** The declarations every framework shares: the table's schema and rows, the data source, events and link settings. */
  setup: string;
  /** Options besides the usual ones, as `[name, code]`. */
  extra: [string, string][];
  events: boolean;
  link: boolean;
  actions: { name: string; label: string; code: string }[];
  file: string | null;
  needsFusionMaps: boolean;
}

function program({ source, height }: ExampleSource, literal: Literal = parseLiteral(source)): Program {
  const slice = (path: string) => {
    const span = literal.spans.get(path);
    return span ? dedent(source.slice(span.start, span.end)) : null;
  };
  const type = String(literal.value.type ?? "column2d");
  const { packs, map } = needsOf(type, linkedTypes(source));
  const chart = (literal.value.dataSource as { chart?: { theme?: unknown } } | undefined)?.chart;
  const theme = THEME_MODULE[String(chart?.theme)];
  const { data, schema } = literal.value;
  const file = typeof data === "string" ? data : null;
  const setup: string[] = [];
  if (schema) {
    setup.push(`const schema = ${slice("schema")};`);
    if (!file) setup.push(`const data = ${slice("data")};`);
    setup.push("// A time series reads its rows from a data table.\nconst table = new FusionCharts.DataStore().createDataTable(data, schema);");
  }
  let dataSource = slice("dataSource") ?? "{}";
  if (schema) dataSource = dataSource.replace("{", dataSource.includes("\n") ? "{\n  data: table," : "{ data: table,");
  setup.push(`const dataSource = ${dataSource};`);
  if (literal.value.events) setup.push(`const events = ${slice("events")};`);
  if (literal.value.link) setup.push(`const link = ${slice("link")};`);
  const actions = Object.keys((literal.value.actions as object | undefined) ?? {}).map((label, i) => ({ name: `action${i + 1}`, label, code: asExpression(dedent(literal.functions.get(`actions.${label}`) ?? "() => {}")) }));
  // Buttons have readable names in the code: "Add a point" is addAPoint.
  for (const action of actions) {
    const words = action.label.replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/);
    const name = words.map((word, i) => (i ? word[0].toUpperCase() + word.slice(1) : word.toLowerCase())).join("");
    if (/^[a-z]/.test(name)) action.name = name;
  }
  return {
    type,
    height: String(literal.value.height ?? height),
    imports: [
      ...packs.map((pack) => ({ name: PACK_MODULE[pack].name, path: `fusioncharts/${pack}` })),
      ...(map ? [{ name: mapModuleName(map), path: `${isBundledMap(map) ? "fusioncharts" : "fusionmaps"}/maps/es/fusioncharts.${map}` }] : []),
      ...(theme ? [{ name: theme.name, path: theme.path.replace("/themes/", "/themes/es/") }] : []),
    ],
    setup: setup.join("\n\n"),
    extra: Object.keys(literal.value).filter((key) => !EXTRA.has(key)).map((key) => [key, slice(key) ?? "null"]),
    events: Boolean(literal.value.events),
    link: Boolean(literal.value.link),
    actions,
    file,
    needsFusionMaps: map !== null && !isBundledMap(map),
  };
}

const modules = (p: Program, more: string[] = []) =>
  [
    ...more,
    `import FusionCharts from "fusioncharts/core";`,
    ...p.imports.map(({ name, path }) => `import ${name} from "${path}";`),
    ...(p.file ? [`import data from "./${p.file}";`] : []),
  ].join("\n");

const register = (p: Program) => ["FusionCharts", ...p.imports.map(({ name }) => name)].join(", ");

/** The options object after the data source, one per line. */
const options = (p: Program) => [...(p.events ? ["events"] : []), ...(p.link ? ["link"] : []), ...p.extra.map(([key, code]) => `${key}: ${code}`)];

const functions = (p: Program) => p.actions.map(({ name, code }) => (/^(?:async )?function \(/.test(code) ? code.replace("function (", `function ${name}(`) : `const ${name} = ${code};`)).join("\n\n");

const paragraphs = (...parts: string[]) => parts.filter(Boolean).join("\n\n");

function javascript(p: Program): CodeFile[] {
  const buttons = p.actions.map(({ name, label }) => `<button type="button" id="${name}">${label}</button>`);
  return [
    {
      name: "main.js",
      code: paragraphs(
        modules(p),
        p.imports.map(({ name }) => `FusionCharts.addDep(${name});`).join("\n"),
        p.setup,
        [
          "const chart = new FusionCharts({",
          `  type: "${p.type}",`,
          `  renderAt: "chart",`,
          `  width: "100%",`,
          `  height: ${p.height},`,
          `  dataFormat: "json",`,
          "  dataSource,",
          ...options(p).map((line) => `${indent(line, 2)},`),
          "});",
          "",
          "chart.render();",
        ].join("\n"),
        functions(p),
        p.actions.map(({ name }) => `document.getElementById("${name}").addEventListener("click", () => ${name}(chart));`).join("\n"),
      ),
    },
    {
      name: "index.html",
      code: [...buttons, `<div id="chart"></div>`, `<script type="module" src="./main.js"></script>`].join("\n"),
    },
  ];
}

function react(p: Program): CodeFile[] {
  const props = [`type="${p.type}"`, `width="100%"`, `height="${p.height}"`, `dataFormat="json"`, "dataSource={dataSource}", ...(p.events ? ["events={events}"] : []), ...(p.link ? ["link={link}"] : []), ...p.extra.map(([key, code]) => `${key}={${code}}`)];
  if (p.actions.length) props.push("onRender={(instance) => (chart.current = instance)}");
  const element = ["<ReactFC", ...props.map((prop) => indent(prop, 2)), "/>"].join("\n");
  const body = p.actions.length
    ? [
        "  const chart = useRef(null);",
        "",
        "  return (",
        "    <>",
        ...p.actions.map(({ name, label }) => [`      <button type="button" onClick={() => ${name}(chart.current)}>`, `        ${label}`, "      </button>"].join("\n")),
        indent(element, 6),
        "    </>",
        "  );",
      ].join("\n")
    : ["  return (", indent(element, 4), "  );"].join("\n");
  return [
    {
      name: "Chart.jsx",
      code: paragraphs(
        modules(p, [...(p.actions.length ? [`import { useRef } from "react";`] : []), REACT_FC_IMPORT]),
        `${REACT_FC_GUARD}\n\nReactFC.fcRoot(${register(p)});`,
        p.setup,
        functions(p),
        `export default function Chart() {\n${body}\n}`,
      ),
    },
  ];
}

function angular(p: Program): CodeFile[] {
  const inputs = [`type="${p.type}"`, `width="100%"`, `height="${p.height}"`, `dataFormat="json"`, `[dataSource]="dataSource"`, ...(p.events ? [`[events]="events"`] : []), ...(p.link ? [`[link]="link"`] : []), ...p.extra.map(([key]) => `[${key}]="${key}"`)];
  if (p.actions.length) inputs.push(`(initialized)="chart = $event.chart"`);
  const template = [
    ...p.actions.map(({ name, label }) => `<button type="button" (click)="${name}(chart)">${label}</button>`),
    "<fusioncharts",
    ...inputs.map((input) => indent(input, 2)),
    "></fusioncharts>",
  ].join("\n");
  const fields = ["dataSource = dataSource;", ...(p.events ? ["events: any = events;"] : []), ...(p.link ? ["link: any = link;"] : []), ...p.extra.map(([key, code]) => `${key} = ${code};`), ...(p.actions.length ? ["chart: any;", ...p.actions.map(({ name }) => `${name} = ${name};`)] : [])];
  // Parameters without a type fail a strict build, so they get one.
  const typed = (code: string) => code.replace(/((?:function|[A-Za-z_$][\w$]*)\s*)\(((?:\s*[A-Za-z_$][\w$]*\s*,?)+)\)(\s*(?:=>\s*)?\{)/g, (whole, name: string, params: string, end: string) => (/^(?:if|for|while|switch|catch|return)\b/.test(name) ? whole : `${name}(${params.split(",").filter((s) => s.trim()).map((s) => `${s.trim()}: any`).join(", ")})${end}`)).replace(/(^|[=(:,]\s*)\(((?:\s*[A-Za-z_$][\w$]*\s*,?)+)\)(\s*=>)/g, (_, before: string, params: string, arrow: string) => `${before}(${params.split(",").filter((s) => s.trim()).map((s) => `${s.trim()}: any`).join(", ")})${arrow}`);
  return [
    {
      name: "chart.component.ts",
      code: paragraphs(
        modules(p, [`import { Component } from "@angular/core";`, `import { FusionChartsModule } from "angular-fusioncharts";`]),
        `FusionChartsModule.fcRoot(${register(p)});`,
        p.events ? p.setup.replace(/const events = [\s\S]*?(?=\n\nconst link|$)/, typed) : p.setup,
        typed(functions(p)),
        ["@Component({", `  selector: "app-chart",`, "  imports: [FusionChartsModule],", "  template: `", indent(template, 4), "  `,", "})", "export class ChartComponent {", ...fields.map((field) => indent(field, 2)), "}"].join("\n"),
      ),
    },
    // FusionCharts has no types for its modules, and a strict project asks for them.
    { name: "fusioncharts.d.ts", code: ["fusioncharts", ...(p.needsFusionMaps ? ["fusionmaps"] : [])].map((name) => `declare module "${name}/*";`).join("\n") },
  ];
}

function vue(p: Program): CodeFile[] {
  const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const props = [`type="${p.type}"`, `width="100%"`, `height="${p.height}"`, `:data-source="dataSource"`, ...(p.events ? [`:events="events"`] : []), ...(p.link ? [`:link="link"`] : []), ...p.extra.map(([key]) => `:${kebab(key)}="${key}"`)];
  if (p.actions.length) props.unshift(`ref="chart"`);
  const lines = [...(p.actions.length ? [`import { ref } from "vue";`] : []), ...(p.setup.includes("FusionCharts.") || p.actions.some(({ code }) => code.includes("FusionCharts.")) ? [`import FusionCharts from "fusioncharts/core";`] : []), ...(p.file ? [`import data from "./${p.file}";`] : [])];
  const script = paragraphs(
    lines.join("\n"),
    p.setup,
    p.extra.map(([key, code]) => `const ${key} = ${code};`).join("\n"),
    p.actions.length ? "const chart = ref(null);" : "",
    functions(p),
  );
  const template = [
    ...p.actions.map(({ name, label }) => `<button type="button" @click="${name}(chart.chartObj)">${label}</button>`),
    "<fusioncharts",
    ...props.map((prop) => indent(prop, 2)),
    "/>",
  ].join("\n");
  const main = paragraphs(
    [`import { createApp } from "vue";`, `import VueFusionCharts from "vue-fusioncharts";`, modules({ ...p, file: null }), `import App from "./App.vue";`].join("\n"),
    `// Gives every component in the app a <fusioncharts> tag.\ncreateApp(App).use(VueFusionCharts, ${register(p)}).mount("#app");`,
  );
  return [
    { name: "App.vue", code: `<script setup>\n${script}\n</script>\n\n<template>\n${indent(template, 2)}\n</template>` },
    { name: "main.js", code: main },
  ];
}

/** The options `svelte-fusioncharts` takes as props, besides the ones every program writes. The chart object takes the others. */
const SVELTE_PROPS = new Set(["id", "className", "inlineStyle"]);

function svelte(p: Program): CodeFile[] {
  const props = p.extra.filter(([key]) => SVELTE_PROPS.has(key));
  const settings = p.extra.filter(([key]) => !SVELTE_PROPS.has(key));
  const bound = p.actions.length > 0 || p.events || p.link || settings.length > 0;
  const script = paragraphs(
    modules(p, [`import SvelteFC, { fcRoot } from "svelte-fusioncharts";`]),
    `fcRoot(${register(p)});`,
    p.setup,
    bound ? "let chart = $state.raw();" : "",
    p.events ? ["$effect(() => {", "  for (const [name, listener] of Object.entries(events)) chart?.addEventListener(name, listener);", "});"].join("\n") : "",
    p.link ? "$effect(() => {\n  chart?.configureLink(link);\n});" : "",
    settings.length ? `// The component has no prop for this, so the chart object takes it.\n$effect(() => {\n  chart?.configure({ ${settings.map(([key, code]) => `${key}: ${code}`).join(", ")} });\n});` : "",
    functions(p),
  );
  const element = ["<SvelteFC", `  type="${p.type}"`, ...props.map(([key, code]) => `  ${key}={${code}}`), `  width="100%"`, `  height="${p.height}"`, `  dataFormat="json"`, "  {dataSource}", ...(bound ? ["  bind:chart"] : []), "/>"].join("\n");
  const buttons = p.actions.map(({ name, label }) => `<button type="button" onclick={() => ${name}(chart)}>${label}</button>`);
  return [{ name: "Chart.svelte", code: [`<script>\n${indent(script, 2)}\n</script>`, "", ...buttons, element].join("\n") }];
}

/** A FusionGrid as a plain JavaScript program. The docs' own page on frameworks covers its React, Angular and Vue packages. */
function gridFiles({ source, height }: ExampleSource): CodeFile[] {
  const literal = parseLiteral(source);
  const slice = (path: string) => {
    const span = literal.spans.get(path)!;
    return dedent(source.slice(span.start, span.end));
  };
  const { data, events } = literal.value;
  const file = typeof data === "string" ? data : null;
  const settings = Object.keys(literal.value).filter((key) => !["schema", "data", "events", "actions"].includes(key));
  const actions = Object.keys((literal.value.actions as object | undefined) ?? {}).map((label, i) => ({ id: `button-${i + 1}`, label, code: asExpression(dedent(literal.functions.get(`actions.${label}`)!)) }));
  return [
    {
      name: "main.js",
      code: paragraphs(
        [`import FusionGrid from "fusiongrid";`, `import "fusiongrid/dist/fusiongrid.css";`, ...(file ? [`import data from "./${file}";`] : [])].join("\n"),
        `const schema = ${slice("schema")};`,
        file ? "" : `const data = ${slice("data")};`,
        "const table = new FusionGrid.DataStore().createDataTable(data, schema);",
        `const options = {${settings.length ? `\n${settings.map((key) => `  ${key}: ${indent(slice(key), 2).trimStart()},`).join("\n")}\n` : ""}};`,
        `const grid = new FusionGrid(document.getElementById("grid"), table, options);`,
        events ? Object.keys(events).map((name) => `grid.on("${name}", ${asExpression(dedent(literal.functions.get(`events.${name}`)!))});`).join("\n\n") : "",
        "grid.render();",
        actions.map(({ id, code }) => `document.getElementById("${id}").addEventListener("click", () => (${code})(grid));`).join("\n\n"),
      ),
    },
    { name: "index.html", code: [...actions.map(({ id, label }) => `<button type="button" id="${id}">${label}</button>`), `<div id="grid" style="height: ${height}px"></div>`, `<script type="module" src="./main.js"></script>`].join("\n") },
  ];
}

const WRITERS: Record<DocFramework, (p: Program) => CodeFile[]> = { javascript, react, angular, vue, svelte };

export const exampleFiles = (example: ExampleSource, framework: DocFramework): CodeFile[] => example.grid ? gridFiles(example) : WRITERS[framework](program(example));

/** What each framework's project needs besides FusionCharts itself. */
const PROJECT: Record<Exclude<DocFramework, "angular">, { needs: Record<string, string>; dev: Record<string, string>; plugin?: [string, string]; entry: string }> = {
  javascript: { needs: {}, dev: {}, entry: "" },
  react: {
    needs: { react: "^19.0.0", "react-dom": "^19.0.0", "react-fusioncharts": "^4.2.0" },
    dev: { "@vitejs/plugin-react": "^6.0.0" },
    plugin: ["react", "@vitejs/plugin-react"],
    entry: `import { createRoot } from "react-dom/client";\nimport Chart from "./Chart";\n\ncreateRoot(document.getElementById("app")).render(<Chart />);`,
  },
  vue: {
    needs: { vue: "^3.5.0", "vue-fusioncharts": "^3.4.0" },
    dev: { "@vitejs/plugin-vue": "^6.0.0" },
    plugin: ["vue", "@vitejs/plugin-vue"],
    entry: "",
  },
  svelte: {
    needs: { svelte: "^5.0.0", "svelte-fusioncharts": "^2.0.0" },
    dev: { "@sveltejs/vite-plugin-svelte": "^7.0.0" },
    plugin: ["{ svelte }", "@sveltejs/vite-plugin-svelte"],
    entry: `import { mount } from "svelte";\nimport Chart from "./Chart.svelte";\n\nmount(Chart, { target: document.getElementById("app") });`,
  },
};

const page = (title: string, body: string) =>
  `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1" />\n    <title>${title.replace(/[<&]/g, "")}</title>\n    <style>body { margin: 16px; font-family: system-ui, sans-serif; }</style>\n  </head>\n  <body>\n${indent(body, 4)}\n  </body>\n</html>`;

/** The files of a small Vite project that runs the example. Angular, whose tools are far heavier, opens as plain JavaScript. */
function exampleProject(example: ExampleSource, picked: DocFramework): Record<string, string> {
  if (example.grid) {
    const [main, index] = gridFiles(example);
    const { data } = parseLiteral(example.source).value;
    return {
      "package.json": JSON.stringify({ name: "fusiongrid-example", private: true, type: "module", scripts: { dev: "vite" }, dependencies: { fusiongrid: "^1.3.0" }, devDependencies: { vite: "^8.0.0" } }, null, 2),
      ".stackblitzrc": JSON.stringify({ installDependencies: true, startCommand: "npm run dev" }, null, 2),
      "index.html": page(example.title, index.code),
      "main.js": main.code,
      ...(typeof data === "string" && { [data]: JSON.stringify(example.rows ?? []) }),
    };
  }
  const p = program(example);
  const framework = picked === "angular" ? "javascript" : picked;
  const { needs, dev, plugin, entry } = PROJECT[framework];
  const files = WRITERS[framework](p);
  const main = framework === "react" ? "main.jsx" : "main.js";
  const out: Record<string, string> = {
    "package.json": JSON.stringify(
      {
        name: "fusioncharts-example",
        private: true,
        type: "module",
        scripts: { dev: "vite" },
        dependencies: { fusioncharts: `^${CDN.slice(CDN.lastIndexOf("/") + 1)}`, ...(p.needsFusionMaps ? { fusionmaps: "^4.1.0" } : {}), ...needs },
        devDependencies: { vite: "^8.0.0", ...dev },
      },
      null,
      2,
    ),
    ".stackblitzrc": JSON.stringify({ installDependencies: true, startCommand: "npm run dev" }, null, 2),
  };
  if (plugin) {
    const [name, from] = plugin;
    const exclude = framework === "svelte" ? `\n  optimizeDeps: { exclude: ["svelte-fusioncharts"] },` : "";
    out["vite.config.js"] = `import { defineConfig } from "vite";\nimport ${name} from "${from}";\n\nexport default defineConfig({\n  plugins: [${name.replace(/[{} ]/g, "")}()],${exclude}\n});`;
  }
  if (framework === "javascript") {
    out["index.html"] = page(example.title, files[1].code);
    out["main.js"] = files[0].code;
  } else {
    out["index.html"] = page(example.title, `<div id="app"></div>\n<script type="module" src="/src/${main}"></script>`);
    if (entry) out[`src/${main}`] = entry;
    for (const file of files) out[`src/${file.name}`] = file.code;
  }
  if (p.file) out[framework === "javascript" ? p.file : `src/${p.file}`] = JSON.stringify(example.rows ?? []);
  return out;
}

export function openExample(example: ExampleSource, framework: DocFramework): void {
  const files = exampleProject(example, framework);
  postInNewTab("https://stackblitz.com/run", {
    "project[title]": `FusionCharts | ${example.title}`,
    "project[description]": `${example.title}, drawn with FusionCharts`,
    "project[template]": "node",
    ...Object.fromEntries(Object.entries(files).map(([name, code]) => [`project[files][${name}]`, code])),
  });
}
