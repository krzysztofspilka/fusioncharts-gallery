import { docsPage } from "@/lib/redirects/docs-page";
import { snippetFiles } from "@/lib/chart-export";
import { DATA_SOURCES_DESCRIPTION, DATA_SOURCES_TAGLINE, DATA_SOURCES_TITLE } from "@/lib/data-sources";
import { DATA_SOURCE_GROUPS } from "@/lib/data-sources/groups";
import { DATA_SOURCE_PAGES, dataSourceHref, dataSourcePageDescription, getDataSourcePage, type DataSourcePage } from "@/lib/data-sources/pages";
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
import { ROUTE_INFO, type DataSource } from "@/lib/data-sources/types";
import { FEED_PATH } from "@/lib/edge/sample-feed";
import { aboutSections, count, fence, heading, inline, itemLine, link, section, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Data sources section: the overview and each data source's page. */

/** One data source as a table row holds it: its tile's words, then its route, what it is used with and its documentation. */
const cells = (item: DataSource, name: string): string[] => [
  name,
  inline(item.how),
  inline(ROUTE_INFO[item.route].label),
  inline(item.via),
  link("Docs", item.docs),
];
const COLUMNS = ["Name", "How it connects", "Route", "With", "Docs"];

/** The overview's twin: every data source, a table per group, each linked to its page's twin. */
export function dataSourcesTwin(site: MarkdownSite): string {
  const path = ROUTES.dataSources;
  return twin(
    { title: DATA_SOURCES_TITLE, description: DATA_SOURCES_DESCRIPTION, path, type: "landing" },
    site,
    [
      `${DATA_SOURCES_TAGLINE}.`,
      "",
      `- Live page: ${link(DATA_SOURCES_TITLE, site.url(path))}`,
      `- ${count(DATA_SOURCE_PAGES.length, "live page")}, each with a demo on sample data and its code. Their names below link to them.`,
    ],
    DATA_SOURCE_GROUPS.map((group) =>
      section(
        group.title,
        table(
          COLUMNS,
          group.items.map((item) => cells(item, twinLink(item.name, dataSourceHref(item.page), site))),
        ),
      ),
    ),
  );
}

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

/** The sample data a page's demo starts from, so an agent reading the twin can run the same thing. */
function sampleLines(page: DataSourcePage, site: MarkdownSite): string[] {
  switch (page.demo) {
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
      return [`The live page's chart asks ${link(FEED_PATH, site.url(FEED_PATH))}. Each answer is one line of text.`];
    case "push":
      return ["The live page sends each reading as one line of text, such as `&label=10:42:05&value=61`."];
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

/** A page's code: the plain JavaScript of its card's Code tab, or the files that run on a server. */
function codeLines(slug: string): string[] {
  const { source, server, also } = dataSourceCode(slug, "light");
  const files = [...(source ? snippetFiles(source, "javascript") : (server ?? [])), ...(also ? [also] : [])];
  return files.flatMap((file, i) => [...(i ? [""] : []), `${file.name}:`, "", fence(CODE_LANG[file.name.slice(file.name.lastIndexOf(".") + 1)] ?? "text", file.code)]);
}
const CODE_LANG: Record<string, string> = { js: "js", json: "json", xml: "xml", cs: "csharp", aspx: "html" };

/** One live page: what the source and FusionCharts bring, how it works, its code and its sample data. */
export function dataSourcePageTwin(slug: string, site: MarkdownSite): string {
  const page = getDataSourcePage(slug);
  if (!page) throw new Error(`No data source page for "${slug}"`);
  const { item, about } = page;
  const path = dataSourceHref(page.slug);
  const docs = docsPage(item.docs);
  const others = DATA_SOURCE_PAGES.filter((other) => other.slug !== page.slug);
  return twin(
    { title: item.name, description: dataSourcePageDescription(page), path, type: "landing" },
    site,
    [`${item.how}.`, "", `- Live page: ${link(item.name, site.url(path))}`, `- ${link("Read docs", docs.startsWith("/") ? site.url(`${docs}.md`) : docs)}`],
    [
      ...aboutSections(about, page.steps),
      section("Code", ...codeLines(page.slug)),
      section("Try it", `${page.try} The live page runs on sample data.`),
      section("Sample data", ...sampleLines(page, site)),
      section(
        "More data sources",
        ...others.map((other) => itemLine(other.item.name, other.item.how, dataSourceHref(other.slug), site)),
      ),
    ],
  );
}

/** Every twin of the section by its page's path, for the registry in `lib/markdown`. */
export const DATA_SOURCE_TWINS: Record<string, (site: MarkdownSite) => string> = Object.fromEntries([
  [ROUTES.dataSources, dataSourcesTwin],
  ...DATA_SOURCE_PAGES.map((page) => [dataSourceHref(page.slug), (site: MarkdownSite) => dataSourcePageTwin(page.slug, site)]),
]);
