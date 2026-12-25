import { describe, expect, it } from "vitest";
import { dataSourceFor, exportFiles, themeAttrs, unusedSettings, CHART_TYPES, SAMPLE_DATA, type BuilderType } from "@/lib/builder/theme";
import { ACCESSIBLE_PRESETS, PRESETS, paletteFor } from "@/lib/builder/presets";
import { assess } from "@/lib/builder/a11y";
import { generatePalette, hexToHsl, hslToHex, isHex, HARMONIES } from "@/lib/builder/palette";

const nova = PRESETS[0].theme;
const chartOf = (type: BuilderType, patch = {}) =>
  dataSourceFor(type, SAMPLE_DATA, themeAttrs({ ...nova, ...patch }, "light"), "T").chart as Record<string, string>;

describe("editor grid settings", () => {
  it("draws one vertical line between each pair of categories when vertical lines are on", () => {
    expect(chartOf("column", { gridV: true }).numVDivLines).toBe(String(SAMPLE_DATA.categories.length - 1));
    expect(chartOf("line", { gridV: true }).numVDivLines).toBe(String(SAMPLE_DATA.categories.length - 1));
    expect(chartOf("column", { gridV: false }).numVDivLines).toBe("0");
  });

  it("hides horizontal lines through their opacity", () => {
    expect(chartOf("column", { gridH: false }).divLineAlpha).toBe("0");
    expect(chartOf("column", { gridH: true, gridAlpha: 20 }).divLineAlpha).toBe("20");
  });

  it("swaps the two grid switches on a bar chart, which lies on its side", () => {
    const vOnly = chartOf("bar", { gridH: false, gridV: true, gridAlpha: 15 });
    expect(vOnly.divLineAlpha).toBe("15");
    expect(vOnly.numVDivLines).toBe("0");
    const hOnly = chartOf("bar", { gridH: true, gridV: false });
    expect(hOnly.divLineAlpha).toBe("0");
    expect(hOnly.numVDivLines).toBe(String(SAMPLE_DATA.categories.length - 1));
  });

  it("does not send the attribute FusionCharts ignores", () => {
    expect(themeAttrs({ ...nova, gridV: true }, "light")).not.toHaveProperty("showVDivLines");
  });
});

describe("editor export", () => {
  /** The chart object of the data source the exported JavaScript draws. */
  const exported = (type: BuilderType, patch = {}) => {
    const input = { theme: { ...nova, ...patch }, mode: "light" as const, type, data: SAMPLE_DATA, title: "T", name: "my-nova" };
    const main = exportFiles("javascript", input).find((file) => file.name === "main.js")?.code ?? "";
    const source = /const dataSource = (\{[\s\S]*?\n\});/.exec(main)?.[1] ?? "{}";
    return (JSON.parse(source) as { chart: Record<string, string> }).chart;
  };

  it("draws the grid lines the preview draws, on every chart type and with either switch", () => {
    for (const { id } of CHART_TYPES) {
      for (const gridH of [true, false]) {
        for (const gridV of [true, false]) {
          const preview = chartOf(id, { gridH, gridV });
          // A chart's own attributes win over its theme's, so the exported chart is read on top of the theme.
          const drawn = { ...themeAttrs({ ...nova, gridH, gridV }, "light"), ...exported(id, { gridH, gridV }) };
          for (const key of ["numVDivLines", "divLineAlpha", "vDivLineAlpha"]) {
            expect(drawn[key], `${id}, ${key}, horizontal ${gridH}, vertical ${gridV}`).toBe(preview[key]);
          }
        }
      }
    }
  });

  it("names the theme and leaves the look to it", () => {
    expect(exported("column")).toEqual({ theme: "my-nova", caption: "T", numVDivLines: "0" });
    expect(exported("column", { gridV: true })).toEqual({ theme: "my-nova", caption: "T", numVDivLines: String(SAMPLE_DATA.categories.length - 1) });
    expect(Object.keys(exported("bar")).sort()).toEqual(["caption", "divLineAlpha", "numVDivLines", "theme"]);
  });
});

