"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  fmtCompact,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  StatusBadge,
  TimeControl,
  toneHex,
  useNarrow,
  useSimulation,
  useTick,
  type Alert,
  type Delta,
  type Status,
} from "@/components/dashboards/kit";
import { BRAND, BRANDS, CARE_TARGET, CITIES, COUNTRIES, KINDS, PLATFORMS, SENTIMENTS, TOPICS } from "@/components/dashboards/SocialMonitoring.data";
import {
  BASE_RESPONDERS,
  clockLabel,
  createSocial,
  emotionsOf,
  postStatement,
  SCENARIO_MINUTES,
  settlesIn,
  spikeOf,
  startRumour,
  statementTarget,
  step,
  stopRumour,
  TICK_MS,
  togglePosts,
  toggleResponders,
  topPosts,
  type Filter,
  type Sample,
} from "@/components/dashboards/SocialMonitoring.sim";
import {
  authorDots,
  brandRows,
  careRows,
  flowData,
  geoOf,
  negativeShare,
  netOf,
  pointOf,
  pulsePoints,
  reach24h,
  streamPoints,
  topicTiles,
  voiceByPlatform,
  shareOfVoice,
  type Range,
} from "@/components/dashboards/SocialMonitoring.view";
import {
  BRAND_COLORS,
  bubbleSource,
  dialSource,
  funnelSource,
  FUNNEL_STAGES,
  historySource,
  liveFeed,
  liveSource,
  mapSource,
  marimekkoSource,
  PLATFORM_COLORS,
  pulseFeed,
  pulseSource,
  radarSource,
  sankeySource,
  sentimentColors,
  treemapSource,
} from "@/components/dashboards/SocialMonitoring.charts";
import {
  BrandSelect,
  CareBullet,
  CareHead,
  CompareTable,
  FilterBar,
  filterLabel,
  Key,
  Keys,
  LABEL,
  MapChart,
  PostsDialog,
  Reading,
  ReplayBar,
  ResponseBody,
  type SpikeSummary,
  Unfiltered,
} from "@/components/dashboards/SocialMonitoring.parts";

const SEED = 21;
const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];
const POWER: Pack[] = ["powercharts"];
const TREE: Pack[] = ["treemap"];

interface Entry {
  chart: FusionChartInstance;
  t: number;
  built: number;
  key: string;
  version: string;
}

type Registry = Record<string, Entry | undefined>;

const filterKey = (f: Filter) => (f ? `${f.kind}${f.index}` : "all");

function topicIndex(label: string): number {
  const clean = label.replace(/ \(new\)$/, "");
  return TOPICS.findIndex((t) => t.label === clean);
}

/** Reads whatever label a FusionCharts event carries. */
function labelsOf(args: unknown): string[] {
  if (!args || typeof args !== "object") return [];
  const a = args as Record<string, unknown>;
  const out: string[] = [];
  for (const k of ["name", "label", "nodeLabel", "categoryLabel", "displayValue", "toNodeLabel", "fromNodeLabel", "to", "from", "target", "source", "id", "shortLabel"]) {
    const v = a[k];
    if (typeof v === "string") out.push(v);
    else if (v && typeof v === "object" && typeof (v as { label?: unknown }).label === "string") out.push((v as { label: string }).label);
  }
  return out;
}

function filterFromLabel(label: string): Filter {
  const topic = topicIndex(label);
  if (topic >= 0) return { kind: "topic", index: topic };
  const platform = PLATFORMS.indexOf(label as (typeof PLATFORMS)[number]);
  if (platform >= 0) return { kind: "platform", index: platform };
  const sentiment = SENTIMENTS.indexOf(label as (typeof SENTIMENTS)[number]);
  if (sentiment >= 0) return { kind: "sentiment", index: sentiment };
  const country = COUNTRIES.findIndex((c) => c.id.toLowerCase() === label.toLowerCase() || c.name === label);
  if (country >= 0) return { kind: "country", index: country };
  return null;
}

