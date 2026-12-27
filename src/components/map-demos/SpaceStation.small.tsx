import { useState } from "react";
import { useReducedMotion, useTick } from "@/components/dashboards/kit";
import type { ChartMode } from "@/lib/skins";
import { SpaceMap } from "./SpaceStation.map";
import { useSky } from "./SpaceStation.sky";
import { createClock, step, tickMs } from "./SpaceStation.sim";

/** Only the map of the space station example, at ten times real speed. Home draws it beside its words, and stops it while it is out of sight. */
export default function SpaceStationMap({ mode, title, moves }: { mode: ChartMode; title: string; moves: boolean }) {
  const [clock, setClock] = useState(() => ({ ...createClock(Date.now()), speed: 10 as const }));
  const still = useReducedMotion();
  const ms = tickMs(clock);
  useTick(() => setClock((now) => ({ ...step(now, ms), speed: 10 as const })), ms, moves && !still);
  const { view, fix, place } = useSky(clock, mode, true);
  return (
    <>
      <div className="web-live-map">
        <SpaceMap view={view} burn={null} label={`World map. The space station is over ${place.name}.`} onPickCity={(city) => setClock((now) => ({ ...now, city }))} onPickCraft={() => undefined} />
      </div>
      <dl className="web-live-readings">
        <div>
          <dt>Now over</dt>
          <dd>{place.name}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{Math.round(fix.speed).toLocaleString("en-US")} km/h</dd>
        </div>
        <div>
          <dt>Height</dt>
          <dd>{Math.round(fix.alt).toLocaleString("en-US")} km</dd>
        </div>
      </dl>
      <p className="web-live-foot">{title}</p>
    </>
  );
}
