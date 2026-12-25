import { apiReferenceUrl } from "@/lib/api-reference";
import { CDN } from "@/lib/cdn";
import { DOCS_URL } from "@/lib/site";
import { FONTS, paletteFor, type Density, type Mode, type Theme } from "@/lib/builder/presets";
import { hexToHsl, hslToHex, isHex } from "@/lib/builder/palette";
import { REACT_FC_GUARD, REACT_FC_IMPORT, typeDeclarations } from "@/lib/react-snippet";
import { SVELTE_FC_IMPORT, svelteScript } from "@/lib/svelte-snippet";
import { LATEST_CDN, taskAndRules } from "@/lib/ai-prompt";

export type BuilderType = "column" | "bar" | "line" | "area" | "spline" | "stacked" | "stackedarea" | "combo" | "pie" | "doughnut" | "radar";

export const CHART_TYPES: { id: BuilderType; label: string; alias: string; glyph: string }[] = [
  { id: "column", label: "Column", alias: "mscolumn2d", glyph: "mscolumn2d" },
  { id: "bar", label: "Bar", alias: "msbar2d", glyph: "bar2d" },
  { id: "line", label: "Line", alias: "msline", glyph: "msline" },
  { id: "area", label: "Area", alias: "msarea", glyph: "msarea" },
  { id: "spline", label: "Spline", alias: "msspline", glyph: "msspline" },
  { id: "stacked", label: "Stacked", alias: "stackedcolumn2d", glyph: "stackedcolumn2d" },
  { id: "stackedarea", label: "Stacked area", alias: "stackedarea2d", glyph: "stackedarea2d" },
  { id: "combo", label: "Combo", alias: "mscombi2d", glyph: "mscombi2d" },
  { id: "pie", label: "Pie", alias: "pie2d", glyph: "pie2d" },
  { id: "doughnut", label: "Doughnut", alias: "doughnut2d", glyph: "doughnut2d" },
  { id: "radar", label: "Radar", alias: "radar", glyph: "radar" },
];

export interface BuilderData {
  categories: string[];
  series: { name: string; values: number[] }[];
}

export const SAMPLE_DATA: BuilderData = {
  categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  series: [
    { name: "Online", values: [42, 48, 45, 56, 61, 70] },
    { name: "Retail", values: [30, 33, 37, 35, 41, 44] },
    { name: "Partners", values: [18, 21, 20, 26, 29, 33] },
  ],
};

export function aliasFor(type: BuilderType): string {
  return CHART_TYPES.find((t) => t.id === type)?.alias ?? "mscolumn2d";
}

const MARGINS: Record<Density, number> = { compact: 4, default: 12, comfortable: 24 };

const alpha = (n: number) => String(Math.round(n));

