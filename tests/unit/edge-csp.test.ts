import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cspHash, inlineCode, withScriptHashes } from "@/lib/edge/csp";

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
