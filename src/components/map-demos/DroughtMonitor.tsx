"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { CONTROL, KpiGrid, KpiTile, LiveChart, Panel, Segmented, TransportBar, useNarrow, usePusher, useReducedMotion, useScenario, useTick, useWidth, type Speed, type Status } from "@/components/dashboards/kit";
import { areaSource, CHANGE_WINDOWS, fmtPct, windowText, worseRows, worseSource, type Frame, type MapMode, type View, type Window } from "@/components/map-demos/DroughtMonitor.charts";
import { DRILL_MENU, RESERVOIRS, STATE_BY_CODE, STATES, stateFrame, toUs, type CountyShape } from "@/components/map-demos/DroughtMonitor.geo";
import {
  changeOver,
  countyModel,
  dateText,
  FLASH,
  FLASH_FROM,
  FLASH_TO,
  FRAMES,
  getModel,
  inDrought,
  level,
  LOW_LEVEL,
  releaseText,
  scenarioStep,
  SCENARIO_SECONDS,
  severe,
  shares,
  WEEKS,
  YEAR_START,
  type Model,
  type ScenarioStep,
} from "@/components/map-demos/DroughtMonitor.sim";
import {
  CategoryKey,
  CountyCard,
  DroughtMap,
  LABEL,
  MapLegend,
  Pill,
  ReservoirGauges,
  type Counties,
  type GaugeSlot,
} from "@/components/map-demos/DroughtMonitor.parts";

/** At most a couple of chart redraws a second, whatever the play speed. */
const CHART_GAP = 400;

const CHART_PACKS: Pack[] = ["charts"];
const TICK_MS = 100;
/** 1× plays a week every 5.8 seconds, so 10× is a year in 30 seconds and 60× a year in 5. */
const WEEKS_PER_SECOND = 52 / 300;

const pts = (x: number) => {
  const n = Math.abs(Math.round(x * 100));
  return `${n} ${n === 1 ? "pt" : "pts"}`;
};
const dir = (x: number): "up" | "down" | "flat" => (Math.round(x * 100) > 0 ? "up" : Math.round(x * 100) < 0 ? "down" : "flat");

type Place = { index: number | null; name: string };

function placeOf(view: View): Place {
  return view === "US" ? { index: null, name: "the lower 48" } : { index: STATE_BY_CODE[view].index, name: STATE_BY_CODE[view].name };
}

/** Reservoirs counted for a view: all of them nationally, a state's own otherwise. */
function reservoirScope(view: View): number[] {
  if (view === "US") return RESERVOIRS.map((_, k) => k);
  return RESERVOIRS.map((r, k) => (r.states.includes(view) ? k : -1)).filter((k) => k >= 0);
}

/** Six gauges: the lowest six nationally, or a state's own reservoirs then the nearest others. */
function gaugeSlots(model: Model, view: View, w: number, selected: string | null): number[] {
  let order: number[];
  if (view === "US") {
    order = RESERVOIRS.map((_, k) => k).sort((a, b) => level(model, a, w) - level(model, b, w));
  } else {
    const st = STATE_BY_CODE[view];
    const dist = (k: number) => {
      const p = toUs(RESERVOIRS[k].lat, RESERVOIRS[k].lon);
      return Math.hypot(p.x - st.centre.x, p.y - st.centre.y);
    };
    const own = reservoirScope(view).sort((a, b) => RESERVOIRS[b].capacity - RESERVOIRS[a].capacity);
    const rest = RESERVOIRS.map((_, k) => k)
      .filter((k) => !own.includes(k))
      .sort((a, b) => dist(a) - dist(b));
    order = [...own, ...rest];
  }
  let six = order.slice(0, 6);
  if (selected) {
    const k = RESERVOIRS.findIndex((r) => r.id === selected);
    if (k >= 0 && !six.includes(k)) six = [k, ...six.slice(0, 5)];
  }
  return six;
}

