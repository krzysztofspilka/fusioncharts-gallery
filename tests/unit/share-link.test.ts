import { describe, expect, it } from "vitest";
import { cleanText, cleanTheme, decodeState, defaultState, encodeState, DEFAULT_TITLE, MAX_CATEGORIES, MAX_SERIES } from "@/lib/builder/share";
import { presetById } from "@/lib/builder/presets";
import { SAMPLE_DATA } from "@/lib/builder/theme";

const link = (shared: unknown) =>
  "#s=" + Buffer.from(JSON.stringify(shared), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

describe("Theme Editor share links", () => {
  it("round-trips an edited state", () => {
    const state = {
      ...defaultState("light"),
      presetId: "midnight",
      theme: { ...presetById("midnight").theme, fontSize: 14, gridV: true },
      type: "line" as const,
      title: "Revenue by month",
      data: { categories: ["Q1", "Q2"], series: [{ name: "North", values: [3, 5] }] },
      mode: "dark" as const,
    };
    expect(decodeState(`#s=${encodeState(state)}`, "light")).toEqual(state);
  });

  it("keeps a palette generated from a colour in both modes, on a preset with a dark palette of its own", () => {
    for (const presetId of ["nova", "forest", "a11y-universal"]) {
      const preset = presetById(presetId).theme;
      expect(preset.darkPalette, presetId).toBeDefined();
      // What Apply palette does: one palette for both modes.
      const state = { ...defaultState("dark"), presetId, theme: { ...preset, palette: ["#112233", "#445566"], darkPalette: undefined } };
      const back = decodeState(`#s=${encodeState(state)}`, "light");
      expect(back?.theme.palette, presetId).toEqual(["#112233", "#445566"]);
      expect(back?.theme.darkPalette, presetId).toBeUndefined();
      expect(back && encodeState(back), presetId).toBe(encodeState(state));
    }
  });

  it("keeps a title the reader emptied, and gives a link without a title the default", () => {
    expect(decodeState(`#s=${encodeState({ ...defaultState("light"), title: "" })}`, "light")?.title).toBe("");
    expect(decodeState(link({ t: "<>" }), "light")?.title).toBe("");
    expect(decodeState(link({}), "light")?.title).toBe(DEFAULT_TITLE);
  });

  it("keeps a default state short by leaving out what matches the preset", () => {
    expect(encodeState(defaultState("dark")).length).toBeLessThan(40);
  });

  it("returns null for a missing or unreadable link", () => {
    expect(decodeState("", "light")).toBeNull();
    expect(decodeState("#other", "light")).toBeNull();
    expect(decodeState("#s=%%%not-base64%%%", "light")).toBeNull();
    expect(decodeState("#s=" + Buffer.from("not json").toString("base64"), "light")).toBeNull();
  });

  it("strips tags from every text a link carries, since FusionCharts tooltips render HTML", () => {
    const evil = '<img src=x onerror="alert(1)">';
    const state = decodeState(link({ t: `Sales${evil}`, d: { categories: [`Jan${evil}`], series: [{ name: `North${evil}`, values: [1] }] } }), "light");
    const text = JSON.stringify([state?.title, state?.data]);
    expect(text).not.toMatch(/[<>]/);
    expect(state?.title).toContain("Sales");
  });

  it("disarms tags written as character references, which an HTML tooltip would decode", () => {
    const encoded = ["&lt;img src=x onerror=alert(1)&gt;", "&#60;img src=x onerror=alert(1)&#62;", "&#x3C;img src=x onerror=alert(1)&#x3e;", "&&lt;img src=x onerror=alert(1)&&gt;"];
    for (const evil of encoded) {
      const state = decodeState(link({ t: `Sales${evil}`, d: { categories: [`Jan${evil}`], series: [{ name: `North${evil}`, values: [1] }] } }), "light");
      for (const text of [state?.title, ...(state?.data.categories ?? []), ...(state?.data.series.map((s) => s.name) ?? [])]) {
        expect(text, evil).not.toMatch(/[<>]|&[#a-z0-9]/i);
      }
      expect(state?.title).toMatch(/^Sales/);
    }
  });

  it("keeps a plain ampersand", () => {
    expect(cleanText("Sales & marketing")).toBe("Sales & marketing");
    expect(cleanText("R&D")).toBe("RD");
  });

  it("falls back to safe defaults for unknown or malformed values", () => {
    const state = decodeState(link({ p: "no-such-preset", y: "pie3d-hack", m: "sepia", t: 42, d: { categories: "x" } }), "dark");
    expect(state).toMatchObject({ presetId: "nova", type: "column", mode: "dark", title: DEFAULT_TITLE, data: SAMPLE_DATA });
  });

  it("caps the size of shared data", () => {
    const categories = Array.from({ length: 100 }, (_, i) => `C${i}`);
    const series = Array.from({ length: 30 }, (_, i) => ({ name: `S${i}`, values: categories.map(() => 1) }));
    const state = decodeState(link({ d: { categories, series } }), "light");
    expect(state?.data.categories).toHaveLength(24);
    expect(state?.data.series).toHaveLength(8);
    expect(state?.data.series.every((s) => s.values.length === 24)).toBe(true);
  });

  it("keeps every row and series the data grid allows", () => {
    const categories = Array.from({ length: MAX_CATEGORIES }, (_, i) => `Row ${i + 1}`);
    const series = Array.from({ length: MAX_SERIES }, (_, i) => ({ name: `Series ${i + 1}`, values: categories.map((_, j) => i + j) }));
    const state = { ...defaultState("light"), data: { categories, series } };
    expect(decodeState(`#s=${encodeState(state)}`, "light")?.data).toEqual(state.data);
  });

  it("turns missing or non-numeric values into zero and clamps huge ones", () => {
    const state = decodeState(link({ d: { categories: ["A", "B", "C"], series: [{ name: "S", values: [1, "2", 1e99] }] } }), "light");
    expect(state?.data.series[0].values).toEqual([1, 0, 1e9]);
  });
});

describe("cleanTheme", () => {
  it("keeps known settings with valid values", () => {
    expect(cleanTheme({ fontSize: 13, gridV: true, legend: "right", density: "compact", font: "serif", palette: ["#112233"] })).toEqual({
      fontSize: 13,
      gridV: true,
      legend: "right",
      density: "compact",
      font: "serif",
      palette: ["#112233"],
    });
  });

  it("drops unknown keys, wrong types and bad colours, and clamps ranges", () => {
    expect(
      cleanTheme({ evil: "x", gridV: "yes", legend: "middle", font: "comic", palette: ["red"], fontSize: 400, fillAlpha: -5, surfaces: { light: { background: "#fff" } } }),
    ).toEqual({ fontSize: 24, fillAlpha: 0 });
  });

  it("accepts surfaces only when both modes have four hex colours", () => {
    const surface = { background: "#ffffff", text: "#000000", muted: "#555555", grid: "#cccccc" };
    expect(cleanTheme({ surfaces: { light: surface, dark: surface } }).surfaces).toEqual({ light: surface, dark: surface });
    expect(cleanTheme({ surfaces: { light: surface, dark: { ...surface, grid: "url(x)" } } }).surfaces).toBeUndefined();
  });

  it("returns nothing for input that isn't an object", () => {
    expect(cleanTheme(null)).toEqual({});
    expect(cleanTheme("x")).toEqual({});
  });
});

describe("cleanText", () => {
  it("removes angle brackets and control characters, trims and caps length", () => {
    expect(cleanText("  <b>Hi</b>\n ")).toBe("bHi/b");
    expect(cleanText("x".repeat(200))?.length).toBe(60);
    expect(cleanText("   ")).toBeUndefined();
    expect(cleanText(7)).toBeUndefined();
  });
});
