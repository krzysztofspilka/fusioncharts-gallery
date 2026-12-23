import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  AlertRail,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  StatusBadge,
  StatusBar,
  statusHex,
  TimeControl,
  useNarrow,
  useTick,
  type Alert,
  type Delta,
  type MapInstance,
} from "@/components/dashboards/kit";
import { BRANDS, GROUP, project, SLA, STOREFRONTS } from "@/components/dashboards/EcommerceOps.model";
import { createShop, dayName, hhmm, hhmmss, LIVE_MS, SCENARIO_MS, SCENARIO_START, SCENARIO_TICKS, settle, startScenario, stepShop, type Range, type Shop } from "@/components/dashboards/EcommerceOps.sim";
import {
  BRAND_COLORS,
  bridgeSource,
  bubbleSource,
  C,
  declinesSource,
  feedOf,
  HEAT_BANDS,
  heatSource,
  LY_NAME,
  mapSource,
  money,
  paretoSource,
  PROVIDER_COLORS,
  type Currency,
} from "@/components/dashboards/EcommerceOps.charts";
import {
  bridge,
  bubbles,
  headline,
  heatGrid,
  isLive,
  kpis,
  mapPoints,
  orderShare,
  pareto,
  payments,
  payStatus,
  realtimePoints,
  skuView,
  storeValues,
  streamRows,
  STREAM_MINUTES,
  type Lens,
} from "@/components/dashboards/EcommerceOps.view";
import { Key, LABEL, OrderMap, Pick, Reading, ReplayBar, SkuDetail, SlaBullet, StreamChart, type Ping } from "@/components/dashboards/EcommerceOps.parts";

const SEED = 7;
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];

const BRAND_OPTIONS = [{ value: "", label: "All brands" }, ...BRANDS.map((b, i) => ({ value: String(i), label: b.name }))];
const STORE_OPTIONS = [{ value: "", label: "All storefronts" }, ...STOREFRONTS.map((s, i) => ({ value: String(i), label: s.name }))];
const POSITIONS = STOREFRONTS.map((s): [number, number] => {
  const [x, y] = project(s.lat, s.lon);
  return [x + (s.nudge?.[0] ?? 0), y + (s.nudge?.[1] ?? 0)];
});
const positionOf = (st: number) => POSITIONS[st];

interface Slot {
  chart: FusionChartInstance;
  style: string;
  bucket: number;
  at: number;
  /** Last sample time fed to a real-time chart. */
  fed: number;
}

interface Plan {
  style: string;
  bucket: number;
  /** Minimum real milliseconds between redraws for a new bucket. */
  min: number;
  build: () => object;
}

