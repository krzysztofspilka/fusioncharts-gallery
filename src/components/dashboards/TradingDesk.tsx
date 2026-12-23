import { useCallback, useState } from "react";
import { useTheme } from "@/components/theme";
import { useNarrow, useReducedMotion, useTick } from "@/components/dashboards/kit";
import type { Command } from "@/components/dashboards/TradingDesk.command";
import { SECURITIES, securityIndex } from "@/components/dashboards/TradingDesk.data";
import { Alerts, Positions, Ticket, type Prefill } from "@/components/dashboards/TradingDesk.desk";
import { Desk, STEP_MS, type DeskAlert } from "@/components/dashboards/TradingDesk.engine";
import { DeskHeader, Kpis } from "@/components/dashboards/TradingDesk.head";
import { DeskContext, Slot } from "@/components/dashboards/TradingDesk.hooks";
import { Depth, Ladder, Tape } from "@/components/dashboards/TradingDesk.live";
import { Calendar, FxMatrix, Movers, News, SectorMap, WorldIndices, YieldCurve, type NewsScope } from "@/components/dashboards/TradingDesk.market";
import { ChartPanel, IntradayPanel, RangePanel, VolPanel, Watchlist, type Range } from "@/components/dashboards/TradingDesk.security";

/**
 * A multi-panel market terminal. One model (`Desk`) is stepped on the shared clock by this component,
 * which never re-renders on a tick: each panel reads the model at its own pace and re-renders alone.
 */
export default function TradingDesk() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [desk] = useState(() => new Desk());
  const [symbol, setSymbol] = useState(SECURITIES[0].symbol);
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
        setPrefill((p) => ({ n: p.n + 1, side: c.order?.side ?? "buy", qty: c.order?.qty, limit: c.order?.limit }));
        jump("ticket");
        return `Order ticket ready to ${c.order.side} ${sym}`;
      }
      if (c.fn) {
        if (c.fn.code === "NEWS" && c.symbol) setNewsScope("one");
        jump(c.fn.panel);
        return c.symbol ? `${c.fn.name} for ${sym}` : `${c.fn.name}`;
      }
      if (c.symbol) {
        jump("chart");
        return `Showing ${sym}`;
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
            <Tape symbol={symbol} />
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
            <VolPanel symbol={symbol} mode={mode} narrow={narrow} />
          </Slot>
          <Slot id="fx" className="xl:col-span-4">
            <FxMatrix mode={mode} />
          </Slot>

          <Slot id="blotter" className="md:col-span-2 xl:col-span-8">
            <Positions onPick={pick} />
          </Slot>
          <Slot id="ticket" className="xl:col-span-4">
            <Ticket symbol={symbol} prefill={prefill} />
          </Slot>

          <Slot id="world" className="xl:col-span-4">
            <WorldIndices />
          </Slot>
          <Slot id="news" className="md:col-span-2 xl:col-span-4">
            <News symbol={symbol} scope={newsScope} onScope={setNewsScope} onPick={pick} />
          </Slot>
          <Slot id="calendar" className="xl:col-span-4">
            <Calendar />
          </Slot>
        </div>

        <p className="text-xs text-dim">A simulated trading session at ten times real speed. No real orders are placed.</p>
      </div>
    </DeskContext.Provider>
  );
}
