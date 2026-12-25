import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { searchPages } from "@/components/site/command-search";
import { CONNECTOR_COUNT, CONNECTOR_SECTIONS, CONNECTORS_DESCRIPTION, CONNECTORS_TAGLINE, connectorId, countIn, routeLine, searchText } from "@/lib/connectors";
import { demoLook, jsonWithLook, timeLook, xmlWithLook } from "@/lib/connectors/look";
import { CONNECTOR_TWINS, connectorPageTwin, connectorsTwin } from "@/lib/connectors/markdown";
import { CONNECTOR_PAGE_PATHS, CONNECTOR_PAGES, PAGE_SLUGS, connectorHref, connectorNeighbours, connectorPageDescription, connectorPageSeo, getConnectorPage } from "@/lib/connectors/pages";
import {
  CSV_SAMPLE,
  EDITABLE_ROWS,
  FEATURE_ID,
  FEATURE_NAME,
  GEOJSON_FILE,
  JSON_SAMPLE,
  JSONP_CALLBACK,
  JSONP_FILES,
  LIVE_SCHEMA,
  MAP_BANDS,
  MAP_RANGE,
  MAP_REGIONS,
  ODATA_QUERIES,
  POLL_LIMIT_SECONDS,
  POLL_SECONDS,
  PUSH_RANGE,
  PUSH_START,
  RECORDS_SAMPLE,
  SALES_FILES,
  SAMPLE_FILES,
  SAMPLE_TABLES,
  SHEET_ADDRESS,
  SHEET_FILE,
  TABLE_SAMPLE,
  TOPOJSON_FILE,
  TOPOJSON_OBJECT,
  XML_SAMPLE,
  fileName,
  liveRow,
  liveRows,
} from "@/lib/connectors/samples";
import { labelColumns, numberColumns, parseDelimited, pointsOf, pointsSource, recordsToTable, toNumber, toTabbed, toTable } from "@/lib/connectors/tables";
import { ROUTE_INFO, type Route } from "@/lib/connectors/types";
import { SITE_PAGES, isSitePage } from "@/lib/discovery/pages";
import { llmsTxt } from "@/lib/discovery/llms";
import { FEED_CONTENT_TYPE, FEED_PATH, FEED_SERIES, feedReading, feedResponse, feedValues } from "@/lib/edge/connector-feed";
import { markdownFor } from "@/lib/markdown";
import { MARKDOWN_PAGES, markdownPathFor } from "@/lib/markdown/paths";
import { ROUTES } from "@/lib/routes";
import { GET as feedEndpoint } from "@/pages/connectors/feed.txt";
import connectorFeed, { config as feedConfig } from "../../netlify/edge-functions/connector-feed";

const ENTRIES = CONNECTOR_SECTIONS.flatMap((section) => section.groups.flatMap((group) => group.items.map((item) => ({ item, group, section }))));

const publicDir = join(process.cwd(), "public");
const sampleText = (path: string) => readFileSync(join(publicDir, path), "utf8");

/** FusionCharts' own pages: the only proof a tile may give for something FusionCharts does itself. */
const isOwnPage = (url: string): boolean => {
  const { hostname, pathname } = new URL(url);
  return hostname === "fusioncharts.com" || hostname.endsWith(".fusioncharts.com") || (hostname === "github.com" && pathname.startsWith("/fusioncharts/"));
};

/**
 * Never three or more items in one sentence: a sentence has one comma at most. These are whole sentences, where a
 * comma may be followed by a pair, as in "it reads both, passed in or fetched", so the tiles' stricter rule stays theirs.
 */
function expectNoLists(text: string, where: string) {
  for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence.split(",").length, `${where}: ${sentence}`).toBeLessThanOrEqual(2);
  expect(text, where).not.toContain("·");
}

