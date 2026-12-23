import { Panel, StatusBar, useNarrow } from "@/components/dashboards/kit";
import { useCallback, useMemo, useReducer } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  budgetEbitda,
  budgetGross,
  byChannel,
  byCountryProduct,
  byProduct,
  byRegion,
  byTier,
  change,
  CHANNEL_COLORS,
  CHANNELS,
  COMPANY,
  COUNTRIES,
  count,
  ebitda,
  grossProfit,
  money,
  monthly,
  NO_FILTERS,
  periodOf,
  PRODUCTS,
  priorOf,
  REGIONS,
  TIER_COLORS,
  TIERS,
  totals,
  tree,
  type Dim,
  type Filters,
} from "@/components/dashboards/RevenueDrilldown.data";
import { DrillPanel, type DrillAction } from "@/components/dashboards/RevenueDrilldown.drill";
import { CARD, Chips, FilterBar, KpiCard, LABEL, Movers, PnlTable, RingLegend, type Delta, type Mover } from "@/components/dashboards/RevenueDrilldown.panels";
import { channelSource, productSource, regionSource, tierSource, trendSource, varianceSource } from "@/components/dashboards/RevenueDrilldown.viz";

const PACKS: Pack[] = ["charts", "powercharts"];
const TREND_MONTHS = 24;

type FcEvent = { sender: FusionChartInstance; data?: unknown };
type Toggle = "region" | "product" | "channel" | "tier";

interface State {
  filters: Filters;
  drill: string[];
  stage: string;
  reset: number;
  back: Filters | null;
}

type Action =
  | { type: "patch"; patch: Partial<Filters> }
  | { type: "clear"; dim: Dim | "all" }
  | { type: "toggle"; dim: Toggle; value: number }
  | { type: "pick"; id: string }
  | { type: "mover"; country: number; product: number }
  | (DrillAction & { stage: string });


function regionIndex(id: string | undefined): number | null {
  const i = REGIONS.findIndex((r) => r.id === id);
  return i < 0 ? null : i;
}

function countryIndex(scope: string | undefined): number | null {
  if (!scope) return null;
  const i = COUNTRIES.findIndex((c) => c.id === scope.split("-")[1]);
  return i < 0 ? null : i;
}

function settle(state: State, next: Filters): State {
  let f = next;
  if (f.country !== null && f.region !== null && COUNTRIES[f.country].region !== f.region) f = { ...f, country: null };
  if (f.country !== null && f.region === null) f = { ...f, region: COUNTRIES[f.country].region };
  const old = state.filters;
  const rootChanged = f.period !== old.period || f.channel !== old.channel || f.tier !== old.tier;
  const drillRegion = regionIndex(state.drill[0]);
  const drillCountry = countryIndex(state.drill[1]);
  const consistent = state.drill.length === 0 || (f.region === drillRegion && (state.drill.length < 2 || f.country === drillCountry));
  if (rootChanged || !consistent) return { ...state, filters: f, drill: [], reset: state.reset + 1 };
  return { ...state, filters: f };
}

function fromDrill(filters: Filters, drill: string[]): Filters {
  return { ...filters, region: regionIndex(drill[0]), country: countryIndex(drill[1]) };
}

function reducer(state: State, action: Action): State {
  const next = reduceState(state, action);
  return action.type === "mover" || !next.back ? next : { ...next, back: null };
}

