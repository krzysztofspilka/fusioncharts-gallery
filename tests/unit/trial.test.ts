import { describe, expect, it, vi } from "vitest";
import { TRAP, TRIAL_ACTION, trialResponse } from "@/lib/edge/trial";
import { TRIAL_COUNTRIES } from "@/lib/website/trial-countries";

/** The free trial's sign-ups: what is passed on, what is turned away, and that none is lost. */

const SITE = "https://www.example.com";
const GOOD = { first_name: "Ada", email: "ada@example.com", country: "Poland", terms: "yes" };
const TO = "https://forms.example.com/trial";

const sent = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
  new Request(SITE + TRIAL_ACTION, { method: "POST", body: new URLSearchParams(fields), headers: { Origin: SITE, Accept: "application/json", ...headers } });
const sender = (status = 200) => vi.fn<typeof fetch>(async () => new Response(null, { status }));
const answer = (request: Request, send = sender(), to: string | undefined = TO) => trialResponse(request, { to, done: "/docs", otherForm: "https://forms.example.com/old", send });

describe("the free trial's sign-ups", () => {
  it("passes on the fields it knows, and nothing else", async () => {
    const send = sender();
    const response = await answer(sent({ ...GOOD, policy: "yes", utm_source: "news", card: "4111" }), send);
    expect(await response.json()).toEqual({ result: "ok" });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0]).toBe(TO);
    expect(Object.fromEntries(send.mock.calls[0][1]!.body as URLSearchParams)).toEqual({ ...GOOD, policy: "yes", utm_source: "news" });
  });

  it.each([
    ["no name", { first_name: " " }],
    ["a broken address", { email: "ada@example" }],
    ["no country", { country: "" }],
    ["the terms not accepted", { terms: "" }],
  ])("turns away a form with %s", async (_, change) => {
    const send = sender();
    const response = await answer(sent({ ...GOOD, ...change }), send);
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ result: "invalid" });
    expect(send).not.toHaveBeenCalled();
  });

  it("says so when there is nowhere to send a sign-up, or it isn't taken", async () => {
    for (const [send, to] of [[sender(), ""], [sender(), "http://forms.example.com"], [sender(500), TO], [vi.fn<typeof fetch>(async () => Promise.reject(new Error("offline"))), TO]] as const) {
      const response = await answer(sent(GOOD), send as ReturnType<typeof sender>, to);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ result: "unavailable" });
    }
  });

  it("answers a script that fills in the hidden field, and passes nothing on", async () => {
    const send = sender();
    expect((await answer(sent({ ...GOOD, [TRAP]: "x" }), send)).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it("takes the form from this site only, and only as a post", async () => {
    const send = sender();
    expect((await answer(sent(GOOD, { Origin: "https://elsewhere.example" }), send)).status).toBe(403);
    expect((await answer(new Request(SITE + TRIAL_ACTION), send)).status).toBe(405);
    expect(send).not.toHaveBeenCalled();
  });

  it("sends a browser without scripts on to a page", async () => {
    const page = { Accept: "text/html" };
    const done = await answer(sent(GOOD, page));
    expect([done.status, done.headers.get("location")]).toEqual([303, "/docs"]);
    expect((await answer(sent(GOOD, page), sender(500))).headers.get("location")).toBe("https://forms.example.com/old");
  });

  it("offers each country once", () => {
    expect(new Set(TRIAL_COUNTRIES).size).toBe(TRIAL_COUNTRIES.length);
  });
});
