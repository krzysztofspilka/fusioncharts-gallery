import { useState } from "react";
import { useReducedMotion, useTick } from "@/components/dashboards/kit";
import type { ChartMode } from "@/lib/skins";
import { SpaceMap } from "./SpaceStation.map";
import { useSky } from "./SpaceStation.sky";
import { createClock, step, tickMs } from "./SpaceStation.sim";

/** Only the map of the space station example, at ten times real speed. Home draws it beside its words. */
export default function SpaceStationMap({ mode, title }: { mode: ChartMode; title: string }) {
  const [clock, setClock] = useState(() => ({ ...createClock(Date.now()), speed: 10 as const }));
  const still = useReducedMotion();
  const ms = tickMs(clock);
  useTick(() => setClock((now) => ({ ...step(now, ms), speed: 10 as const })), ms, !still);
  const { view, fix, place } = useSky(clock, mode, true);
  return (
    <>
      <div className="web-live-map">
        <SpaceMap view={view} burn={null} label={`World map. The space station is over ${place.name}.`} onPickCity={(city) => setClock((now) => ({ ...now, city }))} onPickCraft={() => undefined} />
      </div>
      <p className="web-live-foot">
        {title}
        <span>
          Over {place.name}, {Math.round(fix.speed).toLocaleString("en-US")} km/h
        </span>
      </p>
    </>
  );
}