function reduceState(state: State, action: Action): State {
  switch (action.type) {
    case "patch":
      return settle(state, { ...state.filters, ...action.patch });
    case "clear":
      if (action.dim === "all") return settle(state, { ...NO_FILTERS, period: state.filters.period });
      return settle(state, { ...state.filters, [action.dim]: null, ...(action.dim === "region" ? { country: null } : {}) });
    case "toggle": {
      const same = state.filters[action.dim] === action.value;
      return settle(state, { ...state.filters, [action.dim]: same ? null : action.value, ...(action.dim === "region" ? { country: null } : {}) });
    }
    case "pick": {
      const parts = action.id.split("-");
      const region = regionIndex(parts[0]);
      if (region === null) return settle(state, { ...state.filters, region: null, country: null });
      const country = countryIndex(parts.length > 1 ? action.id : undefined);
      if (parts.length === 1) return settle(state, { ...state.filters, region: state.filters.region === region && state.filters.country === null ? null : region, country: null });
      if (parts.length === 2) return settle(state, { ...state.filters, region, country: state.filters.country === country ? null : country });
      const product = Number(parts[2]);
      const same = state.filters.country === country && state.filters.product === product;
      return settle(state, { ...state.filters, region, country, product: same ? null : product });
    }
    case "mover": {
      const f = state.filters;
      if (f.country === action.country && f.product === action.product) {
        const b = state.back;
        return { ...settle(state, { ...f, region: b ? b.region : f.region, country: b ? b.country : null, product: b ? b.product : null }), back: null };
      }
      return { ...settle(state, { ...f, region: COUNTRIES[action.country].region, country: action.country, product: action.product }), back: state.back ?? f };
    }
    case "open": {
      const base = state.stage === action.stage ? state.drill : [];
      const drill = [...base.slice(0, action.level), action.scope];
      return { ...state, stage: action.stage, drill, filters: fromDrill(state.filters, drill) };
    }
    case "close": {
      const base = state.stage === action.stage ? state.drill : [];
      const drill = base.slice(0, action.level);
      return { ...state, stage: action.stage, drill, filters: fromDrill(state.filters, drill) };
    }
  }
}

function delta(label: string, value: number, unit: "%" | "pp", goodWhenUp = true): Delta {
  return { label, text: `${Math.abs(value).toFixed(1)}${unit === "%" ? "%" : " pp"}`, good: goodWhenUp ? value >= 0 : value <= 0 };
}

function clickIndex(args: unknown): number | null {
  const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
  return typeof i === "number" && i >= 0 ? i : null;
}

