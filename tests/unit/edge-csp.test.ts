import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sidebarInitScript, sidebarListScript } from "@/components/nav/sidebar-state";
import { themeInitScript } from "@/components/theme";
import { mapScriptUrl } from "@/lib/cdn";
import { cspHash, hashedHeaders, inlineCode, MAX_HASHES, withScriptHashes, withSiteHeader, withWeglot } from "@/lib/edge/csp";
import { CLOSED_ROBOTS } from "@/lib/edge/markdown";
import { netlifyBuild } from "@/lib/edge/netlify-build";

const HEADERS = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8");
const policy = (file: string) => /^\s*Content-Security-Policy:\s*(.*)$/m.exec(file)?.[1] ?? "";
const directive = (file: string, name: string) => policy(file).split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("CSP: inline scripts in a built page", () => {
  it("finds every script the browser runs, and nothing else", () => {
    const html = [
      "<!doctype html><html><head>",
      "<script>window.a = 1;</script>",
      '<script type="module">import "/x.js";</script>',
      '<script type="text/javascript">b()</script>',
      '<script type="importmap">{"imports":{}}</script>',
      '<script type="application/ld+json">{"@type":"WebPage"}</script>',
      '<script src="/_astro/page.js"></script>',
      '<script type="module" src="/_astro/hoisted.js"></script>',
      "<!-- <script>commented()</script> -->",
      '<meta name="x" content="<script>notAScript()</script>">',
      '<style>.a::after{content:"<script>"}</style>',
      "</head><body><SCRIPT>upper()</SCRIPT></body></html>",
    ].join("\n");
    expect(inlineCode(html)).toEqual({
      scripts: ["window.a = 1;", 'import "/x.js";', "b()", '{"imports":{}}', "upper()"],
      handlers: [],
    });
  });

  it("reports inline event handlers, which no hash allows", () => {
    const html = '<link rel="stylesheet" href="/f.css" media="print" onload="this.media=\'all\'"><a title="onclick=x" href="#">x</a>';
    expect(inlineCode(html).handlers).toEqual(["onload"]);
  });

  it("hashes a script as the browser does", () => {
    // The example in the CSP specification.
    expect(cspHash("alert('Hello, world.');")).toBe("'sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng='");
    expect(cspHash("")).toBe("'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='");
    expect(cspHash("a\r\nb\rc")).toBe(cspHash("a\nb\nc"));
  });
});

describe("CSP: the _headers file", () => {
  const hashes = [cspHash("a()"), cspHash("b()")];

  it("swaps 'unsafe-inline' for the hashes in script-src only", () => {
    const out = withScriptHashes(HEADERS, hashes);
    expect(directive(HEADERS, "script-src")).toContain("'unsafe-inline'");
    expect(directive(out, "script-src")).not.toContain("'unsafe-inline'");
    expect(directive(out, "script-src")).toBe(`${directive(HEADERS, "script-src").replace(" 'unsafe-inline'", "")} ${hashes.join(" ")}`);
    // FusionCharts draws with inline styles, so they stay allowed.
    expect(directive(out, "style-src")).toBe(directive(HEADERS, "style-src"));
    expect(policy(out).split("; ").length).toBe(policy(HEADERS).split("; ").length);
    expect(out.replace(policy(out), "")).toBe(HEADERS.replace(policy(HEADERS), ""));
  });

  it("can run twice without listing a hash twice", () => {
    const twice = withScriptHashes(withScriptHashes(HEADERS, hashes), hashes);
    expect(twice).toBe(withScriptHashes(HEADERS, hashes));
  });

  it("refuses a file without a script policy", () => {
    expect(() => withScriptHashes("/*\n  X-Frame-Options: DENY\n", hashes)).toThrow(/script-src/);
  });
});

