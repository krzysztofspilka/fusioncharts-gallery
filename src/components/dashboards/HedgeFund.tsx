import { CONTROL, KpiGrid, KpiTile, PlayPause, StatusBar, useNarrow, useTick, type Delta, type Status } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { FusionChartInstance } from "@/lib/fusion";
import { REGIONS, STRATEGIES, type StrategyId } from "@/components/dashboards/HedgeFund.book";
import {
  bubbleSource,
  C,
  ddSource,
  exposureSource,
  feedValue,
  gaugeSource,
  heatmapSource,
  intradayFeed,
  intradayRange,
  intradaySource,
  mapSource,
  mapTop,
  navSource,
  strategyColor,
  stressSource,
  utilSource,
  waterfallSource,
} from "@/components/dashboards/HedgeFund.charts";
import {
  clock,
  createFund,
  dayLabel,
  limits,
  periodReturns,
  rangeView,
  RANGES,
  SCENARIOS,
  scenarioOf,
  shock,
  snapshot,
  sparks,
  stats,
  step,
  TICK_MS,
  worstOf,
  type Fund,
  type Limit,
  type RangeId,
  type ScenarioId,
} from "@/components/dashboards/HedgeFund.sim";
import { Blotter } from "@/components/dashboards/HedgeFund.blotter";
import {
  Chart,
  Frozen,
  Key,
  MAP_PACKS,
  money,
  MONO_LABEL,
  Panel,
  Seg,
  sign,
  Swatch,
  TONE_TEXT,
  toneClass,
  toneOf,
  type Tone,
} from "@/components/dashboards/HedgeFund.ui";

type Charts = Record<string, FusionChartInstance | undefined>;
type ExposureView = "sector" | "strategy";

const SCENARIO_OPTIONS: { id: ScenarioId; label: string }[] = [{ id: "live", label: "Live" }, ...SCENARIOS.map((s) => ({ id: s.id, label: s.label }))];
const RANGE_OPTIONS = RANGES.map((r) => ({ id: r, label: r }));
const CORR_LABELS = [...STRATEGIES.map((s) => s.short), "Equities"];
const CORR_SHORT = ["L/S", "Evt", "Mac", "RV", "Crd", "Qnt", "Eq"];
const SECTOR_LABELS = ["Tech", "Health", "Financials", "Industrials", "Consumer", "Energy", "Comms", "Materials"];
const navOf = (f: Fund) => f.navOpen + f.book.reduce((t, p) => t + p.pnl, 0);
const roll = (base: number, day: number) => (1 + base) * (1 + day) - 1;
const dir = (v: number): Delta["direction"] => (v > 0 ? "up" : v < 0 ? "down" : "flat");
const pct = (v: number, digits = 2) => sign(v * 100, digits);
const tone = (v: number, digits = 2) => toneOf(v, 0.5 * 10 ** -(digits + 2));
const usd = (v: number, digits = 1) => `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}m`;
const limitTone = (l: Limit): Tone => (l.status === "breach" ? "down" : l.status === "warn" ? "warn" : null);
const fmtLimit = (l: Limit, v = l.value) => `${v.toFixed(l.digits)}${l.unit}`;
const bpText = (v: number) => `${v >= 0.5 ? "+" : v <= -0.5 ? "−" : ""}${Math.abs(Math.round(v))} bp`;

const SOURCES = [
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve" },
  { name: "Federal Reserve H.10", url: "https://www.federalreserve.gov/releases/h10/" },
  { name: "EIA spot prices", url: "https://www.eia.gov/dnav/pet/hist/rbrted.htm" },
];

