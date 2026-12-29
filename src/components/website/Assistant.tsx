import { useEffect, useMemo, useRef, useState } from "react";
import { CodeBlock } from "@/components/CodeBlock";
import { FusionChart } from "@/components/charts/FusionChart";
import { CheckIcon, CopyIcon, SparklesIcon } from "@/components/Icon";
import type { CodeFile, Framework } from "@/lib/chart-export";
import { copyText } from "@/lib/clipboard";
import { prefersReducedMotion } from "@/lib/realtime";
import type { Ask } from "@/lib/website/types";
import "./assistant.css";

/** What an answer opens on, and the code FusionDev AI writes for it. */
const VIEWS: readonly { label: string; framework?: Framework }[] = [
  { label: "Chart" },
  { label: "React", framework: "react" },
  { label: "TypeScript", framework: "typescript" },
  { label: "Angular", framework: "angular" },
  { label: "HTML", framework: "html" },
];

/** Milliseconds between two letters of a question, and between the question and its answer. */
const LETTER = 22;
const THINKS = 700;

/**
 * A chat with FusionDev AI. The first question stands there with its answer. Picking another types it out, and its
 * chart draws. The charts are demos from the catalog, with the code their own pages give.
 */
export function Assistant({ asks }: { asks: readonly Ask[] }) {
  const [at, setAt] = useState(0);
  /** Letters of the question typed so far. */
  const [typed, setTyped] = useState(asks[0].ask.length);
  const [answered, setAnswered] = useState(true);
  const [view, setView] = useState(0);
  const { ask, answer, slug, changes } = asks[at];
  const question = useRef<HTMLParagraphElement>(null);
  // The answer and the title say what the axes are, and the window is small.
  const small = useMemo(() => ({ chart: { xAxisName: "", yAxisName: "", ...changes?.chart } }), [changes]);

  useEffect(() => {
    if (answered) return;
    const wait = typed < ask.length ? setTimeout(() => setTyped(typed + 1), LETTER) : setTimeout(() => setAnswered(true), THINKS);
    return () => clearTimeout(wait);
  }, [answered, typed, ask]);

  const pick = (i: number) => {
    const still = prefersReducedMotion();
    setAt(i);
    setView(0);
    setTyped(still ? asks[i].ask.length : 0);
    setAnswered(still);
    // The button that was used gives way to the question it asked before, so the focus goes on to the new question.
    question.current!.focus({ preventScroll: true });
  };

  return (
    <div className="web-chat">
      <div className="web-chat-bar">
        <SparklesIcon size={18} />
        <strong>FusionDev AI</strong>
        <span>Beta</span>
      </div>
      <div className="web-chat-body">
        <p className="web-chat-ask" ref={question} tabIndex={-1}>
          <span className="sr-only">{ask}</span>
          <span aria-hidden="true">
            {ask.slice(0, typed)}
            <i>{ask.slice(typed)}</i>
          </span>
        </p>
        <div className="web-chat-answer" data-on={answered ? "" : undefined} aria-live="polite">
          {answered ? (
            <p>{answer}</p>
          ) : (
            <p className="web-chat-dots" data-thinks={typed >= ask.length ? "" : undefined}>
              <span className="sr-only">Drawing the chart</span>
              <i />
              <i />
              <i />
            </p>
          )}
          <div className="web-chat-card">
            <div className="web-chat-views" role="group" aria-label="What to show">
              {VIEWS.map(({ label }, i) => (
                <button key={label} type="button" aria-pressed={i === view} disabled={!answered} onClick={() => setView(i)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="web-chat-view">
              {answered && (
                <>
                  <div className="web-chat-chart" hidden={view > 0}>
                    <FusionChart key={slug} slug={slug} mode="light" changes={small} />
                  </div>
                  {VIEWS[view].framework && <Code slug={slug} framework={VIEWS[view].framework} />}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="web-chat-asks" role="group" aria-label="Questions to try">
        {asks.map(
          (one, i) =>
            i !== at && (
              <button key={one.slug} type="button" onClick={() => pick(i)}>
                {one.ask}
              </button>
            ),
        )}
      </div>
    </div>
  );
}

/** The first file of a demo's code. The code writer is large, so it loads only here. */
function Code({ slug, framework }: { slug: string; framework: Framework }) {
  const [file, setFile] = useState<CodeFile | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let gone = false;
    void import("@/lib/chart-export").then(({ codeFiles }) => gone || setFile(codeFiles(slug, "light", framework)[0]));
    return () => {
      gone = true;
    };
  }, [slug, framework]);
  const copy = async () => {
    if (!file || !(await copyText(file.code))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="web-chat-code" data-theme="dark">
      <pre tabIndex={0} role="group" aria-label={file?.name ?? "Code"}>{file && <CodeBlock code={file.code} file={file.name} />}</pre>
      <button type="button" onClick={copy}>
        {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
