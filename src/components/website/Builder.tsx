import { useCallback, useEffect, useId, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRightIcon, ArrowUpIcon, PlusIcon, SparklesIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { BuilderChart } from "@/components/website/BuilderChart";
import { KIND_NAME } from "@/lib/ask/change";
import { withFile } from "@/lib/ask/file";
import { reply } from "@/lib/ask/reply";
import type { Chart, ExampleEntry, Reply } from "@/lib/ask/types";
import type { ChartMode } from "@/lib/skins";
import { BUILDER } from "@/lib/website/builder";

/** One message, its answer, and the chart that stood there after it. */
interface Turn {
  ask: string;
  answer: Reply;
  chart: Chart | null;
}

/**
 * The AI Builder. It opens as one question in the middle of the page. Once there is an answer, the conversation moves
 * to the side and the chart takes the room. Home and the AI page send their first request in the part of the address
 * after the #, which browsers keep to themselves.
 */
export function Builder({ examples }: { examples: readonly ExampleEntry[] }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  /** The turn whose chart is on screen, when the reader went back to an earlier one. */
  const [picked, setPicked] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLOListElement>(null);
  const hint = useId();

  const at = picked ?? turns.length - 1;
  const chart = turns[at]?.chart ?? null;

  const send = useCallback(
    (message: string) => {
      const ask = message.trim();
      if (!ask) return;
      setDraft("");
      setProblem("");
      setPicked(null);
      setTurns((all) => {
        const on = picked ?? all.length - 1;
        const now = all[on]?.chart ?? null;
        const before = all.slice(0, on).findLast((turn) => turn.chart && turn.chart !== now)?.chart ?? null;
        const answer = reply(ask, { chart: now, before, examples });
        return [...all, { ask, answer, chart: answer.chart ?? now }];
      });
    },
    [examples, picked],
  );

  // The request in the address is read once, and then taken out of it, so a reload starts afresh.
  useEffect(() => {
    const read = () => {
      const asked = new URLSearchParams(window.location.hash.slice(1)).get("ask");
      if (!asked) return;
      history.replaceState(null, "", window.location.pathname + window.location.search);
      send(asked);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [send]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns.length]);

  const busy = turns.length > 0;
  /** An empty prompt sends its own example the first time. */
  const go = () => send(draft.trim() || busy ? draft : BUILDER.example);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    go();
    field.current?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    go();
  };
  const add = async (file?: File) => {
    if (!file) return;
    const added = await withFile(draft, file);
    setProblem("problem" in added ? added.problem : "");
    if ("text" in added) setDraft(added.text);
    field.current?.focus();
  };
  const onDrop = (e: DragEvent) => {
    setOver(false);
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    void add(e.dataTransfer.files[0]);
  };
  const onDragOver = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setOver(true);
  };
  const restart = () => {
    setTurns([]);
    setPicked(null);
    field.current?.focus();
  };
  const setMode = (mode: ChartMode) => setTurns((all) => all.map((turn, i) => (i === at && turn.chart ? { ...turn, chart: { ...turn.chart, mode } } : turn)));

  const chips = busy ? turns.at(-1)!.answer.next : BUILDER.tries;

  return (
    <div className="web-build" data-busy={busy || undefined} data-chart={chart ? "" : undefined}>
      <div className="web-build-talk">
        {busy ? (
          <div key="head" className="web-build-bar">
            <h1 id="title">AI Builder</h1>
            <button type="button" className="web-chip" onClick={restart}>
              <PlusIcon size={16} />
              New chart
            </button>
          </div>
        ) : (
          <div key="head" className="text-center">
            <h1 id="title" className="web-title-hero">
              What should we chart?
            </h1>
            <p className="web-lead mx-auto">Describe it, or paste your data. Nothing you type leaves your browser.</p>
          </div>
        )}

        {busy && (
          <ol key="log" ref={log} className="web-build-log" role="log" aria-label="Conversation" tabIndex={0}>
            {turns.map(({ ask, answer }, i) => (
              <li key={i}>
                <p className="web-build-ask">{ask.length > 280 ? `${ask.slice(0, 280)}…` : ask}</p>
                <div className="web-build-answer">
                  <p>{answer.text}</p>
                  {answer.link && (
                    <Link href={answer.link.href} className="web-more" target="_blank" rel="noopener">
                      {answer.link.label}
                      <ArrowRightIcon size={16} />
                      <span className="sr-only">(opens in a new tab)</span>
                    </Link>
                  )}
                  {answer.chart && turns.length > 1 && (
                    <button type="button" className="web-build-pick" aria-pressed={i === latestWithChart(turns, at)} onClick={() => setPicked(i)}>
                      {answer.chart.title}
                      {answer.chart.from === "table" && <span>{KIND_NAME[answer.chart.kind]}</span>}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

        <form key="form" className="web-ask" data-over={over ? "" : undefined} onSubmit={submit} onDragOver={onDragOver} onDragLeave={() => setOver(false)} onDrop={onDrop}>
          <textarea
            ref={field}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            aria-label={busy ? "Ask for a change, or paste new data" : "Describe a chart or paste your data"}
            aria-describedby={hint}
            placeholder={busy ? "Ask for a change" : BUILDER.example}
            enterKeyHint="send"
            autoComplete="off"
          />
          {busy ? (
            <button type="submit" className="web-send" aria-label="Send">
              <ArrowUpIcon size={22} />
            </button>
          ) : (
            <button type="submit" className="web-build-go">
              Build my chart <SparklesIcon size={19} />
            </button>
          )}
        </form>
        <span id={hint} className="sr-only">
          Enter sends. Shift and Enter start a new line.
        </span>
        <p key="problem" className="web-ask-problem" role="alert">
          {problem}
        </p>
        {chips.length > 0 && (
          <ul key="chips" className="web-chips web-tries" aria-label={busy ? "What to ask next" : "Examples to try"}>
            {chips.map((ask) => (
              <li key={ask}>
                <button type="button" className="web-chip" onClick={() => send(ask)}>
                  {ask}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {chart && <BuilderChart chart={chart} onMode={setMode} />}
    </div>
  );
}

/** The turn that made the chart standing after turn `at`. */
const latestWithChart = (turns: readonly Turn[], at: number) => turns.slice(0, at + 1).findLastIndex((turn) => turn.answer.chart);
