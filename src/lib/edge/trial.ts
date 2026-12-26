/**
 * Sign-ups from the free trial page, behind `netlify/edge-functions/trial.ts`. Plain TypeScript with no imports, so the
 * edge function and Vitest share it.
 *
 * It takes the page's form, checks it, and passes it on to the address in TRIAL_FORM_URL, where the sales team's own
 * system takes over. Nothing is kept or logged here. Without that address, or when it doesn't answer, the page is told
 * so and sends the visitor to the sign-up form on fusioncharts.com, so no sign-up is lost.
 */
export const TRIAL_ACTION = "/free-trial/start";

/** The fields that are passed on, by the names the old form gave them. Anything else is dropped. */
const FIELDS = ["first_name", "email", "country", "terms", "policy", "utm_source", "utm_medium", "utm_campaign", "utm_term"] as const;
/** A field people don't see. Only a script fills it in. */
export const TRAP = "company_site";
const LONGEST = 200;
const PATIENCE = 8_000;

export type TrialResult = "ok" | "invalid" | "unavailable";
const STATUS: Record<TrialResult, number> = { ok: 200, invalid: 422, unavailable: 503 };

interface Options {
  /** Where sign-ups go. */
  to?: string;
  /** Where a browser without JavaScript goes next. */
  done: string;
  otherForm: string;
  send?: typeof fetch;
}

async function pass(form: URLSearchParams, to: string | undefined, send: typeof fetch): Promise<TrialResult> {
  if (!to || !to.startsWith("https://")) return "unavailable";
  try {
    const answer = await send(to, { method: "POST", body: form, redirect: "manual", signal: AbortSignal.timeout(PATIENCE) });
    return answer.status < 400 ? "ok" : "unavailable";
  } catch {
    return "unavailable";
  }
}

export async function trialResponse(request: Request, { to, done, otherForm, send = fetch }: Options): Promise<Response> {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  // Only this site's own page may send the form.
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403, headers });

  const sent = await request.formData().catch(() => new FormData());
  const read = (name: string) => String(sent.get(name) ?? "").trim().slice(0, LONGEST);
  const form = new URLSearchParams();
  for (const name of FIELDS) if (read(name)) form.set(name, read(name));

  let result: TrialResult;
  if (read(TRAP)) result = "ok";
  else if (!form.has("first_name") || !form.has("country") || !form.has("terms") || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(read("email"))) result = "invalid";
  else result = await pass(form, to, send);

  if (request.headers.get("accept")?.includes("application/json")) return Response.json({ result }, { status: STATUS[result], headers });
  return new Response(null, { status: 303, headers: { ...headers, Location: result === "ok" ? done : otherForm } });
}