interface Headline {
  title: string;
  detail: string;
}

function headline(model: Model, w: number, view: View, mode: MapMode, win: Window): Headline {
  const place = placeOf(view);
  const s = shares(model, place.index, w);
  const before = shares(model, place.index, Math.max(0, w - 1));
  const d = severe(s) - severe(before);
  if (mode === "change") {
    const ch = changeOver(model, w, win);
    const worse = place.index === null ? ch.conusWorse : ch.worse[place.index];
    const better = place.index === null ? ch.conusBetter : ch.better[place.index];
    return {
      title: `Over ${windowText(win)}, ${fmtPct(worse)} of ${place.name} got worse and ${fmtPct(better)} got better`,
      detail: `Compared with the map valid ${dateText(w - win)}. Orange is worse, green is better`,
    };
  }
  const trend = Math.round(d * 100) === 0 ? "unchanged on last week" : `${d > 0 ? "up" : "down"} ${pts(d)} on last week`;
  return {
    title: `${fmtPct(inDrought(s))} of ${place.name} is in drought`,
    detail: `Severe drought or worse covers ${fmtPct(severe(s))}, ${trend}`,
  };
}

function scenarioHeadline(model: Model, step: ScenarioStep, counties: Record<string, Counties>): Headline {
  const tx = STATE_BY_CODE[FLASH.state];
  const w = YEAR_START + step.pos;
  const s = shares(model, tx.index, w);
  const start = shares(model, tx.index, FLASH_FROM);
  const travis = RESERVOIRS.findIndex((r) => r.id === "travis");
  const texoma = RESERVOIRS.findIndex((r) => r.id === "texoma");
  switch (step.beat) {
    case "lead":
      return { title: "Early June on the southern Plains", detail: "Texas is no worse than abnormally dry. Watch the middle of the state over the next six weeks" };
    case "flash": {
      const k = step.flashWeek;
      const lines: [string, string][] = [
        ["A heat dome settles over Texas", "Little rain in the forecast for central Texas"],
        ["Week 1: highs near 105°F and no rain", "Soil moisture falls fast and abnormal dryness spreads"],
        ["Week 2: moderate drought arrives", "Pastures brown across the Hill Country"],
        ["Week 3: severe drought in the core", "A block of counties is now two categories worse"],
        ["Week 4: stock ponds and creeks run dry", "Reservoirs fall a few points a week"],
        ["Week 5: Lake Travis drops below 40%", `It was ${Math.round(level(model, travis, FLASH_FROM))}% full in mid June`],
        ["Week 6: Lake Texoma drops below 40% too", `Severe drought or worse covers ${fmtPct(severe(s))} of Texas, up from ${fmtPct(severe(start))} in mid June`],
      ];
      const [title, detail] = lines[Math.min(lines.length - 1, k)];
      return { title, detail: k >= 2 && k <= 4 ? `${detail}. Severe drought or worse covers ${fmtPct(severe(s))} of Texas` : detail };
    }
    case "countyChange": {
      const c = counties[FLASH.state];
      let n = 0;
      if (c) for (let i = 0; i < c.cm.ids.length; i++) if (c.cm.cat[i * WEEKS + w] - c.cm.cat[i * WEEKS + w - 4] >= 2) n++;
      return { title: "The change map lights up central Texas", detail: c ? `${n} Texas counties are two or more categories worse than four weeks ago` : "Two categories worse in four weeks" };
    }
    case "nationalChange": {
      const ch = changeOver(model, w, 4);
      return { title: "Texas stands out on the national change map", detail: `${fmtPct(ch.worse[tx.index])} of Texas got worse in four weeks, against ${fmtPct(ch.conusWorse)} of the lower 48` };
    }
    case "reservoirs":
      return {
        title: "Lake Travis and Lake Texoma are below 40%",
        detail: `Travis is ${Math.round(level(model, travis, w))}% full and Texoma ${Math.round(level(model, texoma, w))}%. Both were above 60% in mid June`,
      };
  }
}

