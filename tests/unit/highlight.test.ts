import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { langOf, tokenize } from "@/lib/highlight";

/** The colors of code: every character is still there, and the parts a reader looks for have a color. */

const joined = (code: string, lang?: string) => tokenize(code, lang).map(({ value }) => value).join("");
const typeOf = (code: string, part: string, lang?: string) => tokenize(code, lang).find(({ value }) => value === part)?.type;

/** The example projects, whose files the Integrations pages show as they are. */
function files(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (/^(node_modules|dist|build|\..*)$/.test(name)) return [];
    if (statSync(path).isDirectory()) return files(path);
    return /\.(webp|png|ico|jar|lock|svg|woff2)$/.test(name) || /lock/.test(name) ? [] : [path];
  });
}

describe("code in colors", () => {
  it("keeps every character of every file the site shows", () => {
    const shown = [...files("starters"), ...files("src/components/integrations/demos")];
    expect(shown.length).toBeGreaterThan(100);
    for (const path of shown) {
      const code = readFileSync(path, "utf8");
      expect(joined(code, langOf(path, code)) === code, path).toBe(true);
    }
  });

  it("keeps the examples of the docs whole, in the language their fence names", () => {
    for (const path of files("src/content/docs")) {
      const text = readFileSync(path, "utf8");
      for (const [, lang, code] of text.matchAll(/^```(\w+)[^\n]*\n([\s\S]*?)^```/gm)) expect(joined(code, lang) === code, `${path} (${lang})`).toBe(true);
    }
  });

  it("colors what each language is read by", () => {
    expect(typeOf("const total = 12;", "const", "js")).toBe("keyword");
    expect(typeOf("const total = 12;", "12", "js")).toBe("number");
    expect(typeOf('import Chart from "./Chart";', '"./Chart"', "tsx")).toBe("string");
    expect(typeOf('{ "type": "column2d" }', '"type"', "json")).toBe("key");
    expect(typeOf('<div id="chart"></div>', '"chart"', "html")).toBe("string");
    expect(typeOf("# install it\nnpm install fusioncharts", "# install it", "bash")).toBe("comment");
    expect(typeOf("SELECT year FROM sales", "SELECT", "sql")).toBe("keyword");
  });

  it("finds the language from the file, or from the code when there is no file", () => {
    expect(langOf("Chart.svelte")).toBe("svelte");
    expect(langOf("app.py")).toBe("python");
    expect(langOf("", "npm install fusioncharts")).toBe("shell");
    expect(langOf("", '{ "chart": {} }')).toBe("json");
    expect(langOf("", "<!doctype html>")).toBe("html");
  });
});
