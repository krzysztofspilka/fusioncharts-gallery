import { useEffect, useId, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { demoLook, jsonWithLook, xmlWithLook } from "@/lib/data-sources/look";
import { JSON_SAMPLE, XML_SAMPLE } from "@/lib/data-sources/samples";
import { CHART_BOX, ChartWaiting, DemoCard, FIELD, SampleNote, useChartMode } from "./parts";

const PACKS: Pack[] = ["charts"];

/** How long after the last keystroke the chart redraws, in ms. */
const SETTLE_MS = 250;

const FORMATS = {
  json: { name: "JSON", type: "column2d", sample: JSON_SAMPLE, field: "JSON passed to the chart" },
  xml: { name: "XML", type: "bar2d", sample: XML_SAMPLE, field: "XML string passed to the chart" },
} as const;

/** What is wrong with the text as chart data, in a short plain line, or null when the chart can take it. */
function problemWith(format: "json" | "xml", text: string): string | null {
  if (format === "json") {
    try {
      const value: unknown = JSON.parse(text);
      return value && typeof value === "object" && !Array.isArray(value) ? null : "The JSON must be one object. The chart keeps the last valid version.";
    } catch {
      return "This is not valid JSON yet. The chart keeps the last valid version.";
    }
  }
  // The build has no XML parser; it only ever sees the sample, which is valid.
  if (typeof DOMParser === "undefined") return null;
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) return "This is not valid XML yet. The chart keeps the last valid version.";
  return doc.documentElement.nodeName.toLowerCase() === "chart" ? null : "The XML must start with a chart element. The chart keeps the last valid version.";
}

/**
 * The "JSON" and "XML" pages' demo: a text box that holds the chart's whole data source, and a chart that redraws from
 * it as the reader types. Text the chart can't read leaves the last good chart in place, with a line that says why.
 */
export function InlineDemo({ format }: { format: "json" | "xml" }) {
  const { name, type, sample, field } = FORMATS[format];
  const mode = useChartMode();
  const [text, setText] = useState<string>(sample);
  const [drawn, setDrawn] = useState<string>(sample);
  const problem = useMemo(() => problemWith(format, text), [format, text]);
  const fieldId = useId();
  const statusId = useId();

  // The chart follows the text once typing settles, and only while the text is valid.
  useEffect(() => {
    if (problem || text === drawn) return;
    const timer = setTimeout(() => setDrawn(text), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [text, drawn, problem]);

  const source = useMemo(() => {
    if (!mode) return null;
    const look = demoLook(mode);
    return format === "json" ? jsonWithLook(JSON.parse(drawn), look) : xmlWithLook(drawn, look);
  }, [format, drawn, mode]);

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={fieldId} className="text-sm font-medium text-ink">
                {field}
              </label>
              <button type="button" className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")} disabled={text === sample} onClick={() => setText(sample)}>
                Reset
              </button>
            </div>
            <textarea
              id={fieldId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-describedby={statusId}
              aria-invalid={problem ? true : undefined}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={sample.split("\n").length + 1}
              className={cn(FIELD, "w-full flex-1 resize-y p-3 font-mono text-note leading-[1.55]", problem && "border-bad hover:border-bad")}
            />
            <p id={statusId} role="status" className={cn("min-h-10 text-sm leading-5", problem ? "text-bad" : "text-muted")}>
              {problem ?? `Valid ${name}. The chart shows it.`}
            </p>
          </div>
          <div className="min-w-0 p-3">
            <div className={CHART_BOX}>
              {source === null ? (
                <ChartWaiting />
              ) : (
                <FusionRender
                  packs={PACKS}
                  type={type}
                  width="100%"
                  height="100%"
                  dataFormat={format}
                  dataSource={source}
                  label={{ name: `Chart drawn from the ${name} in the text box` }}
                />
              )}
            </div>
            <div className="px-1 pt-2">
              <SampleNote />
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
