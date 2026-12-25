import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  AlertRail,
  Badge,
  CONTROL,
  KpiTile,
  LiveChart,
  Panel,
  TONE_DOT,
  TransportBar,
  useMediaQuery,
  useNarrow,
  useTick,
  type Alert,
  type Delta,
  type Speed,
  type Status,
  type Tone,
} from "@/components/dashboards/kit";
import { fmtPeople, peopleSource, WARN_COLOR, type View } from "./HurricaneTracker.charts";
import { STATES, type StateCode } from "./HurricaneTracker.geo";
import { CountyList, HurricaneMap, IntensityChart, LABEL, MapLegend, WarningsList } from "./HurricaneTracker.parts";
import {
  ADVISORIES,
  advisory,
  advisoryAt,
  advisoryHour,
  categoryOf,
  clockText,
  END_H,
  LANDFALL_H,
  letterOf,
  logFor,
  motionAt,
  mph,
  STORM,
  strengthText,
  type Advisory,
  type LogEntry,
  type Warn,
} from "./HurricaneTracker.storm";

const TICK_MS = 250;
/** Simulated hours per real second at 1×: an advisory a minute. */
const BASE_RATE = 0.1;
const START_ADVISORY = 10;
const CHART_PACKS: Pack[] = ["charts"];

/** Run scenario: advisory 7 to advisory 10 in a minute, as Mara strengthens and the cone swings west. */
const SCENARIO_S = 60;
const SCENARIO_FROM = advisoryHour(7);
const SCENARIO_TO = advisoryHour(10);
function scenarioHour(t: number): number {
  if (t < 4) return SCENARIO_FROM;
  if (t > 52) return SCENARIO_TO;
  return SCENARIO_FROM + ((t - 4) / 48) * (SCENARIO_TO - SCENARIO_FROM);
}

function statusOf(adv: Advisory): Status {
  const top = Math.max(...Object.values(adv.stateWarn)) as Warn;
  if (top >= 4 || categoryOf(adv.fix.wind) >= 3) return "critical";
  if (top > 0 || letterOf(adv.fix.wind) !== "D") return "watch";
  return "normal";
}

const TONE_OF: Record<Status, Tone> = { normal: "ok", watch: "warn", critical: "bad", offline: "info" };

function delta(now: number, before: number | null, unit: string, upGood: boolean): Delta | undefined {
  if (before === null) return undefined;
  const d = Math.round(now - before);
  if (d === 0) return { text: "No change", direction: "flat" };
  return { text: `${d > 0 ? "+" : "−"}${Math.abs(d).toLocaleString("en-US")}${unit}`, direction: d > 0 ? "up" : "down", good: d > 0 ? upGood : !upGood };
}

function peopleDelta(now: number, before: number | null): Delta | undefined {
  if (before === null) return undefined;
  const d = now - before;
  if (Math.abs(d) < 500) return { text: "No change", direction: "flat" };
  return { text: `${d > 0 ? "+" : "−"}${fmtPeople(Math.abs(d))}`, direction: d > 0 ? "up" : "down", good: d < 0 };
}

const LOG_STATUS: Record<LogEntry["level"], Status> = { info: "normal", watch: "watch", warning: "critical" };

