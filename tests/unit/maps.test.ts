import { describe, expect, it } from "vitest";
import { BY_ALIAS, MAPS, mapOutline, parseMapCatalog, pathOf, REGIONS, searchMaps, TREE, VERSIONS, WORLD } from "@/lib/map-tree";
import { BROWSE, mapHref, mapInAddress } from "@/lib/map-selection";
import { drillAreas, trailOf } from "@/lib/map-drill";
import { rng } from "@/lib/data";

describe("map catalog shape", () => {
  it("accepts well-formed rows", () => {
    expect(parseMapCatalog([["world", "World", "world", ""], ["france", "France", "country", "Europe"]])).toHaveLength(2);
  });

  it("names the row at fault in anything else", () => {
    expect(() => parseMapCatalog({})).toThrow(/a list of rows/);
    expect(() => parseMapCatalog([["world", "World", "world"]])).toThrow(/row 0/);
    expect(() => parseMapCatalog([["world", "World", "world", ""], ["x", "X", "planet", ""]])).toThrow(/row 1/);
    expect(() => parseMapCatalog([["bad alias", "X", "region", "France"]])).toThrow(/row 0/);
    expect(() => parseMapCatalog([["atlantis", "Atlantis", "country", "Atlantic"]])).toThrow(/row 0/);
    expect(() => parseMapCatalog([["x", 4, "region", "France"]])).toThrow(/row 0/);
  });

  it("gives the sidebar the closed list without the whole catalog", () => {
    const outline = mapOutline();
    expect(outline.world).toEqual(WORLD);
    expect(outline.continents).toEqual(TREE.map((c) => c.name));
    expect(outline.total).toBe(MAPS.length);
  });
});

describe("map catalog tree", () => {
  it("holds every FusionMap once", () => {
    expect(MAPS.length).toBeGreaterThan(2000);
    expect(BY_ALIAS.size).toBe(MAPS.length);
  });

  it("starts the world list with the plain world map", () => {
    expect(WORLD[0][0]).toBe("world");
    expect(WORLD.every((m) => m[2] === "world")).toBe(true);
  });

  it("files each country under exactly one continent", () => {
    const placed = TREE.flatMap((c) => c.countries.map((m) => m[0]));
    expect(new Set(placed).size).toBe(placed.length);
    expect(TREE.map((c) => c.name)).toEqual(["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]);
  });

  it("lists a country's other versions and the regions inside it", () => {
    const france = MAPS.find((m) => m[1] === "France" && m[2] === "country");
    expect(france).toBeDefined();
    const versions = (VERSIONS.get(france![0]) ?? []).map((m) => m[1]);
    expect(versions.some((name) => name.startsWith("France "))).toBe(true);
    expect((REGIONS.get(france![0]) ?? []).length).toBeGreaterThan(5);
  });

  it("finds a map's place: continent and owning country", () => {
    const bavaria = MAPS.find((m) => m[1] === "Bavaria");
    expect(bavaria).toBeDefined();
    const place = pathOf(bavaria!);
    expect(place.continent).toBe("Europe");
    expect(place.country?.[1]).toBe("Germany");
    expect(pathOf(WORLD[0])).toEqual({ continent: null, country: null });
  });
});

describe("map search", () => {
  it("returns nothing for an empty query", () => {
    expect(searchMaps("   ")).toBeNull();
  });

  it("finds maps by name or alias, grouped by continent in a fixed order", () => {
    const result = searchMaps("france");
    expect(result?.total).toBeGreaterThan(0);
    expect(result?.groups.some((g) => g.rows.some((m) => m[1] === "France"))).toBe(true);
    const order = ["World", "Africa", "Asia", "Europe", "North America", "South America", "Oceania"];
    const names = result?.groups.map((g) => g.name) ?? [];
    expect([...names].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual(names);
  });

  it("reports when nothing matches", () => {
    expect(searchMaps("zzzz-no-such-map")?.total).toBe(0);
  });
});

describe("map drill table", () => {
  const names = (alias: string) => trailOf(alias).map((m) => m[1]);

  it("opens every continent from the world map, and each continent's countries", () => {
    expect(drillAreas("world").map((a) => a.alias)).toEqual(["africa", "asia", "europe", "northamerica", "oceania", "southamerica"]);
    expect(drillAreas("europe").some((a) => a.alias === "germany")).toBe(true);
    expect(drillAreas("germany").map((a) => a.name)).toContain("Bavaria");
  });

  it("only opens maps that exist, and never the map itself", () => {
    for (const m of MAPS) {
      for (const area of drillAreas(m[0])) {
        expect(BY_ALIAS.has(area.alias), `${m[0]} ${area.id}`).toBe(true);
        expect(area.alias, m[0]).not.toBe(m[0]);
      }
    }
  });

  it("leads every map back up to the world", () => {
    for (const m of MAPS) {
      const trail = trailOf(m[0]);
      expect(trail[0][0], m[0]).toBe("world");
      expect(trail.at(-1)?.[0], m[0]).toBe(m[0]);
      expect(new Set(trail.map((r) => r[0])).size, m[0]).toBe(trail.length);
    }
  });

  it("names the trail by the clicks that lead down", () => {
    expect(names("world")).toEqual(["World"]);
    expect(names("bavaria")).toEqual(["World", "Europe", "Germany", "Bavaria"]);
    expect(names("amritsar")).toEqual(["World", "Asia", "India", "Punjab", "Amritsar (Punjab)"]);
    // A map that no area opens sits under its country, as a version of France does.
    expect(names("francedepartment").slice(0, 3)).toEqual(["World", "Europe", "France"]);
  });
});

describe("map addresses", () => {
  it("opens the world on the plain browse page and other maps by query", () => {
    expect(mapHref("world")).toBe(BROWSE);
    expect(mapHref("asia")).toBe(`${BROWSE}?map=asia`);
  });

  it("reads the map from an address in any letter case, and the world from one without a map", () => {
    expect(mapInAddress("?map=asia")).toBe("asia");
    expect(mapInAddress("?map=USA")).toBe("usa");
    expect(mapInAddress("?x=1&map=WorldWithCountries")).toBe("worldwithcountries");
    expect(mapInAddress("")).toBe("world");
    expect(mapInAddress("?map=")).toBe("world");
    expect(BY_ALIAS.has(mapInAddress("?map=USA"))).toBe(true);
  });
});

describe("seeded sample data", () => {
  it("repeats the same sequence for the same seed and differs for another", () => {
    const a = rng(7);
    const b = rng(7);
    const c = rng(8);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect([c(), c(), c()]).not.toEqual(first);
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});
