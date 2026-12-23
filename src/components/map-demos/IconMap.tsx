import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { KpiGrid, KpiTile, LiveChart, Panel, Segmented, useNarrow, usePusher, useReducedMotion, useTick, useWidth, type MapScale } from "@/components/dashboards/kit";
import type { FusionRenderProps } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { getMapDemo } from "@/lib/map-demos";
import type { ChartMode } from "@/lib/skins";
import { BASE_H, BASE_W, MAP_ALIAS, project, sunAt } from "./FollowTheSun.geo";
import { KIND_NAME, KIND_SHORT, OBSERVATORIES, OBSERVATORY_BY_ID, type Kind, type Observatory } from "./IconMap.data";
import { HOST, iconPx, iconSvg, INK, isDark, KIND_COLOR, mapSource, placeIcons, SEA, solarTime, yearRows, yearsSource } from "./IconMap.charts";
import { eventId, Fact, plotIndex, LegendItem, MapChart, ResetButton, Sources, useMapFeed } from "./ExampleKit";

const CHART_PACKS: Pack[] = ["charts"];
const ENTRY = getMapDemo("icon-map");
const KINDS: Kind[] = ["optical", "radio", "waves"];
const ALL = new Set<Kind>(KINDS);
/** The year the page counts years at work to. */
const YEAR = 2026;

/** The part of the world map shown: the whole width, from 72° N to 45° S, which holds every observatory. */
const TOP = project(72, 0).y;
const WIN = { x: 0, y: TOP, w: 2126, h: project(-45, 0).y - TOP };

type Clock = "live" | "day";
const CLOCKS: { value: Clock; label: string }[] = [
  { value: "live", label: "Now" },
  { value: "day", label: "Play a day" },
];

const utcText = (t: number) => new Date(t).toISOString().slice(11, 16);

