"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { KpiGrid, KpiTile, LiveChart, Panel, Segmented, StatusBadge, TransportBar, useNarrow, useTick, type Speed, type Status } from "@/components/dashboards/kit";
import { COUNTRIES, COUNTRY_INDEX } from "./EuropePower.geo";
import { eventsBetween, fmtGw, forecastAt, frameAt, hourLabel, reversedBetween, SOURCE_LABEL, SOURCES, START_HOUR, type Frame, type GridEvent, type Source } from "./EuropePower.sim";
import {
  bubbleSource,
  carbonClass,
  countryOf,
  doughnutSource,
  LAYER_LABEL,
  mixSource,
  palette,
  SCALES,
  tradeSource,
  trendSource,
  type Layer,
} from "./EuropePower.charts";
import { EventList, MapLegend, Metric, PowerMap } from "./EuropePower.parts";

const CHART_PACKS: Pack[] = ["charts"];
const TICK_MS = 500;
/** Simulated hours per tick at 1×: one hour every five seconds. */
const RATE = 0.1;
/** The scenario covers twelve hours, 14:00 to 02:00, in 60 seconds at 1×. */
const SCENARIO_HOURS = 12;
const HISTORY = 24;
const AHEAD = 72;

interface Clock {
  /** The hour on screen, fractional. */
  t: number;
  /** The live edge: the latest hour the model has reached. */
  edge: number;
  /** Hours ahead while the forecast is on screen. */
  fc: number;
}


