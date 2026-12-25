import type { Connector, ConnectorSection } from "@/lib/connectors/types";

const DOCS = "https://www.fusioncharts.com/dev";
const EXPORT = `${DOCS}/exporting-charts/using-fc-export-server`;
const FUSIONEXPORT = `${DOCS}/exporting-charts/using-fusionexport`;
const METHODS = `${DOCS}/api/fusioncharts/fusioncharts-methods`;

/** A private export handler: FusionCharts' own code, installed on the reader's server, that turns a chart into a file. */
const handler = (name: string, docs: string): Connector => ({
  name: `${name} export handler`,
  how: `Charts become files on your own ${name} server`,
  route: "add-on",
  via: "Private export server",
  docs: `${EXPORT}/server-side-export/setup-private-export-server/${docs}`,
});

/** Something FusionExport does. It is a separate FusionCharts product that runs on the reader's own server. */
const fusionExport = (name: string, how: string, docs: string, via = "FusionExport"): Connector => ({
  name,
  how,
  route: "add-on",
  via,
  docs: `${FUSIONEXPORT}/${docs}`,
});

const SDKS = `installation/install-fusionexport-server-sdks`;

/**
 * Every way a chart or its data leaves the page. FusionCharts writes images, PDF, CSV and Excel files itself. It has
 * no Word, PowerPoint or Google export, so those cards name the library or API that places an exported image.
 */
