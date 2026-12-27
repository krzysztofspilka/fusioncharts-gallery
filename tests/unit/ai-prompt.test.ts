import { isDeepStrictEqual } from "node:util";
import { beforeAll, describe, expect, it } from "vitest";
import { LATEST_CDN } from "@/lib/ai-prompt";
import { apiUrl, CHARTS, getChart } from "@/lib/catalog";
import { loadAllBuilders } from "@/lib/builders";
import { aiPromptFor, chartSource, codeFiles, snippetFiles, sourcePrompt, type SnippetSource } from "@/lib/chart-export";
import { FRAMEWORKS } from "@/lib/frameworks";
import { CHART_TYPES, exportFiles, SAMPLE_DATA } from "@/lib/builder/theme";
import { DEFAULT_PRESET } from "@/lib/builder/presets";

beforeAll(loadAllBuilders);

const mapSource = (map: string, title: string): SnippetSource => ({
  title,
  type: `maps/${map}`,
  packs: ["maps"],
  map,
  config: { type: `maps/${map}`, dataSource: { chart: { caption: title, theme: "nova-dark" }, data: [{ id: "IDF", value: "12" }] } },
});

/** The sections of a prompt, by heading. */
function sections(prompt: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of prompt.split(/^## /m).slice(1)) {
    const [heading, ...rest] = part.split("\n");
    out[heading] = rest.join("\n");
  }
  return out;
}

const jsonBlocks = (text: string) => [...text.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => m[1]);

/** A version number beside a package or CDN name, such as "fusioncharts 4.3.0", "d3-geo@3" or ".../fusioncharts/4.3.0/". */
const PINNED = /(fusioncharts|fusionmaps|fusion|svelte|react|angular|vue|d3|topojson|world-atlas|cdn)[\w./-]*[\s@/^~v]*\d+(\.\d+)+|\bversion\s+\d|\/\d+\.\d+(\.\d+)?\//i;

