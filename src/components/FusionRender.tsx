import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { Pack } from "@/lib/catalog";
import { loadFusion, useLoadedFusion, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { keepWheelForPage } from "@/lib/wheel";

type Props = FusionRenderProps & {
  packs: Pack[];
  map?: string | null;
  fallback?: ReactNode;
};

export function FusionRender({ packs, map = null, fallback, ...chart }: Props) {
  const key = `${packs.join(",")}|${map ?? ""}`;
  const loaded = useLoadedFusion(packs, map);
  const [Chart, setChart] = useState<ComponentType<FusionRenderProps> | null>(() => loaded);
  const [readyKey, setReadyKey] = useState<string | null>(loaded ? key : null);

  useEffect(() => {
    let active = true;
    const [packList, alias] = key.split("|");
    loadFusion(packList.split(",").filter(Boolean) as Pack[], alias || null).then((component) => {
      if (!active) return;
      setChart(() => component);
      setReadyKey(key);
    });
    return () => {
      active = false;
    };
  }, [key]);

  if (!Chart || readyKey !== key) return <>{fallback ?? <div className="h-full w-full animate-pulse rounded-lg bg-surface2" />}</>;

  return (
    <div ref={keepWheelForPage} className="fc-canvas h-full w-full">
      <ChartHost Chart={Chart} props={chart} />
    </div>
  );
}

type Component = { mouseOutTimer?: ReturnType<typeof setTimeout> };
type WithComponents = FusionChartInstance & { apiInstance?: { iterateComponents?: (visit: (component: Component) => void) => void } };

/**
 * FusionCharts hides a chart's crossline 20 ms after the pointer leaves, and reads the chart when that timer
 * fires. A chart replaced inside that window, for example by a click on another chart type, has been disposed
 * by then and the read throws. Clear those timers before the chart is disposed.
 */
function clearCrosslineTimers(chart: FusionChartInstance | undefined) {
  try {
    (chart as WithComponents | undefined)?.apiInstance?.iterateComponents?.((component) => {
      if (component.mouseOutTimer) clearTimeout(component.mouseOutTimer);
    });
  } catch {
    // A chart that is already gone has no timers left to clear.
  }
}

function ChartHost({ Chart, props }: { Chart: ComponentType<FusionRenderProps>; props: FusionRenderProps }) {
  const instance = useRef<{ chart: FusionChartInstance; drawn: boolean; disposeWhenDrawn: boolean } | null>(null);
  const firstCleanup = useRef(true);
  const leaksOnUnmount = String(props.type ?? "").toLowerCase().includes("map");

  useEffect(
    () => () => {
      const current = instance.current;
      if (leaksOnUnmount && firstCleanup.current && current) {
        if (current.drawn) current.chart.dispose?.();
        else current.disposeWhenDrawn = true;
      }
      firstCleanup.current = false;
    },
    [leaksOnUnmount],
  );

  // A layout-effect cleanup runs before react-fusioncharts disposes the chart in its own unmount.
  useLayoutEffect(() => () => clearCrosslineTimers(instance.current?.chart), []);

  function onRender(chart: FusionChartInstance) {
    const entry = { chart, drawn: false, disposeWhenDrawn: false };
    instance.current = entry;
    chart.addEventListener?.("renderComplete", () => {
      entry.drawn = true;
      if (entry.disposeWhenDrawn) setTimeout(() => chart.dispose?.(), 0);
    });
    props.onRender?.(chart);
  }

  return <Chart {...props} onRender={onRender} />;
}
