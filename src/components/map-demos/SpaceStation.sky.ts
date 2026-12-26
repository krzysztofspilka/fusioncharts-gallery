import { useMemo } from "react";
import type { MapView } from "./SpaceStation.charts";
import { CITIES, GROUND_STATIONS, placeAt, sunAt } from "./SpaceStation.geo";
import { fixAt, look, periodMin, skyState, trackPoints } from "./SpaceStation.orbit";
import { burnPhase, type Clock } from "./SpaceStation.sim";
import type { ChartMode } from "@/lib/skins";

const MIN = 60_000;
export const TRACK_STEP = 30_000;

/** What the space map shows at the clock's time: where the craft are, the orbit before and after, and who can see them. */
export function useSky({ t, craft, burn, city }: Clock, mode: ChartMode, narrow: boolean) {
  const phase = burnPhase({ t, burn });
  const fixes = useMemo(() => ({ station: fixAt("station", t, burn), telescope: fixAt("telescope", t), eo: fixAt("eo", t) }), [t, burn]);
  const fix = fixes[craft];
  const period = periodMin(craft, t, burn);
  const track = useMemo(() => {
    const span = Math.round((period * MIN) / TRACK_STEP) * TRACK_STEP;
    const past = trackPoints(craft, t - span, t, TRACK_STEP, burn);
    const next = trackPoints(craft, t, t + span, TRACK_STEP, burn);
    // The next orbit as planned before the reader's reboost, while the two differ.
    const showGhost = craft === "station" && burn && (phase === "burning" || (phase === "after" && t < burn.at + burn.dur + span));
    const ghost = showGhost ? trackPoints(craft, t, t + span, TRACK_STEP, null) : null;
    return { past, next, ghost };
  }, [craft, t, burn, period, phase]);
  const sun = sunAt(t);
  const place = placeAt(fix.lat, fix.lon);
  const cityStates = useMemo(() => CITIES.map((c) => ({ id: c.id, state: skyState(c, fix, sun) })), [fix, sun]);
  const contacts = useMemo(() => GROUND_STATIONS.filter((g) => look(g, fix).el >= 5).map((g) => g.id), [fix]);
  const view: MapView = {
    mode,
    narrow,
    t,
    craft,
    fixes,
    past: track.past,
    next: track.next,
    ghost: track.ghost,
    under: place.country?.id ?? null,
    cities: cityStates,
    city,
    contacts,
    burning: phase === "burning",
  };
  return { view, fix, fixes, period, track, sun, place, cityStates, contacts };
}
