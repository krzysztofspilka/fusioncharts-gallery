import { memo, useEffect, useRef, useState } from "react";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { LoadFailed } from "@/components/ErrorBoundary";
import { FusionRender } from "@/components/FusionRender";
import { withChartText } from "./chartText";
import { useMapReady } from "./hooks";

export interface LiveChartProps {
  packs: Pack[];
  map?: string | null;
  type: string;
  /** Accessible description of what the chart shows. */
  label: string;
  /** Sizing classes. The chart fills this box. */
  className: string;
  /** Builds the dataSource. Called once per `version`. */
  build: () => object;
  /** Receives the chart instance as soon as it exists. */
  onChart?: (chart: FusionChartInstance) => void;
  /** Receives the instance once FusionCharts has drawn it. Push live data from here on: feeding a chart before its first draw can throw. */
  onReady?: (chart: FusionChartInstance) => void;
  events?: FusionRenderProps["events"];
  /** Change it to rebuild the chart from scratch, for example on theme or layout change. */
  version?: string;
  /** Clickable charts become a labelled group, so their own controls stay reachable, instead of one image. */
  interactive?: boolean;
}

/**
 * A chart that renders once and is then updated through its instance.
 * React never diffs its dataSource on a tick, which keeps fast dashboards cheap:
 * the simulation pushes new values straight to FusionCharts.
 * Its text is 13 px or more, `DASH_CHART_TEXT`, in the first draw and in every data source pushed later.
 */
export const LiveChart = memo(
  function LiveChart({ version = "", ...props }: LiveChartProps) {
    const load = useMapReady(props.packs, props.map ?? null);
    // A map the CDN can't serve leaves a notice in this box, with another try, and the dashboard around it carries on.
    if (load.failed) return <LoadFailed what="map" onRetry={load.retry} className={cn("rounded-xl bg-surface2", props.className)} />;
    if (!load.ready) return <div className={cn("animate-pulse rounded-xl bg-surface2", props.className)} aria-hidden="true" />;
    return <Mounted key={version} {...props} />;
  },
  (a, b) => a.version === b.version && a.className === b.className && a.label === b.label && a.type === b.type,
);

function Mounted({ packs, map = null, type, label, className, build, onChart, onReady, events, interactive = false }: Omit<LiveChartProps, "version">) {
  const [dataSource] = useState(() => withChartText(build(), type));
  const latest = useRef({ onChart, onReady });
  useEffect(() => {
    latest.current = { onChart, onReady };
  });
  const alive = useRef(true);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (fallback.current) clearTimeout(fallback.current);
    };
  }, []);

  function handleRender(chart: FusionChartInstance) {
    keepChartText(chart, type);
    latest.current.onChart?.(chart);
    let drawn = false;
    const ready = () => {
      if (drawn || chart.disposed || !alive.current) return;
      drawn = true;
      if (fallback.current) clearTimeout(fallback.current);
      latest.current.onReady?.(chart);
    };
    // Wait for the draw to finish. Pushing data into a chart that is still drawing, or one React has
    // already thrown away, makes FusionCharts throw. Some charts finish before this callback runs and
    // never send the event, so a short fallback covers them.
    chart.addEventListener?.("renderComplete", () => setTimeout(ready, 0));
    fallback.current = setTimeout(() => {
      if (chart.hasRendered?.()) ready();
    }, 600);
  }

  return (
    <div data-chart role={interactive ? "group" : "img"} aria-label={label} className={className}>
      <FusionRender
        packs={packs}
        map={map}
        type={type}
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={handleRender}
      />
    </div>
  );
}

/** Data the dashboard pushes later through `setJSONData` or `setChartData` keeps the dashboard's text sizes too. */
function keepChartText(chart: FusionChartInstance, type: string) {
  const setJSONData = chart.setJSONData.bind(chart);
  const setChartData = chart.setChartData.bind(chart);
  chart.setJSONData = (data) => setJSONData(withChartText(data, type));
  chart.setChartData = (data, format) => setChartData(!format || format.toLowerCase() === "json" ? withChartText(data, type) : data, format);
}
