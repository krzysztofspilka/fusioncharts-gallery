"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import { KindTag, type AnswerKind } from "./KindTag";
import { EXAMPLES, FUNCTIONS, type DecisionExample, type ExampleEntry } from "./library";
import { giveFocusBack, loadExample, loadLensKit, mountExample, type Mounted } from "./sdk";

/** The decisions on the stage when the page opens: charts an app already draws, one from each of five functions. */
export const HERO = [
  "parks-budget-against-actual",
  "q3-quota-attainment-by-rep",
  "cases-on-hand-by-storage-class",
  "sla-resolution-rate-by-month",
  "claims-attrition-by-quarter",
];

const SCOPE = "lens-stage";

/**
 * Wide, Lens docks the chat beside the chart, inside the chart's own box. Narrow, there is no room for it
 * there, so the chat goes into an element of the page under the chart (ui.chat.target).
 */
const WIDE = "(min-width: 1024px)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const isWide = () => window.matchMedia(WIDE).matches;

const findExample = (id: string) => EXAMPLES.find((entry) => entry.id === id) ?? EXAMPLES[0];
const functionName = (entry: ExampleEntry) => FUNCTIONS.find((f) => f.id === entry.fn)?.name ?? entry.fn;
/** "Budget manager, Parks and Recreation" is "Budget manager" on a tab. */
const shortRole = (role: string) => role.split(",")[0];

interface Question {
  text: string;
  kind: AnswerKind;
}

/** Two checks and, where the example has one, a statistic or an estimate; otherwise three checks. */
function questionsOf(example: DecisionExample): Question[] {
  const extra = example.estimates?.[0];
  const checks = example.checks.slice(0, extra ? 2 : 3).map((check) => ({ text: check.question, kind: "checked" as const }));
  return extra ? [...checks, { text: extra.question, kind: extra.kind }] : checks;
}

