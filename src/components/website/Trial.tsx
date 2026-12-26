import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CheckIcon, CodeIcon, CopyIcon, ExternalIcon, EyeIcon } from "@/components/Icon";
import { MiniGlyph } from "@/components/MiniGlyph";
import { ChartCode, sourceOf } from "@/components/website/BuilderChart";
import { Looks } from "@/components/website/Looks";
import { TrialForm } from "@/components/website/TrialForm";
import { draw, type Drawn } from "@/lib/ask/draw";
import type { Drawing, Kind } from "@/lib/ask/types";
import { copyText } from "@/lib/clipboard";
import { useCodeFramework } from "@/lib/code-framework";
import { FRAMEWORKS } from "@/lib/frameworks";
import { TRIAL_URL } from "@/lib/site";
import { DATA_PALETTE } from "@/lib/skins";
import { LINKS } from "@/lib/website/links";
import { TRIAL_CHART, TRIAL_CHART_OWN, TRIAL_FORM_ID } from "@/lib/website/trial";

/**
 * The heart of the free trial page: a live chart to change, with the sign-up beside it. Once someone signs up, the
 * same chart waits there as code for their framework.
 */

const KINDS: { kind: Kind; label: string; glyph: string }[] = [
  { kind: "column", label: "Column", glyph: "column2d" },
  { kind: "bar", label: "Bar", glyph: "bar2d" },
  { kind: "doughnut", label: "Doughnut", glyph: "doughnut2d" },
  { kind: "pareto", label: "Pareto", glyph: "pareto2d" },
  { kind: "map", label: "Map", glyph: "maps/world" },
];
const SUNSET = ["#e0479e", "#ff7a59", "#f5a623", "#b04be0", "#ffb8dd", "#6a35e8"];
const OCEAN = ["#2f8cff", "#12b981", "#28d9c5", "#1b4fd8", "#7cc4ff", "#0f7a6c"];
const COLORS: { name: string; swatch: string[]; colors: string[] | null }[] = [
  { name: "Nova", swatch: DATA_PALETTE.slice(0, 3), colors: null },
  { name: "Sunset", swatch: SUNSET.slice(0, 3), colors: SUNSET },
  { name: "Ocean", swatch: OCEAN.slice(0, 3), colors: OCEAN },
];
const PACKAGES: Record<string, string> = {
  react: "fusioncharts react-fusioncharts",
  typescript: "fusioncharts react-fusioncharts",
  angular: "fusioncharts angular-fusioncharts",
  svelte: "fusioncharts svelte-fusioncharts",
};

const useMedia = (query: string) =>
  useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
/** Where a mouse can pull a column up. On a touch screen that would fight with scrolling, so the numbers do it there. */
const MOUSE = "(min-width: 40rem) and (hover: hover) and (pointer: fine)";
/** Six columns with their names and numbers don't fit a phone, and six bars do. */
const PHONE = "(max-width: 39.99rem)";

/** The same columns, with tops that can be dragged. */
function draggable({ dataSource }: Drawn, { colors }: Drawing): Drawn {
  const { chart, data } = dataSource as { chart: Record<string, unknown>; data: { label: string; value?: string }[] };
  const highest = Math.max(...data.map(({ value }) => Number(value ?? 0)));
  const palette = colors ?? DATA_PALETTE;
  return {
    type: "dragcolumn2d",
    packs: ["powercharts"],
    map: null,
    dataSource: {
      chart: { ...chart, paletteColors: undefined, showLegend: "0", allowAxisChange: "0", doNotSnap: "1", yAxisMinValue: "0", yAxisMaxValue: String(Math.max(40, Math.ceil(highest / 10 + 0.5) * 10)), decimals: "2" },
      categories: [{ category: data.map(({ label }) => ({ label })) }],
      dataset: [{ seriesname: "GDP", data: data.map(({ value }, i) => ({ value, color: palette[i % palette.length] })) }],
    },
  };
}

export function Trial({ rating }: { rating: string }) {
  const [chart, setDrawing] = useState<Drawing>(TRIAL_CHART);
  const [picked, setPicked] = useState<Kind | null>(null);
  const phone = useMedia(PHONE);
  const drawing = useMemo<Drawing>(() => {
    const kind = picked ?? (phone ? "bar" : "column");
    return { ...chart, kind, values: !phone || kind !== "column", ...(phone && { table: { ...chart.table, dimension: "" } }) };
  }, [chart, picked, phone]);
  const [view, setView] = useState<"preview" | "code">("preview");
  const [signedUp, setSignedUp] = useState<{ name: string; saved: boolean } | null>(null);
  const change = (next: Partial<Drawing>) => setDrawing((now) => ({ ...now, ...next }));
  const setValue = (at: number, value: number | null) =>
    setDrawing((now) => {
      const [series] = now.table.series;
      return { ...now, title: TRIAL_CHART_OWN, sources: undefined, table: { ...now.table, series: [{ ...series, name: "Value", values: series.values.map((old, i) => (i === at ? value : old)) }] } };
    });

  return (
    <div className="web-bench web-trial" id={TRIAL_FORM_ID}>
      <section className="web-trial-bench" aria-label="Your chart">
        <div className="web-bench-tools">
          {signedUp ? (
            <div className="web-build-tabs" role="group" aria-label="Chart view">
              {(["preview", "code"] as const).map((name) => (
                <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}>
                  {name === "preview" ? <EyeIcon size={16} /> : <CodeIcon size={16} />}
                  {name === "preview" ? "Preview" : "Code"}
                </button>
              ))}
            </div>
          ) : (
            <div className="web-bench-kinds" role="group" aria-label="Chart type">
              {KINDS.map(({ kind, label, glyph }) => (
                <button key={kind} type="button" aria-pressed={drawing.kind === kind} onClick={() => setPicked(kind)}>
                  <MiniGlyph type={glyph} className="h-5 w-8" />
                  {label}
                </button>
              ))}
            </div>
          )}
          <Looks looks={COLORS} colors={drawing.colors} mode={drawing.mode} onColors={(colors) => change({ colors })} onMode={(mode) => change({ mode })} />
        </div>
        {view === "code" ? <ChartCode chart={drawing} bare /> : <Stage drawing={drawing} onValue={setValue} />}
        <Numbers drawing={drawing} onValue={setValue} />
      </section>
      {signedUp ? (
        <Start drawing={drawing} {...signedUp} />
      ) : (
        <TrialForm
          title="Like it? Keep it."
          line="Get the code for this chart, and 14 days with all the others."
          note={rating}
          onDone={(name, saved) => {
            setSignedUp({ name, saved });
            setView("code");
          }}
        />
      )}
    </div>
  );
}