export default function IconMap() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [kinds, setKinds] = useState<Set<Kind>>(ALL);
  const [selected, setSelected] = useState<string | null>(null);
  const [clock, setClock] = useState<Clock>("live");
  const [now, setNow] = useState(() => Date.now());
  const [offset, setOffset] = useState(0);

  // The sky moves on its own: every 30 seconds for real time, an hour every quarter second while a day plays.
  useTick(() => setNow(Date.now()), 30_000, clock === "live");
  useTick(() => setOffset((h) => (h + 1) % 24), 250, clock === "day");
  const t = clock === "live" ? now : Math.floor(now / 3_600_000) * 3_600_000 + offset * 3_600_000;
  const sun = useMemo(() => sunAt(t), [t]);

  const shown = useMemo(() => OBSERVATORIES.filter((o) => kinds.has(o.kind)), [kinds]);
  const optical = OBSERVATORIES.filter((o) => o.kind === "optical");
  const darkNow = optical.filter((o) => isDark(o, sun));
  // A picked observatory of a hidden kind is let go, so the panel never describes what the map does not show.
  const pick = selected ? (OBSERVATORY_BY_ID.get(selected) ?? null) : null;
  const shownPick = pick && kinds.has(pick.kind) ? pick : null;
  const sel = shownPick?.id ?? null;

  const toggle = (k: Kind) =>
    setKinds((cur) => {
      const next = new Set(cur);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const reset = () => {
    setKinds(ALL);
    setSelected(null);
    setClock("live");
    setOffset(0);
    setNow(Date.now());
  };

  /* The map, sized so the base map fills its box edge to edge; the dark-sky rings ride on an overlay. */
  const [box, boxW] = useWidth<HTMLDivElement>();
  const k = boxW / WIN.w;
  const chartW = Math.round(BASE_W * k);
  const chartH = Math.round(BASE_H * k);
  const s = chartW / BASE_W || 0.5;
  const feed = useMapFeed();
  const latest = useRef((id: string) => setSelected(id));
  useEffect(() => {
    latest.current = (id: string) => setSelected(id.replace(/-site$/, ""));
  });
  const events = useMemo<FusionRenderProps["events"]>(() => {
    const on = () => feed.hold(true);
    const off = () => feed.hold(false);
    return {
      markerClick: (_e, args) => latest.current(eventId(args)),
      entityRollOver: on,
      entityRollOut: off,
      markerRollOver: on,
      markerRollOut: off,
    };
  }, [feed]);
  const mapInput = { kinds, selected: sel, mode, narrow, s };
  const mapKey = `${[...kinds].sort().join(",")}|${sel}|${mode}|${narrow}|${s.toFixed(3)}`;
  useEffect(() => {
    feed.pusher.push(mapKey, () => mapSource(mapInput), true);
  }, [mapKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The years chart. */
  const years = usePusher({ minGap: 150 });
  const kindsKey = [...kinds].sort().join(",");
  useEffect(() => {
    years.push(`${kindsKey}|${sel}|${mode}|${narrow}`, () => yearsSource(kinds, sel, YEAR, mode, narrow), true);
  }, [kindsKey, sel, mode, narrow, years, kinds]);
  const rowsRef = useRef(yearRows(kinds));
  useEffect(() => {
    rowsRef.current = yearRows(kinds);
  });
  const yearEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const o = rowsRef.current[plotIndex(args)];
        if (o) setSelected(o.id);
      },
    }),
    [],
  );

  const choose = useCallback((id: string) => setSelected((cur) => (cur === id ? null : id)), []);
  const highest = shown.filter((o) => o.height !== null).sort((a, b) => b.height! - a.height!)[0];
  const oldest = [...shown].sort((a, b) => a.firstLight - b.firstLight)[0];
  const label = `World map of ${shown.length} observatories, ${darkNow.length} of the optical telescopes under a dark sky`;

  return (
    <div className="space-y-4">
      <Panel title="The world's great observatories" subtitle={`${OBSERVATORIES.length} at work today, by kind`} aside={<ResetButton onReset={reset} />}>
        <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Kinds of observatory shown">
          {KINDS.map((kind) => {
            const on = kinds.has(kind);
            const count = OBSERVATORIES.filter((o) => o.kind === kind).length;
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(kind)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-brand pointer-coarse:h-10",
                  on ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:border-muted hover:text-ink",
                )}
              >
                <KindIcon kind={kind} mode={mode} dim={!on} />
                {narrow ? KIND_SHORT[kind] : KIND_NAME[kind]}
                <span className="font-mono text-[11px] tabular-nums text-dim">{count}</span>
              </button>
            );
          })}
        </div>
        <div ref={box} className="relative w-full overflow-hidden rounded-xl" style={{ height: Math.round(WIN.h * k) || 320, backgroundColor: SEA[mode] }}>
          {boxW > 0 && (
            <div className="absolute" style={{ left: -WIN.x * k, top: -WIN.y * k, width: chartW, height: chartH }}>
              <MapChart alias={MAP_ALIAS} label={label} width={chartW} height={chartH} build={() => mapSource(mapInput)} onReady={feed.attach} events={events} />
              {feed.scale && <DarkSky list={shown.filter((o) => o.kind === "optical" && isDark(o, sun))} all={shown} s={s} scale={feed.scale} width={chartW} height={chartH} mode={mode} narrow={narrow} still={reduced} />}
            </div>
          )}
          {shown.length === 0 && <p className="absolute inset-0 grid place-items-center text-sm text-muted">Turn on a kind of observatory to see it on the map</p>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Segmented label="Sky clock" options={CLOCKS} value={clock} onChange={setClock} />
          <p className="text-sm text-ink">
            <span className="font-mono tabular-nums">{utcText(t)} UTC</span>
            <span className="text-muted">
              {" "}
              {darkNow.length} of {optical.length} optical telescopes under a dark sky
            </span>
          </p>
        </div>
        <p className="mt-2 text-xs text-muted">Click an icon or a bar for its story. Turn a kind on or off with the buttons above the map</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4" aria-label="Legend">
          {KINDS.map((kind) => (
            <LegendItem key={kind} mark={<KindIcon kind={kind} mode={mode} />}>
              {KIND_SHORT[kind]}
            </LegendItem>
          ))}
          <LegendItem mark={<RingMark mode={mode} />}>Dark sky now</LegendItem>
          <LegendItem mark={<SiteMark mode={mode} />}>Moved aside, with a line to its site</LegendItem>
          <LegendItem mark={<span className="h-3 w-5 rounded-sm" style={{ backgroundColor: HOST[1][mode] }} />}>Host country</LegendItem>
        </ul>
      </Panel>

      <KpiGrid count={4}>
        <KpiTile label="Shown" value={String(shown.length)} unit={`of ${OBSERVATORIES.length}`} note={kinds.size === 3 ? "Every kind" : kinds.size === 0 ? "No kind turned on" : `${kinds.size} of 3 kinds`} />
        <KpiTile label="Dark sky now" value={String(darkNow.length)} unit={`of ${optical.length}`} note={names(darkNow) || "Daylight or twilight at all of them"} />
        <KpiTile label="Highest" value={highest ? highest.height!.toLocaleString("en-US") : "None"} unit={highest ? "m" : undefined} note={highest?.short ?? "Nothing shown"} />
        <KpiTile label="Longest at work" value={oldest ? String(YEAR - oldest.firstLight) : "None"} unit={oldest ? "years" : undefined} note={oldest ? `${oldest.short}, since ${oldest.firstLight}` : "Nothing shown"} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title={shownPick ? shownPick.name : "Pick an observatory"} subtitle={shownPick ? `${KIND_SHORT[shownPick.kind]}, ${shownPick.country}` : "On the map, in the chart or below"} className="lg:col-span-5">
          {shownPick ? <Detail o={shownPick} t={t} sun={sun} mode={mode} /> : <p className="text-sm text-muted">Each icon shows a kind of instrument. The ring marks an optical telescope under a dark sky right now.</p>}
          <h4 className="mt-4 text-xs font-semibold text-ink">Observatories shown</h4>
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Observatories shown">
            {shown.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => choose(o.id)}
                  aria-pressed={sel === o.id}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs transition focus-visible:outline-2 focus-visible:outline-brand pointer-coarse:h-10",
                    sel === o.id ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:border-muted hover:text-ink",
                  )}
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: KIND_COLOR[o.kind][mode] }} aria-hidden="true" />
                  {o.short}
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Years at work" subtitle="Labelled with the year of first light" className="lg:col-span-7">
          <div style={{ height: Math.max(220, shown.length * 22 + 60) }}>
            <LiveChart
              packs={CHART_PACKS}
              type="bar2d"
              label="Years each observatory has been at work, labelled with its year of first light"
              className="h-full w-full"
              interactive
              version={kindsKey}
              build={() => yearsSource(kinds, sel, YEAR, mode, narrow)}
              onReady={years.attach}
              events={yearEvents}
            />
          </div>
        </Panel>
      </div>
      <Sources sources={ENTRY?.sources ?? []} note={ENTRY?.note} />
    </div>
  );
}

