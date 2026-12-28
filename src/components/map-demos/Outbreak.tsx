import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, KpiGrid, KpiTile, LiveChart, MAP_REDRAW_GAP, Panel, Segmented, TransportBar, useNarrow, usePusher, useReducedMotion, useScenario, useTick, useWidth, type Speed, type Status } from "@/components/dashboards/kit";
import { COUNTRIES, COUNTRY_INDEX, ORIGIN, VARIANT_HUB, WORLD_ALIAS, worldSize } from "@/components/map-demos/Outbreak.geo";
import {
  DAYS,
  dateOf,
  getTimeline,
  per100k,
  regionModel,
  summarize,
  VARIANT,
  VARIANT_DAY,
  VIRUS,
  weekChange,
  type Series,
  type Timeline,
} from "@/components/map-demos/Outbreak.sim";
import { BAR, blankSource, compact, fmt, LINE, INK, rankRows, rankSource, rate, regionSource, worldSource, type Rank, type RankRow } from "@/components/map-demos/Outbreak.charts";
import { ChartKey, FirstCases, LABEL, MapChart, MapKey, Pill, TimeChart, type LogItem } from "@/components/map-demos/Outbreak.parts";

const BAR_PACKS: Pack[] = ["charts"];
/** Countries with a regional map, for the keyboard and small screens. */
const COUNTRY_MENU: [number, string][] = COUNTRIES.map((c, i) => [i, c.name] as [number, string])
  .filter(([i]) => COUNTRIES[i].alias)
  .sort((a, b) => a[1].localeCompare(b[1]));
const TICK_MS = 100;
const SCENARIO_SECONDS = 60;

/**
 * The scenario's pace: the first 210 days in 30 seconds, the variant's first three weeks in
 * slow motion so its travel links can be read, then the second wave to the end.
 */
function scenarioDay(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  const d = p < 0.5 ? (p / 0.5) * 210 : p < 0.7 ? 210 + ((p - 0.5) / 0.2) * 30 : 240 + ((p - 0.7) / 0.3) * (DAYS - 1 - 240);
  return Math.min(DAYS - 1, Math.floor(d));
}

/** Where the time-lapse opens: the virus is in every country, and the wave still rises. The slider goes back to the first case. */
const START_DAY = 110;

