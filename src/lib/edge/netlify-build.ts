import { readdirSync, readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { indexingStatus } from "../discovery/indexing";
import { hashedHeaders, withSiteHeader, withWeglot } from "./csp";
import { CLOSED_ROBOTS } from "./markdown";

/** Every page of the build, read one at a time: its path in the build and its HTML. */
function* builtPages(root: string) {
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const file = join(entry.parentPath, entry.name);
    yield { path: file.slice(root.length), html: readFileSync(file, "utf8") };
  }
}

/**
 * What the build adds for Netlify, which reads `_redirects` and `_headers` from the output folder:
 * - `/_redirects`, a real 301 for every old address, from `netlify-redirects.ts`;
 * - a log line on whether the build may be indexed, and a warning when indexing was asked for but refused;
 * - after the build, on a build that isn't indexable, an `X-Robots-Tag` header for every address in `_headers`, so
 *   files with no robots tag of their own, and the Markdown twins, stay out of search too;
 * - with a Weglot key, the hosts the language menu needs, in the policy;
 * - then hashes of every inline script in `_headers`, so the policy drops `'unsafe-inline'` for scripts.
 *
 * When the hashes can't replace `'unsafe-inline'`, or the build has no `_headers` at all, the build warns. A production
 * build on Netlify (`CONTEXT` is `production`) stops instead, so the site never goes live with a weaker policy, and
 * the one that is live stays as it is.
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
        else logger.info("Indexing is off: robots.txt turns every crawler away, every page says noindex and _headers sends X-Robots-Tag with every file.");
      },
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const headersPath = join(root, "_headers");
        const refuse = (problem: string) => {
          if (process.env.CONTEXT === "production") throw new Error(`${problem} A production build stops here, so the live site keeps its policy.`);
          logger.warn(problem);
        };
        const source = await readFile(headersPath, "utf8").catch(() => null);
        if (source === null) return refuse("No _headers in the build, so it sends no security headers and its scripts were not hashed.");

        // A build that isn't indexable says so with every file, not only in each page's robots tag.
        const policed = process.env.PUBLIC_WEGLOT_API_KEY ? withWeglot(source) : source;
        const headers = indexingStatus().enabled ? policed : withSiteHeader(policed, "X-Robots-Tag", CLOSED_ROBOTS);
        const hashed = hashedHeaders(headers, builtPages(root));
        await writeFile(headersPath, "problem" in hashed ? headers : hashed.headers);
        if ("problem" in hashed) return refuse(`script-src keeps 'unsafe-inline' in _headers: ${hashed.problem}`);
        logger.info(`script-src lists ${hashed.hashes} inline script hashes in _headers, in place of 'unsafe-inline'.`);
      },
    },
  };
}
