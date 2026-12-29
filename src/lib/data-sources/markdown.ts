import { snippetFiles } from "@/lib/chart-export";
import { sourceCard, type DemoKind } from "@/lib/data-sources/cards";
import {
  CSV_SAMPLE,
  GEOJSON_FILE,
  JSON_SAMPLE,
  JSONP_FILES,
  LIVE_SCHEMA,
  MAP_REGIONS,
  ODATA_QUERIES,
  RECORDS_SAMPLE,
  SALES_FILES,
  SAMPLE_FILES,
  SAMPLE_TABLES,
  SHEET_ADDRESS,
  SHEET_FILE,
  TABLE_SAMPLE,
  TOPOJSON_FILE,
  XML_SAMPLE,
  liveRows,
  type Row,
  type SampleTable,
} from "@/lib/data-sources/samples";
import { dataSourceCode } from "@/lib/data-sources/sources";
import { FEED_PATH } from "@/lib/edge/sample-feed";
import { count, fence, heading, inline, link, table, type MarkdownSite } from "@/lib/markdown/format";

/** A sample table's schema and first rows, as a reader of the twin would pass them to a chart. */
function tableLines(schema: SampleTable["schema"], rows: Row[], total: number): string[] {
  return [
    `The schema: ${schema.map((column) => `\`${column.name}\` (${column.type}${column.format ? `, ${column.format}` : ""})`).join("; ")}.`,
    "",
    table(
      schema.map((column) => inline(column.name)),
      rows.map((row) => row.map(String)),
    ),
    "",
    `The first ${count(rows.length, "row")} of ${total.toLocaleString("en-US")}.`,
  ];
}

/** Links to sample files of this site, one per line. */
const fileLinks = (site: MarkdownSite, files: readonly { title: string; path: string }[]): string[] => files.map((file) => `- ${link(file.title, site.url(file.path))}`);

/** The sample data a card's demo starts from, so an agent reading the twin can run the same thing. */
function sampleLines(demo: DemoKind, site: MarkdownSite): string[] {
  switch (demo) {
    case "json":
      return [fence("json", JSON_SAMPLE)];
    case "xml":
      return [fence("xml", XML_SAMPLE)];
    case "jsonurl":
      return fileLinks(site, SAMPLE_FILES.map((file) => ({ title: file.title, path: file.json })));
    case "xmlurl":
      return fileLinks(site, SAMPLE_FILES.map((file) => ({ title: file.title, path: file.xml })));
    case "map":
      return [
        table(
          ["Region id", "Region", "Value"],
          MAP_REGIONS.map((region) => [`\`${region.id}\``, inline(region.name), String(region.value)]),
        ),
      ];
    case "table":
      return SAMPLE_TABLES.flatMap((sample, i) => [...(i ? [""] : []), heading(3, sample.caption), "", ...tableLines(sample.schema, sample.rows.slice(0, 3), sample.rows.length)]);
    case "polling":
      return [`The live chart asks ${link(FEED_PATH, site.url(FEED_PATH))}. Each answer is one line of text.`];
    case "push":
      return ["The live example sends each reading as one line of text, such as `&label=10:42:05&value=61`."];
    case "live-rows": {
      const rows = liveRows();
      return tableLines(LIVE_SCHEMA, rows.slice(0, 3), rows.length);
    }
    case "csv":
      return [fence("csv", CSV_SAMPLE)];
    case "records":
      return [fence("json", RECORDS_SAMPLE)];
    case "jsonp":
      return fileLinks(site, JSONP_FILES);
    case "html-table":
    case "paste":
      return [
        table(
          TABLE_SAMPLE[0].map((name) => inline(name)),
          TABLE_SAMPLE.slice(1).map((row) => row.map((cell) => inline(cell))),
        ),
      ];
    case "geojson":
      return fileLinks(site, [{ title: "Sample regions, as GeoJSON", path: GEOJSON_FILE }]);
    case "topojson":
      return fileLinks(site, [{ title: "Sample districts, as TopoJSON", path: TOPOJSON_FILE }]);
    case "server-csv":
      return fileLinks(site, [{ title: "Sample sales, as CSV", path: SALES_FILES.csv }]);
    case "server-json":
      return fileLinks(site, [{ title: "Sample sales, as JSON", path: SALES_FILES.json }]);
    case "disk":
      return fileLinks(site, [
        { title: "Sample sales, as CSV", path: SALES_FILES.csv },
        { title: "Sample sales, as JSON", path: SALES_FILES.json },
      ]);
    case "sheet":
      return [
        ...fileLinks(site, [{ title: "Sample sheet, as a published sheet returns it", path: SHEET_FILE }]),
        "",
        `A real published sheet's address looks like \`${SHEET_ADDRESS}\`.`,
      ];
    case "odata":
      return ODATA_QUERIES.map((query) => `- ${inline(query.label)}: \`${query.address}\`, saved as ${link("a sample answer", site.url(query.file))}`);
  }
}

/** A card's code: the plain JavaScript of its Code tab, or the files that run on a server. */
function codeLines(slug: string): string[] {
  const { source, server, also } = dataSourceCode(slug, "light");
  const files = [...(source ? snippetFiles(source, "javascript") : (server ?? [])), ...(also ? [also] : [])];
  return files.flatMap((file, i) => [...(i ? [""] : []), `${file.name}:`, "", fence(CODE_LANG[file.name.slice(file.name.lastIndexOf(".") + 1)] ?? "text", file.code)]);
}
const CODE_LANG: Record<string, string> = { js: "js", json: "json", xml: "xml", cs: "csharp", aspx: "html" };

/** A data source's card in plain Markdown: its code and the sample data it runs on. */
export function sourceMarkdown(slug: string, site: MarkdownSite): string {
  return [...codeLines(slug), "", "Sample data:", "", ...sampleLines(sourceCard(slug).demo, site)].join("\n");
}
