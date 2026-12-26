import type { APIRoute, GetStaticPaths } from "astro";
import { LIBRARY_NAMES, libraryCode } from "@/lib/integrations/live-library";

/**
 * FusionCharts for the demos under /integrations/live. Every demo loads these same addresses, so a reader who opens a
 * second one has the library already.
 */
export const getStaticPaths = (() => LIBRARY_NAMES.map((file) => ({ params: { file } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => new Response(libraryCode(params.file ?? ""), { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
