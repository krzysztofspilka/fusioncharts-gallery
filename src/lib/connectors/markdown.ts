import { CONNECTOR_COUNT, CONNECTOR_SECTIONS, CONNECTORS_DESCRIPTION, CONNECTORS_TAGLINE, CONNECTORS_TITLE, countIn } from "@/lib/connectors";
import { CONNECTOR_PAGES, connectorHref, connectorPageDescription, getConnectorPage, type ConnectorPage } from "@/lib/connectors/pages";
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
} from "@/lib/connectors/samples";
import { ROUTE_INFO } from "@/lib/connectors/types";
import { FEED_PATH } from "@/lib/edge/connector-feed";
import { count, fence, heading, inline, itemLine, link, section, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Connectors section: the catalog, and each live connector page. */

/**
 * The catalog's twin: every section as tables, one per group. A row holds what a tile holds: the name, how it meets a
 * chart, its route and its official documentation. A connector with a live page links to that page's twin from its name.
 */
export function connectorsTwin(site: MarkdownSite): string {
  const path = ROUTES.connectors;
  return twin(
    { title: CONNECTORS_TITLE, description: CONNECTORS_DESCRIPTION, path, type: "landing" },
    site,
    [
      `${CONNECTORS_TAGLINE}.`,
      "",
      `- Live page: ${link(CONNECTORS_TITLE, site.url(path))}`,
      `- ${count(CONNECTOR_COUNT, "connector")} in ${count(CONNECTOR_SECTIONS.length, "section")}.`,
      `- ${count(CONNECTOR_PAGES.length, "live page")}, each with a demo on sample data and the code that matters. Their names below link to them.`,
    ],
    CONNECTOR_SECTIONS.map((s) =>
      section(
        s.title,
        `${count(countIn(s), "connector")}.`,
        ...s.groups.flatMap((group) => [
          "",
          heading(3, group.title),
          "",
          table(
            ["Name", "How it connects", "Route", "With", "Docs"],
            group.items.map((item) => [
              item.page ? twinLink(item.name, connectorHref(item.page), site) : inline(item.name),
              inline(item.how),
              inline(ROUTE_INFO[item.route].label),
              item.via ? inline(item.via) : "",
              [link("Docs", item.docs), ...(item.guide ? [link("FusionCharts guide", item.guide)] : [])].join(", "),
            ]),
          ),
        ]),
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
function sampleLines(page: ConnectorPage, site: MarkdownSite): string[] {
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

/** One live page: how the connector works in a few lines of code, what the reader does there, and its sample data. */
export function connectorPageTwin(slug: string, site: MarkdownSite): string {
  const page = getConnectorPage(slug);
  if (!page) throw new Error(`No connector page for "${slug}"`);
  const { item } = page;
  const path = connectorHref(page.slug);
  const others = CONNECTOR_PAGES.filter((other) => other.slug !== page.slug);
  return twin(
    { title: item.name, description: connectorPageDescription(page), path, type: "landing" },
    site,
    [`${item.how}.`, "", `- Live page: ${link(item.name, site.url(path))}`, `- ${link("Read docs", item.docs)}`],
    [
      section(
        "How it works",
        ...page.steps.map((step) => `- ${step}`),
        "",
        `${page.code.label}:`,
        "",
        fence(page.code.lang, page.code.code),
        ...(page.also ? ["", `${page.also.label}:`, "", fence(page.also.lang, page.also.code)] : []),
      ),
      section("Try it", `${page.try} The live page runs on sample data.`),
      section("Sample data", ...sampleLines(page, site)),
      section(
        "More live connector pages",
        ...others.map((other) => itemLine(other.item.name, other.item.how, connectorHref(other.slug), site)),
        "",
        `Every connector is in the catalog, ${twinLink(CONNECTORS_TITLE, ROUTES.connectors, site)}.`,
      ),
    ],
  );
}

/** Every twin of the section by its page's path, for the registry in `lib/markdown`. */
export const CONNECTOR_TWINS: Record<string, (site: MarkdownSite) => string> = Object.fromEntries([
  [ROUTES.connectors, connectorsTwin],
  ...CONNECTOR_PAGES.map((page) => [connectorHref(page.slug), (site: MarkdownSite) => connectorPageTwin(page.slug, site)]),
]);