export default function RevenueDrilldown() {
  const { mode } = useTheme();
  const compact = useNarrow();
  const stage = `${mode}-${compact ? "narrow" : "wide"}`;
  const [state, dispatch] = useReducer(reducer, { filters: NO_FILTERS, drill: [], stage, reset: 0, back: null });
  const f = state.filters;
  const drill = state.stage === stage ? state.drill : [];

  const period = periodOf(f);
  const prior = priorOf(period);
  const trendStart = period.end - TREND_MONTHS;

  const data = useMemo(() => {
    const now = totals(f, period.start, period.end);
    const before = totals(f, prior.start, prior.end);
    const months = monthly(f, trendStart, period.end);
    const pairsNow = byCountryProduct(f, period.start, period.end);
    const pairsBefore = byCountryProduct(f, prior.start, prior.end);
    const movers: Mover[] = pairsNow
      .map((t, i) => ({ country: Math.floor(i / PRODUCTS.length), product: i % PRODUCTS.length, delta: t.rev - pairsBefore[i].rev, pct: change(t.rev, pairsBefore[i].rev), base: pairsBefore[i].rev }))
      .filter((m) => m.base > 0.05);
    const sorted = [...movers].sort((a, b) => b.delta - a.delta);
    return {
      now,
      before,
      months,
      regions: byRegion(f, period.start, period.end),
      products: byProduct(f, period.start, period.end),
      channels: byChannel(f, period.start, period.end),
      tiers: byTier(f, period.start, period.end),
      up: sorted.filter((m) => m.delta > 0).slice(0, 4),
      down: sorted.filter((m) => m.delta < 0).reverse().slice(0, 4),
    };
  }, [f, period.start, period.end, prior.start, prior.end, trendStart]);

  const root = useMemo(() => tree({ ...NO_FILTERS, period: f.period, channel: f.channel, tier: f.tier }), [f.period, f.channel, f.tier]);

  const trend = useMemo(() => trendSource(mode, compact, period, data.months, trendStart), [mode, compact, period, data.months, trendStart]);
  const variance = useMemo(() => varianceSource(mode, compact, period, data.months, trendStart), [mode, compact, period, data.months, trendStart]);
  const regionData = useMemo(() => regionSource(mode, data.regions, f.region), [mode, data.regions, f.region]);
  const productData = useMemo(() => productSource(mode, data.products, f.product), [mode, data.products, f.product]);
  const channelData = useMemo(() => channelSource(mode, data.channels, f.channel), [mode, data.channels, f.channel]);
  const tierData = useMemo(() => tierSource(mode, data.tiers, f.tier), [mode, data.tiers, f.tier]);

  const events = useMemo(() => {
    const on = (dim: Toggle) => ({
      dataplotClick: (_e: FcEvent, args?: unknown) => {
        const value = clickIndex(args);
        if (value !== null) dispatch({ type: "toggle", dim, value });
      },
    });
    return { region: on("region"), product: on("product"), channel: on("channel"), tier: on("tier") };
  }, []);

  const onDrill = useCallback((a: DrillAction) => dispatch({ ...a, stage }), [stage]);
  const onPick = useCallback((id: string) => dispatch({ type: "pick", id }), []);
  const onPatch = useCallback((patch: Partial<Filters>) => dispatch({ type: "patch", patch }), []);
  const onClear = useCallback((dim: Dim | "all") => dispatch({ type: "clear", dim }), []);
  const onMover = useCallback((m: Mover) => dispatch({ type: "mover", country: m.country, product: m.product }), []);

  const { now, before } = data;
  const gm = now.rev ? (grossProfit(now) / now.rev) * 100 : 0;
  const gmPrior = before.rev ? (grossProfit(before) / before.rev) * 100 : 0;
  const gmBudget = now.bud ? (budgetGross(now) / now.bud) * 100 : 0;
  const vsBudget = change(now.rev, now.bud);
  const ebitdaMargin = now.rev ? (ebitda(now) / now.rev) * 100 : 0;

  const kpis = [
    { label: "Revenue", value: money(now.rev), sub: `Forecast ${money(now.fc)}`, deltas: [delta("vs prior", change(now.rev, before.rev), "%"), delta("vs budget", change(now.rev, now.bud), "%")] },
    { label: "Gross margin", value: `${gm.toFixed(1)}%`, sub: `Gross profit ${money(grossProfit(now))}`, deltas: [delta("vs prior", gm - gmPrior, "pp"), delta("vs budget", gm - gmBudget, "pp")] },
    { label: "EBITDA", value: money(ebitda(now)), sub: `${ebitdaMargin.toFixed(1)}% margin`, deltas: [delta("vs prior", change(ebitda(now), ebitda(before)), "%"), delta("vs budget", change(ebitda(now), budgetEbitda(now)), "%")] },
    { label: "Orders", value: count(now.orders), sub: `${count(now.orders / Math.max(1, period.end - period.start))} a month`, deltas: [delta("vs prior", change(now.orders, before.orders), "%")] },
  ];

  const scope = [f.region !== null && f.country === null ? REGIONS[f.region].name : null, f.country !== null ? COUNTRIES[f.country].name : null].filter(Boolean)[0] ?? "All regions";
  const chartKey = `${stage}-${f.period}-${f.channel}-${f.tier}-${state.reset}`;
  const focus = useMemo(
    () => ({ region: f.region !== null ? REGIONS[f.region].id : null, country: f.country !== null ? `${REGIONS[COUNTRIES[f.country].region].id}-${COUNTRIES[f.country].id}` : null, product: f.product }),
    [f.region, f.country, f.product],
  );

  const legend = (items: { label: string; color: string; dashed?: boolean }[]) => (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="h-0 w-4 border-t-2" style={{ borderColor: i.color, borderTopStyle: i.dashed ? "dashed" : "solid" }} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );

  const toggle = (dim: Toggle) => (value: number) => dispatch({ type: "toggle", dim, value });
  const breakdowns = [
    { id: "region", title: "Revenue by region", sub: "Bars against budget", type: "msbar2d", data: regionData, events: events.region, legend: null },
    { id: "product", title: "Revenue by product line", sub: "Bars against budget", type: "msbar2d", data: productData, events: events.product, legend: null },
    {
      id: "channel",
      title: "Revenue by channel",
      sub: "Share of sales",
      type: "doughnut2d",
      data: channelData,
      events: events.channel,
      legend: <RingLegend labels={CHANNELS} colors={CHANNEL_COLORS} rows={data.channels} selected={f.channel} onPick={toggle("channel")} />,
    },
    {
      id: "tier",
      title: "Revenue by market tier",
      sub: "Share of sales",
      type: "doughnut2d",
      data: tierData,
      events: events.tier,
      legend: <RingLegend labels={TIERS} colors={TIER_COLORS} rows={data.tiers} selected={f.tier} onPick={toggle("tier")} />,
    },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        status={vsBudget >= 0 ? "normal" : vsBudget >= -5 ? "watch" : "critical"}
        title={`Revenue ${Math.abs(vsBudget).toFixed(1)}% ${vsBudget >= 0 ? "above" : "below"} budget`}
        detail={`${COMPANY}, ${period.label}, ${scope}`}
        label="Revenue workspace"
      >
        <FilterBar filters={f} onChange={onPatch} onReset={() => onClear("all")} />
      </StatusBar>

      <Chips filters={f} onClear={onClear} />

      <div className="@container">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line @[34rem]:grid-cols-4">
          {kpis.map((k) => (
            <KpiCard key={k.label} mode={mode} {...k} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Revenue against budget and forecast"
          subtitle="Monthly, last 24 months"
          aside={legend([
            { label: "Revenue", color: "#6d4bff" },
            { label: "Budget", color: "#8990a2", dashed: true },
            { label: "Forecast", color: "#28d9c5", dashed: true },
          ])}
        >
          <div role="img" aria-label={`Monthly revenue against budget and forecast for the 24 months to the end of ${period.label}`} className="h-[280px]">
            <FusionRender key={`${stage}-trend`} packs={PACKS} type="msline" width="100%" height="100%" dataFormat="json" dataSource={trend} />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-line pt-3">
            <h4 className={LABEL}>Variance to budget by month</h4>
            <p className="text-xs text-muted">Labels cover {period.label}</p>
          </div>
          <div role="img" aria-label="Monthly revenue variance to budget" className="h-[160px]">
            <FusionRender key={`${stage}-variance`} packs={PACKS} type="msarea" width="100%" height="100%" dataFormat="json" dataSource={variance} />
          </div>
        </Panel>

        <Panel className="xl:col-span-4" title="Top movers" subtitle={`Against ${prior.label}`} bodyClassName="-mx-4 sm:-mx-5">
          <Movers mode={mode} up={data.up} down={data.down} country={f.country} product={f.product} onPick={onMover} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {breakdowns.map((b) => (
          <Panel key={b.id} title={b.title} subtitle={`${b.sub}, click to filter`}>
            <div role="img" aria-label={b.title} className={b.legend ? "h-[240px]" : "h-[280px]"}>
              <FusionRender key={`${stage}-${b.id}`} packs={PACKS} type={b.type} width="100%" height="100%" dataFormat="json" dataSource={b.data} events={b.events} />
            </div>
            {b.legend}
          </Panel>
        ))}
      </div>

      <DrillPanel mode={mode} compact={compact} root={root} chartKey={chartKey} path={drill} focus={focus} onDrill={onDrill} onPick={onPick} />

      <section className={CARD} aria-labelledby="pnl-title">
        <header className="flex flex-wrap items-end justify-between gap-2 border-b border-line p-4 sm:px-5">
          <div>
            <h2 id="pnl-title" className="text-sm font-semibold text-ink">
              Profit and loss
            </h2>
            <p className={`mt-0.5 ${LABEL}`}>
              {period.label}, {scope}
            </p>
          </div>
          <p className="text-xs text-muted">Operating costs allocated by revenue.</p>
        </header>
        <PnlTable mode={mode} now={now} budgetBase={now} before={before} periodLabel={period.label} />
      </section>

      <p className="text-xs text-dim">Simulated data for a fictional company. Figures in US dollars.</p>
    </div>
  );
}
