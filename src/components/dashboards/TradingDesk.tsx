import { useCallback, useState } from "react";
import { useTheme } from "@/components/theme";
import { useNarrow, useReducedMotion, useTick } from "@/components/dashboards/kit";
import type { Command } from "@/components/dashboards/TradingDesk.command";
import { security, securityIndex } from "@/components/dashboards/TradingDesk.data";
import { Alerts, Positions, Ticket, type Prefill } from "@/components/dashboards/TradingDesk.desk";
import { Desk, STEP_MS, type DeskAlert } from "@/components/dashboards/TradingDesk.engine";
import { DeskHeader, Kpis } from "@/components/dashboards/TradingDesk.head";
import { DeskContext, Slot } from "@/components/dashboards/TradingDesk.hooks";
import { Depth, Ladder, Tape } from "@/components/dashboards/TradingDesk.live";
import { Calendar, DailyCloses, FxMatrix, Movers, News, SectorMap, YieldCurve, type NewsScope } from "@/components/dashboards/TradingDesk.market";
import { ChartPanel, IntradayPanel, RangePanel, VolPanel, Watchlist, type Range } from "@/components/dashboards/TradingDesk.security";

/**
 * A multi-panel market terminal that replays real days: currencies, Treasury yields and energy close on their real
 * daily values. One model (`Desk`) is stepped on the shared clock by this component, which never re-renders on a
 * tick: each panel reads the model at its own pace and re-renders alone.
 */

const SOURCES = [
  { name: "Federal Reserve H.10", url: "https://www.federalreserve.gov/releases/h10/" },
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve" },
  { name: "EIA spot prices", url: "https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm" },
  { name: "Fed decisions", url: "https://www.federalreserve.gov/monetarypolicy/openmarket.htm" },
];
export default function TradingDesk() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [desk] = useState(() => new Desk());
  const [symbol, setSymbol] = useState("EURUSD");
  // The book and the ticket follow the last instrument the desk can trade; yields are for watching.
  const [trade, setTrade] = useState("EURUSD");
  const [range, setRange] = useState<Range>(null);
  const [running, setRunning] = useState(true);
  const [prefill, setPrefill] = useState<Prefill>({ n: 0, side: "buy" });
  const [newsScope, setNewsScope] = useState<NewsScope>("all");

  useTick(() => desk.step(), STEP_MS, running);

  const pick = useCallback(
    (s: string) => {
      if (securityIndex(s) < 0) return;
      desk.setActive(s);
      setSymbol(s);
      if (security(s).tradable) setTrade(s);
      setRange(null);
    },
    [desk],
  );

  const jump = useCallback(
    (panel: string) => {
      const el = document.getElementById(`td-${panel}`);
      if (!el) return;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
      if (!reduced) el.animate([{ boxShadow: "0 0 0 2px rgba(138,108,255,0.9)" }, { boxShadow: "0 0 0 2px rgba(138,108,255,0)" }], { duration: 1800, easing: "ease-out" });
    },
    [reduced],
  );

  const onCommand = useCallback(
    (c: Command): string => {
      const sym = c.symbol ?? symbol;
      if (c.symbol) pick(c.symbol);
      if (c.order) {
        if (!security(sym).tradable) return `${security(sym).label} is for watching. Trade currencies or energy`;
        setPrefill((p) => ({ n: p.n + 1, side: c.order?.side ?? "buy", qty: c.order?.qty, limit: c.order?.limit }));
        jump("ticket");
        return `Order ticket ready to ${c.order.side} ${security(sym).label}`;
      }
      if (c.fn) {
        if (c.fn.code === "NEWS" && c.symbol) setNewsScope("one");
        jump(c.fn.panel);
        return c.symbol ? `${c.fn.name} for ${security(sym).label}` : `${c.fn.name}`;
      }
      if (c.symbol) {
        jump("chart");
        return `Showing ${security(sym).label}`;
      }
      return "";
    },
    [symbol, pick, jump],
  );

  const onAlert = useCallback(
    (a: DeskAlert) => {
      if (a.symbol) pick(a.symbol);
      jump(a.symbol ? "chart" : (a.panel ?? "alerts"));
    },
    [pick, jump],
  );

  const toggle = useCallback(() => setRunning((r) => !r), []);
  const onRange = useCallback((r: Range) => setRange(r), []);

  return (
    <DeskContext.Provider value={desk}>
      <div className="flex flex-col gap-4 sm:gap-5">
        <DeskHeader running={running} onToggle={toggle} onCommand={onCommand} />
        <Kpis />
        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-flow-dense md:grid-cols-2 xl:grid-flow-row xl:grid-cols-12">
          <Slot id="watch" className="md:col-span-2 xl:col-span-4 min-[1400px]:col-span-3">
            <Watchlist symbol={symbol} onPick={pick} />
          </Slot>
          <Slot id="chart" className="md:col-span-2 max-xl:-order-1 xl:col-span-8 min-[1400px]:col-span-9">
            <ChartPanel symbol={symbol} mode={mode} narrow={narrow} onRange={onRange} />
          </Slot>

          <Slot id="intraday" className="md:col-span-2 xl:col-span-5">
            <IntradayPanel symbol={symbol} mode={mode} narrow={narrow} />
          </Slot>
          <Slot id="range" className="xl:col-span-3">
            <RangePanel symbol={symbol} range={range} />
          </Slot>
          <Slot id="alerts" className="xl:col-span-4">
            <Alerts onSelect={onAlert} />
          </Slot>

          <Slot id="book" className="xl:col-span-3">
            <Ladder />
          </Slot>
          <Slot id="depth" className="md:col-span-2 xl:col-span-6">
            <Depth mode={mode} />
          </Slot>
          <Slot id="tape" className="xl:col-span-3">
            <Tape />
          </Slot>

          <Slot id="map" className="md:col-span-2 xl:col-span-8">
            <SectorMap symbol={symbol} mode={mode} narrow={narrow} onPick={pick} />
          </Slot>
          <Slot id="movers" className="xl:col-span-4">
            <Movers onPick={pick} />
          </Slot>

          <Slot id="curve" className="xl:col-span-4">
            <YieldCurve mode={mode} narrow={narrow} />
          </Slot>
          <Slot id="vol" className="xl:col-span-4">
            <VolPanel symbol={trade} mode={mode} narrow={narrow} />
          </Slot>
          <Slot id="fx" className="xl:col-span-4">
            <FxMatrix mode={mode} />
          </Slot>

          <Slot id="blotter" className="md:col-span-2 xl:col-span-8">
            <Positions onPick={pick} />
          </Slot>
          <Slot id="ticket" className="xl:col-span-4">
            <Ticket symbol={trade} prefill={prefill} />
          </Slot>

          <Slot id="world" className="xl:col-span-4">
            <DailyCloses />
          </Slot>
          <Slot id="news" className="md:col-span-2 xl:col-span-4">
            <News symbol={symbol} scope={newsScope} onScope={setNewsScope} onPick={pick} />
          </Slot>
          <Slot id="calendar" className="xl:col-span-4">
            <Calendar />
          </Slot>
        </div>

        <p className="text-xs text-dim">
          Real market data, December 2026, replayed at ten times speed. Each day ends on its real close; the path within it, the book and the P&L are
          simulated. No real orders are placed.
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            <span>Sources</span>
            {SOURCES.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
                {s.name}
              </a>
            ))}
          </span>
        </p>
      </div>
    </DeskContext.Provider>
  );
}
