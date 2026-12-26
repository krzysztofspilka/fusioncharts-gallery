import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRightIcon } from "@/components/Icon";
import { withBase } from "@/lib/base-path";
import { TRAP, TRIAL_ACTION, type TrialResult } from "@/lib/edge/trial";
import { LINKS } from "@/lib/website/links";
import { TRIAL_COUNTRIES } from "@/lib/website/trial-countries";

/** The country the browser's language names, when the list has it. */
function guessCountry(): string {
  try {
    const region = new Intl.Locale(navigator.language).region;
    const name = region && new Intl.DisplayNames("en", { type: "region" }).of(region);
    return name && TRIAL_COUNTRIES.includes(name) ? name : "";
  } catch {
    return "";
  }
}

interface TrialFormProps {
  title: string;
  line?: string;
  /** Beside "No credit card", under the button. */
  note?: string;
  /** Once the details are sent: whether they were saved, or have to be confirmed on the sign-up page. */
  onDone: (name: string, saved: boolean) => void;
}

/** The free trial's sign-up. It also works as a plain form, before or without its script. */
export function TrialForm({ title, line, note, onDone }: TrialFormProps) {
  const [state, setState] = useState<"idle" | "sending" | "invalid">("idle");
  const country = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (country.current && !country.current.value) country.current.value = guessCountry();
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new URLSearchParams([...new FormData(e.currentTarget)].map(([name, value]) => [name, String(value)]));
    // Which campaign brought the visitor, as the address says.
    for (const [name, value] of new URLSearchParams(window.location.search)) if (name.startsWith("utm_")) form.set(name, value);
    setState("sending");
    let result: TrialResult = "unavailable";
    try {
      const answer = await fetch(withBase(TRIAL_ACTION), { method: "POST", body: form, headers: { Accept: "application/json" } });
      result = ((await answer.json()) as { result: TrialResult }).result;
    } catch {
      // No answer, or one that isn't ours: the start panel asks for one more step.
    }
    if (result === "invalid") setState("invalid");
    else onDone(form.get("first_name")!, result === "ok");
  };

  return (
    <form className="web-trial-side" method="post" action={withBase(TRIAL_ACTION)} onSubmit={submit} aria-labelledby="trial-form">
      <h2 id="trial-form">{title}</h2>
      {line && <p>{line}</p>}
      <label>
        First name
        <input name="first_name" autoComplete="given-name" maxLength={100} required />
      </label>
      <label>
        Work email
        <input name="email" type="email" autoComplete="email" maxLength={200} required />
      </label>
      <label>
        Country
        <select ref={country} name="country" autoComplete="country-name" defaultValue="" required>
          <option value="" disabled>
            Choose a country
          </option>
          {TRIAL_COUNTRIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="web-trial-trap" aria-hidden="true">
        Company site
        <input name={TRAP} tabIndex={-1} autoComplete="off" />
      </label>
      <label className="web-trial-tick">
        <input type="checkbox" name="terms" value="yes" required />
        <span>
          I agree to the{" "}
          <a href={LINKS.legal} target="_blank" rel="noopener">
            terms<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          and{" "}
          <a href={LINKS.privacy} target="_blank" rel="noopener">
            privacy policy<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </span>
      </label>
      <label className="web-trial-tick">
        <input type="checkbox" name="policy" value="yes" />
        <span>Email me tips and news. I can stop them any time.</span>
      </label>
      <button type="submit" className="web-button" disabled={state === "sending"}>
        {state === "sending" ? "Starting" : "Start my free trial"}
        <ArrowRightIcon size={18} />
      </button>
      <p className="web-trial-problem" role="alert">
        {state === "invalid" && "Something is missing. Check your email address and try again."}
      </p>
      <p className="web-trial-small">
        No credit card
        {note && <span>{note}</span>}
      </p>
    </form>
  );
}
