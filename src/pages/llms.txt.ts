import type { APIRoute } from "astro";
import { llmsTxt } from "@/lib/discovery/llms";
import { absoluteUrl } from "@/lib/discovery/pages";

/** /llms.txt, the llmstxt.org guide to the site for language models, built from the catalogs. See `lib/discovery/llms`. */
export const GET: APIRoute = ({ site }) => {
  const body = llmsTxt((path) => absoluteUrl(path, site!, import.meta.env.BASE_URL));
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
