"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FusionRenderProps } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { SPLIT_MAPS } from "./SalesTerritories.data";
import { stateSource, usSource, type MapView } from "./SalesTerritories.charts";
import { ACCOUNTS, isSplit, unitIndex, type SplitCode } from "./SalesTerritories.sim";
import { MapChart } from "./SalesTerritories.parts";
import { MAP_REDRAW_GAP, scaleKey, scaleOf, usePusher, useWidth, type MapInstance, type MapScale } from "@/components/dashboards/kit";

type Handler = NonNullable<FusionRenderProps["events"]>[string];

const argOf = (args: unknown, key: string) => String((args as Record<string, unknown> | undefined)?.[key] ?? "");

/** True when two scales place the map within half a pixel of each other. */
const withinHalfPixel = (a: MapScale | null, b: MapScale | null) => !!a && !!b && Math.abs(a.s - b.s) < 1e-4 && Math.abs(a.tx - b.tx) < 0.5 && Math.abs(a.ty - b.ty) < 0.5;

export interface TerritoryMapProps {
  view: Omit<MapView, "width">;
  /** The split state whose counties are open, or null for the US map. */
  drill: SplitCode | null;
  onState: (code: string) => void;
  onCounty: (unit: number) => void;
  onRep: (t: number) => void;
  label: string;
}

/**
 * The US map and, when a split state is open, its county map in the same box. The US map stays mounted while
 * the county map is open, so the way back is instant. Both are redrawn through `setJSONData`.
 */
