import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { indexingStatus } from "../discovery/indexing";
import { cspHash, inlineCode, withScriptHashes } from "./csp";

/** More distinct inline scripts than this means one changes from page to page, and the policy would grow too long. */
const MAX_HASHES = 40;

async function htmlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".html")).map((entry) => join(entry.parentPath, entry.name));
}

/**
 * What the build adds for Netlify, which reads `_redirects` and `_headers` from the output folder:
 * - `/_redirects`, a real 301 for every old address, from `netlify-redirects.ts`;
 * - a log line on whether the build may be indexed, and a warning when indexing was asked for but refused;
 * - after the build, hashes of every inline script in `_headers`, so the policy drops `'unsafe-inline'` for scripts.
 */
export function netlifyBuild(): AstroIntegration {
  return {
    name: "netlify-build",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        injectRoute({ pattern: "/_redirects", entrypoint: "./src/lib/edge/netlify-redirects.ts", prerender: true });
      },
      "astro:build:start": ({ logger }) => {
        const { enabled, problem } = indexingStatus();
        if (problem) logger.warn(problem);
        else if (enabled) logger.info(`Indexing is on, for ${process.env.SITE_URL}.`);
        else logger.info("Indexing is off: robots.txt turns every crawler away and every page says noindex.");
      },
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const headersPath = join(root, "_headers");
        const headers = await readFile(headersPath, "utf8").catch(() => null);
        if (headers === null) return logger.warn("No _headers in the build, so its scripts were not hashed.");

        const hashes = new Set<string>();
        const withHandlers: string[] = [];
        for (const file of await htmlFiles(root)) {
          const { scripts, handlers } = inlineCode(await readFile(file, "utf8"));
          for (const script of scripts) hashes.add(cspHash(script));
          if (handlers.length) withHandlers.push(`${file.slice(root.length)} (${[...new Set(handlers)].join(", ")})`);
        }
        const keep = "script-src keeps 'unsafe-inline' in _headers";
        if (withHandlers.length) {
          return logger.warn(`${keep}: inline event handlers, which a hash can't allow, are in ${withHandlers.slice(0, 5).join("; ")}.`);
        }
        if (hashes.size > MAX_HASHES) {
          return logger.warn(`${keep}: the pages hold ${hashes.size} different inline scripts. One probably differs from page to page.`);
        }
        try {
          await writeFile(headersPath, withScriptHashes(headers, [...hashes].sort()));
          logger.info(`script-src lists ${hashes.size} inline script hashes in _headers, in place of 'unsafe-inline'.`);
        } catch (error) {
          logger.warn(`${keep}: ${(error as Error).message}`);
        }
      },
    },
  };
}
