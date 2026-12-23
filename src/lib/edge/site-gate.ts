/**
 * The password check behind the Netlify edge function `netlify/edge-functions/site-gate.ts`. It is plain TypeScript
 * with no imports, using only Web APIs that Deno, Netlify's edge runtime, and Node share, so the edge function can
 * import it and Vitest can test it.
 *
 * The gate uses HTTP Basic auth: any user name, and the password must match `SITE_PASSWORD`, set in Netlify's
 * environment. The repository holds nothing about the password, not even a digest: it is public, and a short
 * password's digest can be reversed in moments. Without `SITE_PASSWORD` the gate lets nobody in.
 */

/** The name the browser's sign-in prompt shows. */
export const GATE_REALM = "FusionCharts demo";

const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

/** The SHA-256 of a text, as lower-case hex. */
export async function sha256Hex(text: string): Promise<string> {
  return [...(await sha256(bytesOf(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two digests in time that doesn't depend on where they differ. Both are 32 bytes, so lengths never leak. */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/**
 * The password from an `Authorization: Basic …` header, or null when the header is missing or malformed. The user
 * name is ignored. The credentials are read as UTF-8, as the gate's `charset="UTF-8"` asks browsers to send them.
 */
export function basicPassword(header: string | null): string | null {
  const match = header?.match(/^\s*Basic\s+([A-Za-z0-9+/=]+)\s*$/i);
  if (!match) return null;
  let decoded: string;
  try {
    const binary = atob(match[1]);
    decoded = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
  const colon = decoded.indexOf(":");
  return colon === -1 ? null : decoded.slice(colon + 1);
}

/**
 * True when the request's Basic credentials carry `password`, the site's `SITE_PASSWORD`. Without one the gate fails
 * closed: nobody gets in. The comparison is between two SHA-256 digests in constant time, so neither the password's
 * length nor its content leaks through timing.
 */
export async function isAuthorised(header: string | null, password: string | undefined): Promise<boolean> {
  if (!password) return false;
  const given = basicPassword(header);
  if (given === null) return false;
  return constantTimeEqual(await sha256(bytesOf(given)), await sha256(bytesOf(password)));
}

/** The answer to a request without the right password: 401, the Basic auth challenge and a short plain page. */
export function unauthorised(): Response {
  return new Response("This site is password protected. Sign in to see it.\n", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${GATE_REALM}", charset="UTF-8"`,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