describe("connectors catalog", () => {
  it("has sections with unique ids, each with tiles in every group", () => {
    const ids = CONNECTOR_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const section of CONNECTOR_SECTIONS) {
      expect(section.id, section.title).toMatch(/^[a-z][a-z-]*$/);
      expect(section.groups.length, section.id).toBeGreaterThan(0);
      for (const group of section.groups) expect(group.items.length, `${section.id}: ${group.title}`).toBeGreaterThan(0);
      const titles = section.groups.map((g) => g.title);
      expect(new Set(titles).size, section.id).toBe(titles.length);
    }
  });

  it("names each connector once in its section, and gives every tile its own anchor", () => {
    for (const section of CONNECTOR_SECTIONS) {
      const names = section.groups.flatMap((g) => g.items.map((i) => i.name.toLowerCase()));
      expect(names.filter((name, i) => names.indexOf(name) !== i), section.id).toEqual([]);
    }
    const anchors = ENTRIES.map((e) => connectorId(e.section, e.item));
    expect(anchors.filter((id, i) => anchors.indexOf(id) !== i)).toEqual([]);
    for (const id of anchors) expect(id).toMatch(/^[a-z][a-z0-9-]*[a-z0-9]$/);
    expect(anchors.filter((id) => CONNECTOR_SECTIONS.some((s) => s.id === id || `${s.id}-title` === id))).toEqual([]);
  });

  it("keeps the copy short and plain", () => {
    // The page's one line, which its description, its twin and llms.txt repeat.
    expect(CONNECTORS_TAGLINE).toBe("Create charts from data, whatever the source");
    expect(CONNECTORS_DESCRIPTION).toBe(`${CONNECTORS_TAGLINE}.`);
    for (const section of CONNECTOR_SECTIONS) {
      // A section is its heading and its groups: no line under the heading.
      expect(Object.keys(section).sort()).toEqual(["groups", "id", "title"]);
      for (const text of [section.title, ...section.groups.map((g) => g.title)]) expect(text, section.id).not.toMatch(/[.·]$|·/);
    }
    for (const { item, section } of ENTRIES) {
      const where = `${section.id}: ${item.name}`;
      expect(item.how.length, where).toBeGreaterThan(0);
      expect(item.how.length, where).toBeLessThanOrEqual(80);
      expect(item.how, where).not.toMatch(/\.$/);
      expect(item.how, where).not.toContain("·");
      // Never three or more items in one sentence: no second comma, and no "a, b and c". A comma that joins two
      // clauses, as in "it reads the file, and nothing leaves the page", is fine.
      expect(item.how.split(",").length, where).toBeLessThanOrEqual(2);
      expect(item.how, where).not.toMatch(/,(?! (and|or) ).* (and|or) /);
      // Copy names no release number, so it never goes stale.
      expect(item.how, where).not.toMatch(/\bv?\d+\.\d+/);
      expect(item.name.trim(), where).toBe(item.name);
      if (item.via !== undefined) {
        expect(item.via.length, where).toBeGreaterThan(0);
        expect(item.via, where).not.toContain("·");
      }
    }
  });

  it("links every tile to https documentation", () => {
    for (const { item, section } of ENTRIES) {
      for (const url of [item.docs, ...(item.guide ? [item.guide] : [])]) {
        expect(new URL(url).protocol, `${section.id}: ${item.name}`).toBe("https:");
      }
    }
  });

  it("says built in or add-on only with FusionCharts' own page as proof", () => {
    for (const { item, section } of ENTRIES) {
      if (item.route === "built-in" || item.route === "add-on") expect(isOwnPage(item.docs), `${section.id}: ${item.name}`).toBe(true);
    }
  });

  it("uses every route, and counts every tile once", () => {
    const routes = Object.keys(ROUTE_INFO) as Route[];
    for (const route of routes) {
      expect(ENTRIES.some((e) => e.item.route === route), route).toBe(true);
      expect(ROUTE_INFO[route].label, route).not.toMatch(/\.$/);
    }
    expect(ENTRIES).toHaveLength(CONNECTOR_COUNT);
    expect(CONNECTOR_SECTIONS.reduce((n, s) => n + countIn(s), 0)).toBe(CONNECTOR_COUNT);
  });

  it("writes each tile's route line from its route and what it is used with", () => {
    for (const { item } of ENTRIES) {
      const line = routeLine(item);
      expect(line.startsWith(ROUTE_INFO[item.route].label)).toBe(true);
      expect(line).toBe(item.via ? `${ROUTE_INFO[item.route].label}, with ${item.via}` : ROUTE_INFO[item.route].label);
    }
  });

  it("gives the sidebar's filter each connector's name, group, section and route in lower case", () => {
    for (const { item, group, section } of ENTRIES) {
      const text = searchText(item, group, section);
      expect(text).toBe(text.toLowerCase());
      for (const part of [item.name, group.title, section.title, ROUTE_INFO[item.route].label]) expect(text).toContain(part.toLowerCase());
    }
  });
});