const signed = (v: number, digits = 1) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}`;
const pctDelta = (now: number, then: number, label: string, upIsGood = true): Delta | undefined => {
  if (!then) return undefined;
  const d = ((now - then) / then) * 100;
  return { text: `${signed(d, Math.abs(d) < 10 ? 1 : 0)}%${label}`, direction: Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down", good: d > 0 === upIsGood };
};

function useEvent<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}

export default function EcommerceOps() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [shop, setShop] = useState<Shop>(() => createShop(SEED));
  const [range, setRange] = useState<Range>("live");
  const [cursor, setCursor] = useState<number | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [brand, setBrand] = useState<number | null>(null);
  const [store, setStore] = useState<number | null>(null);
  const cur: Currency = "USD";
  const [sku, setSku] = useState<number | null>(null);

  useTick(() => setShop(stepShop), shop.sc ? SCENARIO_MS : LIVE_MS);

  // Build the scenario's starting day while the page is idle, so Play starts at once.
  useEffect(() => {
    const prep = () => createShop(SEED, SCENARIO_START, true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prep, { timeout: 6000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(prep, 3000);
    return () => window.clearTimeout(id);
  }, []);

  const firstRow = shop.rows[0]?.t ?? shop.t;
  const lastRow = shop.rows[shop.rows.length - 1]?.t ?? shop.t;
  const replayMin = firstRow + 3600;
  const replayMax = lastRow + 60;
  const end = range === "replay" ? Math.min(replayMax, Math.max(replayMin, cursor ?? replayMax)) : shop.t;

  useTick(
    () => {
      setCursor((c) => {
        const next = (c ?? replayMin) + 120;
        if (next >= replayMax) {
          setReplaying(false);
          return replayMax;
        }
        return next;
      });
    },
    250,
    range === "replay" && replaying,
  );

  const lens: Lens = useMemo(() => ({ brand, store, range, end, cur }), [brand, store, range, end, cur]);
  const live = isLive(lens);
  const k = kpis(shop, lens);
  const head = headline(shop, lens, k);
  const pay = payments(shop, lens);
  const brandColors = BRAND_COLORS[mode];
  const sc = shop.sc;
  const tick = shop.tick;

  // ---------------------------------------------------------------- cadence keys
  // Each panel redraws when the clock crosses its update interval (in simulated time), or at once
  // when a selector changes. The scenario runs 160 times faster, so it is paced by ticks instead.
  const filterKey = `${brand}|${store}|${cur}|${range}|${range === "replay" ? end : ""}`;
  const every = (simSeconds: number, ticks: number) => (range === "replay" ? end : sc ? Math.floor(tick / ticks) : Math.floor(shop.t / simSeconds));
  const version = `${mode}-${narrow}`;

  // ---------------------------------------------------------------- hero stream
  const streamKey = `${filterKey}|${range === "24h" ? every(60, 4) : every(5, 2)}`;
  const crossed = shop.crossedAt !== null && shop.crossedAt <= end ? shop.crossedAt : null;
  const streamData = useMemo(
    () => streamRows(shop, lens),
    // Rows are rebuilt on the stream's own cadence, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [streamKey],
  );
  const streamMinutes = STREAM_MINUTES[range];
  const shownBrands = brand === null ? BRANDS.map((_, i) => i) : [brand];
  const streamOptions = {
    mode,
    cur,
    colors: [...shownBrands.map((b) => brandColors[b]), C.ink[mode]],
    from: streamData[0]?.[0] as string,
    to: streamData[streamData.length - 1]?.[0] as string,
    marker: crossed !== null ? { at: `${streamStamp(crossed)}`, label: "Daily target crossed" } : null,
    narrow,
  };

  // ---------------------------------------------------------------- map
  const mapBucket = range === "live" ? every(2, 1) : every(60, 2);
  const values = useMemo(
    () => storeValues(shop, lens),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterKey, mapBucket],
  );
  const points = mapPoints(values, lens, positionOf);
  const maxValue = Math.max(1, ...values.map((v) => v.value));
  const pings: Ping[] = points
    .filter((p) => p.value > 0)
    .map((p) => {
      const share = p.value / maxValue;
      return { id: p.id, x: p.x, y: p.y, period: 2.6 - 1.8 * Math.sqrt(share), size: 8 + 20 * Math.sqrt(share) };
    });

  // ---------------------------------------------------------------- SKU selection
  const pickedSku = sku !== null ? skuView(shop, sku, cur) : null;

  // ---------------------------------------------------------------- chart registry
  const slots = useRef<Record<string, Slot | undefined>>({});
  const built = useRef<Record<string, { style: string; bucket: number }>>({});
  const bubbleIndex = useRef<number[][]>([]);

  const plans: Record<string, Plan> = {
    map: { style: `${mode}|${filterKey}`, bucket: mapBucket, min: 900, build: () => mapSource(points, mode) },
    heat: {
      style: `${mode}|${narrow}|${filterKey}`,
      bucket: every(60, 2),
      min: 1500,
      build: () => {
        const g = heatGrid(shop, lens);
        return heatSource(
          BRANDS.map((b) => ({ id: b.id, label: b.name })),
          STOREFRONTS.map((s) => ({ id: s.id, label: s.id })),
          g.pct,
          g.tips,
          { row: brand, col: store },
          mode,
          narrow,
        );
      },
    },
    pareto: { style: `${mode}|${narrow}|${filterKey}`, bucket: every(60, 2), min: 1500, build: () => paretoSource(pareto(shop, lens), mode, cur) },
    bubble: {
      style: `${mode}|${filterKey}|${sku}`,
      bucket: every(300, 4),
      min: 2500,
      build: () => {
        const groups = bubbles(shop, lens);
        bubbleIndex.current = groups.map((g) => g.points.map((p) => p.k));
        return bubbleSource(groups, mode, sku);
      },
    },
    bridge: { style: `${mode}|${narrow}|${filterKey}`, bucket: every(900, 10), min: 2500, build: () => bridgeSource(bridge(shop, lens), mode, cur, narrow) },
  };

  const rtVersion = `${version}-${range}-${brand}-${store}-${range === "replay" ? Math.floor(end / 300) : ""}`;
  const rt = useMemo(
    () => realtimePoints(shop, lens),
    // Real-time charts are built once per version, then fed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rtVersion],
  );

  const plansRef = useRef(plans);
  const latest = useRef({ shop, range });
  useEffect(() => {
    plansRef.current = plans;
    latest.current = { shop, range };
  });

  const keep = useCallback((name: string) => {
    return {
      onChart: () => {
        slots.current[name] = undefined;
      },
      onReady: (chart: FusionChartInstance) => {
        const b = built.current[name] ?? { style: "", bucket: -1 };
        slots.current[name] = { chart, style: b.style, bucket: b.bucket, at: performance.now(), fed: Number.NEGATIVE_INFINITY };
      },
    };
  }, []);

  /** Builds a chart from the newest plan and remembers which data it was built with. */
  const buildNamed = useCallback((name: string) => {
    const p = plansRef.current[name];
    built.current[name] = { style: p.style, bucket: p.bucket };
    return p.build();
  }, []);
  const buildFor = (name: string) => () => buildNamed(name);

  // Push new data to drawn charts. React never diffs chart data.
  useEffect(() => {
    const now = performance.now();
    for (const [name, p] of Object.entries(plans)) {
      const slot = slots.current[name];
      if (!slot) continue;
      if (slot.style === p.style && slot.bucket === p.bucket) continue;
      if (slot.style === p.style && now - slot.at < p.min) continue;
      slot.chart.setJSONData(p.build());
      slot.style = p.style;
      slot.bucket = p.bucket;
      slot.at = now;
    }
    // Real-time charts: feed what arrived since the last feed.
    if (range === "replay") return;
    const share = orderShare(shop, lens);
    const decl = slots.current.declines;
    if (range === "live") {
      for (const f of shop.fine) {
        if (decl && f.t > decl.fed && (sc || f.t % 10 === 0)) {
          decl.chart.feedData(feedOf(hhmmss(f.t), f.dec.map((v) => v * share), 1));
          decl.fed = f.t;
        }
      }
      return;
    }
    const step = range === "24h" ? 900 : 60;
    for (const r of shop.rows.slice(-30)) {
      const t = r.t + 60;
      if (t % step !== 0) continue;
      if (decl && t > decl.fed) {
        decl.chart.feedData(feedOf(hhmm(r.t), Array.from(r.dec, (v) => v * share), 1));
        decl.fed = t;
      }
    }
  });

  /** Real-time charts start fed up to the newest sample they were built with. */
  const rtReady = useCallback((name: "declines") => {
    return {
      onChart: () => {
        slots.current[name] = undefined;
      },
      onReady: (chart: FusionChartInstance) => {
        const { shop: sh, range: r } = latest.current;
        const lastT = r === "live" ? (sh.fine[sh.fine.length - 1]?.t ?? sh.t) : (sh.rows[sh.rows.length - 1]?.t ?? sh.t) + 60;
        slots.current[name] = { chart, style: "", bucket: 0, at: performance.now(), fed: lastT };
      },
    };
  }, []);

  // ---------------------------------------------------------------- events
  const onHeatClick = useEvent((rowId?: string, colId?: string) => {
    const b = BRANDS.findIndex((x) => x.id.toLowerCase() === rowId?.toLowerCase());
    const st = STOREFRONTS.findIndex((x) => x.id.toLowerCase() === colId?.toLowerCase());
    if (b < 0 || st < 0) return;
    const same = brand === b && store === st;
    setBrand(same ? null : b);
    setStore(same ? null : st);
  });
  const heatEvents = useMemo(
    () => ({
      dataplotClick: (event: { data?: unknown }, args?: unknown) => {
        const d = (args ?? event.data) as { rowId?: string; columnId?: string } | undefined;
        onHeatClick(d?.rowId, d?.columnId);
      },
    }),
    [onHeatClick],
  );
  const onMarker = useEvent((id?: string) => {
    const st = STOREFRONTS.findIndex((x) => x.id.toLowerCase() === id?.toLowerCase());
    if (st >= 0) setStore((cur0) => (cur0 === st ? null : st));
  });
  const mapEvents = useMemo(
    () => ({
      markerClick: (event: { data?: unknown }, args?: unknown) => {
        const d = (args ?? event.data) as { id?: string } | undefined;
        onMarker(d?.id);
      },
    }),
    [onMarker],
  );
  const onBubble = useEvent((ds?: number, i?: number) => {
    if (ds === undefined || i === undefined) return;
    const id = bubbleIndex.current[ds]?.[i];
    if (id !== undefined) setSku(id);
  });
  const bubbleEvents = useMemo(
    () => ({
      dataplotClick: (event: { data?: unknown }, args?: unknown) => {
        const d = (args ?? event.data) as { datasetIndex?: number; dataIndex?: number } | undefined;
        onBubble(d?.datasetIndex, d?.dataIndex);
      },
    }),
    [onBubble],
  );

  const changeRange = (r: Range) => {
    setRange(r);
    setReplaying(false);
    if (r === "replay") setCursor(Math.max(replayMin, shop.t - 3 * 3600));
  };
  const play = () => {
    setShop((s) => startScenario(s));
    setRange("live");
    setReplaying(false);
    setSku(null);
  };
  const stop = () => setShop((s) => settle(s));

  const onAlert = (id: string) => {
    const entry = shop.log.find((e) => e.id === id);
    if (!entry?.ref) return;
    if (entry.ref.kind === "sku") {
      setSku(entry.ref.index);
      document.getElementById("ecom-stock")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (entry.ref.kind === "store") setStore(entry.ref.index);
    else document.getElementById("ecom-payments")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // ---------------------------------------------------------------- derived text
  const alerts: Alert[] = shop.log
    .filter((e) => e.t <= end)
    .slice(0, 14)
    .map((e) => ({ id: e.id, status: e.status, time: hhmm(e.t), title: e.title, detail: e.detail }));
  const pct = (k.gmv / Math.max(1, k.target)) * 100;
  const scope = [brand !== null ? BRANDS[brand].name : null, store !== null ? STOREFRONTS[store].name : null].filter(Boolean).join(" in ") || "All brands and storefronts";
  const windowWord = range === "24h" ? "last 24 h" : "last hour";
  const br = bridge(shop, lens);
  const actual = br.plan + br.traffic + br.conversion + br.aov;
  const declinesNow = live ? shop.now.dec.reduce((a, v) => a + v, 0) * orderShare(shop, lens) : (rt.decl[rt.decl.length - 1]?.values.reduce((a, v) => a + v, 0) ?? 0);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar status={head.status} title={head.title} detail={head.detail} label="Live status and controls">
        <Pick label="Brand" value={brand === null ? "" : String(brand)} options={BRAND_OPTIONS} onChange={(v) => setBrand(v === "" ? null : Number(v))} />
        <TimeControl value={range} onChange={changeRange} />
        <ScenarioButton playing={!!sc} progress={sc ? sc.k / SCENARIO_TICKS : 0} duration={90} onPlay={play} onStop={stop} />
      </StatusBar>

      {range === "replay" && (
        <ReplayBar
          min={replayMin}
          max={replayMax}
          value={end}
          playing={replaying}
          label={`${dayName(end)} ${hhmm(end)}`}
          onChange={(v) => {
            setCursor(v);
            setReplaying(false);
          }}
          onToggle={() => {
            if (!replaying && end >= replayMax) setCursor(Math.max(replayMin, replayMax - 3 * 3600));
            setReplaying((r) => !r);
          }}
        />
      )}

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="GMV today"
          value={money(k.gmv, cur)}
          delta={{ text: `${pct.toFixed(0)}%`, direction: "up", good: pct >= 100 ? true : undefined }}
          note={k.crossedAt !== null ? `hit at ${hhmm(k.crossedAt)}` : `of ${money(k.target, cur)}`}
        />
        <KpiTile label="Sales / min" value={money(k.sales, cur)} delta={pctDelta(k.sales, k.salesLy, "")} note="vs last year" />
        <KpiTile label="Orders / min" value={fmtInt(k.orders)} delta={pctDelta(k.orders, k.ordersLy, "")} note="vs last year" />
        <KpiTile label="Avg order" value={money(k.aov, cur, true)} delta={pctDelta(k.aov, k.aovLy, "")} note="vs last year" />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Sales per minute by brand"
          subtitle={`${brand !== null || store !== null ? `${scope}, ` : ""}${range === "24h" ? "last 24 hours, every minute" : range === "1h" ? "last hour, every 5 s" : range === "replay" ? "2 hours to the replay time" : "last 2 hours, every 5 s"}`}
        >
          <StreamChart
            rows={streamData}
            options={streamOptions}
            mount={`${version}-${shownBrands.join("")}`}
            refresh={`${streamKey}|${mode}|${crossed ?? ""}`}
            label={`Stacked area chart of sales per minute by brand over the last ${streamMinutes >= 1440 ? "24 hours" : `${streamMinutes} minutes`}, with the same minute last year as a dashed line${crossed !== null ? ", and a marker where GMV crossed the daily target" : ""}`}
            className="h-[300px] w-full sm:h-[360px] xl:h-auto xl:min-h-[360px] xl:flex-1"
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            {shownBrands.map((b) => (
              <Key key={b} color={brandColors[b]} label={BRANDS[b].name} />
            ))}
            <Key color={C.ink[mode]} label={LY_NAME} line dashed />
          </ul>
        </Panel>

        <Panel className="max-h-[480px] md:col-span-2 xl:col-span-4 xl:max-h-[520px]" bodyClassName="min-h-0 overflow-y-auto pr-1" title="Alerts" subtitle={live ? "Newest first" : `Up to ${hhmm(end)}`}>
          <AlertRail alerts={alerts} onSelect={onAlert} empty="No alerts yet today" />
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-7"
          title="Live orders by storefront"
          subtitle={`${range === "live" ? "Orders a minute" : range === "replay" ? `Orders a minute at ${hhmm(end)}` : `Orders in the ${windowWord}`}, every 2 s`}
          aside={<Pick label="Storefront" value={store === null ? "" : String(store)} options={STORE_OPTIONS} onChange={(v) => setStore(v === "" ? null : Number(v))} />}
        >
          <OrderMap
            label="World map with a marker for each storefront sized by orders. Click a marker to filter the dashboard to that storefront"
            build={buildFor("map")}
            onReady={(c: MapInstance) => keep("map").onReady(c)}
            events={mapEvents}
            pings={pings}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Map key">
            <Key color={C.teal[mode]} label="Black Friday live" />
            <Key color={C.blue[mode]} label="Before local midnight" />
          </ul>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-5" title="GMV against today's target" subtitle="Click a cell to filter">
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label="Heat map of GMV as a share of today's target for each brand in each storefront. Click a cell to filter to that brand and storefront"
            className="h-[300px] w-full sm:h-[340px] xl:h-auto xl:min-h-[340px] xl:flex-1"
            build={buildFor("heat")}
            {...keep("heat")}
            events={heatEvents}
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Heat map key">
            {HEAT_BANDS.map((b) => (
              <Key key={b.label} color={b.color[mode]} label={b.label} />
            ))}
          </ul>
        </Panel>

        <div id="ecom-payments" className="flex md:col-span-2 xl:col-span-5">
          <Panel
            className="w-full"
            title="Payments health"
            subtitle={`Success against the ${SLA}% SLA`}
            aside={<Reading label="All providers" value={pay.rate.toFixed(1)} unit="%" status={payStatus(pay.rate)} />}
          >
            <ul className="flex flex-col gap-2" aria-label="Payment providers">
              {pay.providers.map((p, i) => (
                <li key={p.name} className="grid grid-cols-1 items-center gap-x-3 sm:grid-cols-[10.5rem_1fr]">
                  <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink" title={`${p.share.toFixed(0)}% of traffic`}>
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: PROVIDER_COLORS[mode][i] }} aria-hidden="true" />
                    <span className="truncate">{p.name}</span>
                    {p.status !== "normal" && <StatusBadge status={p.status} />}
                  </span>
                  <SlaBullet
                    label={`${p.name} success rate ${p.success.toFixed(1)}% against the ${SLA}% SLA`}
                    value={Math.max(80, p.success)}
                    colors={{ bad: statusHex("critical", mode), warn: statusHex("watch", mode), ok: statusHex("normal", mode), ink: mode === "dark" ? "#e8ebf2" : "#14161d" }}
                  />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between gap-2">
              <p className={LABEL}>Declines a minute by provider</p>
              <p className="text-[13px] tabular-nums text-muted">{declinesNow < 10 ? declinesNow.toFixed(1) : fmtInt(declinesNow)} now</p>
            </div>
            <LiveChart
              packs={WIDGETS}
              type="realtimeline"
              label="Real-time line chart of payment declines a minute for each provider"
              className="mt-1 h-[160px] w-full"
              version={`decl-${rtVersion}`}
              build={() => declinesSource(rt.decl, pay.providers.map((p) => p.name), mode, rt.display)}
              {...rtReady("declines")}
            />
          </Panel>
        </div>

        <Panel className="md:col-span-2 xl:col-span-7" title="Hero products" subtitle={`Top 30 SKUs by revenue, ${windowWord}, with cumulative share`}>
          <LiveChart
            packs={CHARTS}
            type="pareto2d"
            label={`Pareto chart of the top 30 SKUs by revenue in the ${windowWord} with a cumulative share line`}
            className="h-[300px] w-full sm:h-[340px]"
            version={version}
            build={buildFor("pareto")}
            {...keep("pareto")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={C.violet[mode]} label="Revenue" />
            <Key color={C.teal[mode]} label="Cumulative share" line />
            <Key status="watch" label="Under 1 day of cover" />
            <Key status="critical" label="Sold out" />
          </ul>
        </Panel>

        <div id="ecom-stock" className="flex md:col-span-2 xl:col-span-6">
          <Panel className="w-full" title="Stock risk" subtitle="Top 200 SKUs, click a bubble for its warehouses">
            <LiveChart
              packs={CHARTS}
              type="bubble"
              interactive
              label="Bubble chart of the top SKUs by days of cover and share sold through, sized by revenue today. Click a bubble to see its stock by warehouse"
              className="h-[300px] w-full"
              version={version}
              build={buildFor("bubble")}
              {...keep("bubble")}
              events={bubbleEvents}
            />
            {pickedSku && <SkuDetail sku={pickedSku} color={C.violet[mode]} onClear={() => setSku(null)} />}
          </Panel>
        </div>

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Revenue bridge"
          subtitle="Plan to actual, today so far"
          value={`${signed(((actual - br.plan) / Math.max(1, br.plan)) * 100)}%`}
          unit="vs plan"
        >
          <LiveChart
            packs={POWER}
            type="waterfall2d"
            label="Waterfall chart from planned revenue to date to actual revenue, one step per driver"
            className="h-[300px] w-full"
            version={version}
            build={buildFor("bridge")}
            {...keep("bridge")}
          />
        </Panel>
      </div>

      <p className="text-[13px] text-muted">{GROUP} is fictional, and every number on this screen is simulated.</p>
    </div>
  );
}

function streamStamp(t: number): string {
  const m = Math.floor(t / 60) * 60;
  const d = Math.floor(m / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `2026-11-${pad(26 + d)} ${hhmm(m)}`;
}