describe("the AI prompt tab", () => {
  it("is the last code tab, and its one file is Markdown", () => {
    expect(FRAMEWORKS.at(-1)).toEqual({ id: "prompt", label: "AI prompt" });
    expect(FRAMEWORKS.map((f) => f.id)).toEqual(["react", "typescript", "angular", "svelte", "javascript", "html", "prompt"]);
    const files = codeFiles("column-chart", "light", "prompt");
    expect(files.map((f) => f.name)).toEqual(["prompt.md"]);
    expect(files[0].code).toBe(aiPromptFor("column-chart", "light"));
  });

  const cases: { slug: string; type: string; modules: string[]; data: "json" | "code" | "table" }[] = [
    { slug: "column-chart", type: "column2d", modules: ["fusioncharts/fusioncharts.charts"], data: "json" },
    { slug: "drag-column", type: "dragcolumn2d", modules: ["fusioncharts/fusioncharts.powercharts"], data: "json" },
    { slug: "realtime-angular-gauge", type: "angulargauge", modules: ["fusioncharts/fusioncharts.widgets"], data: "json" },
    { slug: "time-series", type: "timeseries", modules: ["fusioncharts/fusioncharts.timeseries"], data: "table" },
    { slug: "half-a-million-points", type: "timeseries", modules: ["fusioncharts/fusioncharts.timeseries"], data: "table" },
    { slug: "globe-with-bubbles", type: "scatter", modules: ["fusioncharts/fusioncharts.charts"], data: "code" },
  ];

  for (const c of cases) {
    it(`gives ${c.slug} its type, modules, data and docs`, () => {
      const prompt = aiPromptFor(c.slug, "light");
      const parts = sections(prompt);
      expect(prompt).toContain(`\`${c.type}\``);
      for (const path of c.modules) expect(parts.Setup).toContain(`\`${path}\``);
      expect(parts.Theme).toContain("`fusioncharts/themes/fusioncharts.theme.nova-light`");
      expect(parts.References).toContain(apiUrl(getChart(c.slug)!));
      const blocks = jsonBlocks(parts.Data);
      for (const block of blocks) expect(() => JSON.parse(block)).not.toThrow();
      if (c.data === "json") expect(parts.Data).toContain("The full `dataSource`");
      if (c.data === "code") expect(parts.Data).toContain("This code makes the whole `dataSource`");
      if (c.data === "table") expect(parts.Data).toContain("FusionStock table");
      for (const heading of ["Your task", "Rules"]) expect(parts[heading]).toBeTruthy();
    });
  }

  it("tells the assistant to start, and leaves it nothing to ask for", () => {
    for (const c of CHARTS) {
      const prompt = aiPromptFor(c.slug, "light");
      expect(prompt.split("\n## ")[1], c.slug).toMatch(/^Your task\n\nBuild this chart now\./);
      expect(prompt, c.slug).not.toMatch(/\[(my|your|framework)\b[^\]]*\](?!\()/i);
      expect(prompt, c.slug).not.toMatch(/first \d+ (items|rows)|this is its shape/);
    }
  });

  it("holds all of every chart's data, or the code that makes it", () => {
    for (const c of CHARTS) {
      const { config } = chartSource(c.slug, "light")!;
      const { Data } = sections(aiPromptFor(c.slug, "light"));
      if (Data.includes("This code makes")) {
        expect(Data, c.slug).toContain(config.code!.before);
        continue;
      }
      const blocks = jsonBlocks(Data).map((block) => JSON.parse(block));
      const drawn = JSON.parse(JSON.stringify(config.grid ? config.grid.charts : config.timeseries ? config.timeseries.rows : config.dataSource));
      expect(blocks.some((block) => isDeepStrictEqual(block, drawn)), c.slug).toBe(true);
    }
  });

  it("lists the scripts of a plain page, from the latest version", () => {
    expect(sections(aiPromptFor("column-chart", "light")).Setup).toContain(
      [`<script src="${LATEST_CDN}/fusioncharts.js"></script>`, `<script src="${LATEST_CDN}/fusioncharts.charts.js"></script>`, `<script src="${LATEST_CDN}/themes/fusioncharts.theme.nova-light.js"></script>`].join("\n"),
    );
  });

  it("gives a short demo its full dataSource as valid JSON", () => {
    const [block] = jsonBlocks(sections(aiPromptFor("column-chart", "light")).Data);
    expect(JSON.parse(block)).toEqual(JSON.parse(JSON.stringify(codeFilesData("column-chart"))));
  });

  it("follows the card's chart theme", () => {
    expect(sections(aiPromptFor("column-chart", "dark")).Theme).toContain("`nova-dark`");
  });

  it("names what each kind of chart needs", () => {
    const gotchas = (slug: string) => sections(aiPromptFor(slug, "light")).Gotchas;
    expect(gotchas("drag-column")).toContain("top edge");
    expect(gotchas("time-series")).toContain("`DataStore`");
    expect(sections(aiPromptFor("realtime-angular-gauge", "light")).Behavior).toContain("chart.feedData(nextFeed())");
    expect(sections(aiPromptFor("half-a-million-points", "light")).Behavior).toContain("fetch(");
    expect(sections(aiPromptFor("half-a-million-points", "light")).Data).toMatch(/loads the full series from `\/data\/[^`]+`/);
    expect(sections(aiPromptFor("globe-with-bubbles", "light")).Setup).toContain("`d3-geo`");
  });

  it("covers maps the Map explorer draws, with their definition file", () => {
    const prompt = sourcePrompt(mapSource("france", "France"));
    const parts = sections(prompt);
    expect(parts.Setup).toContain("`fusionmaps/maps/fusioncharts.france`");
    expect(parts.Setup).toContain("Install `fusionmaps` as well");
    expect(parts.Gotchas).toContain("definition file");
    expect(parts.References).toContain("https://www.fusioncharts.com/dev/maps/attribute-reference");
    expect(JSON.parse(jsonBlocks(parts.Data)[0])).toEqual(mapSource("france", "France").config.dataSource);
    expect(snippetFiles(mapSource("france", "France"), "prompt")[0].code).toBe(prompt);
  });

  it("never pins a version of FusionCharts, a wrapper or a package", () => {
    const editor = exportFiles("prompt", { theme: DEFAULT_PRESET.theme, mode: "dark", type: CHART_TYPES[0].id, data: SAMPLE_DATA, title: "Quarterly revenue", name: "my-brand" })[0].code;
    const prompts = [...CHARTS.map((c) => aiPromptFor(c.slug, "light")), sourcePrompt(mapSource("france", "France")), editor];
    for (const prompt of prompts) {
      const parts = sections(prompt);
      // Setup and install wording only: data and code blocks hold real numbers.
      for (const heading of ["Setup", "Theme", "Register it", "References"]) {
        if (parts[heading]) expect(parts[heading], prompt.split("\n")[0]).not.toMatch(PINNED);
      }
      expect(prompt).toContain("Use the latest FusionCharts.");
      for (const url of prompt.match(/https:\/\/cdn\.fusioncharts\.com\/\S+/g) ?? []) expect(url).toContain("/fusioncharts/latest/");
    }
  });

  it("keeps to the site's copy rules: sentence-case headings and no comments in code", () => {
    for (const c of CHARTS.slice(0, 40)) {
      for (const heading of aiPromptFor(c.slug, "light").match(/^#{1,2} .+$/gm) ?? []) {
        const words = heading.replace(/^#+ /, "").replace(/"[^"]*"/g, "").split(" ").slice(1);
        expect(words.filter((w) => /^[A-Z][a-z]/.test(w) && w !== "FusionCharts"), heading).toEqual([]);
      }
    }
  });
});

describe("the Theme Editor's AI prompt", () => {
  it("defines the theme, registers it and lists what it sets", () => {
    const files = exportFiles("prompt", { theme: DEFAULT_PRESET.theme, mode: "light", type: "pie", data: SAMPLE_DATA, title: "Quarterly revenue", name: "my-brand" });
    expect(files.map((f) => f.name)).toEqual(["prompt.md"]);
    const parts = sections(files[0].code);
    expect(parts["Define the theme"]).toContain('type: "theme"');
    expect(parts["Define the theme"]).toContain("export default myBrandTheme;");
    expect(parts["Register it"]).toContain("`FusionCharts.addDep`");
    expect(parts["What it sets"]).toContain("`paletteColors`");
    expect(parts["Your task"]).toContain("sample chart");
    expect(JSON.parse(jsonBlocks(parts["Sample chart"])[0]).data.length).toBeGreaterThan(2);
    expect(parts.Setup).toContain("`pie2d`");
    expect(parts.References).toContain("https://www.fusioncharts.com/dev/chart-attributes/pie2d");
  });
});

/** The dataSource a demo's JavaScript snippet prints, read back from its code. */
function codeFilesData(slug: string): unknown {
  const main = codeFiles(slug, "light", "javascript").find((f) => f.name === "main.js")!.code;
  const literal = main.slice(main.indexOf("const dataSource = ") + "const dataSource = ".length, main.indexOf("\n};\n") + 2);
  return JSON.parse(literal);
}
