import { createHash } from "node:crypto";

/**
 * The content security policy's list of inline scripts, worked out from the built pages. The theme script in every
 * page's head, the sidebar script, Astro's island loaders and the redirect pages' script all run inline. Rather than
 * allow every inline script with `'unsafe-inline'`, the build hashes each one it wrote, and `script-src` lists those
 * hashes, so a script injected into a page some other way never runs. `netlify-build.ts` calls this after the build.
 *
 * Inline styles stay allowed: FusionCharts draws its charts with them.
 *
 * `withSiteHeader`, at the end, is the build's other change to `_headers`: a header for every address.
 */

/** More distinct inline scripts than this means one changes from page to page, and the policy would grow too long. */
export const MAX_HASHES = 40;

/** Script types a browser runs, or reads under `script-src`. JSON-LD and other data blocks are neither. */
const EXECUTABLE = /^((text|application)\/(x-)?(javascript|ecmascript)(1\.[0-5])?|text\/(jscript|livescript)|module|importmap|speculationrules)$/;

/**
 * One token of HTML: a comment, a script or style element with its raw text, or any other start tag. Quoted attribute
 * values are read whole, so a `<script` inside one is never taken for a tag.
 */
const TOKEN =
  /<!--[\s\S]*?-->|<(script|style)\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/\1\s*>|<[a-z][^\s/>]*((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTRIBUTE = /([^\s"'>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;

function attributes(source: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, name, value = ""] of source.matchAll(ATTRIBUTE)) {
    const key = name.toLowerCase();
    if (!found.has(key)) found.set(key, value.replace(/^["']|["']$/g, ""));
  }
  return found;
}

interface InlineCode {
  /** The text of every inline script the browser runs, in page order. */
  scripts: string[];
  /** Event handler attributes, such as onload, which hashes can't allow without `'unsafe-hashes'`. */
  handlers: string[];
}

/** The inline code in a page of HTML. */
export function inlineCode(html: string): InlineCode {
  const scripts: string[] = [];
  const handlers: string[] = [];
  for (const [token, rawTextTag, rawTextAttributes, text, tagAttributes] of html.matchAll(TOKEN)) {
    if (token.startsWith("<!--")) continue;
    const attrs = attributes(rawTextAttributes ?? tagAttributes ?? "");
    for (const name of attrs.keys()) if (name.startsWith("on")) handlers.push(name);
    if (rawTextTag?.toLowerCase() !== "script" || attrs.has("src")) continue;
    const type = (attrs.get("type") ?? "").split(";")[0].trim().toLowerCase();
    if (type === "" || EXECUTABLE.test(type)) scripts.push(text);
  }
  return { scripts, handlers };
}

/** A CSP source for one inline script: the SHA-256 of its text, as the browser hashes it. */
export function cspHash(script: string): string {
  // Browsers read a page's line breaks as "\n" before they hash a script.
  const digest = createHash("sha256").update(script.replace(/\r\n?/g, "\n"), "utf8").digest("base64");
  return `'sha256-${digest}'`;
}

/**
 * A `_headers` file whose content security policies list these hashes in `script-src`, in place of `'unsafe-inline'`.
 * Throws when no policy has a `script-src`, so a changed file can't silently go out without one.
 */
export function withScriptHashes(headersFile: string, hashes: readonly string[]): string {
  let changed = 0;
  const lines = headersFile.split("\n").map((line) => {
    const match = /^(\s*Content-Security-Policy\s*:\s*)(.*)$/i.exec(line);
    if (!match) return line;
    const directives = match[2].split(";").map((directive) => {
      const [name, ...sources] = directive.trim().split(/\s+/);
      if (name?.toLowerCase() !== "script-src") return directive.trim();
      changed++;
      const kept = sources.filter((source) => source !== "'unsafe-inline'" && !hashes.includes(source));
      return [name, ...kept, ...hashes].join(" ");
    });
    return `${match[1]}${directives.filter(Boolean).join("; ")}`;
  });
  if (changed === 0) throw new Error("No Content-Security-Policy with a script-src directive was found in _headers.");
  return lines.join("\n");
}

/** What Weglot needs: its script, its project settings and its translation API. */
const WEGLOT_SOURCES: Record<string, string[]> = {
  "script-src": ["https://cdn.weglot.com/weglot.min.js"],
  "connect-src": ["https://cdn.weglot.com/projects-settings/", "https://api.weglot.com", "https://cdn-api-weglot.com"],
};

/** A `_headers` file whose policies also let the language menu reach Weglot. Only a build with a Weglot key needs it. */
export function withWeglot(headersFile: string): string {
  return headersFile.replace(/^(\s*Content-Security-Policy\s*:\s*)(.*)$/gim, (_line, name: string, policy: string) => {
    const directives = policy.split(";").map((directive) => {
      const trimmed = directive.trim();
      return [trimmed, ...(WEGLOT_SOURCES[trimmed.split(/\s+/)[0].toLowerCase()] ?? [])].join(" ");
    });
    return `${name}${directives.join("; ")}`;
  });
}

/** A page of the build: its path there, for the build log, and its HTML. */
interface BuiltPage {
  path: string;
  html: string;
}

/**
 * The `_headers` file for a build, with a hash of every inline script in `pages` in place of `'unsafe-inline'`, and
 * how many hashes that took. When the swap can't be made, `problem` says why, and the file would have to keep
 * `'unsafe-inline'`:
 * - a page has an inline event handler, such as `onload="..."`, which no hash allows;
 * - the pages hold more than `MAX_HASHES` different scripts;
 * - the file has no `script-src` to change.
 */
export function hashedHeaders(headersFile: string, pages: Iterable<BuiltPage>): { headers: string; hashes: number } | { problem: string } {
  const hashes = new Set<string>();
  const withHandlers: string[] = [];
  for (const { path, html } of pages) {
    const { scripts, handlers } = inlineCode(html);
    for (const script of scripts) hashes.add(cspHash(script));
    if (handlers.length) withHandlers.push(`${path} (${[...new Set(handlers)].join(", ")})`);
  }
  if (withHandlers.length) return { problem: `inline event handlers, which a hash can't allow, are in ${withHandlers.slice(0, 5).join("; ")}.` };
  if (hashes.size > MAX_HASHES) return { problem: `the pages hold ${hashes.size} different inline scripts. One probably differs from page to page.` };
  try {
    return { headers: withScriptHashes(headersFile, [...hashes].sort()), hashes: hashes.size };
  } catch (error) {
    return { problem: (error as Error).message };
  }
}

/**
 * A `_headers` file whose rule for every address, `/*`, also sends `name: value`. A header of that name already in
 * the rule is replaced, and a file without the rule gets one.
 */
export function withSiteHeader(headersFile: string, name: string, value: string): string {
  const header = `  ${name}: ${value}`;
  const lines = headersFile.split("\n");
  const rule = lines.findIndex((line) => line.trim() === "/*");
  if (rule === -1) return `${headersFile.replace(/\n*$/, "\n")}\n/*\n${header}\n`;
  // The rule's headers are the indented lines right under it.
  let end = rule + 1;
  while (end < lines.length && /^\s+\S/.test(lines[end])) end++;
  const same = lines.slice(rule + 1, end).findIndex((line) => line.trim().toLowerCase().startsWith(`${name.toLowerCase()}:`));
  if (same === -1) lines.splice(rule + 1, 0, header);
  else lines[rule + 1 + same] = header;
  return lines.join("\n");
}
