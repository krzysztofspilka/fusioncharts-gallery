import type { APIRoute } from "astro";
import { feedResponse } from "@/lib/edge/connector-feed";

/**
 * The sample feed that the "Polling an address" page's chart asks for readings. The dev server answers with the current
 * time on every request. A static build writes one answer, which a host serves as a file; on Netlify the edge function
 * in netlify/edge-functions/connector-feed.ts answers live at the same address.
 */
export const GET: APIRoute = () => feedResponse(Date.now());
