import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useTheme } from "@/components/theme";
import {
  CONTROL,
  fmtInt,
  KpiGrid,
  KpiTile,
  Panel,
  PlayPause,
  ScenarioButton,
  Segmented,
  StatusBar,
  TONE_TEXT,
  statusHex,
  useNarrow,
  useTick,
  type Delta,
  type Status,
} from "@/components/dashboards/kit";
import {
  approvalsSource,
  AREA_COLOR,
  countColors,
  countsSource,
  decidersSource,
  enrollmentSource,
  funnelSource,
  funnelStages,
  ganttHeight,
  KIND_COLOR,
  markColor,
  money,
  nationSource,
  oddsSource,
  percent,
  PHASE_COLOR,
  pipelineSource,
  quiet,
  signedMoney,
  spendSource,
  stageColor,
  trialsSource,
  type SwingBy,
} from "@/components/dashboards/PharmaPipeline.charts";
import { Chart, Fact, GanttBox, Key, Labelled, Legend } from "@/components/dashboards/PharmaPipeline.parts";
import { APPROVALS, APPROVALS_TO, REGISTRY_DATE, SOURCES } from "@/components/dashboards/PharmaPipeline.real";
import {
  addSites,
  AREAS,
  backToPlan,
  BY_ID,
  callResult,
  CANDIDATES,
  clearCalls,
  COMPANY,
  createPharma,
  deciders,
  enroll,
  FIRST_YEAR,
  fullDate,
  GOAL,
  HERO,
  LAST_DAY,
  LAST_YEAR,
  latestResult,
  monthOf,
  oddsOf,
  outlookOf,
  PHASES,
  planOf,
  playSlow,
  recruiting,
  replayYear,
  RESULT_WORD,
  SCENARIO_DAYS,
  SCENARIO_SECONDS,
  setStudy,
  shortDate,
  siteOffer,
  SITES_OPEN_AFTER,
  SLOW_FROM,
  spendThisYear,
  stepPharma,
  TICK_MS,
  type Outlook,
  type PharmaState,
  type Study,
} from "@/components/dashboards/PharmaPipeline.sim";
import type { Pack } from "@/lib/catalog";
import type { FusionRenderProps } from "@/lib/fusion";

const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];
const GANTT: Pack[] = ["gantt"];

type RealPhase = "1" | "2" | "3";
const PHASE_OPTIONS: { value: RealPhase; label: string }[] = [
  { value: "1", label: "Phase 1" },
  { value: "2", label: "Phase 2" },
  { value: "3", label: "Phase 3" },
];
const STUDIES: { value: Study; label: string }[] = [
  { value: "recent", label: "2011–2020" },
  { value: "earlier", label: "2005–2015" },
];
const SWINGS: { value: SwingBy; label: string }[] = [
  { value: "value", label: "Value" },
  { value: "approvals", label: "Approvals" },
];
const SITE_OPTIONS = ["0", "20", "40", "60"].map((value) => ({ value, label: value === "0" ? "None" : value }));

const dateInWords = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const signedInt = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmtInt(Math.abs(n))}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function delta(value: number, text: string, good: "up" | "down" | null): Delta {
  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  return { text, direction, good: good === null || direction === "flat" ? undefined : direction === good };
}

