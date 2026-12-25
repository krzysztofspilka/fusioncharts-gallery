import type { CodeFile, SnippetSource } from "@/lib/chart-export";
import type { Package } from "@/lib/builders/shared";
import type { CsvSetup } from "@/lib/data-sources/csv-setup";
import { xmlWithLook } from "@/lib/data-sources/look";
import {
  CSV_SAMPLES,
  GEOJSON_FILE,
  JSON_SAMPLE,
  JSONP_CALLBACK,
  JSONP_FILES,
  LIVE_CAPTION,
  LIVE_SCHEMA,
  MAP_BANDS,
  MAP_CAPTION,
  MAP_REGIONS,
  ODATA_CAPTION,
  ODATA_QUERIES,
  POLL_CAPTION,
  POLL_SECONDS,
  PUSH_CAPTION,
  PUSH_RANGE,
  RECORDS_SAMPLE,
  SALES_CAPTION,
  SALES_FILES,
  SAMPLE_FILES,
  SAMPLE_TABLES,
  SHEET_ADDRESS,
  SHEET_CAPTION,
  TABLE_CAPTION,
  TABLE_SAMPLE,
  TOPOJSON_FILE,
  TOPOJSON_OBJECT,
  XML_SAMPLE,
  fileName,
  liveRows,
  type SampleTable,
} from "@/lib/data-sources/samples";
import { FEED_PATH, FEED_SERIES } from "@/lib/edge/sample-feed";
import { NOVA_THEME, novaTokens, type ChartMode } from "@/lib/skins";

/**
 * The code of each data source page, as the Code and Install tabs show it. A page that runs in the browser gives
 * the same kind of source a chart page does, so it gets its code in every framework, the install steps and, where the
 * code stands alone, CodePen and StackBlitz. The two .NET pages show the C# that runs on a server instead.
 */

export interface DataSourceCode {
  /** The chart and the steps that hand it the data. */
  source?: SnippetSource;
  /** Files that run on a server, for the pages of the .NET data engine. */
  server?: CodeFile[];
  /** A file beside the code: what an address answers, or what a script holds. */
  also?: CodeFile;
  /** The sample file the page reads, for the card's footer. */
  data?: string;
  /** True when the code needs nothing of this site, so CodePen and StackBlitz can run it as it is. */
  alone?: boolean;
}

/** Writes a type after a name in TypeScript, and nothing in JavaScript. */
type Is = (type: string, joint?: ": " | " as ") => string;
interface Steps {
  before?: string;
  live?: string;
  typed?: { before?: string; live?: string };
  /** The name `before` gives the finished data. */
  data?: string;
}
/** Steps written once, printed as JavaScript and, with their types, as TypeScript. */
const bothWays = (write: (is: Is) => { before?: string; live?: string }): Steps => ({ ...write(() => ""), typed: write((type, joint = ": ") => `${joint}${type}`) });

const PAPA: Package = { name: "papaparse", module: `import Papa from "papaparse";`, scripts: ["https://cdn.jsdelivr.net/npm/papaparse@5/papaparse.min.js"] };
const TOPOJSON: Package = { name: "topojson-client", module: `import * as topojson from "topojson-client";`, scripts: ["https://cdn.jsdelivr.net/npm/topojson-client@3"] };

const palette = (mode: ChartMode) => novaTokens(mode).palette;
/** A chart's settings, short enough to read: its theme, its words and the whole palette, a color per column. */
const settings = (mode: ChartMode, more: Record<string, string>) => ({ theme: NOVA_THEME[mode], ...more, paletteColors: palette(mode).join(",") });

/** A row of parsed CSV: every cell by its column's name. */
const ROW = "Record<string, string>";

function plain(title: string, type: string, dataSource: SnippetSource["config"]["dataSource"]): SnippetSource {
  return { title, type, packs: ["charts"], map: null, config: { type, dataSource } };
}

/**
 * A chart of one column per row. Steps that name their `data` work it out before the chart draws; the others hand it
 * over once the chart is there, so the chart starts empty.
 */
function columns(title: string, mode: ChartMode, words: Record<string, string>, packages: Package[], { data, before = "", ...steps }: Steps, type = "column2d"): SnippetSource {
  const source = plain(title, type, { chart: settings(mode, words), ...(data ? {} : { data: [] }) });
  return { ...source, config: { ...source.config, code: { before, ...steps, fields: data ? { data } : {} }, ...(packages.length ? { packages } : {}) } };
}

