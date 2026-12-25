import type { DataSource, DataSourceGroup, Route } from "@/lib/data-sources/types";

const DOCS = "https://www.fusioncharts.com/dev";
const DATA_SOURCE = `${DOCS}/getting-started/plain-javascript/setting-data-source-using-url`;
const NET_DATA = `${DOCS}/fusioncharts-aspnet-visualization/data-engine/data-source-data-engine`;

const by = (route: Route) => (page: string, name: string, how: string, via: string, docs: string): DataSource => ({ page, name, how, route, via, docs });
/** What FusionCharts reads by itself. */
const builtIn = by("built-in");
/** What a few lines of the reader's own code on the page hand to the chart. */
const inBrowser = by("browser");
/** What the FusionCharts.NET data engine reads on the reader's own .NET server. */
const dotNet = by("add-on");

/**
 * Every data source, in the overview's groups. Each has a page of its own, where the reader tries it on sample data. A
 * chart reads JSON and XML in FusionCharts' own structure, inline or from an address. Every
 * other format is parsed on the page.
 */
export const DATA_SOURCE_GROUPS: readonly DataSourceGroup[] = [
  {
    title: "Built-in handling",
    tint: "teal",
    items: [
      builtIn("json", "JSON", "Pass a JSON object in the chart's own structure", "dataFormat json", DATA_SOURCE),
      builtIn("xml", "XML", "Pass an XML string in the chart's own structure", "dataFormat xml", DATA_SOURCE),
      builtIn("json-by-url", "JSON by URL", "The chart fetches a public JSON address by itself", "dataFormat jsonurl", DATA_SOURCE),
      builtIn("xml-by-url", "XML by URL", "The chart fetches a public XML address by itself", "dataFormat xmlurl", DATA_SOURCE),
      builtIn("map-data", "Map data", "A map reads its values by the id of each region", "FusionMaps", `${DOCS}/map-guide/simple-data-driven-maps`),
      builtIn("time-series-table", "Time-series table", "A time-series chart reads rows with a schema", "FusionTime", `${DOCS}/fusiontime/fusiontime-data-engine/overview`),
    ],
  },
  {
    title: "Live data",
    tint: "pink",
    items: [
      builtIn("polling", "Polling an address", "A real-time chart asks an address for new readings on a timer", "dataStreamURL", `${DOCS}/chart-guide/standard-charts/real-time-charts`),
      builtIn("push", "Push from your code", "Your code hands each new reading to a real-time chart", "feedData", `${DOCS}/api/fusioncharts/fusioncharts-methods`),
      builtIn("live-time-series", "Live time-series rows", "New rows join a time-series chart as they arrive", "FusionTime", `${DOCS}/fusiontime/getting-started/real-time-data-in-fusiontime`),
    ],
  },
  {
    title: "Parsed on the page",
    tint: "violet",
    items: [
      inBrowser("csv", "CSV", "The page parses each row into chart data", "Papa Parse", "https://www.papaparse.com/docs"),
      inBrowser("json-in-another-structure", "JSON in another structure", "The page fetches it and maps the objects to the chart's structure", "fetch", "https://developer.mozilla.org/en-US/docs/Web/API/Response/json"),
      inBrowser("jsonp", "JSONP", "Load it with a script tag, then pass the object to the chart", "a script tag", "https://en.wikipedia.org/wiki/JSONP"),
      inBrowser("html-table", "HTML table", "The page reads rows from a table already in the document", "the DOM", "https://developer.mozilla.org/en-US/docs/Web/API/HTMLTableElement"),
      inBrowser("geojson", "GeoJSON", "The page fetches it and reads the properties of each feature", "fetch", "https://datatracker.ietf.org/doc/html/rfc7946"),
      inBrowser("topojson", "TopoJSON", "The page converts it to GeoJSON, then reads each feature", "topojson-client", "https://github.com/topojson/topojson-client"),
      inBrowser("odata", "OData", "The page asks a public service for a filtered JSON feed", "fetch", "https://www.odata.org/documentation/"),
    ],
  },
  {
    title: "Files and spreadsheets",
    tint: "amber",
    items: [
      dotNet("csv-file-on-the-server", "CSV file on the server", "The data engine reads a CSV file on your server", "FusionCharts.NET", NET_DATA),
      dotNet("json-file-on-the-server", "JSON file on the server", "The data engine reads a JSON file on your server", "FusionCharts.NET", NET_DATA),
      inBrowser("google-sheets-published", "Google Sheets, published", "The owner publishes the sheet and the page fetches it as CSV", "a published CSV link", "https://support.google.com/docs/answer/183965"),
      inBrowser("file-from-disk", "A file from disk", "The reader picks or drops a file, and it never leaves the page", "the File API", "https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications"),
      inBrowser("paste-from-a-spreadsheet", "A paste from a spreadsheet", "The reader copies cells and pastes them into the page", "the paste event", "https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event"),
    ],
  },
];
