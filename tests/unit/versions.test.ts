import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CDN } from "@/lib/cdn";

/**
 * The FusionCharts version is written twice: in package.json, which sets what the pages bundle, and in
 * `src/lib/cdn.ts`, which sets where maps and the HTML snippets load from. A dependency update changes only the first,
 * so this test fails until the second follows, and a new core never draws maps from an old CDN folder.
 */
describe("the FusionCharts version", () => {
  const manifest = readFileSync(join(process.cwd(), "node_modules/fusioncharts/package.json"), "utf8");
  const installed = (JSON.parse(manifest) as { version: string }).version;

  it("is a plain release, not a pre-release or a range", () => {
    expect(installed).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("is the one the CDN address names", () => {
    expect(CDN).toBe(`https://cdn.fusioncharts.com/fusioncharts/${installed}`);
  });
});
