/**
 * Whether search engines and AI crawlers may read the site, decided at build time. All three must hold:
 * - `SITE_INDEXING` is "on". netlify.toml sets it for production builds only;
 * - `SITE_URL` is the site's public https origin, such as https://www.example.com, so canonical links and the sitemap
 *   name the real address and never a Netlify one;
 * - the build is not a Netlify deploy preview or branch deploy. Netlify names the kind of build in `CONTEXT`.
 * Open, robots.txt allows every crawler and points to the sitemap and llms.txt, and pages drop their noindex tag.
 * Otherwise the whole site stays out, as a test copy should.
 */
export interface IndexingEnv {
  SITE_INDEXING?: string;
  SITE_URL?: string;
  CONTEXT?: string;
}

interface IndexingStatus {
  enabled: boolean;
  /** Why the site stays closed although indexing was asked for, as a sentence for the build log. */
  problem: string | null;
}

const LOOPBACK = /^(localhost|.+\.localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1?\])$/i;

/** A Netlify address, such as my-site.netlify.app or a deploy preview's. It names the host, never the site's own domain. */
const NETLIFY_HOST = /(^|\.)netlify\.app$/i;

/**
 * True for an https origin on the site's own public host name: no path, query or fragment, never localhost and never a
 * Netlify address.
 */
export function isPublicOrigin(value: string | undefined): boolean {
  if (!value) return false;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    url.hostname.includes(".") &&
    !LOOPBACK.test(url.hostname) &&
    !NETLIFY_HOST.test(url.hostname) &&
    !url.username &&
    !url.password &&
    url.pathname === "/" &&
    !url.search &&
    !url.hash
  );
}

/** Whether this build may be indexed, and if indexing was asked for but refused, why. */
export function indexingStatus(env: IndexingEnv = process.env): IndexingStatus {
  if (env.SITE_INDEXING?.trim().toLowerCase() !== "on") return { enabled: false, problem: null };
  if (env.CONTEXT && env.CONTEXT !== "production") {
    return { enabled: false, problem: `SITE_INDEXING is on, but this is a Netlify ${env.CONTEXT} build. Only production builds are indexed.` };
  }
  if (!isPublicOrigin(env.SITE_URL)) {
    const value = env.SITE_URL ? `SITE_URL "${env.SITE_URL}" is not` : "SITE_URL is not set to";
    return {
      enabled: false,
      problem: `SITE_INDEXING is on, but ${value} the site's public https origin on its own domain, such as https://www.example.com. Every page says noindex until it is.`,
    };
  }
  return { enabled: true, problem: null };
}

/** True when this build may be indexed. `indexingStatus` has the rules. */
export function indexingEnabled(env: IndexingEnv = process.env): boolean {
  return indexingStatus(env).enabled;
}
