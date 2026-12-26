import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** An address that a demo's framework wrote into its build, with its first slash or without. */
const ADDRESS = /(?<![\w./-])(\/?)integrations\/live\//g;

/** `base` starts with a slash and ends without one, as in "/fusion". */
export const underBase = (text: string, base: string): string => text.replace(ADDRESS, `$1${base.slice(1)}/integrations/live/`);

/**
 * The demos in `public/integrations/live/` are built once, for a site at the root of its host. Routers and script loaders
 * in some of them hold their full address, so a site built under a sub-path gets those rewritten in `dist/`.
 */
export function liveDemoBase(): AstroIntegration {
  let base = "";
  return {
    name: "live-demo-base",
    hooks: {
      "astro:config:done": ({ config }) => {
        base = config.base.replace(/\/+$/, "");
      },
      "astro:build:done": ({ dir }) => {
        if (!base) return;
        const folder = join(fileURLToPath(dir), "integrations/live");
        for (const name of readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((file) => /\.(html|js|json|css)$/.test(file))) {
          const text = readFileSync(join(folder, name), "utf8");
          const moved = underBase(text, base);
          if (moved !== text) writeFileSync(join(folder, name), moved);
        }
      },
    },
  };
}
