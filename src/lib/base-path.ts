/**
 * The sub-path the site is served under: empty at the root of a domain, or such as /fusion on a GitHub Pages project
 * site (`SITE_BASE` in astro.config.ts). Addresses in `lib/routes` leave it out, and links add it here.
 *
 * Only pages and components import this module. It reads `import.meta.env`, which the Playwright test runner lacks.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** A site address as the browser needs it. Addresses that don't start with "/", such as other sites, pass through. */
export function withBase(path: string): string {
  if (!path.startsWith("/")) return path;
  return path === "/" ? BASE || "/" : `${BASE}${path}`;
}

/** The site address of a page, from the path in the browser's address bar. */
export function withoutBase(pathname: string): string {
  const path = BASE && (pathname === BASE || pathname.startsWith(`${BASE}/`)) ? pathname.slice(BASE.length) : pathname;
  return path.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
}

/** Opens a page of this site. */
export function goTo(path: string): void {
  window.location.assign(withBase(path));
}
