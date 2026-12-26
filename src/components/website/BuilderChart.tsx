import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Attrs } from "@/lib/builders/shared";
import { CodeBlock } from "@/components/CodeBlock";
import { CheckIcon, CodeIcon, CopyIcon, ExternalIcon, EyeIcon, MoonIcon, SunIcon } from "@/components/Icon";
import { FusionChart } from "@/components/charts/FusionChart";
import { arranged, draw } from "@/lib/ask/draw";
import type { Chart, Drawing } from "@/lib/ask/types";
import type { CodeFile, SnippetSource } from "@/lib/chart-export";
import { copyText } from "@/lib/clipboard";
import { useCodeFramework } from "@/lib/code-framework";
import { FRAMEWORKS } from "@/lib/frameworks";
import type { ChartMode } from "@/lib/skins";

/** What the code tab and StackBlitz need. The code writer is large, so it loads only when someone asks for code. */
export async function sourceOf(chart: Chart): Promise<SnippetSource | null> {
  if (chart.from === "table") {
    const { type, packs, map, dataSource } = draw(chart);
    return { title: chart.title, type, packs, map, config: { type, dataSource } };
  }
  const [{ chartSource }, { ensureBuilders }, { getChart }] = await Promise.all([import("@/lib/chart-export"), import("@/lib/builders"), import("@/lib/catalog")]);
  await ensureBuilders(getChart(chart.slug));
  return chartSource(chart.slug, chart.mode);
}

/** The chart on screen, with its code one click away. */
export function BuilderChart({ chart, onMode }: { chart: Chart; onMode: (mode: ChartMode) => void }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [framework] = useCodeFramework();
  const dark = chart.mode === "dark";

  const openStackBlitz = async () => {
    const [source, { openInStackBlitz }] = await Promise.all([sourceOf(chart), import("@/lib/chart-export")]);
    if (source) openInStackBlitz(source, framework === "prompt" ? "html" : framework);
  };

  return (
    <section className="web-build-card" aria-label="Your chart">
      <div className="web-build-tools">
        <div className="web-build-tabs" role="group" aria-label="Chart view">
          <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>
            <EyeIcon size={16} />
            Preview
          </button>
          <button type="button" aria-pressed={tab === "code"} onClick={() => setTab("code")}>
            <CodeIcon size={16} />
            Code
          </button>
        </div>
        {chart.from === "table" && chart.sample && <span className="web-build-sample">Sample data</span>}
        {chart.from === "table" &&
          chart.sources?.map(
            ({ label, href }) =>
              href && (
                <a key={href} className="web-build-sample" href={href} target="_blank" rel="noopener">
                  Source: {label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ),
          )}
        <button type="button" className="web-round ml-auto" aria-label={dark ? "Use the light theme" : "Use the dark theme"} onClick={() => onMode(dark ? "light" : "dark")}>
          {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
        </button>
        <button type="button" className="web-chip" onClick={openStackBlitz}>
          <span className="max-sm:sr-only">Open in </span>StackBlitz
          <ExternalIcon size={14} />
          <span className="sr-only">(opens in a new tab)</span>
        </button>
      </div>
      {tab === "code" ? (
        <ChartCode chart={chart} />
      ) : (
        <div className="web-build-stage" data-theme={chart.mode}>
          {chart.from === "table" ? <Drawn key={`${chart.kind}${chart.mode}`} drawing={chart} /> : <FusionChart key={chart.slug + chart.mode} slug={chart.slug} mode={chart.mode} />}
        </div>
      )}
    </section>
  );
}

/** On a phone the plot needs the room: the legend names the series, and the sources stand over the chart. */
const ON_A_PHONE: Attrs = { captionFontSize: "14", subcaption: "", xAxisName: "", yAxisName: "", pYAxisName: "", sYAxisName: "", legendItemFontSize: "12", chartLeftMargin: "4", chartRightMargin: "4", chartTopMargin: "8" };

const NARROW = "(max-width: 39.99rem)";
const onWidth = (listener: () => void) => {
  const media = window.matchMedia(NARROW);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const useNarrow = () => useSyncExternalStore(onWidth, () => window.matchMedia(NARROW).matches, () => false);

function Drawn({ drawing }: { drawing: Drawing }) {
  // Numbers above six columns run into each other on a phone, where a tap shows them instead.
  const narrow = useNarrow();
  const crowded = narrow && !["bar", "pie", "doughnut", "funnel", "pyramid", "gauge"].includes(drawing.kind) && drawing.table.labels.length > 4;
  const { type, packs, map, dataSource } = useMemo(() => {
    const drawn = draw(crowded ? { ...drawing, values: false } : drawing);
    return narrow ? { ...drawn, dataSource: { ...drawn.dataSource, chart: { ...(drawn.dataSource.chart as Attrs), ...ON_A_PHONE } } } : drawn;
  }, [drawing, crowded, narrow]);
  const { dimension, labels, series, targets } = arranged(drawing);
  const table = useId();
  return (
    <>
      <FusionRender key={`${type}|${map}`} packs={packs} map={map} type={type} dataSource={dataSource} width="100%" height="100%" dataFormat="json" label={{ name: drawing.title, describedBy: table }} />
      {/* The same numbers for a screen reader. */}
      <table id={table} className="sr-only">
        <caption>{drawing.title}</caption>
        <thead>
          <tr>
            <th scope="col">{dimension || "Name"}</th>
            {targets && <th scope="col">To</th>}
            {series.map(({ name }) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={i}>
              <th scope="row">{label}</th>
              {targets && <td>{targets[i]}</td>}
              {series.map(({ name, unit, values }) => (
                <td key={name}>{values[i] === null ? "No value" : `${unit.prefix}${values[i]!.toLocaleString("en-US")}${unit.suffix}`}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** The chart's files, each with a copy button. `bare` leaves out the choice of framework, for a page that has its own. */
export function ChartCode({ chart, bare = false }: { chart: Chart; bare?: boolean }) {
  const [framework, setFramework] = useCodeFramework();
  const [files, setFiles] = useState<CodeFile[] | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([sourceOf(chart), import("@/lib/chart-export")]).then(([source, { snippetFiles }]) => active && setFiles(source ? snippetFiles(source, framework) : []));
    return () => {
      active = false;
    };
  }, [chart, framework]);

  const copy = async ({ name, code }: CodeFile) => {
    if (!(await copyText(code))) return;
    setCopied(name);
    setTimeout(() => setCopied(""), 1600);
  };

  return (
    <div className="web-build-code">
      {!bare && (
        <label>
          <span className="sr-only">Framework</span>
          <select value={framework} onChange={(e) => setFramework(e.target.value as typeof framework)}>
            {FRAMEWORKS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {files?.map((file) => (
        <figure key={file.name}>
          <figcaption>
            <span>{file.name}</span>
            <button type="button" className="web-chip" onClick={() => copy(file)}>
              {copied === file.name ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              {copied === file.name ? "Copied" : "Copy"}
              <span className="sr-only"> {file.name}</span>
            </button>
          </figcaption>
          <pre tabIndex={0} aria-label={file.name}>
            <CodeBlock code={file.code} />
          </pre>
        </figure>
      ))}
    </div>
  );
}
