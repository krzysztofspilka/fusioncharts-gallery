import { fitDescription, fitTitle } from "@/components/site/seo";
import { CONNECTOR_SECTIONS } from "@/lib/connectors";
import { FEED_PATH, FEED_SERIES } from "@/lib/edge/connector-feed";
import {
  GEOJSON_FILE,
  JSONP_CALLBACK,
  JSONP_FILES,
  LIVE_SCHEMA,
  MAP_REGIONS,
  ODATA_QUERIES,
  POLL_SECONDS,
  SALES_CAPTION,
  SALES_FILES,
  SAMPLE_FILES,
  SAMPLE_TABLES,
  SHEET_ADDRESS,
  TOPOJSON_FILE,
  TOPOJSON_OBJECT,
  liveRows,
} from "@/lib/connectors/samples";
import type { Connector, ConnectorGroup, ConnectorSection } from "@/lib/connectors/types";
import { neighboursIn, type Neighbour } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";

/**
 * The live connector pages: one for each connector that names a `page` in the catalog, at /connectors/<slug>. A page
 * says how the connector works in a few lines of code, then lets the reader try it on sample data. What each page says
 * and which demo it runs are here, by slug; the catalog decides which pages exist and their order.
 */

/** The demo a page runs. `ConnectorDemo.astro` mounts the island for each. */
export type DemoKind =
  | "json"
  | "xml"
  | "jsonurl"
  | "xmlurl"
  | "map"
  | "table"
  | "polling"
  | "push"
  | "live-rows"
  | "csv"
  | "records"
  | "jsonp"
  | "html-table"
  | "geojson"
  | "topojson"
  | "server-csv"
  | "server-json"
  | "sheet"
  | "disk"
  | "paste"
  | "odata";

/** A block of code on a page: what it is, as its tab says, and the language its Markdown fence names. */
interface CodeBlock {
  label: string;
  lang: "js" | "csharp" | "text";
  code: string;
}

interface PageContent {
  demo: DemoKind;
  /** What the reader does on the page, in a sentence or two. */
  try: string;
  /** How it works, as short lines. Words between backticks are code. */
  steps: string[];
  /** The few lines of code that matter, then a second block where the page needs one. */
  code: CodeBlock;
  also?: CodeBlock;
}

const js = (code: string, label = "JavaScript"): CodeBlock => ({ label, lang: "js", code });

/** What a page says when it parses delimited text itself, where the tile names a library. */
const OWN_PARSER = "This page parses the sample with a few lines of its own. For real files, use a CSV library such as Papa Parse.";
/** The two pages of the FusionCharts.NET data engine say where their own chart is drawn. */
const DRAWN_HERE = "The chart on this page is drawn in the browser, from the same sample file. The C# shows the server's way.";

/** Rows and schema columns as the code blocks print them: one per line, with a comma after each. */
const rowLines = (rows: unknown[][]): string => rows.map((row) => `  ${JSON.stringify(row).replace(/,/g, ", ")},`).join("\n");
const columnLines = (schema: object[]): string =>
  schema
    .map(
      (column) =>
        `  { ${Object.entries(column)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(", ")} },`,
    )
    .join("\n");

const [daily] = SAMPLE_TABLES;
const [firstFile, secondFile] = SAMPLE_FILES;
const [, topFive] = ODATA_QUERIES;
const [firstScript] = JSONP_FILES;

/** The C# both FusionCharts.NET pages share: a file source joins a data model, which a chart takes as its data. */
const dotNet = (source: string, file: string): CodeBlock => ({
  label: "C#, on a .NET server",
  lang: "csharp",
  code: `${source} source = new ${source}(@"C:\\data\\${file}");
DataModel model = new DataModel();
model.DataSources.Add(source);

Charts.ColumnChart column = new Charts.ColumnChart("sales_chart");
column.Data.Source = model;
column.Caption.Text = "${SALES_CAPTION}";
Literal1.Text = column.Render();`,
});

