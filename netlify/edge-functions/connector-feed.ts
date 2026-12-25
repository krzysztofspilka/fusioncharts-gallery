/**
 * The sample feed of the Connectors page "Polling an address", live on Netlify. The static build holds one answer at
 * this address; this function answers each request with the reading for the current time instead, never cached. The
 * logic lives in src/lib/edge/connector-feed.ts, with its tests.
 *
 * Declared inline below. If it ever fails, Netlify skips it and serves the file the build wrote, so the page's chart
 * still gets an answer and draws a flat line.
 */
import { feedResponse } from "../../src/lib/edge/connector-feed.ts";

export default function connectorFeed(request: Request): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return undefined;
  return feedResponse(Date.now(), request.method);
}

export const config = {
  // The same address as FEED_PATH, written out so Netlify can read it without running the import.
  path: "/connectors/feed.txt",
  onError: "bypass",
};
