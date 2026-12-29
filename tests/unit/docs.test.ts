import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { API_PAGES } from "@/lib/docs/api";
import { functionsModule } from "@/lib/docs/functions-plugin";
import { parseLiteral } from "@/lib/docs/literal";
import { guideHref } from "@/lib/docs/guides";
import { DOC_PRODUCTS, DOTNET_DOCS, landingGroups } from "@/lib/docs/nav";
import { docHref, DOCS_ROOT, OUTLINE, sectionHref } from "@/lib/docs/outline";
import { needsOf } from "@/lib/docs/packs";
import { DOC_PAGES } from "@/lib/docs/pages";
import { DOC_PATHS } from "@/lib/docs/paths";
import { findSetting, SETTING_TYPES, settingGroups } from "@/lib/docs/reference";
import { examplesOf, renderDoc, type DocBlock } from "@/lib/docs/render";
import { exampleFiles } from "@/lib/docs/snippet";
import { DOC_FRAMEWORKS } from "@/lib/docs/frameworks";
import { TYPE_GROUPS } from "@/lib/docs/type-names";
import { isSitePage } from "@/lib/discovery/pages";
import { FUSIONCHARTS_REDIRECTS } from "@/lib/redirects/fusioncharts";

/** Checks one page or section while it is being written: DOCS=charts, or DOCS=charts/radar. */
const ONLY = process.env.DOCS ?? "";
const PAGES = DOC_PAGES.filter(({ path }) => path.startsWith(`/docs/${ONLY}`));
const docs = PAGES.map((page) => ({ name: page.path.slice("/docs/".length), page, doc: renderDoc(page.markdown) }));
const flat = (blocks: DocBlock[]): DocBlock[] => blocks.flatMap((block) => (block.kind === "ways" ? block.ways.flatMap((way) => flat(way.blocks)) : [block]));