/** A linked chart's instance, plus the key of the data it last received, so each hour is pushed once. */
function useLinked(version: string) {
  const ref = useRef<FusionChartInstance | null>(null);
  const sent = useRef("");
  const [ready, setReady] = useState(0);
  const onReady = useCallback((chart: FusionChartInstance) => {
    ref.current = chart;
    setReady((n) => n + 1);
  }, []);
  useEffect(() => {
    ref.current = null;
  }, [version]);
  const mark = useCallback((key: string) => {
    sent.current = key;
  }, []);
  const push = useCallback((key: string, build: () => object) => {
    const chart = ref.current;
    if (!chart || chart.disposed || key === sent.current) return;
    sent.current = key;
    chart.setChartData(build(), "json");
  }, []);
  return { onReady, mark, push, ready };
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Newest hour first; within an hour, the most important event first. */
function eventsOf(frames: Frame[]): GridEvent[] {
  const out: GridEvent[] = [];
  for (let i = frames.length - 1; i >= 1; i--) out.push(...eventsBetween(frames[i - 1], frames[i]));
  return out;
}

function delta(now: number, before: number, unit: string, goodWhenDown: boolean, vs: string, digits = 0) {
  const d = now - before;
  const text = `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(digits)}${unit} vs ${vs}`;
  if (Math.abs(d) < 0.5 * 10 ** -digits) return { text: `Flat vs ${vs}`, direction: "flat" as const };
  return { text, direction: d > 0 ? ("up" as const) : ("down" as const), good: goodWhenDown ? d < 0 : d > 0 };
}

export default function EuropePower() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [clock, setClock] = useState<Clock>({ t: START_HOUR, edge: START_HOUR, fc: 0 });
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<Speed>(1);
  const [forecast, setForecast] = useState(false);
  const [layer, setLayer] = useState<Layer>("carbon");
  const [selected, setSelected] = useState<string | null>(null);
  const [storm, setStorm] = useState<number | null>(null);
  const [scenarioOn, setScenarioOn] = useState(false);

  useTick(
    () => {
      const step = RATE * speed;
      if (forecast) {
        setClock((c) => ({ ...c, fc: Math.min(AHEAD, c.fc + step) }));
        // The forecast stops at its last hour.
        if (clock.fc + step >= AHEAD) setPlaying(false);
        return;
      }
      setClock((c) => {
        const t = c.t + step;
        return { ...c, t, edge: Math.max(c.edge, t) };
      });
      // The scenario hands back to normal running at 02:00; the night stays windy until the front passes.
      if (scenarioOn && storm !== null && clock.t + step >= storm + SCENARIO_HOURS) setScenarioOn(false);
    },
    TICK_MS,
    playing,
  );

  const issue = Math.floor(clock.edge);
  const lead = forecast ? Math.round(clock.fc) : null;
  const viewHour = lead !== null ? issue + lead : Math.floor(clock.t);

  const liveHour = Math.floor(clock.t);
  const live = useMemo(() => range(liveHour - HISTORY, liveHour).map((h) => frameAt(h, storm)), [liveHour, storm]);
  const ahead = useMemo(() => (forecast ? range(0, AHEAD).map((l) => forecastAt(issue, l, storm)) : null), [forecast, issue, storm]);
  const frame = lead !== null && ahead ? ahead[lead] : live[live.length - 1];
  // Headline changes compare with a day earlier, or in the forecast with the hour it was issued.
  const before = lead !== null && ahead ? ahead[0] : live[0];
  const vs = lead !== null ? "now" : "a day ago";
  const trail = lead !== null && ahead ? ahead.slice(0, lead + 1) : live.slice(1);
  const shown = lead !== null && ahead ? ahead.slice(0, lead + 1) : live;
  const reversed = useMemo(() => {
    const set = new Set<number>();
    const last = shown[shown.length - 1];
    for (let back = 2; back <= 4 && back <= shown.length; back++) for (const l of reversedBetween(shown[shown.length - back], last)) set.add(l);
    return set;
  }, [shown]);
  const events = useMemo(() => eventsOf(lead !== null && ahead ? ahead.slice(0, lead + 1) : live).slice(0, 8), [lead, ahead, live]);

  const select = useCallback((code: string | null) => setSelected((cur) => (code === null || cur === code ? null : code)), []);
  const pick = useCallback((code: string) => setSelected(code), []);

  const runScenario = () => {
    const day = Math.floor(clock.edge / 24);
    let start = day * 24 + 14;
    if (start < clock.edge) start += 24;
    setForecast(false);
    setStorm(start);
    setScenarioOn(true);
    setSpeed(1);
    setPlaying(true);
    setClock({ t: start, edge: start, fc: 0 });
  };
  const stopScenario = () => {
    setStorm(null);
    setScenarioOn(false);
  };

  const setView = (v: "live" | "forecast") => {
    if (v === "forecast" && !forecast) {
      setForecast(true);
      setClock((c) => ({ ...c, fc: 0 }));
      setPlaying(false);
    } else if (v === "live" && forecast) {
      setForecast(false);
      setPlaying(true);
    }
  };

  const onScrub = (p: number) => {
    if (forecast) setClock((c) => ({ ...c, fc: p }));
    else setClock((c) => ({ ...c, t: p >= HISTORY ? c.edge : Math.floor(c.edge) - (HISTORY - p) }));
  };
  const behind = Math.max(0, Math.round(clock.edge - clock.t));
  const position = forecast ? Math.round(clock.fc) : Math.max(0, HISTORY - behind);

  /* Linked charts. */

  const version = `${mode}|${narrow}`;
  const mix = useLinked(version);
  const bubble = useLinked(version);
  const dough = useLinked(version);
  const trade = useLinked(version);
  const trend = useLinked(version);

  const fKey = `${frame.h}|${frame.lead}|${storm}`;
  const mixFrames = lead !== null && ahead ? ahead : live.slice(1);
  const mixKey = `${lead !== null ? `f${issue}|${lead}` : `a${viewHour}`}|${storm}|${version}`;
  const buildMix = () => mixSource(mixFrames, mode, lead !== null, lead, narrow);
  const bubbleKey = `${fKey}|${selected}|${version}`;
  const buildBubble = () => bubbleSource(frame, mode, selected, narrow);
  const focus = selected ? frame.countries[COUNTRY_INDEX.get(selected)!] : null;
  const doughKey = `${fKey}|${selected}|${version}`;
  const buildDough = () => doughnutSource(focus ? focus.gen : frame.europe.gen, mode, narrow);
  const tradeKey = `${fKey}|${selected}|${version}`;
  const buildTrade = () => tradeSource(frame, selected, mode, narrow);
  const trendKey = `${mixKey}|${selected}`;
  const buildTrend = () => trendSource(lead !== null && ahead ? ahead : live.slice(1), selected, mode, lead !== null, narrow);

  useEffect(() => {
    mix.push(mixKey, buildMix);
    bubble.push(bubbleKey, buildBubble);
    dough.push(doughKey, buildDough);
    trade.push(tradeKey, buildTrade);
    trend.push(trendKey, buildTrend);
  });

  const bubbleEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const a = args as { dataIndex?: number; index?: number } | undefined;
        const i = a?.dataIndex ?? a?.index;
        if (typeof i === "number" && COUNTRIES[i]) setSelected(COUNTRIES[i].code);
      },
    }),
    [],
  );
  const tradeEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const name = (args as { categoryLabel?: string; label?: string } | undefined)?.categoryLabel ?? (args as { label?: string } | undefined)?.label;
        const c = COUNTRIES.find((x) => x.name === name);
        if (c) setSelected(c.code);
      },
    }),
    [],
  );

  /* Headline numbers. */

  const eu = frame.europe;
  const cleanest = frame.countries.reduce((best, c, i) => (c.ci < frame.countries[best].ci ? i : best), 0);
  const dirtiest = frame.countries.reduce((best, c, i) => (c.ci > frame.countries[best].ci ? i : best), 0);
  const spark = (pick: (f: Frame) => number) => trail.slice(-HISTORY).map(pick);
  const ciStatus: Status = eu.ci >= 320 ? "watch" : "normal";
  const priceStatus: Status = eu.price >= 200 ? "critical" : eu.price >= 140 ? "watch" : "normal";

  const badge: { status: Status; label: string } =
    lead !== null ? { status: "normal", label: `Forecast, +${lead} h` } : behind > 0 ? { status: "watch", label: `Replay, ${behind} h ago` } : { status: "normal", label: "Live" };
  const scenarioHour = scenarioOn && storm !== null ? Math.max(0, Math.min(SCENARIO_HOURS, clock.t - storm)) : 0;
  const latest = events[0];
  const headline = scenarioOn
    ? scenarioHour < 2
      ? "A windy evening is on its way from the Atlantic"
      : latest
        ? latest.title
        : "The wind is picking up over the North Sea"
    : latest && viewHour - latest.h <= 2
      ? latest.title
      : `Europe averages ${Math.round(eu.ci)} g of CO₂ per kWh this hour`;

  const scale = SCALES[layer];
  const p = palette(mode);

  return (
    <div className="space-y-4">
      <Panel
        title={`${scale.label} by country`}
        subtitle={lead !== null ? `Forecast for ${hourLabel(viewHour)}` : `${hourLabel(viewHour)} CET`}
        aside={<Segmented label="Colour countries by" options={(["carbon", "renewables", "price"] as Layer[]).map((v) => ({ value: v, label: LAYER_LABEL[v] }))} value={layer} onChange={setLayer} />}
        bodyClassName="gap-3"
      >
        <div className="relative">
          <PowerMap view={{ frame, layer, mode, selected, lead, t: lead !== null ? viewHour : clock.t, storm, reversed }} narrow={narrow} onSelect={select} />
          {!narrow && <MapLegend layer={layer} selected={selected} forecast={lead !== null} turned={reversed.size > 0} mode={mode} className="absolute right-3 top-3 w-56" />}
        </div>
        {narrow && <MapLegend layer={layer} selected={selected} forecast={lead !== null} turned={reversed.size > 0} mode={mode} />}
        <p className="text-xs text-muted">Click a country for its mix and trade. Hover a flow for its size and where it comes from.</p>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge status={badge.status} label={badge.label} />
          <span className="font-mono text-xs tabular-nums text-muted">{hourLabel(viewHour)} CET</span>
          <span className="min-w-0 text-sm text-ink" data-headline="">
            {headline}
          </span>
        </div>
        <Segmented
          label="Time view"
          options={[
            { value: "live", label: "Last 24 h" },
            { value: "forecast", label: "Next 72 h" },
          ]}
          value={forecast ? "forecast" : "live"}
          onChange={(v) => setView(v as "live" | "forecast")}
        />
      </div>

      <TransportBar
        playing={playing}
        onPlayPause={() => {
          if (forecast && !playing && clock.fc >= AHEAD) setClock((c) => ({ ...c, fc: 0 }));
          setPlaying((v) => !v);
        }}
        speed={speed}
        onSpeed={setSpeed}
        position={position}
        max={forecast ? AHEAD : HISTORY}
        onScrub={onScrub}
        stamp={hourLabel(viewHour)}
        scenario={{
          playing: scenarioOn,
          progress: scenarioHour / SCENARIO_HOURS,
          duration: 60 / speed,
          onPlay: runScenario,
          onStop: stopScenario,
          label: "Run windy evening",
        }}
      />

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile label="Carbon intensity" value={String(Math.round(eu.ci))} unit="g/kWh" delta={delta(eu.ci, before.europe.ci, " g", true, vs)} spark={spark((f) => f.europe.ci)} status={ciStatus} />
        <KpiTile label="Renewable share" value={String(Math.round(eu.ren))} unit="%" delta={delta(eu.ren, before.europe.ren, " pts", false, vs)} spark={spark((f) => f.europe.ren)} />
        <KpiTile label="Day-ahead price" value={String(Math.round(eu.price))} unit="€/MWh" delta={delta(eu.price, before.europe.price, " €", true, vs)} spark={spark((f) => f.europe.price)} status={priceStatus} />
        <KpiTile label="Demand" value={String(Math.round(eu.demand))} unit="GW" delta={delta(eu.demand, before.europe.demand, " GW", true, vs)} spark={spark((f) => f.europe.demand)} />
        <KpiTile label="Cross-border flow" value={String(Math.round(eu.exchanged))} unit="GW" note={`${frame.flows.filter((f) => Math.abs(f) >= 0.15).length} links in use`} spark={spark((f) => f.europe.exchanged)} />
        <KpiTile label={lead !== null ? "Cleanest then" : "Cleanest now"} value={COUNTRIES[cleanest].name} unit={`${Math.round(frame.countries[cleanest].ci)} g`} note={`Dirtiest ${COUNTRIES[dirtiest].name}, ${Math.round(frame.countries[dirtiest].ci)} g`} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CountryPanel
          className="lg:col-span-6 xl:col-span-5"
          frame={frame}
          selected={selected}
          onSelect={setSelected}
          lead={lead}
          version={version}
          dough={{ ...dough, key: doughKey, build: buildDough }}
          trade={{ ...trade, key: tradeKey, build: buildTrade, events: tradeEvents }}
          trend={{ ...trend, key: trendKey, build: buildTrend }}
          accent={p.exportC}
          colors={p.source}
        />
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-6 xl:col-span-7">
          <Panel title="Europe's generation mix" subtitle={lead !== null ? "Next 72 hours, forecast" : "Last 24 hours, GW"}>
            <LiveChart
              packs={CHART_PACKS}
              type="stackedarea2d"
              label="Stacked area chart of Europe's power generation by source over the hours on the scrubber"
              className="h-[360px] w-full"
              version={version}
              build={() => {
                mix.mark(mixKey);
                return buildMix();
              }}
              onReady={mix.onReady}
            />
          </Panel>
          <Panel title="Carbon against price" subtitle="Bubble size is demand">
            <LiveChart
              packs={CHART_PACKS}
              type="bubble"
              label="Bubble chart of each country's carbon intensity against its day-ahead price, sized by demand. Click a bubble to select the country."
              className="h-[360px] w-full"
              version={version}
              interactive
              events={bubbleEvents}
              build={() => {
                bubble.mark(bubbleKey);
                return buildBubble();
              }}
              onReady={bubble.onReady}
            />
          </Panel>
        </div>
      </div>

      <Panel title="Grid events" subtitle={lead !== null ? "Expected in the forecast" : "Last 24 hours"}>
        <EventList events={events.slice(0, narrow ? 4 : 5)} onSelect={pick} className="sm:grid-cols-2 xl:grid-cols-3" />
      </Panel>
    </div>
  );
}

