import { describe, expect, it } from "vitest";
import { withChartPreload } from "@/lib/chart-preload";

const page = (body: string) => `<html><head><title>x</title></head><body>${body}</body></html>`;
const FILE = "_astro/fusioncharts.AAAA.js";

describe("the FusionCharts preload link", () => {
  it("goes at the end of the head of a page that carries the chart hint", () => {
    const html = withChartPreload(page('<span hidden data-warm-charts="charts widgets"></span>'), FILE, "/");
    expect(html).toContain('<title>x</title><link rel="modulepreload" fetchpriority="low" href="/_astro/fusioncharts.AAAA.js"></head>');
    expect(html.match(/modulepreload/g)).toHaveLength(1);
  });

  it("is written under the site's base path", () => {
    const html = withChartPreload(page('<span hidden data-warm-charts="maps" data-warm-map="world"></span>'), FILE, "/fusion/");
    expect(html).toContain('href="/fusion/_astro/fusioncharts.AAAA.js"');
  });

  it("stays off a page with no chart", () => {
    const plain = page("<p>No charts here</p>");
    expect(withChartPreload(plain, FILE, "/")).toBe(plain);
  });
});
