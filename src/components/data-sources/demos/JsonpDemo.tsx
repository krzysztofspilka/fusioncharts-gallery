import { useEffect, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { Segmented } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { withBase } from "@/lib/base-path";
import type { Pack } from "@/lib/catalog";
import { demoLook, jsonWithLook } from "@/lib/data-sources/look";
import { JSONP_CALLBACK, JSONP_FILES, fileName } from "@/lib/data-sources/samples";
import { CHART_BOX, ChartWaiting, DemoCard, Facts, SampleNote } from "./parts";
import { FileLink, Problem } from "./tabular";

const PACKS: Pack[] = ["charts"];

/**
 * The "JSONP" page's demo: the reader loads one of three sample files of this site. Each is a script, added to the
 * page with a script tag, that calls the page's own function with its data, and that function hands it to the chart.
 */
export function JsonpDemo() {
  const { mode } = useChartTheme();
  const [id, setId] = useState(JSONP_FILES[0].id);
  const file = JSONP_FILES.find((f) => f.id === id) ?? JSONP_FILES[0];
  const [loaded, setLoaded] = useState<{ data: unknown; calls: number }>({ data: null, calls: 0 });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const page = window as unknown as Record<string, unknown>;
    // The function every sample file calls. The file knows it only by this name.
    page[JSONP_CALLBACK] = (data: unknown) => {
      setFailed(false);
      setLoaded((now) => ({ data, calls: now.calls + 1 }));
    };
    const script = document.createElement("script");
    script.src = withBase(file.path);
    script.async = true;
    script.addEventListener("error", () => setFailed(true));
    document.head.append(script);
    return () => {
      script.remove();
      delete page[JSONP_CALLBACK];
    };
  }, [file.path]);

  const source = useMemo(() => (loaded.data === null ? null : jsonWithLook(loaded.data, demoLook(mode))), [loaded.data, mode]);

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm font-medium text-ink" aria-hidden="true">
            Sample file
          </span>
          <Segmented label="Sample file" options={JSONP_FILES.map((f) => ({ value: f.id, label: fileName(f.path) }))} value={file.id} onChange={setId} />
        </div>
        <Facts
          items={[
            { label: "Script address", value: withBase(file.path), code: true },
            { label: "It calls", value: `${JSONP_CALLBACK}({ … })`, code: true },
            { label: "File", value: <FileLink path={file.path}>{`Open ${fileName(file.path)}`}</FileLink> },
            { label: "Calls so far", value: loaded.calls.toLocaleString("en-US") },
          ]}
        />
        <Problem>{failed ? "The page could not load this script." : null}</Problem>
      </div>
      <div className="p-3">
        <div className={CHART_BOX}>
          {source === null ? (
            <ChartWaiting />
          ) : (
            <FusionRender packs={PACKS} type="column2d" width="100%" height="100%" dataFormat="json" dataSource={source} label={{ name: `Chart drawn from the data the script ${fileName(file.path)} passed in` }} />
          )}
        </div>
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