export default function HurricaneTracker() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  // Tailwind's breakpoints, in rem as the stylesheet has them, so the map's height changes where the layout does.
  const xl = useMediaQuery("(min-width: 80rem)");
  const wide = useMediaQuery("(min-width: 96rem)");
  const sm = useMediaQuery("(min-width: 40rem)");
  const lg = useMediaQuery("(min-width: 64rem)");
  const [h, setH] = useState(advisoryHour(START_ADVISORY));
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<Speed>(10);
  const [scenario, setScenario] = useState<number | null>(null);
  const [view, setView] = useState<View>("US");

  useTick(
    () => {
      if (scenario !== null) {
        const t = scenario + TICK_MS / 1000;
        if (t >= SCENARIO_S) {
          setScenario(null);
          setH(SCENARIO_TO);
          setPlaying(true);
        } else setScenario(t);
        return;
      }
      setH((cur) => {
        const next = cur + speed * BASE_RATE * (TICK_MS / 1000);
        return next > END_H ? 0 : next;
      });
    },
    TICK_MS,
    playing || scenario !== null,
  );

  const now = scenario !== null ? scenarioHour(scenario) : h;
  const n = advisoryAt(now);
  const adv = advisory(n);
  const prev = n > 1 ? advisory(n - 1) : null;
  const status = statusOf(adv);
  const motion = motionAt(adv.h);
  const landed = now >= LANDFALL_H;
  const dissipating = adv.forecast.length < 2;

  const drill = useCallback((code: StateCode) => setView(code), []);
  const stopScenario = () => {
    if (scenario === null) return;
    setH(scenarioHour(scenario));
    setScenario(null);
  };

  // People chart: one instance, fed after its first draw.
  const peopleVersion = `${mode}-${narrow}`;
  const peopleChart = useRef<FusionChartInstance | null>(null);
  const peopleDrawn = useRef("");
  useEffect(() => {
    peopleChart.current = null;
  }, [peopleVersion]);
  useEffect(() => {
    const chart = peopleChart.current;
    if (!chart || chart.disposed) return;
    const key = `${n}|${peopleVersion}`;
    if (key === peopleDrawn.current) return;
    peopleDrawn.current = key;
    chart.setChartData(peopleSource(n, mode, narrow), "json");
  });

  const series = Array.from({ length: n }, (_, i) => advisory(i + 1));
  const hwPeople = adv.people[4];
  const hwCoastMi = Math.round(adv.coastKm[4] / 1.609);

  const log: Alert[] = [];
  for (let k = 1; k <= n; k++) for (const e of logFor(k)) if (e.h <= now + 1e-6) log.push({ id: e.id, status: LOG_STATUS[e.level], time: clockText(e.h, true), title: e.title, detail: e.detail });
  log.reverse();
  log.length = Math.min(log.length, 8);

  const mapHeight = wide ? 700 : xl ? 600 : lg ? 520 : sm ? 420 : 250;
  const stateName = view === "US" ? null : STATES[view].name;
  const headline = dissipating ? `${STORM} is dissipating over land` : `${strengthText(adv.fix.wind)} ${STORM}`;
  const mapLabel = (v: View) =>
    v === "US"
      ? `Map of the United States with ${STORM}'s past track, forecast track and cone from advisory ${n}. States are colored by their highest watch or warning, and the coast by each stretch.`
      : `Map of ${STATES[v].name} counties colored by watch or warning, with ${STORM}'s forecast cone from advisory ${n}`;

  const nextAdv = n < ADVISORIES ? clockText(advisoryHour(n + 1), true) : null;
  const landfallKpi = landed
    ? { value: "Made landfall", note: `${clockText(LANDFALL_H)} near Bayou La Batre` }
    : adv.landfall
      ? { value: `In ${Math.max(1, Math.round(adv.landfall.h - now))} h`, note: `Forecast ${clockText(adv.landfall.h, true)}` }
      : { value: "Not yet", note: "More than 2 days away" };

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={view === "US" ? "Forecast cone, watches and warnings" : `${stateName} counties`}
        subtitle={
          view === "US"
            ? dissipating
              ? "The last advisories carry no forecast cone"
              : "Click a colored state for its counties"
            : `Watches and warnings from advisory ${n}`
        }
        className="xl:col-span-8"
        aside={
          view !== "US" ? (
            <button type="button" onClick={() => setView("US")} className={CONTROL}>
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M10 3.5 5.5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Back to the US
            </button>
          ) : undefined
        }
      >
        <HurricaneMap view={view} adv={adv} h={now} mode={mode} narrow={narrow} height={mapHeight} labelFor={mapLabel} onDrill={drill} />
        <MapLegend mode={mode} view={view} />
      </Panel>

      <TransportBar
        playing={playing && scenario === null}
        onPlayPause={() => {
          if (scenario !== null) {
            stopScenario();
            setPlaying(false);
            return;
          }
          setPlaying((p) => !p);
        }}
        speed={speed}
        onSpeed={setSpeed}
        position={n - 1}
        max={ADVISORIES - 1}
        onScrub={(i) => {
          setScenario(null);
          setH(advisoryHour(i + 1));
        }}
        stamp={`Advisory ${n}, ${clockText(adv.h, true)}`}
        scenario={{
          playing: scenario !== null,
          progress: (scenario ?? 0) / SCENARIO_S,
          duration: SCENARIO_S,
          onPlay: () => {
            setView("US");
            setScenario(0);
          },
          onStop: stopScenario,
        }}
      />

      <section aria-label="Storm status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-2 flex size-3 shrink-0" aria-hidden="true">
              {(playing || scenario !== null) && status !== "normal" && <span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[TONE_OF[status]])} />}
              <span className={cn("relative inline-flex size-3 rounded-full", TONE_DOT[TONE_OF[status]])} />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {headline}
              </p>
              <p className="text-sm text-muted">
                Advisory {n} of {ADVISORIES}, issued {clockText(adv.h, true)} CDT{nextAdv ? `. Next advisory ${nextAdv}` : ". Last advisory"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Simulated</span>
            <span className="font-mono text-sm tabular-nums text-ink">{clockText(now)}</span>
            <span className={LABEL}>CDT</span>
            {scenario !== null && <Badge tone="info">Scenario running</Badge>}
            {!playing && scenario === null && <Badge tone="info">Paused</Badge>}
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          label="Maximum wind"
          value={String(mph(adv.fix.wind))}
          unit="mph"
          delta={prev ? delta(mph(adv.fix.wind), mph(prev.fix.wind), " mph", false) : undefined}
          spark={series.map((a) => a.fix.wind)}
          status={categoryOf(adv.fix.wind) >= 3 ? "critical" : letterOf(adv.fix.wind) === "H" ? "watch" : undefined}
          note={categoryOf(adv.fix.wind) ? `Category ${categoryOf(adv.fix.wind)}` : strengthText(adv.fix.wind)}
        />
        <KpiTile label="Pressure" value={String(adv.fix.pressure)} unit="mb" delta={prev ? delta(adv.fix.pressure, prev.fix.pressure, " mb", true) : undefined} spark={series.map((a) => -a.fix.pressure)} />
        <KpiTile label="Movement" value={motion.dir} unit={`${motion.mph} mph`} note={landed ? "Over land" : "Over water"} />
        <KpiTile
          label="Hurricane warning"
          value={fmtPeople(hwPeople)}
          unit="people"
          delta={peopleDelta(hwPeople, prev ? prev.people[4] : null)}
          spark={series.map((a) => a.people[4])}
          status={hwPeople > 0 ? "critical" : undefined}
          note={hwCoastMi ? `${hwCoastMi} mi coast` : "None in force"}
        />
        <KpiTile
          label="Inside the cone"
          value={fmtPeople(Object.values(adv.conePeople).reduce((s, v) => s + v, 0))}
          unit="people"
          spark={series.map((a) => Object.values(a.conePeople).reduce((s, v) => s + v, 0))}
          note="Five states modeled"
        />
        <KpiTile label="Landfall" value={landfallKpi.value} note={landfallKpi.note} status={adv.landfall && !landed ? "watch" : undefined} />
      </dl>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title={view === "US" ? "Watches and warnings" : `${stateName} under the storm`} subtitle={view === "US" ? `Advisory ${n}` : "Counties on alert or in the cone"}>
          {view === "US" ? <WarningsList adv={adv} mode={mode} onDrill={drill} /> : <CountyList code={view} adv={adv} mode={mode} />}
        </Panel>
        <Panel title="Advisory log" subtitle="Newest first" className="min-h-48">
          <div tabIndex={0} role="region" aria-label="Advisory log entries" className="-m-1 max-h-[420px] min-h-0 flex-1 overflow-y-auto p-1">
            <AlertRail alerts={log} empty="No advisories yet" />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel title="Intensity forecast" subtitle={`Advisory ${n}, wind in mph`} className="lg:col-span-7">
          <IntensityChart adv={adv} mode={mode} narrow={narrow} label={`Line chart of ${STORM}'s observed wind and the 120-hour intensity forecast from advisory ${n}, with an uncertainty band`} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <li className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-ink" aria-hidden="true" />
              Observed
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full border-t-2 border-dashed" style={{ borderColor: mode === "dark" ? "#b9a8ff" : "#6d4bff" }} aria-hidden="true" />
              Forecast
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm opacity-40" style={{ backgroundColor: mode === "dark" ? "#b9a8ff" : "#6d4bff" }} aria-hidden="true" />
              Forecast range
            </li>
          </ul>
        </Panel>

        <Panel title="People under watches and warnings" subtitle="By advisory, five Gulf and Atlantic states" className="lg:col-span-5">
          <LiveChart
            packs={CHART_PACKS}
            type="stackedcolumn2d"
            label={`Stacked column chart of people under each watch or warning type for the last advisories, up to advisory ${n}`}
            className="h-[260px] w-full sm:h-[300px]"
            version={peopleVersion}
            build={() => peopleSource(n, mode, narrow)}
            onReady={(chart) => {
              peopleChart.current = chart;
              peopleDrawn.current = "";
            }}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {([4, 3, 2, 1] as const).map((w) => (
              <li key={w} className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ backgroundColor: WARN_COLOR[w][mode] }} aria-hidden="true" />
                {["", "Tropical storm watch", "Tropical storm warning", "Hurricane watch", "Hurricane warning"][w]}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

