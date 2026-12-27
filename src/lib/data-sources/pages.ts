import { fitDescription, fitTitle } from "@/components/site/seo";
import type { About } from "@/lib/about";
import { DATA_SOURCE_GROUPS } from "@/lib/data-sources/groups";
import { POLL_SECONDS } from "@/lib/data-sources/samples";
import type { DataSource, DataSourceGroup } from "@/lib/data-sources/types";
import { ROUTES } from "@/lib/routes";

/**
 * The data source pages: one for each tile of the overview, at /data-sources/<slug>. A page opens with its demo
 * and code in one card, then says what the source is and what it gives the users of a chart. What each page says and which demo it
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
const DRAWN_HERE = "The chart on this page is drawn in the browser, from the same sample file. The C# code shows the server version.";

const CONTENT: Record<string, PageContent> = {
  json: {
    demo: "json",
    try: "Edit the JSON. The chart redraws with each change.",
    steps: [
      "Set `dataFormat` to `json` and pass the object as `dataSource`.",
      "The object holds the settings and the data of the chart together.",
      "To redraw later, call `setJSONData` with a new object.",
    ],
    about: {
      what: "JSON is a plain text format that browsers and servers read without additional tools. JSON allows a developer to keep the settings and the data of a chart in one object.",
      gain: "With FusionCharts, users can see new data as soon as it arrives because JSON is the native format of the library and needs no conversion. A change of the chart `type` draws the same object as bars.",
      bestFor: [
        "Software: a product API that returns the settings and data of a chart",
        "Finance: daily balances that a reporting service prepares",
        "Healthcare: appointment counts in an internal web application",
        "Content management: a chart stored as one object beside its article",
      ],
    },
  },
  xml: {
    demo: "xml",
    try: "Edit the XML. The chart redraws with each change.",
    steps: [
      "Set `dataFormat` to `xml` and pass the XML as a string.",
      "The `chart` element holds the settings, and each `set` element is one value.",
      "To redraw later, call `setXMLData` with a new string.",
    ],
    about: {
      what: "XML is a strict text format with a long history in business software. XML allows settings and values to be stored together as attributes in one file.",
      gain: "With FusionCharts, users can see modern charts of data from an older system because the library reads its XML directly. A later change to JSON does not alter the appearance of the chart.",
      bestFor: [
        "Banking: account summaries from a core system with XML templates",
        "Insurance: policy figures that an XSLT style sheet converts",
        "Manufacturing: production reports from an older planning system",
        "Government: a public register whose software writes only XML",
      ],
    },
  },
  "json-by-url": {
    demo: "jsonurl",
    try: "Select a sample file. The chart fetches the file and draws it.",
    steps: [
      "Set `dataFormat` to `jsonurl` and pass the address as `dataSource`.",
      "The chart fetches the file itself, so the page needs no code to load the data.",
      "The address must be on the same site, or allow requests from it.",
      "To load another file later, call `setJSONUrl`.",
    ],
    about: {
      what: "A JSON address is a link to a file or an endpoint that returns JSON. A JSON address allows a team to update the data without a new release of the page.",
      gain: "With FusionCharts, users can see the newest figures on every visit because the chart fetches the address itself. If a file is missing, the `dataLoadError` event allows the page to report the problem.",
      bestFor: [
        "Retail: order figures that a nightly job writes to a file",
        "Public sector: indicators that change without a website update",
        "Information technology: a status page that reads a monitoring endpoint",
        "Media: poll results that many articles load from one address",
      ],
    },
  },
  "xml-by-url": {
    demo: "xmlurl",
    try: "Select a sample file. The chart fetches the file and draws it.",
    steps: [
      "Set `dataFormat` to `xmlurl` and pass the address as `dataSource`.",
      "The chart fetches the file itself, so the page needs no code to load the data.",
      "The address must be on the same site, or allow requests from it.",
      "To load another file later, call `setXMLUrl`.",
    ],
    about: {
      what: "An XML address is a link to a file or a report that another system already writes. An XML address allows that system to supply a page without any parsing code.",
      gain: "With FusionCharts, users can explore an existing report as an interactive chart because the chart loads the XML itself. A call to `setXMLUrl` with a new address redraws the same chart.",
      bestFor: [
        "Logistics: delivery reports that a warehouse system writes every hour",
        "Accounting: month-end reports from a scheduled server script",
        "Utilities: consumption reports from a server that generates XML",
        "Education: enrollment reports from a student information system",
      ],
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
      what: "Regional data is a list with one value for each place, such as sales by state. Regional data allows readers to compare places without a long table.",
      gain: "With FusionCharts, users can identify the strongest and weakest regions because each value colors its own place on the map. The library offers over 2,000 maps.",
      bestFor: [
        "Retail: store performance by sales territory",
        "Public health: vaccination rates by state",
        "Elections: turnout by constituency",
        "Insurance: storm claims by county",
        "Shipping: parcel volumes by country",
      ],
    },
  },
  "time-series-table": {
    demo: "table",
    try: "Select another table, or change a value in the last rows.",
    steps: [
      "The schema names each column and its type.",
      "The rows are plain arrays, in the order of the schema.",
      "`createDataTable` turns both into a table, which the chart reads as `data`.",
    ],
    about: {
      what: "Time-series data is a list of dates with the values measured on each date. Time-series data allows databases and sensors to keep years of history in a simple table.",
      gain: "With FusionCharts, users can move from years to single days because FusionStock adds a navigator and range selectors to the chart. The page supplies only the rows and a schema.",
      bestFor: [
        "Investment: daily closing prices over several years",
        "Information technology: processor and memory load by hour",
        "Retail: store visits and orders by day",
        "Meteorology: temperature records from a weather station",
      ],
    },
  },
  polling: {
    demo: "polling",
    try: `The chart requests a new reading from the address every ${POLL_SECONDS} seconds. Pause the chart, then resume it.`,
    steps: [
      "Set the address for a real-time chart in `dataStreamURL`.",
      "`refreshInterval` sets the time between requests, in seconds.",
      "The address answers with one line of text: a label, then a value for each series.",
    ],
    about: {
      what: "A polling endpoint is a server address that answers with the latest reading. A polling endpoint allows a server to share live figures without an open connection.",
      gain: "With FusionCharts, users can watch new readings arrive without a page refresh because the chart requests them on its own timer. Old readings leave the chart as new ones arrive.",
      bestFor: [
        "Manufacturing: the temperature of a furnace every few seconds",
        "Data centers: the power use of a server room on a wall display",
        "Public transport: passengers at a station during the day",
        "Web analytics: the number of active visitors on a site",
      ],
    },
  },
  push: {
    demo: "push",
    try: "Set a value and send it. The chart adds the value as a new column.",
    steps: [
      "Draw a real-time chart with no address to poll.",
      "Call `feedData` with a label and a value whenever a new reading is ready.",
      "The reading can come from any source, such as a WebSocket message or a timer.",
    ],
    about: {
      what: "Push is a method in which application code sends each reading to the chart when the reading is ready. Push allows a page to use any source within its reach, such as a WebSocket.",
      gain: "With FusionCharts, users can see a change as soon as it happens because one `feedData` call adds the reading to the chart. Real-time gauges accept readings in the same way.",
      bestFor: [
        "Trading: prices from a WebSocket feed",
        "Healthcare: heart rate from a bedside monitor",
        "Gaming: the number of players online during a tournament",
        "Fleet management: vehicle speed from a tracking device",
      ],
    },
  },
  "live-time-series": {
    demo: "live-rows",
    try: "Add a row, or turn on the switch that adds rows automatically.",
    steps: [
      "Draw a time-series chart from a table of rows.",
      "Call `feedData` with new rows as they arrive.",
      "Each new row follows the schema of the table, with a later date than the rows before it.",
    ],
    about: {
      what: "Live rows are new lines for a table that already holds the history. Live rows allow a price or a day of sales to join the series as soon as the value is known.",
      gain: "With FusionCharts, users can follow the latest figures together with the history because new rows join the chart on the screen. The time axis advances with each row.",
      bestFor: [
        "Stock markets: intraday prices after years of closing prices",
        "Software: daily signups and upgrades since a product launch",
        "Energy: meter readings that extend a yearly record",
        "Laboratories: measurements from an experiment that lasts several weeks",
      ],
    },
  },
  csv: {
    demo: "csv",
    try: "Edit the CSV or open another file, then set the options for reading it.",
    steps: [
      "The page decodes the file and splits it into rows, with the selected options.",
      "The page maps one column to the labels and another to the values, in the structure of the chart.",
      "This page parses the sample with a few lines of its own. The Code tab does the same with Papa Parse, under the selected options.",
    ],
    about: {
      what: "CSV is a plain text file of rows and columns that almost every tool can export. CSV allows teams to pass data between systems and to check the data in a spreadsheet.",
      gain: "With FusionCharts, users can turn almost any export into an interactive chart because the page needs only a parser and one line of mapping. Decimal commas require a single setting.",
      bestFor: [
        "Accounting: ledger exports with decimal commas",
        "Laboratories: instrument readings saved as text files",
        "Marketing: campaign exports from an advertising platform",
        "Government: open data files with statistics by municipality",
      ],
    },
  },
  "json-in-another-structure": {
    demo: "records",
    try: "Edit the JSON, then select the field for the labels and the field for the values.",
    steps: [
      "The JSON arrives in its own structure. This sample is a list of plain objects.",
      "One line maps each object to a label and a value, which is the structure the chart reads.",
      "The chart then takes the result as `json`, like any other data.",
    ],
    about: {
      what: "JSON in another structure is data that a server returns under its own field names. This arrangement allows an application to keep the structure that suits it.",
      gain: "With FusionCharts, users can chart any numeric field of those records because one line maps the field to a label and a value. The selection of another field redraws the same chart.",
      bestFor: [
        "Customer relationship management: deals by stage from an existing API",
        "E-commerce: orders with separate fields for revenue and quantity",
        "Project management: tasks with estimated and actual hours",
        "Weather services: forecast records with several measurements each",
      ],
    },
  },
  jsonp: {
    demo: "jsonp",
    try: "Load one of the sample files. Each file is a script that calls a function on the page with its data.",
    steps: [
      "The page defines a function, then adds a script tag that points at the file.",
      "The file is a script. The script calls that function with the data as its argument.",
      "The function passes the object to the chart, which draws it like any other JSON.",
      "A script can do anything on the page, so load JSONP only from a trusted source.",
    ],
    about: {
      what: "JSONP is an older method of loading data from another domain through a script tag. JSONP allows a page to use services that predate cross-origin requests.",
      gain: "With FusionCharts, users can see data from those services in a modern chart because the object inside the script is ordinary JSON. JSONP is suitable only for a trusted source.",
      bestFor: [
        "Libraries: loan statistics from a catalog service that offers only JSONP",
        "Public administration: an older statistics service on another domain",
        "Corporate intranets: a legacy server without cross-origin headers",
        "Universities: enrollment data from a service that is no longer developed",
      ],
    },
  },
  "html-table": {
    demo: "html-table",
    try: "Change a cell of the table. The chart reads the table again.",
    steps: [
      "The data is already on the page, as an ordinary HTML table.",
      "The page reads the rows and cells of the table from the DOM, with the first row as the column names.",
      "The page maps those rows to the structure of the chart, so the table and the chart always agree.",
    ],
    about: {
      what: "An HTML table is data that is already on a page, in a form that search engines and screen readers understand. An HTML table allows editors to update figures without a change to the code.",
      gain: "With FusionCharts, users can see the pattern and the exact values side by side because the chart reads the table itself. A change to a cell redraws the chart.",
      bestFor: [
        "Publishing: an article with a chart above its source table",
        "Public sector: accessible statistics with every figure on the page",
        "Investor relations: quarterly results in a table and a chart that agree",
        "Content management: tables that editors maintain without a developer",
      ],
    },
  },
  geojson: {
    demo: "geojson",
    try: "Select a property. The map colors each region by that property of its feature.",
    steps: [
      "The page fetches the file and reads its list of features.",
      "Each feature carries its values in `properties`. The page selects one of them.",
      "A FusionCharts map draws its own shapes, so the page matches each feature to a map region by id.",
      "The map draws once, then takes the values.",
    ],
    about: {
      what: "GeoJSON is an open standard for places and their properties. GeoJSON allows one file to hold the shape of a region and the facts about it.",
      gain: "With FusionCharts, users can color a map by any numeric property in the file because every region of a FusionCharts map has an id. The page matches the features to the regions by that id. No drawing code is necessary.",
      bestFor: [
        "Demography: population density by province",
        "Environment: air quality by region from an open data portal",
        "Real estate: average prices by county",
        "Agriculture: crop yield by state",
      ],
    },
  },
  topojson: {
    demo: "topojson",
    try: "Select a property. The chart draws it for each region, once the file is converted.",
    steps: [
      "A TopoJSON file stores each shared border once, as an arc. The file is therefore smaller than GeoJSON.",
      "`feature` from `topojson-client` turns one of its objects into GeoJSON features.",
      "The next steps are the same as for GeoJSON: the page reads the properties of each feature and maps them to the chart.",
    ],
    about: {
      what: "TopoJSON is a compact extension of GeoJSON that stores each shared border once. TopoJSON allows a page to load the same regions from a smaller file.",
      gain: "With FusionCharts, users can compare the regions as bars or on a map because one small library converts the file into GeoJSON. A single download can supply several charts.",
      bestFor: [
        "News media: election results for readers on mobile networks",
        "Tourism: overnight stays by region from one small file",
        "Public health: hospital capacity in counties with many shared borders",
        "Telecommunications: network coverage by district in several charts",
      ],
    },
  },
  "csv-file-on-the-server": {
    demo: "server-csv",
    try: "The page shows the sample file and the chart drawn from it. Select the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `CsvFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
    about: {
      what: "The FusionCharts.NET data engine is a C# library that reads data on the server. The data engine allows developers to reshape the rows of a CSV file before any data reaches the browser.",
      gain: "With FusionCharts, users can open an interactive chart while the CSV file stays on the server because the data engine reads the file there. The page needs C# and no custom JavaScript.",
      bestFor: [
        "Banking: confidential exports that must stay on the server",
        "Manufacturing: nightly CSV files from a production system",
        "Human resources: payroll totals without the rows of individual employees",
        "Government: a .NET intranet with reports from a shared folder",
      ],
    },
  },
  "json-file-on-the-server": {
    demo: "server-json",
    try: "The page shows the sample file and the chart drawn from it. Select the column to draw.",
    steps: [
      "On a .NET server, the FusionCharts.NET data engine reads the file with `JsonFileSource`.",
      "The source joins a `DataModel`, which the chart takes as its data.",
      "The server then writes the chart into the page it sends.",
      DRAWN_HERE,
    ],
    about: {
      what: "The FusionCharts.NET data engine can turn a JSON file on the server into rows and columns. The data engine allows a page to use the files of other services like any other table.",
      gain: "With FusionCharts, users can explore the data as an interactive chart because the server writes the chart into the page and the browser draws it. The original file is never sent to the browser.",
      bestFor: [
        "Information technology: log summaries that another service saves as JSON",
        "E-commerce: a product feed stored on a .NET server",
        "Healthcare: anonymized extracts that remain on a hospital server",
        "Software: test results that a build server writes after each run",
      ],
    },
  },
  "google-sheets-published": {
    demo: "sheet",
    try: "Select the column to draw. The sample is a saved copy of what a published sheet returns.",
    steps: [
      "The owner publishes the sheet to the web as CSV, which gives the sheet a public address.",
      "The page fetches that address and parses the CSV. A number shown as 12,400 arrives in quotes.",
      "The page maps one column to the labels and another to the values.",
      OWN_PARSER,
    ],
    about: {
      what: "Google Sheets is a shared spreadsheet that a whole team can edit. Google Sheets allows an owner to publish a sheet to the web, which gives the data a public address.",
      gain: "With FusionCharts, users can see the latest published figures without opening the sheet because the page reads them on every visit. No manual copy of the figures is necessary.",
      bestFor: [
        "Nonprofits: donation totals that volunteers maintain in a sheet",
        "Event management: registrations by day on a public page",
        "Schools: competition results that several teachers enter together",
        "Small businesses: weekly sales without a database",
      ],
    },
  },
  "file-from-disk": {
    demo: "disk",
    try: "Select a CSV or JSON file, or drop one on the box. Sample files are available to download.",
    steps: ["A file input passes a `File` to the page, and so does a drop on the page.", "`file.text()` reads the file in the browser. The file is never uploaded.", "The page parses the text and maps its rows to the chart.", OWN_PARSER],
    about: {
      what: "The File API is a browser feature that allows a page to read a file that a user selects. The page works with the file in the browser, without an upload.",
      gain: "With FusionCharts, users can chart their own data without sending it to a server because the file never leaves their computer. The axis adapts to the values in the file.",
      bestFor: [
        "Healthcare: patient data that must not leave the computer",
        "Legal services: figures from a confidential case file",
        "Engineering: a quick review of a measurement log",
        "Education: student projects with individual data sets",
      ],
    },
  },
  "paste-from-a-spreadsheet": {
    demo: "paste",
    try: "Copy cells in a spreadsheet and paste them into the box. The Use sample button fills the box with example cells.",
    steps: [
      "The page listens for the `paste` event on a box.",
      "A spreadsheet puts the cells on the clipboard twice: as an HTML table, and as text with tabs between the cells.",
      "The page reads the table when there is one and the text otherwise, then maps the rows to the chart.",
    ],
    about: {
      what: "The clipboard holds the cells that a user copies from a spreadsheet, with rows and columns intact. The clipboard allows users to transfer data to a page without a file.",
      gain: "With FusionCharts, users can turn a range of cells into a chart with one copy and one paste because the page maps the rows automatically. The header row names the axes.",
      bestFor: [
        "Consulting: client figures charted during a meeting",
        "Finance: one range of a budget from an Excel workbook",
        "Teaching: class examples from a prepared spreadsheet",
        "Marketing: a chart for a presentation without an import step",
      ],
    },
  },
  odata: {
    demo: "odata",
    try: "Select a query. The chart draws the rows that the query returns.",
    steps: [
      "An OData address names a collection, then options such as `$orderby` and `$top`.",
      "The service answers with JSON that holds its rows in a `value` list.",
      "The page maps each row to a label and a value.",
      "The answers on this page are saved files in OData's JSON format, because the page fetches only from its own site.",
    ],
    about: {
      what: "OData is an open standard for requesting data from a service through its address. OData allows a page to sort and filter on the server. Many Microsoft and SAP services support the standard.",
      gain: "With FusionCharts, users can request only the relevant rows and see them as bars because the answer is plain JSON. A new query redraws the same chart.",
      bestFor: [
        "Enterprise resource planning: orders by supplier from an SAP service",
        "Sales: open opportunities by region from Microsoft Dynamics",
        "Procurement: the ten largest contracts from a sorted feed",
        "Project management: tasks by owner from a SharePoint list",
      ],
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

/** The page's one-line description: how the data source meets a chart, then what the reader does on the page. */
export const dataSourcePageDescription = (page: DataSourcePage): string => `${page.item.how}. ${page.try}`;

/** A page's title and description for search results, sized as `components/site/seo` sizes every page's. */
export function dataSourcePageSeo(page: DataSourcePage): { title: string; description: string } {
  return {
    title: fitTitle(page.item.name, [": live data source demo with code", ": data source demo with code", ": chart demo with code", ": live chart demo", ": chart demo", ""]),
    description: fitDescription(dataSourcePageDescription(page), ["A live FusionCharts page on sample data, with the code in every framework.", "Sample data, live in the browser."]),
  };
}