export function TerritoryMap({ view, drill, onState, onCounty, onRep, label }: TerritoryMapProps) {
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const { narrow } = view;
  const height = width ? Math.max(narrow ? 210 : 300, Math.min(700, Math.round(width * (narrow ? 0.64 : 0.6)))) : 0;
  const widthKey = Math.round(width / 50);

  // Clicks are urgent and redraw at once; history replay and auto-balance keep the map's redraw gap.
  const us = usePusher({ minGap: MAP_REDRAW_GAP, holdFor: 1500 });
  const st = usePusher({ minGap: MAP_REDRAW_GAP, holdFor: 1500 });
  const [usScale, setUsScale] = useState<MapScale | null>(null);
  const [stScaleOf, setStScaleOf] = useState<{ code: string; s: MapScale } | null>(null);
  const stScale = stScaleOf && stScaleOf.code === drill ? stScaleOf.s : null;
  const urgent = useRef(false);

  const full: MapView = { ...view, width };
  const latest = useRef({ view: full, drill, onState, onCounty, onRep });
  useEffect(() => {
    latest.current = { view: full, drill, onState, onCounty, onRep };
  });

  const planKey = `${view.plan.reps}:${view.plan.owner.join("")}`;
  const usKey = `${planKey}|${view.selected}|${view.mode}|${narrow}|${widthKey}|${scaleKey(usScale)}`;
  const stKey = `${drill}|${planKey}|${view.selected}|${view.mode}|${narrow}|${widthKey}|${scaleKey(stScale)}`;

  useEffect(() => {
    if (drill) return;
    const now = urgent.current;
    urgent.current = false;
    us.push(usKey, () => usSource(latest.current.view, usScale), now);
  }, [usKey, drill, us, usScale]);

  useEffect(() => {
    if (!drill) return;
    const now = urgent.current;
    urgent.current = false;
    st.push(stKey, () => stateSource(drill, latest.current.view, stScale), now);
  }, [stKey, drill, st, stScale]);

  const usEvents = useMemo(() => {
    const settle: Handler = (e) => {
      const c = e.sender as MapInstance;
      if (c.disposed) return;
      const s = scaleOf(c);
      setUsScale((prev) => (s && !withinHalfPixel(prev, s) ? s : prev));
    };
    const hold: Handler = () => us.hold(true);
    const release: Handler = () => us.hold(false);
    const clickState = (code: string) => {
      urgent.current = true;
      latest.current.onState(code);
    };
    const events: FusionRenderProps["events"] = {
      renderComplete: settle,
      resized: settle,
      entityRollOver: hold,
      entityRollOut: release,
      markerRollOver: hold,
      markerRollOut: release,
      connectorRollOver: hold,
      connectorRollOut: release,
      entityClick: (_e, args) => {
        const code = (argOf(args, "originalId") || argOf(args, "id")).toUpperCase();
        if (code) clickState(code);
      },
      markerClick: (_e, args) => {
        const id = argOf(args, "id").toLowerCase();
        if (id.startsWith("rep")) {
          urgent.current = true;
          latest.current.onRep(Number(id.slice(3)));
        } else if (id.startsWith("split")) clickState(id.slice(5).toUpperCase());
        else {
          // A click on an account counts as a click on the state under it.
          const a = ACCOUNTS.find((x) => x.id === id);
          if (a) clickState(a.state);
        }
      },
    };
    return events;
  }, [us]);

  const stEvents = useMemo(() => {
    const settle: Handler = (e) => {
      const c = e.sender as MapInstance;
      if (c.disposed) return;
      const s = scaleOf(c);
      const code = latest.current.drill;
      if (code) setStScaleOf((prev) => (s && !(prev?.code === code && withinHalfPixel(prev.s, s)) ? { code, s } : prev));
    };
    const hold: Handler = () => st.hold(true);
    const release: Handler = () => st.hold(false);
    const clickUnit = (i: number | undefined) => {
      if (i === undefined) return;
      urgent.current = true;
      latest.current.onCounty(i);
    };
    const events: FusionRenderProps["events"] = {
      renderComplete: settle,
      resized: settle,
      entityRollOver: hold,
      entityRollOut: release,
      markerRollOver: hold,
      markerRollOut: release,
      entityClick: (_e, args) => {
        const code = latest.current.drill;
        const id = argOf(args, "originalId") || argOf(args, "id");
        if (code && id) clickUnit(unitIndex(`${code}${id.padStart(3, "0")}`));
      },
      markerClick: (_e, args) => {
        const id = argOf(args, "id").toLowerCase();
        if (id.startsWith("rep")) {
          urgent.current = true;
          latest.current.onRep(Number(id.slice(3)));
          return;
        }
        const a = ACCOUNTS.find((x) => x.id === id);
        if (a) clickUnit(a.unit);
      },
    };
    return events;
  }, [st]);

  const onUsReady = useCallback(
    (chart: MapInstance) => {
      us.attach(chart);
      setUsScale(scaleOf(chart));
    },
    [us],
  );
  const onStReady = useCallback(
    (chart: MapInstance) => {
      st.attach(chart);
      const s = scaleOf(chart);
      const code = latest.current.drill;
      if (s && code) setStScaleOf({ code, s });
    },
    [st],
  );

  return (
    <div ref={boxRef} className="st-map relative w-full overflow-hidden rounded-xl" style={{ height: height || 300 }}>
      {/* Territory labels sit above the map: let the pointer through to states and markers. */}
      <style>{`.st-map g[class$="-stlabels"]{pointer-events:none}`}</style>
      {height > 0 && (
        <div className={cn(drill && "invisible")} aria-hidden={drill ? true : undefined}>
          <MapChart alias="usa" label={label} height={height} build={() => usSource(latest.current.view, null)} onReady={onUsReady} events={usEvents} />
        </div>
      )}
      {drill && isSplit(drill) && height > 0 && (
        <div className="absolute inset-0 bg-surface">
          <MapChart
            key={drill}
            alias={SPLIT_MAPS[drill].alias}
            label={`Map of ${SPLIT_MAPS[drill].name} by county, coloured by territory`}
            height={height}
            build={() => stateSource(drill, latest.current.view, null)}
            onReady={onStReady}
            events={stEvents}
          />
        </div>
      )}
    </div>
  );
}
