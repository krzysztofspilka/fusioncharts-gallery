import type { APIRoute } from "astro";
import { REDIRECTS, type Redirect } from "@/lib/redirects";

/**
 * Netlify's `_redirects` file: a real 301 for every old address in `lib/redirects`. The small page that
 * `pages/[...legacy].astro` writes at some of them stays in the build for other hosts, so every rule is forced
 * (`301!`): Netlify would otherwise serve that page, since a file exists at the address.
 *
 * Netlify reads an address with and without a slash at its end as the same one, so a rule names it without. A rule for
 * a whole folder ends in "/*". The first rule that matches wins, so all of these go to the end of the file, whichever
 * list they came from.
 *
 * Netlify passes the query on to the new address by itself, and a browser keeps the #fragment. A rule that matches a
 * query parameter, as /maps?map=asia does, comes before the plain rule for the same address, since the first rule that
 * matches wins. It matches only when that parameter is the only one; other queries take the plain rule.
 * `astro.config.ts` serves this module as /_redirects, which Netlify reads and never shows.
 */
export function netlifyRedirects(redirects: readonly Redirect[], base = "/"): string {
  const root = base.replace(/\/+$/, "");
  /** A page of this site under its base path. A full address on another site stays as it is. */
  const at = (path: string) => (path.startsWith("/") ? `${root}${path}` : path);
  const withParam = (path: string, param: string) => `${at(path)}${path.includes("?") ? "&" : "?"}${param}=:value`;
  const isFolder = ({ from }: Redirect) => from.endsWith("/*");
  // The longest folder first, so a folder inside another one keeps its own rule.
  const ordered = [...redirects.filter((rule) => !isFolder(rule)), ...redirects.filter(isFolder).sort((a, b) => b.from.length - a.from.length)];
  const lines = ordered.flatMap(({ from, to, withQuery }) => [
    ...(withQuery ? [`${at(from)}  ${withQuery.param}=:value  ${withParam(withQuery.to, withQuery.param)}  301!`] : []),
    `${at(from)}  ${at(to)}  301!`,
  ]);
  return ["# Old addresses, from src/lib/redirects.ts. Written by the build: edit that file, not this one.", ...lines, ""].join("\n");
}

/** @public Astro calls it: astro.config.ts injects this module as the /_redirects route. */
export const GET: APIRoute = () =>
  new Response(netlifyRedirects(REDIRECTS, import.meta.env.BASE_URL), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
