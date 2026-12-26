import { describe, expect, it } from "vitest";
import { isSitePage } from "@/lib/discovery/pages";
import { ROUTES } from "@/lib/routes";
import { GUIDE_PAGES } from "@/lib/website/guide-pages";
import { GUIDE_WEBSITE, RESOURCES } from "@/lib/website/guides";
import { RESELLER_REGIONS } from "@/lib/website/resellers";
import { STORIES, STORY_WEBSITE } from "@/lib/website/stories";
import { STORY_PAGES } from "@/lib/website/story-pages";

describe("customer stories", () => {
  it("have one page each, and one entry in search in the same order", () => {
    expect(STORY_PAGES.map((page) => page.path)).toEqual(STORY_WEBSITE.map((page) => page.path));
    expect(STORY_WEBSITE.map((page) => page.path)).toEqual(STORIES.map(({ slug }) => `${ROUTES.customers}/${slug}`));
  });
});

describe("guides", () => {
  it("have one page each, and one entry in search in the same order", () => {
    expect(GUIDE_PAGES.map((page) => page.path)).toEqual(GUIDE_WEBSITE.map((page) => page.path));
  });

  it("each have a tile on the overview", () => {
    const tiles = RESOURCES.parts.flatMap((part) => (part.kind === "points" ? part.items.map((item) => item.href) : []));
    expect(tiles).toEqual(GUIDE_PAGES.map((page) => page.path));
  });

  it("link only to pages and places that exist", () => {
    for (const page of [RESOURCES, ...GUIDE_WEBSITE]) {
      const ids = new Set(page.parts.map((part) => part.id));
      for (const [, href] of JSON.stringify(page).matchAll(/"href":"([/#][^"]*)"/g)) {
        const [path, place] = href.split("#");
        if (path) expect(isSitePage(path), `${page.path} -> ${href}`).toBe(true);
        else expect(ids.has(place), `${page.path} -> ${href}`).toBe(true);
      }
    }
  });
});

describe("resellers", () => {
  const all = RESELLER_REGIONS.flatMap((region) => region.countries.flatMap((country) => country.resellers));

  it("lists every reseller of the old page once in each of its countries", () => {
    expect(all).toHaveLength(98);
    for (const { countries } of RESELLER_REGIONS)
      for (const { name, resellers } of countries) expect(new Set(resellers.map((reseller) => reseller.name)).size, name).toBe(resellers.length);
  });

  it("names companies only, with no email address or phone number", () => {
    for (const { name, address, website } of all) {
      expect(`${name} ${address} ${website}`, name).not.toMatch(/@|\+\d|tel:|mailto:/);
      expect(website, name).toMatch(/^$|^https?:\/\/[^\s;]+$/);
    }
  });
});
