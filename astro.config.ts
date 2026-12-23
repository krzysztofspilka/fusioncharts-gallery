import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

/**
 * A fully static site: `pnpm build` writes plain files to `dist/` that any static host, GitHub Pages included, can serve.
 *
 * Two environment variables place the site without code changes:
 * - `SITE_URL` is the public origin, such as https://www.example.com. Absolute links, like the Open Graph image, use it.
 *   On Netlify it falls back to `URL`, the site's main address, which Netlify sets during every build.
 * - `SITE_BASE` is the sub-path the site lives under, such as /fusion for a GitHub Pages project site. It defaults to the root.
 */
export default defineConfig({
  site: process.env.SITE_URL ?? process.env.URL ?? "http://127.0.0.1:4321",
  base: process.env.SITE_BASE ?? "/",
  output: "static",
  // Addresses have no trailing slash, as on the Next.js site: /demos/charts is written to dist/demos/charts.html.
  trailingSlash: "never",
  build: { format: "file" },
  // Pages load as the pointer rests on a link, so moving between demos feels as quick as a single-page app.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
