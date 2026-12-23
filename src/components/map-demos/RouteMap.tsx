import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { CONTROL, KpiGrid, KpiTile, LiveChart, Panel, Segmented, useNarrow, usePusher, useReducedMotion, useTick, useWidth, type MapScale } from "@/components/dashboards/kit";
import type { FusionRenderProps } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { BASE_H, BASE_W, MAP_ALIAS, project } from "./FollowTheSun.geo";
import { getMapDemo } from "@/lib/map-demos";
import { JOURNEY_BY_ID, JOURNEYS, type JourneyId } from "./RouteMap.data";
import { dateText, dayOf, fmtDays, MODELS, pathRuns, positionAt, type PathPoint, type Position } from "./RouteMap.model";
import { INK, JOURNEY_COLOR, legsSource, mapSource, MODE_WORD, progressSource, SEA, stopAhead, stopTint, SURFACE } from "./RouteMap.charts";
import { eventId, Fact, plotIndex, LegendItem, LineMark, MapChart, ResetButton, Sources, useMapFeed } from "./ExampleKit";

type Pick = "all" | JourneyId;
type Speed = 1 | 4 | 12;

const IDS: JourneyId[] = JOURNEYS.map((j) => j.id);
const ENTRY = getMapDemo("route-map");
const CHART_PACKS: Pack[] = ["charts"];
const TICK_MS = 100;

/** The part of the world map the page shows: the whole width, from 80° N to 20° S, where all three routes run. */
const TOP = project(80, 0).y;
const WIN = { x: 0, y: TOP, w: 2126, h: project(-20, 0).y - TOP };

const PICKS: { value: Pick; label: string }[] = [
  { value: "all", label: "All three" },
  ...JOURNEYS.map((j) => ({ value: j.id as Pick, label: `${j.short} ${j.year}` })),
];
const PICKS_SHORT: { value: Pick; label: string }[] = [{ value: "all", label: "All" }, ...JOURNEYS.map((j) => ({ value: j.id as Pick, label: j.short }))];
const SPEEDS: { value: string; label: string }[] = [
  { value: "1", label: "1×" },
  { value: "4", label: "4×" },
  { value: "12", label: "12×" },
];

const shownOf = (pick: Pick): JourneyId[] => (pick === "all" ? IDS : [pick]);
const endOf = (shown: JourneyId[]) => Math.max(...shown.map((id) => MODELS[id].hours));

/** What a traveller is doing at this moment, in a few words. */
function statusOf(id: JourneyId, pos: Position): string {
  const m = MODELS[id];
  if (pos.done) return `Home in ${m.journey.total}`;
  if (pos.stop) return pos.stop.index === 0 ? `Setting off from ${pos.stop.name}` : `At ${pos.stop.name}`;
  const leg = m.legs[pos.leg];
  return `${leg.from.name} to ${leg.to.name}, ${MODE_WORD[leg.mode]}`;
}