interface Linked {
  onReady: (chart: FusionChartInstance) => void;
  mark: (key: string) => void;
  key: string;
  build: () => object;
  events?: Record<string, (event: { sender: FusionChartInstance; data?: unknown }, args?: unknown) => void>;
}

/** Europe, or the clicked country: its mix this hour, what it trades with each neighbour and its last day. */
function CountryPanel({
  className,
  frame,
  selected,
  onSelect,
  lead,
  version,
  dough,
  trade,
  trend,
  accent,
  colors,
}: {
  className?: string;
  frame: Frame;
  selected: string | null;
  onSelect: (code: string | null) => void;
  lead: number | null;
  version: string;
  dough: Linked;
  trade: Linked;
  trend: Linked;
  accent: string;
  colors: Record<Source, string>;
}) {
  const c = selected ? frame.countries[COUNTRY_INDEX.get(selected)!] : null;
  const name = selected ? countryOf(selected).name : "Europe";
  const ci = c ? c.ci : frame.europe.ci;
  const ren = c ? c.ren : frame.europe.ren;
  const price = c ? c.price : frame.europe.price;
  const cls = carbonClass(ci);
  const sorted = useMemo(() => [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name)), []);
  return (
    <Panel
      title={name}
      subtitle={lead !== null ? `Forecast, ${lead} h ahead` : selected ? "Selected country" : "All 33 countries"}
      className={className}
      aside={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={cls.level} label={cls.word} />
          <label className="flex items-center gap-2 text-xs text-muted">
            <span className="sr-only">Country</span>
            <select
              value={selected ?? ""}
              onChange={(e) => onSelect(e.target.value || null)}
              className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-ink"
            >
              <option value="">Europe</option>
              {sorted.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
      bodyClassName="gap-4"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Carbon" value={String(Math.round(ci))} unit="g/kWh" />
        <Metric label="Renewables" value={String(Math.round(ren))} unit="%" />
        <Metric label="Price" value={String(Math.round(price))} unit="€/MWh" />
        {c ? (
          <Metric label={c.net >= 0 ? "Exports" : "Imports"} value={Math.abs(c.net).toFixed(1)} unit="GW net" />
        ) : (
          <Metric label="Traded" value={String(Math.round(frame.europe.exchanged))} unit="GW" />
        )}
      </div>
      <div>
        <h4 className="text-xs font-medium text-muted">Generation mix this hour</h4>
        <div className="mt-1 grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <LiveChart
            packs={CHART_PACKS}
            type="doughnut2d"
            label={`Doughnut chart of ${name}'s power generation by source this hour`}
            className="h-[200px] w-full"
            version={version}
            build={() => {
              dough.mark(dough.key);
              return dough.build();
            }}
            onReady={dough.onReady}
          />
          <MixList gen={c ? c.gen : frame.europe.gen} colors={colors} />
        </div>
      </div>
      <div>
        <h4 className="text-xs font-medium text-muted">{selected ? "Exports and imports by neighbour, MW" : "Net exports by country, MW"}</h4>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-dim">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-sm" style={{ backgroundColor: accent }} aria-hidden="true" />
            Exporting, right of zero
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-sm bg-[#b86e00] [[data-theme=dark]_&]:bg-[#f5a623]" aria-hidden="true" />
            Importing, left of zero
          </span>
        </p>
        <LiveChart
          packs={CHART_PACKS}
          type="bar2d"
          label={selected ? `Bar chart of ${name}'s exports and imports with each neighbour. Click a bar to select that neighbour.` : "Bar chart of the largest net exporters and importers. Click a bar to select the country."}
          className="h-[240px] w-full"
          version={version}
          interactive
          events={trade.events}
          build={() => {
            trade.mark(trade.key);
            return trade.build();
          }}
          onReady={trade.onReady}
        />
      </div>
      <div>
        <h4 className="text-xs font-medium text-muted">{lead !== null ? "Carbon and price, next 72 hours" : "Carbon and price, last 24 hours"}</h4>
        <LiveChart
          packs={CHART_PACKS}
          type="mscombidy2d"
          label={`Line chart of ${name}'s carbon intensity and price over time`}
          className="h-[190px] w-full"
          version={version}
          build={() => {
            trend.mark(trend.key);
            return trend.build();
          }}
          onReady={trend.onReady}
        />
      </div>
    </Panel>
  );
}

/** The mix as numbers, largest first, next to the doughnut. */
function MixList({ gen, colors }: { gen: Record<Source, number>; colors: Record<Source, string> }) {
  const total = SOURCES.reduce((sum, s) => sum + gen[s], 0) || 1;
  const rows = [...SOURCES].sort((a, b) => gen[b] - gen[a]);
  return (
    <ul className="w-full max-w-72 space-y-1.5 text-xs">
      {rows.map((s) => (
        <li key={s} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: colors[s] }} aria-hidden="true" />
          <span className="truncate text-muted">{SOURCE_LABEL[s]}</span>
          <span className="font-mono tabular-nums text-ink">{fmtGw(gen[s])}</span>
          <span className="w-9 text-right font-mono tabular-nums text-dim">{Math.round((100 * gen[s]) / total)}%</span>
        </li>
      ))}
    </ul>
  );
}
