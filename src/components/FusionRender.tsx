"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { Pack } from "@/lib/catalog";
import { loadFusion, peekFusion, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";

type Props = FusionRenderProps & {
  packs: Pack[];
  map?: string | null;
  fallback?: ReactNode;
};

export function FusionRender({ packs, map = null, fallback, ...chart }: Props) {
  const key = `${packs.join(",")}|${map ?? ""}`;
  const [Chart, setChart] = useState<ComponentType<FusionRenderProps> | null>(() => peekFusion(packs, map));
  const [readyKey, setReadyKey] = useState<string | null>(() => (peekFusion(packs, map) ? key : null));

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
    <div className="fc-canvas h-full w-full">
      <ChartHost Chart={Chart} props={chart} />
    </div>
  );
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
