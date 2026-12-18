"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  AlertRail,
  Badge,
  fmtCompact,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  statusHex,
  TimeControl,
  TONE_TEXT,
  useNarrow,
  useTick,
  type Alert,
  type Delta,
  type MapInstance,
  type Status,
} from "@/components/dashboards/kit";
import { BRANDS, CATALOG, CLOCK_CITY, GROUP, NS, P95_LIMIT, project, SLA, STOREFRONTS } from "@/components/dashboards/EcommerceOps.model";
import { createShop, dayName, hhmm, hhmmss, LIVE_MS, SCENARIO_MS, SCENARIO_START, SCENARIO_TICKS, settle, startScenario, stepShop, type Range, type Shop } from "@/components/dashboards/EcommerceOps.sim";
import {
  BRAND_COLORS,
  bridgeSource,
  bubbleSource,
  C,
  declinesSource,
  feedOf,
  fulfilSource,
  funnelSource,
  HEAT_BANDS,
  heatSource,
  LY_NAME,
  mapSource,
  marketingSource,
  money,
  paretoSource,
  PROVIDER_COLORS,
  siteSource,
  STAGE_COLORS,
  STAGES,
  type Currency,
} from "@/components/dashboards/EcommerceOps.charts";
import {
  bridge,
  bubbles,
  fulfilment,
  funnel,
  headline,
  heatGrid,
  isLive,
  kpis,
  mapPoints,
  marketing,
  orderShare,
  pareto,
  payments,
  payStatus,
  realtimePoints,
  skuStatus,
  skuView,
  storeValues,
  streamRows,
  STREAM_MINUTES,
  type Lens,
} from "@/components/dashboards/EcommerceOps.view";
import { Bar, Key, LABEL, OrderMap, Pick, Reading, ReplayBar, SkuDetail, SlaBullet, StatusLine, StreamChart, type Ping } from "@/components/dashboards/EcommerceOps.parts";

