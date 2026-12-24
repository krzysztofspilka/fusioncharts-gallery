import { createHash } from "node:crypto";

/**
 * The content security policy's list of inline scripts, worked out from the built pages. The theme script in every
 * page's head, the sidebar script, Astro's island loaders and the redirect pages' script all run inline. Rather than
 * allow every inline script with `'unsafe-inline'`, the build hashes each one it wrote, and `script-src` lists those
 * hashes, so a script injected into a page some other way never runs. `netlify-build.ts` calls this after the build.
 *
 * Inline styles stay allowed: FusionCharts draws its charts with them.
 */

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
