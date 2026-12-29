import { describe, expect, it } from "vitest";
import { pageStatus, STATUS_TEXT } from "@/lib/page-status";
import { ROUTES } from "@/lib/routes";

describe("pageStatus", () => {
  it("is green for the demos, the Theme Editor and the free trial", () => {
    for (const path of [ROUTES.charts, `${ROUTES.stock}/candlestick`, ROUTES.allMaps, `${ROUTES.mapExamples}/outbreak`, `${ROUTES.dashboards}/trading-desk`, ROUTES.themeEditor, ROUTES.trial]) expect(pageStatus(path), path).toBe("green");
  });

  it("is yellow for Home, the docs with their API reference, the data stories, the data sources and the integrations", () => {
    for (const path of [ROUTES.home, ROUTES.docs, `${ROUTES.docs}/charts/column`, ROUTES.docsApi, `${ROUTES.docsApi}/chart/column2d`, ROUTES.dataStories, ROUTES.dataSources, `${ROUTES.integrations}/react`]) expect(pageStatus(path), path).toBe("yellow");
  });

  it("is red for every other page", () => {
    for (const path of [ROUTES.pricing, ROUTES.products, ROUTES.enterprise, ROUTES.security, ROUTES.comparisons, ROUTES.showcase, ROUTES.resources, "/404"]) expect(pageStatus(path), path).toBe("red");
  });

  it("says each status in a few words", () => {
    for (const text of Object.values(STATUS_TEXT)) expect(text.length).toBeLessThanOrEqual(32);
  });
});