const SEED = 7;
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
];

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
  const [cur, setCur] = useState<Currency>("USD");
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
    funnel: {
      style: `${mode}|${filterKey}`,
      bucket: every(60, 2),
      min: 1500,
      build: () =>
        funnelSource(
          funnel(shop, lens).map((f) => ({
            label: f.label,
            value: f.value,
            display: `${f.label}{br}${fmtCompact(f.value)}`,
            tip: `${f.label}{br}${fmtCompact(f.value)}, ${f.ofSessions.toFixed(f.ofSessions < 10 ? 1 : 0)}% of sessions`,
          })),
          mode,
          narrow,
        ),
    },
    pareto: { style: `${mode}|${narrow}|${filterKey}`, bucket: every(60, 2), min: 1500, build: () => paretoSource(pareto(shop, lens), mode, cur, narrow) },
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
    marketing: { style: `${mode}|${narrow}|${filterKey}`, bucket: every(900, 10), min: 2500, build: () => marketingSource(marketing(shop, lens), mode, cur, narrow) },
    fulfil: { style: `${mode}|${filterKey}`, bucket: every(300, 4), min: 2000, build: () => fulfilSource(fulfilment(shop, lens), mode) },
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
    const site = slots.current.site;
    if (range === "live") {
      for (const f of shop.fine) {
        if (decl && f.t > decl.fed && (sc || f.t % 10 === 0)) {
          decl.chart.feedData(feedOf(hhmmss(f.t), f.dec.map((v) => v * share), 1));
          decl.fed = f.t;
        }
        if (site && f.t > site.fed) {
          site.chart.feedData(feedOf(hhmmss(f.t), [f.p95, f.err], 2));
          site.fed = f.t;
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
      if (site && t > site.fed) {
        site.chart.feedData(feedOf(hhmm(r.t), [r.p95, r.err], 2));
        site.fed = t;
      }
    }
  });

  /** Real-time charts start fed up to the newest sample they were built with. */
  const rtReady = useCallback((name: "declines" | "site") => {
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
  const topStatus: Status = shop.top.reduce<Status>((w, id) => {
    if (brand !== null && shop.world.skus[id].brand !== brand) return w;
    const st = skuStatus(shop, id);
    return st === "critical" || w === "critical" ? "critical" : st === "watch" || w === "watch" ? "watch" : "normal";
  }, "normal");
  const scope = [brand !== null ? BRANDS[brand].name : null, store !== null ? STOREFRONTS[store].name : null].filter(Boolean).join(" in ") || "All brands and storefronts";
  const windowWord = range === "24h" ? "last 24 h" : "last hour";
  const funnelRows = funnel(shop, lens);
  const stages = fulfilment(shop, lens);
  const waiting = stages.reduce((a, r) => a + r.stages[0], 0);
  const shipped = stages.reduce((a, r) => a + r.stages[3], 0);
  const br = bridge(shop, lens);
  const actual = br.plan + br.traffic + br.conversion + br.aov;
  const mk = marketing(shop, lens);
  const spendTotal = mk.reduce((a, r) => a + r.spend, 0);
  const p95 = range === "live" ? shop.site.p95 : (rt.site[rt.site.length - 1]?.p95 ?? shop.site.p95);
  const err = range === "live" ? shop.site.err : (rt.site[rt.site.length - 1]?.err ?? shop.site.err);
  const p95Status: Status = p95 > P95_LIMIT ? "watch" : "normal";
  const declinesNow = live ? shop.now.dec.reduce((a, v) => a + v, 0) * orderShare(shop, lens) : (rt.decl[rt.decl.length - 1]?.values.reduce((a, v) => a + v, 0) ?? 0);
  const timeWord = sc ? `Scenario at ${(1000 / SCENARIO_MS) * 80}× time` : range === "replay" ? "Replay" : "Real time";

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Live status and controls" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <StatusLine status={head.status} title={head.title}>
            <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
            <p className={cn(LABEL, "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1")}>
              <span>{GROUP}, simulated</span>
              <span className="tabular-nums text-ink">
                {dayName(end)} {range === "replay" ? hhmm(end) : hhmmss(end)} {CLOCK_CITY}
              </span>
              {sc ? <Badge tone="info">{timeWord}</Badge> : <span>{timeWord}</span>}
            </p>
          </StatusLine>
          <div className="flex flex-wrap items-center gap-2">
            <TimeControl value={range} onChange={changeRange} />
            <ScenarioButton playing={!!sc} progress={sc ? sc.k / SCENARIO_TICKS : 0} duration={90} onPlay={play} onStop={stop} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
          <Pick label="Brand" value={brand === null ? "" : String(brand)} options={BRAND_OPTIONS} onChange={(v) => setBrand(v === "" ? null : Number(v))} />
          <Pick label="Storefront" value={store === null ? "" : String(store)} options={STORE_OPTIONS} onChange={(v) => setStore(v === "" ? null : Number(v))} />
          <div className="inline-flex items-center gap-2">
            <span className={LABEL}>Currency</span>
            <Segmented label="Currency" options={CURRENCIES} value={cur} onChange={setCur} />
          </div>
          {(brand !== null || store !== null) && (
            <button
              type="button"
              onClick={() => {
                setBrand(null);
                setStore(null);
              }}
              className="text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
            >
              Show everything
            </button>
          )}
        </div>
        {range === "replay" && (
          <div className="mt-4">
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
          </div>
        )}
      </section>

      <KpiGrid count={8}>
        <KpiTile
          label="GMV today"
          value={money(k.gmv, cur)}
          delta={{ text: `${pct.toFixed(0)}%`, direction: "up", good: pct >= 100 ? true : undefined }}
          note={k.crossedAt !== null ? `target hit at ${hhmm(k.crossedAt)}` : `of ${money(k.target, cur)} target`}
          spark={k.spark.gmv}
        />
        <KpiTile label="Sales / min" value={money(k.sales, cur)} delta={pctDelta(k.sales, k.salesLy, "")} note="vs last year" spark={k.spark.sales} />
        <KpiTile label="Orders / min" value={fmtInt(k.orders)} delta={pctDelta(k.orders, k.ordersLy, "")} note="vs last year" spark={k.spark.orders} />
        <KpiTile
          label="Conversion"
          value={k.conv.toFixed(2)}
          unit="%"
          delta={{ text: `${signed(k.conv - k.convHourAgo, 2)} pts`, direction: Math.abs(k.conv - k.convHourAgo) < 0.005 ? "flat" : k.conv > k.convHourAgo ? "up" : "down", good: k.conv >= k.convHourAgo }}
          note="vs 1 h ago"
          spark={k.spark.conv}
        />
        <KpiTile label="Avg order" value={money(k.aov, cur, true)} delta={pctDelta(k.aov, k.aovLy, "")} note="vs last year" spark={k.spark.aov} />
        <KpiTile
          label="Payment success"
          value={k.pay.toFixed(1)}
          unit="%"
          status={payStatus(k.pay)}
          delta={{ text: `${signed(k.pay - SLA)} pts`, direction: k.pay >= SLA ? "up" : "down", good: k.pay >= SLA }}
          note={`vs ${SLA}% SLA`}
          spark={k.spark.pay}
        />
        <KpiTile
          label="Out of stock"
          value={fmtInt(k.oos)}
          unit={`of ${fmtCompact(brand === null ? CATALOG : BRANDS[brand].catalog)}`}
          status={live ? topStatus : undefined}
          delta={{ text: `${signed(k.oos - k.oosHourAgo, 0)}`, direction: k.oos === k.oosHourAgo ? "flat" : k.oos > k.oosHourAgo ? "up" : "down", good: k.oos <= k.oosHourAgo }}
          note="vs 1 h ago"
          spark={k.spark.oos}
        />
        <KpiTile label="Live visitors" value={fmtCompact(k.visitors)} delta={pctDelta(k.visitors, k.visitorsHourAgo, "")} note="vs 1 h ago" spark={k.spark.visitors} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Sales per minute by brand"
          subtitle={`${scope}, ${range === "24h" ? "last 24 hours, every minute" : range === "1h" ? "last hour, every 5 s" : range === "replay" ? "2 hours to the replay time" : "last 2 hours, every 5 s"}`}
          aside={
            <div className="flex flex-wrap gap-5">
              <Reading label="Now" value={money(k.sales, cur)} unit="/ min" />
              <Reading label="Last year" value={money(k.salesLy, cur)} unit="/ min" />
            </div>
          }
        >
          <StreamChart
            rows={streamData}
            options={streamOptions}
            mount={`${version}-${shownBrands.join("")}`}
            refresh={`${streamKey}|${mode}|${crossed ?? ""}`}
            label={`Stacked area chart of sales per minute by brand over the last ${streamMinutes >= 1440 ? "24 hours" : `${streamMinutes} minutes`}, with the same minute last year as a dashed line${crossed !== null ? ", and a marker where GMV crossed the daily target" : ""}`}
            className="h-[300px] w-full sm:h-[360px] lg:h-auto lg:min-h-[360px] lg:flex-1"
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {shownBrands.map((b) => (
              <Key key={b} color={brandColors[b]} label={BRANDS[b].name} />
            ))}
            <Key color={C.ink[mode]} label={LY_NAME} line dashed />
            {crossed !== null && <Key color={statusHex("normal", mode)} label={`Target crossed at ${hhmm(crossed)}`} line />}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4 lg:max-h-[520px]" bodyClassName="min-h-0 overflow-y-auto pr-1" title="Alerts" subtitle={live ? "Newest first, click one to go to it" : `Up to ${hhmm(end)}`}>
          <AlertRail alerts={alerts} onSelect={onAlert} empty="No alerts yet today" />
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Live orders by storefront"
          subtitle={`${range === "live" ? "Orders a minute" : range === "replay" ? `Orders a minute at ${hhmm(end)}` : `Orders in the ${windowWord}`}, every 2 s, click a storefront to filter`}
          aside={<Reading label="Storefronts live" value={`${points.filter((p) => p.live).length} of ${NS}`} />}
        >
          <OrderMap
            label="World map with a marker for each storefront sized by orders. Click a marker to filter the dashboard to that storefront"
            build={buildFor("map")}
            onReady={(c: MapInstance) => keep("map").onReady(c)}
            events={mapEvents}
            pings={pings}
          />
          <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label="Storefronts">
            {values.map((v) => {
              const s = STOREFRONTS[v.st];
              const on = store === v.st;
              const isLiveBf = end >= (24 - s.offset) * 3600;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setStore(on ? null : v.st)}
                    className={cn("flex w-full flex-col gap-1 rounded-lg border px-2 py-1.5 text-left transition", on ? "border-brand bg-brand/10" : "border-line hover:border-line-strong")}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs">
                      <span className="truncate font-medium text-ink">{s.name}</span>
                      <span className="tabular-nums text-muted">{v.value < 1000 ? fmtInt(v.value) : fmtCompact(v.value)}</span>
                    </span>
                    <Bar value={v.value} max={maxValue} color={isLiveBf ? C.teal[mode] : C.blue[mode]} />
                  </button>
                </li>
              );
            })}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Map key">
            <Key color={C.teal[mode]} label="Black Friday live" />
            <Key color={C.blue[mode]} label="Before local midnight" />
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="GMV against today's target" subtitle="Brand by storefront, % of target, every minute, click a cell to filter">
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label="Heat map of GMV as a share of today's target for each brand in each storefront. Click a cell to filter to that brand and storefront"
            className="h-[300px] w-full sm:h-[340px] lg:h-auto lg:min-h-[340px] lg:flex-1"
            build={buildFor("heat")}
            {...keep("heat")}
            events={heatEvents}
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Heat map key">
            {HEAT_BANDS.map((b) => (
              <Key key={b.label} color={b.color[mode]} label={b.label} />
            ))}
          </ul>
        </Panel>

        <div id="ecom-payments" className="flex lg:col-span-5">
          <Panel
            className="w-full"
            title="Payments health"
            subtitle={`Success against the ${SLA}% SLA, every 10 s`}
            aside={<Reading label="All providers" value={pay.rate.toFixed(1)} unit="%" status={payStatus(pay.rate)} />}
          >
            <ul className="flex flex-col gap-1.5" aria-label="Payment providers">
              {pay.providers.map((p, i) => (
                <li key={p.name} className="grid grid-cols-1 items-center gap-x-3 sm:grid-cols-[10.5rem_1fr]">
                  <div className="flex min-w-0 items-center justify-between gap-2 sm:flex-col sm:items-start sm:gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-ink">
                      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: PROVIDER_COLORS[mode][i] }} aria-hidden="true" />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="flex items-center gap-2 text-[11px] text-muted">
                      <span className="tabular-nums">{p.share.toFixed(0)}% of traffic</span>
                      {p.status !== "normal" && <StatusBadge status={p.status} />}
                    </span>
                  </div>
                  <SlaBullet
                    label={`${p.name} success rate ${p.success.toFixed(1)}% against the ${SLA}% SLA`}
                    value={Math.max(80, p.success)}
                    colors={{ bad: statusHex("critical", mode), warn: statusHex("watch", mode), ok: statusHex("normal", mode), ink: mode === "dark" ? "#e8ebf2" : "#14161d" }}
                  />
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className={LABEL}>Declines a minute by provider</p>
              <p className="text-xs tabular-nums text-muted">{declinesNow < 10 ? declinesNow.toFixed(1) : fmtInt(declinesNow)} now</p>
            </div>
            <LiveChart
              packs={WIDGETS}
              type="realtimeline"
              label="Real-time line chart of payment declines a minute for each provider"
              className="mt-1 h-[150px] w-full"
              version={`decl-${rtVersion}`}
              build={() => declinesSource(rt.decl, pay.providers.map((p) => p.name), mode, rt.display)}
              {...rtReady("declines")}
            />
            <p className="mt-1 text-[11px] text-muted">
              {pay.providers[2].share > 25 ? `${pay.providers[2].name} is carrying card traffic for ${pay.providers[0].name}` : `${pay.providers[2].name} is the backup card route`}
            </p>
          </Panel>
        </div>

        <Panel className="lg:col-span-4" title="Conversion funnel" subtitle={`${brand !== null ? BRANDS[brand].name : "All brands"}, ${windowWord}, every minute`}>
          <LiveChart
            packs={WIDGETS}
            type="funnel"
            label="Conversion funnel from sessions to paid orders, one slice per step"
            className="h-[260px] w-full lg:h-auto lg:min-h-[260px] lg:flex-1"
            version={version}
            build={buildFor("funnel")}
            {...keep("funnel")}
          />
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-4">
            {funnelRows.slice(1).map((f) => (
              <div key={f.label}>
                <dt className="truncate text-dim">{f.label}</dt>
                <dd className={cn("tabular-nums", f.label === "Paid" && f.step < 55 ? TONE_TEXT.warn : "text-ink")}>{f.step.toFixed(f.step < 10 ? 1 : 0)}% of previous</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel
          className="lg:col-span-3"
          title="Site performance"
          subtitle="Whole site, every 5 s"
          aside={
            <div className="flex gap-4">
              <Reading label="p95 load" value={p95.toFixed(1)} unit="s" status={p95Status} />
              <Reading label="Errors" value={err.toFixed(2)} unit="%" />
            </div>
          }
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label="Real-time line chart of p95 page load time in seconds and error rate in percent, with the 3 second limit"
            className="h-[240px] w-full lg:h-auto lg:min-h-[240px] lg:flex-1"
            version={`site-${rtVersion}`}
            build={() => siteSource(rt.site, mode, rt.display)}
            {...rtReady("site")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.violet[mode]} label="p95 page load" line />
            <Key color={C.teal[mode]} label="Error rate" line />
            {p95Status !== "normal" ? <Key status="watch" label={`Over the ${P95_LIMIT} s limit`} /> : <Key color={statusHex("watch", mode)} label={`${P95_LIMIT} s limit`} line dashed />}
          </ul>
        </Panel>

        <Panel className="lg:col-span-7" title="Hero products" subtitle={`Top 30 SKUs by revenue, ${windowWord}, with cumulative share, every minute`}>
          <LiveChart
            packs={CHARTS}
            type="pareto2d"
            label={`Pareto chart of the top 30 SKUs by revenue in the ${windowWord} with a cumulative share line`}
            className="h-[300px] w-full sm:h-[340px]"
            version={version}
            build={buildFor("pareto")}
            {...keep("pareto")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.violet[mode]} label="Revenue" />
            <Key color={C.teal[mode]} label="Cumulative share" line />
            <Key status="watch" label="Under 1 day of cover" />
            <Key status="critical" label="Sold out" />
          </ul>
        </Panel>

        <div id="ecom-stock" className="flex lg:col-span-5">
          <Panel className="w-full" title="Stock risk" subtitle="Top 200 SKUs, days of cover against this week's stock sold, every 5 min">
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
            <ul className="mb-3 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
              <Key color={C.violet[mode]} label="In stock" />
              <Key status="watch" label="Under 1 day of cover" />
              <Key status="critical" label="Sold out" />
            </ul>
            <SkuDetail sku={pickedSku} color={C.violet[mode]} onClear={() => setSku(null)} />
          </Panel>
        </div>

        <Panel className="lg:col-span-4" title="Marketing return" subtitle="Spend today and return on ad spend, every 15 min" aside={<Reading label="Spend today" value={money(spendTotal, cur)} />}>
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            label="Combination chart of ad spend today by channel as columns, with return on ad spend as a line on a second axis"
            className="h-[260px] w-full"
            version={version}
            build={buildFor("marketing")}
            {...keep("marketing")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.violet[mode]} label="Spend" />
            <Key color={C.teal[mode]} label="Return on ad spend" line />
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Fulfilment pipeline"
          subtitle="Open orders by stage, and shipped in the last hour, every 5 min"
          aside={<Reading label="Waiting to pick" value={waiting < 1000 ? fmtInt(waiting) : fmtCompact(waiting)} status={waiting > shipped * 0.25 && waiting > 2000 ? "watch" : "normal"} />}
        >
          <LiveChart
            packs={CHARTS}
            type="stackedbar2d"
            label="Stacked bar chart of open orders by stage for each warehouse, with orders shipped in the last hour"
            className="h-[260px] w-full"
            version={version}
            build={buildFor("fulfil")}
            {...keep("fulfil")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {STAGES.map((s, i) => (
              <Key key={s} color={STAGE_COLORS[mode][i]} label={s} />
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Revenue bridge" subtitle="Plan to actual, today so far, every 15 min" aside={<Reading label="Against plan" value={`${signed(((actual - br.plan) / Math.max(1, br.plan)) * 100)}%`} />}>
          <LiveChart
            packs={POWER}
            type="waterfall2d"
            label="Waterfall chart from planned revenue to date to actual revenue, one step per driver"
            className="h-[260px] w-full"
            version={version}
            build={buildFor("bridge")}
            {...keep("bridge")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.blue[mode]} label="Plan" />
            <Key status="normal" label="Ahead of plan" />
            <Key status="critical" label="Behind plan" />
            <Key color={C.violet[mode]} label="Actual" />
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function streamStamp(t: number): string {
  const m = Math.floor(t / 60) * 60;
  const d = Math.floor(m / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `2026-11-${pad(26 + d)} ${hhmm(m)}`;
}