export function themeAttrs(theme: Theme, mode: Mode): Record<string, string> {
  const s = theme.surfaces[mode];
  const font = FONTS.find((f) => f.id === theme.font)?.stack ?? FONTS[0].stack;
  const m = MARGINS[theme.density];
  return {
    paletteColors: paletteFor(theme, mode).join(","),
    bgColor: s.background,
    bgAlpha: "100",
    canvasBgAlpha: "0",
    showBorder: "0",
    showCanvasBorder: "0",
    baseFont: font,
    baseFontSize: String(theme.fontSize),
    baseFontColor: s.muted,
    outCnvBaseFont: font,
    outCnvBaseFontColor: s.muted,
    labelFontColor: s.muted,
    valueFontColor: s.text,
    captionFont: font,
    captionFontColor: s.text,
    captionFontSize: String(theme.fontSize + 4),
    captionFontBold: "1",
    subCaptionFontColor: s.muted,
    xAxisNameFontColor: s.muted,
    yAxisNameFontColor: s.muted,
    legendItemFontColor: s.text,
    legendBgAlpha: "0",
    legendBorderAlpha: "0",
    legendShadow: "0",
    showLegend: theme.legend === "none" ? "0" : "1",
    legendPosition: theme.legend === "none" ? "bottom" : theme.legend,
    divLineColor: s.grid,
    divLineAlpha: theme.gridH ? alpha(theme.gridAlpha) : "0",
    divLineDashed: theme.gridDashed ? "1" : "0",
    divLineDashLen: "4",
    divLineDashGap: "4",
    // FusionCharts reads the vertical grid from a line count; `dataSourceFor` sets it to one line between categories.
    numVDivLines: theme.gridV ? "5" : "0",
    vDivLineColor: s.grid,
    vDivLineAlpha: alpha(theme.gridAlpha),
    vDivLineDashed: theme.gridDashed ? "1" : "0",
    showAlternateHGridColor: "0",
    showAlternateVGridColor: "0",
    usePlotGradientColor: theme.gradient ? "1" : "0",
    plotGradientColor: s.background,
    plotFillAlpha: alpha(theme.fillAlpha),
    showPlotBorder: theme.border ? "1" : "0",
    plotBorderColor: s.background,
    plotBorderThickness: "1.5",
    lineThickness: String(theme.lineWidth),
    drawAnchors: theme.anchors ? "1" : "0",
    anchorRadius: String(theme.anchorRadius),
    anchorBgColor: s.background,
    anchorBorderThickness: "2",
    showValues: theme.values ? "1" : "0",
    toolTipBgColor: s.text,
    toolTipColor: s.background,
    toolTipBorderColor: s.text,
    toolTipBorderRadius: "6",
    toolTipPadding: "8",
    showHoverEffect: "1",
    plotHoverEffect: "1",
    crossLineColor: paletteFor(theme, mode)[0] ?? s.text,
    crossLineAlpha: mode === "dark" ? "16" : "12",
    plotFillHoverAlpha: "100",
    columnHoverAlpha: "100",
    barHoverAlpha: "100",
    animation: theme.animation ? "1" : "0",
    chartLeftMargin: String(m),
    chartRightMargin: String(m),
    chartTopMargin: String(m),
    chartBottomMargin: String(m),
    canvasPadding: String(Math.round(m / 2)),
  };
}

function hoverShade(hex: string, dark: boolean): string {
  if (!isHex(hex)) return hex;
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, l: dark ? Math.min(88, hsl.l + 10) : Math.max(12, hsl.l - 9) });
}

/**
 * A chart's data source in the editor's sample data, with `chart` as its attributes. The grid lines a chart sets itself
 * are worked out from `settings`, the theme's own attributes: the preview passes them as `chart`, and exported code,
 * whose chart names only the theme, passes them apart.
 */
export function dataSourceFor(
  type: BuilderType,
  data: BuilderData,
  chart: Record<string, string>,
  title: string,
  settings: Record<string, string> = chart,
): Record<string, unknown> {
  const head = { ...chart, caption: title };
  const dark = isHex(chart.bgColor ?? "") && hexToHsl(chart.bgColor).l < 50;
  const palette = (chart.paletteColors ?? "").split(",").filter(Boolean);
  const hover = (i: number) => (palette.length ? hoverShade(palette[i % palette.length], dark) : undefined);
  if (type === "pie" || type === "doughnut") {
    const first = data.series[0] ?? { name: "", values: [] };
    return {
      chart: { ...head, subCaption: first.name, showPercentValues: "1", enableSmartLabels: "1", ...(type === "doughnut" ? { doughnutRadius: "55%" } : {}) },
      data: data.categories.map((label, i) => ({ label, value: String(first.values[i] ?? 0), ...(hover(i) ? { hoverColor: hover(i) } : {}) })),
    };
  }
  // One vertical line between each pair of categories. A bar chart lies on its side: its value lines run up the
  // screen and its category lines across, so the two grid switches swap to keep meaning what they show.
  const between = String(Math.max(1, data.categories.length - 1));
  const vertical = (settings.numVDivLines ?? "0") !== "0";
  const horizontal = (settings.divLineAlpha ?? "0") !== "0";
  const grid =
    type === "bar"
      ? { divLineAlpha: vertical ? (settings.vDivLineAlpha ?? "0") : "0", numVDivLines: horizontal ? between : "0" }
      : { numVDivLines: vertical ? between : "0" };
  return {
    chart: { ...head, ...grid },
    categories: [{ category: data.categories.map((label) => ({ label })) }],
    dataset: data.series.map((s, i) => ({
      seriesname: s.name,
      ...(hover(i) ? { hoverColor: hover(i), anchorBgHoverColor: hover(i), anchorBorderHoverColor: hover(i) } : {}),
      ...(type === "combo" && i > 0 ? { renderAs: "line" } : {}),
      data: s.values.map((v) => ({ value: String(v) })),
    })),
  };
}