export function LensStage({ activeId, onSelect }: { activeId: string; onSelect: (id: string) => void }) {
  const { mode } = useTheme();
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
  const slot = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const live = useRef<Mounted | null>(null);
  const asked = useRef(false);
  const modeRef = useRef(mode);
  const [shown, setShown] = useState<{ id: string; example: DecisionExample } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const entry = findExample(activeId);
  const tabs = HERO.includes(entry.id) ? HERO.map(findExample) : [...HERO.map(findExample), entry];
  const example = shown?.id === entry.id ? shown.example : null;
  const loading = !example && failed !== entry.id;

  // The theme changes the chart's colours in place, so the conversation stays. Lens follows the page by itself.
  useEffect(() => {
    modeRef.current = mode;
    live.current?.restyle(mode);
  }, [mode]);

  useEffect(() => {
    let cancelled = false;
    let mounted: Mounted | null = null;
    let lens: { destroy(): void } | null = null;
    let observer: IntersectionObserver | null = null;
    asked.current = false;
    Promise.all([loadLensKit(), loadExample(entry)])
      .then(([kit, loaded]) => {
        if (cancelled || !slot.current || !chat.current) return;
        const installation = kit.FusionLens.init(kit.FusionCharts, {
          attach: "manual",
          scope: `#${SCOPE}`,
          ui: { chat: wide ? { position: "right", width: 340, open: true } : { target: chat.current, open: true } },
        });
        lens = installation;
        const current = mountExample(installation, kit.FusionCharts, loaded, slot.current, modeRef.current);
        mounted = current;
        live.current = current;
        setShown({ id: loaded.id, example: loaded });
        // Lead with an answer once the chat is in sight, unless the visitor has asked already. Asked any
        // earlier, the chat would bring its answer into view and move the page.
        const first = loaded.checks[0]?.question;
        const watched = wide ? slot.current : chat.current;
        current.ready.then(() => {
          if (cancelled || !first) return;
          observer = new IntersectionObserver(
            (entries) => {
              if (!entries.some((item) => item.isIntersecting)) return;
              observer?.disconnect();
              if (cancelled || asked.current) return;
              const before = document.activeElement;
              current.view.chat(first);
              giveFocusBack(before);
            },
            { threshold: 0.9 },
          );
          observer.observe(watched);
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(entry.id);
      });
    return () => {
      cancelled = true;
      observer?.disconnect();
      live.current = null;
      mounted?.destroy();
      lens?.destroy();
    };
    // entry is found again from activeId on every render; the stage is rebuilt only when the example or the layout changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id, wide]);

  const ask = (question: string, control: HTMLElement) => {
    const mounted = live.current;
    if (!mounted) return;
    asked.current = true;
    mounted.ready.then(() => {
      if (live.current !== mounted) return;
      mounted.view.chat(question);
      giveFocusBack(control);
    });
  };

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((tab) => tab.id === entry.id);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    onSelect(next.id);
    document.getElementById(`lens-tab-${next.id}`)?.focus();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div
        role="tablist"
        aria-label="Who is deciding"
        onKeyDown={onTabKey}
        className="flex gap-1 overflow-x-auto border-b border-line px-2 pt-2 [scrollbar-width:none]"
      >
        {tabs.map((tab) => {
          const selected = tab.id === entry.id;
          return (
            <button
              key={tab.id}
              id={`lens-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="lens-stage-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(tab.id)}
              className={cn(
                "relative shrink-0 rounded-t-lg px-3 pb-2.5 pt-2 text-left transition",
                selected ? "text-ink" : "text-muted hover:bg-surface2 hover:text-ink",
              )}
            >
              <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-dim">{functionName(tab)}</span>
              <span className="block whitespace-nowrap text-sm font-medium">{shortRole(tab.role)}</span>
              {selected && <span aria-hidden="true" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>

      <div id="lens-stage-panel" role="tabpanel" aria-labelledby={`lens-tab-${entry.id}`} tabIndex={-1} className="p-4 outline-none sm:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
          <span>{functionName(entry)}</span>
          <span aria-hidden="true" className="h-3 w-px bg-line-strong" />
          <span>{entry.industry}</span>
        </div>
        <h3 className="mt-2 text-base font-semibold text-ink">{entry.role}</h3>
        <p className="mt-1 max-w-3xl text-pretty text-sm leading-6 text-muted">
          {example ? example.decision : <span className="inline-block h-4 w-2/3 animate-pulse rounded bg-surface2 align-middle" />}
        </p>

        <div role="group" aria-label="Ask in the chat" className="mt-4 flex min-h-9 flex-wrap gap-2">
          {example &&
            questionsOf(example).map((question) => (
              <button
                key={question.text}
                type="button"
                onClick={(event) => ask(question.text, event.currentTarget)}
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface2 py-1.5 pl-2 pr-3 text-left text-[13px] leading-5 text-ink transition hover:border-brand/60"
              >
                <KindTag kind={question.kind} />
                <span className="min-w-0">{question.text}</span>
              </button>
            ))}
        </div>

        <div id={SCOPE} className="mt-4">
          <div className="relative min-h-[360px] min-w-0 lg:min-h-[480px]">
            <div ref={slot} />
            {loading && <div aria-hidden="true" className="absolute inset-0 animate-pulse rounded-lg bg-surface2" />}
            {failed === entry.id && (
              <p className="absolute inset-0 grid place-items-center rounded-lg border border-line text-sm text-muted">This example did not load. Reload the page to try again.</p>
            )}
          </div>
          {/* A fixed height: Lens fills the element and scrolls the conversation inside it. */}
          <div ref={chat} className="peer mt-4 h-[min(70vh,520px)] empty:hidden lg:hidden" />
          <div className={cn("mt-4 hidden rounded-xl border border-dashed border-line p-4 text-center lg:peer-empty:hidden", example && "peer-empty:block")}>
            <button
              type="button"
              onClick={(event) => {
                live.current?.view.chat();
                giveFocusBack(event.currentTarget);
              }}
              className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-surface2"
            >
              Open the chat
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-dim">No AI service is connected here, so the chat answers locally in your browser.</p>
      </div>
    </div>
  );
}
