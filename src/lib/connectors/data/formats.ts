import type { Connector, ConnectorSection } from "@/lib/connectors/types";

const DOCS = "https://www.fusioncharts.com/dev";
const DATA_SOURCE = `${DOCS}/getting-started/plain-javascript/setting-data-source-using-url`;
const NET_DATA = `${DOCS}/fusioncharts-aspnet-visualization/data-engine/data-source-data-engine`;

/** A format the browser parses with a few lines of the reader's own code, before the rows go to the chart. */
const parsed = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "browser", via, docs });

/** A source the FusionCharts.NET data engine reads on the reader's own .NET server. */
const dotNet = (name: string, how: string, page?: string): Connector => ({ name, how, route: "add-on", via: "FusionCharts.NET", docs: NET_DATA, ...(page ? { page } : {}) });

/**
 * The shapes data can arrive in. A chart reads JSON and XML in FusionCharts' own structure, inline or from an address,
 * and nothing else: its CSV code only writes, and it has no JSONP loader. Every other format is parsed on the page.
 * Each built-in way to read data has a `page`, where the reader tries it on sample data, and so do the formats a
 * page most often parses by itself.
 */
export const FORMATS: ConnectorSection = {
  id: "formats",
  title: "Data formats",
  groups: [
    {
      title: "Built-in handling",
      items: [
        { name: "JSON", how: "Pass a JSON object in the chart's own structure", route: "built-in", via: "dataFormat json", docs: DATA_SOURCE, page: "json" },
        { name: "XML", how: "Pass an XML string in the chart's own structure", route: "built-in", via: "dataFormat xml", docs: DATA_SOURCE, page: "xml" },
        { name: "JSON by URL", how: "The chart fetches a public JSON address by itself", route: "built-in", via: "dataFormat jsonurl", docs: DATA_SOURCE, page: "json-by-url" },
        { name: "XML by URL", how: "The chart fetches a public XML address by itself", route: "built-in", via: "dataFormat xmlurl", docs: DATA_SOURCE, page: "xml-by-url" },
        {
          name: "Map data",
          how: "A map reads its values by the id of each region",
          route: "built-in",
          via: "FusionMaps",
          docs: `${DOCS}/map-guide/simple-data-driven-maps`,
          page: "map-data",
        },
        {
          name: "Time-series table",
          how: "A time-series chart reads rows with a schema",
          route: "built-in",
          via: "FusionTime",
          docs: `${DOCS}/fusiontime/fusiontime-data-engine/overview`,
          page: "time-series-table",
        },
      ],
    },
    {
      title: "Live data",
      items: [
        {
          name: "Polling an address",
          how: "A real-time chart asks an address for new readings on a timer",
          route: "built-in",
          via: "dataStreamURL",
          docs: `${DOCS}/chart-guide/standard-charts/real-time-charts`,
          page: "polling",
        },
        {
          name: "Push from your code",
          how: "Your code hands each new reading to a real-time chart",
          route: "built-in",
          via: "feedData",
          docs: `${DOCS}/api/fusioncharts/fusioncharts-methods`,
          page: "push",
        },
        {
          name: "Live time-series rows",
          how: "New rows join a time-series chart as they arrive",
          route: "built-in",
          via: "FusionTime",
          docs: `${DOCS}/fusiontime/getting-started/real-time-data-in-fusiontime`,
          page: "live-time-series",
        },
      ],
    },
    {
      title: "Parsed on the page",
      items: [
        { ...parsed("CSV", "The page parses each row into chart data", "Papa Parse", "https://www.papaparse.com/docs"), page: "csv" },
        parsed("TSV", "The page parses the tab-separated text into rows", "d3-dsv", "https://d3js.org/d3-dsv"),
        {
          ...parsed("JSON in another structure", "The page fetches it and maps the objects to the chart's structure", "fetch", "https://developer.mozilla.org/en-US/docs/Web/API/Response/json"),
          page: "json-in-another-structure",
        },
        parsed("XML in another structure", "The page reads it and picks out the values", "DOMParser", "https://developer.mozilla.org/en-US/docs/Web/API/DOMParser"),
        { ...parsed("JSONP", "Load it with a script tag, then pass the object to the chart", "a script tag", "https://en.wikipedia.org/wiki/JSONP"), page: "jsonp" },
        parsed("NDJSON", "The page reads the text line by line and parses each line", "JSON.parse", "https://github.com/ndjson/ndjson-spec"),
        parsed("Excel workbook", "The page reads the workbook and gets each sheet as rows", "SheetJS", "https://docs.sheetjs.com/docs/"),
        parsed("Older Excel workbook", "The page reads the older binary workbook format", "SheetJS", "https://docs.sheetjs.com/docs/miscellany/formats/"),
        parsed("OpenDocument spreadsheet", "The page reads the file and gets its rows", "SheetJS", "https://docs.sheetjs.com/docs/miscellany/formats/"),
        parsed("Apache Parquet", "The page reads only the parts of the file it needs", "hyparquet", "https://github.com/hyparam/hyparquet"),
        parsed("Apache Arrow", "The page reads the columnar file or stream", "apache-arrow", "https://arrow.apache.org/js/current/"),
        parsed("Apache Avro", "The page decodes the file into plain objects", "avsc", "https://github.com/mtth/avsc"),
        parsed("Protocol Buffers", "Generated code decodes the binary message on the page", "protobuf-es", "https://github.com/bufbuild/protobuf-es"),
        parsed("YAML", "The page parses the file into plain objects", "yaml", "https://eemeli.org/yaml/"),
        { ...parsed("HTML table", "The page reads rows from a table already in the document", "the DOM", "https://developer.mozilla.org/en-US/docs/Web/API/HTMLTableElement"), page: "html-table" },
        parsed("Word document tables", "The page converts the document and reads its tables", "mammoth", "https://github.com/mwilliamson/mammoth.js"),
        { ...parsed("GeoJSON", "The page fetches it and reads the properties of each feature", "fetch", "https://datatracker.ietf.org/doc/html/rfc7946"), page: "geojson" },
        { ...parsed("TopoJSON", "The page converts it to GeoJSON, then reads each feature", "topojson-client", "https://github.com/topojson/topojson-client"), page: "topojson" },
        parsed("Plain text logs", "The page splits the text into lines and pulls out the values", "TextDecoderStream", "https://developer.mozilla.org/en-US/docs/Web/API/TextDecoderStream"),
        parsed("Compressed files", "The page unpacks the download, then parses what is inside", "DecompressionStream", "https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream"),
      ],
    },
    {
      title: "On a .NET server",
      items: [
        dotNet("SQL Server table", "The data engine reads a table or a query on your server"),
        dotNet("CSV file on the server", "The data engine reads a CSV file on your server", "csv-file-on-the-server"),
        dotNet("JSON file on the server", "The data engine reads a JSON file on your server", "json-file-on-the-server"),
      ],
    },
  ],
};
