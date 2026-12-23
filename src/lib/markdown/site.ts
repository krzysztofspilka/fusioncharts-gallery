import { withBase } from "@/lib/base-path";
import { BUILD_DATE, type MarkdownSite } from "@/lib/markdown/format";

/**
 * The site a twin endpoint writes for: absolute addresses from Astro's `site` (SITE_URL) and the base path
 * (SITE_BASE). Only the `*.md.ts` endpoints import this, as it reads `import.meta.env` through `withBase`.
 */
export function markdownSite(site: URL | undefined): MarkdownSite {
  if (!site) throw new Error("Markdown twins need `site` in astro.config.ts for their absolute links");
  return { url: (path) => new URL(withBase(path), site).href, updated: BUILD_DATE };
}