export const EXPORTS: ConnectorSection = {
  id: "export",
  title: "Export",
  groups: [
    {
      title: "Images",
      items: [
        { name: "PNG image", how: "Save any chart as a PNG from its export menu", route: "built-in", docs: `${EXPORT}/exporting-charts-as-image-and-pdf` },
        { name: "JPG image", how: "Save any chart as a JPG from its export menu", route: "built-in", docs: `${EXPORT}/exporting-charts-as-image-and-pdf` },
        { name: "SVG image", how: "Save any chart as an SVG file from its export menu", route: "built-in", docs: `${EXPORT}/exporting-charts-as-image-and-pdf` },
        {
          name: "Several charts in one image",
          how: "Place several charts from a page into one picture",
          route: "built-in",
          via: "batchExport",
          docs: `${EXPORT}/exporting-multiple-charts-in-a-single-image`,
        },
        {
          name: "SVG string",
          how: "Read the drawn chart as an SVG string in your code",
          route: "built-in",
          via: "getSVGString",
          docs: `${DOCS}/common-use-cases/get-svg-representation-of-a-chart`,
        },
      ],
    },
    {
      title: "Documents and print",
      items: [
        { name: "PDF document", how: "Save a chart as a PDF from its export menu", route: "built-in", docs: `${EXPORT}/exporting-charts-as-image-and-pdf` },
        { name: "Print", how: "Print a chart alone, through the browser's print dialog", route: "built-in", via: "print", docs: METHODS },
      ],
    },
    {
      title: "Data files",
      items: [
        { name: "CSV file", how: "Download a chart's data as a CSV file", route: "built-in", docs: `${EXPORT}/exporting-chart-data` },
        { name: "Chart data as JSON", how: "Read a chart's current data as JSON in your code", route: "built-in", via: "getJSONData", docs: METHODS },
        { name: "Chart data as XML", how: "Read a chart's current data as XML in your code", route: "built-in", via: "getXMLData", docs: METHODS },
        { name: "Chart data as CSV text", how: "Read a chart's data as CSV text in your code", route: "built-in", via: "getCSVData", docs: METHODS },
        {
          name: "Format conversion",
          how: "Convert chart data between JSON and XML without drawing a chart",
          route: "built-in",
          via: "transcodeData",
          docs: METHODS,
        },
        {
          name: "Grid data",
          how: "FusionGrid downloads the rows of a grid as a CSV file",
          route: "add-on",
          via: "FusionGrid",
          docs: `${DOCS}/fusiongrid/tutorials-fusiongrid/export-gridData`,
        },
      ],
    },
    {
      title: "Microsoft 365",
      items: [
        {
          name: "Excel workbook",
          how: "Download a chart's data as an Excel workbook",
          route: "built-in",
          via: "Excel export module",
          docs: `${EXPORT}/exporting-chart-data`,
        },
        {
          name: "Word document",
          how: "Export the chart as an image, then your code builds the document",
          route: "browser",
          via: "docx",
          docs: "https://docx.js.org/",
        },
        {
          name: "PowerPoint deck",
          how: "Export the chart as an image, then your code builds the slides",
          route: "browser",
          via: "PptxGenJS",
          docs: "https://gitbrent.github.io/PptxGenJS/",
        },
        {
          name: "Office add-in",
          how: "Your add-in places the exported image in the open file",
          route: "browser",
          via: "Office JavaScript API",
          docs: "https://learn.microsoft.com/en-us/office/dev/add-ins/overview/office-add-ins",
        },
        {
          name: "Outlook and email",
          how: "Your mail code attaches the exported image or PDF",
          route: "server",
          via: "FusionExport",
          docs: `${FUSIONEXPORT}/overview`,
        },
      ],
    },
    {
      title: "Google Workspace",
      items: [
        {
          name: "Google Docs",
          how: "Your server places the exported image through the Docs API",
          route: "server",
          via: "Docs API",
          docs: "https://developers.google.com/workspace/docs/api/how-tos/images",
        },
        {
          name: "Google Slides",
          how: "Your server places the exported image through the Slides API",
          route: "server",
          via: "Slides API",
          docs: "https://developers.google.com/workspace/slides/api/guides/add-image",
        },
        {
          name: "Google Sheets",
          how: "Your server writes the chart's data to a sheet",
          route: "server",
          via: "Sheets API",
          docs: "https://developers.google.com/workspace/sheets/api/guides/values",
        },
      ],
    },
    {
      title: "Where the file is made",
      items: [
        {
          name: "Client-side export",
          how: "The browser makes the file, and nothing leaves the page",
          route: "built-in",
          via: "exportMode client",
          docs: `${EXPORT}/modes-of-export/exporting-charts-and-chart-data-using-the-client-side-export-feature`,
        },
        {
          name: "Auto export",
          how: "The default: the browser makes the file, or a server does",
          route: "built-in",
          via: "exportMode auto",
          docs: `${EXPORT}/modes-of-export/exporting-charts-and-chart-data-using-the-auto-export-feature`,
        },
        {
          name: "Server-side export",
          how: "The chart goes to an export server, which returns the file",
          route: "built-in",
          via: "exportMode server",
          docs: `${EXPORT}/modes-of-export/exporting-charts-and-chart-data-using-the-server-side-export-feature`,
        },
        {
          name: "Hosted export server",
          how: "FusionCharts' own server makes the file when you name no other",
          route: "built-in",
          docs: `${EXPORT}/exporting-charts-as-image-and-pdf`,
        },
        { name: "Export from code", how: "Start an export from your own code, not the menu", route: "built-in", via: "exportChart", docs: METHODS },
        handler("ASP.NET", "asp-net"),
        handler("Java", "java"),
        handler("PHP", "php"),
        handler("Ruby on Rails", "ruby-on-rails"),
        {
          name: "Save on your server",
          how: "Keep each exported file on your own export server",
          route: "add-on",
          via: "exportAction save",
          docs: `${EXPORT}/configuring-the-export-feature`,
        },
      ],
    },
    {
      title: "FusionExport, on your own server",
      items: [
        fusionExport("Whole dashboards", "Export a page of several charts as one file", "tutorials/export-a-dashboard"),
        fusionExport("Bulk export", "Export many charts in one run from one configuration", "tutorials/export-charts-in-bulk"),
        fusionExport("Print-ready PDF", "Lay out a PDF to fit a paper size such as A4 or Letter", "tutorials/export-pdf-files-in-print-format"),
        fusionExport("ZIP archive", "Get every exported file bundled as one archive", "tutorials/export-the-output-files-as-zip"),
        fusionExport("Spreadsheet data on the server", "Write chart data as an Excel or a CSV file", "tutorials/change-the-export-type"),
        fusionExport("SVG conversion", "Turn an existing SVG file into an image or a PDF", "tutorials/convert-an-svg-image-to-png-jpeg-pdf"),
        fusionExport("Time-series charts", "Export FusionTime charts on the server", "tutorials/export-time-series-charts"),
        fusionExport("Charts from other libraries", "Export a chart drawn with another library, such as D3", "tutorials/export-a-d3-chart"),
        fusionExport("Amazon S3", "Save exported files straight to your own bucket", "tutorials/save-exported-files-to-s-three"),
        fusionExport("FTP server", "Save exported files to your own FTP server", "cli-reference"),
        fusionExport("Node.js SDK", "Run exports from Node.js code", SDKS, "fusionexport-node-client"),
        fusionExport("Python SDK", "Run exports from Python code", SDKS, "fusionexport"),
        fusionExport("Java SDK", "Run exports from Java code", SDKS, "fusionexport on Maven"),
        fusionExport("C# SDK", "Run exports from .NET code", SDKS, "FusionExport on NuGet"),
        fusionExport("PHP SDK", "Run exports from PHP code", SDKS, "fusioncharts/fusionexport"),
        fusionExport("Command line", "Run exports from a terminal or a script", "installation/install-fusionexport-cli", "fusionexport-cli"),
        fusionExport("Docker", "Run the export server in a container", "installation/install-fusionexport-server", "docker-compose"),
      ],
    },
  ],
};