const pct = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(Math.round(x * 100))}%`;

function headline(tl: Timeline, day: number, s: Series, place: string, country: number | null): { title: string; detail: string } {
  const sum = summarize(tl, day);
  const wc = weekChange(s, day);
  const variantOn = tl.variant && day >= VARIANT_DAY;
  if (variantOn && day < VARIANT_DAY + 7) {
    return {
      title: `New variant ${VARIANT} identified in ${VARIANT_HUB.city}, Germany`,
      detail: sum.withVariant > 1 ? `Reported in ${sum.withVariant} countries so far, most of them linked to travel through ${VARIANT_HUB.city}` : "Genetic sequencing finds a faster-spreading strain",
    };
  }
  if (country === null && day < 12) return { title: `First cases of the ${VIRUS} reported in ${ORIGIN.city}`, detail: "No other country has reported a case yet" };
  const share = Math.round(s.variant[day] * 100);
  const trend = wc === null ? "New cases still few" : wc > 0.1 ? "New cases rising" : wc < -0.1 ? "New cases falling" : "New cases level";
  const where = country === null ? "worldwide" : `in ${place}`;
  if (variantOn && share >= 50) return { title: `${VARIANT} now makes up ${share}% of new cases ${where}`, detail: `${trend}, ${wc === null ? "" : `${pct(wc)} on the week before. `}Reported in ${sum.withVariant} countries` };
  if (variantOn) return { title: `${VARIANT} reported in ${sum.withVariant} countries`, detail: `${trend} ${where}. The variant is ${share}% of new cases ${where}` };
  if (country === null) {
    return {
      title: `${trend} worldwide`,
      detail: sum.reporting < COUNTRIES.length ? `Cases reported in ${sum.reporting} of ${COUNTRIES.length} countries. Rising in ${sum.rising}, falling in ${sum.falling}` : `Rising in ${sum.rising} countries, falling in ${sum.falling}`,
    };
  }
  return { title: `${trend} in ${place}`, detail: wc === null ? "Too few cases for a weekly trend" : `${pct(wc)} on the week before` };
}

function spark(s: Series, day: number): number[] {
  const out: number[] = [];
  for (let t = Math.max(0, day - 59); t <= day; t += 2) out.push(s.avg7[t]);
  return out;
}

type MapInstance = FusionChartInstance & {
  getEntityList?: () => { id: string; originalId?: string; label?: string }[];
};

export default function Outbreak() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [variant, setVariant] = useState(false);
  const tl = useMemo(() => getTimeline(variant), [variant]);

  /* Time: the transport's own position, or the scenario's while it runs. */
  const [pos, setPos] = useState(START_DAY);
  const exact = useRef(START_DAY);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const scenario = useScenario(SCENARIO_SECONDS, TICK_MS);
  const day = scenario.playing ? scenarioDay(scenario.progress) : scenario.done ? DAYS - 1 : pos;

  const jump = useCallback((d: number) => {
    const v = Math.max(0, Math.min(DAYS - 1, Math.round(d)));
    exact.current = v;
    setPos(v);
  }, []);

  useTick(
    () => {
      const next = Math.min(DAYS - 1, exact.current + speed * (TICK_MS / 1000));
      exact.current = next;
      const d = Math.floor(next);
      setPos((p) => (p === d ? p : d));
      if (next >= DAYS - 1) setPlaying(false);
    },
    TICK_MS,
    playing && !scenario.playing,
  );

  /* Drill-down: a country's own map, the time-lapse carried on by region. */
  const [drill, setDrill] = useState<number | null>(null);
  const [entities, setEntities] = useState<{ id: string; label: string }[] | null>(null);
  const regions = useMemo(() => (drill !== null && entities ? regionModel(tl, drill, entities) : null), [tl, drill, entities]);
  const country = drill === null ? null : COUNTRIES[drill];
  const series: Series = drill === null ? tl.world : tl.countries[drill];
  const place = country ? country.name : "world";

  const openCountry = useCallback((i: number) => {
    if (!COUNTRIES[i]?.alias) return;
    setEntities(null);
    setDrill(i);
  }, []);
  const back = useCallback(() => {
    setDrill(null);
    setEntities(null);
  }, []);

  /* The world map. */
  const [boxRef, width] = useWidth<HTMLDivElement>();
  // Sizes snap to 24 px steps, so a resize redraws the map a few times rather than on every pixel.
  const snapped = Math.floor(width / 24) * 24;
  const { chartWidth, height: mapHeight } = snapped ? worldSize(snapped) : { chartWidth: 0, height: 0 };
  const world = usePusher({ minGap: MAP_REDRAW_GAP, steady: true });
  const worldFrame = useRef<{ key: string; build: () => object }>({ key: "", build: () => ({}) });
  const worldKey = `${variant}|${day}|${mode}|${narrow}|${Math.round(width / 40)}`;
  useEffect(() => {
    worldFrame.current = { key: worldKey, build: () => worldSource({ tl, day, mode, width, narrow }) };
  });
  const autoStarted = useRef(false);

  useEffect(() => {
    if (drill === null) world.push(worldFrame.current.key, worldFrame.current.build);
  }, [worldKey, drill, world]);

  const onWorldReady = useCallback(
    (chart: FusionChartInstance) => {
      world.attach(chart as MapInstance);
      world.push(worldFrame.current.key, worldFrame.current.build);
      if (!autoStarted.current) {
        autoStarted.current = true;
        // With reduced motion the time-lapse waits for Play, parked at the first wave's peak.
        if (reduced) jump(140);
        else setPlaying(true);
      }
    },
    [world, reduced, jump],
  );

  const open = useRef(openCountry);
  useEffect(() => {
    open.current = openCountry;
  });
  const worldEvents = useMemo(
    () => ({
      entityClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "");
        const i = COUNTRY_INDEX[id] ?? COUNTRY_INDEX[id.toUpperCase()];
        if (i !== undefined) open.current(i);
      },
      markerClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        if (id.startsWith("c")) open.current(Number(id.slice(1)));
      },
      // A travel link opens the country it reached.
      connectorClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { toMarkerId?: string } | undefined)?.toMarkerId ?? "").toLowerCase();
        if (id.startsWith("c")) open.current(Number(id.slice(1)));
      },
    }),
    [],
  );

  /* The country map. */
  const regionPusher = usePusher({ minGap: MAP_REDRAW_GAP, steady: true });
  const regionFrame = useRef<{ key: string; build: () => object } | null>(null);
  const regionKey = regions ? `${drill}|${variant}|${day}|${mode}|${narrow}` : "";
  useEffect(() => {
    regionFrame.current = regions ? { key: regionKey, build: () => regionSource({ model: regions, tl, day, mode, narrow }) } : null;
  });

  useEffect(() => {
    if (regionFrame.current) regionPusher.push(regionFrame.current.key, regionFrame.current.build);
  }, [regionKey, regionPusher]);

  const onCountryReady = useCallback(
    (chart: FusionChartInstance) => {
      const map = chart as MapInstance;
      regionPusher.attach(map);
      const list = map.getEntityList?.() ?? [];
      const seen = new Set<string>();
      const ents = list
        .map((e) => ({ id: String(e.originalId ?? e.id), label: String(e.label ?? e.id) }))
        .filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
      setEntities(ents);
    },
    [regionPusher],
  );

  /* Top 10, re-sorted every frame. */
  const [rank, setRank] = useState<Rank>("total");
  const rows: RankRow[] = useMemo(() => {
    if (drill === null) return rankRows(tl.countries, COUNTRIES.map((c) => c.short), day, rank);
    return regions ? rankRows(regions.series, regions.names, day, rank) : [];
  }, [tl, drill, regions, day, rank]);
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  });
  const bars = usePusher({ minGap: 1000 });
  const barVersion = `${mode}-${narrow}`;
  const barKey = `${barVersion}|${rank}|${rows.map((r) => `${r.index}:${Math.round(r.value * 10)}`).join(",")}`;
  const onBarsReady = useCallback(
    (chart: FusionChartInstance) => {
      bars.attach(chart);
    },
    [bars],
  );
  useEffect(() => {
    bars.push(barKey, () => rankSource(rowsRef.current, rank, mode, narrow));
  }, [barKey, bars, rank, mode, narrow]);
  const drillRef = useRef(drill);
  useEffect(() => {
    drillRef.current = drill;
  });
  const barEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const index = (args as { dataIndex?: number } | undefined)?.dataIndex;
        const row = typeof index === "number" ? rowsRef.current[index] : undefined;
        if (row && drillRef.current === null) open.current(row.index);
      },
    }),
    [],
  );

  /* Transport. */
  const stopScenarioAt = (d: number) => {
    scenario.stop();
    jump(d);
  };
  const onPlayPause = () => {
    if (scenario.playing || scenario.done) {
      stopScenarioAt(day);
      setPlaying(scenario.done ? true : false);
      if (scenario.done) jump(START_DAY);
      return;
    }
    if (!playing && day >= DAYS - 1) jump(START_DAY);
    setPlaying((p) => !p);
  };
  const onScrub = (v: number) => {
    if (scenario.playing || scenario.done) scenario.stop();
    jump(v);
  };
  const onSpeed = (s: Speed) => {
    setSpeed(s);
    if (scenario.playing) {
      stopScenarioAt(day);
      setPlaying(true);
    }
  };
  const runScenario = () => {
    setVariant(true);
    setDrill(null);
    setEntities(null);
    setPlaying(false);
    scenario.play();
  };

  /* Derived numbers for the header and tiles. */
  const head = headline(tl, day, series, place, drill);
  const wc = weekChange(series, day);
  const weekCases = series.cum[day] - (day >= 7 ? series.cum[day - 7] : 0);
  const weekDeaths = series.deaths[day] - (day >= 7 ? series.deaths[day - 7] : 0);
  const sum = summarize(tl, day);
  const reporting = drill === null ? sum.reporting : regions ? regions.first.filter((f) => f >= 0 && f <= day).length : 0;
  const reportingOf = drill === null ? COUNTRIES.length : (regions?.ids.length ?? 0);
  const variantShare = Math.round(series.variant[day] * 100);
  const trendStatus: Status | undefined = wc !== null && wc > 0.25 && series.avg7[day] > 50 ? "watch" : undefined;

  const log: LogItem[] = useMemo(() => {
    if (drill === null) {
      const out: LogItem[] = [];
      for (let k = tl.events.length - 1; k >= 0 && out.length < 5; k--) {
        const e = tl.events[k];
        if (e.day > day) continue;
        out.push({
          key: `${e.kind}-${e.to}`,
          day: e.day,
          date: dateOf(e.day).replace(/ \d{4}$/, ""),
          place: COUNTRIES[e.to].name,
          detail: `${e.kind === "variant" ? "First variant case" : "First case"}, linked to travel from ${COUNTRIES[e.from].name}`,
          kind: e.kind,
        });
      }
      return out;
    }
    if (!regions) return [];
    const firstDay = tl.first[drill];
    return regions.first
      .map((f, i) => ({ f, i }))
      .filter((r) => r.f >= 0 && r.f <= day)
      .sort((a, b) => b.f - a.f || a.i - b.i)
      .slice(0, 5)
      .map(({ f, i }) => ({
        key: `r-${regions.ids[i]}`,
        day: f,
        date: dateOf(f).replace(/ \d{4}$/, ""),
        place: regions.names[i],
        detail: f === firstDay ? `Where ${COUNTRIES[drill].name}'s first case was reported` : `${f - firstDay} days after ${COUNTRIES[drill].name}'s first case`,
        kind: "first" as const,
      }));
  }, [tl, drill, regions, day]);

  const isPlaying = scenario.playing || playing;
  const stampText = `Day ${day}, ${dateOf(day)}`;

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={country ? `${country.name}, region by region` : "World"}
        subtitle={country ? "The same time-lapse inside one country" : "Click a country to open its regions"}
        aside={
          country ? (
            <button type="button" onClick={back} className={CONTROL}>
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9.5 3.5 5 8l4.5 4.5" />
              </svg>
              Back to world
            </button>
          ) : (
            <label className="flex items-center gap-2">
              <span className={LABEL}>Open</span>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) openCountry(Number(e.target.value));
                }}
                className={cn(CONTROL, "pr-2")}
                aria-label="Open a country's regions"
              >
                <option value="">Choose a country</option>
                {COUNTRY_MENU.map(([i, name]) => (
                  <option key={i} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )
        }
      >
        <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: mapHeight || 220 }}>
          {mapHeight > 0 && (
            <div className={cn(country && "invisible")} style={{ width: chartWidth }} aria-hidden={country ? true : undefined}>
              <MapChart
                alias={WORLD_ALIAS}
                label="World map of a fictional outbreak. Countries are shaded by new cases per 100,000 people and red circles grow with total cases. Lines show first cases linked to travel."
                height={mapHeight}
                build={() => worldFrame.current.build()}
                onReady={onWorldReady}
                events={worldEvents}
              />
            </div>
          )}
          {country?.alias && mapHeight > 0 && (
            <div className="absolute inset-0 bg-surface">
              <MapChart
                key={country.alias}
                alias={country.alias}
                label={`Map of ${country.name} by region, shaded by new cases per 100,000 people`}
                height={mapHeight}
                build={() => blankSource(mode)}
                onReady={onCountryReady}
              />
              {!regions && <p className="absolute left-3 top-3 text-xs text-muted">Loading regions</p>}
            </div>
          )}
        </div>
        {narrow && (
          <p className="mt-2 text-xs text-muted">
            <span className="font-semibold text-ink">{dateOf(day)}</span>, {fmt(series.cum[day])} cases {country ? `in ${country.name}` : "worldwide"}
          </p>
        )}
        <MapKey mode={mode} width={width} drill={drill !== null} />
      </Panel>

      <TransportBar
        playing={isPlaying}
        onPlayPause={onPlayPause}
        speed={speed}
        onSpeed={onSpeed}
        position={day}
        max={DAYS - 1}
        onScrub={onScrub}
        stamp={stampText}
        scenario={{ playing: scenario.playing, progress: scenario.progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: () => stopScenarioAt(day), label: "Run variant scenario" }}
      />

      <section aria-label="Time-lapse status" className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-ink">{head.title}</p>
          <p className="text-sm text-muted">{head.detail}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>Simulated</Pill>
            <Pill>Fictional virus</Pill>
            <span className="font-mono text-sm tabular-nums text-ink">{dateOf(day)}</span>
            <span className={LABEL}>Day {day} of {DAYS}</span>
          </div>
        </div>
        <div className="flex flex-col items-start gap-1.5 lg:items-end">
          <span className={LABEL}>Timeline</span>
          <Segmented
            label="Timeline"
            value={variant ? "variant" : "original"}
            onChange={(v) => {
              if (scenario.playing) stopScenarioAt(day);
              setVariant(v === "variant");
            }}
            options={[
              { value: "original", label: "Original" },
              { value: "variant", label: `With ${VARIANT} from day ${VARIANT_DAY}` },
            ]}
          />
        </div>
      </section>

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Total cases" value={compact(series.cum[day])} delta={day >= 7 ? { text: `${compact(weekCases)} this week`, direction: weekCases > 0 ? "up" : "flat" } : undefined} />
        <KpiTile
          label="New cases a day"
          value={compact(series.avg7[day])}
          delta={wc === null ? undefined : { text: `${pct(wc)} on last week`, direction: wc > 0.02 ? "up" : wc < -0.02 ? "down" : "flat", good: wc < 0 }}
          note={wc === null ? "7-day average" : undefined}
          spark={spark(series, day)}
          status={trendStatus}
        />
        <KpiTile label="Per 100,000" value={rate(per100k(series, day))} note="7-day average" />
        <KpiTile label="Deaths" value={compact(series.deaths[day])} delta={day >= 7 ? { text: `${compact(weekDeaths)} this week`, direction: weekDeaths > 0 ? "up" : "flat" } : undefined} />
        <KpiTile label={drill === null ? "Countries" : "Regions"} value={String(reporting)} unit={`of ${reportingOf}`} note="With cases" />
        <KpiTile label={`${VARIANT} share`} value={`${variantShare}%`} note={!tl.variant ? "Original timeline" : day < VARIANT_DAY ? `From day ${VARIANT_DAY}` : "Of new cases"} />
      </KpiGrid>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title={drill === null ? "Top 10 countries" : `Top 10 regions of ${country?.name}`}
          subtitle={rank === "total" ? "Total cases, re-sorted every day" : "New cases per 100,000, 7-day average"}
          aside={
            <Segmented
              label="Rank by"
              value={rank}
              onChange={setRank}
              options={[
                { value: "total", label: "Total" },
                { value: "rate", label: "Per 100K" },
              ]}
            />
          }
        >
          <LiveChart
            packs={BAR_PACKS}
            type="bar2d"
            label={`Bar chart of the ten ${drill === null ? "countries" : "regions"} with the most ${rank === "total" ? "cases so far" : "new cases per 100,000 people"}`}
            className="h-[300px] w-full"
            version={barVersion}
            interactive={drill === null}
            events={barEvents}
            build={() => rankSource(rowsRef.current, rank, mode, narrow)}
            onReady={onBarsReady}
          />
        </Panel>
        <Panel title="First cases" subtitle={drill === null ? "Linked to travel, newest first" : "Region by region, newest first"}>
          <FirstCases items={log} mode={mode} empty="No cases reported yet" />
        </Panel>
      </div>

      <Panel title={`Daily new cases, ${place}`} subtitle="Reported each day, with the 7-day average">
        <TimeChart
          series={series}
          tl={tl}
          day={day}
          mode={mode}
          narrow={narrow}
          playing={isPlaying}
          label={`Daily new cases reported in the ${place === "world" ? "world" : place} up to ${dateOf(day)}, as columns, with a line for the 7-day average`}
          className="h-[260px] w-full sm:h-[300px]"
        />
        <ChartKey
          items={[
            { label: "Daily reported cases", color: BAR[mode], kind: "bar" },
            { label: "7-day average", color: LINE[mode], kind: "line" },
            { label: "Current frame", color: INK[mode], kind: "marker" },
          ]}
        />
      </Panel>
    </div>
  );
}
