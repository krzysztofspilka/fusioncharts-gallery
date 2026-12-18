"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { Badge, CONTROL, LiveChart, Panel, Segmented, TransportBar, useNarrow, useReducedMotion, useTick, type Speed, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { ALT_DAYS, ALT_STEP, altitudeSource, fmtShift, GANTT_ROW, gaugeSource, localWhen, passSource, stamp, type MapView } from "./SpaceStation.charts";
import { CITIES, CITY_BY_ID, compass, fmtLat, fmtLon, GROUND_STATIONS, placeAt, RAD, sunAt } from "./SpaceStation.geo";
import { SpaceMap } from "./SpaceStation.map";
import { CRAFT_BY_ID, fixAt, footprintRadius, look, meanAltitude, passes, periodMin, reboosts, skyState, trackPoints, type CraftId, type Fix, type Pass } from "./SpaceStation.orbit";
import { AltitudeChart, GanttFrame, LABEL, MapLegend, PassLegend, Reading, SELECT, SunIcon, WatcherList, type Watcher } from "./SpaceStation.parts";
import { burnPhase, createClock, dayStart, inTime, SCENARIO_SECONDS, startRun, step, stopRun, tickMs, utcStamp, type Clock } from "./SpaceStation.sim";

const GAUGE_PACKS: Pack[] = ["widgets"];
const MIN = 60_000;
const DAY = 86_400_000;
const TRACK_STEP = 30_000;
const PASS_ROWS = 8;


const CRAFT_OPTIONS: { value: CraftId; label: string }[] = [
  { value: "station", label: "Space station" },
  { value: "telescope", label: "Telescope" },
  { value: "eo", label: "Earth observation" },
];

/** The next moment the craft goes into or out of Earth's shadow, within two hours. */
function nextShadowChange(craft: CraftId, f: Fix, burn: Clock["burn"]): number | null {
  for (let t = f.t + 20_000; t < f.t + 2 * 3_600_000; t += 20_000) if (fixAt(craft, t, burn).sunlit !== f.sunlit) return t;
  return null;
}