/** The text of a page without its code. */
const prose = (markdown: string) => markdown.replace(/^(`{3,})[\s\S]*?^\1[ \t]*$/gm, "").replace(/`[^`\n]+`/g, "");

/** Every anchor a docs page has, for links that name one. */
function anchorsOf(path: string): Set<string> | null {
  const written = DOC_PAGES.find((page) => page.path === path);
  if (written) return new Set(renderDoc(written.markdown).headings.map(({ id }) => id));
  const api = API_PAGES.find(({ slug }) => docHref("api", slug) === path);
  if (api) return new Set(api.items.map(({ id }) => id));
  const type = path === docHref("api", "map-settings") ? "map" : /^\/docs\/api\/settings\/(\w+)$/.exec(path)?.[1];
  return type ? new Set(settingGroups(type).flatMap(({ settings }) => settings.map(({ id }) => id))) : null;
}

describe("the docs as a whole", () => {
  it.skipIf(ONLY)("has every page its table of contents names", () => {
    const written = new Set(DOC_PAGES.map(({ path }) => path));
    const missing = OUTLINE.flatMap((section) => section.pages.filter((page) => !page.made).map((page) => docHref(section.slug, page.slug))).filter((path) => !written.has(path));
    expect(missing).toEqual([]);
  });

  it("puts every page in one place: a product, a part and a group", () => {
    const placed = [...DOC_PRODUCTS, DOTNET_DOCS].flatMap(({ parts }) => parts.flatMap(({ groups }) => groups.flatMap(({ pages }) => pages.map(({ path }) => path))));
    expect([...placed].sort()).toEqual([...new Set(placed)].sort());
    expect([...placed].sort()).toEqual(DOC_PATHS.filter((path) => path !== DOCS_ROOT && !OUTLINE.some(({ slug }) => sectionHref(slug) === path)).sort());
    // A landing page lists every page of its section.
    for (const { slug, pages } of OUTLINE) {
      const listed = new Set(landingGroups(slug).flatMap((group) => group.pages.map(({ path }) => path)));
      const elsewhere = pages.filter((page) => !listed.has(docHref(slug, page.slug))).map((page) => page.slug);
      expect(elsewhere, slug).toEqual([]);
    }
  });

  it("has a guide for every chart type", () => {
    const pages = new Set(OUTLINE.flatMap((section) => section.pages.map((page) => docHref(section.slug, page.slug))));
    for (const type of [...SETTING_TYPES, "map", "timeseries"]) expect(pages.has(guideHref(type) ?? ""), type).toBe(true);
  });

  it("names every chart type that has settings", () => {
    expect(TYPE_GROUPS.flatMap(({ types }) => Object.keys(types)).sort()).toEqual([...SETTING_TYPES].sort());
  });

  it("gives every reference entry an address of its own", () => {
    for (const { slug, items } of API_PAGES) expect(new Set(items.map(({ id }) => id)).size, slug).toBe(items.length);
    for (const type of [...SETTING_TYPES, "map"]) {
      const ids = settingGroups(type).flatMap(({ settings }) => settings.map(({ id }) => id));
      expect(new Set(ids).size, type).toBe(ids.length);
    }
  });

  it("answers every address the old docs had", () => {
    const rules = new Map(FUSIONCHARTS_REDIRECTS.map(({ from, to }) => [from, to]));
    const old = readFileSync(new URL("fixtures/old-docs-addresses.txt", import.meta.url), "utf8").trim().split("\n");
    expect(old.length).toBeGreaterThan(650);
    const lost = old.filter((from) => !rules.has(from) && !from.startsWith("/dev/maps/spec-sheets/"));
    expect(lost).toEqual([]);
    for (const { from, to } of FUSIONCHARTS_REDIRECTS.filter((rule) => rule.from.startsWith("/dev"))) expect(isSitePage(to.split("?")[0]), `${from} -> ${to}`).toBe(true);
  });
});

describe.each(docs)("$name", ({ page, doc }) => {
  const examples = examplesOf(doc.blocks);

  it("has a title and a description for search results", () => {
    expect(page.title.length).toBeGreaterThan(2);
    // The reference pages take their title from their name.
    if (page.section.slug !== "api") expect(page.search.length, `${page.path}: ${page.search}`).toBeGreaterThanOrEqual(34);
    expect(page.search.length, `${page.path}: ${page.search}`).toBeLessThanOrEqual(45);
    expect(page.search, page.path).not.toMatch(/\.$/);
    expect(page.description.length, page.description).toBeGreaterThanOrEqual(100);
    expect(page.description.length, page.description).toBeLessThanOrEqual(160);
    expect(page.description).toMatch(/\.$/);
    // The words under the title are short, and never a list.
    expect(page.line.length, page.line).toBeGreaterThan(10);
    expect(page.line.length, page.line).toBeLessThanOrEqual(70);
    expect(page.line, page.path).not.toMatch(/\.$|, (?!and |or )[^,]* (and|or) /);
    expect(page.markdown).not.toMatch(/^# /m);
  });

  it("follows the site's writing rules", () => {
    const text = prose(page.markdown);
    expect(text).not.toMatch(/[—–·]/);
    expect(text).not.toMatch(/\b(?:simply|just|easily|seamless(?:ly)?|powerful|leverage|robust|coming soon|checked on|click here|please)\b/i);
    expect(text).not.toMatch(/\b(?:colour|customis|organis|visualis|behaviour|centre)/i);
    expect(page.markdown).not.toMatch(/options\.license\(\{(?!\s*\n?\s*key: "YOUR_LICENSE_KEY")/);
  });

  it("links to pages and headings that exist", () => {
    const links = [...prose(page.markdown).matchAll(/\]\((\/[^)\s]*)\)/g)].map((match) => match[1]);
    const tiles = flat(doc.blocks).flatMap((block) => (block.kind === "tiles" ? block.tiles.map(({ href }) => href) : []));
    for (const href of [...links, ...tiles].filter((address) => address.startsWith("/"))) {
      const [path, id] = href.split("#");
      const [address] = path.split("?");
      expect(isSitePage(address) || existsSync(`public${address}`) || (address.endsWith(".md") && isSitePage(address.slice(0, -3))), `${page.path} links to ${href}`).toBe(true);
      const anchors = id ? anchorsOf(address) : null;
      if (anchors) expect(anchors.has(id), `${page.path} links to ${href}`).toBe(true);
    }
    const own = new Set(doc.headings.map(({ id }) => id));
    for (const [, id] of prose(page.markdown).matchAll(/\]\(#([^)\s]*)\)/g)) expect(own.has(id), `${page.path} links to #${id}`).toBe(true);
  });

  it("names settings that exist", () => {
    const unknown = flat(doc.blocks).flatMap((block) => (block.kind === "settings" ? block.names.filter((name) => !findSetting(block.type, name, block.object)).map((name) => `${block.type} ${block.object ?? ""} ${name}`) : []));
    expect(unknown).toEqual([]);
  });

  it.runIf(examples.length)("has examples that read as options, in every framework", () => {
    expect(() => functionsModule(page.markdown)).not.toThrow();
    for (const { source, meta } of examples) {
      const { value, spans } = parseLiteral(source);
      if (meta.grid) expect(value.schema, meta.title).toEqual(expect.any(Array));
      else expect(value.type, meta.title).toEqual(expect.any(String));
      expect(meta.title, "each example has a title of its own").not.toBe("Example");
      if (!meta.grid) expect(needsOf(String(value.type)).packs.length, meta.title).toBeGreaterThan(0);
      if (typeof value.data === "string") expect(existsSync(`public/docs/data/${value.data}`), value.data).toBe(true);
      for (const { path } of meta.tries) expect(meta.grid || path === "type" || path.startsWith("dataSource.") || spans.has(path), `${meta.title}: ${path}`).toBe(true);
      for (const { id } of DOC_FRAMEWORKS) expect(() => exampleFiles({ title: meta.title, source, height: meta.height, grid: meta.grid }, id), `${meta.title} in ${id}`).not.toThrow();
    }
    expect(new Set(examples.map(({ meta }) => meta.title)).size).toBe(examples.length);
  });
});

it("lists the docs among the site's pages", () => {
  for (const path of DOC_PATHS) expect(isSitePage(path), path).toBe(true);
});

it("keeps every option of an example in the Svelte program", () => {
  const source = '{ id: "sales", type: "column2d", dataEmptyMessage: "No sales yet", dataSource: { chart: {}, data: [] } }';
  const [{ code }] = exampleFiles({ title: "Sales", source, height: 300 }, "svelte");
  expect(code).toContain('id={"sales"}');
  expect(code).toContain('chart?.configure({ dataEmptyMessage: "No sales yet" });');
  expect(code).toContain("bind:chart");
});
