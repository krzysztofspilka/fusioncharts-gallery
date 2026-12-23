import { CONTROL, KpiGrid, KpiTile, PlayPause, StatusBar, useNarrow, useTick, type Delta, type Status } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { FusionChartInstance } from "@/lib/fusion";
import { STRATEGIES, type StrategyId } from "@/components/dashboards/HedgeFund.book";
import {
  C,
  ddSource,
  exposureSource,
  feedValue,
  gaugeSource,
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
  Panel,
  Seg,
  sign,
  Swatch,
  toneClass,
  toneOf,
  type Tone,
} from "@/components/dashboards/HedgeFund.ui";

type Charts = Record<string, FusionChartInstance | undefined>;
type ExposureView = "sector" | "strategy";

const SCENARIO_OPTIONS: { id: ScenarioId; label: string }[] = [{ id: "live", label: "Live" }, ...SCENARIOS.map((s) => ({ id: s.id, label: s.label }))];
const RANGE_OPTIONS = RANGES.map((r) => ({ id: r, label: r }));
const SECTOR_LABELS = ["Tech", "Health", "Finance", "Industry", "Consumer", "Energy", "Comms", "Materials"];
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
      <p className="text-[13px] text-muted">Real market today, replayed</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
        {items.map((x) => (
          <div key={x.label} className="min-w-0">
            <dt className="truncate text-[13px] text-muted">{x.label}</dt>
            <dd className="font-mono text-sm tabular-nums text-ink">
              {x.value} <span className={`text-[13px] ${toneClass(toneOf(x.dir, 1e-9))}`}>{x.change}</span>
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
  const year = useMemo(() => {
    const to = fund.days.length - 1;
    return stats(fund.days, fund.dd, Math.max(0, to - 252), to);
  }, [fund.days, fund.dd]);
  const si = useMemo(() => stats(fund.days, fund.dd, 0, fund.days.length - 1), [fund.days, fund.dd]);
  const rv = useMemo(() => rangeView(fund.days, fund.dd, range, fund.date), [fund.days, fund.dd, range, fund.date]);

  const pnl = nav - fund.navOpen;
  const dayLive = pnl / fund.navOpen;
  const day = (sNav - fund.navOpen) / fund.navOpen;
  const benchDay = roll(fund.cum.eq, sc?.shock.eq ?? 0);
  const ytd = roll(periods.ytd.fund, day);
  const beta = fund.betaOpen * fund.cum.eq;

  const tableView = useMemo(() => {
    const hit = sc ? shock(table.book, sc) : null;
    return {
      book: hit ? hit.book : table.book,
      nav: navOf(table) + (hit?.pnl ?? 0),
      shocks: hit ? hit.byPos : null,
      stratPnl: STRATEGIES.map((s, i) => table.book.reduce((t, p) => t + (p.spec.strategy === s.id ? p.pnl : 0), 0) + (hit?.byStrategy[i] ?? 0)),
    };
  }, [table, sc]);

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
  const utilDs = useMemo(() => utilSource(slowState.limits, mode), [slowState, mode]);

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

  const lastPoint = rv.points[rv.points.length - 1];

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

      <KpiGrid count={4} oneRow>
        <KpiTile label="NAV" value={usd(sNav)} delta={{ text: pct(day), direction: dir(day), good: day > 0 }} note={sc ? "Stressed" : "Today"} />
        <KpiTile label="YTD return" value={pct(ytd)} note={`Bench ${pct(roll(periods.ytd.bench, benchDay))}`} />
        <KpiTile label="Sharpe, 1 year" value={year.sharpe.toFixed(2)} />
        <KpiTile label="Max drawdown" value={pct(si.maxdd)} note={`Now ${pct(Math.min(ddNow, 0))}`} />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="NAV vs benchmark"
          simulated
          meta={`${range}, from ${dayLabel(rv.points[0].date)}, rebased to 100`}
          aside={<Seg label="Time range" options={RANGE_OPTIONS} value={range} onChange={setRange} />}
        >
          <Chart type="msline" key={`nav-${mode}`} dataSource={navDs} label="Line chart of fund NAV against the benchmark, rebased to 100" className="min-h-[240px] flex-1" />
          <ul className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            <Key color={C.fund[mode]} label={`Fund ${lastPoint.fund.toFixed(1)}`} />
            <Key color={C.bench[mode]} label={`Equities, simulated ${lastPoint.bench.toFixed(1)}`} dashed />
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[13px] text-muted">
            <p>Drawdown from peak</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              <Key color={C.warn[mode]} label="Risk cut −5%" dashed />
              <Key color={C.down[mode]} label="Stop −7.5%" dashed />
            </ul>
          </div>
          <Chart type="area2d" key={`dd-${mode}`} dataSource={ddDs} label="Area chart of drawdown from the high-water mark" className="h-[120px]" />
        </Panel>

        <Panel className="xl:col-span-4" title="Risk limits" simulated meta={sc ? `After ${sc.label}` : "Use of each limit"}>
          <div className="grid grid-cols-2 gap-3">
            {[varLim, levLim].map((l, i) => {
              const before = i === 0 ? liveVar : liveLev;
              return (
                <div key={l.id} className="flex flex-col items-center rounded-xl border border-line px-2 pb-2 pt-2 text-center">
                  <p className="text-[13px] text-muted">{l.id === "var" ? "VaR 95%, 1 day" : "Gross leverage"}</p>
                  <Frozen
                    key={`${mode}-${l.id}-${l.status}`}
                    type="angulargauge"
                    build={() => gaugeSource(l, mode)}
                    name={`lim-${l.id}`}
                    onChart={keep}
                    label={`Gauge of ${l.label} against its limit of ${l.limit}${l.unit}`}
                    className="h-[108px] w-full"
                  />
                  <p className={`font-mono text-xl tabular-nums leading-tight ${toneClass(limitTone(l))}`}>{fmtLimit(l)}</p>
                  <p className="font-mono text-[13px] tabular-nums text-muted">{sc ? `Live ${fmtLimit(before)}` : `Limit ${l.limit}${l.unit}`}</p>
                </div>
              );
            })}
          </div>
          <Chart type="bar2d" key={`util-${mode}`} dataSource={utilDs} label="Bar chart of limit use for each risk limit" className="mt-3 min-h-[240px] flex-1" />
        </Panel>

        <Panel className="xl:col-span-12" title="Stress tests" meta="Instant shock to the current book" simulated flush>
          <div className="grid xl:grid-cols-12">
            <div className="overflow-x-auto border-line xl:col-span-6 xl:border-r">
              <table className="w-full min-w-[480px] whitespace-nowrap text-sm">
                <caption className="sr-only">Stress scenarios. Select one to apply it to the whole screen.</caption>
                <thead>
                  <tr className="border-b border-line">
                    {["Scenario", "P&L", "Of NAV", "VaR after", "Leverage"].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2.5 text-[13px] font-normal text-muted ${i ? "text-right" : "text-left"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className={`border-b border-line ${scenario === "live" ? "bg-surface2" : ""}`}>
                    <td className="px-3 py-2.5">
                      <button type="button" aria-pressed={scenario === "live"} onClick={() => setScenario("live")} className="text-left font-medium text-ink">
                        Live book
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink">{(live.var95 * 100).toFixed(2)}%</td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-ink">{live.gross.toFixed(2)}x</td>
                  </tr>
                  {scenarioRows.map((r) => {
                    const on = scenario === r.s.id;
                    const varTone: Tone = r.var95 * 100 >= varLim.limit ? "down" : r.var95 * 100 >= varLim.warn ? "warn" : null;
                    return (
                      <tr key={r.s.id} className={`border-b border-line last:border-0 ${on ? "bg-surface2" : ""}`}>
                        <td className="px-3 py-2.5">
                          <button type="button" aria-pressed={on} title={shockLine(r.s.id)} onClick={() => setScenario(on ? "live" : r.s.id)} className="text-left font-medium text-ink hover:text-brand">
                            {r.s.label}
                          </button>
                        </td>
                        <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${toneClass(toneOf(r.pnl, 0.05))}`}>{money(r.pnl)}</td>
                        <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${toneClass(tone(r.pct))}`}>{pct(r.pct)}</td>
                        <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${toneClass(varTone)}`}>{(r.var95 * 100).toFixed(2)}%</td>
                        <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-ink">{r.gross.toFixed(2)}x</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col border-t border-line p-4 sm:p-5 xl:col-span-6 xl:border-t-0">
              <p className="text-[13px] text-muted">Shock P&L by strategy, $m</p>
              <Chart type="stackedbar2d" key={`stress-${mode}`} dataSource={stressDs} label="Stacked bar chart of stress P&L by strategy for each scenario" className="mt-1 min-h-[240px] flex-1" />
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
                {STRATEGIES.map((s, i) => (
                  <Swatch key={s.id} color={strategyColor(mode, i)} label={s.short} />
                ))}
              </ul>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Intraday P&L"
          meta="Live, $m, last 150 minutes"
          aside={
            <p className="text-right text-[13px] text-muted">
              Alpha <span className={`ml-1 font-mono text-base tabular-nums ${toneClass(toneOf(pnl - beta, 0.05))}`}>{money(pnl - beta)}</span>
            </p>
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
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
            <Key color={C.fund[mode]} label="Fund P&L" />
            <Key color={C.bench[mode]} label="Market beta P&L" dashed />
            <Key color={C.down[mode]} label={`VaR 95%, −$${varBucket}m`} dashed />
          </ul>
          <Backdrop fund={fund} />
        </Panel>

        <Panel className="xl:col-span-7" title="Return attribution" simulated meta={`${range}, contribution to NAV`} aside={<p className="text-[13px] text-muted">Select a bar for its positions</p>}>
          <Chart
            type="waterfall2d"
            key={`water-${mode}`}
            dataSource={waterDs}
            events={waterEvents}
            label="Waterfall chart of return contribution by strategy"
            className="min-h-[320px] flex-1"
          />
        </Panel>

        <div ref={blotterRef} className="min-w-0 scroll-mt-4 xl:col-span-12">
          <Panel
            title="Positions"
            simulated
            meta={selected ? `${STRATEGIES[selIndex].name}, live` : "Whole book, live"}
            aside={
              <p className="text-[13px] tabular-nums text-muted">
                Day P&L <span className={`font-mono ${toneClass(toneOf(pnl + (active?.pnl ?? 0), 0.05))}`}>{money(pnl + (active?.pnl ?? 0))}</span>
              </p>
            }
          >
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
          simulated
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
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
            <Swatch color={C.long[mode]} label="Long" />
            <Swatch color={C.short[mode]} label="Short" />
            <li className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2" style={{ borderColor: C.ink[mode] }} aria-hidden="true" />
              Net
            </li>
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Exposure by region" simulated meta="Risk assets, net % of NAV">
          <Chart type="maps/world" packs={MAP_PACKS} map="world" px={240} dataSource={mapDs} label="World map of net exposure by region" className="h-[240px]" />
          <div className="mt-3" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${C.short[mode]}, ${C.track[mode]} 50%, ${C.long[mode]})` }} />
            <div className="mt-1 flex justify-between text-[13px] tabular-nums text-muted">
              <span>−{mapScale}% short</span>
              <span>0</span>
              <span>+{mapScale}% long</span>
            </div>
          </div>
        </Panel>
      </div>

      <p className="text-[13px] text-muted">
        Kestrel Multi-Strategy Fund is fictional. Rates and dollar moves are real from 2023; holdings, equities, credit and P&L are simulated. Not
        investment advice.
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