/** The one-line answer at the top, and the line under it. */
function headline(s: PharmaState): { status: Status; title: string; detail: string } {
  const { snap } = s;
  const behind = s.enrolledPlan > 60 && s.enrolled < s.enrolledPlan * 0.9;
  const status: Status = snap.goalChance < 0.4 ? "critical" : behind || snap.goalChance < 0.6 ? "watch" : "normal";
  const total = `${snap.approvals.toFixed(1)} approvals expected by ${LAST_YEAR}`;
  if (s.slow) {
    const hero = outlookOf(snap, HERO);
    const name = BY_ID[HERO].name;
    const offer = siteOffer(s, HERO);
    const slip = Math.round((hero.readout - hero.planReadout) / 7);
    const now = `${name}'s result: ${fullDate(hero.readout)}. Plan: ${fullDate(hero.planReadout)}`;
    if (hero.result !== null) return { status, title: total, detail: `${name} ${RESULT_WORD[BY_ID[HERO].phase][hero.result ? 0 : 1]}` };
    if (s.day < SLOW_FROM) return { status, title: "The year starts on plan", detail: total };
    if (offer && s.day >= s.sites[HERO].day + SITES_OPEN_AFTER) return { status, title: `New sites win back ${plural(Math.round(offer.weeks), "week")}`, detail: now };
    if (offer) return { status, title: `${offer.count} more sites on the way for ${name}`, detail: now };
    return { status, title: slip > 1 ? `${name} slips by ${plural(slip, "week")}` : "Enrollment slows at every site", detail: now };
  }
  if (s.day >= LAST_DAY) return { status, title: total, detail: `The plan year is complete. The goal is ${GOAL}` };
  const latest = latestResult(snap);
  if (latest && s.day - latest.readout <= 21) {
    const c = BY_ID[latest.id];
    return { status, title: total, detail: `${c.name} ${RESULT_WORD[c.phase][latest.result ? 0 : 1]} on ${shortDate(latest.readout)}` };
  }
  const next = snap.outlooks.filter((o) => o.result === null && o.readout > s.day).sort((a, b) => a.readout - b.readout)[0];
  return { status, title: total, detail: next ? `Next result: ${BY_ID[next.id].name} on ${shortDate(next.readout)}. The goal is ${GOAL}` : `The goal is ${GOAL}` };
}

