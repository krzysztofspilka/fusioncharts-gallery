/**
 * The sample data behind the data source pages. Every number here is made up for the demos, and each page says so.
 * Plain data and pure functions, so the islands, the Markdown twins and the unit tests share it.
 */

import { CSV_DEFAULTS, type CsvOptions } from "@/lib/data-sources/csv";

/** The JSON the "JSON" page starts with, as the reader sees it in the text box. */
export const JSON_SAMPLE = `{
  "chart": {
    "caption": "Sample orders by day",
    "xAxisName": "Day",
    "yAxisName": "Orders"
  },
  "data": [
    { "label": "Mon", "value": "42" },
    { "label": "Tue", "value": "58" },
    { "label": "Wed", "value": "51" },
    { "label": "Thu", "value": "67" },
    { "label": "Fri", "value": "74" },
    { "label": "Sat", "value": "39" }
  ]
}`;

/** The XML string the "XML" page starts with. */
export const XML_SAMPLE = `<chart caption="Sample visits by source" xAxisName="Source" yAxisName="Visits">
  <set label="Search" value="620" />
  <set label="Direct" value="410" />
  <set label="Email" value="280" />
  <set label="Social" value="190" />
  <set label="Referral" value="150" />
</chart>`;

/** Where the sample files sit, under `public/`. */
const FILES = "/data/sources";

export interface SampleFile {
  id: string;
  /** What the file holds, as its chart's caption says. */
  title: string;
  /** The file's address in each format, without the site's base path. */
  json: string;
  xml: string;
}

/** The files the "by URL" pages offer: the same three sets in each format, each in the chart's own structure. */
export const SAMPLE_FILES: readonly SampleFile[] = [
  { id: "orders", title: "Sample orders by day" },
  { id: "visits", title: "Sample visits by source" },
  { id: "tickets", title: "Sample tickets by team" },
].map((file) => ({ ...file, json: `${FILES}/${file.id}.json`, xml: `${FILES}/${file.id}.xml` }));

/** A file's name as its address ends: orders.json. */
export const fileName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

export interface MapRegion {
  /** The region's id on the world map that ships in the `fusioncharts` package. */
  id: string;
  name: string;
  value: number;
}

/** The "Map data" page's starting values, one per region of the world map. */
export const MAP_REGIONS: readonly MapRegion[] = [
  { id: "NA", name: "North America", value: 82 },
  { id: "SA", name: "South America", value: 34 },
  { id: "EU", name: "Europe", value: 64 },
  { id: "AF", name: "Africa", value: 21 },
  { id: "AS", name: "Asia", value: 93 },
  { id: "AU", name: "Australia", value: 48 },
];

export const MAP_CAPTION = "Sample store score by region";
/** The scale every region's value sits on. */
export const MAP_RANGE = { min: 0, max: 100, step: 1 } as const;
/** The scale cut into four bands of whole numbers, each drawn in its own color. */
export const MAP_BANDS: readonly { min: number; max: number; label: string }[] = [
  { min: 0, max: 24, label: "0 to 24" },
  { min: 25, max: 49, label: "25 to 49" },
  { min: 50, max: 74, label: "50 to 74" },
  { min: 75, max: 100, label: "75 to 100" },
];

export type Row = (string | number)[];