const CONTENT: Record<string, PageContent> = {
  json: {
    demo: "json",
    try: "Edit the JSON. The chart redraws as you type.",
    steps: [
      "Set `dataFormat` to `json` and pass the object as `dataSource`.",
      "The object holds the chart's settings and its data together.",
      "To redraw later, call `setJSONData` with a new object.",
    ],
    code: js(`const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataFormat: "json",
  dataSource: {
    chart: { caption: "Sample orders by day" },
    data: [
      { label: "Mon", value: "42" },
      { label: "Tue", value: "58" },
    ],
  },
});
chart.render();

chart.setJSONData(nextData);`),
  },
  xml: {
    demo: "xml",
    try: "Edit the XML. The chart redraws as you type.",
    steps: [
      "Set `dataFormat` to `xml` and pass the XML as a string.",
      "The `chart` element holds the settings, and each `set` element is one value.",
      "To redraw later, call `setXMLData` with a new string.",
    ],
    code: js(`const chart = new FusionCharts({
  type: "bar2d",
  renderAt: "chart",
  dataFormat: "xml",
  dataSource: \`<chart caption="Sample visits by source">
    <set label="Search" value="620" />
    <set label="Direct" value="410" />
  </chart>\`,
});
chart.render();

chart.setXMLData(nextXml);`),
  },
  "json-by-url": {
    demo: "jsonurl",
    try: "Pick a sample file. The chart fetches it and draws it.",
    steps: [
      "Set `dataFormat` to `jsonurl` and pass the address as `dataSource`.",
      "The chart fetches the file itself, so your code never touches the data.",
      "The address must be on your own site, or allow requests from it.",
      "To load another file later, call `setJSONUrl`.",
    ],
    code: js(`const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataFormat: "jsonurl",
  dataSource: "${firstFile.json}",
});
chart.render();

chart.setJSONUrl("${secondFile.json}");`),
  },
  "xml-by-url": {
    demo: "xmlurl",
    try: "Pick a sample file. The chart fetches it and draws it.",
    steps: [
      "Set `dataFormat` to `xmlurl` and pass the address as `dataSource`.",
      "The chart fetches the file itself, so your code never touches the data.",
      "The address must be on your own site, or allow requests from it.",
      "To load another file later, call `setXMLUrl`.",
    ],
    code: js(`const chart = new FusionCharts({
  type: "bar2d",
  renderAt: "chart",
  dataFormat: "xmlurl",
  dataSource: "${firstFile.xml}",
});
chart.render();

chart.setXMLUrl("${secondFile.xml}");`),
  },
  "map-data": {
    demo: "map",
    try: "Move a slider. That region of the map takes the new value.",
    steps: [
      "A map takes a list of values, each with the `id` of a region.",
      "The `colorrange` turns each value into a color.",
      "The world and USA maps ship in the `fusioncharts` package. Every other map comes from the `fusionmaps` package.",
    ],
    code: js(`new FusionCharts({
  type: "maps/world",
  renderAt: "map",
  dataFormat: "json",
  dataSource: {
    colorrange: {
      color: [
        { minvalue: "0", maxvalue: "50", code: "#3E92F0" },
        { minvalue: "50", maxvalue: "100", code: "#1FBD87" },
      ],
    },
    data: [
${MAP_REGIONS.slice(0, 3)
  .map((region) => `      { id: "${region.id}", value: "${region.value}" },`)
  .join("\n")}
    ],
  },
}).render();`),
  },
  "time-series-table": {
    demo: "table",
    try: "Switch the table, or change a value in its last rows.",
    steps: [
      "The schema names each column and its type.",
      "The rows are plain arrays, in the order of the schema.",
      "`createDataTable` turns both into a table, which the chart reads as `data`.",
    ],
    code: js(`const schema = [
${columnLines(daily.schema)}
];
const rows = [
${rowLines(daily.rows.slice(0, 3))}
];
const table = new FusionCharts.DataStore().createDataTable(rows, schema);

new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  dataSource: {
    data: table,
    yaxis: [{ plot: [{ value: "${daily.schema[1].name}" }, { value: "${daily.schema[2].name}" }] }],
  },
}).render();`),
  },
  polling: {
    demo: "polling",
    try: `The chart asks the address for a new reading every ${POLL_SECONDS} seconds. Pause it, then carry on.`,
    steps: [
      "Give a real-time chart an address in `dataStreamURL`.",
      "`refreshInterval` sets how often the chart asks, in seconds.",
      "The address answers with one line of text: a label, then a value for each series.",
    ],
    code: js(`new FusionCharts({
  type: "realtimeline",
  renderAt: "chart",
  dataFormat: "json",
  dataSource: {
    chart: {
      dataStreamURL: "${FEED_PATH}",
      refreshInterval: "${POLL_SECONDS}",
    },
    categories: [{ category: [] }],
    dataset: [
${FEED_SERIES.map((name) => `      { seriesname: "${name}", data: [] },`).join("\n")}
    ],
  },
}).render();`),
    also: { label: "One answer from the address", lang: "text", code: "&label=10:42:05&value=61.3|44.8" },
  },
  push: {
    demo: "push",
    try: "Set a value and send it. The chart adds it as a new column.",
    steps: [
      "Draw a real-time chart with no address to poll.",
      "Call `feedData` with a label and a value whenever your code has a new reading.",
      "The reading can come from anywhere, such as a WebSocket message or a timer.",
    ],
    code: js(`const chart = new FusionCharts({
  type: "realtimecolumn",
  renderAt: "chart",
  dataFormat: "json",
  dataSource: {
    chart: { numDisplaySets: "12" },
    categories: [{ category: [] }],
    dataset: [{ data: [] }],
  },
});
chart.render();

function send(label, value) {
  chart.feedData(\`&label=\${label}&value=\${value}\`);
}

send("10:42:05", 61);`),
  },
  "live-time-series": {
    demo: "live-rows",
    try: "Add a row, or let rows arrive by themselves.",
    steps: [
      "Draw a time-series chart from a table of rows.",
      "Call `feedData` with new rows as they arrive.",
      "Each new row follows the table's schema, with a later date than the rows before it.",
    ],
    code: js(`const table = new FusionCharts.DataStore().createDataTable(rows, schema);

const chart = new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  dataSource: {
    data: table,
    yaxis: [{ plot: [{ value: "${LIVE_SCHEMA[1].name}" }, { value: "${LIVE_SCHEMA[2].name}" }] }],
  },
});
chart.render();

chart.feedData([
${rowLines(liveRows(31).slice(30))}
]);`),
  },
  csv: {
    demo: "csv",
    try: "Edit the CSV. The chart redraws as you type.",
    steps: ["The page parses the text into rows, with the first row as the column names.", "It maps one column to the labels and another to the values, in the chart's own structure.", OWN_PARSER],
    code: js(
      `const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });

chart.setJSONData({
  chart: { caption: "${SALES_CAPTION}" },
  data: data.map((row) => ({ label: row.Region, value: row.Sales })),
});`,
      "JavaScript, with Papa Parse",
    ),
  },
  "json-in-another-structure": {
    demo: "records",
    try: "Edit the JSON, then pick the field for the labels and the field for the values.",
    steps: [
      "The JSON arrives in its own shape. Here it is a list of plain objects.",
      "One line maps each object to a label and a value, which is the structure the chart reads.",
      "The chart then takes the result as `json`, like any other data.",
    ],
    code: js(`const records = await fetch("${SALES_FILES.json}").then((response) => response.json());

chart.setJSONData({
  chart: { caption: "${SALES_CAPTION}" },
  data: records.map((record) => ({ label: record.Region, value: String(record.Sales) })),
});`),
  },
  jsonp: {
    demo: "jsonp",
    try: "Load one of the sample files. Each is a script that calls the page's function with its data.",
    steps: [
      "The page defines a function, then adds a script tag that points at the file.",
      "The file is a script. It calls that function with the data as its argument.",
      "The function hands the object to the chart. FusionCharts has no JSONP loader of its own.",
      "A script can do anything on the page, so load JSONP only from a source you trust.",
    ],
    code: js(`window.${JSONP_CALLBACK} = (data) => chart.setJSONData(data);

const script = document.createElement("script");
script.src = "${firstScript.path}";
document.head.append(script);`),
    also: js(`${JSONP_CALLBACK}({
  chart: { caption: "${firstScript.title}" },
  data: [{ label: "Mon", value: "42" }],
});`, "What a sample file holds"),
  },
  "html-table": {
    demo: "html-table",
    try: "Change a cell of the table. The chart reads the table again.",
    steps: [
      "The data is already on the page, as an ordinary HTML table.",
      "The page reads the table's rows and cells from the DOM, with the first row as the column names.",
      "It maps those rows to the chart's structure, so the table and the chart always agree.",
    ],
    code: js(`const table = document.querySelector("#tickets");
const [head, ...rows] = [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));

chart.setJSONData({
  chart: { xAxisName: head[0], yAxisName: head[1] },
  data: rows.map(([label, value]) => ({ label, value })),
});`),
  },
  geojson: {
    demo: "geojson",
    try: "Pick a property. The map colors each region by that property of its feature.",
    steps: [
      "The page fetches the file and reads its list of features.",
      "Each feature carries its values in `properties`. The page picks one of them.",
      "A FusionCharts map draws its own shapes, so the page matches each feature to a map region by id.",
    ],
    code: js(`const { features } = await fetch("${GEOJSON_FILE}").then((response) => response.json());

map.setJSONData({
  chart: { caption: "Sample stores by region" },
  colorrange,
  data: features.map(({ properties }) => ({ id: properties.id, value: String(properties.stores) })),
});`),
  },
  topojson: {
    demo: "topojson",
    try: "Pick a property. The chart draws it for each region, once the file is converted.",
    steps: [
      "A TopoJSON file stores each shared border once, as an arc. That makes it smaller than GeoJSON.",
      "`feature` from `topojson-client` turns one of its objects into GeoJSON features.",
      "From there it is GeoJSON: the page reads the properties of each feature and maps them to the chart.",
    ],
    code: js(`import { feature } from "topojson-client";

const topology = await fetch("${TOPOJSON_FILE}").then((response) => response.json());
const { features } = feature(topology, topology.objects.${TOPOJSON_OBJECT});

chart.setJSONData({
  data: features.map(({ properties }) => ({ label: properties.name, value: String(properties.stores) })),
});`),
  },
  "csv-file-on-the-server": {
    demo: "server-csv",
    try: "The sample file is below, with the chart drawn from it. Pick the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `CsvFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
    code: dotNet("CsvFileSource", "sales.csv"),
  },
  "json-file-on-the-server": {
    demo: "server-json",
    try: "The sample file is below, with the chart drawn from it. Pick the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `JsonFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
    code: dotNet("JsonFileSource", "sales.json"),
  },
  "google-sheets-published": {
    demo: "sheet",
    try: "Pick the column to draw. The sample is a saved copy of what a published sheet returns.",
    steps: [
      "The owner publishes the sheet to the web as CSV, which gives it a public address.",
      "The page fetches that address and parses the CSV. A number shown as 12,400 arrives in quotes.",
      "It maps one column to the labels and another to the values.",
      OWN_PARSER,
    ],
    code: js(
      `const address = "${SHEET_ADDRESS}";
const text = await fetch(address).then((response) => response.text());
const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });

chart.setJSONData({
  data: data.map((row) => ({ label: row.Month, value: row.Visits.replace(/,/g, "") })),
});`,
      "JavaScript, with Papa Parse",
    ),
  },
  "file-from-disk": {
    demo: "disk",
    try: "Pick a CSV or JSON file, or drop one on the box. There are sample files to download.",
    steps: ["A file input hands the page a `File`, and so does a drop on the page.", "`file.text()` reads it in the browser. The file is never uploaded.", "The page parses the text and maps its rows to the chart.", OWN_PARSER],
    code: js(`input.addEventListener("change", async () => {
  const [file] = input.files;
  const records = JSON.parse(await file.text());

  chart.setJSONData({
    data: records.map((record) => ({ label: record.Region, value: String(record.Sales) })),
  });
});`),
  },
  "paste-from-a-spreadsheet": {
    demo: "paste",
    try: "Copy cells in a spreadsheet and paste them into the box. With nothing to paste, use the sample.",
    steps: [
      "The page listens for the `paste` event on a box.",
      "A spreadsheet puts the cells on the clipboard twice: as an HTML table, and as text with tabs between the cells.",
      "The page reads the table when there is one and the text otherwise, then maps the rows to the chart.",
    ],
    code: js(`box.addEventListener("paste", (event) => {
  event.preventDefault();
  const text = event.clipboardData.getData("text/plain");
  const [head, ...rows] = text.trim().split(/\\r?\\n/).map((line) => line.split("\\t"));

  chart.setJSONData({
    chart: { xAxisName: head[0], yAxisName: head[1] },
    data: rows.map(([label, value]) => ({ label, value })),
  });
});`),
  },
  odata: {
    demo: "odata",
    try: "Pick a query. The chart draws the rows that query returns.",
    steps: [
      "An OData address names a collection, then options such as `$orderby` and `$top`.",
      "The service answers with JSON that holds its rows in a `value` list.",
      "The page maps each row to a label and a value.",
      "The answers on this page are saved files in OData's JSON format, since the page only fetches from its own site.",
    ],
    code: js(`const address = "${topFive.address}";
const { value } = await fetch(address).then((response) => response.json());

chart.setJSONData({
  data: value.map((row) => ({ label: row.Name, value: String(row.UnitsSold) })),
});`),
  },
};