export default function RouteMap() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [pick, setPick] = useState<Pick>("all");
  const [hours, setHours] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [speed, setSpeed] = useState<Speed>(4);
  const [selected, setSelected] = useState<string | null>(null);
  const shown = useMemo(() => shownOf(pick), [pick]);
  const end = endOf(shown);
  const day = Math.min(dayOf(hours), Math.ceil(end / 24));

  useTick(
    () => {
      const next = Math.min(end, hours + speed * 24 * (TICK_MS / 1000));
      setHours(next);
      if (next >= end) setPlaying(false);
    },
    TICK_MS,
    playing,
  );

  const positions = useMemo(() => Object.fromEntries(shown.map((id) => [id, positionAt(MODELS[id], hours)])) as Partial<Record<JourneyId, Position>>, [shown, hours]);

  /* Choosing a journey or a stop. A stop moves the clock to its arrival and stops it there. */
  const choose = useCallback((next: Pick) => {
    setPick(next);
    setSelected(null);
    setHours((h) => Math.min(h, endOf(shownOf(next))));
  }, []);
  const chooseStop = useCallback((key: string) => {
    const [id, stopId] = key.split(":") as [JourneyId, string];
    const stop = MODELS[id]?.stops.find((s) => s.id === stopId);
    if (!stop) return;
    setPick((p) => (p === "all" || p === id ? id : p));
    setSelected(key);
    setHours(stop.in);
    // Hold the clock there, so the panel and the charts describe that stop until Play.
    setPlaying(false);
  }, []);
  const reset = () => {
    setPick("all");
    setSelected(null);
    setHours(0);
    setSpeed(4);
    setPlaying(!reduced);
  };
  const playPause = () => {
    if (!playing && hours >= end) setHours(0);
    setPlaying((p) => !p);
  };

  /* The map: drawn again only when what it shows changes; the travellers move on an overlay. */
  const [box, boxW] = useWidth<HTMLDivElement>();
  const k = boxW / WIN.w;
  const chartW = Math.round(BASE_W * k);
  const chartH = Math.round(BASE_H * k);
  const feed = useMapFeed();
  const latest = useRef(chooseStop);
  useEffect(() => {
    latest.current = chooseStop;
  });
  const events = useMemo<FusionRenderProps["events"]>(() => {
    const on = () => feed.hold(true);
    const off = () => feed.hold(false);
    return {
      // A stop opens itself; a point on a route, or the line between two, opens the stop it leads to.
      markerClick: (_e, args) => {
        const id = eventId(args);
        const key = id.includes(":") ? id : stopAhead(id);
        if (key) latest.current(key);
      },
      connectorClick: (_e, args) => {
        const key = stopAhead(String((args as { toMarkerId?: string } | undefined)?.toMarkerId ?? ""));
        if (key) latest.current(key);
      },
      entityRollOver: on,
      entityRollOut: off,
      markerRollOver: on,
      markerRollOut: off,
      connectorRollOver: on,
      connectorRollOut: off,
    };
  }, [feed]);
  const mapInput = { shown, selectedStop: selected, mode, narrow };
  const mapKey = `${shown.join(",")}|${selected}|${mode}|${narrow}`;
  useEffect(() => {
    feed.pusher.push(mapKey, () => mapSource(mapInput), true);
  }, [mapKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Linked charts. */
  const progress = usePusher({ minGap: 400 });
  const legs = usePusher({ minGap: 200 });
  const single = shown.length === 1 ? MODELS[shown[0]] : null;
  const focusLeg = single ? (selected ? Math.max(0, (single.stops.find((s) => `${single.journey.id}:${s.id}` === selected)?.index ?? 1) - 1) : positions[single.journey.id]!.leg) : -1;
  useEffect(() => {
    // The line for the day under way grows with the clock, so it is redrawn about twice a day of the journey.
    progress.push(`${shown.join(",")}|${Math.round(hours / 12)}|${mode}|${narrow}`, () => progressSource(shown, hours, mode, narrow));
  }, [shown, hours, mode, narrow, progress]);
  useEffect(() => {
    legs.push(`${shown.join(",")}|${focusLeg}|${mode}|${narrow}`, () => legsSource(shown, focusLeg, mode, narrow), true);
  }, [shown, focusLeg, mode, narrow, legs]);
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });

  const legEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const index = plotIndex(args);
        if (!Number.isFinite(index)) return;
        const current = shownRef.current;
        if (current.length > 1) choose(IDS[index]);
        else {
          const leg = MODELS[current[0]].legs[index];
          if (leg) latest.current(`${current[0]}:${leg.to.id}`);
        }
      },
    }),
    [choose],
  );
  /* The stop the side panel describes: the one picked, else where the traveller is or was last. */
  const focus = useMemo(() => {
    if (!single) return null;
    const id = single.journey.id;
    const picked = selected ? single.stops.find((s) => `${id}:${s.id}` === selected) : null;
    if (picked) return picked;
    const pos = positions[id]!;
    return pos.stop ?? single.stops[Math.max(0, single.stops.findIndex((s) => s.in > hours) - 1)];
  }, [single, selected, positions, hours]);

  const label = `World map of ${shown.map((id) => `${MODELS[id].journey.name}'s ${MODELS[id].journey.year} journey`).join(", ")}, day ${day} of the clock`;

  return (
    <div className="space-y-4">
      <Panel
        title="Around the world, faster"
        subtitle="Three record journeys, 1889 to 1933"
        aside={<Segmented label="Journey" options={narrow ? PICKS_SHORT : PICKS} value={pick} onChange={choose} />}
      >
        <div ref={box} className="relative w-full overflow-hidden rounded-xl" style={{ height: Math.round(WIN.h * k) || 300, backgroundColor: SEA[mode] }}>
          {boxW > 0 && (
            <div className="absolute" style={{ left: -WIN.x * k, top: -WIN.y * k, width: chartW, height: chartH }}>
              <MapChart alias={MAP_ALIAS} label={label} width={chartW} height={chartH} build={() => mapSource(mapInput)} onReady={feed.attach} events={events} />
              {feed.scale && <Travellers shown={shown} positions={positions} scale={feed.scale} width={chartW} height={chartH} mode={mode} narrow={narrow} glide={playing && !reduced} />}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-2 sm:gap-3 sm:p-3">
          <button type="button" onClick={playPause} className={CONTROL} aria-pressed={!playing}>
            <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
              {playing ? (
                <>
                  <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
                </>
              ) : (
                <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
              )}
            </svg>
            {playing ? "Pause" : hours >= end ? "Replay" : "Play"}
          </button>
          <span className="flex items-center gap-2">
            <span className="text-xs text-muted" aria-hidden="true">
              Days a second
            </span>
            <Segmented label="Days a second" options={SPEEDS} value={String(speed)} onChange={(v) => setSpeed(Number(v) as Speed)} />
          </span>
          <label className="flex min-w-48 flex-1 items-center gap-3 px-2">
            <span className="sr-only">Day of the journey</span>
            <input
              type="range"
              min={0}
              max={Math.ceil(end)}
              step={1}
              value={Math.round(hours)}
              aria-valuetext={`Day ${day}`}
              onChange={(e) => {
                setHours(Number(e.target.value));
                setSelected(null);
              }}
              className="h-8 w-full cursor-pointer accent-brand pointer-coarse:h-10"
            />
            <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums text-ink">Day {day}</span>
          </label>
          <ResetButton onReset={reset} />
        </div>
        <p className="mt-2 text-xs text-muted">Pick a journey to follow it. Click a stop or a route on the map, or a stop in the list, for what happened there</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4" aria-label="Legend">
          {shown.map((id) => (
            <LegendItem key={id} mark={<LineMark color={JOURNEY_COLOR[id][mode]} />}>
              {MODELS[id].journey.name}, {MODELS[id].journey.year}
            </LegendItem>
          ))}
          {shown.includes("bly") && <LegendItem mark={<LineMark color={INK[mode]} dashed />}>By train</LegendItem>}
          <LegendItem mark={<StopMark mode={mode} />}>Stop</LegendItem>
          <LegendItem mark={<StopMark mode={mode} ring />}>Start and finish</LegendItem>
          <LegendItem mark={<span className="h-3 w-5 rounded-sm" style={{ backgroundColor: stopTint(shown, mode) }} />}>Country with a stop</LegendItem>
        </ul>
      </Panel>

      {single ? (
        <KpiGrid count={4}>
          <KpiTile label="Around the world in" value={narrow ? single.journey.totalShort : single.journey.total} note={single.journey.traveller} />
          <KpiTile label="Distance" value={Math.round(single.journey.km).toLocaleString("en-US")} unit="km" note="The total most sources give" />
          <KpiTile label="Average speed" value={(single.journey.km / single.hours).toFixed(0)} unit="km/h" note="Stops included" />
          <KpiTile label="Stops" value={String(single.stops.length - 2)} note={`Longest, ${longestWait(single.journey.id)}`} />
        </KpiGrid>
      ) : (
        <KpiGrid count={4}>
          {JOURNEYS.map((j) => (
            <KpiTile key={j.id} label={`${j.name}, ${j.year}`} value={narrow ? j.totalShort : j.total} note={j.summary} />
          ))}
          <KpiTile label="Faster" value={`${(MODELS.bly.hours / MODELS.post.hours).toFixed(1)}×`} note="Post against Bly, 44 years apart" />
        </KpiGrid>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {single && focus ? (
          <Panel title={focus.name} subtitle={`${single.journey.name}, ${focus.country}`} className="lg:col-span-5">
            <p className="text-sm text-ink">
              <span className="text-muted">Now, day {day}: </span>
              {lower(statusOf(single.journey.id, positions[single.journey.id]!))}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <Fact label={focus.index === 0 ? "Set off" : "Arrived"} value={dateText(focus.index === 0 ? focus.depart : focus.arrive)} />
              <Fact label="Left" value={focus.depart && focus.index > 0 ? dateText(focus.depart) : focus.index === 0 ? "Start" : "Finish"} />
              <Fact label="Day of the journey" value={String(focus.day)} />
              <Fact label="Got there" value={focus.index === 0 ? "Start" : (focus.by ?? MODE_WORD[focus.mode ?? "ship"])} />
            </dl>
            {focus.fact && <p className="mt-3 text-sm leading-6 text-muted">{focus.fact}</p>}
            <h4 className="mt-4 text-xs font-semibold text-ink">Every stop</h4>
            <ol className="mt-2 flex flex-wrap gap-1.5" aria-label={`Stops of ${single.journey.name}`}>
              {single.stops.map((s) => {
                const key = `${single.journey.id}:${s.id}`;
                const on = focus.id === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => chooseStop(key)}
                      aria-current={on || undefined}
                      aria-label={`${s.name}, day ${s.day}`}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs transition focus-visible:outline-2 focus-visible:outline-brand pointer-coarse:h-10",
                        on ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:border-muted hover:text-ink",
                      )}
                    >
                      {s.name}
                      <span className="font-mono text-[10px] tabular-nums text-dim">{s.day}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>
        ) : (
          <Panel title={`Day ${day}`} subtitle="Where each traveller is" className="lg:col-span-5">
            <ul className="space-y-2">
              {JOURNEYS.map((j) => (
                <li key={j.id}>
                  <button
                    type="button"
                    onClick={() => choose(j.id)}
                    className="flex w-full items-start gap-3 rounded-xl border border-line bg-surface2 px-3 py-2.5 text-left transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: JOURNEY_COLOR[j.id][mode] }} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">
                        {j.name}, {j.year}
                      </span>
                      <span className="block text-xs text-muted">{statusOf(j.id, positions[j.id]!)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Pick a traveller for their stops and what happened at each</p>
          </Panel>
        )}
        <Panel title="Distance along the route" subtitle="By the end of each day" className="lg:col-span-7">
          <LiveChart
            packs={CHART_PACKS}
            type="msline"
            label="Distance each traveller had covered by the end of each day"
            className="h-[300px] w-full"
            build={() => progressSource(shown, hours, mode, narrow)}
            onReady={progress.attach}
          />
        </Panel>
        <Panel title={single ? "Moving and waiting, leg by leg" : "Moving and waiting"} subtitle="Days" className="lg:col-span-12">
          <div style={{ height: Math.max(200, (single ? single.legs.length : JOURNEYS.length) * 26 + 70) }}>
            <LiveChart
              packs={CHART_PACKS}
              type="stackedbar2d"
              label={single ? `Days moving and days waiting on each leg of ${single.journey.name}'s journey` : "Days moving and days waiting for each journey"}
              className="h-full w-full"
              interactive
              version={shown.join(",")}
              build={() => legsSource(shown, focusLeg, mode, narrow)}
              onReady={legs.attach}
              events={legEvents}
            />
          </div>
          <p className="mt-2 text-xs text-muted">{single ? "Click a bar for that stop" : "Click a bar to follow that journey"}</p>
        </Panel>
      </div>
      <Sources sources={ENTRY?.sources ?? []} note={ENTRY?.note} />
    </div>
  );
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function longestWait(id: JourneyId): string {
  const legs = MODELS[id].legs;
  const top = legs.reduce((a, b) => (b.wait > a.wait ? b : a), legs[0]);
  return `${top.to.name}, ${fmtDays(top.wait)}`;
}

function StopMark({ mode, ring = false }: { mode: ChartMode; ring?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14">
      <circle cx="7" cy="7" r={ring ? 5 : 4} fill={ring ? SURFACE[mode] : INK[mode]} stroke={ring ? INK[mode] : SURFACE[mode]} strokeWidth={ring ? 2 : 1.2} />
    </svg>
  );
}

/** The travellers and the road behind them, drawn over the map in its own pixels so they move without a redraw. */
function Travellers({
  shown,
  positions,
  scale,
  width,
  height,
  mode,
  narrow,
  glide,
}: {
  shown: JourneyId[];
  positions: Partial<Record<JourneyId, Position>>;
  scale: MapScale;
  width: number;
  height: number;
  mode: ChartMode;
  narrow: boolean;
  glide: boolean;
}) {
  const px = (p: { x: number; y: number }) => [p.x * scale.s + scale.tx, p.y * scale.s + scale.ty] as const;
  const line = (run: PathPoint[]) => run.map((p, i) => `${i ? "L" : "M"}${px(p)[0].toFixed(1)},${px(p)[1].toFixed(1)}`).join("");
  const r = narrow ? 4.5 : 6.5;
  return (
    <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
      {shown.map((id) => {
        const pos = positions[id];
        if (!pos) return null;
        const m = MODELS[id];
        const done = pathRuns([...m.path.slice(0, pos.passed + 1), pos.at]);
        const color = JOURNEY_COLOR[id][mode];
        return (
          <g key={id}>
            {done.map((run, i) => (
              <path key={i} d={line(run)} fill="none" stroke={color} strokeWidth={narrow ? 2 : 3} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </g>
        );
      })}
      {shown.map((id) => {
        const pos = positions[id];
        if (!pos) return null;
        const [x, y] = px(pos.at);
        const color = JOURNEY_COLOR[id][mode];
        return (
          <g key={id} style={{ transform: `translate(${x}px, ${y}px)`, transition: glide ? `transform ${TICK_MS}ms linear` : undefined }}>
            {pos.stop && !pos.done && <circle r={r * 2} fill={color} opacity="0.22" />}
            <circle r={r} fill={color} stroke={SURFACE[mode]} strokeWidth="2" />
            {!narrow && (
              <text x={r + 5} y={4} fontSize="12" fontWeight="600" fill={INK[mode]} stroke={SEA[mode]} strokeWidth="3" paintOrder="stroke">
                {JOURNEY_BY_ID.get(id)!.short}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