export interface SampleTable {
  id: string;
  /** The table's short name on its button. */
  label: string;
  caption: string;
  /** The date column first, then one number column per measure. */
  schema: { name: string; type: string; format?: string }[];
  rows: Row[];
  /** The name of the value axis. */
  axis: string;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const START = Date.UTC(2026, 0, 1);
const dayLabel = (time: number) => new Date(time).toISOString().slice(0, 10);
const hourLabel = (time: number) => new Date(time).toISOString().slice(0, 16).replace("T", " ");
/** A smooth rise and fall around `mean`, the same on every visit. */
const swing = (i: number, mean: number, size: number, period: number, shift = 0) => mean + size * Math.sin((2 * Math.PI * i) / period + shift);

/** The two tables the "Time-series table" page switches between: sixty days, then three days hour by hour. */
export const SAMPLE_TABLES: readonly SampleTable[] = [
  {
    id: "daily",
    label: "Daily table",
    caption: "Sample store visits and orders by day",
    schema: [
      { name: "Date", type: "date", format: "%Y-%m-%d" },
      { name: "Visits", type: "number" },
      { name: "Orders", type: "number" },
    ],
    rows: Array.from({ length: 60 }, (_, i) => [dayLabel(START + i * DAY), Math.round(swing(i, 420 + i * 3, 70, 7) + swing(i, 0, 25, 17)), Math.round(swing(i, 150 + i, 30, 7, 0.6) + swing(i, 0, 12, 11))]),
    axis: "Count",
  },
  {
    id: "hourly",
    label: "Hourly table",
    caption: "Sample server load by hour",
    schema: [
      { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
      { name: "CPU", type: "number" },
      { name: "Memory", type: "number" },
    ],
    rows: Array.from({ length: 72 }, (_, i) => [hourLabel(START + i * HOUR), Math.round(swing(i, 48, 22, 24, -1.6) + swing(i, 0, 6, 5)), Math.round(swing(i, 62, 9, 24, -0.9) + swing(i, 0, 3, 7))]),
    axis: "Percent used",
  },
];

/** How many of a table's last rows the reader can change. */
export const EDITABLE_ROWS = 4;

/** The "Push from your code" page: the scale of a reading, and the readings on the chart when it opens. */
export const PUSH_RANGE = { min: 0, max: 100, step: 1, start: 60 } as const;
export const PUSH_START: readonly number[] = [38, 52, 47, 63, 58, 71];
export const PUSH_CAPTION = "Sample readings sent from the page";

/** The "Polling an address" page: how often the chart asks, in seconds, and how long before it stops by itself. */
export const POLL_SECONDS = 2;
export const POLL_LIMIT_SECONDS = 120;
export const POLL_CAPTION = "Sample readings from two sensors";

/** The "Live time-series rows" page: a table that starts with thirty days and gains one day per row. */
export const LIVE_SCHEMA: SampleTable["schema"] = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Signups", type: "number" },
  { name: "Upgrades", type: "number" },
];
export const LIVE_CAPTION = "Sample signups and upgrades by day";
const LIVE_START_ROWS = 30;

/** The row for day `i` of the live table, counted from its first day: the same values on every visit. */
export function liveRow(i: number): Row {
  return [dayLabel(START + i * DAY), Math.round(swing(i, 180 + i * 2, 40, 9) + swing(i, 0, 14, 4)), Math.round(swing(i, 46 + i * 0.5, 12, 6, 1.1) + swing(i, 0, 5, 13))];
}

/** The live table's first `count` rows. */
export const liveRows = (count = LIVE_START_ROWS): Row[] => Array.from({ length: count }, (_, i) => liveRow(i));

/* The pages whose data is not in the chart's own structure. Their samples are files of this site too. */

/** The CSV the "CSV" page starts with: the same rows as the sample file `sales.csv`. */
export const CSV_SAMPLE = `Region,Sales,Orders,Returns
North,4200,310,24
South,3100,260,31
East,5300,420,18
West,2800,190,12
Central,3900,280,27`;

/** The list of plain objects the "JSON in another structure" page starts with: the rows of `sales.json`. */
export const RECORDS_SAMPLE = `[
  { "Region": "North", "Sales": 4200, "Orders": 310, "Returns": 24 },
  { "Region": "South", "Sales": 3100, "Orders": 260, "Returns": 31 },
  { "Region": "East", "Sales": 5300, "Orders": 420, "Returns": 18 },
  { "Region": "West", "Sales": 2800, "Orders": 190, "Returns": 12 },
  { "Region": "Central", "Sales": 3900, "Orders": 280, "Returns": 27 }
]`;

export const SALES_CAPTION = "Sample sales by region";
/** The same sales rows as files, for the pages that read a file: from disk, or on a .NET server. */
export const SALES_FILES = { csv: `${FILES}/sales.csv`, json: `${FILES}/sales.json` } as const;

export interface CsvSample {
  id: string;
  label: string;
  /** The same text as a file of this site, in the encoding its options name. */
  path: string;
  caption: string;
  text: string;
  /** The options that read it right. */
  options: CsvOptions;
}

/** The files the "CSV" page starts with: a plain one, one a European spreadsheet exports, and a report with extra lines. */
export const CSV_SAMPLES: readonly CsvSample[] = [
  { id: "commas", label: "Comma-separated", path: SALES_FILES.csv, caption: SALES_CAPTION, text: CSV_SAMPLE, options: CSV_DEFAULTS },
  {
    id: "european",
    label: "European export",
    path: `${FILES}/sales-by-city.csv`,
    caption: "Sample sales by city",
    text: `City;Sales;Orders
Kraków;4200,50;310
Łódź;3100,75;260
Gdańsk;5300,25;420
Poznań;3900,40;280`,
    options: { ...CSV_DEFAULTS, delimiter: ";", encoding: "windows-1250", decimal: "," },
  },
  {
    id: "report",
    label: "Report with notes",
    path: `${FILES}/tickets-report.txt`,
    caption: "Sample tickets by team",
    text: `Support report
Team|Open|Closed
# One line per team
'Support | Europe'|34|120
'Support | Americas'|27|88
Billing|19|64
Onboarding|12|41`,
    options: { ...CSV_DEFAULTS, delimiter: "|", quote: "'", comments: "#", skip: 1 },
  },
];

/** The table the "HTML table" page starts with, and the text a reader with nothing to paste gets on the paste page. */
export const TABLE_SAMPLE: readonly (readonly string[])[] = [
  ["Team", "Open tickets", "Closed tickets"],
  ["Support", "34", "120"],
  ["Billing", "19", "64"],
  ["Sales", "12", "41"],
  ["Onboarding", "27", "88"],
];
export const TABLE_CAPTION = "Sample tickets by team";

/** The "JSONP" page: each file is a script that calls this function of the page with its data. */
export const JSONP_CALLBACK = "showSample";
export const JSONP_FILES: readonly { id: string; title: string; path: string }[] = SAMPLE_FILES.map((file) => ({ id: file.id, title: file.title, path: `${FILES}/${file.id}.jsonp.js` }));

/** A sample of what a published Google Sheet returns as CSV, and the pattern of a real sheet's address. */
export const SHEET_FILE = `${FILES}/published-sheet.csv`;
export const SHEET_ADDRESS = "https://docs.google.com/spreadsheets/d/e/PUBLISHED_ID/pub?output=csv";
export const SHEET_CAPTION = "Sample site traffic by month";

export interface ODataQuery {
  id: string;
  /** What the query asks for, on its button. */
  label: string;
  /** The address the sample stands for: a collection, then OData's query options. */
  address: string;
  /** The saved answer, in OData's JSON format. */
  file: string;
}

const ODATA_SERVICE = "https://services.example.com/odata/Products";
/** The "OData" page's prepared queries, each with the address it stands for and the answer saved for it. */
export const ODATA_QUERIES: readonly ODataQuery[] = [
  { id: "all", label: "All products", address: `${ODATA_SERVICE}?$select=Name,UnitsSold,Rating`, file: `${FILES}/odata-products.json` },
  { id: "top", label: "Top five", address: `${ODATA_SERVICE}?$orderby=UnitsSold desc&$top=5`, file: `${FILES}/odata-top-five.json` },
  { id: "rated", label: "Rated 4 and up", address: `${ODATA_SERVICE}?$filter=Rating ge 4`, file: `${FILES}/odata-rated-four.json` },
];
export const ODATA_CAPTION = "Sample products";

/** The "GeoJSON" page's file: one feature per region of the world map, with its values in `properties`. */
export const GEOJSON_FILE = `${FILES}/regions.geojson`;
/** The "TopoJSON" page's file: four districts that share their borders, and the object that holds them. */
export const TOPOJSON_FILE = `${FILES}/regions.topo.json`;
export const TOPOJSON_OBJECT = "regions";
/** The property of a feature that names it, and the one that matches it to a region of the map. */
export const FEATURE_NAME = "name";
export const FEATURE_ID = "id";
