import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THUMB_COLOURS } from "@/lib/thumbs";

/** The CSS variables a block of global.css sets, such as `--surface: #ffffff`. */
function variables(block: string): Record<string, string> {
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2].toLowerCase()]));
}

describe("gallery thumbnail colours", () => {
  const css = readFileSync(new URL("../../src/styles/global.css", import.meta.url), "utf8");
  const dark = variables(css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root"))));
  const lightStart = css.indexOf('[data-theme="light"] {');
  const light = variables(css.slice(lightStart, css.indexOf("}", lightStart)));

  it("match the site's theme colours, since an image can't read the page's CSS variables", () => {
    for (const [mode, theme] of [["light", light], ["dark", dark]] as const) {
      for (const [name, value] of Object.entries(THUMB_COLOURS[mode])) expect(theme[name], `${mode} --${name}`).toBe(value);
    }
  });
});
