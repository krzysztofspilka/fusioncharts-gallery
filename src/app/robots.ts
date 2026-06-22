import type { MetadataRoute } from "next";

/**
 * Private demo — block every crawler from every path. Pairs with the
 * `robots: { index: false, follow: false }` meta in the root layout.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
  };
}