describe("live connector pages", () => {
  /** The connectors with a page of their own, by name, in the catalog's order. */
  const WITH_PAGES = [
    "JSON",
    "XML",
    "JSON by URL",
    "XML by URL",
    "Map data",
    "Time-series table",
    "Polling an address",
    "Push from your code",
    "Live time-series rows",
    "CSV",
    "JSON in another structure",
    "JSONP",
    "HTML table",
    "GeoJSON",
    "TopoJSON",
    "CSV file on the server",
    "JSON file on the server",
    "Google Sheets, published",
    "A file from disk",
    "A paste from a spreadsheet",
    "OData",
  ];

  it("gives a page to every built-in way to read data, and to the sources a page most often reads itself", () => {
    expect(CONNECTOR_PAGES.map((page) => page.item.name)).toEqual(WITH_PAGES);
    expect(ENTRIES.filter((e) => e.item.page).map((e) => e.item.page)).toEqual(CONNECTOR_PAGES.map((page) => page.slug));
    // Every tile of the two built-in groups has a page, and each of those pages is backed by FusionCharts' own docs.
    const builtIn = ENTRIES.filter((e) => e.section.id === "formats" && ["Built-in handling", "Live data"].includes(e.group.title));
    expect(builtIn).toHaveLength(9);
    for (const { item } of builtIn) {
      expect(item.page, item.name).toBeTruthy();
      expect(item.route, item.name).toBe("built-in");
    }
    // No page claims more than its tile does: the route stays the tile's own.
    for (const page of CONNECTOR_PAGES) {
      if (page.item.route === "built-in" || page.item.route === "add-on") expect(isOwnPage(page.item.docs), page.slug).toBe(true);
      else expect(page.item.route, page.slug).toBe("browser");
    }
    expect(CONNECTOR_PAGES.filter((page) => page.item.route === "add-on").map((page) => page.demo)).toEqual(["server-csv", "server-json"]);
  });

  it("has content for each page's slug, and no content without a page", () => {
    const slugs = CONNECTOR_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect([...PAGE_SLUGS].sort()).toEqual([...slugs].sort());
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z][a-z0-9-]*[a-z0-9]$/);
      expect(getConnectorPage(slug)?.slug).toBe(slug);
      expect(connectorHref(slug)).toBe(`${ROUTES.connectors}/${slug}`);
    }
    expect(getConnectorPage("no-such-page")).toBeUndefined();
    expect(getConnectorPage(undefined)).toBeUndefined();
    // Each page runs its own demo.
    expect(new Set(CONNECTOR_PAGES.map((page) => page.demo)).size).toBe(CONNECTOR_PAGES.length);
  });

  it("links each page to the one before and the one after, in the catalog's order, without wrapping", () => {
    CONNECTOR_PAGES.forEach((page, i) => {
      const { prev, next } = connectorNeighbours(page.slug);
      const before = CONNECTOR_PAGES[i - 1];
      const after = CONNECTOR_PAGES[i + 1];
      expect(prev).toEqual(before && { href: connectorHref(before.slug), title: before.item.name });
      expect(next).toEqual(after && { href: connectorHref(after.slug), title: after.item.name });
    });
    expect(connectorNeighbours("no-such-page")).toEqual({});
  });

  it("keeps each page's words short and plain, with code that carries no comments", () => {
    for (const page of CONNECTOR_PAGES) {
      expectNoLists(page.try, page.slug);
      expect(page.try, page.slug).toMatch(/^[A-Z].*\.$/);
      expect(page.steps.length, page.slug).toBeGreaterThanOrEqual(2);
      expect(page.steps.length, page.slug).toBeLessThanOrEqual(4);
      for (const step of page.steps) {
        expectNoLists(step, page.slug);
        expect(step, page.slug).toMatch(/\.$/);
        expect(step.length, step).toBeLessThanOrEqual(125);
        // Backticks come in pairs, as they mark code.
        expect(step.split("`").length % 2, step).toBe(1);
        expect(step, page.slug).not.toMatch(/\bv?\d+\.\d+/);
      }
      for (const block of [page.code, ...(page.also ? [page.also] : [])]) {
        expect(block.label.length, page.slug).toBeGreaterThan(0);
        expect(block.code, page.slug).not.toMatch(/^\s*\/\/|\/\*/m);
        expect(block.code.split("\n").length, page.slug).toBeLessThanOrEqual(30);
      }
      expect(page.code.code, page.slug).toMatch(/FusionCharts|feedData|setJSONData|Charts\.ColumnChart/);
      expect(connectorPageDescription(page)).toBe(`${page.item.how}. ${page.try}`);
    }
  });

  it("names in its code what each tile says the connector is used with", () => {
    const code = (slug: string) => getConnectorPage(slug)!.code.code;
    expect(code("json")).toContain('dataFormat: "json"');
    expect(code("xml")).toContain('dataFormat: "xml"');
    expect(code("json-by-url")).toContain('dataFormat: "jsonurl"');
    expect(code("json-by-url")).toContain(SAMPLE_FILES[0].json);
    expect(code("xml-by-url")).toContain('dataFormat: "xmlurl"');
    expect(code("xml-by-url")).toContain(SAMPLE_FILES[0].xml);
    expect(code("map-data")).toContain(`id: "${MAP_REGIONS[0].id}"`);
    expect(code("time-series-table")).toContain("createDataTable(rows, schema)");
    expect(code("polling")).toContain(`dataStreamURL: "${FEED_PATH}"`);
    expect(code("polling")).toContain(`refreshInterval: "${POLL_SECONDS}"`);
    expect(code("push")).toContain("chart.feedData(");
    expect(code("live-time-series")).toContain("chart.feedData([");
    for (const name of FEED_SERIES) expect(code("polling")).toContain(`seriesname: "${name}"`);

    expect(code("csv")).toContain("Papa.parse(");
    expect(code("json-in-another-structure")).toContain(`fetch("${SALES_FILES.json}")`);
    expect(code("jsonp")).toContain(`window.${JSONP_CALLBACK} = `);
    expect(code("jsonp")).toContain(JSONP_FILES[0].path);
    expect(getConnectorPage("jsonp")!.also!.code.startsWith(`${JSONP_CALLBACK}(`)).toBe(true);
    expect(code("html-table")).toContain("table.rows");
    expect(code("geojson")).toContain(`fetch("${GEOJSON_FILE}")`);
    expect(code("topojson")).toContain('import { feature } from "topojson-client";');
    expect(code("topojson")).toContain(`topology.objects.${TOPOJSON_OBJECT}`);
    expect(code("google-sheets-published")).toContain(SHEET_ADDRESS);
    expect(code("file-from-disk")).toContain("file.text()");
    expect(code("paste-from-a-spreadsheet")).toContain('addEventListener("paste"');
    expect(code("odata")).toContain(ODATA_QUERIES[1].address);
    expect(code("odata")).toContain("{ value }");
  });

  it("says plainly where a page does a named library's work itself, and where the drawing happens", () => {
    // These tiles name a CSV library the site does not ship, so their pages say they parse with their own lines.
    for (const slug of ["csv", "google-sheets-published", "file-from-disk"]) {
      const page = getConnectorPage(slug)!;
      expect(page.steps.join(" "), slug).toContain("This page parses the sample with a few lines of its own.");
      expect(page.steps.join(" "), slug).toContain("Papa Parse");
    }
    // The two .NET pages show C#, and say that their own chart is drawn in the browser.
    for (const slug of ["csv-file-on-the-server", "json-file-on-the-server"]) {
      const page = getConnectorPage(slug)!;
      expect(page.code.lang).toBe("csharp");
      expect(page.code.code).toMatch(/new (Csv|Json)FileSource\(/);
      expect(page.code.code).toContain("model.DataSources.Add(source);");
      expect(page.steps.join(" "), slug).toContain("The chart on this page is drawn in the browser");
    }
    // The pages whose service is somewhere else say their sample is a saved file.
    expect(getConnectorPage("odata")!.steps.join(" ")).toContain("saved files in OData's JSON format");
    expect(getConnectorPage("google-sheets-published")!.try).toContain("saved copy of what a published sheet returns");
  });

  it("sizes each page's title and description for search results", () => {
    const titles = new Set<string>();
    for (const page of CONNECTOR_PAGES) {
      const { title, description } = connectorPageSeo(page);
      expect(title.length, title).toBeGreaterThanOrEqual(50);
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title.startsWith(`${page.item.name}:`), title).toBe(true);
      expect(description.length, description).toBeGreaterThanOrEqual(120);
      expect(description.length, description).toBeLessThanOrEqual(160);
      titles.add(title);
    }
    expect(titles.size).toBe(CONNECTOR_PAGES.length);
  });

  it("joins the sitemap, the Markdown twins, llms.txt and the command menu", async () => {
    expect(CONNECTOR_PAGE_PATHS).toEqual(CONNECTOR_PAGES.map((page) => connectorHref(page.slug)));
    const site = { url: (path: string) => `https://example.test${path}`, updated: "2026-01-01" };
    const llms = llmsTxt(site.url);
    for (const path of CONNECTOR_PAGE_PATHS) {
      expect(isSitePage(path), path).toBe(true);
      expect(MARKDOWN_PAGES, path).toContain(path);
      expect(markdownPathFor(path)).toBe(`${path}.md`);
      expect(await markdownFor(path, site), path).toBe(CONNECTOR_TWINS[path](site));
      expect(llms).toContain(`](https://example.test${path}.md): `);
    }
    expect(llms).toContain(`[Connectors](https://example.test${ROUTES.connectors}.md): ${CONNECTORS_TAGLINE}`);
    // The catalog comes first, then its pages in order.
    const at = SITE_PAGES.indexOf(ROUTES.connectors);
    expect(SITE_PAGES.slice(at, at + 1 + CONNECTOR_PAGE_PATHS.length)).toEqual([ROUTES.connectors, ...CONNECTOR_PAGE_PATHS]);
    expect(Object.keys(CONNECTOR_TWINS)).toEqual([ROUTES.connectors, ...CONNECTOR_PAGE_PATHS]);

    // The command menu finds every page by its name, and by what its tile says it is used with.
    for (const page of CONNECTOR_PAGES) {
      const hit = searchPages(page.item.name).find((result) => result.id === `connector-${page.slug}`);
      expect(hit, page.slug).toEqual({ id: `connector-${page.slug}`, label: page.item.name, hint: "Connector", href: connectorHref(page.slug) });
    }
    expect(searchPages("feeddata").map((result) => result.href)).toContain(connectorHref("push"));
    expect(searchPages("connector").filter((result) => result.id.startsWith("connector-"))).toHaveLength(CONNECTOR_PAGES.length);
    expect(searchPages("zzzz-no-such-page")).toEqual([]);
  });
});