/** The real backdrop for the replayed day: where each series stands now against the day before's close. */
function Backdrop({ fund }: { fund: Fund }) {
  const { now, prev } = fund;
  const items = [
    { label: "US 10-year", value: `${now.ust10.toFixed(2)}%`, change: bpText((now.ust10 - prev.ust10) * 100), dir: now.ust10 - prev.ust10 },
    { label: "US 2-year", value: `${now.ust2.toFixed(2)}%`, change: bpText((now.ust2 - prev.ust2) * 100), dir: now.ust2 - prev.ust2 },
    { label: "Euro in dollars", value: now.eur.toFixed(4), change: pct(now.eur / prev.eur - 1), dir: now.eur - prev.eur },
    { label: "Brent", value: `$${now.brent.toFixed(2)}`, change: pct(now.brent / prev.brent - 1), dir: now.brent - prev.brent },
  ];
  return (
    <div className="mt-3 border-t border-line pt-3">
      <p className={MONO_LABEL}>Real market today, replayed</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {items.map((x) => (
          <div key={x.label} className="min-w-0">
            <dt className="truncate text-xs text-muted">{x.label}</dt>
            <dd className="font-mono text-sm tabular-nums text-ink">
              {x.value} <span className={`text-[11px] ${toneClass(toneOf(x.dir, 1e-9))}`}>{x.change}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function shockLine(id: ScenarioId): string {
  const s = scenarioOf(id);
  if (!s) return "Current book";
  const bp = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v * 10000))}bp`;
  const p = (v: number) => `${v >= 0 ? "+" : "−"}${Number((Math.abs(v) * 100).toFixed(1))}%`;
  return `EQ ${p(s.shock.eq)}, RT ${bp(s.shock.rates)}, CR ${bp(s.shock.credit)}, USD ${p(s.shock.usd)}`;
}

export default function HedgeFund() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [init] = useState(() => createFund());
  const rand = useRef(init.rand);
  const latest = useRef(init.fund);
  const fed = useRef(init.fund.tick);
  const charts = useRef<Charts>({});
  const blotterRef = useRef<HTMLDivElement>(null);
  const [fund, setFund] = useState(init.fund);
  const [slow, setSlow] = useState(init.fund);
  const [running, setRunning] = useState(true);
  const [range, setRange] = useState<RangeId>("YTD");
  const [scenario, setScenario] = useState<ScenarioId>("live");
  const [selected, setSelected] = useState<StrategyId | null>(null);
  const [expView, setExpView] = useState<ExposureView>("sector");

  // The positions table takes its own snapshot: once a second, and only while it is on screen.
  const [table, setTable] = useState(init.fund);
  const tableOn = useRef(false);
  useEffect(() => {
    const el = blotterRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        tableOn.current = entry.isIntersecting;
        if (entry.isIntersecting) setTable(latest.current);
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useTick(() => {
      const prev = latest.current;
      const next = step(prev, rand.current);
      latest.current = next;
      setFund(next);
      if (next.tick % 40 === 0 || next.session !== prev.session) setSlow(next);
      if (tableOn.current && (next.tick % 2 === 0 || next.session !== prev.session)) setTable(next);
    }, TICK_MS, running);

  const keep = useCallback((name: string, chart: FusionChartInstance | null) => {
    charts.current[name] = chart ?? undefined;
  }, []);

  const chosen = useRef<StrategyId | null>(null);
  useEffect(() => {
    chosen.current = selected;
  }, [selected]);

  const pick = useCallback((id: StrategyId) => {
    if (chosen.current === id) {
      chosen.current = null;
      setSelected(null);
      return;
    }
    chosen.current = id;
    setSelected(id);
    blotterRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const waterEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        if (typeof i === "number" && i < STRATEGIES.length) pick(STRATEGIES[i].id);
      },
    }),
    [pick],
  );

  const bubbleEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { datasetIndex?: number } | undefined)?.datasetIndex;
        if (typeof i === "number" && i < STRATEGIES.length) pick(STRATEGIES[i].id);
      },
    }),
    [pick],
  );

  const sc = scenarioOf(scenario);
  const nav = navOf(fund);
  const live = useMemo(() => snapshot(fund.book, nav), [fund.book, nav]);
  const shocks = useMemo(() => SCENARIOS.map((s) => shock(fund.book, s)), [fund.book]);
  const active = sc ? shocks[SCENARIOS.indexOf(sc)] : null;
  const sNav = nav + (active?.pnl ?? 0);
  const snap = useMemo(() => (active && sc ? snapshot(active.book, sNav, sc.vol) : live), [active, sc, sNav, live]);
  const scenarioRows = useMemo(
    () =>
      SCENARIOS.map((s, i) => {
        const after = snapshot(shocks[i].book, nav + shocks[i].pnl, s.vol);
        const worstIdx = shocks[i].byStrategy.reduce((w, v, j, all) => (v < all[w] ? j : w), 0);
        return { s, pnl: shocks[i].pnl, pct: shocks[i].pnl / nav, var95: after.var95, gross: after.gross, worst: STRATEGIES[worstIdx].short };
      }),
    [shocks, nav],
  );
  const worst = worstOf(scenarioRows.map((r) => ({ label: r.s.label, value: r.pct })));
  const hwm = Math.max(fund.hwm, nav);
  const ddLive = nav / hwm - 1;
  const ddNow = sNav / hwm - 1;
  const lims = limits(snap, ddNow, worst);
  const liveLims = limits(live, ddLive, worst);
  const warnings = lims.filter((l) => l.status === "warn").length;
  const breaches = lims.filter((l) => l.status === "breach").length;

  const periods = useMemo(() => periodReturns(fund.days, fund.date), [fund.days, fund.date]);
  const sp = useMemo(() => sparks(fund.days, fund.dd, fund.date), [fund.days, fund.dd, fund.date]);
  const year = useMemo(() => {
    const to = fund.days.length - 1;
    return { ...stats(fund.days, fund.dd, Math.max(0, to - 252), to), benchVol: benchVol(fund.days) };
  }, [fund.days, fund.dd]);
  const si = useMemo(() => stats(fund.days, fund.dd, 0, fund.days.length - 1), [fund.days, fund.dd]);
  const rv = useMemo(() => rangeView(fund.days, fund.dd, range, fund.date), [fund.days, fund.dd, range, fund.date]);

  const pnl = nav - fund.navOpen;
  const dayLive = pnl / fund.navOpen;
  const day = (sNav - fund.navOpen) / fund.navOpen;
  const benchDay = roll(fund.cum.eq, sc?.shock.eq ?? 0);
  const ytd = roll(periods.ytd.fund, day);
  const beta = fund.betaOpen * fund.cum.eq;
  const stratPnl = STRATEGIES.map((s, i) => fund.book.reduce((t, p) => t + (p.spec.strategy === s.id ? p.pnl : 0), 0) + (active?.byStrategy[i] ?? 0));

  const tableView = useMemo(() => {
    const hit = sc ? shock(table.book, sc) : null;
    return {
      book: hit ? hit.book : table.book,
      nav: navOf(table) + (hit?.pnl ?? 0),
      shocks: hit ? hit.byPos : null,
      stratPnl: STRATEGIES.map((s, i) => table.book.reduce((t, p) => t + (p.spec.strategy === s.id ? p.pnl : 0), 0) + (hit?.byStrategy[i] ?? 0)),
    };
  }, [table, sc]);

  const pods = useMemo(
    () =>
      STRATEGIES.map((s, i) => {
        let level = 1;
        let peak = 1;
        fund.days.forEach((d) => {
          level *= 1 + d.contrib[i] / s.alloc;
          peak = Math.max(peak, level);
        });
        return { level, peak };
      }),
    [fund.days],
  );

  const slowState = useMemo(() => {
    const n = navOf(slow);
    const hit = sc ? shock(slow.book, sc) : null;
    const s = hit && sc ? snapshot(hit.book, n + hit.pnl, sc.vol) : snapshot(slow.book, n);
    const results = SCENARIOS.map((x) => shock(slow.book, x));
    const worstSlow = worstOf(results.map((r, i) => ({ label: SCENARIOS[i].label, value: r.pnl / n })));
    const drawdown = (n + (hit?.pnl ?? 0)) / Math.max(slow.hwm, n) - 1;
    return {
      nav: n,
      snap: s,
      stress: hit && sc ? { label: sc.label, value: hit.pnl / n } : null,
      matrix: results.map((r) => r.byStrategy),
      limits: limits(s, drawdown, worstSlow).filter((l) => l.id !== "var" && l.id !== "lev"),
    };
  }, [slow, sc]);

  const navDs = useMemo(() => navSource(rv, mode), [rv, mode]);
  const ddDs = useMemo(() => ddSource(rv, mode, narrow), [rv, mode, narrow]);
  const waterStress = useMemo(() => {
    const growth = fund.days[rv.to].fund / fund.days[rv.from].fund;
    return slowState.stress ? { label: slowState.stress.label, value: slowState.stress.value * growth } : null;
  }, [slowState, rv, fund.days]);
  const waterDs = useMemo(() => waterfallSource(rv, mode, selected, waterStress, narrow), [rv, mode, selected, waterStress, narrow]);
  const expDs = useMemo(
    () =>
      expView === "sector"
        ? exposureSource(slowState.snap.bySector.slice(0, -1), SECTOR_LABELS, mode, narrow)
        : exposureSource(slowState.snap.byStrategy, STRATEGIES.map((s) => s.short), mode, narrow),
    [slowState, expView, mode, narrow],
  );
  const mapDs = useMemo(() => mapSource(slowState.snap.byRegion, mode), [slowState, mode]);
  const mapScale = mapTop(slowState.snap.byRegion);
  const stressDs = useMemo(() => stressSource(slowState.matrix, mode, scenario), [slowState, mode, scenario]);
  const heatDs = useMemo(() => heatmapSource(rv.corr, CORR_LABELS, CORR_SHORT, mode, narrow), [rv, mode, narrow]);
  const openNav = slow.navOpen;
  const bubbleDs = useMemo(
    () => bubbleSource(rv, mode, selected, STRATEGIES.map((x) => x.alloc * openNav), { vol: rv.stats.vol, ret: rv.stats.ret, nav: openNav }),
    [rv, mode, selected, openNav],
  );
  const utilDs = useMemo(() => utilSource(slowState.limits, mode), [slowState, mode]);
  const navSpark = useMemo(() => sp.nav.map((p) => p.nav), [sp]);

  const varUsd = live.var95 * nav;
  const varBucket = Math.round(varUsd / 2) * 2;
  const intradayScale = intradayRange(varBucket);

  useEffect(() => {
    if (fund.tick <= fed.current) return;
    fed.current = fund.tick;
    const last = fund.samples[fund.samples.length - 1];
    if (last.minute > 0) charts.current.intraday?.feedData(intradayFeed(last));
  }, [fund]);

  // Feed a gauge only when the value it shows has changed, so a quiet tick costs no chart work.
  const gauged = useRef<Record<string, string>>({});
  useEffect(() => {
    lims.forEach((l) => {
      const msg = feedValue(Number(l.value.toFixed(l.digits)));
      if (gauged.current[l.id] === msg) return;
      const chart = charts.current[`lim-${l.id}`];
      if (!chart) return;
      gauged.current[l.id] = msg;
      chart.feedData(msg);
    });
  }, [lims]);

  const status: Status = breaches ? "critical" : warnings || sc ? "watch" : "normal";
  const headline = sc && active
    ? { title: `Stress view, ${sc.label}`, detail: `Shock P&L ${money(active.pnl)}, ${pct(active.pnl / nav)} of NAV` }
    : breaches
      ? { title: `${breaches} risk limit${breaches > 1 ? "s" : ""} breached`, detail: `Day ${pct(dayLive)}, worst stress ${pct(worst.value)} on ${worst.label}` }
      : warnings
        ? { title: `${warnings} risk limit${warnings > 1 ? "s" : ""} near the line`, detail: `Day ${pct(dayLive)}, worst stress ${pct(worst.value)} on ${worst.label}` }
        : { title: "Within all risk limits", detail: `Day ${pct(dayLive)}, worst stress ${pct(worst.value)} on ${worst.label}` };
  const closed = fund.minute >= 390;
  const selIndex = selected ? STRATEGIES.findIndex((s) => s.id === selected) : -1;
  const varLim = lims.find((l) => l.id === "var") as Limit;
  const levLim = lims.find((l) => l.id === "lev") as Limit;
  const liveVar = liveLims.find((l) => l.id === "var") as Limit;
  const liveLev = liveLims.find((l) => l.id === "lev") as Limit;

  const stats9 = [
    { label: "Fund", value: pct(rv.stats.ret), tone: tone(rv.stats.ret) },
    { label: "Bench", value: pct(rv.stats.bret), tone: tone(rv.stats.bret) },
    { label: "Excess", value: sign(rv.stats.excess * 100, 2, "pp"), tone: tone(rv.stats.excess) },
    { label: "Vol", value: `${(rv.stats.vol * 100).toFixed(1)}%`, tone: null },
    { label: "Sharpe", value: rv.stats.sharpe.toFixed(2), tone: null },
    { label: "Sortino", value: rv.stats.sortino.toFixed(2), tone: null },
    { label: "Max DD", value: pct(rv.stats.maxdd), tone: rv.stats.maxdd < -0.0001 ? ("down" as Tone) : null },
    { label: "Beta", value: rv.stats.beta.toFixed(2), tone: null },
    { label: "Corr", value: rv.stats.corr.toFixed(2), tone: null },
  ];
  const lastPoint = rv.points[rv.points.length - 1];
  const netRange = rv.contrib.reduce((a, b) => a + b, 0) - rv.fee + (waterStress?.value ?? 0);

  const selPod = selIndex >= 0 ? pods[selIndex] : null;
  const selDayRet = selIndex >= 0 ? stratPnl[selIndex] / (STRATEGIES[selIndex].alloc * fund.navOpen) : 0;
  const selLevel = selPod ? selPod.level * (1 + selDayRet) : 1;
  const selDd = selPod ? selLevel / Math.max(selPod.peak, selLevel) - 1 : 0;
  const selExpo = selIndex >= 0 ? snap.byStrategy[selIndex] : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar status={status} title={headline.title} detail={headline.detail} meta={`${dayLabel(fund.date)}, ${closed ? "close" : `${clock(fund.minute)} ET`}`} label="Fund status">
        <select aria-label="Stress test" title="Stress test" value={scenario} onChange={(e) => setScenario(e.target.value as ScenarioId)} className={cn(CONTROL, sc && "border-brand2 bg-control-selected")}>
          {SCENARIO_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.id === "live" ? "No stress test" : `Stress: ${o.label}`}
            </option>
          ))}
        </select>
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
      </StatusBar>

      <KpiGrid count={5} oneRow>
        <KpiTile label="NAV" value={usd(sNav)} delta={{ text: pct(day), direction: dir(day), good: day > 0 }} note={sc ? "Stressed" : "Today"} spark={navSpark} />
        <KpiTile label="YTD return" value={pct(ytd)} note={`Bench ${pct(roll(periods.ytd.bench, benchDay))}`} spark={sp.ytd} />
        <KpiTile label="Sharpe" value={year.sharpe.toFixed(2)} note={`1Y, all time ${si.sharpe.toFixed(2)}`} spark={sp.sharpe} />
        <KpiTile label="Volatility" value={`${(year.vol * 100).toFixed(1)}%`} note={`1Y, bench ${(year.benchVol * 100).toFixed(1)}%`} spark={sp.vol} />
        <KpiTile label="Max drawdown" value={pct(si.maxdd)} note={`Now ${pct(Math.min(ddNow, 0))}`} spark={sp.dd} />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="NAV vs benchmark"
          meta="Rebased to 100, net of fees"
          aside={<Seg label="Time range" options={RANGE_OPTIONS} value={range} onChange={setRange} />}
        >
          <Chart type="msline" key={`nav-${mode}`} dataSource={navDs} label="Line chart of fund NAV against the benchmark, rebased to 100" className="min-h-[240px] flex-1" />
          <ul className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <Key color={C.fund[mode]} label={`Fund ${lastPoint.fund.toFixed(1)}`} />
            <Key color={C.bench[mode]} label={`Equities, simulated ${lastPoint.bench.toFixed(1)}`} dashed />
            <li className="font-mono tabular-nums text-dim">
              {range}, from {dayLabel(rv.points[0].date)}
            </li>
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className={MONO_LABEL}>Drawdown from peak</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <Key color={C.warn[mode]} label="Risk cut −5%" dashed />
              <Key color={C.down[mode]} label="Stop −7.5%" dashed />
            </ul>
          </div>
          <Chart type="area2d" key={`dd-${mode}`} dataSource={ddDs} label="Area chart of drawdown from the high-water mark" className="h-[120px]" />
          <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5 xl:grid-cols-9">
            {stats9.map((s) => (
              <div key={s.label} className="bg-surface px-3 py-2">
                <dt className={MONO_LABEL}>{s.label}</dt>
                <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(s.tone)}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Risk limits"
          meta={sc ? `After ${sc.label}` : "Utilisation against limit"}
          aside={
            <span
              className={`rounded-md border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${breaches ? toneClass("down") : warnings ? TONE_TEXT.warn : toneClass("up")}`}
            >
              {breaches ? `${breaches} breach${breaches > 1 ? "es" : ""}` : warnings ? `${warnings} warning${warnings > 1 ? "s" : ""}` : "All within"}
            </span>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            {[varLim, levLim].map((l, i) => {
              const before = i === 0 ? liveVar : liveLev;
              return (
                <div key={l.id} className="flex flex-col items-center rounded-xl border border-line px-2 pb-2 pt-2">
                  <p className={MONO_LABEL}>{l.label}</p>
                  <Frozen
                    key={`${mode}-${l.id}-${l.status}`}
                    type="angulargauge"
                    build={() => gaugeSource(l, mode)}
                    name={`lim-${l.id}`}
                    onChart={keep}
                    label={`Gauge of ${l.label} against its limit of ${l.limit}${l.unit}`}
                    className="h-[108px] w-full"
                  />
                  <p className={`font-mono text-lg tabular-nums leading-tight ${toneClass(limitTone(l))}`}>{fmtLimit(l)}</p>
                  <p className="font-mono text-[10.5px] tabular-nums text-dim">
                    {sc ? `Live ${fmtLimit(before)}` : `Limit ${l.limit}${l.unit}, ${(l.util * 100).toFixed(0)}%`}
                  </p>
                </div>
              );
            })}
          </div>
          <p className={`${MONO_LABEL} mt-3`}>Utilisation of limit</p>
          <Chart type="bar2d" key={`util-${mode}`} dataSource={utilDs} label="Bar chart of limit utilisation for each risk limit" className="mt-1 h-[200px]" />
          <ul className="mt-1 flex flex-col text-[12px]">
            {slowState.limits.map((l) => (
              <li key={l.id} className="flex items-baseline justify-between gap-2 border-b border-line py-1 last:border-0">
                <span className="min-w-0 truncate text-muted">
                  {l.label} <span className="text-dim">({l.note})</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums">
                  <span className={toneClass(limitTone(l))}>{fmtLimit(l)}</span>
                  <span className="text-dim">
                    {" "}
                    / {l.limit}
                    {l.unit}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            <Key color={C.warn[mode]} label="Warning 80%" dashed />
            <Key color={C.down[mode]} label="Limit 100%" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-12" title="Stress tests" meta="Instant shock to the current book" flush>
          <div className="grid xl:grid-cols-12">
            <div className="overflow-x-auto border-line xl:col-span-7 xl:border-r">
              <table className="w-full min-w-[640px] whitespace-nowrap text-[12.5px]">
                <caption className="sr-only">Stress scenarios. Select one to apply it to the whole screen.</caption>
                <thead>
                  <tr className="border-b border-line">
                    {["Scenario", "P&L", "Of NAV", "VaR after", "Leverage", "Worst"].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2 font-mono text-[10.5px] font-normal uppercase tracking-[0.12em] text-dim ${i ? "text-right" : "text-left"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className={`border-b border-line ${scenario === "live" ? "bg-surface2" : ""}`}>
                    <td className="px-3 py-2">
                      <button type="button" aria-pressed={scenario === "live"} onClick={() => setScenario("live")} className="text-left">
                        <span className="block font-medium text-ink">Live book</span>
                        <span className="block font-mono text-[10.5px] text-dim">No shock</span>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{(live.var95 * 100).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{live.gross.toFixed(2)}x</td>
                    <td className="py-2 pl-3 pr-4 text-right text-dim">—</td>
                  </tr>
                  {scenarioRows.map((r) => {
                    const on = scenario === r.s.id;
                    const varTone: Tone = r.var95 * 100 >= varLim.limit ? "down" : r.var95 * 100 >= varLim.warn ? "warn" : null;
                    return (
                      <tr key={r.s.id} className={`border-b border-line last:border-0 ${on ? "bg-surface2" : ""}`}>
                        <td className="px-3 py-2">
                          <button type="button" aria-pressed={on} onClick={() => setScenario(on ? "live" : r.s.id)} className="group text-left">
                            <span className="block font-medium text-ink group-hover:text-brand">{r.s.label}</span>
                            <span className="block whitespace-nowrap font-mono text-[10.5px] text-dim">{shockLine(r.s.id)}</span>
                          </button>
                        </td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(toneOf(r.pnl, 0.05))}`}>{money(r.pnl)}</td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(tone(r.pct))}`}>{pct(r.pct)}</td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(varTone)}`}>{(r.var95 * 100).toFixed(2)}%</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{r.gross.toFixed(2)}x</td>
                        <td className="py-2 pl-3 pr-4 text-right text-muted">{r.worst}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col border-t border-line p-4 sm:p-5 xl:col-span-5 xl:border-t-0">
              <p className={MONO_LABEL}>P&L by strategy, $m</p>
              <Chart type="stackedbar2d" key={`stress-${mode}`} dataSource={stressDs} label="Stacked bar chart of stress P&L by strategy for each scenario" className="mt-1 min-h-[240px] flex-1" />
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                {STRATEGIES.map((s, i) => (
                  <Swatch key={s.id} color={strategyColor(mode, i)} label={s.short} />
                ))}
              </ul>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Intraday P&L"
          meta="Live, $m, rolling 150 minutes"
          aside={
            <dl className="flex gap-4 text-right">
              <div>
                <dt className={MONO_LABEL}>Day</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(pnl, 0.05))}`}>{money(pnl)}</dd>
              </div>
              <div>
                <dt className={MONO_LABEL}>Beta</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(beta, 0.05))}`}>{money(beta)}</dd>
              </div>
              <div>
                <dt className={MONO_LABEL}>Alpha</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(pnl - beta, 0.05))}`}>{money(pnl - beta)}</dd>
              </div>
            </dl>
          }
        >
          <Frozen
            key={`${mode}-${fund.session}-${varBucket}`}
            type="realtimeline"
            build={() => intradaySource(fund.samples, varBucket, intradayScale, mode)}
            name="intraday"
            onChart={keep}
            label="Live line chart of the fund's P&L today against market beta P&L"
            className="h-[280px]"
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Key color={C.fund[mode]} label="Fund P&L" />
            <Key color={C.bench[mode]} label="Market beta P&L" dashed />
            <Key color={C.down[mode]} label={`VaR 95%, −$${varBucket}m`} dashed />
          </ul>
          <Backdrop fund={fund} />
        </Panel>

        <Panel className="xl:col-span-5" title="Return vs risk" meta={`${range}, bubble size is capital`}>
          <Chart
            type="bubble"
            key={`bubble-${mode}`}
            dataSource={bubbleDs}
            events={bubbleEvents}
            label="Bubble chart of each strategy's return against its volatility, sized by capital"
            className="h-[280px]"
          />
          <p className="mt-2 text-xs text-dim">Select a bubble to open that strategy&apos;s positions.</p>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Return attribution"
          meta={`${range}, contribution to NAV, to last close`}
          aside={
            <p className="text-right">
              <span className={MONO_LABEL}>{waterStress ? "Stressed" : "Net"}</span>
              <span className={`ml-2 font-mono text-sm tabular-nums ${toneClass(tone(netRange))}`}>{pct(netRange)}</span>
            </p>
          }
        >
          <Chart
            type="waterfall2d"
            key={`water-${mode}`}
            dataSource={waterDs}
            events={waterEvents}
            label="Waterfall chart of return contribution by strategy"
            className="h-[280px]"
          />
          <p className="mt-2 text-xs text-dim">Select a strategy bar to open its positions.</p>
        </Panel>

        <Panel className="xl:col-span-5" title="Correlation" meta={`${range}, daily returns`}>
          <Chart type="heatmap" dataSource={heatDs} label="Heat map of correlations between strategies and global equities" className="h-[280px]" />
          <div className="mt-3" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${C.short[mode]}, ${C.track[mode]} 50%, ${C.long[mode]})` }} />
            <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-dim">
              <span>−1 opposite</span>
              <span>0</span>
              <span>+1 together</span>
            </div>
          </div>
        </Panel>

        <div ref={blotterRef} className="min-w-0 scroll-mt-4 xl:col-span-12">
          <Panel
            title="Positions"
            meta={selected ? `${STRATEGIES[selIndex].name}, live` : "Whole book, live"}
            aside={
              <p className="font-mono text-[11px] tabular-nums text-dim">
                Day P&L <span className={toneClass(toneOf(pnl + (active?.pnl ?? 0), 0.05))}>{money(pnl + (active?.pnl ?? 0))}</span>
              </p>
            }
          >
            {selected && selExpo && (
              <dl className="mb-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Capital", value: usd(STRATEGIES[selIndex].alloc * nav, 0), tone: null as Tone },
                  { label: "Gross", value: `${((selExpo.long - selExpo.short) * 100).toFixed(1)}%`, tone: null as Tone },
                  { label: "Net", value: pct(selExpo.net, 1), tone: null as Tone },
                  { label: "Day P&L", value: money(stratPnl[selIndex]), tone: toneOf(stratPnl[selIndex], 0.05) },
                  { label: `${range} on capital`, value: pct(rv.strat[selIndex].ret, 1), tone: tone(rv.strat[selIndex].ret, 1) },
                  { label: "Pod drawdown", value: pct(selDd), tone: (selDd <= -0.05 ? "down" : selDd <= -0.03 ? "warn" : null) as Tone },
                ].map((s) => (
                  <div key={s.label} className="bg-surface px-3 py-2">
                    <dt className={MONO_LABEL}>{s.label}</dt>
                    <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(s.tone)}`}>{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Blotter
              book={tableView.book}
              nav={tableView.nav}
              shocks={tableView.shocks}
              scenarioLabel={sc?.label ?? null}
              selected={selected}
              onSelect={setSelected}
              mode={mode}
              stratPnl={tableView.stratPnl}
            />
          </Panel>
        </div>

        <Panel
          className="xl:col-span-7"
          title="Exposure"
          meta={expView === "sector" ? "Single names by sector, % of NAV" : "All assets by strategy, % of NAV"}
          aside={
            <Seg
              label="Exposure grouping"
              options={[
                { id: "sector" as ExposureView, label: "Sector" },
                { id: "strategy" as ExposureView, label: "Strategy" },
              ]}
              value={expView}
              onChange={setExpView}
            />
          }
        >
          <Chart type="stackedcolumn2dline" key={`exp-${mode}`} dataSource={expDs} label="Stacked column chart of long and short exposure with net markers" className="min-h-[280px] flex-1" />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Swatch color={C.long[mode]} label="Long" />
            <Swatch color={C.short[mode]} label="Short" />
            <li className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2" style={{ borderColor: C.ink[mode] }} aria-hidden="true" />
              Net
            </li>
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Exposure by region" meta="Risk assets, net % of NAV">
          <Chart type="maps/world" packs={MAP_PACKS} map="world" px={200} dataSource={mapDs} label="World map of net exposure by region" className="h-[200px]" />
          <div className="mt-2" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${C.short[mode]}, ${C.track[mode]} 50%, ${C.long[mode]})` }} />
            <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-dim">
              <span>−{mapScale}% net short</span>
              <span>0</span>
              <span>+{mapScale}% net long</span>
            </div>
          </div>
          <table className="mt-2 w-full text-[12px]">
            <caption className="sr-only">Exposure by region as a share of NAV</caption>
            <thead>
              <tr className="border-b border-line">
                {["Region", "Long", "Short", "Net"].map((h, i) => (
                  <th key={h} scope="col" className={`py-1 font-mono text-[10.5px] font-normal uppercase tracking-[0.12em] text-dim ${i ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REGIONS.map((g, i) => ({ g, r: slowState.snap.byRegion[i] }))
                .filter(({ r }) => r.long - r.short > 1e-6)
                .map(({ g, r }) => (
                  <tr key={g.id} className="border-b border-line last:border-0">
                    <td className="py-1 text-muted">{g.name}</td>
                    <td className="py-1 text-right font-mono tabular-nums text-ink">{(r.long * 100).toFixed(1)}%</td>
                    <td className="py-1 text-right font-mono tabular-nums text-muted">−{Math.abs(r.short * 100).toFixed(1)}%</td>
                    <td className="py-1 text-right font-mono font-medium tabular-nums text-ink">{pct(r.net, 1)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <p className="text-xs text-dim">
        Kestrel Multi-Strategy Fund is fictional. Rates and dollar moves are real from 2023, and December 2026 replays day by day; holdings, equities,
        credit and P&L are simulated. Not investment advice.
        <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          <span>Sources</span>
          {SOURCES.map((x) => (
            <a key={x.url} href={x.url} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
              {x.name}
            </a>
          ))}
        </span>
      </p>
    </div>
  );
}

function benchVol(days: Fund["days"]): number {
  const r = days.slice(-252).map((d) => d.bret);
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.sqrt(r.reduce((t, x) => t + (x - m) ** 2, 0) / (r.length - 1)) * Math.sqrt(252);
}
