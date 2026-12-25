import { fitDescription, fitTitle } from "@/components/site/seo";
import type { About } from "@/lib/about";
import { DATA_SOURCE_GROUPS } from "@/lib/data-sources/groups";
import { POLL_SECONDS } from "@/lib/data-sources/samples";
import type { DataSource, DataSourceGroup } from "@/lib/data-sources/types";
import { neighboursIn, type Neighbour } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";

/**
 * The data source pages: one for each tile of the overview, at /data-sources/<slug>. A page opens with its demo
 * and code in one card, then says what the source and FusionCharts each bring. What each page says and which demo it
 * runs are here, by slug; its code is in `sources.ts`. The overview decides which pages exist and their order.
 */

/** The demo a page runs. `DataSourceDemo.astro` mounts the island for each. */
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

interface PageContent {
  demo: DemoKind;
  /** What the reader does on the page, in a sentence or two. */
  try: string;
  /** How it works, as short lines. Words between backticks are code, here and in `about`. */
  steps: string[];
  about: About;
}

/** What a CSV page says about its parser: the demo has its own, and the code uses the library the tile names. */
const OWN_PARSER = "This page parses the sample with a few lines of its own. For real files, use a CSV library such as Papa Parse.";
/** The two pages of the FusionCharts.NET data engine say where their own chart is drawn. */
const DRAWN_HERE = "The chart on this page is drawn in the browser, from the same sample file. The C# shows the server's way.";

