/**
 * Takes the sign-ups of the free trial page and passes them on to the address in TRIAL_FORM_URL, set in Netlify's
 * environment variables. The logic lives in src/lib/edge/trial.ts, with its tests.
 *
 * Declared inline below. If it ever fails, the page sends the visitor to the sign-up form on fusioncharts.com.
 */
import { trialResponse } from "../../src/lib/edge/trial.ts";

declare const Netlify: { env: { get(name: string): string | undefined } };

export default function trial(request: Request): Promise<Response> {
  return trialResponse(request, {
    to: Netlify.env.get("TRIAL_FORM_URL"),
    // The same addresses as docHref("getting-started", "quick-start") and TRIAL_URL, written out as they can't be imported here.
    done: "/docs/getting-started/quick-start",
    otherForm: "https://resources.fusioncharts.com/download-14-days-trial/",
  });
}

export const config = {
  // The same address as TRIAL_ACTION, written out so Netlify can read it without running the import.
  path: "/free-trial/start",
};