export default function PharmaPipeline() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const look = `${mode}-${narrow}`;
  const [state, setState] = useState(() => createPharma());
  const [running, setRunning] = useState(true);
  const [selected, setSelected] = useState(HERO);
  const [trialId, setTrialId] = useState(HERO);
  const [swingBy, setSwingBy] = useState<SwingBy>("value");
  const [realPhase, setRealPhase] = useState<RealPhase>("3");

  const over = state.day >= LAST_DAY;
  useTick(() => setState(stepPharma), TICK_MS, running && !over);

  const select = useCallback((id: string) => {
    const c = BY_ID[id];
    if (!c) return;
    setSelected(id);
    if (c.trial) {
      setTrialId(id);
      setRealPhase(String(c.phase) as RealPhase);
    }
  }, []);

  const { snap, study } = state;
  const plan = planOf(study);
  const list = useMemo(() => deciders(snap, swingBy, narrow ? 7 : 9), [snap, swingBy, narrow]);
  const candidate = BY_ID[selected];
  const own = outlookOf(snap, selected);
  const odds = useMemo(() => oddsOf(candidate.area, study), [candidate, study]);
  const stages = funnelStages(candidate, odds);
  const { status, title, detail } = headline(state);

  // ---------------------------------------------------------------- sources, each redrawn only when its part changes

  const approvals = useMemo(() => approvalsSource(snap, plan, mode, narrow), [snap, plan, mode, narrow]);
  const decided = useMemo(() => decidersSource(list, swingBy, mode, narrow), [list, swingBy, mode, narrow]);
  const counts = useMemo(() => countsSource(snap, mode), [snap, mode]);
  const spending = useMemo(() => spendSource(snap, mode, narrow), [snap, mode, narrow]);
  const funnel = useMemo(() => funnelSource(candidate, odds, mode), [candidate, odds, mode]);
  const phase = Number(realPhase) as 1 | 2 | 3;
  const success = useMemo(() => oddsSource(phase, study, mode, narrow), [phase, study, mode, narrow]);
  const sizes = useMemo(() => trialsSource(phase, candidate, mode, narrow), [phase, candidate, mode, narrow]);
  const nation = useMemo(() => nationSource(mode, narrow), [mode, narrow]);
  const trial = BY_ID[trialId];
  const trialOutlook = outlookOf(snap, trialId);
  const { slow, sites } = state;
  const enrollment = useMemo(
    () => enrollmentSource(trial, enroll(trial, { day: snap.day, slow, sites }, trial.phase === 1 ? 7 : 14), mode, narrow),
    [trial, snap, slow, sites, mode, narrow],
  );
  const buildPipeline = (width: number) => pipelineSource(snap, selected, mode, narrow, width);
  // The timeline moves by days, too little to see, so it redraws every two weeks and whenever a result or a date changes.
  const pipelineFrame = [look, selected, Math.floor(snap.day / 14), study, ...snap.outlooks.map((o) => `${o.result}${o.called}${Math.round(o.readout / 21)}`)].join();

  // ---------------------------------------------------------------- clicks

  const decideEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataPlotClick: (_e, args) => {
        const { dataIndex, datasetIndex } = (args ?? {}) as { dataIndex?: number; datasetIndex?: number };
        const o = list[Number(dataIndex)];
        if (!o) return;
        const good = Number(datasetIndex) === 1;
        setState((s) => callResult(s, o.id, s.calls[o.id] === good ? null : good));
        select(o.id);
      },
    }),
    [list, select],
  );
  const approvalEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataPlotClick: (_e, args) => {
        const { dataIndex, datasetIndex } = (args ?? {}) as { dataIndex?: number; datasetIndex?: number };
        const area = AREAS[Number(datasetIndex)]?.id;
        const y = Number(dataIndex);
        const best = snap.outlooks.filter((o) => BY_ID[o.id].area === area).sort((a, b) => b.years[y] - a.years[y])[0];
        if (best && best.years[y] > 0) select(best.id);
      },
    }),
    [snap, select],
  );
  const pipelineEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataPlotClick: (_e, args) => {
        const { taskId, id } = (args ?? {}) as { taskId?: string; id?: string };
        select(String(taskId ?? id ?? "").toLowerCase().split("-")[0]);
      },
      processClick: (_e, args) => {
        const { id, processId } = (args ?? {}) as { id?: string; processId?: string };
        select(String(processId ?? id ?? "").toLowerCase());
      },
    }),
    [select],
  );

  // ---------------------------------------------------------------- readings

  const points = Math.round(snap.goalChance * 100) - Math.round(plan.goalChance * 100);
  const worth = Math.round((snap.value - plan.value) / 100) * 100;
  const spend = spendThisYear(snap);
  const extra = Math.round(spend - spendThisYear(plan));
  // A few patients either way is a normal week, not news.
  const gap = state.enrolled - Math.round(state.enrolledPlan);
  const patients = Math.abs(gap) <= Math.max(5, state.enrolledPlan * 0.03) ? 0 : gap;
  const calls = Object.keys(state.calls).length;
  const trail = state.trail.slice(-40);
  const areaKeys = AREAS.map((a) => <Key key={a.id} color={AREA_COLOR[mode][a.id]} label={a.name} />);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar status={status} title={title} detail={detail} meta={fullDate(state.day)} label="Portfolio status">
        {over ? (
          <button type="button" className={CONTROL} onClick={() => setState(replayYear)}>
            Replay year
          </button>
        ) : (
          <PlayPause running={running} onToggle={() => setRunning((v) => !v)} />
        )}
        {state.slow && !state.scenario && (
          <button type="button" className={CONTROL} onClick={() => setState(backToPlan)}>
            Back to plan
          </button>
        )}
        <ScenarioButton
          label="Play slow enrollment"
          playing={state.scenario}
          progress={Math.min(1, state.day / SCENARIO_DAYS)}
          duration={SCENARIO_SECONDS}
          onPlay={() => {
            select(HERO);
            setRunning(true);
            setState(playSlow);
          }}
          onStop={() => setState(backToPlan)}
        />
      </StatusBar>

      <KpiGrid count={4} oneRow>
        <KpiTile
          label={`Chance of ${GOAL} approvals`}
          value={percent(snap.goalChance)}
          delta={delta(points, points === 0 ? "Same as on Jan 1" : `${signedInt(points)} points since Jan 1`, "up")}
          spark={trail.map((p) => p.goalChance * 100)}
        />
        <KpiTile label="Risk-adjusted value" value={money(snap.value)} delta={delta(worth, worth === 0 ? "Same as on Jan 1" : `${worth > 0 ? "+" : "−"}$${(Math.abs(worth) / 1000).toFixed(1)}B since Jan 1`, "up")} spark={trail.map((p) => p.value)} />
        <KpiTile label={`Spend in ${FIRST_YEAR}`} value={money(spend)} delta={delta(extra, extra === 0 ? "On plan" : `${signedMoney(extra)} against plan`, null)} spark={trail.map((p) => p.spend)} />
        <KpiTile
          label={`Patients enrolled in ${FIRST_YEAR}`}
          value={fmtInt(state.enrolled)}
          delta={delta(patients, patients === 0 ? "On plan" : `${signedInt(patients)} against plan`, "up")}
          spark={trail.map((p) => p.enrolled)}
        />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          title="Approvals by year"
          subtitle={`Eight in ten futures end with ${snap.low} to ${snap.high}`}
          simulated
          value={snap.approvals.toFixed(1)}
          unit={`by ${LAST_YEAR}`}
          className="xl:col-span-6"
        >
          <Chart
            key={look}
            packs={CHARTS}
            type="stackedcolumn2dline"
            interactive
            label={`Stacked columns of expected approvals a year by disease area, ${FIRST_YEAR} to ${LAST_YEAR}: ${snap.byYear.map((v, y) => `${FIRST_YEAR + y} ${v.toFixed(1)}`).join(", ")}. Diamonds mark the plan on January 1`}
            className="h-[300px] sm:h-[320px]"
            source={approvals}
            events={approvalEvents}
          />
          <Legend label="Disease areas" className="mt-2">
            {areaKeys}
            <Key color={markColor(mode)} label="Plan on January 1" mark="diamond" alpha={0} />
          </Legend>
        </Panel>

        <Panel title="Deciding results" simulated aside={<Segmented label="Measure" options={SWINGS} value={swingBy} onChange={setSwingBy} />} className="xl:col-span-6">
          <Chart
            key={look}
            packs={CHARTS}
            type="stackedbar2d"
            interactive
            label={`Bars around zero: how far each candidate's next result would move the ${swingBy === "value" ? "portfolio's value" : "expected approvals"}. Largest first: ${list.map((o) => BY_ID[o.id].name).join(", ")}`}
            className="h-[300px] sm:h-[320px]"
            source={decided}
            events={decideEvents}
          />
          <div className="mt-2 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Legend label="Bar shades">
              <Key color={quiet(mode)} label="If it fails" alpha={0.45} />
              <Key color={quiet(mode)} label="If it succeeds" />
            </Legend>
            {calls > 0 && (
              <button type="button" className={CONTROL} onClick={() => setState(clearCalls)}>
                Clear {plural(calls, "call")}
              </button>
            )}
          </div>
        </Panel>
      </div>

      <Panel title={`Pipeline to ${LAST_YEAR}`} simulated>
        <GanttBox
          packs={GANTT}
          label={`Timeline of ${CANDIDATES.length} candidates from ${FIRST_YEAR - 1} to ${LAST_YEAR}. Each bar is a phase, fainter the less likely the candidate gets there. Click a bar to open the candidate`}
          height={ganttHeight(narrow)}
          frame={pipelineFrame}
          build={buildPipeline}
          events={pipelineEvents}
        />
        <Legend label="Timeline key" className="mt-2">
          {areaKeys}
          <Key color={quiet(mode)} label="Less likely" alpha={0.35} />
          <Key color={statusHex("normal", mode)} label="Succeeded" mark="diamond" />
          <Key color={statusHex("critical", mode)} label="Failed" mark="cross" />
        </Legend>
      </Panel>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          title={candidate.name}
          subtitle={`${candidate.target}, ${PHASES[candidate.phase].toLowerCase()}`}
          simulated
          aside={
            <select aria-label="Candidate" className={CONTROL} value={selected} onChange={(e) => select(e.target.value)}>
              {AREAS.map((a) => (
                <optgroup key={a.id} label={a.name}>
                  {CANDIDATES.filter((c) => c.area === a.id).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          }
          className="xl:col-span-5"
        >
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3">
            <Fact label={state.day >= own.readout ? "Result came" : "Next result"} value={fullDate(own.readout)} />
            <Fact label="Approval odds" value={percent(own.odds)} />
            <Fact label="Value today" value={money(own.value)} />
            <Fact label="If it works" value={monthOf(own.approval)} />
            <Fact label="Cost to result" value={money(own.costToDecision)} />
            <Fact label="Value if good" value={money(own.valueIfGood)} />
          </dl>
          <CallControl outlook={own} phaseName={candidate.phase === 0 ? "Preclinical" : PHASES[candidate.phase]} published={own.published} onCall={(result) => setState((s) => callResult(s, selected, result))} />
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-[13px] font-medium text-ink">Of 100 candidates like it</p>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4">
              <Chart
                key={look}
                packs={WIDGETS}
                type="funnel"
                label={`Funnel of 100 candidates like ${candidate.name}: ${stages.map((s) => `${s.label} ${Math.round(s.count)}`).join(", ")}`}
                className="h-[200px]"
                source={funnel}
              />
              <dl className="space-y-1.5">
                {stages.map((s) => (
                  <div key={s.label} className="flex items-center justify-between gap-2 text-sm">
                    <dt className="flex min-w-0 items-center gap-2 text-muted">
                      <span className="inline-block size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: stageColor(s.phase, mode) }} aria-hidden="true" />
                      <span className="truncate">{s.label}</span>
                    </dt>
                    <dd className="font-medium tabular-nums text-ink">{s.count < 10 ? s.count.toFixed(1) : Math.round(s.count)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Panel>

        <EnrollmentPanel
          state={state}
          id={trialId}
          outlook={trialOutlook}
          onSites={(count) => setState((s) => addSites(s, trialId, count))}
          legend={
            <Legend label="Enrollment key">
              <Key color={AREA_COLOR[mode][trial.area]} label="Enrolled" alpha={0.55} />
              <Key color={AREA_COLOR[mode][trial.area]} label="Forecast" mark="dash" />
              <Key color={quiet(mode)} label="Plan" mark="line" />
            </Legend>
          }
          chart={
            <Chart
              key={look}
              packs={CHARTS}
              type="mscombi2d"
              label={`Patients enrolled in ${trial.name}'s trial against its plan, with a forecast. ${trialOutlook.enrollment?.now} of ${trial.trial?.patients} so far`}
              className="h-[280px] sm:h-[320px]"
              source={enrollment}
            />
          }
        />
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel title={`How many approvals by ${LAST_YEAR}`} simulated className="xl:col-span-5">
          <Chart
            key={look}
            packs={CHARTS}
            type="column2d"
            label={`Columns of the chance of each number of approvals by ${LAST_YEAR}. ${percent(snap.goalChance)} for ${GOAL} or more`}
            className="h-[260px]"
            source={counts}
          />
          <Legend label="Column colors" className="mt-2">
            <Key color={countColors(mode).under} label={`Below the goal of ${GOAL}`} />
            <Key color={countColors(mode).met} label={`Goal met, ${percent(snap.goalChance)}`} />
          </Legend>
        </Panel>
        <Panel title="Expected spend by phase" simulated value={money(snap.spend.flat().reduce((s, v) => s + v, 0))} unit={`to ${LAST_YEAR}`} className="xl:col-span-7">
          <Chart
            key={look}
            packs={CHARTS}
            type="stackedarea2d"
            label={`Stacked areas of expected spending a year by phase, ${FIRST_YEAR} to ${LAST_YEAR}, ${money(spend)} in ${FIRST_YEAR}`}
            className="h-[260px]"
            source={spending}
          />
          <Legend label="Phases" className="mt-2">
            {PHASES.map((name, k) => (
              <Key key={name} color={PHASE_COLOR[mode][k]} label={name} />
            ))}
          </Legend>
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          title="How often each phase works"
          subtitle={phase === 3 ? "Real programs that went from phase 3 to approval" : `Real programs that moved on from phase ${phase}`}
          aside={<Segmented label="Phase" options={PHASE_OPTIONS} value={realPhase} onChange={setRealPhase} />}
          className="xl:col-span-7"
        >
          <Chart
            key={look}
            packs={CHARTS}
            type="mscolumn2d"
            label={`Columns of real success rates in phase ${phase} for six disease areas, from two studies side by side`}
            className="h-[280px]"
            source={success}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Legend label="Studies">
              <Key color={quiet(mode)} label="Odds in use" />
              <Key color={quiet(mode)} label="Other study" alpha={0.4} />
            </Legend>
            <Labelled label="Use the odds of">
              <Segmented label="Study that sets the odds" options={STUDIES} value={study} onChange={(v) => setState((s) => setStudy(s, v))} />
            </Labelled>
          </div>
        </Panel>
        <Panel title={`Real phase ${phase} trials, size and length`} subtitle={`ClinicalTrials.gov, processed ${dateInWords(REGISTRY_DATE)}`} className="xl:col-span-5">
          <Chart
            key={look}
            packs={CHARTS}
            type="bubble"
            label={`Bubbles of the median size and length of company trials in phase ${phase}, one for each of six disease areas`}
            className="h-[280px]"
            source={sizes}
          />
          <Legend label="Disease areas" className="mt-2">
            {areaKeys}
            {candidate.phase === phase && <Key color={AREA_COLOR[mode][candidate.area]} label={`${candidate.name}, simulated`} mark="ring" />}
          </Legend>
        </Panel>
      </div>

      <Panel
        title="New medicines approved in the US"
        subtitle={`FDA approvals by year, to ${dateInWords(APPROVALS_TO)}`}
        value={String(APPROVALS[APPROVALS.length - 1][1] + APPROVALS[APPROVALS.length - 1][2])}
        unit={`so far in ${APPROVALS[APPROVALS.length - 1][0]}`}
      >
        <Chart
          key={look}
          packs={CHARTS}
          type="stackedcolumn2d"
          label={`Stacked columns of new medicines approved by the FDA each year: ${APPROVALS.map((r) => `${r[0]} ${r[1] + r[2]}`).join(", ")}`}
          className="h-[240px]"
          source={nation}
        />
        <Legend label="Kinds of medicine" className="mt-2">
          <Key color={KIND_COLOR[mode].small} label="Small molecules" />
          <Key color={KIND_COLOR[mode].biologic} label="Biologics" />
        </Legend>
      </Panel>

      <p className="text-[13px] text-muted">
        Real data: trial sizes and lengths from <Source index={0} />, with medians worked out by us. Approvals from the <Source index={1} />. Success rates from a <Source index={2} /> (CC BY 4.0) and a{" "}
        <Source index={3} />. {COMPANY} and everything about it is simulated.
      </p>
    </div>
  );
}

function Source({ index }: { index: number }) {
  const { name, url } = SOURCES[index];
  return (
    <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
      {name}
    </a>
  );
}

type Call = "odds" | "success" | "failure";

function CallControl({ outlook: o, phaseName, published, onCall }: { outlook: Outlook; phaseName: string; published: number; onCall: (result: boolean | null) => void }) {
  const came = !o.called && o.result !== null;
  const options: { value: Call; label: string }[] = [
    ...(came ? [] : [{ value: "odds" as const, label: `${percent(published)} odds` }]),
    { value: "success", label: "Success" },
    { value: "failure", label: "Failure" },
  ];
  const value: Call = o.result === null ? "odds" : o.result ? "success" : "failure";
  return (
    <Labelled label={`${phaseName} result`} className="mt-4">
      <Segmented label={`${phaseName} result`} options={options} value={value} onChange={(v) => onCall(v === "odds" ? null : v === "success")} />
    </Labelled>
  );
}

function EnrollmentPanel({ state, id, outlook: o, chart, legend, onSites }: { state: PharmaState; id: string; outlook: Outlook; chart: ReactNode; legend: ReactNode; onSites: (count: number) => void }) {
  const c = BY_ID[id];
  const e = o.enrollment;
  const offer = useMemo(() => siteOffer({ day: state.snap.day, slow: state.slow, calls: state.calls, sites: state.sites, study: state.study }, id), [state.snap, state.slow, state.calls, state.sites, state.study, id]);
  if (!e || !c.trial) return null;
  const weeks = Math.round((o.readout - o.planReadout) / 7);
  const open = recruiting(o, state.snap.day);
  return (
    <Panel title={`Enrollment, ${c.name}`} subtitle={`${e.sites} sites`} simulated value={fmtInt(e.now)} unit={`of ${fmtInt(c.trial.patients)} patients`} className="xl:col-span-7">
      {chart}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {legend}
        {open ? (
          <Labelled label="Add sites">
            <Segmented label="Add sites" options={SITE_OPTIONS} value={String(state.sites[id]?.count ?? 0)} onChange={(v) => onSites(Number(v))} />
          </Labelled>
        ) : (
          <p className="text-sm text-muted">Enrollment is complete</p>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
          <Fact label="Result" value={monthOf(o.readout)} />
          <Fact label="Against plan" value={weeks === 0 ? "On plan" : `${plural(Math.abs(weeks), "week")} ${weeks > 0 ? "late" : "early"}`} className={weeks > 3 ? TONE_TEXT.warn : undefined} />
          <Fact label="Won back" value={offer ? plural(Math.max(0, Math.round(offer.weeks)), "week") : "–"} />
          <Fact label="Net gain" value={offer ? signedMoney(offer.value) : "–"} />
      </dl>
    </Panel>
  );
}