export default function SpaceStation() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [clock, setClock] = useState<Clock>(() => createClock(Date.now()));
  const ms = tickMs(clock);
  useTick(() => setClock((c) => step(c, ms)), ms, clock.playing || !!clock.run);

  const { t, craft, burn } = clock;
  const city = CITY_BY_ID.get(clock.city) ?? CITIES[0];
  const info = CRAFT_BY_ID.get(craft)!;
  const phase = burnPhase(clock);
  const running = !!clock.run;
  const seconds = clock.speed === 1 && !running;

  /* ---------------------------------------------------------------- the sky now */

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
  const shadowAt = useMemo(() => nextShadowChange(craft, fix, burn), [craft, fix, burn]);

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
    city: city.id,
    contacts,
    burning: phase === "burning",
  };

  /* ---------------------------------------------------------------- passes for the selected city */

  const bucket = Math.floor(t / TRACK_STEP);
  const passInfo = useMemo(() => {
    const from = bucket * TRACK_STEP - 10 * MIN;
    const now = bucket * TRACK_STEP;
    const list = passes(craft, city, from, now + 3 * DAY, burn).filter((p) => p.set > now);
    const shown = list.slice(0, PASS_ROWS);
    let shifts: (number | null)[] | null = null;
    if (burn && craft === "station" && burn.at < now + 3 * DAY) {
      const plan = passes(craft, city, from, now + 3 * DAY, null);
      shifts = shown.map((p) => {
        if (p.peak < burn.at) return 0;
        const q = plan.reduce<Pass | null>((best, x) => (Math.abs(x.peak - p.peak) < 15 * MIN && (!best || Math.abs(x.peak - p.peak) < Math.abs(best.peak - p.peak)) ? x : best), null);
        return q ? p.peak - q.peak : null;
      });
    }
    return { list, shown, shifts };
  }, [craft, city, bucket, burn]);
  const visibleCount = passInfo.list.filter((p) => p.visibleMs > 0).length;
  const nextVisible = passInfo.list.find((p) => p.visibleMs > 0 && p.rise > t) ?? null;
  const passNow = passInfo.list.find((p) => p.rise <= t && p.set > t) ?? null;

  /* ---------------------------------------------------------------- linked charts */

  const chartVersion = `${mode}-${narrow}`;
  const gauge = useRef<FusionChartInstance | null>(null);
  const gaugeShown = useRef(-1);
  useEffect(() => {
    gauge.current = null;
  }, [chartVersion, craft]);
  const speed = Math.round(fix.speed);
  useEffect(() => {
    const c = gauge.current;
    if (!c || c.disposed || gaugeShown.current === speed) return;
    gaugeShown.current = speed;
    c.feedData(`&value=${speed}`);
  }, [speed]);

  const slot = Math.floor(t / ALT_STEP);
  const liveAlt = meanAltitude(craft, t, burn);
  const history = useMemo(() => {
    const end = slot * ALT_STEP;
    const rows: (string | number)[][] = [];
    for (let s = end - ALT_DAYS * DAY; s <= end; s += ALT_STEP) {
      // A slow wobble from the changing air drag, the same for every visit.
      const noise = Math.sin(s / 13_000_000) * 0.02;
      rows.push([stamp(s), Number((meanAltitude(craft, s, burn) + noise).toFixed(3))]);
    }
    return rows;
  }, [craft, slot, burn]);
  const altRows = useMemo(() => (stamp(t) === history[history.length - 1][0] ? history : [...history, [stamp(t), Number(liveAlt.toFixed(3))]]), [history, t, liveAlt]);
  const marks = useMemo(() => reboosts(craft, slot * ALT_STEP - ALT_DAYS * DAY, t, burn), [craft, slot, t, burn]);
  const altRefresh = `${craft}|${slot}|${liveAlt.toFixed(2)}|${marks.length}|${burn?.at ?? 0}|${burn?.gain.toFixed(2) ?? ""}`;
  const latestAlt = useRef({ craft, t, marks, mode, narrow });
  useEffect(() => {
    latestAlt.current = { craft, t, marks, mode, narrow };
  });
  const buildAlt = useCallback((table: unknown) => {
    const a = latestAlt.current;
    return altitudeSource(table, a.craft, a.t, a.marks, a.mode, a.narrow);
  }, []);

  const shiftKey = passInfo.shifts ? passInfo.shifts.map((s) => (s === null ? "n" : Math.round(s / 1000))).join(",") : "";
  const ganttFrame = `${chartVersion}|${craft}|${city.id}|${passInfo.shown.map((p) => `${Math.round(p.rise / 1000)}:${p.parts.map((q) => q.kind[0] + Math.round((q.to - q.from) / 1000)).join("")}`).join(",")}|${shiftKey}`;
  const ganttHeight = 76 + Math.max(1, passInfo.shown.length) * GANTT_ROW;

  /* ---------------------------------------------------------------- controls */

  const onPickCity = useCallback((id: string) => setClock((c) => ({ ...c, city: id })), []);
  const onPickCraft = useCallback((id: CraftId) => setClock((c) => (c.run ? c : { ...c, craft: id })), []);
  const day0 = dayStart(t);
  const position = Math.floor((t - day0) / MIN);

  /** Cities the next orbit brings into good view (10° up), soonest first. */
  const comingUp = useMemo(() => {
    const reach = footprintRadius(fix.meanAlt, 10) * RAD;
    const out: { id: string; name: string; at: number }[] = [];
    for (const c of CITIES) {
      if (cityStates.find((x) => x.id === c.id)!.state !== "below") continue;
      const p = c.lat * RAD;
      const sp = Math.sin(p);
      const cp = Math.cos(p);
      const i = track.next.findIndex((q) => Math.acos(Math.min(1, sp * Math.sin(q.lat * RAD) + cp * Math.cos(q.lat * RAD) * Math.cos((q.lon - c.lon) * RAD))) < reach);
      if (i > 0) out.push({ id: c.id, name: c.name, at: t + i * TRACK_STEP });
    }
    return out.sort((a, b) => a.at - b.at).slice(0, 5);
  }, [fix.meanAlt, cityStates, track.next, t]);

  const watchers: Watcher[] = useMemo(() => {
    const rows: Watcher[] = [];
    for (const c of CITIES) {
      const s = cityStates.find((x) => x.id === c.id)!.state;
      if (s === "below") continue;
      const l = look(c, fix);
      rows.push({
        id: c.id,
        name: c.name,
        kind: "city",
        status: (s === "visible" ? "normal" : "watch") as Status,
        word: s === "visible" ? "Visible now" : l.el < 10 ? "Low on the horizon" : fix.sunlit ? "Sky too bright" : "In Earth's shadow",
        detail: `${Math.round(l.el)}° up in the ${compass(l.az)}`,
      });
    }
    for (const g of GROUND_STATIONS) {
      if (!contacts.includes(g.id)) continue;
      const l = look(g, fix);
      rows.push({ id: g.id, name: `${g.name} tracking station`, kind: "ground", status: "normal", word: "In contact", detail: `${Math.round(l.range).toLocaleString("en-US")} km away` });
    }
    return rows;
  }, [cityStates, contacts, fix]);

  const burnBadge =
    phase === "before" && burn ? (
      <Badge tone="warn">Reboost burn in {inTime(burn.at - t)}</Badge>
    ) : phase === "burning" && burn ? (
      <Badge tone="warn">Burn under way, +{(meanAltitude("station", t, burn) - meanAltitude("station", t, null)).toFixed(1)} km so far</Badge>
    ) : phase === "after" && burn && running ? (
      <Badge tone="ok">Orbit raised {burn.gain.toFixed(1)} km</Badge>
    ) : null;

  const lapLonger = burn ? (periodMin("station", t, burn) - periodMin("station", t, null)) * 60 : 0;

  const mapLabel = `World map. ${info.name} is over ${place.name}, ${Math.round(fix.speed).toLocaleString("en-US")} km/h at ${fix.alt.toFixed(0)} km. Its last orbit is a solid line and its next orbit a dashed line.`;

  const status = (
    <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div className="min-w-0">
        <p className="text-2xl font-light tracking-tight text-ink sm:text-3xl">Over {place.name}</p>
        <p className="mt-1 text-sm text-muted">
          {info.name}, <span className="tabular-nums">{Math.round(fix.speed).toLocaleString("en-US")} km/h</span> at <span className="tabular-nums">{fix.alt.toFixed(1)} km</span>
        </p>
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className={LABEL}>Position</dt>
          <dd className="mt-0.5 font-mono text-xs tabular-nums leading-5 text-ink">
            {fmtLat(fix.lat)}, {fmtLon(fix.lon)}
          </dd>
        </div>
        <div>
          <dt className={LABEL}>Sunlight</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 text-ink">
            <SunIcon sunlit={fix.sunlit} />
            {fix.sunlit ? "In sunlight" : "In Earth's shadow"}
            {shadowAt && (
              <span className="font-mono text-xs tabular-nums text-muted">
                {fix.sunlit ? "sunset" : "sunrise"} in {inTime(shadowAt - t)}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className={LABEL}>Next visible pass, {city.name}</dt>
          <dd className="mt-0.5 text-ink">
            {passNow && passNow.visibleMs > 0 ? (
              "Overhead now"
            ) : nextVisible ? (
              <>
                {localWhen(nextVisible.rise, city.zone)} <span className="font-mono text-xs tabular-nums text-muted">in {inTime(nextVisible.rise - t)}</span>
              </>
            ) : (
              <span className="text-muted">None in the next 3 days</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );

  const transport = (
    <div className="mt-3 flex flex-col items-stretch gap-2 sm:flex-row">
      <TransportBar
        className="min-w-0 flex-1"
        playing={clock.playing}
        onPlayPause={() => setClock((c) => ({ ...c, playing: !c.playing }))}
        speed={clock.speed as Speed}
        onSpeed={(speed) => setClock((c) => ({ ...c, speed }))}
        position={position}
        max={1439}
        onScrub={(minute) => setClock((c) => ({ ...stopRun(c), t: dayStart(c.t) + minute * MIN }))}
        stamp={utcStamp(t, seconds)}
        scenario={{
          playing: running,
          progress: clock.run ? clock.run.elapsed / SCENARIO_SECONDS : 0,
          duration: SCENARIO_SECONDS,
          onPlay: () => setClock(startRun),
          onStop: () => setClock(stopRun),
          label: "Run reboost scenario",
        }}
      />
      <button type="button" className={CONTROL + " self-end sm:self-center"} onClick={() => setClock((c) => ({ ...stopRun(c), t: Math.floor(Date.now() / 1000) * 1000 }))}>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 4.8V8l2.2 1.4" />
        </svg>
        Now
      </button>
    </div>
  );

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Ground track and footprint"
          subtitle={narrow ? undefined : "Hover the craft, a city or a country"}
          className="lg:col-span-12"
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {burnBadge}
              <Segmented label="Satellite" options={CRAFT_OPTIONS} value={craft} onChange={(id) => onPickCraft(id)} />
            </div>
          }
        >
          <SpaceMap view={view} burn={burn} label={mapLabel} onPickCity={onPickCity} onPickCraft={onPickCraft} />
          {status}
          {transport}
          <MapLegend craft={craft} mode={mode} />
        </Panel>

        <Panel title="Speed" value={Math.round(fix.speed).toLocaleString("en-US")} unit="km/h" className="lg:col-span-4">
          <LiveChart
            packs={GAUGE_PACKS}
            type="angulargauge"
            label={`Gauge of orbital speed: ${Math.round(fix.speed).toLocaleString("en-US")} km/h`}
            className="h-[180px]"
            version={`${chartVersion}-${craft}`}
            build={() => {
              gaugeShown.current = speed;
              const src = gaugeSource(fix.speed, craft, mode);
              return reduced ? { ...src, chart: { ...src.chart, animation: "0" } } : src;
            }}
            onReady={(c) => {
              gauge.current = c;
            }}
          />
          <p className="mt-1 text-center text-xs text-muted">
            {(fix.speed / 3600).toFixed(2)} km/s, so a lap of the Earth takes {period.toFixed(1)} min
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Reading label="Altitude" value={fix.alt.toFixed(1)} unit="km" />
            <Reading label="Mean" value={liveAlt.toFixed(1)} unit="km" />
            <Reading label="Orbits a day" value={(1440 / period).toFixed(1)} />
          </dl>
        </Panel>

        <Panel
          title={`${info.name} altitude, last ${ALT_DAYS} days`}
          subtitle={craft === "telescope" ? "No engine, so it only ever sinks" : "Slow decay, then a reboost burn"}
          className="lg:col-span-8"
          aside={burn && craft === "station" && phase !== "before" ? <Badge tone="warn">Each lap {lapLonger.toFixed(1)} s longer</Badge> : undefined}
        >
          <AltitudeChart
            rows={altRows}
            build={buildAlt}
            version={chartVersion}
            refresh={altRefresh}
            label={`Line chart of ${info.noun}'s mean altitude over the last ${ALT_DAYS} days, now ${liveAlt.toFixed(1)} km, with ${marks.length} reboost burns marked R`}
            className="h-[300px]"
          />
        </Panel>

        <Panel
          title={`Passes over ${city.name}, next 3 days`}
          subtitle={`${visibleCount} of ${passInfo.list.length} visible${passInfo.list.length > passInfo.shown.length ? `, next ${passInfo.shown.length} shown` : ""}`}
          className="lg:col-span-8"
          aside={
            <label className="flex min-w-0 items-center gap-2">
              <span className="sr-only">City</span>
              <select className={SELECT} value={city.id} onChange={(e) => onPickCity(e.target.value)}>
                {[...CITIES]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
          }
        >
          {passInfo.shown.length ? (
            <>
              <GanttFrame
                label={`Gantt chart of the next ${passInfo.shown.length} passes of ${info.noun} over ${city.name}, each bar centred on its highest point`}
                height={ganttHeight}
                frame={ganttFrame}
                build={() => passSource(passInfo.shown, passInfo.shifts, city, mode, narrow)}
              />
              <ol className="sr-only">
                {passInfo.shown.map((p, i) => (
                  <li key={i}>
                    {localWhen(p.rise, city.zone)}, highest {Math.round(p.maxEl)}°, {p.visibleMs > 0 ? "visible" : "not visible"}
                    {passInfo.shifts && passInfo.shifts[i] !== null ? `, change ${fmtShift(passInfo.shifts[i]!)}` : ""}
                  </li>
                ))}
              </ol>
              <PassLegend mode={mode} />
            </>
          ) : (
            <p className="grid h-[200px] place-items-center rounded-xl border border-dashed border-line text-sm text-muted">No passes in the next 3 days</p>
          )}
        </Panel>

        <Panel title="Who can see it now" subtitle={`Inside the ${info.name.toLowerCase()} footprint`} className="lg:col-span-4">
          <WatcherList rows={watchers} empty="No city or tracking station in view" onPick={onPickCity} />
          <p className={LABEL + " mt-5"}>Next over</p>
          {comingUp.length ? (
            <ul className="mt-1.5 grid gap-1">
              {comingUp.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => onPickCity(c.id)} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink transition hover:bg-surface2">
                    <span className="truncate">{c.name}</span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted">in {inTime(c.at - t)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-sm text-muted">No large city on the next orbit</p>
          )}
        </Panel>
      </div>
      <p className="text-xs text-dim">Orbits are simulated with real-world numbers. This is not live tracking data.</p>
    </div>
  );
}
