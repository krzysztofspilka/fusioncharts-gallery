import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon, ExternalIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { TrialForm } from "@/components/website/TrialForm";
import { ROUTES } from "@/lib/routes";
import { TRIAL_URL } from "@/lib/site";
import { TRIAL_SPLIT } from "@/lib/website/trial";

/** The left half of the second trial page: the sign-up, then where to go first. */
export function TrialSplit() {
  const [signedUp, setSignedUp] = useState<{ name: string; saved: boolean } | null>(null);
  if (!signedUp) return <TrialForm title={TRIAL_SPLIT.form} onDone={(name, saved) => setSignedUp({ name, saved })} />;
  return <Next {...signedUp} />;
}

function Next({ name, saved }: { name: string; saved: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className="web-trial-side" aria-labelledby="trial-next">
      <h2 id="trial-next" ref={heading} tabIndex={-1}>
        {saved ? `You're in, ${name}` : `Almost there, ${name}`}
      </h2>
      <p>{saved ? "Your 14 days start now. Where do you want to begin?" : "Confirm your details on our sign-up page to start the 14 days."}</p>
      {!saved && (
        <a className="web-button" href={TRIAL_URL} target="_blank" rel="noopener">
          Confirm my details
          <ExternalIcon size={15} />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
      <Link className={saved ? "web-button" : "web-button web-button-quiet"} href="/docs/getting-started/quick-start">
        Make my first chart
        <ArrowRightIcon size={18} />
      </Link>
      <Link className="web-button web-button-quiet" href={ROUTES.charts}>
        Look at the demos
      </Link>
    </section>
  );
}