export interface ConnectorPage extends PageContent {
  slug: string;
  /** The connector's tile in the catalog: its name, its `how` line, its route and its documentation. */
  item: Connector;
  group: ConnectorGroup;
  section: ConnectorSection;
}

/** A connector's own page: /connectors/json. */
export const connectorHref = (slug: string): string => `${ROUTES.connectors}/${slug}`;

/** Every live connector page, in the order the catalog lists its connectors. */
export const CONNECTOR_PAGES: readonly ConnectorPage[] = CONNECTOR_SECTIONS.flatMap((section) =>
  section.groups.flatMap((group) =>
    group.items.flatMap((item) => {
      if (!item.page) return [];
      const content = CONTENT[item.page];
      if (!content) throw new Error(`The connector "${item.name}" names the page "${item.page}", which has no content in lib/connectors/pages.ts`);
      return [{ ...content, slug: item.page, item, group, section }];
    }),
  ),
);

/** The slugs that have content, for the check that each belongs to one connector. */
export const PAGE_SLUGS: readonly string[] = Object.keys(CONTENT);

/** The pages' addresses, in order, for the sitemap and the list of Markdown twins. */
export const CONNECTOR_PAGE_PATHS: readonly string[] = CONNECTOR_PAGES.map((page) => connectorHref(page.slug));

export const getConnectorPage = (slug: string | undefined): ConnectorPage | undefined => CONNECTOR_PAGES.find((page) => page.slug === slug);

/** The pages before and after one, for its Prev and Next links. */
export function connectorNeighbours(slug: string): { prev?: Neighbour; next?: Neighbour } {
  const at = CONNECTOR_PAGES.findIndex((page) => page.slug === slug);
  return at < 0 ? {} : neighboursIn([...CONNECTOR_PAGES], at, (page) => ({ href: connectorHref(page.slug), title: page.item.name }));
}

/** The page's one-line description: how the connector meets a chart, then what the reader does on the page. */
export const connectorPageDescription = (page: ConnectorPage): string => `${page.item.how}. ${page.try}`;

/** A page's title and description for search results, sized as `components/site/seo` sizes every page's. */
export function connectorPageSeo(page: ConnectorPage): { title: string; description: string } {
  return {
    title: fitTitle(page.item.name, [": live data connector demo with code", ": data connector demo with code", ": connector demo with code", ": live connector demo", ": connector demo", ""]),
    description: fitDescription(connectorPageDescription(page), ["A live FusionCharts page on sample data, with the few lines of code that matter.", "It runs on sample data in your browser."]),
  };
}
