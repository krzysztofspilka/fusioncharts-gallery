/**
 * The sample feed a real-time chart polls on the data source page "Polling an address", at /data-sources/feed.txt. Plain
 * TypeScript with no imports, so the Astro endpoint, the Netlify edge function and Vitest share it.
 *
 * The readings are sample data: two smooth waves worked out from the clock, so every server gives the same answer at
 * the same moment and nothing is stored. The dev server and the edge function answer with the current time. A static
 * build holds one answer, written when the site was built, and a chart that polls it draws a flat line.
 */

/** The address of the feed, without the site's base path. */
export const FEED_PATH = "/data-sources/feed.txt";

export const FEED_CONTENT_TYPE = "text/plain; charset=utf-8";

/** The feed's two readings, in order, as the chart's two series name them. */
export const FEED_SERIES = ["Sensor A", "Sensor B"] as const;

/** A wave around `mean` that swings by `swing` once every `period` seconds, starting `shift` radians in. */
const wave = (seconds: number, mean: number, swing: number, period: number, shift = 0): number => mean + swing * Math.sin((2 * Math.PI * seconds) / period + shift);

/** The two readings at a moment, each a slow wave with a quicker ripple on it, to one decimal place. */
export function feedValues(now: number): [number, number] {
  const s = now / 1000;
  const a = wave(s, 60, 14, 48) + wave(s, 0, 4, 11);
  const b = wave(s, 42, 10, 36, 1.3) + wave(s, 0, 3, 7);
  return [Math.round(a * 10) / 10, Math.round(b * 10) / 10];
}

/**
 * One answer of the feed, in the format a FusionCharts real-time chart reads: the time in UTC as the label, then one
 * value per series with a bar between them, such as `&label=10:42:05&value=61.3|44.8`.
 */
export function feedReading(now: number): string {
  const time = new Date(now).toISOString().slice(11, 19);
  return `&label=${time}&value=${feedValues(now).join("|")}`;
}

/**
 * The feed's answer for the moment `now`. It is never cached, and search engines leave it out. A host's own header
 * rules, such as `public/_headers` on Netlify, don't reach an answer an edge function builds, so the one that stops a
 * browser guessing another type from the text is set here as well.
 */
export function feedResponse(now: number, method = "GET"): Response {
  return new Response(method === "HEAD" ? null : feedReading(now), {
    headers: { "Content-Type": FEED_CONTENT_TYPE, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" },
  });
}
