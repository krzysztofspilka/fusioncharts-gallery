import { useEffect, useMemo, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { ExternalIcon } from "@/components/Icon";
import { Segmented } from "@/components/dashboards/kit";
import { withBase } from "@/lib/base-path";
import type { Pack } from "@/lib/catalog";
import { demoLook } from "@/lib/data-sources/look";
import { SAMPLE_FILES, fileName } from "@/lib/data-sources/samples";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CHART_BOX, ChartWaiting, DemoCard, Facts, SampleNote, useChartMode, type DemoChart } from "./parts";

const PACKS: Pack[] = ["charts"];

const FORMATS = {
  jsonurl: { name: "JSON", type: "column2d", path: (id: string) => SAMPLE_FILES.find((f) => f.id === id)?.json ?? SAMPLE_FILES[0].json },
  xmlurl: { name: "XML", type: "bar2d", path: (id: string) => SAMPLE_FILES.find((f) => f.id === id)?.xml ?? SAMPLE_FILES[0].xml },
} as const;

/**
 * Gives a chart the site's look after it has fetched its own data. The file holds only data, as a file on any server
 * would, so the look is set on the chart once the file has arrived. A chart that already has it is left alone, which
 * also ends the round the change itself starts.
 */
function dress(chart: DemoChart | null, mode: ChartMode | null) {
  if (!chart || chart.disposed || !mode) return;
  const look = demoLook(mode);
  if (chart.getChartAttribute?.("theme") === look.theme) return;
  chart.setChartAttribute?.(look);
}

/**
 * The "JSON by URL" and "XML by URL" pages' demo: the reader picks one of three sample files, and the chart fetches
 * the file itself from its address. The page shows the address and a link that opens the file.
 */
export function UrlDemo({ format }: { format: "jsonurl" | "xmlurl" }) {
  const { name, type, path } = FORMATS[format];
  const mode = useChartMode();
  const [id, setId] = useState(SAMPLE_FILES[0].id);
  const [failed, setFailed] = useState(false);
  const file = path(id);
  const url = withBase(file);

  const chart = useRef<DemoChart | null>(null);
  const modeNow = useRef(mode);
  useEffect(() => {
    modeNow.current = mode;
    dress(chart.current, mode);
  }, [mode]);

  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      // Fired each time the chart has new data: when a file arrives, and again after the look is set.
      dataUpdated: (event) => {
        setFailed(false);
        dress(event.sender, modeNow.current);
      },
      dataLoadError: () => setFailed(true),
    }),
    [],
  );

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm font-medium text-ink" aria-hidden="true">
            Sample file
          </span>
          <Segmented label="Sample file" options={SAMPLE_FILES.map((f) => ({ value: f.id, label: fileName(path(f.id)) }))} value={id} onChange={setId} />
        </div>
        <Facts
          items={[
            { label: "Address", value: url, code: true },
            {
              label: "File",
              value: (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-8 items-center gap-1 text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-current pointer-coarse:min-h-10"
                >
                  Open {fileName(file)}
                  <ExternalIcon size={12} className="shrink-0" />
                </a>
              ),
            },
          ]}
        />
        <p role="status" className="text-sm leading-5 text-bad empty:hidden">
          {failed ? "The chart could not fetch this file." : ""}
        </p>
      </div>
      <div className="p-3">
        <div className={CHART_BOX}>
          {mode === null ? (
            <ChartWaiting />
          ) : (
            <FusionRender
              packs={PACKS}
              type={type}
              width="100%"
              height="100%"
              dataFormat={format}
              dataSource={url}
              events={events}
              onRender={(instance) => {
                chart.current = instance;
              }}
              label={{ name: `Chart drawn from the ${name} file ${fileName(file)}` }}
            />
          )}
        </div>
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