describe("CSP: the hosts the policy names", () => {
  it("lets scripts come from the map files' folder on the FusionCharts CDN, and from no other outside address", () => {
    const outside = directive(HEADERS, "script-src").split(" ").filter((source) => source.startsWith("http"));
    expect(outside).toHaveLength(1);
    // A path that ends in a slash allows what is under it, whatever the FusionCharts version in the address.
    expect(outside[0]).toMatch(/^https:\/\/cdn\.fusioncharts\.com\/[a-z]+\/$/);
    for (const map of ["europe", "worldwithcountries"]) expect(mapScriptUrl(map).startsWith(outside[0]), map).toBe(true);
  });

  it("lets a build with a Weglot key reach Weglot, and changes nothing else", () => {
    const out = withWeglot(HEADERS);
    expect(directive(out, "script-src")).toBe(`${directive(HEADERS, "script-src")} https://cdn.weglot.com/weglot.min.js`);
    expect(directive(out, "connect-src")).toBe("connect-src 'self' https://cdn.weglot.com/projects-settings/ https://api.weglot.com https://cdn-api-weglot.com");
    const others = (file: string) => policy(file).split("; ").filter((d) => !/^(script|connect)-src /.test(d));
    expect(others(out)).toEqual(others(HEADERS));
  });

  it("lets pages fetch from this site only", () => {
    expect(directive(HEADERS, "connect-src")).toBe("connect-src 'self'");
  });
});

/** A page as the build writes one: the site's own inline scripts, a data block, and scripts loaded by address. */
const page = (section: string) =>
  [
    `<!doctype html><html><head><script>${themeInitScript + sidebarInitScript}</script>`,
    '<script type="application/ld+json">{"@type":"WebPage"}</script>',
    '<script type="module" src="/_astro/page.js"></script></head>',
    `<body><aside data-sidebar><nav></nav></aside><script>${sidebarListScript(section)}</script>`,
    '<script>(()=>{class Island extends HTMLElement{}customElements.define("astro-island",Island)})();</script></body></html>',
  ].join("\n");
const PAGES = ["charts", "maps", "dashboards"].map((section) => ({ path: `demos/${section}.html`, html: page(section) }));
/** The inline scripts in those pages: two the same on every page, and one for each section's sidebar. */
const DISTINCT = 2 + PAGES.length;
const HANDLER = { path: "bad.html", html: '<body onload="go()"><p>Hi</p></body>' };

describe("CSP: the _headers file of a build", () => {
  it("never keeps 'unsafe-inline' for scripts in a normal build", () => {
    const built = hashedHeaders(HEADERS, PAGES);
    if ("problem" in built) throw new Error(built.problem);
    expect(built.hashes).toBe(DISTINCT);
    const sources = directive(built.headers, "script-src").split(" ");
    expect(sources).not.toContain("'unsafe-inline'");
    expect(sources.filter((source) => source.startsWith("'sha256-"))).toHaveLength(DISTINCT);
    for (const { html } of PAGES) for (const script of inlineCode(html).scripts) expect(sources).toContain(cspHash(script));
    // Only the policy line changed.
    expect(built.headers.replace(policy(built.headers), "")).toBe(HEADERS.replace(policy(HEADERS), ""));
  });

  it("says why when the hashes can't take the place of 'unsafe-inline'", () => {
    expect(hashedHeaders(HEADERS, [...PAGES, HANDLER])).toEqual({ problem: expect.stringMatching(/inline event handlers.*bad\.html \(onload\)/) });
    const many = Array.from({ length: MAX_HASHES + 1 }, (_, i) => ({ path: `p${i}.html`, html: `<script>window.n = ${i};</script>` }));
    expect(hashedHeaders(HEADERS, many)).toEqual({ problem: expect.stringMatching(new RegExp(`${MAX_HASHES + 1} different inline scripts`)) });
    expect(hashedHeaders("/*\n  X-Frame-Options: DENY\n", PAGES)).toEqual({ problem: expect.stringMatching(/script-src/) });
  });

  it("adds a header for every address, once", () => {
    const out = withSiteHeader(HEADERS, "X-Robots-Tag", CLOSED_ROBOTS);
    const lines = out.split("\n");
    expect(lines[lines.indexOf("/*") + 1]).toBe(`  X-Robots-Tag: ${CLOSED_ROBOTS}`);
    expect(out.replace(`  X-Robots-Tag: ${CLOSED_ROBOTS}\n`, "")).toBe(HEADERS);
    expect(withSiteHeader(out, "x-robots-tag", "noindex")).toBe(out.replace(`X-Robots-Tag: ${CLOSED_ROBOTS}`, "x-robots-tag: noindex"));
    // A file without a rule for every address gets one.
    expect(withSiteHeader("/_astro/*\n  Cache-Control: immutable\n", "X-Robots-Tag", "noindex")).toBe("/_astro/*\n  Cache-Control: immutable\n\n/*\n  X-Robots-Tag: noindex\n");
  });
});