export default function DroughtMonitor() {
  const { mode: theme } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const model = useMemo(() => getModel(), []);

  /* Time: the transport's own frame, or the scenario's while it runs. */
  const [pos, setPos] = useState(0);
  const exact = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(10);
  const scenario = useScenario(SCENARIO_SECONDS, TICK_MS);

  /* What the map shows. */
  const [userView, setUserView] = useState<View>("US");
  const [userMode, setUserMode] = useState<MapMode>("current");
  const [userWin, setUserWin] = useState<Window>(4);
  const touched = useRef(false);

  const step = scenario.playing ? scenarioStep(scenario.elapsed) : scenario.done ? scenarioStep(SCENARIO_SECONDS) : null;
  const p = step ? step.pos : pos;
  const view = step ? step.view : userView;
  const mapMode = step ? step.mode : userMode;
  const win = (step ? step.window : userWin) as Window;
  const w = YEAR_START + p;

  const jump = useCallback((f: number) => {
    const v = Math.max(0, Math.min(FRAMES - 1, Math.round(f)));
    exact.current = v;
    setPos(v);
  }, []);

  /** Ends a running or finished scenario, keeping what it shows, so a control can change one thing. */
  const takeOver = () => {
    if (!step) return;
    setUserView(step.view);
    setUserMode(step.mode);
    setUserWin(step.window as Window);
    jump(step.pos);
    scenario.stop();
  };

  useTick(
    () => {
      const next = Math.min(FRAMES - 1, exact.current + speed * WEEKS_PER_SECOND * (TICK_MS / 1000));
      exact.current = next;
      const f = Math.floor(next);
      setPos((v) => (v === f ? v : f));
      if (next >= FRAMES - 1) {
        setPlaying(false);
        // The year has played: flip to the year's change map, unless the reader chose a view.
        if (!touched.current) {
          setUserMode("change");
          setUserWin(52);
        }
      }
    },
    TICK_MS,
    playing && !scenario.playing,
  );

  /* Counties, read from each state map the first time it draws. */
  const [counties, setCounties] = useState<Record<string, Counties>>({});
  const onShapes = useCallback((code: string, read: { shapes: CountyShape[]; box: [number, number, number, number] }) => {
    const st = STATE_BY_CODE[code];
    const frame = stateFrame(st, read.box);
    const cm = countyModel(st, read.shapes, frame);
    setCounties((c) => ({ ...c, [code]: { cm, frame } }));
  }, []);

  const [selReservoir, setSelReservoir] = useState<string | null>(null);
  const [selCounty, setSelCounty] = useState<{ code: string; id: string } | null>(null);

  const openState = (code: string) => {
    if (!STATE_BY_CODE[code]?.drill) return;
    touched.current = true;
    if (step) takeOver();
    setUserView(code);
    setSelCounty(null);
  };
  const back = () => {
    touched.current = true;
    if (step) takeOver();
    setUserView("US");
    setSelCounty(null);
  };
  const openRef = useRef(openState);
  useEffect(() => {
    openRef.current = openState;
  });
  const onDrill = useCallback((code: string) => openRef.current(code), []);
  const onCounty = useCallback((code: string, id: string) => setSelCounty({ code, id }), []);
  const onReservoir = useCallback((id: string) => setSelReservoir((s) => (s === id ? null : id)), []);

  /* Map size: about 1200 by 700 on a wide screen, snapped to 24 px steps so a resize redraws a few times, not on every pixel. */
  const [boxRef, rawWidth] = useWidth<HTMLDivElement>();
  const width = Math.floor(rawWidth / 24) * 24;
  const height = width ? Math.max(220, Math.min(720, Math.round(width / 1.62))) : 0;

  const frame: Frame = {
    model,
    w,
    mode: mapMode,
    window: win,
    theme,
    narrow,
    width: width || 1200,
    selectedReservoir: selReservoir,
    selectedCounty: selCounty && selCounty.code === view ? selCounty.id : null,
  };

  const autoStarted = useRef(false);
  const onFirstDraw = useCallback(() => {
    if (autoStarted.current) return;
    autoStarted.current = true;
    // With reduced motion the year waits for Play, parked at the end of the summer flash drought.
    if (reduced) jump(FLASH_TO - YEAR_START);
    else setPlaying(true);
  }, [reduced, jump]);

  const labelFor = useCallback(
    (v: View) =>
      v === "US"
        ? "Map of the United States. States are shaded by the share of their area in severe drought or worse, or by how much of it changed. Circles are major reservoirs, sized by capacity and labelled with how full they are"
        : `Map of ${STATE_BY_CODE[v].name} by county, shaded by drought category or by how many categories each county moved`,
    [],
  );

  /* Linked charts follow the view: national totals, or the open state. */
  const place = placeOf(view);

  const area = usePusher({ minGap: CHART_GAP });
  const chartVersion = `${theme}-${narrow}`;
  const areaKey = `${chartVersion}|${place.index}|${w}`;
  const latestArea = useRef({ model, index: place.index, w, theme, narrow });
  useEffect(() => {
    latestArea.current = { model, index: place.index, w, theme, narrow };
  });
  const buildArea = () => {
    const a = latestArea.current;
    return areaSource(a.model, a.index, a.w, a.theme, a.narrow);
  };
  useEffect(() => {
    area.push(areaKey, buildArea);
  }, [areaKey, area]);
  const onAreaReady = useCallback(
    (c: FusionChartInstance) => {
      area.attach(c);
      area.push(`${areaKey}|ready`, buildArea);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [area],
  );

  const pinned = place.index;
  const rows = useMemo(() => worseRows(model, w, pinned), [model, w, pinned]);
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  });
  const bars = usePusher({ minGap: CHART_GAP });
  const barKey = `${chartVersion}|${pinned}|${rows.map((r) => `${r.state}:${Math.round(r.worse * 1000)}`).join(",")}`;
  useEffect(() => {
    bars.push(barKey, () => worseSource(rowsRef.current, pinned, w, theme, narrow));
  }, [barKey, bars, pinned, w, theme, narrow]);
  const onBarsReady = useCallback((c: FusionChartInstance) => bars.attach(c), [bars]);
  const barEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        const row = typeof i === "number" ? rowsRef.current[i] : undefined;
        if (row) openRef.current(STATES[row.state].code);
      },
    }),
    [],
  );

  /* Transport. */
  const onPlayPause = () => {
    if (step) {
      // Pause a running scenario where it is; after it has finished, Play carries on from its last week.
      takeOver();
      setPlaying(!scenario.playing && step.pos < FRAMES - 1);
      return;
    }
    if (!playing && pos >= FRAMES - 1) jump(0);
    setPlaying((v) => !v);
  };
  const onScrub = (v: number) => {
    if (step) takeOver();
    jump(v);
  };
  const onSpeed = (s: Speed) => {
    setSpeed(s);
    if (scenario.playing) {
      takeOver();
      setPlaying(true);
    }
  };
  const runScenario = () => {
    setPlaying(false);
    setSelCounty(null);
    setSelReservoir(null);
    touched.current = true;
    scenario.play();
  };
  const setMode = (m: MapMode) => {
    touched.current = true;
    if (step) takeOver();
    setUserMode(m);
  };
  const setWin = (n: Window) => {
    touched.current = true;
    if (step) takeOver();
    setUserWin(n);
  };

  /* Numbers for the header and tiles. */
  const head = step && scenario.playing ? scenarioHeadline(model, step, counties) : headline(model, w, view, mapMode, win);
  const s = shares(model, place.index, w);
  const last = shares(model, place.index, Math.max(0, w - 1));
  const month = shares(model, place.index, Math.max(0, w - 4));
  const week = changeOver(model, w, 1);
  const worse = place.index === null ? week.conusWorse : week.worse[place.index];
  const better = place.index === null ? week.conusBetter : week.better[place.index];
  const spark: number[] = [];
  for (let t = Math.max(0, w - 25); t <= w; t++) spark.push(inDrought(shares(model, place.index, t)));
  const scope = reservoirScope(view);
  const lowNow = scope.filter((k) => level(model, k, w) < LOW_LEVEL);
  const lowBefore = scope.filter((k) => level(model, k, Math.max(0, w - 4)) < LOW_LEVEL);
  const newLow = lowNow.filter((k) => !lowBefore.includes(k));
  const severeStatus: Status | undefined = severe(s) >= 0.4 ? "critical" : severe(s) >= 0.15 ? "watch" : undefined;
  const lowStatus: Status | undefined = newLow.length ? "critical" : lowNow.length ? "watch" : undefined;

  const slots: GaugeSlot[] = gaugeSlots(model, view, w, selReservoir).map((k) => {
    const r = RESERVOIRS[k];
    return { id: r.id, name: r.name, states: r.states.join(", "), pct: level(model, k, w), change: level(model, k, w) - level(model, k, Math.max(0, w - 4)), selected: selReservoir === r.id };
  });

  const st = view === "US" ? null : STATE_BY_CODE[view];
  const county = selCounty && selCounty.code === view && counties[view] ? { c: counties[view], i: counties[view].cm.index[selCounty.id] } : null;
  const countyName = county && county.i !== undefined ? county.c.cm.names[county.i] : "";

  const isPlaying = scenario.playing || playing;
  const stampText = `Valid ${dateText(w)}`;

  const mapPanel = (
    <Panel
      title={st ? `${st.name}, county by county` : "United States"}
      subtitle={st ? "Click a county for its year" : "Click a state to open its counties"}
      aside={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Map shows"
            value={mapMode}
            onChange={setMode}
            options={[
              { value: "current", label: "Current" },
              { value: "change", label: "Change" },
            ]}
          />
          {mapMode === "change" && (
            <Segmented
              label="Change over"
              value={String(win) as `${Window}`}
              onChange={(v) => setWin(Number(v) as Window)}
              options={CHANGE_WINDOWS.map((n) => ({ value: String(n) as `${Window}`, label: `${n} wk` }))}
            />
          )}
          {st ? (
            <button type="button" onClick={back} className={CONTROL}>
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9.5 3.5 5 8l4.5 4.5" />
              </svg>
              All states
            </button>
          ) : (
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) openState(e.target.value);
              }}
              className={cn(CONTROL, "pr-2")}
              aria-label="Open a state's counties"
            >
              <option value="">Open a state</option>
              {DRILL_MENU.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </select>
          )}
        </div>
      }
    >
      {narrow && (
        <p className="mb-2 text-xs text-muted">
          <span className="font-semibold text-ink">{stampText}</span>, {mapMode === "change" ? `change over ${windowText(win)}` : `${fmtPct(severe(s))} severe or worse`}
        </p>
      )}
      <div ref={boxRef} className="w-full">
        {height > 0 ? (
          <DroughtMap view={view} frame={frame} counties={counties} height={height} labelFor={labelFor} onDrill={onDrill} onCounty={onCounty} onReservoir={onReservoir} onShapes={onShapes} onFirstDraw={onFirstDraw} />
        ) : (
          <div className="h-[220px] animate-pulse rounded-xl bg-surface2" aria-hidden="true" />
        )}
      </div>
      <MapLegend theme={theme} view={view} mode={mapMode} width={width || 1200} />
      {county && county.i !== undefined && st && (
        <CountyCard name={/county|parish|borough|city/i.test(countyName) || st.code === "AK" ? countyName : `${countyName} ${st.code === "LA" ? "Parish" : "County"}`} cm={county.c.cm} i={county.i} w={w} theme={theme} onClose={() => setSelCounty(null)} />
      )}
    </Panel>
  );

  return (
    <div className="flex flex-col gap-4">
      {mapPanel}

      <TransportBar
        playing={isPlaying}
        onPlayPause={onPlayPause}
        speed={speed}
        onSpeed={onSpeed}
        position={p}
        max={FRAMES - 1}
        onScrub={onScrub}
        stamp={stampText}
        scenario={{ playing: scenario.playing, progress: scenario.progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: takeOver, label: "Run flash drought" }}
      />

      <section aria-label="Drought status" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
            {head.title}
          </p>
          <p className="text-sm text-muted">{head.detail}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
          <Pill>Simulated</Pill>
          <span className="font-mono text-sm tabular-nums text-ink">
            Week {p} of {FRAMES - 1}
          </span>
          <span className={LABEL}>Released Thursday {releaseText(w)}</span>
        </div>
      </section>

      <KpiGrid count={6} className="xl:grid-cols-6">
        <KpiTile
          label="In drought"
          value={fmtPct(inDrought(s))}
          delta={{ text: `${pts(inDrought(s) - inDrought(last))} on last week`, direction: dir(inDrought(s) - inDrought(last)), good: inDrought(s) < inDrought(last) }}
          spark={spark}
        />
        <KpiTile
          label="Severe or worse"
          value={fmtPct(severe(s))}
          delta={{ text: `${pts(severe(s) - severe(month))} in 4 weeks`, direction: dir(severe(s) - severe(month)), good: severe(s) < severe(month) }}
          status={severeStatus}
        />
        <KpiTile label="Extreme or worse" value={fmtPct(s[4] + s[5])} note={`D4 exceptional ${fmtPct(s[5])}`} />
        <KpiTile label="Dry or worse" value={fmtPct(1 - s[0])} note="D0 to D4" />
        <KpiTile label="Worse this week" value={fmtPct(worse)} note={`Better ${fmtPct(better)}`} />
        <KpiTile
          label={`Reservoirs under ${LOW_LEVEL}%`}
          value={scope.length ? String(lowNow.length) : "None"}
          unit={scope.length ? `of ${scope.length}` : undefined}
          delta={scope.length && newLow.length ? { text: `${newLow.length} new in 4 weeks`, direction: "up", good: false } : undefined}
          note={scope.length ? (newLow.length ? undefined : "None new in 4 weeks") : "None in this state"}
          status={lowStatus}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title={st ? `Reservoirs in and near ${st.name}` : "Lowest six reservoirs"} subtitle="Percent full this week">
          <ReservoirGauges slots={slots} theme={theme} onSelect={onReservoir} />
        </Panel>
        <Panel title="Biggest weekly degradation" subtitle="Share of each state's area worse than last week">
          <LiveChart
            packs={CHART_PACKS}
            type="bar2d"
            label="Bar chart of the eight states where the largest share of area got worse since last week"
            className="h-[300px] w-full lg:h-full lg:min-h-[300px]"
            version={chartVersion}
            interactive
            events={barEvents}
            build={() => worseSource(rowsRef.current, pinned, w, theme, narrow)}
            onReady={onBarsReady}
          />
        </Panel>
      </div>

      <Panel title={`Share of area in each category, ${place.index === null ? "lower 48" : place.name}`} subtitle={`Weekly, ${dateText(YEAR_START)} to ${dateText(WEEKS - 1)}`}>
        <LiveChart
          packs={CHART_PACKS}
          type="stackedarea2d"
          label={`Stacked area chart of the share of ${place.index === null ? "the lower 48" : place.name} in each drought category, week by week up to ${dateText(w)}`}
          className="h-[260px] w-full sm:h-[300px]"
          version={chartVersion}
          build={buildArea}
          onReady={onAreaReady}
        />
        <CategoryKey theme={theme} />
      </Panel>
    </div>
  );
}
