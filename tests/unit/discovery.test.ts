import { describe, expect, it } from "vitest";
import { CHARTS, chartHref } from "@/lib/catalog";
import { COMPARISON_PAGES } from "@/lib/comparisons/paths";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { indexingEnabled, indexingStatus, isPublicOrigin } from "@/lib/discovery/indexing";
import { LLMS_FULL_PATH, llmsTxt } from "@/lib/discovery/llms";
import { capTables, condenseTwin, demote, dropCode, foldSources, llmsFullTxt, splitSections, stripFrontMatter, TABLE_ROWS } from "@/lib/discovery/llms-full";
import { absoluteUrl, isSitePage, SITE_PAGES } from "@/lib/discovery/pages";
import { AI_CRAWLERS, robotsTxt } from "@/lib/discovery/robots";
import { sitemapXml } from "@/lib/discovery/sitemap";
import { jsonLdScript, structuredData, type PageSchema } from "@/lib/discovery/structured-data";
import { MAP_EXAMPLES, mapDemoHref } from "@/lib/map-demos";
import { MARKDOWN_PAGES, markdownPathFor } from "@/lib/markdown/paths";
import { REDIRECTS } from "@/lib/redirects";
import { ROUTES } from "@/lib/routes";

const SITE = "https://demo.example.com";
const url = (path: string) => absoluteUrl(path, SITE);

describe("indexing", () => {
  const PUBLIC = "https://www.example.com";

  it("opens the site only for SITE_INDEXING 'on'", () => {
    expect(indexingEnabled({ SITE_INDEXING: "on", SITE_URL: PUBLIC })).toBe(true);
    expect(indexingEnabled({ SITE_INDEXING: " ON ", SITE_URL: PUBLIC })).toBe(true);
    for (const value of [undefined, "", "off", "true", "1", "yes"]) expect(indexingEnabled({ SITE_INDEXING: value, SITE_URL: PUBLIC })).toBe(false);
  });

  it("needs SITE_URL to be a public https origin", () => {
    for (const value of [PUBLIC, `${PUBLIC}/`, "https://demo.example.co.uk"]) expect(isPublicOrigin(value), value).toBe(true);
    for (const value of [
      undefined,
      "",
      "www.example.com",
      "http://www.example.com",
      "https://localhost:4321",
      "https://127.0.0.1",
      "https://[::1]",
      "https://app.localhost",
      "https://intranet",
      "https://www.example.com/fusion",
      "https://www.example.com/?x=1",
      "https://user:secret@www.example.com",
    ]) {
      expect(isPublicOrigin(value), String(value)).toBe(false);
      expect(indexingEnabled({ SITE_INDEXING: "on", SITE_URL: value })).toBe(false);
    }
  });

  it("refuses a Netlify address as SITE_URL, so canonical links never name one", () => {
    for (const value of ["https://my-site.netlify.app", "https://deploy-preview-12--my-site.netlify.app", "https://MY-SITE.NETLIFY.APP/", "https://netlify.app"]) {
      expect(isPublicOrigin(value), value).toBe(false);
      expect(indexingEnabled({ SITE_INDEXING: "on", SITE_URL: value, CONTEXT: "production" }), value).toBe(false);
      expect(indexingStatus({ SITE_INDEXING: "on", SITE_URL: value }).problem, value).toMatch(/on its own domain/);
    }
    // A name that only looks like one is the site's own.
    for (const value of ["https://notnetlify.app", "https://netlify.app.example.com"]) expect(isPublicOrigin(value), value).toBe(true);
  });

  it("keeps Netlify deploy previews and branch deploys out, and opens production", () => {
    for (const CONTEXT of ["deploy-preview", "branch-deploy", "dev"]) expect(indexingEnabled({ SITE_INDEXING: "on", SITE_URL: PUBLIC, CONTEXT })).toBe(false);
    expect(indexingEnabled({ SITE_INDEXING: "on", SITE_URL: PUBLIC, CONTEXT: "production" })).toBe(true);
  });

  it("says why for the build log when indexing was asked for but refused", () => {
    expect(indexingStatus({})).toEqual({ enabled: false, problem: null });
    expect(indexingStatus({ SITE_INDEXING: "on" }).problem).toMatch(/SITE_URL is not set/);
    expect(indexingStatus({ SITE_INDEXING: "on", SITE_URL: "http://x.example" }).problem).toMatch(/SITE_URL "http:\/\/x\.example" is not/);
    expect(indexingStatus({ SITE_INDEXING: "on", SITE_URL: PUBLIC, CONTEXT: "deploy-preview" }).problem).toMatch(/deploy-preview/);
    expect(indexingStatus({ SITE_INDEXING: "on", SITE_URL: PUBLIC })).toEqual({ enabled: true, problem: null });
  });
});