describe("CSP: the build step", () => {
  const folders: string[] = [];
  /** A build's output folder with these pages and, unless left out, the site's `_headers`. */
  const build = (pages: { path: string; html: string }[], headers: string | null = HEADERS) => {
    const dir = mkdtempSync(join(tmpdir(), "netlify-build-"));
    folders.push(dir);
    if (headers !== null) writeFileSync(join(dir, "_headers"), headers);
    for (const { path, html } of pages) writeFileSync(join(dir, path.replace(/\//g, "-")), html);
    return dir;
  };
  /** Runs the step Astro runs after a build, and returns what it logged. */
  const run = async (dir: string) => {
    const logger = { info: vi.fn(), warn: vi.fn() };
    const done = netlifyBuild().hooks["astro:build:done"] as unknown as (options: { dir: URL; logger: typeof logger }) => Promise<void>;
    await done({ dir: pathToFileURL(`${dir}/`), logger });
    return logger;
  };
  const written = (dir: string) => readFileSync(join(dir, "_headers"), "utf8");
  const env = (values: Record<string, string>) => {
    for (const name of ["CONTEXT", "SITE_INDEXING", "SITE_URL"]) vi.stubEnv(name, values[name] ?? "");
  };

  afterEach(() => {
    vi.unstubAllEnvs();
    for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it("hashes the scripts, and marks a build that isn't indexable for every address", async () => {
    env({});
    const dir = build(PAGES);
    const logger = await run(dir);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(directive(written(dir), "script-src")).not.toContain("'unsafe-inline'");
    expect(directive(written(dir), "script-src").split(" ").filter((source) => source.startsWith("'sha256-"))).toHaveLength(DISTINCT);
    expect(written(dir)).toContain(`/*\n  X-Robots-Tag: ${CLOSED_ROBOTS}\n`);
  });

  it("leaves an indexable production build without the X-Robots-Tag", async () => {
    env({ CONTEXT: "production", SITE_INDEXING: "on", SITE_URL: "https://www.example.com" });
    const dir = build(PAGES);
    await run(dir);
    expect(written(dir)).not.toMatch(/x-robots-tag/i);
    expect(directive(written(dir), "script-src")).not.toContain("'unsafe-inline'");
  });

  it("warns and keeps 'unsafe-inline' when a page has an inline event handler, outside production", async () => {
    env({ CONTEXT: "deploy-preview" });
    const dir = build([...PAGES, HANDLER]);
    const logger = await run(dir);
    expect(logger.warn).toHaveBeenCalledWith(expect.stringMatching(/keeps 'unsafe-inline'.*bad\.html \(onload\)/));
    expect(directive(written(dir), "script-src")).toContain("'unsafe-inline'");
  });

  it("stops a production build that would keep 'unsafe-inline'", async () => {
    env({ CONTEXT: "production" });
    await expect(run(build([...PAGES, HANDLER]))).rejects.toThrow(/keeps 'unsafe-inline'.*production build stops/);
  });

  it("stops a production build that has no _headers, and only warns elsewhere", async () => {
    env({ CONTEXT: "production" });
    await expect(run(build(PAGES, null))).rejects.toThrow(/No _headers/);
    env({});
    const dir = build(PAGES, null);
    expect((await run(dir)).warn).toHaveBeenCalledWith(expect.stringMatching(/No _headers/));
    expect(existsSync(join(dir, "_headers"))).toBe(false);
  });
});
