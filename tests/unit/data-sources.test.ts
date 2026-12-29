import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { snippetFiles, sourceInstallSteps } from "@/lib/chart-export";
import { CSV_DEFAULTS, decodeCsv, detectDelimiter, detectEncoding, encodeCsv, parseCsv, withDecimalComma } from "@/lib/data-sources/csv";
import type { CsvSetup } from "@/lib/data-sources/csv-setup";
import { demoLook, jsonWithLook, timeLook, xmlWithLook } from "@/lib/data-sources/look";
import { sourceMarkdown } from "@/lib/data-sources/markdown";
import { SOURCE_SLUGS, sourceCard, sourceHref } from "@/lib/data-sources/cards";
import {
  CSV_SAMPLE,
  CSV_SAMPLES,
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
} from "@/lib/data-sources/samples";
import { dataSourceCode } from "@/lib/data-sources/sources";
import { labelColumns, numberColumns, parseDelimited, pointsOf, pointsSource, recordsToTable, toNumber, toTabbed, toTable } from "@/lib/data-sources/tables";
import { FEED_CONTENT_TYPE, FEED_PATH, FEED_SERIES, feedReading, feedResponse, feedValues } from "@/lib/edge/sample-feed";
import { DOC_PAGES, getDocPage } from "@/lib/docs/pages";
import { renderDoc } from "@/lib/docs/render";
import { docTwin } from "@/lib/docs/markdown";
import { GET as feedEndpoint } from "@/pages/docs/data/feed.txt";
import sampleFeed, { config as feedConfig } from "../../netlify/edge-functions/sample-feed";

const publicDir = join(process.cwd(), "public");
const sampleText = (path: string) => readFileSync(join(publicDir, path), "utf8");

/**
 * Never three or more items in one sentence: a sentence has one comma at most.
 */
function expectNoLists(text: string, where: string) {
  for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence.split(/,(?!\d)/).length, `${where}: ${sentence}`).toBeLessThanOrEqual(2);
  expect(text, where).not.toContain("·");
}