/** Fetches an address and hands the answer to the chart, unless the chart has gone by then. */
const fetched = (address: string, as: "json" | "text" | "arrayBuffer", answer: string, lines: string[]) =>
  [
    "let active = true;",
    `fetch(${JSON.stringify(address)})`,
    `  .then((response) => response.${as}())`,
    `  .then((${answer}) => {`,
    "    if (!active) return;",
    ...lines.map((line) => `    ${line}`),
    "  });",
    "return () => {",
    "  active = false;",
    "};",
  ].join("\n");

const worldMap = (title: string, mode: ChartMode, caption: string, colorrange: object, data: object[]): SnippetSource => ({
  ...plain(title, "maps/world", { chart: { theme: NOVA_THEME[mode], caption, showLabels: "1", includeValueInLabels: "1" }, colorrange, data }),
  packs: ["maps"],
  map: "world",
});

const timeSeries = (title: string, mode: ChartMode, table: SampleTable, live?: string): SnippetSource => {
  const yaxis = [{ plot: table.schema.slice(1).map((column) => ({ value: column.name, type: "line" })), title: table.axis }];
  const source = plain(title, "timeseries", { chart: { theme: NOVA_THEME[mode] }, caption: { text: table.caption }, yaxis });
  return { ...source, packs: ["timeseries"], config: { ...source.config, timeseries: { schema: table.schema, rows: table.rows }, ...(live ? { code: { before: "", fields: {}, live } } : {}) } };
};

/** The C# both FusionCharts.NET pages share: a file source joins a data model, which a chart takes as its data. */
const dotNet = (source: string, file: string, sample: string): Pick<DataSourceCode, "server" | "data"> => ({
  data: sample,
  server: [
    {
      name: "Default.aspx.cs",
      code: `using System;
using System.Web.UI;
using FusionCharts.DataEngine;
using FusionCharts.Visualization;

public partial class SalesPage : Page
{
    protected void Page_Load(object sender, EventArgs e)
    {
        ${source} source = new ${source}(@"C:\\data\\${file}");
        DataModel model = new DataModel();
        model.DataSources.Add(source);

        Charts.ColumnChart column = new Charts.ColumnChart("sales_chart");
        column.Data.Source = model;
        column.Caption.Text = "${SALES_CAPTION}";
        column.ThemeName = FusionChartsTheme.ThemeName.FUSION;

        Literal1.Text = column.Render();
    }
}`,
    },
    {
      name: "Default.aspx",
      code: `<%@ Page Language="C#" CodeBehind="Default.aspx.cs" Inherits="SalesPage" %>
<!doctype html>
<html lang="en">
  <head>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js"></script>
  </head>
  <body>
    <asp:Literal ID="Literal1" runat="server"></asp:Literal>
  </body>
</html>`,
    },
  ],
});

const [firstFile] = SAMPLE_FILES;
/** What the first sample file holds, as a reader's own file would: the settings come with the data. */
const { data: ORDERS } = JSON.parse(JSON_SAMPLE) as { data: { label: string; value: string }[] };
const [firstScript] = JSONP_FILES;
const [, topFive] = ODATA_QUERIES;
const [daily] = SAMPLE_TABLES;