function Stage({ drawing, onValue }: { drawing: Drawing; onValue: (at: number, value: number) => void }) {
  const drag = useMedia(MOUSE) && drawing.kind === "column";
  const [touched, setTouched] = useState(false);
  const { type, packs, map, dataSource } = useMemo(() => (drag ? draggable(draw(drawing), drawing) : draw(drawing)), [drawing, drag]);
  // The chart keeps the first listener it was given, so that one looks up the latest.
  const latest = useRef(onValue);
  useEffect(() => {
    latest.current = onValue;
  });
  const events = useMemo(
    () => ({
      dataPlotDragEnd: (_: unknown, args: unknown) => {
        const { dataIndex, endValue } = args as { dataIndex: number; endValue: number };
        setTouched(true);
        latest.current(dataIndex, Math.max(0, Math.round(endValue * 100) / 100));
      },
    }),
    [],
  );
  return (
    <div className="web-trial-stage" data-theme={drawing.mode}>
      <FusionRender key={`${type}|${drawing.mode}`} packs={packs} map={map} type={type} dataSource={dataSource} width="100%" height="100%" dataFormat="json" events={drag ? events : undefined} label={{ name: drawing.title, describedBy: "trial-numbers" }} />
      {drag && !touched && <p className="web-bench-hint">Go ahead, drag a column</p>}
    </div>
  );
}

/** The chart's numbers. Changing one changes the chart at once. */
function Numbers({ drawing, onValue }: { drawing: Drawing; onValue: (at: number, value: number | null) => void }) {
  const { labels, series } = drawing.table;
  return (
    <fieldset className="web-trial-numbers" id="trial-numbers">
      <legend className="sr-only">The numbers in the chart</legend>
      {labels.map((label, i) => (
        <label key={label}>
          <span>{label}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={series[0].values[i] ?? ""} onChange={(e) => onValue(i, e.target.value === "" ? null : Math.max(0, Number(e.target.value)))} />
        </label>
      ))}
    </fieldset>
  );
}

/** After signing up: how to run the chart, in the visitor's own framework. */
function Start({ drawing, name, saved }: { drawing: Drawing; name: string; saved: boolean }) {
  const [framework, setFramework] = useCodeFramework();
  const [copied, setCopied] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest(".web-trial-side")?.scrollIntoView({ block: "nearest" });
  }, []);
  const packages = PACKAGES[framework];
  const command = packages && `npm install ${packages}${drawing.kind === "map" ? " fusionmaps" : ""}`;

  const copy = async () => {
    if (!command || !(await copyText(command))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const run = async () => {
    const [source, { openInStackBlitz }] = await Promise.all([sourceOf(drawing), import("@/lib/chart-export")]);
    if (source) openInStackBlitz(source, framework === "prompt" ? "html" : framework);
  };

  return (
    <section className="web-trial-side" aria-labelledby="trial-start">
      <h2 id="trial-start" ref={heading} tabIndex={-1}>
        {saved ? `You're in, ${name}` : `Almost there, ${name}`}
      </h2>
      {saved ? (
        <p>Your chart is ready to move into your app.</p>
      ) : (
        <>
          <p>Confirm your details on our sign-up page to start the 14 days. Your chart is ready in the meantime.</p>
          <a className="web-button" href={TRIAL_URL} target="_blank" rel="noopener">
            Confirm my details
            <ExternalIcon size={15} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </>
      )}
      <ol className="web-trial-steps">
        <li>
          <label>
            Pick your framework
            <select value={framework} onChange={(e) => setFramework(e.target.value as typeof framework)}>
              {FRAMEWORKS.filter(({ id }) => id !== "prompt").map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </li>
        {command && (
          <li>
            Install the packages
            <div className="web-trial-command">
              <code>{command}</code>
              <button type="button" className="web-round" onClick={copy} aria-label={copied ? "Copied" : "Copy the command"}>
                {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
              </button>
            </div>
          </li>
        )}
        <li>Paste the code into your app</li>
      </ol>
      <button type="button" className={saved ? "web-button" : "web-button web-button-quiet"} onClick={run}>
        Or run it in StackBlitz
        <ExternalIcon size={15} />
        <span className="sr-only">(opens in a new tab)</span>
      </button>
      <p className="web-trial-small">
        Need a hand? Write to <a href={LINKS.supportMail}>support@fusioncharts.com</a>
      </p>
    </section>
  );
}
