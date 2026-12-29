import { POLL_SECONDS } from "@/lib/data-sources/samples";
import { DOCS_ROOT } from "@/lib/docs/outline";

/**
 * The live cards on ways to get data into a chart. Each sits in the guide of the docs that covers it, where a block such
 * as ` ```source csv ` places it. What a card says and runs is here, by slug, and its code is in `sources.ts`.
 */

/** The demo a card runs. `DataSourceDemo.astro` mounts the island for each. */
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

export interface SourceCard {
  name: string;
  /** The guide that has the card, and the section it is in: "data/csv#read-a-google-sheet". */
  guide: string;
  demo: DemoKind;
  /** What the reader does with it, in a sentence or two. */
  try: string;
  /** How code that runs on a server works, as short lines for the card's AI prompt. Words between backticks are code. */
  steps?: string[];
}

/** The two cards of the FusionCharts.NET data engine say where their own chart is drawn. */
const DRAWN_HERE = "The chart in this card is drawn in the browser, from the same sample file. The C# code shows the server version.";

const SOURCE_CARDS: Readonly<Record<string, SourceCard>> = {
  json: {
    name: "JSON",
    guide: "data/format#json-xml-or-an-address",
    demo: "json",
    try: "Edit the JSON. The chart redraws with each change.",
  },
  xml: {
    name: "XML",
    guide: "data/format#json-xml-or-an-address",
    demo: "xml",
    try: "Edit the XML. The chart redraws with each change.",
  },
  "json-by-url": {
    name: "JSON by URL",
    guide: "data/from-a-url#let-the-chart-fetch-a-finished-file",
    demo: "jsonurl",
    try: "Select a sample file. The chart fetches the file and draws it.",
  },
  "xml-by-url": {
    name: "XML by URL",
    guide: "data/from-a-url#let-the-chart-fetch-a-finished-file",
    demo: "xmlurl",
    try: "Select a sample file. The chart fetches the file and draws it.",
  },
  "map-data": {
    name: "Map data",
    guide: "fusionmaps/data#what-goes-in-an-entry",
    demo: "map",
    try: "Move a slider. That region of the map takes the new value.",
  },
  "time-series-table": {
    name: "Time-series table",
    guide: "fusionstock/data-and-dates#the-rows",
    demo: "table",
    try: "Select another table, or change a value in the last rows.",
  },
  polling: {
    name: "Polling an address",
    guide: "interactivity/live-data#let-the-chart-ask-your-server",
    demo: "polling",
    try: `The chart requests a new reading from the address every ${POLL_SECONDS} seconds. Pause the chart, then resume it.`,
  },
  push: {
    name: "Push from code",
    guide: "interactivity/live-data#send-your-first-points",
    demo: "push",
    try: "Set a value and send it. The chart adds the value as a new column.",
  },
  "live-time-series": {
    name: "Live time-series rows",
    guide: "fusionstock/live-data#add-your-first-rows",
    demo: "live-rows",
    try: "Add a row, or turn on the switch that adds rows automatically.",
  },
  csv: {
    name: "CSV",
    guide: "data/csv#handle-separators-quotes-and-empty-cells",
    demo: "csv",
    try: "Edit the CSV or open another file, then set the options for reading it.",
  },
  "json-in-another-structure": {
    name: "JSON in another structure",
    guide: "data/from-a-url#let-readers-pick-the-fields",
    demo: "records",
    try: "Edit the JSON, then select the field for the labels and the field for the values.",
  },
  jsonp: {
    name: "JSONP",
    guide: "data/from-a-url#read-an-older-jsonp-service",
    demo: "jsonp",
    try: "Load one of the sample files. Each file is a script that calls a function on the page with its data.",
  },
  "html-table": {
    name: "HTML table",
    guide: "data/html-tables#follow-the-table-when-it-changes",
    demo: "html-table",
    try: "Change a cell of the table. The chart reads the table again.",
  },
  geojson: {
    name: "GeoJSON",
    guide: "fusionmaps/data#color-a-map-from-a-geojson-file",
    demo: "geojson",
    try: "Select a property. The map colors each region by that property of its feature.",
  },
  topojson: {
    name: "TopoJSON",
    guide: "fusionmaps/data#read-a-topojson-file",
    demo: "topojson",
    try: "Select a property. The chart draws it for each region, once the file is converted.",
  },
  odata: {
    name: "OData",
    guide: "data/from-a-url#ask-an-odata-service",
    demo: "odata",
    try: "Select a query. The chart draws the rows that the query returns.",
  },
  "csv-file-on-the-server": {
    name: "CSV file on the server",
    guide: "dotnet/data-sources#a-csv-file",
    demo: "server-csv",
    try: "The page shows the sample file and the chart drawn from it. Select the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `CsvFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
  },
  "json-file-on-the-server": {
    name: "JSON file on the server",
    guide: "dotnet/data-sources#a-json-file",
    demo: "server-json",
    try: "The page shows the sample file and the chart drawn from it. Select the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `JsonFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
  },
  "google-sheets-published": {
    name: "Google Sheets, published",
    guide: "data/csv#read-a-google-sheet",
    demo: "sheet",
    try: "Select the column to draw. The sample is a saved copy of what a published sheet returns.",
  },
  "file-from-disk": {
    name: "A file from disk",
    guide: "data/csv#let-the-reader-choose-a-file",
    demo: "disk",
    try: "Select a CSV or JSON file, or drop one on the box. Sample files are available to download.",
  },
  "paste-from-a-spreadsheet": {
    name: "A paste from a spreadsheet",
    guide: "data/csv#let-the-reader-paste-cells",
    demo: "paste",
    try: "Copy cells in a spreadsheet and paste them into the box. The Use sample button fills the box with example cells.",
  },
};

export const SOURCE_SLUGS: readonly string[] = Object.keys(SOURCE_CARDS);

export function sourceCard(slug: string): SourceCard {
  const card = SOURCE_CARDS[slug];
  if (!card) throw new Error(`There is no live card for the data source "${slug}"`);
  return card;
}

/** Where a card is in the docs. */
export const sourceHref = (slug: string): string => `${DOCS_ROOT}/${sourceCard(slug).guide}`;
