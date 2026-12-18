"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { EXAMPLES, type DecisionExample } from "./library";
import { giveFocusBack, loadExample, loadLensKit, mountExample, type Mounted } from "./sdk";
import { Section } from "./Section";

/** A real example whose limits include a cause, a what-if and a breakdown the rows cannot give. */
const LIMITS_ID = "churned-revenue-by-plan";
const SCOPE = "lens-limits";

type Limit = DecisionExample["limits"][number];

const LABELS = ["A cause", "A what-if", "A breakdown the data does not hold"] as const;

function labelOf(limit: Limit): (typeof LABELS)[number] {
  const question = limit.question.toLowerCase();
  if (/\bcause\b/.test(question)) return LABELS[0];
  if (/\bwould\b|\bif\b/.test(question)) return LABELS[1];
  return LABELS[2];
}

export function LensLimits() {
  const { mode } = useTheme();
  const section = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const live = useRef<Mounted | null>(null);
  const modeRef = useRef(mode);
  const [example, setExample] = useState<DecisionExample | null>(null);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);

  useEffect(() => {
    modeRef.current = mode;
    live.current?.restyle(mode);
  }, [mode]);

  // Nothing loads until the section comes near the screen.
  useEffect(() => {
    const node = section.current;
    const entry = EXAMPLES.find((item) => item.id === LIMITS_ID);
    if (!node || !entry) return;
    let cancelled = false;
    let mounted: Mounted | null = null;
    let lens: { destroy(): void } | null = null;
    const start = () => {
      Promise.all([loadLensKit(), loadExample(entry)])
        .then(([kit, loaded]) => {
          if (cancelled || !slot.current) return;
          const installation = kit.FusionLens.init(kit.FusionCharts, { attach: "manual", scope: `#${SCOPE}` });
          lens = installation;
          mounted = mountExample(installation, kit.FusionCharts, loaded, slot.current, modeRef.current);
          live.current = mounted;
          setExample(loaded);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((item) => item.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => {
      cancelled = true;
      observer.disconnect();
      live.current = null;
      mounted?.destroy();
      lens?.destroy();
    };
  }, []);

  // Asked in place: the answer, or the reason there is none, appears in the view under its toolbar.
  const ask = (question: string, control: HTMLElement) => {
    const mounted = live.current;
    if (!mounted) return;
    mounted.ready.then(() => {
      if (live.current !== mounted) return;
      mounted.view.ask(question);
      mounted.view.close();
      giveFocusBack(control);
      setAsked(question);
    });
  };

  const limits = example ? [...example.limits].sort((a, b) => LABELS.indexOf(labelOf(a)) - LABELS.indexOf(labelOf(b))) : [];

  return (
    <Section
      id="limits"
      title="What Lens will not answer"
      lead="Lens answers from the values it holds. When a question needs more, it says what is missing and answers only what the data supports."
    >
      <div ref={section} className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Ask these rows</p>
          {example ? (
            <p className="mt-2 text-sm leading-6 text-muted">
              <span className="font-medium text-ink">{example.role}</span>
              <span className="sr-only">: </span>
              <span className="block">{example.decision}</span>
            </p>
          ) : (
            <span className="mt-2 block h-12 animate-pulse rounded-lg bg-surface2" />
          )}
          <ul className="mt-4 space-y-3">
            {limits.map((limit) => (
              <li key={limit.question} className="rounded-xl border border-line bg-surface p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">{labelOf(limit)}</p>
                <button
                  type="button"
                  onClick={(event) => ask(limit.question, event.currentTarget)}
                  aria-pressed={asked === limit.question}
                  className="group mt-2 flex w-full items-start justify-between gap-3 rounded-lg border border-line bg-surface2 px-3 py-2 text-left text-sm font-medium text-ink transition hover:border-brand/60 aria-pressed:border-brand/60"
                >
                  <span>{limit.question}</span>
                  <span className="shrink-0 text-xs font-medium text-dim group-hover:text-brand2 group-aria-pressed:text-brand2">
                    {asked === limit.question ? "Asked" : "Ask"}
                  </span>
                </button>
                <p className="mt-2 text-pretty text-[13px] leading-5 text-muted">{limit.why}</p>
              </li>
            ))}
          </ul>
        </div>
        <div id={SCOPE} className="relative min-h-[420px] min-w-0">
          <div ref={slot} />
          {!example && !failed && <div aria-hidden="true" className="absolute inset-0 animate-pulse rounded-xl bg-surface2" />}
          {failed && <p className="absolute inset-0 grid place-items-center text-sm text-muted">This example did not load. Reload the page to try again.</p>}
        </div>
      </div>
    </Section>
  );
}