/** "Keck", "Keck and VLT" or "Keck and 3 more". */
function names(list: Observatory[]): string {
  if (list.length <= 2) return list.map((o) => o.short).join(" and ");
  return `${list[0].short} and ${list.length - 1} more`;
}

function Detail({ o, t, sun, mode }: { o: Observatory; t: number; sun: ReturnType<typeof sunAt>; mode: ChartMode }) {
  const dark = isDark(o, sun);
  const sky = o.kind === "optical" ? (dark ? "Dark sky, observing" : "Waiting for night") : "Works day and night";
  return (
    <>
      <p className="flex items-center gap-2 text-sm text-ink">
        <KindIcon kind={o.kind} mode={mode} />
        {o.site}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <Fact label="Size" value={o.size} />
        <Fact label="Height" value={o.height === null ? "Near sea level" : `${o.approx ? "About " : ""}${o.height.toLocaleString("en-US")}`} unit={o.height === null ? undefined : "m"} />
        <Fact label="First light" value={String(o.firstLight)} />
        <Fact label="Local solar time" value={solarTime(o.lon, t)} />
      </dl>
      <p className={cn("mt-3 text-xs font-medium", o.kind === "optical" && dark ? "text-ink" : "text-muted")}>{sky}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{o.fact}</p>
    </>
  );
}

function KindIcon({ kind, mode, dim = false }: { kind: Kind; mode: ChartMode; dim?: boolean }) {
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(iconSvg(kind, mode, mode === "dark" ? "#14161d" : "#ffffff"))}`;
  return <img src={src} alt="" width={20} height={20} className={cn("size-5 shrink-0", dim && "opacity-40 grayscale")} />;
}

function RingMark({ mode }: { mode: ChartMode }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <circle cx="9" cy="9" r="7" fill="none" stroke={KIND_COLOR.optical[mode]} strokeWidth="2" strokeDasharray="3 2" />
    </svg>
  );
}

function SiteMark({ mode }: { mode: ChartMode }) {
  return (
    <svg width="22" height="12" viewBox="0 0 22 12">
      <line x1="3" y1="9" x2="17" y2="3" stroke={INK[mode]} strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="3" cy="9" r="2" fill={INK[mode]} />
    </svg>
  );
}

/** A turning ring around each optical telescope under a dark sky, over the map in its own pixels. */
function DarkSky({
  list,
  all,
  s,
  scale,
  width,
  height,
  mode,
  narrow,
  still,
}: {
  list: Observatory[];
  all: Observatory[];
  s: number;
  scale: MapScale;
  width: number;
  height: number;
  mode: ChartMode;
  narrow: boolean;
  still: boolean;
}) {
  const px = iconPx(narrow);
  const at = new Map(placeIcons(all, px, s).map((p) => [p.o.id, p.icon]));
  const r = px * 0.82;
  return (
    <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
      {list.map((o) => {
        const p = at.get(o.id);
        if (!p) return null;
        const x = p.x * scale.s + scale.tx;
        const y = p.y * scale.s + scale.ty;
        return (
          <circle key={o.id} cx={x} cy={y} r={r} fill="none" stroke={KIND_COLOR.optical[mode]} strokeWidth="2" strokeDasharray="4 3">
            {!still && <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="8s" repeatCount="indefinite" />}
          </circle>
        );
      })}
    </svg>
  );
}