describe("robots.txt", () => {
  const options = {
    sitemap: url("/sitemap.xml"),
    llms: url("/llms.txt"),
    llmsFull: url(LLMS_FULL_PATH),
    markdownExample: url("/demos/charts/column-chart.md"),
  };

  it("keeps every crawler out unless indexing is on", () => {
    const body = robotsTxt({ ...options, indexing: false });
    expect(body).toMatch(/^User-agent: \*\nDisallow: \/$/m);
    expect(body).not.toMatch(/^Allow:/m);
    expect(body).not.toMatch(/^Sitemap:/m);
  });

  it("lets every crawler in when indexing is on, names the AI crawlers and lists the sitemap", () => {
    const body = robotsTxt({ ...options, indexing: true });
    expect(body).not.toMatch(/^Disallow:/m);
    expect(body).toMatch(/^User-agent: \*\nAllow: \/$/m);
    for (const name of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"]) {
      expect(body).toContain(`User-agent: ${name}\n`);
    }
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(body).toMatch(/^#.*https:\/\/demo\.example\.com\/llms\.txt$/m);
  });

  it("keeps each group whole: user-agent lines, then its rules, with no blank line or comment inside", () => {
    const body = robotsTxt({ ...options, indexing: true });
    const groups = body.split(/\n\n+/).filter((block) => block.startsWith("User-agent"));
    expect(groups).toHaveLength(2);
    for (const group of groups) {
      const lines = group.trim().split("\n");
      const agents = lines.findIndex((line) => !line.startsWith("User-agent: "));
      expect(lines.slice(agents)).toEqual(["Allow: /"]);
    }
    expect(new Set(AI_CRAWLERS).size).toBe(AI_CRAWLERS.length);
  });
});

describe("site pages", () => {
  it("lists every page once, every demo included", () => {
    expect(new Set(SITE_PAGES).size).toBe(SITE_PAGES.length);
    for (const chart of CHARTS) expect(isSitePage(chartHref(chart))).toBe(true);
    for (const example of MAP_EXAMPLES) expect(isSitePage(mapDemoHref(example.slug))).toBe(true);
    for (const dashboard of DASHBOARDS) expect(isSitePage(dashboardHref(dashboard.slug))).toBe(true);
    // The Report is for the team and stays out of search.
    for (const route of Object.values(ROUTES)) if (route !== ROUTES.mapExamples) expect(isSitePage(route), route).toBe(route !== ROUTES.report && route !== ROUTES.roadmap);
  });

  it("leaves out redirect pages, the 404 page and tile pictures", () => {
    for (const redirect of REDIRECTS) expect(isSitePage(redirect.from)).toBe(false);
    expect(isSitePage("/404")).toBe(false);
    expect(SITE_PAGES.some((path) => path.startsWith("/thumbs/"))).toBe(false);
  });

  it("has a page for every Markdown twin", () => {
    for (const path of MARKDOWN_PAGES) expect(isSitePage(path)).toBe(true);
  });

  it("builds absolute addresses with and without a base path", () => {
    expect(absoluteUrl("/", SITE)).toBe(`${SITE}/`);
    expect(absoluteUrl("/demos/charts", SITE)).toBe(`${SITE}/demos/charts`);
    expect(absoluteUrl("/", SITE, "/fusion/")).toBe(`${SITE}/fusion`);
    expect(absoluteUrl("/demos/charts", SITE, "/fusion")).toBe(`${SITE}/fusion/demos/charts`);
  });
});

describe("sitemap.xml", () => {
  it("lists each address, escaped, with no build date posing as an edit date", () => {
    const xml = sitemapXml([`${SITE}/`, `${SITE}/a?b=1&c=2`]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).toContain(`<loc>${SITE}/a?b=1&amp;c=2</loc>`);
    expect(xml).not.toContain("<lastmod>");
    expect(xml.trim().endsWith("</urlset>")).toBe(true);
  });
});

describe("llms.txt", () => {
  const body = llmsTxt(url);
  const lines = body.split("\n");
  const sections = lines.filter((line) => line.startsWith("## ")).map((line) => line.slice(3));
  const LINK = /^- \[[^\]]+\]\((https?:\/\/[^)\s]+)\): \S.*$/;

  it("follows the llmstxt.org layout: H1, blockquote, notes, then H2 file lists", () => {
    expect(lines[0]).toBe("# FusionCharts");
    expect(lines[2]).toMatch(/^> \S/);
    expect(lines.filter((line) => line.startsWith("# "))).toHaveLength(1);
    expect(lines.some((line) => /^#{3,} /.test(line))).toBe(false);
    expect(sections).toEqual(["Docs", "Charts", "Stock", "Maps", "Dashboards", "Tools", "Optional"]);
    // Inside the H2 sections, every line is a list entry with a link and a note, or blank.
    const firstSection = lines.findIndex((line) => line.startsWith("## "));
    for (const line of lines.slice(firstSection)) {
      if (line === "" || line.startsWith("## ")) continue;
      expect(line).toMatch(LINK);
    }
  });

  it("lists every demo, map example and dashboard by its Markdown twin", () => {
    const pages = [...CHARTS.map((c) => chartHref(c)), ...MAP_EXAMPLES.map((m) => mapDemoHref(m.slug)), ...DASHBOARDS.map((d) => dashboardHref(d.slug))];
    for (const page of pages) expect(body).toContain(`](${url(markdownPathFor(page) ?? page)})`);
  });

  it("lists every page of the Comparisons section by its Markdown twin, each once", () => {
    expect(COMPARISON_PAGES.length).toBeGreaterThan(20);
    for (const page of COMPARISON_PAGES) {
      const twin = markdownPathFor(page);
      expect(twin, page).not.toBeNull();
      expect(body.split(`](${url(twin ?? page)})`), page).toHaveLength(2);
    }
  });

  it("never pins a FusionCharts version", () => {
    expect(body).not.toMatch(/\b\d+\.\d+\.\d+\b/);
    expect(body).toContain("the latest FusionCharts");
    expect(body).toContain("/fusioncharts/latest/");
  });
});

describe("structured data", () => {
  const site = { name: "Site", description: "A site.", url: `${SITE}/` };
  const common = { site, url: `${SITE}/demos/charts/column-chart`, name: "Column Chart", description: "Columns.", image: `${SITE}/og.png` };
  const crumbs = [
    { name: "Charts", url: `${SITE}/demos/charts` },
    { name: "Column & Bar", url: `${SITE}/demos/charts#column-bar` },
    { name: "Column Chart", url: `${SITE}/demos/charts/column-chart` },
  ];
  const demo = {
    chartType: "column2d",
    languages: ["TypeScript", "JavaScript", "HTML"],
    frameworks: ["React", "Angular", "Svelte"],
    markdownUrl: `${SITE}/demos/charts/column-chart.md`,
  };
  const PAGES: PageSchema[] = [
    { kind: "home", ...common, url: `${SITE}/`, publisher: { name: "FusionCharts", url: "https://www.fusioncharts.com", logo: `${SITE}/logo.svg`, sameAs: ["https://x.com/fusioncharts"] } },
    { kind: "collection", ...common },
    { kind: "tool", ...common },
    { kind: "page", ...common, crumbs },
    { kind: "demo", ...common, crumbs, demo },
    {
      kind: "demo",
      ...common,
      crumbs,
      demo: { ...demo, dataset: { name: "Highest peaks", description: "Highest peak on every continent.", columns: ["Continent", "Height"], sources: [{ name: "A", url: "https://a.example" }] } },
    },
  ];

  /**
   * The schema.org types the site uses and the properties each may carry, own and inherited, as schema.org defines
   * them (checked at schema.org/<Type>). Every node in every graph must use only these.
   */
  const THING = ["@type", "@id", "name", "description", "url", "sameAs"];
  const CREATIVE_WORK = [...THING, "inLanguage", "isPartOf", "publisher", "keywords", "isAccessibleForFree", "isBasedOn", "license", "mainEntity", "encodingFormat"];
  const WEB_PAGE = [...CREATIVE_WORK, "breadcrumb", "primaryImageOfPage"];
  const SOFTWARE_APPLICATION = [...CREATIVE_WORK, "applicationCategory", "operatingSystem"];
  const VOCABULARY: Record<string, string[]> = {
    WebSite: CREATIVE_WORK,
    WebPage: WEB_PAGE,
    CollectionPage: WEB_PAGE,
    Organization: [...THING, "logo"],
    ImageObject: [...CREATIVE_WORK, "contentUrl"],
    BreadcrumbList: [...THING, "itemListElement"],
    ListItem: [...THING, "position", "item"],
    SoftwareSourceCode: [...CREATIVE_WORK, "programmingLanguage", "codeSampleType", "targetProduct", "codeRepository", "runtimePlatform"],
    SoftwareApplication: SOFTWARE_APPLICATION,
    WebApplication: [...SOFTWARE_APPLICATION, "browserRequirements"],
    Dataset: [...CREATIVE_WORK, "variableMeasured", "distribution"],
    DataDownload: [...CREATIVE_WORK, "contentUrl"],
    CreativeWork: CREATIVE_WORK,
  };

  function check(node: unknown, path: string) {
    if (Array.isArray(node)) return node.forEach((child, i) => check(child, `${path}[${i}]`));
    if (typeof node !== "object" || node === null) return;
    const record = node as Record<string, unknown>;
    const type = record["@type"];
    if (typeof type === "string") {
      const allowed = VOCABULARY[type];
      expect(allowed, `${path}: unknown type ${type}`).toBeDefined();
      for (const key of Object.keys(record)) expect(allowed, `${path}: ${type} has no "${key}"`).toContain(key);
    } else {
      // A bare reference to another node.
      expect(Object.keys(record), path).toEqual(["@id"]);
    }
    for (const [key, value] of Object.entries(record)) check(value, `${path}.${key}`);
  }

  it("uses only schema.org types and their properties", () => {
    for (const page of PAGES) {
      const data = structuredData(page) as { "@context": string; "@graph": unknown[] };
      expect(data["@context"]).toBe("https://schema.org");
      check(data["@graph"], page.kind);
      // References point at nodes in the same graph.
      const ids = new Set((data["@graph"] as { "@id"?: string }[]).map((n) => n["@id"]));
      for (const ref of JSON.stringify(data).matchAll(/\{"@id":"([^"]+)"\}/g)) expect(ids, `${page.kind}: ${ref[1]}`).toContain(ref[1]);
    }
  });

  const graphOf = (page: PageSchema) => (structuredData(page) as { "@graph": Record<string, unknown>[] })["@graph"];
  const typesOf = (page: PageSchema) => graphOf(page).map((node) => node["@type"]);

  it("describes each kind of page with the right types", () => {
    expect(typesOf(PAGES[0])).toEqual(["WebSite", "WebPage"]);
    expect(typesOf(PAGES[1])).toEqual(["WebSite", "CollectionPage"]);
    expect(typesOf(PAGES[2])).toEqual(["WebSite", "WebPage", "WebApplication"]);
    expect(typesOf(PAGES[3])).toEqual(["WebSite", "WebPage", "BreadcrumbList"]);
    expect(typesOf(PAGES[4])).toEqual(["WebSite", "WebPage", "BreadcrumbList", "SoftwareSourceCode"]);
    expect(typesOf(PAGES[5])).toEqual(["WebSite", "WebPage", "BreadcrumbList", "SoftwareSourceCode", "Dataset"]);
    // No search address exists, so the site offers no SearchAction.
    expect(JSON.stringify(graphOf(PAGES[0]))).not.toContain("SearchAction");
  });

  it("numbers the breadcrumbs from 1 and ends with the page itself", () => {
    const list = graphOf(PAGES[3]).find((node) => node["@type"] === "BreadcrumbList")!;
    const items = list.itemListElement as { position: number; name: string; item: string }[];
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items.at(-1)).toMatchObject({ name: "Column Chart", item: common.url });
  });

  it("cites a real dataset's sources and offers its Markdown as the download", () => {
    const dataset = graphOf(PAGES[5]).find((node) => node["@type"] === "Dataset")!;
    expect(dataset.isBasedOn).toEqual([{ "@type": "CreativeWork", name: "A", url: "https://a.example" }]);
    expect(dataset.distribution).toEqual([{ "@type": "DataDownload", contentUrl: demo.markdownUrl, encodingFormat: "text/markdown" }]);
    expect(dataset).not.toHaveProperty("license");
  });

  it("can't close its script element early", () => {
    const text = jsonLdScript({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("llms-full.txt", () => {
  const TWIN = [
    "---",
    'title: "Column Chart"',
    'url: "https://demo.example.com/demos/charts/column-chart"',
    "---",
    "",
    "# Column Chart",
    "",
    "Compare values.",
    "",
    "## What is a Column Chart?",
    "",
    "Columns compare.",
    "",
    "## Data",
    "",
    "| Name | Value |",
    "| --- | --- |",
    ...Array.from({ length: TABLE_ROWS + 5 }, (_, i) => `| Row ${i} | ${i} |`),
    "",
    "## Sources",
    "",
    "Measured in metres.",
    "",
    "- [USGS: Peaks](https://usgs.example/peaks)",
    "- [Britannica: Everest](https://britannica.example/everest)",
    "",
    "## FusionCharts configuration",
    "",
    "```json",
    '{ "type": "column2d" }',
    "```",
    "",
    "## AI prompt",
    "",
    "````markdown",
    "# Rebuild it",
    "## Setup",
    "Use FusionCharts.",
    "````",
    "",
    "## Related demos",
    "",
    "- [Bar Chart](https://demo.example.com/demos/charts/bar-chart.md): Bars",
  ].join("\n");
  const twinUrl = "https://demo.example.com/demos/charts/column-chart.md";

  it("drops the front matter", () => {
    expect(stripFrontMatter(TWIN).startsWith("# Column Chart")).toBe(true);
  });

  it("splits at H2 headings, but never inside a fenced block", () => {
    const titles = splitSections(stripFrontMatter(TWIN)).map((block) => block[0]);
    expect(titles).toEqual(["# Column Chart", "## What is a Column Chart?", "## Data", "## Sources", "## FusionCharts configuration", "## AI prompt", "## Related demos"]);
  });

  it("moves headings down a level, but not inside a fenced block", () => {
    expect(demote(["# A", "## B", "```", "# not a heading", "```", "text"])).toEqual(["## A", "### B", "```", "# not a heading", "```", "text"]);
  });

  it("cuts long tables and points to the twin", () => {
    const rows = Array.from({ length: 5 }, (_, i) => `| ${i} |`);
    expect(dropCode(["Text.", "", "`App.tsx`:", "", "```tsx", "# not a heading", "```", "", "More."])).toEqual(["Text.", "", "More."]);
    expect(capTables(["| A |", "| --- |", ...rows], 3, twinUrl)).toEqual(["| A |", "| --- |", ...rows.slice(0, 3), "", `The table has 2 more rows, in full at ${twinUrl}`]);
    expect(capTables(["| A |", "| --- |", ...rows], 5, twinUrl)).toEqual(["| A |", "| --- |", ...rows]);
  });

  it("folds source links into a line of names", () => {
    expect(foldSources(["## Sources", "", "Note.", "", "- [A: one](https://a.example)", "- [B: two](https://b.example)"])).toEqual(["## Sources", "", "Note.", "", "", "Sources: A: one; B: two."]);
    expect(foldSources(["## Sources", "", "No links."])).toEqual(["## Sources", "", "No links."]);
  });

  it("keeps a twin's text and data, and leaves code, prompts and links to the twin", () => {
    const text = condenseTwin({ markdown: TWIN, twinUrl });
    expect(text.startsWith(`## Column Chart\n\nFull Markdown of this page: ${twinUrl}`)).toBe(true);
    expect(text).toContain("### What is a Column Chart?");
    expect(text).toContain(`| Row ${TABLE_ROWS - 1} |`);
    expect(text).not.toContain(`| Row ${TABLE_ROWS} |`);
    expect(text).toContain("Sources: USGS: Peaks; Britannica: Everest.");
    for (const gone of ["column2d", "Rebuild it", "Related demos", "https://usgs.example", "---\ntitle"]) expect(text).not.toContain(gone);
  });

  it("opens with the site's summary under one H1, and pins no version", () => {
    const text = llmsFullTxt([{ markdown: TWIN, twinUrl }], url("/llms.txt"));
    expect(text.split("\n")[0]).toBe("# FusionCharts");
    expect(text.match(/^# /gm)).toHaveLength(1);
    expect(text).toContain(url("/llms.txt"));
    expect(text).not.toMatch(/\b\d+\.\d+\.\d+\b/);
  });
});