function delta(now: number, before: number, unit: string, goodWhenUp: boolean | null, digits = 0): Delta {
  const d = now - before;
  const text = `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d).toFixed(digits)}${unit}`;
  const direction = Math.abs(d) < 10 ** -digits / 2 ? "flat" : d > 0 ? "up" : "down";
  return { text, direction, good: goodWhenUp === null ? undefined : goodWhenUp ? d >= 0 : d <= 0 };
}

const ago = (samples: Sample[], i: number, n: number) => samples[Math.max(0, i - n)];

function expectedDelta(now: number, expected: number): Delta {
  const ratio = now / Math.max(1, expected);
  if (ratio >= 2) return { text: `${ratio.toFixed(1)}× expected`, direction: "up", good: false };
  const pct = Math.round((ratio - 1) * 100);
  return { text: `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}% vs expected`, direction: pct > 0 ? "up" : pct < 0 ? "down" : "flat", good: ratio <= 1.2 ? undefined : false };
}

export default function SocialMonitoring() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<Range>("live");
  const [filter, setFilter] = useState<Filter>(null);
  const [pair, setPair] = useState<[number, number] | null>(null);
  const [dialog, setDialog] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const [sim, setSim] = useSimulation(() => createSocial(SEED), step, TICK_MS, range !== "replay");
  const reg = useRef<Registry>({});
  const base = `${mode}-${narrow}`;
  const fk = filterKey(filter);

  useTick(
    () => {
      if (cursor >= sim.samples.length - 1) setReplaying(false);
      else setCursor(cursor + 1);
    },
    250,
    range === "replay" && replaying,
  );

  const chooseRange = useCallback(
    (r: Range) => {
      setRange(r);
      if (r === "replay") {
        setCursor(Math.max(0, sim.samples.length - 61));
        setReplaying(true);
      } else setReplaying(false);
    },
    [sim.samples.length],
  );

  const register = useCallback((name: string, chart: FusionChartInstance, t: number, key: string, version: string) => {
    reg.current[name] = { chart, t, built: t, key, version };
  }, []);

  /* What the screen shows. */

  const replay = range === "replay";
  const at = replay ? Math.min(cursor, sim.samples.length - 1) : sim.samples.length - 1;
  const cur = sim.samples[at];
  const net5 = netOf(sim.samples.slice(Math.max(0, at - 4), at + 1), filter);
  const net5Before = netOf(sim.samples.slice(Math.max(0, at - 64), Math.max(1, at - 59)), filter);
  const filteredNow = filter ? pointOf(cur, filter).platforms.reduce((a, b) => a + b, 0) : cur.total;
  const sov = shareOfVoice(sim);
  const band = filter ? pointOf(cur, filter) : cur;
  const reach = useMemo(() => reach24h(sim) - sim.samples.slice(at + 1).reduce((a, s) => a + s.reach, 0), [sim, at]);
  const hourSum = (from: number, to: number) => sim.samples.slice(Math.max(0, from), Math.max(0, to)).reduce((a, s) => a + s.reach, 0);
  const reachNow = hourSum(at - 59, at + 1);
  const reachBefore = hourSum(at - 119, at - 59);
  const reachHour = reachBefore ? (reachNow / reachBefore) * 100 - 100 : 0;
  const reachPrior = 0;
  const spark = (pick: (s: Sample) => number) => sim.samples.slice(Math.max(0, at - 29), at + 1).map(pick);

  const detection = sim.detections[0];
  const dSpike = detection ? spikeOf(sim, detection.spikeId) : null;
  const target = statementTarget(sim);
  const spikeSummary: SpikeSummary | null = detection
    ? {
        cause: detection.cause,
        tone: detection.tone,
        open: detection.end === null,
        phase: detection.end !== null ? "Settled" : dSpike ? { building: "Building", peak: "At peak", easing: "Easing", over: "Settled" }[dSpike.phase] : "Building",
        start: detection.start,
        peak: detection.peak,
        ratio: detection.peak / Math.max(1, detection.expected),
        negative: detection.negative / Math.max(1, detection.mentions),
        settles: detection.end === null && dSpike && dSpike.phase !== "over" ? settlesIn(dSpike, sim.t) : null,
        end: detection.end,
      }
    : null;
  const statementSpike = sim.spikes.filter((s) => s.statementAt !== null).sort((a, b) => (b.statementAt ?? 0) - (a.statementAt ?? 0))[0];
  const crisisCause = sim.crisis ? (spikeOf(sim, sim.crisis.spikeId) ? KINDS[spikeOf(sim, sim.crisis.spikeId)!.kind].cause : "Negative surge") : null;

  const status: Status = cur.status;
  const headline =
    status === "critical"
      ? `Crisis mode: ${crisisCause}`
      : status === "watch"
        ? `Watch: volume ${cur.anomaly.toFixed(1)}× the expected band`
        : detection && detection.end === null
          ? `Spike: ${detection.cause}`
          : "Conversation in the expected range";
  const detail =
    status === "critical"
      ? `Negative share ${Math.round(negativeShare([cur], null) * 100)}%. Scheduled posts ${sim.crisis?.paused ? "paused" : "running"}`
      : status === "watch"
        ? `${fmtInt(cur.total)} mentions a minute against ${fmtInt(cur.hi)} at the top of the band`
        : `${fmtInt(cur.total)} mentions a minute across six platforms`;

  /* Panels. */

  const points = useMemo(() => streamPoints(sim, range, filter, at), [sim, range, filter, at]);
  const pulse = useMemo(() => pulsePoints(sim, filter), [sim, filter]);
  const voice = useMemo(() => voiceByPlatform(sim), [sim]);
  const tiles = useMemo(() => topicTiles(sim), [sim]);
  const flow = useMemo(() => flowData(sim, filter), [sim, filter]);
  const dots = useMemo(() => authorDots(sim), [sim]);
  const geo = useMemo(() => geoOf(sim, filter), [sim, filter]);
  const care = careRows(sim);
  const rows = useMemo(() => brandRows(sim), [sim]);
  const best = rows.slice(1).reduce((b, r, i) => (r.net > rows[b].net ? i + 1 : b), 1);
  const [ia, ib] = pair ?? [0, best];
  const emoA = emotionsOf(sim, ia);
  const emoB = emotionsOf(sim, ib);
  const owned = sim.owned;
  const fTopics = useMemo(() => {
    const live = tiles.map((x) => x.topic);
    return [...live, ...TOPICS.map((_, i) => i).filter((i) => !live.includes(i) && TOPICS[i].weight > 1.5)];
  }, [tiles]);

  const alerts: Alert[] = sim.alerts.slice(0, 12).map((a) => ({ id: String(a.id), status: a.status, time: clockLabel(a.t), title: a.title, detail: a.detail }));
  const openPosts = useCallback(
    (id: string) => {
      const a = sim.alerts.find((x) => String(x.id) === id);
      const d = a?.spikeId != null ? sim.detections.find((x) => x.spikeId === a.spikeId) : null;
      if (d) setDialog(d.id);
    },
    [sim.alerts, sim.detections],
  );
  const dialogDetection = dialog !== null ? sim.detections.find((d) => d.id === dialog) : undefined;
  const dialogPosts = useMemo(
    () => (dialogDetection ? topPosts(sim.seed, spikeOf(sim, dialogDetection.spikeId), dialogDetection.peak) : []),
    // Posts are fixed per spike, so the list does not reshuffle while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dialogDetection?.id],
  );

  /* Chart keys: a chart is redrawn when its key changes, at its own update rate. */

  const heroVersion = `${base}-${range}-${fk}`;
  const pulseVersion = `${base}-${fk}`;
  const heroKey = range === "24h" ? `${sim.buckets.length}-${sim.buckets[sim.buckets.length - 1]?.t}` : range === "replay" ? `${at}` : `${sim.t}`;
  const every = (n: number) => String(Math.floor(sim.t / n));
  const voiceKey = every(3);
  const treeKey = `${every(3)}-${filter?.kind === "topic" ? filter.index : "-"}-${mode}`;
  const flowKey = `${every(3)}-${fk}`;
  const authorsKey = every(3);
  const mapKey = `${every(3)}-${fk}-${mode}-${narrow}`;
  const radarKey = `${every(5)}-${ia}-${ib}`;
  const funnelKey = every(5);
  const dialKey = String(net5);

  useEffect(() => {
    const r = reg.current;
    // A chart can only take data once it has drawn. Rebuilt charts draw synchronously, so check the instance itself.
    const live = (name: string, version: string) => {
      const e = r[name];
      if (!e || e.version !== version) return null;
      const drawn = (e.chart as FusionChartInstance & { hasRendered?: () => boolean }).hasRendered?.();
      return drawn === false ? null : e;
    };
    const redraw = (name: string, version: string, key: string, make: () => object) => {
      const e = live(name, version);
      if (!e || e.key === key) return;
      e.chart.setChartData(make(), "json");
      e.key = key;
    };

    if (range === "live") {
      const hero = live("hero", heroVersion);
      if (hero) {
        if (sim.t - hero.built >= 10) {
          hero.chart.setChartData(liveSource(points, mode, narrow), "json");
          hero.built = sim.t;
        } else for (const s of sim.samples) if (s.t > hero.t) hero.chart.feedData(liveFeed(pointOf(s, filter), mode, narrow));
        hero.t = sim.t;
      }
    } else {
      redraw("hero", heroVersion, heroKey, () => heroSource(range, points, mode, narrow));
    }
    const pulseChart = live("pulse", pulseVersion);
    if (pulseChart) {
      for (const p of pulse) if (p.t > pulseChart.t) pulseChart.chart.feedData(pulseFeed(p, narrow));
      pulseChart.t = sim.t;
    }
    const dial = live("dial", base);
    if (dial && dial.key !== dialKey) {
      dial.chart.feedData(`&value=${net5}`);
      dial.key = dialKey;
    }
    redraw("voice", base, voiceKey, () => marimekkoSource(voice, mode, narrow));
    redraw("tree", "tree", treeKey, () => treemapSource(tiles, filter?.kind === "topic" ? filter.index : null, mode));
    redraw("flow", base, flowKey, () => sankeySource(flow, mode, narrow));
    redraw("authors", base, authorsKey, () => bubbleSource(dots, mode, narrow));
    redraw("map", "map", mapKey, () => mapSource(geo.counts, geo.hot, filter?.kind === "country" ? filter.index : null, mode));
    redraw("radar", base, radarKey, () => radarSource(radarSide(ia, emoA, mode), radarSide(ib, emoB, mode), mode));
    redraw("funnel", base, funnelKey, () => funnelSource(owned.totals, mode));
  });

  const chartEvents = useMemo<Record<string, FusionRenderProps["events"]>>(() => {
    const pickFilter = (args: unknown, prefer?: "topic") => {
      const labels = labelsOf(args);
      const found = labels.map(filterFromLabel).filter(Boolean) as NonNullable<Filter>[];
      const chosen = (prefer && found.find((f) => f.kind === prefer)) || found[0];
      if (chosen) setFilter((f) => (f && f.kind === chosen.kind && f.index === chosen.index ? null : chosen));
    };
    return {
      tree: { dataplotClick: (_e, args) => pickFilter(args, "topic") },
      flow: { dataplotClick: (_e, args) => pickFilter(args, "topic"), linkClick: (_e, args) => pickFilter(args, "topic") },
      map: { entityClick: (_e, args) => pickFilter(args) },
    };
  }, []);

  const playing = !!sim.script;
  const progress = sim.script ? Math.min(1, (sim.t - sim.script.start) / SCENARIO_MINUTES) : 0;
  const play = () => {
    setRange("live");
    setReplaying(false);
    setSim((s) => startRumour(s));
  };
  const stop = () => setSim((s) => stopRumour(s));

  const anomalyBefore = ago(sim.samples, at, 10).anomaly;
  const frtBefore = ago(sim.samples, at, 60).frt ?? 2;
  const caseMinutes = sim.crisis ? sim.t - sim.crisis.openedAt : 0;
  const mapHeight = narrow ? 220 : 330;
  const platformColors = PLATFORM_COLORS[mode];
  const sent = sentimentColors(mode);
  const brandColors = BRAND_COLORS[mode];
  const replayLabel = replay ? `${clockLabel(cur.t)}, ${sim.samples.length - 1 - at} min ago` : "";

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Board status"
        className={cn("rounded-2xl border bg-surface transition-colors", status === "critical" ? "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]" : "border-line")}
      >
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <p className="text-base font-semibold tracking-tight text-ink" aria-live="polite">
                {headline}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted">{detail}</p>
            <p className={cn("mt-1", LABEL)}>
              {BRAND} dog food, simulated, {clockLabel(replay ? cur.t : sim.t)}
              {replay ? ", replay" : ", 1 s is 1 min"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sim.crisis && (
              <span className="inline-flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink">
                <StatusBadge status={sim.crisis.paused ? "watch" : "normal"} label={sim.crisis.paused ? "Scheduled posts paused" : "Scheduled posts running"} />
                <span className="font-mono tabular-nums">Case {caseMinutes} min</span>
              </span>
            )}
            <TimeControl value={range} onChange={chooseRange} />
            <ScenarioButton playing={playing} progress={progress} duration={SCENARIO_MINUTES} onPlay={play} onStop={stop} label="Play rumour scenario" />
          </div>
        </div>
      </section>

      <KpiGrid count={7}>
        <KpiTile
          label="Mentions"
          value={fmtInt(filteredNow)}
          delta={expectedDelta(filteredNow, filter ? pointOf(cur, filter).hi / 1.2 : cur.expected)}
          spark={spark((s) => (filter ? pointOf(s, filter).platforms.reduce((a, b) => a + b, 0) : s.total))}
          status={cur.anomaly >= 3 ? "watch" : "normal"}
          note={filter ? "Filtered" : undefined}
        />
        <KpiTile label="Reach, 24 h" value={fmtCompact(reach)} delta={delta(reachHour, reachPrior, "% vs prior hour", null)} spark={spark((s) => s.reach)} note="Estimated" />
        <KpiTile
          label="Net sentiment"
          value={`${net5 > 0 ? "+" : ""}${net5}`}
          delta={delta(net5, net5Before, " pts in 1 h", true)}
          spark={spark((s) => s.net)}
          status={net5 < -30 ? "critical" : net5 < 0 ? "watch" : "normal"}
          note={filter ? "Filtered" : undefined}
        />
        <KpiTile label="Share of voice" value={`${(replay ? cur.sov : sov[0]).toFixed(1)}%`} delta={delta(cur.sov, ago(sim.samples, at, 60).sov, " pts", null, 1)} spark={spark((s) => s.sov)} note="Of five brands" />
        <KpiTile
          label="Anomaly"
          value={cur.anomaly.toFixed(1)}
          unit="× band"
          delta={delta(cur.anomaly, anomalyBefore, " in 10 min", false, 1)}
          spark={spark((s) => s.anomaly)}
          status={cur.status === "critical" ? "critical" : cur.anomaly >= 3 ? "watch" : "normal"}
        />
        <KpiTile
          label="Crisis cases"
          value={String(cur.cases)}
          spark={spark((s) => s.cases)}
          status={cur.status === "critical" ? "critical" : cur.cases > 0 ? "watch" : "normal"}
          note={sim.crisis && !replay ? `Open ${caseMinutes} min` : cur.cases ? "Spike case" : "None open"}
        />
        <KpiTile
          label="First response"
          value={cur.frt === null ? "-" : String(cur.frt)}
          unit="min"
          delta={delta(cur.frt ?? 2, frtBefore, " min in 1 h", false)}
          spark={spark((s) => s.frt ?? 2)}
          status={(cur.frt ?? 0) > 30 ? "critical" : (cur.frt ?? 0) > 15 ? "watch" : "normal"}
          note="Median"
        />
      </KpiGrid>

      <FilterBar filter={filter} topics={fTopics} onChange={setFilter} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Mention stream"
          subtitle={range === "24h" ? "Last 24 h in 15 min steps" : range === "1h" ? "Last hour, every minute" : range === "replay" ? "Replay of the last two hours" : "Live, every minute"}
          aside={
            <div className="flex gap-5">
              <Reading label="Now" value={fmtInt(filteredNow)} unit="/min" tone={cur.anomaly >= 3 ? "warn" : null} />
              <Reading label="Expected" value={`${fmtInt(band.lo)} to ${fmtInt(band.hi)}`} />
            </div>
          }
        >
          {replay && (
            <ReplayBar
              index={at}
              max={sim.samples.length - 1}
              label={replayLabel}
              playing={replaying}
              onScrub={(i) => {
                setReplaying(false);
                setCursor(i);
              }}
              onToggle={() => setReplaying((p) => !p)}
            />
          )}
          <Keys label="Mention stream key" className="mb-2">
            {PLATFORMS.map((p, i) => (
              <Key key={p} color={platformColors[i]} label={p} />
            ))}
            <Key color={mode === "dark" ? "#9098aa" : "#5a6175"} label="Expected range" line={range !== "live"} dashed square={range === "live"} />
          </Keys>
          {filter && range === "24h" && <p className="mb-2 text-xs text-muted">The 24 h view shows all mentions. The filter applies to the last two hours</p>}
          <LiveChart
            packs={range === "live" ? WIDGETS : CHARTS}
            type={range === "live" ? "realtimestackedarea" : "stackedcolumn2dline"}
            label={`Mentions per minute for ${BRAND} by platform, with the expected range and markers where spikes start. ${filterLabel(filter)}`}
            className="h-[300px] w-full sm:h-[360px]"
            version={heroVersion}
            build={() => (range === "live" ? liveSource(points, mode, narrow) : heroSource(range, points, mode, narrow))}
            onChart={(c) => register("hero", c, sim.t, heroKey, heroVersion)}
          />
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle="Newest first" bodyClassName="min-h-0">
          <div className="max-h-[420px] overflow-y-auto pr-1 lg:max-h-[470px]" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={openPosts} empty="No alerts in the last two hours" />
          </div>
        </Panel>

        <Panel className="lg:col-span-4" title="Crisis response" subtitle={sim.crisis ? "Case open" : "Ready"}>
          <ResponseBody
            crisis={sim.crisis ? { open: true, minutes: caseMinutes, paused: sim.crisis.paused, held: owned.held } : null}
            spike={spikeSummary}
            statement={statementSpike ? { at: statementSpike.statementAt!, saved: statementSpike.saved, bulk: statementSpike.bulk } : null}
            responders={sim.responders}
            extra={sim.responders > BASE_RESPONDERS}
            canPost={!!target && !replay}
            onPost={() => setSim((s) => postStatement(s))}
            onStaff={() => setSim((s) => toggleResponders(s))}
            onPosts={() => setSim((s) => togglePosts(s))}
            onTop={() => detection && setDialog(detection.id)}
          />
        </Panel>

        <Panel className="lg:col-span-4" title="Sentiment pulse" subtitle="Every minute, last 30 min" value={`${net5 > 0 ? "+" : ""}${net5}`} unit="net" tone={net5 < -30 ? "bad" : net5 < 0 ? "warn" : "ok"}>
          <Keys label="Sentiment key" className="mb-2">
            {[2, 1, 0].map((k) => (
              <Key key={k} color={sent[k]} label={SENTIMENTS[k]} />
            ))}
          </Keys>
          <div className="grid items-center gap-2 sm:grid-cols-[1fr_190px] lg:grid-cols-1">
            <LiveChart
              packs={WIDGETS}
              type="realtimestackedcolumn"
              label="Live stacked columns of positive, neutral and negative mentions per minute"
              className="h-[200px] w-full"
              version={pulseVersion}
              build={() => pulseSource(pulse, mode, narrow)}
              onChart={(c) => register("pulse", c, sim.t, "", pulseVersion)}
            />
            <div>
              <LiveChart
                packs={WIDGETS}
                type="angulargauge"
                label="Dial of net sentiment over the last five minutes, from minus 100 to plus 100"
                className="mx-auto h-[170px] w-full max-w-[260px]"
                version={base}
                build={() => dialSource(net5, mode)}
                onChart={(c) => register("dial", c, sim.t, dialKey, base)}
              />
              <p className="text-center text-xs text-muted">Net, last 5 min</p>
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Share of voice" subtitle="Last hour, every 3 min" value={`${sov[0].toFixed(1)}%`} unit={BRAND} aside={filter ? <Unfiltered /> : undefined}>
          <Keys label="Brand key" className="mb-2">
            {BRANDS.map((b, i) => (
              <Key key={b.name} color={brandColors[i]} label={`${b.name} ${sov[i].toFixed(0)}%`} />
            ))}
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="marimekko"
            label="Marimekko chart: column width is each platform's volume, segment height is each brand's share"
            className="h-[250px] w-full"
            version={base}
            build={() => marimekkoSource(voice, mode, narrow)}
            onChart={(c) => register("voice", c, sim.t, voiceKey, base)}
          />
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-5" title="Trending topics" subtitle="Last 15 min, every 3 min" aside={<span className="text-xs text-muted">Click a tile to filter</span>}>
          <p className="mb-2 text-xs text-muted">Tile size is mentions in the last 15 min</p>
          <LiveChart
            packs={TREE}
            type="treemap"
            label="Treemap of topics sized by mentions in the last 15 minutes and coloured by the change in net sentiment over the last hour. Click a tile to filter the board"
            className="h-[340px] w-full"
            version="tree"
            interactive
            events={chartEvents.tree}
            build={() => treemapSource(tiles, filter?.kind === "topic" ? filter.index : null, mode)}
            onChart={(c) => register("tree", c, sim.t, treeKey, "tree")}
          />
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-7" title="Conversation flow" subtitle="Platform to topic to sentiment, last 15 min" aside={<span className="text-xs text-muted">Click a band or node to filter</span>}>
          <LiveChart
            packs={POWER}
            type="sankey"
            label="Sankey diagram of mentions flowing from platform to topic to sentiment over the last 15 minutes. Click a node or band to filter the board"
            className="h-[340px] w-full"
            version={base}
            interactive
            events={chartEvents.flow}
            build={() => sankeySource(flow, mode, narrow)}
            onChart={(c) => register("flow", c, sim.t, flowKey, base)}
          />
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-7" title="Geography" subtitle="Last 15 min, every 3 min" aside={<span className="text-xs text-muted">Click a country to filter</span>}>
          <MapChart
            label="World map of mentions per country in the last 15 minutes, with markers on cities running well above their usual level. Click a country to filter the board"
            height={mapHeight}
            events={chartEvents.map}
            build={() => mapSource(geo.counts, geo.hot, filter?.kind === "country" ? filter.index : null, mode)}
            onReady={(c) => register("map", c, sim.t, mapKey, "map")}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted" aria-hidden="true">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              Few
              <span className="h-1.5 w-28 rounded-full" style={{ background: `linear-gradient(to right, ${mode === "dark" ? "#2e2a52" : "#e5defe"}, ${brandColors[0]})` }} />
              Most mentions in 15 min
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="size-2.5 rounded-full border border-surface" style={{ backgroundColor: toneHex("bad", mode) }} />
              Hot city, mostly negative
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="size-2.5 rounded-full border border-surface" style={{ backgroundColor: toneHex("warn", mode) }} />
              Hot city
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Hot cities">
            {geo.hot.length === 0 ? (
              <span>No hot cities right now</span>
            ) : (
              geo.hot.slice(0, 5).map((h) => (
                <span key={h.city} className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ backgroundColor: toneHex(h.negative >= 0.4 ? "bad" : "warn", mode) }} aria-hidden="true" />
                  {CITIES[h.city].name}, {Math.round(h.negative * 100)}% negative
                </span>
              ))
            )}
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-5" title="Influential authors" subtitle="Top 26 of 500 tracked, every 3 min" aside={filter ? <Unfiltered /> : undefined}>
          <Keys label="Author colour key" className="mb-2">
            <Key color={sent[2]} label="Mostly negative" />
            <Key color={sent[1]} label="Mixed" />
            <Key color={sent[0]} label="Mostly positive" />
            <li>Bubble size is mentions in the last hour</li>
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="bubble"
            label="Bubble chart of the most active authors: followers across, engagement rate up, bubble size is mentions in the last hour, colour is sentiment"
            className="h-[340px] w-full"
            version={base}
            build={() => bubbleSource(dots, mode, narrow)}
            onChart={(c) => register("authors", c, sim.t, authorsKey, base)}
          />
        </Panel>

        <Panel className="lg:col-span-4" title="Emotion profile" subtitle="Every 5 min" aside={filter ? <Unfiltered /> : undefined}>
          <div className="flex gap-3">
            <BrandSelect id="sm-brand-a" label="Brand A" value={ia} onChange={(v) => setPair([v, ib])} />
            <BrandSelect id="sm-brand-b" label="Brand B" value={ib} onChange={(v) => setPair([ia, v])} />
          </div>
          <LiveChart
            packs={POWER}
            type="radar"
            label="Radar chart of six emotions for the two chosen brands"
            className="mt-2 h-[250px] w-full"
            version={base}
            build={() => radarSource(radarSide(ia, emoA, mode), radarSide(ib, emoB, mode), mode)}
            onChart={(c) => register("radar", c, sim.t, radarKey, base)}
          />
          <CompareTable a={rows[ia]} b={rows[ib]} colors={[brandColors[ia], brandColors[ib]]} />
        </Panel>

        <Panel className="lg:col-span-4" title="Owned content funnel" subtitle="Today's posts, every 5 min" aside={filter ? <Unfiltered /> : undefined}>
          <LiveChart
            packs={WIDGETS}
            type="funnel"
            label="Funnel of today's posts from impressions to engagements to link clicks to conversions"
            className="h-[260px] w-full"
            version={base}
            build={() => funnelSource(owned.totals, mode)}
            onChart={(c) => register("funnel", c, sim.t, funnelKey, base)}
          />
          <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-surface2 px-3 py-2">
              <dt className={LABEL}>Posts out today</dt>
              <dd className="mt-0.5 text-lg font-light tabular-nums text-ink">{owned.published.length}</dd>
            </div>
            <div className="rounded-xl bg-surface2 px-3 py-2">
              <dt className={LABEL}>Held</dt>
              <dd className="mt-0.5 flex items-center gap-2 text-lg font-light tabular-nums text-ink">
                {owned.held}
                {owned.held > 0 && <StatusBadge status="watch" label="Paused" />}
              </dd>
            </div>
          </dl>
          <p className="sr-only">
            {FUNNEL_STAGES.map((s, i) => `${s} ${fmtCompact(owned.totals[i])}`).join(". ")}
          </p>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Care response SLA" subtitle="First response per channel against target, every 2 min" aside={filter ? <Unfiltered /> : undefined}>
          <ul className="flex flex-col gap-2.5" aria-label="First response per channel">
            {care.map((c) => (
              <li key={c.channel}>
                <CareHead channel={PLATFORMS[c.channel]} value={c.value} target={CARE_TARGET[c.channel]} waiting={c.waiting} status={c.status} />
                <CareBullet
                  label={`First response on ${PLATFORMS[c.channel]} ${c.value.toFixed(0)} minutes against a ${CARE_TARGET[c.channel]} minute target`}
                  value={c.value}
                  target={CARE_TARGET[c.channel]}
                  ink={mode === "dark" ? "#e8ebf2" : "#14161d"}
                  mode={mode}
                />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <PostsDialog
        open={!!dialogDetection}
        title={dialogDetection ? `Behind the spike: ${dialogDetection.cause}` : ""}
        posts={dialogPosts}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}

function heroSource(range: Range, points: ReturnType<typeof streamPoints>, mode: "dark" | "light", narrow: boolean) {
  if (range === "24h") return historySource(points, mode, narrow, narrow ? 360 : 180, "Last 24 hours, simulated");
  if (range === "1h") return historySource(points, mode, narrow, narrow ? 15 : 10, "Last hour, simulated");
  return historySource(points, mode, narrow, narrow ? 10 : 5, "Replay window, simulated");
}

function radarSide(i: number, values: number[], mode: "dark" | "light") {
  return { name: BRANDS[i].name, values, color: BRAND_COLORS[mode][i] };
}