const htmlTable = () => {
  const [head, ...body] = TABLE_SAMPLE;
  const row = (cells: readonly string[], tag: string) => `    <tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
  return [`<table id="tickets">`, "  <thead>", row(head, "th"), "  </thead>", "  <tbody>", ...body.map((cells) => row(cells, "td")), "  </tbody>", "</table>"].join("\n");
};

/** Every page's code by its slug, for the theme the chart is drawn in. */
/** The parts of the CSV page's code that follow the reader's options, written for Papa Parse. */
function csvSteps({ options, label, value }: Pick<CsvSetup, "options" | "label" | "value">, is: Is) {
  const settings = [
    options.delimiter && `delimiter: ${JSON.stringify(options.delimiter)}`,
    options.quote !== '"' && `quoteChar: ${JSON.stringify(options.quote)}`,
    options.comments && `comments: ${JSON.stringify(options.comments)}`,
    options.skip > 0 && `skipFirstNLines: ${options.skip}`,
    options.header && "header: true",
    "skipEmptyLines: true",
  ].filter(Boolean);
  // Without a row of names, Papa Parse gives each row as a list.
  const cell = (column: CsvSetup["label"]) => (!options.header ? `[${column.index}]` : /^[A-Za-z_$][\w$]*$/.test(column.name) ? `.${column.name}` : `[${JSON.stringify(column.name)}]`);
  return [
    `const { data: rows } = Papa.parse(csv, { ${settings.join(", ")} });`,
    `const data = rows.map((row${is(options.header ? ROW : "string[]")}) => ({ label: row${cell(label)}, value: row${cell(value)} }));`,
  ];
}

const firstCsv = CSV_SAMPLES[0];
const CSV_START: CsvSetup = { file: { path: firstCsv.path, text: firstCsv.text }, caption: firstCsv.caption, options: firstCsv.options, label: { name: "Region", index: 0 }, value: { name: "Sales", index: 1 } };

const CODE: Record<string, (mode: ChartMode, csv: CsvSetup) => DataSourceCode> = {
  json: (mode) => {
    const { chart, data } = JSON.parse(JSON_SAMPLE) as { chart: Record<string, string>; data: object[] };
    return { alone: true, source: plain("JSON", "column2d", { chart: settings(mode, chart), data }) };
  },
  xml: (mode) => ({
    alone: true,
    source: { ...plain("XML", "bar2d", { chart: settings(mode, {}) }), text: { format: "xml", value: xmlWithLook(XML_SAMPLE, settings(mode, {})) } },
  }),
  "json-by-url": (mode) => ({
    data: firstFile.json,
    source: { ...plain("JSON by URL", "column2d", { chart: settings(mode, {}) }), text: { format: "jsonurl", value: firstFile.json } },
    also: { name: fileName(firstFile.json), code: JSON.stringify({ chart: settings(mode, { caption: firstFile.title }), data: ORDERS }, null, 2) },
  }),
  "xml-by-url": (mode) => ({
    data: firstFile.xml,
    source: { ...plain("XML by URL", "bar2d", { chart: settings(mode, {}) }), text: { format: "xmlurl", value: firstFile.xml } },
    also: {
      name: fileName(firstFile.xml),
      code: xmlWithLook([`<chart caption="${firstFile.title}">`, ...ORDERS.map((set) => `  <set label="${set.label}" value="${set.value}" />`), "</chart>"].join("\n"), settings(mode, {})),
    },
  }),
  "map-data": (mode) => {
    const colors = palette(mode);
    const color = MAP_BANDS.map((band, i) => ({ minvalue: String(band.min), maxvalue: String(band.max), code: colors[[2, 7, 4, 0][i]], label: band.label }));
    const data = MAP_REGIONS.map((region) => ({ id: region.id, value: String(region.value) }));
    return { alone: true, source: worldMap("Map data", mode, MAP_CAPTION, { color }, data) };
  },
  "time-series-table": (mode) => ({ alone: true, source: timeSeries("Time-series table", mode, daily) }),
  polling: (mode) => ({
    source: {
      ...plain("Polling an address", "realtimeline", {
        chart: settings(mode, { caption: POLL_CAPTION, dataStreamURL: FEED_PATH, refreshInterval: String(POLL_SECONDS), numDisplaySets: "20", yAxisMinValue: "20", yAxisMaxValue: "80" }),
        categories: [{ category: [] }],
        dataset: FEED_SERIES.map((name) => ({ seriesname: name, data: [] })),
      }),
      packs: ["widgets"],
    },
    also: { name: `What ${FEED_PATH} answers`, code: "&label=10:42:05&value=61.3|44.8" },
  }),
  push: (mode) => {
    const source = plain("Push from your code", "realtimecolumn", {
      chart: settings(mode, { caption: PUSH_CAPTION, numDisplaySets: "12", showValues: "1", showRealTimeValue: "0", yAxisMinValue: String(PUSH_RANGE.min), yAxisMaxValue: String(PUSH_RANGE.max) }),
      categories: [{ category: [] }],
      dataset: [{ data: [] }],
    });
    const feed = { intervalMs: 1000, withLabel: true, series: [{ start: PUSH_RANGE.start, min: PUSH_RANGE.min, max: PUSH_RANGE.max, step: 12 }], colors: { list: [...palette(mode)], from: 0 } };
    return { alone: true, source: { ...source, packs: ["widgets"], config: { ...source.config, feed } } };
  },
  "live-time-series": (mode) => {
    const rows = liveRows();
    const table: SampleTable = { id: "live", label: "", caption: LIVE_CAPTION, schema: LIVE_SCHEMA, rows, axis: "Count" };
    const live = `let time = Date.parse("${rows[rows.length - 1][0]}");
const timer = setInterval(() => {
  time += 24 * 60 * 60 * 1000;
  const date = new Date(time).toISOString().slice(0, 10);
  chart.feedData([[date, 200 + Math.round(Math.random() * 60), 50 + Math.round(Math.random() * 20)]]);
}, 1500);
return () => clearInterval(timer);`;
    return { alone: true, source: timeSeries("Live time-series rows", mode, table, live) };
  },
  csv: (mode, setup) => {
    const { file, caption, options, label, value } = setup;
    // The chart reads numbers with a decimal comma by itself, once its settings say so.
    const words = { caption, xAxisName: label.name, yAxisName: value.name, ...(options.decimal === "," ? { inDecimalSeparator: ",", inThousandSeparator: "." } : {}) };
    // A sample in UTF-8 stands in the code as text. Any other file is fetched, and its bytes decoded.
    if (file.text !== null && options.encoding === "utf-8") {
      const steps = bothWays((is) => ({ before: [`const csv = \`${file.text}\`;`, "", ...csvSteps(setup, is)].join("\n") }));
      return { alone: true, source: columns("CSV", mode, words, [PAPA], { data: "data", ...steps }) };
    }
    const decoded = options.encoding !== "utf-8";
    const steps = bothWays((is) => ({
      live: fetched(file.path, decoded ? "arrayBuffer" : "text", decoded ? `bytes${is("ArrayBuffer")}` : `csv${is("string")}`, [
        ...(decoded ? [`const csv = new TextDecoder(${JSON.stringify(options.encoding)}).decode(bytes);`] : []),
        ...csvSteps(setup, is),
        "chart.setJSONData({ ...dataSource, data });",
      ]),
    }));
    return { source: columns("CSV", mode, words, [PAPA], steps) };
  },
  "json-in-another-structure": (mode) => ({
    alone: true,
    source: columns("JSON in another structure", mode, { caption: SALES_CAPTION, xAxisName: "Region", yAxisName: "Sales" }, [], {
      data: "data",
      before: `const records = ${RECORDS_SAMPLE};

const data = records.map((record) => ({ label: record.Region, value: record.Sales }));`,
    }),
  }),
  jsonp: (mode) => ({
    data: firstScript.path,
    source: columns("JSONP", mode, {}, [], bothWays((is) => ({
      live: `Object.assign(window, {
  ${JSONP_CALLBACK}(data${is("{ chart: object }")}) {
    chart.setJSONData({ ...data, chart: { ...data.chart, ...dataSource.chart } });
  },
});

const script = document.createElement("script");
script.src = "${firstScript.path}";
document.head.append(script);
return () => script.remove();`,
    }))),
    also: {
      name: fileName(firstScript.path),
      code: `${JSONP_CALLBACK}({
  chart: { caption: "${firstScript.title}" },
  data: [{ label: "Mon", value: "42" }],
});`,
    },
  }),
  "html-table": (mode) => ({
    alone: true,
    source: {
      ...columns("HTML table", mode, { caption: TABLE_CAPTION }, [], bothWays((is) => ({
        live: `const table = document.getElementById("tickets")${is("HTMLTableElement", " as ")};
const draw = () => {
  const [head, ...rows] = Array.from(table.rows, (row) => Array.from(row.cells, (cell) => cell.innerText.trim()));
  chart.setJSONData({
    chart: { ...dataSource.chart, xAxisName: head[0], yAxisName: head[1] },
    data: rows.map(([label, value]) => ({ label, value })),
  });
};

const observer = new MutationObserver(draw);
observer.observe(table, { childList: true, characterData: true, subtree: true });
draw();
return () => observer.disconnect();`,
      }))),
      markup: htmlTable(),
    },
  }),
  geojson: (mode) => {
    const colors = palette(mode);
    const colorrange = { gradient: "1", minvalue: "30", code: colors[3], color: [{ maxvalue: "60", code: colors[4] }, { maxvalue: "95", code: colors[0] }] };
    const source = worldMap("GeoJSON", mode, "Sample stores by region", colorrange, []);
    // A map takes new data only once it has drawn, so the file is asked for then.
    const steps = bothWays((is) => ({
      live: `let active = true;
chart.addEventListener("rendered", () => {
  fetch("${GEOJSON_FILE}")
    .then((response) => response.json())
    .then(({ features }${is("{ features: { properties: { id: string; stores: number } }[] }")}) => {
      if (!active) return;
      const data = features.map(({ properties }) => ({ id: properties.id, value: String(properties.stores) }));
      chart.setJSONData({ ...dataSource, data });
    });
});
return () => {
  active = false;
};`,
    }));
    return { data: GEOJSON_FILE, source: { ...source, config: { ...source.config, code: { before: "", fields: {}, ...steps } } } };
  },
  topojson: (mode) => ({
    data: TOPOJSON_FILE,
    source: columns("TopoJSON", mode, { caption: "Sample stores by district" }, [TOPOJSON], bothWays((is) => ({
      live: fetched(TOPOJSON_FILE, "json", `topology${is(`{ objects: { ${TOPOJSON_OBJECT}: object } }`)}`, [
        `const features${is("{ properties: { name: string; stores: number } }[]")} = topojson.feature(topology, topology.objects.${TOPOJSON_OBJECT}).features;`,
        "const data = features.map(({ properties }) => ({ label: properties.name, value: properties.stores }));",
        "chart.setJSONData({ ...dataSource, data });",
      ]),
    })), "bar2d"),
  }),
  "csv-file-on-the-server": () => dotNet("CsvFileSource", "sales.csv", SALES_FILES.csv),
  "json-file-on-the-server": () => dotNet("JsonFileSource", "sales.json", SALES_FILES.json),
  "google-sheets-published": (mode) => ({
    source: columns("Google Sheets, published", mode, { caption: SHEET_CAPTION, xAxisName: "Month", yAxisName: "Visits" }, [PAPA], bothWays((is) => ({
      live: fetched(SHEET_ADDRESS, "text", `csv${is("string")}`, [
        "const { data: rows } = Papa.parse(csv, { header: true, skipEmptyLines: true });",
        `const data = rows.map((row${is(ROW)}) => ({ label: row.Month, value: row.Visits.replace(/,/g, "") }));`,
        "chart.setJSONData({ ...dataSource, data });",
      ]),
    }))),
  }),
  "file-from-disk": (mode) => ({
    alone: true,
    data: SALES_FILES.json,
    source: {
      ...columns("A file from disk", mode, { caption: SALES_CAPTION }, [], bothWays((is) => ({
        live: `const input = document.getElementById("file")${is("HTMLInputElement", " as ")};
const read = async () => {
  const file = input.files?.[0];
  if (!file) return;
  const records${is("{ Region: string; Sales: number }[]")} = JSON.parse(await file.text());
  chart.setJSONData({
    ...dataSource,
    data: records.map((record) => ({ label: record.Region, value: record.Sales })),
  });
};

input.addEventListener("change", read);
return () => input.removeEventListener("change", read);`,
      }))),
      markup: `<input id="file" type="file" accept=".json" aria-label="A JSON file" />`,
    },
  }),
  "paste-from-a-spreadsheet": (mode) => ({
    alone: true,
    source: {
      ...columns("A paste from a spreadsheet", mode, { caption: "Pasted cells" }, [], bothWays((is) => ({
        live: `const box = document.getElementById("cells")${is("HTMLTextAreaElement", " as ")};
const paste = (event${is("ClipboardEvent")}) => {
  const text = event.clipboardData?.getData("text/plain") ?? "";
  const [head, ...rows] = text.trim().split(/\\r?\\n/).map((line) => line.split("\\t"));
  chart.setJSONData({
    chart: { ...dataSource.chart, xAxisName: head[0], yAxisName: head[1] },
    data: rows.map(([label, value]) => ({ label, value })),
  });
};

box.addEventListener("paste", paste);
return () => box.removeEventListener("paste", paste);`,
      }))),
      markup: `<textarea id="cells" aria-label="Paste cells here"></textarea>`,
    },
  }),
  odata: (mode) => ({
    data: topFive.file,
    source: columns("OData", mode, { caption: ODATA_CAPTION, xAxisName: "Product", yAxisName: "Units sold" }, [], bothWays((is) => ({
      live: fetched(topFive.address, "json", `{ value: rows }${is("{ value: { Name: string; UnitsSold: number }[] }")}`, [
        "const data = rows.map((row) => ({ label: row.Name, value: row.UnitsSold }));",
        "chart.setJSONData({ ...dataSource, data });",
      ]),
    })), "bar2d"),
  }),
};

/** A page's code. `csv` is what the reader has set on the CSV page, whose code follows it. */
export function dataSourceCode(slug: string, mode: ChartMode, csv: CsvSetup = CSV_START): DataSourceCode {
  const code = CODE[slug];
  if (!code) throw new Error(`The data source page "${slug}" has no code in lib/data-sources/sources.ts`);
  return code(mode, csv);
}

/** How a .NET project installs the engine, as the package's own page on NuGet gives it. */
export const DOTNET_INSTALL = [
  { id: "cli", label: ".NET CLI", code: "dotnet add package FusionCharts.Visualization" },
  { id: "console", label: "Package Manager", code: "Install-Package FusionCharts.Visualization" },
] as const;
