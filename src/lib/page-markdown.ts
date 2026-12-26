import { ROUTES } from "@/lib/routes";

/** A copy of the site on somebody's own computer, which no assistant can reach. */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test|local)$/;

/**
 * The address of this page's Markdown, which holds its example with all the code and data. An assistant can open it.
 * The Map explorer has one for the whole explorer only, not for the map on screen.
 */
export function pageMarkdown(): string | null {
  if (typeof document === "undefined") return null;
  const address = document.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]')?.href;
  if (!address) return null;
  const { hostname, pathname } = new URL(address);
  return LOCAL.test(hostname) || pathname.endsWith(`${ROUTES.allMaps}.md`) ? null : address;
}
