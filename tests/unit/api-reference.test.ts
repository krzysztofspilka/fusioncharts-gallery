import { describe, expect, it } from "vitest";
import { apiReferenceUrl } from "@/lib/api-reference";
import { CHART_TYPES } from "@/lib/builder/theme";
import { apiUrl, CHARTS } from "@/lib/catalog";
import { MAP_CHARTS } from "@/lib/catalog/map-charts";
import { DOCS_ATTRIBUTE_PAGES } from "./fixtures/docs-attribute-pages";

const ATTRIBUTES = "https://www.fusioncharts.com/dev/chart-attributes/";
const TIME_SERIES = "https://www.fusioncharts.com/dev/fusiontime/fusiontime-attributes";
const MAPS = "https://www.fusioncharts.com/dev/maps/attribute-reference";

// No network here: the addresses were checked by hand, and the fixture holds the pages the docs had that day.
describe("API reference links", () => {
  it("gives every demo an https address in the fusioncharts.com docs", () => {
    for (const chart of [...CHARTS, ...MAP_CHARTS]) {
      const url = new URL(apiUrl(chart));
      expect(url.protocol, chart.slug).toBe("https:");
      expect(url.hostname, chart.slug).toBe("www.fusioncharts.com");
      expect(url.pathname, chart.slug).toMatch(/^\/dev\/[\w-]+(\/[\w-]+)+$/);
      expect(url.search + url.hash, chart.slug).toBe("");
    }
  });

  it("sends each chart type to an attributes page the docs have", () => {
    const types = new Set([...CHARTS.map((chart) => chart.type), ...CHART_TYPES.map((type) => type.alias)]);
    for (const type of types) {
      const url = apiReferenceUrl(type);
      if (url === TIME_SERIES || url === MAPS) continue;
      expect(url.startsWith(ATTRIBUTES), type).toBe(true);
      expect(DOCS_ATTRIBUTE_PAGES.has(url.slice(ATTRIBUTES.length)), `${type}: ${url} is not a page the docs have`).toBe(true);
    }
  });

  it("sends time series to FusionTime's attributes and every map to the maps reference", () => {
    expect(apiReferenceUrl("timeseries")).toBe(TIME_SERIES);
    expect(apiReferenceUrl("maps/world")).toBe(MAPS);
    expect(apiReferenceUrl("maps/usa")).toBe(MAPS);
    for (const map of MAP_CHARTS) expect(apiUrl(map), map.slug).toBe(MAPS);
  });

  it("uses the docs' own name for the types they spell or name differently", () => {
    const pages: Record<string, string> = {
      hlineargauge: "HLinearGauge",
      inversemsarea: "InverseMSArea",
      inversemscolumn2d: "InverseMSColumn2D",
      inversemsline: "InverseMSLine",
      logmscolumn2d: "LogMSColumn2D",
      logmsline: "LogMSLine",
      msarea: "MSArea",
      multiaxisline: "MultiAxisLine",
      radialbar: "radial",
    };
    for (const [type, page] of Object.entries(pages)) expect(apiReferenceUrl(type)).toBe(`${ATTRIBUTES}${page}`);
  });

  it("sends a type with no page of its own to the closest one", () => {
    expect(apiReferenceUrl("logstackedcolumn2d")).toBe(`${ATTRIBUTES}LogMSColumn2D`);
    expect(apiReferenceUrl("mssplinedy")).toBe(`${ATTRIBUTES}mscombidy2d`);
    expect(apiReferenceUrl("msstackedcolumn2dsplinedy")).toBe(`${ATTRIBUTES}msstackedcolumn2dlinedy`);
  });

  it("leaves a type that has its own page as it is", () => {
    expect(apiReferenceUrl("column2d")).toBe(`${ATTRIBUTES}column2d`);
    expect(apiReferenceUrl("angulargauge")).toBe(`${ATTRIBUTES}angulargauge`);
  });
});