const CONTENT: Record<string, PageContent> = {
  json: {
    demo: "json",
    try: "Edit the JSON. The chart redraws as you type.",
    steps: [
      "Set `dataFormat` to `json` and pass the object as `dataSource`.",
      "The object holds the chart's settings and its data together.",
      "To redraw later, call `setJSONData` with a new object.",
    ],
    about: {
      subject: "JSON",
      pair: "JSON is how most web apps pass data around, and it is FusionCharts' own format too. One object holds the whole chart, so your code has one thing to build and one thing to pass on.",
      brings: "Plain text that browsers and servers both read without extra tools. Its objects and lists map neatly to settings and values.",
      chart: "The same structure works across single-series charts, so a column chart becomes a bar chart when you change `type`. Titles and tooltips come from the same object.",
    },
  },
  xml: {
    demo: "xml",
    try: "Edit the XML. The chart redraws as you type.",
    steps: [
      "Set `dataFormat` to `xml` and pass the XML as a string.",
      "The `chart` element holds the settings, and each `set` element is one value.",
      "To redraw later, call `setXMLData` with a new string.",
    ],
    about: {
      subject: "XML",
      pair: "Many business systems still speak XML. FusionCharts reads it directly, so there is nothing to convert on the way to the chart.",
      brings: "A strict text format with a long life in business software. Its attributes keep settings next to the values they describe.",
      chart: "The same chart settings as in JSON, written as attributes of the `chart` element. Move to JSON later and the chart looks the same.",
    },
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
    about: {
      subject: "A JSON address",
      pair: "Point the chart at an address and it does the rest. Your page holds one line of text, and the data can change without a new release.",
      brings: "A file or an endpoint that returns JSON. Update it, and the next visitor sees the new numbers.",
      chart: "It fetches the answer and reads it by itself. The `dataLoadError` event tells your page when a file is missing.",
    },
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
    about: {
      subject: "An XML address",
      pair: "A system that publishes XML at an address can feed a chart as it is. The chart fetches the file, and your page needs no parsing code.",
      brings: "A file or a report that another system already writes. Its settings travel with its values.",
      chart: "It loads the address and draws the result. Call `setXMLUrl` with a new address, and the same chart redraws.",
    },
  },
  "map-data": {
    demo: "map",
    try: "Move a slider. That region of the map takes the new value.",
    steps: [
      "A map takes a list of values, each with the `id` of a region.",
      "The `colorrange` turns each value into a color.",
      "The world and USA maps ship in the `fusioncharts` package. Every other map comes from the `fusionmaps` package.",
    ],
    about: {
      subject: "Regional data",
      pair: "A list of totals by region becomes a picture people read at a glance. All it takes is an id and a value for each region.",
      brings: "One row per region, such as sales by state or visitors by country.",
      chart: "More than 2,000 maps, from the world down to single regions. Color ranges and labels come built in.",
    },
  },
  "time-series-table": {
    demo: "table",
    try: "Switch the table, or change a value in its last rows.",
    steps: [
      "The schema names each column and its type.",
      "The rows are plain arrays, in the order of the schema.",
      "`createDataTable` turns both into a table, which the chart reads as `data`.",
    ],
    about: {
      subject: "Time-series data",
      pair: "Rows with a date and a few numbers are all a time-series chart needs. FusionTime adds the tools for exploring them.",
      brings: "A date and its measurements in each row, the way databases and sensors keep history.",
      chart: "A navigator and range selectors come with the chart. Readers zoom from years to days on their own.",
    },
  },
  polling: {
    demo: "polling",
    try: `The chart asks the address for a new reading every ${POLL_SECONDS} seconds. Pause it, then carry on.`,
    steps: [
      "Give a real-time chart an address in `dataStreamURL`.",
      "`refreshInterval` sets how often the chart asks, in seconds.",
      "The address answers with one line of text: a label, then a value for each series.",
    ],
    about: {
      subject: "Your endpoint",
      pair: "A real-time chart keeps itself up to date. Give it an address, and it asks for new readings on its own timer.",
      brings: "One line of text per answer, which any server can write. There is no open connection to look after.",
      chart: "The timer and the redraw are built in. Old readings move off the chart as new ones arrive.",
    },
  },
  push: {
    demo: "push",
    try: "Set a value and send it. The chart adds it as a new column.",
    steps: [
      "Draw a real-time chart with no address to poll.",
      "Call `feedData` with a label and a value whenever your code has a new reading.",
      "The reading can come from anywhere, such as a WebSocket message or a timer.",
    ],
    about: {
      subject: "Your code",
      pair: "Your app knows when a reading is ready, and the chart shows it right away. One call does it.",
      brings: "Any source the page can reach, such as a WebSocket or a sensor feed. You choose the moment and the pace.",
      chart: "`feedData` takes each reading and moves the chart along. Real-time gauges accept it too.",
    },
  },
  "live-time-series": {
    demo: "live-rows",
    try: "Add a row, or let rows arrive by themselves.",
    steps: [
      "Draw a time-series chart from a table of rows.",
      "Call `feedData` with new rows as they arrive.",
      "Each new row follows the table's schema, with a later date than the rows before it.",
    ],
    about: {
      subject: "Live rows",
      pair: "History and the latest numbers belong in one chart. New rows join the series as they arrive.",
      brings: "The same columns as the history, one row at a time. A price tick fits, and so does a new day of sales.",
      chart: "The axis and the navigator move on with each new row. The rows already on screen stay where they are.",
    },
  },
  csv: {
    demo: "csv",
    try: "Edit the CSV or open a file of your own, then set how the page reads it.",
    steps: [
      "The page decodes the file and splits it into rows, with the options you set.",
      "It maps one column to the labels and another to the values, in the chart's own structure.",
      "This page parses the sample with a few lines of its own. The Code tab does it with Papa Parse, under the options you set.",
    ],
    about: {
      subject: "CSV",
      pair: "Almost every tool can export CSV, so it is a short path from someone else's system to a chart. A parser and one line of mapping do the work.",
      brings: "Plain rows and columns, with the names in the first row. Anyone can open it in a spreadsheet and check it by eye.",
      chart: "It takes a label and a value from each row, and reads decimal commas through one setting. The result is an interactive chart, with a tooltip on every value.",
    },
  },
  "json-in-another-structure": {
    demo: "records",
    try: "Edit the JSON, then pick the field for the labels and the field for the values.",
    steps: [
      "The JSON arrives in its own shape. Here it is a list of plain objects.",
      "One line maps each object to a label and a value, which is the structure the chart reads.",
      "The chart then takes the result as `json`, like any other data.",
    ],
    about: {
      subject: "Your API's JSON",
      pair: "Your API already has a shape that suits your app. Keep it, and map it to the chart in one line.",
      brings: "Records with your own field names, as your server returns them today.",
      chart: "A simple target, with a label and a value for each record. Pick another field, and the same chart answers a new question.",
    },
  },
  jsonp: {
    demo: "jsonp",
    try: "Load one of the sample files. Each is a script that calls the page's function with its data.",
    steps: [
      "The page defines a function, then adds a script tag that points at the file.",
      "The file is a script. It calls that function with the data as its argument.",
      "The function hands the object to the chart, which draws it like any other JSON.",
      "A script can do anything on the page, so load JSONP only from a source you trust.",
    ],
    about: {
      subject: "JSONP",
      pair: "Some older services offer their data only as JSONP. A script tag loads it, and the chart takes the object it carries.",
      brings: "A way to read data from another domain that is older than today's cross-origin requests. The answer is a small script that calls your function.",
      chart: "It takes the object as ordinary JSON. How the data arrived makes no difference to the chart.",
    },
  },
  "html-table": {
    demo: "html-table",
    try: "Change a cell of the table. The chart reads the table again.",
    steps: [
      "The data is already on the page, as an ordinary HTML table.",
      "The page reads the table's rows and cells from the DOM, with the first row as the column names.",
      "It maps those rows to the chart's structure, so the table and the chart always agree.",
    ],
    about: {
      subject: "HTML tables",
      pair: "The table on your page is already good data. Draw the chart from it, and the two always agree.",
      brings: "Markup that search engines and screen readers understand. Editors can update it without touching any code.",
      chart: "The same numbers as a picture, redrawn whenever the table changes. Readers get the pattern and the exact values side by side.",
    },
  },
  geojson: {
    demo: "geojson",
    try: "Pick a property. The map colors each region by that property of its feature.",
    steps: [
      "The page fetches the file and reads its list of features.",
      "Each feature carries its values in `properties`. The page picks one of them.",
      "A FusionCharts map draws its own shapes, so the page matches each feature to a map region by id.",
      "The map draws once, then takes the values.",
    ],
    about: {
      subject: "GeoJSON",
      pair: "GeoJSON often carries more than shapes. The values in its properties can color a FusionCharts map straight away.",
      brings: "An open standard for places and their properties, written as JSON.",
      chart: "Ready-made maps with an id for every region, so there is no drawing code to write. Match the ids, and the colors follow.",
    },
  },
  topojson: {
    demo: "topojson",
    try: "Pick a property. The chart draws it for each region, once the file is converted.",
    steps: [
      "A TopoJSON file stores each shared border once, as an arc. That makes it smaller than GeoJSON.",
      "`feature` from `topojson-client` turns one of its objects into GeoJSON features.",
      "From there it is GeoJSON: the page reads the properties of each feature and maps them to the chart.",
    ],
    about: {
      subject: "TopoJSON",
      pair: "TopoJSON keeps map files small. Convert it in the browser, and its values are ready for any chart.",
      brings: "Shared borders stored once, which makes a file smaller than the same shapes in GeoJSON. One small library turns it back.",
      chart: "Bars or a map for the values inside, whichever tells the story better. One download can feed several charts.",
    },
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
    about: {
      subject: "The .NET data engine",
      pair: "The file stays on your server, and the reader gets a finished chart. You write C#, with no JavaScript of your own.",
      brings: "It opens the CSV file and can reshape the rows before they reach the chart.",
      chart: "Interactive charts in the browser, the same ones JavaScript developers use.",
    },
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
    about: {
      subject: "The .NET data engine",
      pair: "Other services often leave JSON files on the server. The data engine reads them there, so the raw file never travels to the browser.",
      brings: "`JsonFileSource` turns the file into rows and columns. From there it works like any other source.",
      chart: "The server writes the chart into the page, and the browser draws it. Tooltips and animation work as in any other FusionCharts chart.",
    },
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
    about: {
      subject: "Google Sheets",
      pair: "Your team keeps editing the sheet it already knows. The chart on your site follows, with nobody copying numbers in between.",
      brings: "A shared sheet anyone on the team can update. Publishing it gives the data a public address.",
      chart: "A clear view for everyone else, with no need to open the sheet. Each visit reads the latest published numbers.",
    },
  },
  "file-from-disk": {
    demo: "disk",
    try: "Pick a CSV or JSON file, or drop one on the box. There are sample files to download.",
    steps: ["A file input hands the page a `File`, and so does a drop on the page.", "`file.text()` reads it in the browser. The file is never uploaded.", "The page parses the text and maps its rows to the chart.", OWN_PARSER],
    about: {
      subject: "The File API",
      pair: "Readers can chart their own file without sending it anywhere. The browser opens it, and the chart appears on the spot.",
      brings: "A built-in way for a page to read a file the reader picks. It needs no upload and no server.",
      chart: "A picture of data your page has never seen before. The axis scales itself to whatever the file holds.",
    },
  },
  "paste-from-a-spreadsheet": {
    demo: "paste",
    try: "Copy cells in a spreadsheet and paste them into the box. With nothing to paste, use the sample.",
    steps: [
      "The page listens for the `paste` event on a box.",
      "A spreadsheet puts the cells on the clipboard twice: as an HTML table, and as text with tabs between the cells.",
      "The page reads the table when there is one and the text otherwise, then maps the rows to the chart.",
    ],
    about: {
      subject: "The clipboard",
      pair: "Copy a range and paste it, and the chart is there. It is a quick route from a spreadsheet to a picture.",
      brings: "Cells from the spreadsheet the reader already has open, with rows and columns intact.",
      chart: "It draws the pasted rows at once and names its axes from the header row.",
    },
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
    about: {
      subject: "OData",
      pair: "OData lets you ask a service for exactly the rows a chart needs. The answer is plain JSON, ready to draw.",
      brings: "Sorting and filtering in the address itself. Many Microsoft and SAP services already speak it.",
      chart: "The top rows as bars, after one short mapping. Change the query, and the same chart draws the new answer.",
    },
  },
};