describe("editor settings that do nothing for a chart type are named", () => {
  it("dims markers and line width on column charts", () => {
    const unused = unusedSettings("column", { ...nova, anchors: true });
    expect(unused.anchors).toBeTruthy();
    expect(unused.anchorRadius).toBeTruthy();
    expect(unused.lineWidth).toBeTruthy();
    expect(unused.grid).toBeUndefined();
  });

  it("dims fill settings on line charts, and marker size until markers are on", () => {
    expect(unusedSettings("line", { ...nova, anchors: false })).toMatchObject({ gradient: expect.any(String), border: expect.any(String), anchorRadius: "Turn on point markers to size them" });
    expect(unusedSettings("line", { ...nova, anchors: true }).anchorRadius).toBeUndefined();
  });

  it("dims the grid on pie and doughnut charts only", () => {
    const withGrid = CHART_TYPES.map((t) => t.id).filter((t) => !unusedSettings(t, nova).grid);
    expect(withGrid).not.toContain("pie");
    expect(withGrid).not.toContain("doughnut");
    expect(withGrid).toHaveLength(CHART_TYPES.length - 2);
  });
});

describe("editor theme attributes", () => {
  it("turns the legend off rather than placing it nowhere", () => {
    expect(themeAttrs({ ...nova, legend: "none" }, "light")).toMatchObject({ showLegend: "0" });
    expect(themeAttrs({ ...nova, legend: "right" }, "light")).toMatchObject({ showLegend: "1", legendPosition: "right" });
  });

  it("uses the dark palette and surfaces in dark mode", () => {
    const theme = { ...nova, darkPalette: ["#abcdef"] };
    expect(themeAttrs(theme, "dark").paletteColors).toBe("#abcdef");
    expect(themeAttrs(theme, "dark").bgColor).toBe(nova.surfaces.dark.background);
  });

  it("gives pie charts a flat data list and other charts categories and series", () => {
    const pie = dataSourceFor("pie", SAMPLE_DATA, themeAttrs(nova, "light"), "T") as { data: unknown[] };
    expect(pie.data).toHaveLength(SAMPLE_DATA.categories.length);
    const combo = dataSourceFor("combo", SAMPLE_DATA, themeAttrs(nova, "light"), "T") as { dataset: { renderAs?: string }[] };
    expect(combo.dataset.map((d) => d.renderAs)).toEqual([undefined, "line", "line"]);
  });
});

describe("colour helpers", () => {
  it("recognises six-digit hex colours only", () => {
    expect(isHex("#1a2B3c")).toBe(true);
    expect(isHex("#abc")).toBe(false);
    expect(isHex("red")).toBe(false);
  });

  it("converts hex to HSL and back without drift", () => {
    for (const hex of ["#6d4bff", "#28d9c5", "#000000", "#ffffff"]) expect(hslToHex(hexToHsl(hex)).toLowerCase()).toBe(hex);
  });

  it("generates a full palette of valid colours for every harmony", () => {
    for (const h of HARMONIES) {
      const palette = generatePalette("#6d4bff", h.id);
      expect(palette).toHaveLength(8);
      expect(palette.every(isHex)).toBe(true);
    }
  });

  it("measures contrast and tells apart clashing colours", () => {
    expect(assess(["#000000"], "#ffffff", "normal").passesContrast).toBe(true);
    expect(assess(["#f5f5f5"], "#ffffff", "normal").passesContrast).toBe(false);
    expect(assess(["#d62728", "#d62728"], "#ffffff", "normal").passesDistinct).toBe(false);
    expect(assess(["#1f77b4", "#ff7f0e"], "#ffffff", "normal").passesDistinct).toBe(true);
  });
});

describe("accessible styles", () => {
  it.each(ACCESSIBLE_PRESETS.map((p) => [p.name, p] as const))("%s passes contrast and stays distinct for its vision types", (_, preset) => {
    for (const mode of ["light", "dark"] as const) {
      const colors = paletteFor(preset.theme, mode);
      const background = preset.theme.surfaces[mode].background;
      for (const vision of preset.checks ?? []) {
        const result = assess(colors, background, vision);
        expect(result.passesContrast, `${preset.name} ${mode} ${vision} contrast`).toBe(true);
        expect(result.passesDistinct, `${preset.name} ${mode} ${vision} distinct`).toBe(true);
      }
    }
  });
});