describe("the live data source cards", () => {
  it("sit once each in the guide and the section that cover them", () => {
    expect(SOURCE_SLUGS).toHaveLength(21);
    expect(new Set(SOURCE_SLUGS.map((slug) => sourceCard(slug).demo)).size).toBe(SOURCE_SLUGS.length);
    const placed = DOC_PAGES.flatMap((page) => [...page.markdown.matchAll(/^```source (\S+)$/gm)].map(([, slug]) => [slug, page.path]));
    expect(placed.map(([slug]) => slug).sort()).toEqual([...SOURCE_SLUGS].sort());
    for (const [slug, path] of placed) {
      const [guide, section] = sourceHref(slug).split("#");
      expect(guide, slug).toBe(path);
      const { headings } = renderDoc(getDocPage(path)!.markdown);
      expect(headings.map(({ id }) => id), slug).toContain(section);
      // The card stands under the heading its address names, before the next one.
      const text = getDocPage(path)!.markdown;
      const heading = headings.find(({ id }) => id === section)!;
      const from = text.search(new RegExp(`^#{${heading.depth}} ${heading.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
      const next = text.slice(from + 3).search(new RegExp(`^#{2,${heading.depth}} `, "m"));
      const at = text.indexOf("```source " + slug + "\n") - from;
      expect(at, slug).toBeGreaterThan(0);
      if (next >= 0) expect(at, slug).toBeLessThan(next + 3);
    }
    expect(() => sourceCard("no-such-source")).toThrow();
  });

  it("are all in the list of every data source", () => {
    const list = getDocPage("/docs/data/sources")!.markdown;
    for (const slug of SOURCE_SLUGS) expect(list, slug).toContain(`(${sourceHref(slug).split("#")[0]}`);
  });

  /** What a page's Code tab shows for plain JavaScript, or the files that run on a server. */
  const code = (slug: string) => {
    const { source, server } = dataSourceCode(slug, "light");
    return (source ? snippetFiles(source, "javascript") : server!).map((file) => file.code).join("\n");
  };

  it("keep their words short and plain", () => {
    for (const slug of SOURCE_SLUGS) {
      const card = sourceCard(slug);
      expectNoLists(card.try, slug);
      expect(card.try, slug).toMatch(/^[A-Z].*\.$/);
      for (const line of card.steps ?? []) {
        expect(line, slug).toMatch(/\.$/);
        expect(line.split("`").length % 2, line).toBe(1);
      }
    }
  });

  it("have their code in every framework, without comments, and what to install", () => {
    for (const slug of SOURCE_SLUGS) {
      for (const mode of ["light", "dark"] as const) {
        const { source, server, also, data } = dataSourceCode(slug, mode);
        // One or the other: a chart in the browser, or files that run on a server.
        expect(Boolean(source) !== Boolean(server), slug).toBe(true);
        const files = [...(server ?? []), ...(also ? [also] : []), ...(source ? (["react", "typescript", "angular", "svelte", "javascript", "html"] as const).flatMap((framework) => snippetFiles(source, framework)) : [])];
        for (const file of files) {
          expect(file.code, `${slug} ${file.name}`).not.toMatch(/^\s*\/\/|\/\*(?!")/m);
          expect(file.code, `${slug} ${file.name}`).not.toMatch(/undefined|\[object Object\]/);
        }
        if (source) {
          expect(code(slug), slug).toMatch(/new FusionCharts\(/);
          expect(snippetFiles(source, "react")[0].code, slug).toContain(`nova-${mode}`);
          expect(sourceInstallSteps(source, "npm")[0].code, slug).toContain("npm install fusioncharts");
          expect(snippetFiles(source, "prompt")[0].code, slug).toContain("## Your task");
        }
        if (data) expect(readFileSync(join(publicDir, data)).length, slug).toBeGreaterThan(0);
      }
    }
  });

  it("offer CodePen and StackBlitz only where the code needs nothing of this site", () => {
    for (const slug of SOURCE_SLUGS) {
      const { alone } = dataSourceCode(slug, "light");
      if (alone) expect(code(slug), slug).not.toMatch(/\/data\/sources|\/docs\/data\/|services\.example\.com|PUBLISHED_ID/);
    }
    expect(SOURCE_SLUGS.filter((slug) => dataSourceCode(slug, "light").alone)).toHaveLength(11);
  });

  it("name in their code what the guide says the data source is used with", () => {
    expect(code("json")).toContain('dataFormat: "json"');
    expect(code("xml")).toContain('dataFormat: "xml"');
    expect(code("json-by-url")).toContain('dataFormat: "jsonurl"');
    expect(code("json-by-url")).toContain(SAMPLE_FILES[0].json);
    expect(code("xml-by-url")).toContain('dataFormat: "xmlurl"');
    expect(code("xml-by-url")).toContain(SAMPLE_FILES[0].xml);
    expect(code("map-data")).toContain(`"id": "${MAP_REGIONS[0].id}"`);
    expect(code("time-series-table")).toContain("createDataTable(");
    expect(code("polling")).toContain(`"dataStreamURL": "${FEED_PATH}"`);
    expect(code("polling")).toContain(`"refreshInterval": "${POLL_SECONDS}"`);
    expect(code("push")).toContain("chart.feedData(");
    expect(code("live-time-series")).toContain("chart.feedData([");
    for (const name of FEED_SERIES) expect(code("polling")).toContain(`"seriesname": "${name}"`);

    expect(code("csv")).toContain("Papa.parse(");
    expect(code("json-in-another-structure")).toContain("records.map((record) =>");
    expect(code("jsonp")).toContain(`${JSONP_CALLBACK}(data)`);
    expect(code("jsonp")).toContain(JSONP_FILES[0].path);
    expect(dataSourceCode("jsonp", "light").also!.code.startsWith(`${JSONP_CALLBACK}(`)).toBe(true);
    expect(code("html-table")).toContain("table.rows");
    expect(code("geojson")).toContain(`fetch("${GEOJSON_FILE}")`);
    expect(code("topojson")).toContain('import * as topojson from "topojson-client";');
    expect(code("topojson")).toContain(`topology.objects.${TOPOJSON_OBJECT}`);
    expect(code("google-sheets-published")).toContain(SHEET_ADDRESS);
    expect(code("file-from-disk")).toContain("file.text()");
    expect(code("paste-from-a-spreadsheet")).toContain('addEventListener("paste"');
    expect(code("odata")).toContain(ODATA_QUERIES[1].address);
  });

  it("hand a map its fetched values only once the map has drawn, as a map drops data that comes sooner", () => {
    expect(code("geojson")).toMatch(/chart\.addEventListener\("rendered", \(\) => \{\s+fetch\(/);
  });

  it("say plainly where the drawing happens, and which sample is a saved file", () => {
    // The two .NET cards show C#, and say that their own chart is drawn in the browser.
    for (const slug of ["csv-file-on-the-server", "json-file-on-the-server"]) {
      expect(dataSourceCode(slug, "light").server!.map((file) => file.name)).toEqual(["Default.aspx.cs", "Default.aspx"]);
      expect(code(slug)).toMatch(/new (Csv|Json)FileSource\(/);
      expect(code(slug)).toContain("model.DataSources.Add(source);");
      expect(sourceCard(slug).steps!.join(" "), slug).toContain("The chart in this card is drawn in the browser");
    }
    expect(sourceCard("google-sheets-published").try).toContain("saved copy of what a published sheet returns");
  });
});

describe("data source cards: sample data", () => {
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
      ...CSV_SAMPLES.map((sample) => sample.path),
      SALES_FILES.json,
      SHEET_FILE,
      GEOJSON_FILE,
      TOPOJSON_FILE,
    ];
    expect(new Set(named).size).toBe(named.length);
    expect(readdirSync(join(publicDir, "data/sources")).sort()).toEqual(named.map(fileName).sort());
    // Every one is a file of this site: the pages fetch nothing from anywhere else.
    for (const path of named) expect(path, path).toMatch(/^\/data\/sources\/[a-z-]+(\.[a-z]+)+$/);
  });

  it("holds the same data in each by-URL sample file, as JSON, as XML and as a JSONP script", () => {
    expect(SAMPLE_FILES).toHaveLength(3);
    SAMPLE_FILES.forEach((file, i) => {
      const json = JSON.parse(sampleText(file.json)) as { chart: Record<string, string>; data: { label: string; value: string }[] };
      expect(json.chart.caption).toBe(file.title);
      expect(file.title).toMatch(/^Sample /);
      // The file holds data only: the page adds the look, and export is never named (see `lib/data-sources/look`).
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

  it("keeps each CSV sample the same as text and as a file, in the encoding its options name", () => {
    for (const { path, text, options, id } of CSV_SAMPLES) {
      const bytes = new Uint8Array(readFileSync(join(publicDir, path)));
      expect(decodeCsv(bytes, options.encoding).trimEnd(), id).toBe(text);
      expect(decodeCsv(encodeCsv(text, options.encoding), options.encoding), id).toBe(text);
      const table = toTable(parseCsv(text, options), options.header)!;
      expect(numberColumns(options.decimal === "," ? withDecimalComma(table) : table).length, id).toBeGreaterThan(1);
    }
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

describe("data source cards: rows and columns the pages read themselves", () => {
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

describe("the CSV page's options", () => {
  const rows = (text: string, options: Partial<typeof CSV_DEFAULTS> = {}) => parseCsv(text, { ...CSV_DEFAULTS, ...options });

  it("reads a file under the options it is given", () => {
    expect(rows("a;b\n1;2", { delimiter: ";" })).toEqual([["a", "b"], ["1", "2"]]);
    expect(rows("a;b\n1;2", { delimiter: "," })).toEqual([["a;b"], ["1;2"]]);
    expect(rows("'a, b',1", { quote: "'" })).toEqual([["a, b", "1"]]);
    expect(rows("# note, one\na,b\n#c,d", { comments: "#" })).toEqual([["a", "b"]]);
    // A mark inside a row or inside quotes is no comment.
    expect(rows('a,#b\n"#c",d', { comments: "#" })).toEqual([["a", "#b"], ["#c", "d"]]);
    expect(rows("Title\r\nmore\r\na,b", { skip: 2 })).toEqual([["a", "b"]]);
    expect(toTable(rows("North,1\nSouth,2"), false)).toEqual({ header: ["Column 1", "Column 2"], rows: [["North", "1"], ["South", "2"]] });
  });

  it("works out the delimiter, also beside decimal commas", () => {
    for (const { text, options } of CSV_SAMPLES) expect(detectDelimiter(text, options)).toBe(options.delimiter || ",");
    expect(detectDelimiter("a\tb\n1\t2", CSV_DEFAULTS)).toBe("\t");
    expect(detectDelimiter("North;1,5;2,5\nSouth;3,5;4,5", CSV_DEFAULTS)).toBe(";");
    expect(detectDelimiter("one column", CSV_DEFAULTS)).toBe(",");
  });

  it("reads numbers with a decimal comma, and leaves other cells alone", () => {
    const table = { header: ["Day", "a", "b"], rows: [["1.2.2026", "4.200,50", "-12"], ["1,2,3", "0,5", "3.100"]] };
    expect(withDecimalComma(table).rows).toEqual([["1.2.2026", "4200.50", "-12"], ["1,2,3", "0.5", "3100"]]);
  });

  it("decodes a file, and guesses the encoding of one the reader opens", () => {
    for (const encoding of ["utf-8", "utf-16le", "windows-1250", "iso-8859-2"] as const) expect(decodeCsv(encodeCsv("Łódź,1", encoding), encoding)).toBe("Łódź,1");
    expect(decodeCsv(encodeCsv("Łódź", "windows-1250"), "utf-8")).toContain("\uFFFD");
    expect(decodeCsv(encodeCsv("Łódź", "windows-1251"), "windows-1251")).toBe("??d?");
    expect(detectEncoding(encodeCsv("Łódź,1", "utf-8"))).toBe("utf-8");
    expect(detectEncoding(encodeCsv("City,1", "utf-16le"))).toBe("utf-16le");
    expect(detectEncoding(encodeCsv("Málaga,1", "windows-1252"))).toBe("windows-1252");
  });

  it("writes the options into the page's code", () => {
    const files = (setup: Partial<CsvSetup>, framework: "react" | "html" = "react") => {
      const [sample] = CSV_SAMPLES;
      const full: CsvSetup = { file: { path: sample.path, text: sample.text }, caption: sample.caption, options: sample.options, label: { name: "Region", index: 0 }, value: { name: "Sales", index: 1 }, ...setup };
      const { source, alone } = dataSourceCode("csv", "light", full);
      return { alone, code: snippetFiles(source!, framework).map((file) => file.code).join("\n") };
    };
    // What the page is built with is what the demo starts with.
    expect(files({}).code).toBe(snippetFiles(dataSourceCode("csv", "light").source!, "react").map((file) => file.code).join("\n"));

    const report = files({ options: { ...CSV_DEFAULTS, delimiter: "|", quote: "'", comments: "#", skip: 1 }, label: { name: "Open tickets", index: 0 } });
    expect(report.code).toContain(`Papa.parse(csv, { delimiter: "|", quoteChar: "'", comments: "#", skipFirstNLines: 1, header: true, skipEmptyLines: true })`);
    expect(report.code).toContain('label: row["Open tickets"], value: row.Sales');
    expect(report.alone).toBe(true);

    // Another encoding needs the file's bytes, which a playground doesn't have.
    const european = files({ options: { ...CSV_DEFAULTS, encoding: "windows-1250", decimal: ",", header: false } });
    expect(european.code).toContain('new TextDecoder("windows-1250").decode(bytes)');
    expect(european.code).toMatch(/inDecimalSeparator"?: ","/);
    expect(european.code).toContain("label: row[0], value: row[1]");
    expect(european.alone).toBeUndefined();

    // A file the reader opened is fetched by its name: its content never goes into the code.
    expect(files({ file: { path: "/mine.csv", text: null } }, "html").code).toContain('fetch("/mine.csv")');
  });
});

describe("data source cards: the look added to the reader's data", () => {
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
    expect(FEED_PATH).toBe("/docs/data/feed.txt");
    expect(feedConfig.path).toBe(FEED_PATH);
    expect(feedConfig.onError).toBe("bypass");
    // The feed's address is not a page of the guides beside it.
    expect(getDocPage(FEED_PATH)).toBeUndefined();

    const live = sampleFeed(new Request(`https://example.test${FEED_PATH}?num=0.5`));
    expect(live?.headers.get("cache-control")).toBe("no-store");
    expect(live?.headers.get("x-content-type-options")).toBe("nosniff");
    expect(live?.headers.get("content-type")).toBe(FEED_CONTENT_TYPE);
    expect(await live?.text()).toMatch(/^&label=\d\d:\d\d:\d\d&value=[\d.]+\|[\d.]+$/);
    expect(sampleFeed(new Request(`https://example.test${FEED_PATH}`, { method: "POST" }))).toBeUndefined();
    expect(await sampleFeed(new Request(`https://example.test${FEED_PATH}`, { method: "HEAD" }))?.text()).toBe("");

    const built = await (feedEndpoint as () => Response | Promise<Response>)();
    expect(await built.text()).toMatch(/^&label=\d\d:\d\d:\d\d&value=[\d.]+\|[\d.]+$/);
  });
});

describe("the cards in the docs' Markdown twins", () => {
  const site = { url: (path: string) => `https://example.test${path}`, updated: "2026-01-01" };

  it("write out their code and the sample they start from", () => {
    for (const slug of SOURCE_SLUGS) {
      const text = sourceMarkdown(slug, site);
      const { source, server, also } = dataSourceCode(slug, "light");
      for (const file of [...(source ? snippetFiles(source, "javascript") : server!), ...(also ? [also] : [])]) {
        expect(text, slug).toContain(`${file.name}:\n\n\`\`\``);
        expect(text, slug).toContain(`\n${file.code}\n\`\`\``);
      }
      const twin = docTwin(sourceHref(slug).split("#")[0], site)!;
      expect(twin, slug).toContain(text);
      expect(twin, slug).not.toContain("```source");
    }
    expect(() => sourceMarkdown("no-such-source", site)).toThrow();
  });

  it("give the sample as text or as links to this site's files", () => {
    const sample = (slug: string) => sourceMarkdown(slug, site).split("\nSample data:\n")[1];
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
    for (const slug of SOURCE_SLUGS) for (const [, url] of sample(slug).matchAll(/\]\((https?:[^)]+)\)/g)) expect(url.startsWith("https://example.test/"), `${slug}: ${url}`).toBe(true);
  });
});