type Setting = "gradient" | "border" | "anchors" | "anchorRadius" | "lineWidth" | "grid";

const MARKED: BuilderType[] = ["line", "spline", "area", "stackedarea", "combo", "radar"];
const LINED: BuilderType[] = ["line", "spline", "combo"];

/** Why a setting does nothing for a chart type, so the editor can dim it rather than seem broken. */
export function unusedSettings(type: BuilderType, theme: Theme): Partial<Record<Setting, string>> {
  const name = CHART_TYPES.find((t) => t.id === type)?.label ?? "This";
  const out: Partial<Record<Setting, string>> = {};
  if (type === "line" || type === "spline") out.gradient = out.border = `${name} charts have no filled shapes`;
  if (!MARKED.includes(type)) out.anchors = out.anchorRadius = `${name} charts have no point markers`;
  else if (!theme.anchors) out.anchorRadius = "Turn on point markers to size them";
  if (!LINED.includes(type)) out.lineWidth = `${name} charts draw no lines`;
  if (type === "pie" || type === "doughnut") out.grid = `${name} charts have no grid`;
  return out;
}

export function themeName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "my-theme";
}

function camel(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

export type ExportFramework = "react" | "typescript" | "angular" | "svelte" | "javascript" | "html" | "prompt";

/** The Theme Editor's code tabs, in the order the chart pages use. */
export const EXPORT_FRAMEWORKS: { id: ExportFramework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "svelte", label: "Svelte" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML" },
  { id: "prompt", label: "AI prompt" },
];

export interface ExportFile {
  name: string;
  code: string;
}

export interface ExportInput {
  theme: Theme;
  mode: Mode;
  type: BuilderType;
  data: BuilderData;
  title: string;
  name: string;
}

type PackRef = { name: string; path: string; es: string; cdn: string };

const PACK_OF: Record<BuilderType, PackRef> = Object.fromEntries(
  CHART_TYPES.map((t) => [
    t.id,
    t.id === "radar"
      ? { name: "PowerCharts", path: "fusioncharts/fusioncharts.powercharts", es: "fusioncharts/powercharts", cdn: `${CDN}/fusioncharts.powercharts.js` }
      : { name: "Charts", path: "fusioncharts/fusioncharts.charts", es: "fusioncharts/charts", cdn: `${CDN}/fusioncharts.charts.js` },
  ]),
) as Record<BuilderType, PackRef>;

const indent = (code: string, n: number) => code.replace(/\n/g, `\n${" ".repeat(n)}`);

function themeObject(input: ExportInput, id: string): string {
  const attrs = themeAttrs(input.theme, input.mode);
  return [
    `const ${id} = {`,
    `  name: "${id}",`,
    `  type: "theme",`,
    "  extension: {",
    `    name: "${input.name}",`,
    "    theme: {",
    "      base: {",
    `        chart: ${indent(JSON.stringify(attrs, null, 2), 8)},`,
    "      },",
    "    },",
    "  },",
    "};",
  ].join("\n");
}

/**
 * The exported chart names the theme and nothing else, but for the grid lines it sets itself, which win over the
 * theme's: they come from the theme's settings, as in the preview.
 */
function exportDataSource(input: ExportInput) {
  return dataSourceFor(input.type, input.data, { theme: input.name }, input.title, themeAttrs(input.theme, input.mode));
}

/** Theme attributes worth a line in the AI prompt, with what each one does. */
const THEME_NOTES: [string, string][] = [
  ["paletteColors", "The series colors, in order."],
  ["bgColor", "The chart background."],
  ["baseFont", "The font for all text."],
  ["baseFontSize", "The size of most text, in pixels."],
  ["captionFontSize", "The size of the title."],
  ["divLineAlpha", "How strong the horizontal grid lines are. 0 hides them."],
  ["divLineDashed", "Dashed grid lines when 1."],
  ["plotFillAlpha", "How solid columns and areas are."],
  ["lineThickness", "The width of lines."],
  ["drawAnchors", "Point markers on lines when 1."],
  ["showValues", "Value labels on the plot when 1."],
  ["legendPosition", "Where the legend sits."],
  ["toolTipBgColor", "The tooltip background."],
];

/** The AI prompt for the Theme Editor: the theme the user built, how to register it and what it sets. */
function themePrompt(input: ExportInput, id: string, pack: PackRef, alias: string): string {
  const attrs = themeAttrs(input.theme, input.mode);
  const label = CHART_TYPES.find((t) => t.id === input.type)?.label ?? "Column";
  const sections = [
    [`# Apply the "${input.name}" FusionCharts theme`, "", "Paste this into your AI coding assistant to use the theme you built in the Theme Editor."],
    ["## What to build", "", `A FusionCharts theme named \`${input.name}\`, for the ${input.mode} mode. Show it on a ${label.toLowerCase()} chart, type alias \`${alias}\`.`],
    [
      "## Setup",
      "",
      `- Use the latest FusionCharts. Install \`fusioncharts\` from npm, or load \`${LATEST_CDN}/fusioncharts.js\` from the FusionCharts CDN.`,
      `- Load \`${pack.path}\` as \`${pack.name}\` for the \`${alias}\` chart.`,
    ],
    ["## Define the theme", "", `Save this as \`${input.name}.theme.js\`:`, "", "```js", `${themeObject(input, id)}\n\nexport default ${id};`, "```"],
    [
      "## Register it",
      "",
      `- Register \`${id}\` with FusionCharts once, like a chart module. Pass it to \`FusionCharts.addDep\`, or to \`fcRoot\` in a framework wrapper.`,
      `- Then set \`theme\` to "${input.name}" in the \`chart\` object of each dataSource.`,
      "- Attributes a chart sets itself win over the theme.",
    ],
    ["## What it sets", "", ...THEME_NOTES.filter(([key]) => key in attrs).map(([key, note]) => `- \`${key}\` is ${JSON.stringify(attrs[key])}. ${note}`)],
    ["## References", "", `- API reference: ${apiReferenceUrl(alias)}`, `- Docs: ${DOCS_URL}`],
    taskAndRules("Apply this theme to the charts in [my app], built with [framework]."),
  ];
  return sections.map((s) => s.join("\n")).join("\n\n");
}

export function exportFiles(framework: ExportFramework, input: ExportInput): ExportFile[] {
  const id = `${camel(input.name)}Theme`;
  const pack = PACK_OF[input.type];
  const alias = aliasFor(input.type);
  const ds = `const dataSource = ${JSON.stringify(exportDataSource(input), null, 2)};`;
  const themeModule = (ext: "js" | "ts") => ({ name: `${input.name}.theme.${ext}`, code: `${themeObject(input, id)}\n\nexport default ${id};` });
  const imports = [`import FusionCharts from "fusioncharts";`, `import ${pack.name} from "${pack.path}";`, `import ${id} from "./${input.name}.theme";`];
  const reactComponent = [
    REACT_FC_IMPORT,
    `import FusionCharts from "fusioncharts/core";`,
    `import ${pack.name} from "${pack.es}";`,
    `import ${id} from "./${input.name}.theme";`,
    "",
    REACT_FC_GUARD,
    "",
    `ReactFC.fcRoot(FusionCharts, ${pack.name}, ${id});`,
    "",
    ds,
    "",
    "export default function Chart() {",
    `  return <ReactFC type="${alias}" width="100%" height="420" dataFormat="json" dataSource={dataSource} />;`,
    "}",
  ].join("\n");

  switch (framework) {
    case "react":
      return [themeModule("js"), { name: "Chart.jsx", code: reactComponent }];
    case "typescript":
      return [themeModule("ts"), typeDeclarations(false), { name: "Chart.tsx", code: reactComponent }];
    case "angular":
      return [
        themeModule("ts"),
        {
          name: "chart.component.ts",
          code: [
            `import { Component } from "@angular/core";`,
            `import { FusionChartsModule } from "angular-fusioncharts";`,
            ...imports,
            "",
            `FusionChartsModule.fcRoot(FusionCharts, ${pack.name}, ${id});`,
            "",
            ds,
            "",
            "@Component({",
            `  selector: "app-chart",`,
            "  standalone: true,",
            "  imports: [FusionChartsModule],",
            `  template: \`<fusioncharts type="${alias}" width="100%" height="420" dataFormat="json" [dataSource]="dataSource"></fusioncharts>\`,`,
            "})",
            "export class ChartComponent {",
            "  dataSource = dataSource;",
            "}",
          ].join("\n"),
        },
      ];
    case "svelte":
      return [
        themeModule("js"),
        {
          name: "App.svelte",
          code: [
            svelteScript([
              ...imports,
              SVELTE_FC_IMPORT,
              "",
              `fcRoot(FusionCharts, ${pack.name}, ${id});`,
              "",
              ds,
              "",
              "const chartConfigs = {",
              `  type: "${alias}",`,
              `  width: "100%",`,
              `  height: "420",`,
              `  dataFormat: "json",`,
              "  dataSource,",
              "};",
            ]),
            "",
            "<SvelteFC {...chartConfigs} />",
          ].join("\n"),
        },
      ];
    case "prompt":
      return [{ name: "prompt.md", code: themePrompt(input, id, pack, alias) }];
    case "javascript":
      return [
        themeModule("js"),
        {
          name: "index.html",
          code: ["<!doctype html>", `<html lang="en">`, "  <body>", `    <div id="chart-container"></div>`, `    <script type="module" src="./main.js"></script>`, "  </body>", "</html>"].join("\n"),
        },
        {
          name: "main.js",
          code: [
            ...imports,
            "",
            `${pack.name}(FusionCharts);`,
            `FusionCharts.addDep(${id});`,
            "",
            ds,
            "",
            "const chart = new FusionCharts({",
            `  type: "${alias}",`,
            `  renderAt: "chart-container",`,
            `  width: "100%",`,
            `  height: "420",`,
            `  dataFormat: "json",`,
            "  dataSource,",
            "});",
            "",
            "chart.render();",
          ].join("\n"),
        },
      ];
    case "html":
      return [
        {
          name: "index.html",
          code: [
            "<!doctype html>",
            `<html lang="en">`,
            "  <head>",
            `    <meta charset="utf-8" />`,
            `    <title>${input.title}</title>`,
            `    <script src="${CDN}/fusioncharts.js"></script>`,
            `    <script src="${pack.cdn}"></script>`,
            "  </head>",
            "  <body>",
            `    <div id="chart-container"></div>`,
            "    <script>",
            `      ${indent(themeObject(input, id), 6)}`,
            "",
            `      FusionCharts.addDep(${id});`,
            "",
            `      ${indent(ds, 6)}`,
            "",
            "      FusionCharts.ready(function () {",
            "        const chart = new FusionCharts({",
            `          type: "${alias}",`,
            `          renderAt: "chart-container",`,
            `          width: "100%",`,
            `          height: "420",`,
            `          dataFormat: "json",`,
            "          dataSource: dataSource,",
            "        });",
            "        chart.render();",
            "      });",
            "    </script>",
            "  </body>",
            "</html>",
          ].join("\n"),
        },
      ];
  }
}