export interface DataSourcePage extends PageContent {
  slug: string;
  /** The data source's tile on the overview: its name, its `how` line, its route and its documentation. */
  item: DataSource;
  group: DataSourceGroup;
}

/** A data source's page: /data-sources/json. */
export const dataSourceHref = (slug: string): string => `${ROUTES.dataSources}/${slug}`;

/** Every data source page, in the order the overview lists them. */
export const DATA_SOURCE_PAGES: readonly DataSourcePage[] = DATA_SOURCE_GROUPS.flatMap((group) =>
  group.items.map((item) => {
    const content = CONTENT[item.page];
    if (!content) throw new Error(`The data source "${item.name}" names the page "${item.page}", which has no content in lib/data-sources/pages.ts`);
    return { ...content, slug: item.page, item, group };
  }),
);

/** The slugs that have content, for the check that each belongs to one data source. */
export const PAGE_SLUGS: readonly string[] = Object.keys(CONTENT);

/** The pages' addresses, in order, for the sitemap and the list of Markdown twins. */
export const DATA_SOURCE_PAGE_PATHS: readonly string[] = DATA_SOURCE_PAGES.map((page) => dataSourceHref(page.slug));

export const getDataSourcePage = (slug: string | undefined): DataSourcePage | undefined => DATA_SOURCE_PAGES.find((page) => page.slug === slug);

/** The pages before and after one, for its Prev and Next links. */
export function dataSourceNeighbours(slug: string): { prev?: Neighbour; next?: Neighbour } {
  const at = DATA_SOURCE_PAGES.findIndex((page) => page.slug === slug);
  return at < 0 ? {} : neighboursIn([...DATA_SOURCE_PAGES], at, (page) => ({ href: dataSourceHref(page.slug), title: page.item.name }));
}

/** The page's one-line description: how the data source meets a chart, then what the reader does on the page. */
export const dataSourcePageDescription = (page: DataSourcePage): string => `${page.item.how}. ${page.try}`;

/** A page's title and description for search results, sized as `components/site/seo` sizes every page's. */
export function dataSourcePageSeo(page: DataSourcePage): { title: string; description: string } {
  return {
    title: fitTitle(page.item.name, [": live data source demo with code", ": data source demo with code", ": chart demo with code", ": live chart demo", ": chart demo", ""]),
    description: fitDescription(dataSourcePageDescription(page), ["A live FusionCharts page on sample data, with the code in every framework.", "It runs on sample data in your browser."]),
  };
}
