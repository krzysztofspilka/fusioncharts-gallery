/**
 * Whether search engines and AI crawlers may read the site, from `SITE_INDEXING` at build time. Only "on" opens it:
 * robots.txt then allows every crawler and points to the sitemap and llms.txt, and pages drop their noindex tag. Any
 * other value, or none, keeps the whole site out, as a test copy should be. Netlify sets it in netlify.toml.
 */
export function indexingEnabled(value: string | undefined = process.env.SITE_INDEXING): boolean {
  return value?.trim().toLowerCase() === "on";
}