describe("live connector pages: sample data", () => {
  it("starts the JSON and XML pages from data a chart can read", () => {
    const json = JSON.parse(JSON_SAMPLE) as { chart: { caption: string }; data: { label: string; value: string }[] };
    expect(json.chart.caption).toMatch(/^Sample /);
    expect(json.data.length).toBeGreaterThan(3);
    for (const point of json.data) expect(Number.isFinite(Number(point.value)), point.label).toBe(true);
    expect(XML_SAMPLE).toMatch(/^<chart caption="Sample [^"]+"/);
    expect(XML_SAMPLE.trim().endsWith("</chart>")).toBe(true);
    expect(XML_SAMPLE.match(/<set label="[^"]+" value="\d+" \/>/g)?.length).toBeGreaterThan(3);
  });

  it("keeps every sample file on disk, and no file without a page that reads it", () => {
    const named = [
      ...SAMPLE_FILES.flatMap((file) => [file.json, file.xml]),
      ...JSONP_FILES.map((file) => file.path),
      ...ODATA_QUERIES.map((query) => query.file),
      SALES_FILES.csv,
      SALES_FILES.json,
      SHEET_FILE,
      GEOJSON_FILE,
      TOPOJSON_FILE,
    ];
    expect(new Set(named).size).toBe(named.length);
    expect(readdirSync(join(publicDir, "data/connectors")).sort()).toEqual(named.map(fileName).sort());
    // Every one is a file of this site: the pages fetch nothing from anywhere else.
    for (const path of named) expect(path, path).toMatch(/^\/data\/connectors\/[a-z-]+(\.[a-z]+)+$/);
  });

  it("holds the same data in each by-URL sample file, as JSON, as XML and as a JSONP script", () => {
    expect(SAMPLE_FILES).toHaveLength(3);
    SAMPLE_FILES.forEach((file, i) => {
      const json = JSON.parse(sampleText(file.json)) as { chart: Record<string, string>; data: { label: string; value: string }[] };
      expect(json.chart.caption).toBe(file.title);
      expect(file.title).toMatch(/^Sample /);
      // The file holds data only: the page adds the look, and export is never named (see `lib/connectors/look`).
      expect(Object.keys(json.chart).map((key) => key.toLowerCase())).not.toContain("exportenabled");
      const xml = sampleText(file.xml);
      expect(xml).toContain(`<chart caption="${file.title}"`);
      expect(xml.toLowerCase()).not.toContain("exportenabled");
      const sets = [...xml.matchAll(/<set label="([^"]+)" value="([^"]+)" \/>/g)].map(([, label, value]) => ({ label, value }));
      expect(sets).toEqual(json.data);

      // The script is one call of the page's function, with the same object as its argument.
      const script = sampleText(JSONP_FILES[i].path).trim();
      expect(JSONP_FILES[i].id).toBe(file.id);
      expect(JSONP_FILES[i].title).toBe(file.title);
      expect(JSONP_FILES[i].path.endsWith(".js"), "a script must be served as one").toBe(true);
      expect(script.startsWith(`${JSONP_CALLBACK}(`) && script.endsWith(");")).toBe(true);
      expect(JSON.parse(script.slice(JSONP_CALLBACK.length + 1, -2))).toEqual(json);
    });
  });

  it("keeps the sales sample the same as text, as a CSV file and as a JSON file", () => {
    const fromText = toTable(parseDelimited(CSV_SAMPLE))!;
    expect(toTable(parseDelimited(sampleText(SALES_FILES.csv)))).toEqual(fromText);
    expect(recordsToTable(JSON.parse(sampleText(SALES_FILES.json)))).toEqual(fromText);
    expect(recordsToTable(JSON.parse(RECORDS_SAMPLE))).toEqual(fromText);
    expect(fromText.header[0]).toBe("Region");
    // More than one number column, so the reader has a column to pick.
    expect(numberColumns(fromText).length).toBeGreaterThan(1);
    expect(fromText.rows.length).toBeGreaterThan(3);
  });

  it("saves the published sheet as Google returns one: quoted cells, and a carriage return in each line ending", () => {
    const text = sampleText(SHEET_FILE);
    const lines = text.split("\r\n");
    expect(lines.length).toBeGreaterThan(4);
    expect(text.replace(/\r\n/g, ""), "no line ends another way").not.toMatch(/[\r\n]/);
    expect(text.endsWith("\n")).toBe(false);
    // A header with a comma in it, and numbers shown with a thousands separator, arrive in quotes.
    expect(lines[0]).toContain('"Revenue, USD"');
    expect(lines[1]).toMatch(/^[A-Z][a-z]+,"\d{1,3},\d{3}",\d+,"\d{1,3},\d{3}"$/);
    const table = toTable(parseDelimited(text))!;
    expect(table.header).toEqual(["Month", "Visits", "Signups", "Revenue, USD"]);
    expect(numberColumns(table)).toEqual([1, 2, 3]);
    expect(pointsOf(table, 0, 1)[0]).toEqual({ label: "January", value: 12400 });
    expect(SHEET_ADDRESS).toMatch(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/[A-Z_]+\/pub\?output=csv$/);
  });

  it("saves each OData answer in OData's JSON format, with the rows its address asks for", () => {
    const rows = (file: string) => {
      const answer = JSON.parse(sampleText(file)) as { "@odata.context": string; value: { Name: string; UnitsSold: number; Rating: number }[] };
      expect(answer["@odata.context"]).toMatch(/\/\$metadata#Products$/);
      expect(recordsToTable(answer.value)?.header.slice(0, 3)).toEqual(["Name", "UnitsSold", "Rating"]);
      return answer.value;
    };
    const [all, top, rated] = ODATA_QUERIES;
    expect(ODATA_QUERIES).toHaveLength(3);
    for (const query of ODATA_QUERIES) {
      // An address a reader would recognize, on a host kept for examples, which nothing fetches.
      expect(new URL(query.address).hostname).toBe("services.example.com");
      expect(query.address).toMatch(/\/odata\/Products\?\$/);
      expect(query.label.length).toBeLessThanOrEqual(16);
    }
    const everything = rows(all.file);
    expect(everything.length).toBeGreaterThan(5);
    expect(top.address).toContain("$orderby=UnitsSold desc&$top=5");
    expect(rows(top.file)).toEqual([...everything].sort((a, b) => b.UnitsSold - a.UnitsSold).slice(0, 5));
    expect(rated.address).toContain("$filter=Rating ge 4");
    expect(rows(rated.file)).toEqual(everything.filter((row) => row.Rating >= 4));
  });

  it("gives each GeoJSON feature the id of a region of the world map, and values to pick from", () => {
    const file = JSON.parse(sampleText(GEOJSON_FILE)) as { type: string; features: { type: string; geometry: { type: string; coordinates: number[] }; properties: Record<string, string | number> }[] };
    expect(file.type).toBe("FeatureCollection");
    expect(file.features.map((f) => f.properties[FEATURE_ID])).toEqual(MAP_REGIONS.map((region) => region.id));
    expect(file.features.map((f) => f.properties[FEATURE_NAME])).toEqual(MAP_REGIONS.map((region) => region.name));
    for (const f of file.features) {
      expect(f.type).toBe("Feature");
      expect(f.geometry.type).toBe("Point");
      expect(Math.abs(f.geometry.coordinates[0])).toBeLessThanOrEqual(180);
      expect(Math.abs(f.geometry.coordinates[1])).toBeLessThanOrEqual(90);
    }
    const table = recordsToTable(file.features.map((f) => f.properties))!;
    expect(numberColumns(table).map((i) => table.header[i])).toEqual(["stores", "staff", "customers"]);
  });

  it("stores each shared border of the TopoJSON sample once, and converts to closed GeoJSON shapes", () => {
    const topology = JSON.parse(sampleText(TOPOJSON_FILE)) as Topology;
    expect(topology.type).toBe("Topology");
    const object = topology.objects[TOPOJSON_OBJECT] as GeometryCollection<{ name: string; stores: number; staff: number }>;
    expect(object.geometries).toHaveLength(4);
    // Four districts on a grid have four borders between them, and each is an arc two districts use.
    const used = object.geometries.flatMap((g) => (g.type === "Polygon" ? g.arcs.flat().map((arc) => (arc < 0 ? ~arc : arc)) : []));
    expect(new Set(used).size).toBe(topology.arcs.length);
    expect(used.filter((arc, i) => used.indexOf(arc) !== i).length).toBe(4);

    const { features } = feature(topology, object);
    expect(features).toHaveLength(4);
    for (const f of features) {
      expect(f.geometry.type).toBe("Polygon");
      const ring = (f.geometry as GeoJSON.Polygon).coordinates[0];
      expect(ring).toHaveLength(5);
      expect(ring[0]).toEqual(ring[ring.length - 1]);
      expect(f.properties.name).toMatch(/ district$/);
    }
    const table = recordsToTable(features.map((f) => f.properties))!;
    expect(numberColumns(table).map((i) => table.header[i])).toEqual(["stores", "staff"]);
  });

  it("starts the HTML table and the paste sample from a table with a header and numbers", () => {
    const table = toTable(TABLE_SAMPLE)!;
    expect(table.header).toEqual([...TABLE_SAMPLE[0]]);
    expect(labelColumns(table)).toEqual([0]);
    expect(numberColumns(table)).toEqual([1, 2]);
    expect(toTable(parseDelimited(toTabbed(table), "\t"))).toEqual(table);
  });

  it("gives every region of the map a value on the scale, and every value a band", () => {
    expect(new Set(MAP_REGIONS.map((region) => region.id)).size).toBe(MAP_REGIONS.length);
    for (const region of MAP_REGIONS) {
      expect(region.id).toMatch(/^[A-Z]{2}$/);
      expect(region.value).toBeGreaterThanOrEqual(MAP_RANGE.min);
      expect(region.value).toBeLessThanOrEqual(MAP_RANGE.max);
    }
    for (let value = MAP_RANGE.min; value <= MAP_RANGE.max; value += MAP_RANGE.step) {
      expect(MAP_BANDS.filter((band) => value >= band.min && value <= band.max), String(value)).toHaveLength(1);
    }
    // The starting values show more than one color.
    expect(new Set(MAP_REGIONS.map((region) => MAP_BANDS.findIndex((band) => region.value <= band.max))).size).toBeGreaterThan(2);
  });

  it("builds time-series tables whose rows follow their schema, in date order", () => {
    expect(SAMPLE_TABLES).toHaveLength(2);
    for (const table of [...SAMPLE_TABLES, { id: "live", schema: LIVE_SCHEMA, rows: liveRows() }]) {
      expect(table.schema[0].type, table.id).toBe("date");
      // More than one number column, so the chart is never a single color.
      expect(table.schema.slice(1).length, table.id).toBeGreaterThan(1);
      expect(table.rows.length, table.id).toBeGreaterThan(EDITABLE_ROWS);
      for (const row of table.rows) {
        expect(row).toHaveLength(table.schema.length);
        expect(typeof row[0]).toBe("string");
        for (const value of row.slice(1)) expect(Number.isFinite(value), `${table.id}: ${row[0]}`).toBe(true);
      }
      const dates = table.rows.map((row) => String(row[0]));
      expect([...dates].sort(), table.id).toEqual(dates);
      expect(new Set(dates).size, table.id).toBe(dates.length);
    }
  });

  it("adds live rows one day at a time, the same on every visit", () => {
    const rows = liveRows();
    expect(liveRow(rows.length)).toEqual(liveRow(rows.length));
    expect(liveRows(rows.length + 1).slice(0, rows.length)).toEqual(rows);
    expect(String(liveRow(rows.length)[0]) > String(rows[rows.length - 1][0])).toBe(true);
    expect(Date.parse(String(liveRow(rows.length)[0])) - Date.parse(String(rows[rows.length - 1][0]))).toBe(86_400_000);
  });

  it("keeps the readings a page starts with on its scale", () => {
    for (const value of [PUSH_RANGE.start, ...PUSH_START]) {
      expect(value).toBeGreaterThanOrEqual(PUSH_RANGE.min);
      expect(value).toBeLessThanOrEqual(PUSH_RANGE.max);
    }
    expect(POLL_LIMIT_SECONDS).toBe(120);
    expect(POLL_SECONDS).toBeGreaterThanOrEqual(1);
  });
});

describe("live connector pages: rows and columns the pages read themselves", () => {
  it("parses delimited text: quoted cells, doubled quotes, both line endings, and no empty rows", () => {
    expect(parseDelimited("a,b\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(parseDelimited('name,note\r\n"Smith, J","said ""hi"""\r\n\r\n"two\nlines",x')).toEqual([
      ["name", "note"],
      ["Smith, J", 'said "hi"'],
      ["two\nlines", "x"],
    ]);
    expect(parseDelimited("a\tb\tc\r\n1\t\t3", "\t")).toEqual([
      ["a", "b", "c"],
      ["1", "", "3"],
    ]);
    // A quote inside a cell that did not start with one is just a character.
    expect(parseDelimited('5" disk,2')).toEqual([['5" disk', "2"]]);
    expect(parseDelimited("")).toEqual([]);
    expect(parseDelimited("\n \n,,\n")).toEqual([]);
    expect(parseDelimited("a,b,")).toEqual([["a", "b", ""]]);
  });

  it("turns rows into a table as wide as its header, and names a column that has no name", () => {
    expect(toTable([["a"]])).toBeNull();
    expect(toTable([])).toBeNull();
    expect(toTable([[" Region ", ""], ["North", "1", "extra"], ["South"]])).toEqual({ header: ["Region", "Column 2"], rows: [["North", "1"], ["South", ""]] });
  });

  it("turns a list of plain objects into a table, whatever keys each object has", () => {
    expect(recordsToTable([{ a: 1, b: "x" }, { b: "y", c: null }])).toEqual({ header: ["a", "b", "c"], rows: [["1", "x", ""], ["", "y", ""]] });
    expect(recordsToTable([{ a: { deep: true } }])?.rows).toEqual([['{"deep":true}']]);
    for (const other of [null, {}, "text", [], [1, 2], [{ a: 1 }, "x"], [{}]]) expect(recordsToTable(other), JSON.stringify(other)).toBeNull();
  });

  it("reads a number as a spreadsheet writes it, and nothing else as one", () => {
    expect(toNumber("12,400")).toBe(12400);
    expect(toNumber(" 1,234,567.5 ")).toBe(1234567.5);
    expect(toNumber("$8.50")).toBe(8.5);
    expect(toNumber("45%")).toBe(45);
    expect(toNumber("-3")).toBe(-3);
    expect(toNumber(".5")).toBe(0.5);
    for (const other of ["", " ", "North", "12 apples", "1,2", "3,5", "1e3", "--1", "2026-01-01"]) expect(toNumber(other), other).toBeNull();
  });

  it("finds the columns a chart can draw, and the columns that can label them", () => {
    const table = { header: ["Region", "Sales", "Note", "Empty"], rows: [["North", "4,200", "ok", ""], ["South", "", "12", ""], ["East", "5300", "", ""]] };
    expect(numberColumns(table)).toEqual([1]);
    expect(labelColumns(table)).toEqual([0, 2, 3]);
    // Rows without a number are left out, not drawn as zero.
    expect(pointsOf(table, 0, 1)).toEqual([
      { label: "North", value: 4200 },
      { label: "East", value: 5300 },
    ]);
    const numbers = { header: ["Year", "Sales"], rows: [["2024", "10"], ["2025", "12"]] };
    expect(labelColumns(numbers)).toEqual([0, 1]);
    expect(numberColumns(numbers)).toEqual([0, 1]);
  });

  it("writes the chart's own structure for a list of points, under the look", () => {
    const source = pointsSource({ theme: "nova-dark" }, { caption: "Sales", labels: "Region", values: "Total" }, [{ label: "North", value: 4200 }]);
    expect(source.chart).toMatchObject({ theme: "nova-dark", caption: "Sales", xAxisName: "Region", yAxisName: "Total" });
    expect(source.data).toEqual([{ label: "North", value: "4200" }]);
  });
});

describe("live connector pages: the look added to the reader's data", () => {
  it("names a theme and the whole palette, keeps room for the trial notice, and leaves the caption and export alone", () => {
    for (const mode of ["light", "dark"] as const) {
      const look = demoLook(mode);
      expect(look.theme).toBe(`nova-${mode}`);
      expect(look.paletteColors.split(",").length).toBeGreaterThan(5);
      // The bottom row of any chart sits above the corner where FusionCharts prints its trial notice.
      expect(Number(look.chartBottomMargin)).toBeGreaterThanOrEqual(26);
      for (const key of Object.keys(look)) expect(key.toLowerCase()).not.toMatch(/^(caption|subcaption|captionfontsize|exportenabled)$/);
      expect(timeLook(mode).theme).toBe(`nova-${mode}`);
    }
    expect(demoLook("light").bgColor).not.toBe(demoLook("dark").bgColor);
  });

  it("adds the look under a JSON source's own settings, whatever their case", () => {
    const look = { theme: "nova-dark", bgColor: "#14161d", showValues: "0" };
    const out = jsonWithLook({ chart: { caption: "Mine", BGCOLOR: "#ffffff" }, data: [{ value: "1" }] }, look) as { chart: Record<string, string>; data: unknown[] };
    expect(out.chart).toEqual({ theme: "nova-dark", showValues: "0", caption: "Mine", BGCOLOR: "#ffffff" });
    expect(out.data).toEqual([{ value: "1" }]);
    expect((jsonWithLook({ data: [] }, look) as { chart: unknown }).chart).toEqual(look);
    for (const other of [null, 3, "text", [1, 2]]) expect(jsonWithLook(other, look)).toBe(other);
  });

  it("adds the look as attributes of an XML source's root, after its own", () => {
    const look = { theme: "nova-dark", bgColor: "#14161d", baseFont: 'Inter, "Segoe UI" & more' };
    const out = xmlWithLook(XML_SAMPLE, look);
    expect(out.startsWith('<chart caption="Sample visits by source" xAxisName="Source" yAxisName="Visits" theme="nova-dark" bgColor="#14161d" baseFont="Inter, &quot;Segoe UI&quot; &amp; more">')).toBe(true);
    expect(out.slice(out.indexOf(">") + 1)).toBe(XML_SAMPLE.slice(XML_SAMPLE.indexOf(">") + 1));
    // The reader's own setting wins, in any case, and nothing is added twice.
    expect(xmlWithLook('<CHART Theme="fusion" BGCOLOR="#fff"><set value="1" /></CHART>', look)).toBe(
      '<CHART Theme="fusion" BGCOLOR="#fff" baseFont="Inter, &quot;Segoe UI&quot; &amp; more"><set value="1" /></CHART>',
    );
    expect(xmlWithLook(out, look)).toBe(out);
    expect(xmlWithLook("<chart />", { theme: "x" })).toBe('<chart theme="x" />');
    for (const other of ["", "not xml", "<rows><row /></rows>"]) expect(xmlWithLook(other, look)).toBe(other);
  });
});

describe("the sample feed a real-time chart polls", () => {
  const NOON = Date.UTC(2026, 0, 15, 12, 0, 5);

  it("answers in the real-time chart's format: a time label, then a value per series", () => {
    const reading = feedReading(NOON);
    expect(reading).toMatch(/^&label=12:00:05&value=-?\d+(\.\d)?\|-?\d+(\.\d)?$/);
    expect(reading.split("value=")[1].split("|")).toHaveLength(FEED_SERIES.length);
    expect(reading).toBe(`&label=12:00:05&value=${feedValues(NOON).join("|")}`);
  });

  it("gives the same answer for the same moment, and moves smoothly from one poll to the next", () => {
    expect(feedReading(NOON)).toBe(feedReading(NOON));
    const seen = new Set<string>();
    let last = feedValues(NOON);
    for (let t = NOON; t <= NOON + 10 * 60_000; t += POLL_SECONDS * 1000) {
      const now = feedValues(t);
      seen.add(now.join("|"));
      for (const [i, value] of now.entries()) {
        expect(value).toBeGreaterThan(20);
        expect(value).toBeLessThan(80);
        expect(Math.abs(value - last[i])).toBeLessThan(9);
      }
      last = now;
    }
    expect(seen.size).toBeGreaterThan(100);
  });

  it("is never cached, tells the browser not to guess its type, and stays out of search results", async () => {
    const response = feedResponse(NOON);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(FEED_CONTENT_TYPE);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    // Netlify's `_headers` never reach an answer an edge function builds, so it names its own type and says not to guess.
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await response.text()).toBe(feedReading(NOON));
    const head = feedResponse(NOON, "HEAD");
    expect(await head.text()).toBe("");
    for (const name of ["content-type", "cache-control", "x-content-type-options", "x-robots-tag"]) expect(head.headers.get(name), name).toBe(response.headers.get(name));
  });

  it("is served by the Astro endpoint and, live, by the edge function at the same address", async () => {
    expect(FEED_PATH).toBe(`${ROUTES.connectors}/feed.txt`);
    expect(feedConfig.path).toBe(FEED_PATH);
    expect(feedConfig.onError).toBe("bypass");
    // The feed's address is not a page: it has no twin and stays out of the sitemap.
    expect(isSitePage(FEED_PATH)).toBe(false);
    expect(getConnectorPage("feed.txt")).toBeUndefined();

    const live = connectorFeed(new Request(`https://example.test${FEED_PATH}?num=0.5`));
    expect(live?.headers.get("cache-control")).toBe("no-store");
    expect(live?.headers.get("x-content-type-options")).toBe("nosniff");
    expect(live?.headers.get("content-type")).toBe(FEED_CONTENT_TYPE);
    expect(await live?.text()).toMatch(/^&label=\d\d:\d\d:\d\d&value=[\d.]+\|[\d.]+$/);
    expect(connectorFeed(new Request(`https://example.test${FEED_PATH}`, { method: "POST" }))).toBeUndefined();
    expect(await connectorFeed(new Request(`https://example.test${FEED_PATH}`, { method: "HEAD" }))?.text()).toBe("");

    const built = await (feedEndpoint as () => Response | Promise<Response>)();
    expect(await built.text()).toMatch(/^&label=\d\d:\d\d:\d\d&value=[\d.]+\|[\d.]+$/);
  });
});

describe("connectors Markdown twin", () => {
  const site = { url: (path: string) => `https://example.test${path}`, updated: "2026-01-01" };
  const twin = connectorsTwin(site);

  it("opens with the page's own line, then has a heading per section and a table row per connector", () => {
    expect(twin).toContain(`\n# Connectors\n\n${CONNECTORS_TAGLINE}.\n`);
    expect(twin).toContain(`\ndescription: "${CONNECTORS_DESCRIPTION}"\n`);
    for (const section of CONNECTOR_SECTIONS) expect(twin).toContain(`\n## ${section.title}\n\n${countIn(section).toLocaleString("en-US")} connector`);
    // The sections are the catalog's own, and nothing stands before them.
    expect(twin.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3))).toEqual(CONNECTOR_SECTIONS.map((section) => section.title));
    const rows = twin.split("\n").filter((line) => /\[Docs\]\(https:\/\/[^)]+\)(, \[FusionCharts guide\]\([^)]+\))? \|$/.test(line));
    expect(rows).toHaveLength(CONNECTOR_COUNT);
  });

  it("names each tile's route, and links each live page's twin from its row", () => {
    for (const route of Object.keys(ROUTE_INFO) as Route[]) expect(twin).toContain(` | ${ROUTE_INFO[route].label} | `);
    expect(twin).toContain("\n### Built-in handling\n");
    for (const page of CONNECTOR_PAGES) {
      expect(twin).toContain(`| [${page.item.name.replace(/[[\]|*_`<>]/g, "\\$&")}](https://example.test${connectorHref(page.slug)}.md) | `);
    }
  });

  it("writes a twin for each live page: how it works with its code, what to try, and the other pages", () => {
    for (const page of CONNECTOR_PAGES) {
      const text = connectorPageTwin(page.slug, site);
      const path = connectorHref(page.slug);
      expect(text.startsWith("---\n")).toBe(true);
      expect(text).toContain(`\nurl: "https://example.test${path}"\n`);
      expect(text).toContain(`\n# ${page.item.name}\n\n${page.item.how}.\n`);
      expect(text).toContain(`- Live page: [${page.item.name}](https://example.test${path})`);
      expect(text).toContain(`- [Read docs](${page.item.docs})`);
      // As on the page: no route line, and how it works before what to try.
      expect(text).not.toContain("- Route:");
      expect(text.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3))).toEqual(["How it works", "Try it", "Sample data", "More live connector pages"]);
      for (const step of page.steps) expect(text).toContain(`\n- ${step}\n`);
      expect(text).toContain(`\n${page.code.label}:\n\n\`\`\`${page.code.lang}\n${page.code.code}\n\`\`\`\n`);
      if (page.also) expect(text).toContain(`\n${page.also.label}:\n\n\`\`\`${page.also.lang}\n${page.also.code}\n\`\`\`\n`);
      expect(text).toContain(`\n## Try it\n\n${page.try} `);
      for (const other of CONNECTOR_PAGES) {
        const link = `](https://example.test${connectorHref(other.slug)}.md)`;
        if (other.slug === page.slug) expect(text).not.toContain(link);
        else expect(text).toContain(link);
      }
      expect(text).toContain(`[Connectors](https://example.test${ROUTES.connectors}.md)`);
      expect(text.split("\n").filter((line) => line.startsWith("# "))).toHaveLength(1);
    }
    expect(() => connectorPageTwin("no-such-page", site)).toThrow();
  });

  it("gives each twin the sample its page starts from, as text or as links to this site's files", () => {
    const sample = (slug: string) => connectorPageTwin(slug, site).split("\n## Sample data\n")[1].split("\n## ")[0];
    expect(sample("json")).toContain(JSON_SAMPLE);
    expect(sample("xml")).toContain(XML_SAMPLE);
    expect(sample("csv")).toContain(CSV_SAMPLE);
    expect(sample("json-in-another-structure")).toContain(RECORDS_SAMPLE);
    for (const file of SAMPLE_FILES) {
      expect(sample("json-by-url")).toContain(`(https://example.test${file.json})`);
      expect(sample("xml-by-url")).toContain(`(https://example.test${file.xml})`);
    }
    for (const file of JSONP_FILES) expect(sample("jsonp")).toContain(`(https://example.test${file.path})`);
    expect(sample("polling")).toContain(`(https://example.test${FEED_PATH})`);
    expect(sample("geojson")).toContain(`(https://example.test${GEOJSON_FILE})`);
    expect(sample("topojson")).toContain(`(https://example.test${TOPOJSON_FILE})`);
    expect(sample("csv-file-on-the-server")).toContain(`(https://example.test${SALES_FILES.csv})`);
    expect(sample("json-file-on-the-server")).toContain(`(https://example.test${SALES_FILES.json})`);
    expect(sample("file-from-disk")).toContain(`(https://example.test${SALES_FILES.csv})`);
    expect(sample("file-from-disk")).toContain(`(https://example.test${SALES_FILES.json})`);
    expect(sample("google-sheets-published")).toContain(`(https://example.test${SHEET_FILE})`);
    expect(sample("google-sheets-published")).toContain(`\`${SHEET_ADDRESS}\``);
    for (const query of ODATA_QUERIES) {
      expect(sample("odata")).toContain(`\`${query.address}\``);
      expect(sample("odata")).toContain(`(https://example.test${query.file})`);
    }
    for (const slug of ["html-table", "paste-from-a-spreadsheet"]) expect(sample(slug)).toContain(`| ${TABLE_SAMPLE[1].join(" | ")} |`);
    // Every link to a sample is to a file of this site.
    for (const page of CONNECTOR_PAGES) {
      for (const [, url] of sample(page.slug).matchAll(/\]\((https?:[^)]+)\)/g)) expect(url.startsWith("https://example.test/"), `${page.slug}: ${url}`).toBe(true);
    }
  });
});
