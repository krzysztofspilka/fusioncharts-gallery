/**
 * Keeps the whole Netlify site behind a password while it is a test copy. Netlify's own password protection needs a
 * paid plan, so this edge function asks for it instead, with HTTP Basic auth: any user name, and the site's password.
 * A request with the right password passes through untouched. Any other gets 401 and the browser's sign-in prompt.
 *
 * It runs before every other edge function on every path, as declared in netlify.toml. `astro dev`, `astro preview`
 * and the Playwright suite never run it, since they run without Netlify.
 *
 * The password: set SITE_PASSWORD in Netlify's environment variables, with the Functions scope, and redeploy. Without
 * it the gate lets nobody in. The repository holds nothing about the password, since it is public.
 *
 * Making the site public: delete this file and its [[edge_functions]] entry in netlify.toml.
 */
import { isAuthorised, unauthorised } from "../../src/lib/edge/site-gate.ts";

/** Netlify's global in the edge runtime. Declared here, so the file needs no Netlify packages. */
declare const Netlify: { env: { get(name: string): string | undefined } };

export default async function siteGate(request: Request): Promise<Response | undefined> {
  const password = Netlify.env.get("SITE_PASSWORD") || undefined;
  if (await isAuthorised(request.headers.get("authorization"), password)) return undefined;
  return unauthorised();
}
