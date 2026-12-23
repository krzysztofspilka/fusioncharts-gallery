import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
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
  Segmented,
  StatusBar,
  useNarrow,
  useSimulation,
  useTick,
  type Alert,
  type Delta,
  type Status,
} from "@/components/dashboards/kit";
import { BRAND, BRANDS, CARE_TARGET, COUNTRIES, KINDS, PLATFORMS, SENTIMENTS, TOPICS } from "@/components/dashboards/SocialMonitoring.data";
import {
  BASE_RESPONDERS,
  clockLabel,
  createSocial,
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
  careRows,
  flowData,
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
  historySource,
  liveFeed,
  liveSource,
  marimekkoSource,
  PLATFORM_COLORS,
  pulseFeed,
  pulseSource,
  sankeySource,
  sentimentColors,
  treemapSource,
} from "@/components/dashboards/SocialMonitoring.charts";
import { CareBullet, CareHead, FilterSelect, filterLabel, Key, Keys, PostsDialog, ReplayBar, ResponseBody, type SpikeSummary, Unfiltered } from "@/components/dashboards/SocialMonitoring.parts";

const SEED = 21;
const TIME_OPTIONS: { value: Range; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "24h", label: "24 h" },
  { value: "replay", label: "Replay" },
];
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
        ? `Volume ${cur.anomaly.toFixed(1)}× the expected band`
        : detection && detection.end === null
          ? `Spike: ${detection.cause}`
          : "Mentions in the expected range";
  const detail =
    status === "critical"
      ? `${Math.round(negativeShare([cur], null) * 100)}% negative, posts ${sim.crisis?.paused ? "paused" : "running"}`
      : status === "watch"
        ? "Above the expected range for this time of day"
        : `Tracking ${BRAND} on six platforms`;

  /* Panels. */

  const points = useMemo(() => streamPoints(sim, range, filter, at), [sim, range, filter, at]);
  const pulse = useMemo(() => pulsePoints(sim, filter), [sim, filter]);
  const voice = useMemo(() => voiceByPlatform(sim), [sim]);
  const tiles = useMemo(() => topicTiles(sim), [sim]);
  const flow = useMemo(() => flowData(sim, filter), [sim, filter]);
  const care = careRows(sim);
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
    redraw("voice", base, voiceKey, () => marimekkoSource(voice, mode));
    redraw("tree", "tree", treeKey, () => treemapSource(tiles, filter?.kind === "topic" ? filter.index : null, mode));
    redraw("flow", base, flowKey, () => sankeySource(flow, mode, narrow));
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

  const caseMinutes = sim.crisis ? sim.t - sim.crisis.openedAt : 0;
  const platformColors = PLATFORM_COLORS[mode];
  const sent = sentimentColors(mode);
  const brandColors = BRAND_COLORS[mode];
  const replayLabel = replay ? `${clockLabel(cur.t)}, ${sim.samples.length - 1 - at} min ago` : "";

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        status={status}
        title={headline}
        detail={detail}
        label="Board status"
        className={status === "critical" ? "border-[#e5384c] transition-colors dark:border-[#ff5d6c]" : "transition-colors"}
      >
        <FilterSelect filter={filter} topics={fTopics} onChange={setFilter} />
        <span title="Show the last 24 h, or replay the last hour">
          <Segmented label="Time range" options={TIME_OPTIONS} value={range} onChange={chooseRange} />
        </span>
        <ScenarioButton playing={playing} progress={progress} duration={SCENARIO_MINUTES} onPlay={play} onStop={stop} />
      </StatusBar>

      <KpiGrid count={4} oneRow>
        <KpiTile
          label="Mentions a minute"
          value={fmtInt(filteredNow)}
          delta={expectedDelta(filteredNow, filter ? pointOf(cur, filter).hi / 1.2 : cur.expected)}
          spark={spark((s) => (filter ? pointOf(s, filter).platforms.reduce((a, b) => a + b, 0) : s.total))}
          status={cur.anomaly >= 3 ? "watch" : "normal"}
          note={filter ? "Filtered" : undefined}
        />
        <KpiTile
          label="Net sentiment"
          value={`${net5 > 0 ? "+" : ""}${net5}`}
          delta={delta(net5, net5Before, " pts in 1 h", true)}
          spark={spark((s) => s.net)}
          status={net5 < -30 ? "critical" : net5 < 0 ? "watch" : "normal"}
          note={filter ? "Filtered" : undefined}
        />
        <KpiTile
          label="Crisis cases"
          value={String(cur.cases)}
          spark={spark((s) => s.cases)}
          status={cur.status === "critical" ? "critical" : cur.cases > 0 ? "watch" : "normal"}
          note={sim.crisis && !replay ? `Open ${caseMinutes} min` : undefined}
        />
        <KpiTile label="Reach, 24 h" value={fmtCompact(reach)} delta={delta(reachHour, reachPrior, "% in 1 h", null)} spark={spark((s) => s.reach)} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Mention stream"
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
          <LiveChart
            packs={range === "live" ? WIDGETS : CHARTS}
            type={range === "live" ? "realtimestackedarea" : "stackedcolumn2dline"}
            label={`Mentions per minute for ${BRAND} by platform, with the expected range and markers where spikes start. ${filterLabel(filter)}`}
            className="h-[300px] w-full sm:h-[360px]"
            version={heroVersion}
            build={() => (range === "live" ? liveSource(points, mode, narrow) : heroSource(range, points, mode, narrow))}
            onChart={(c) => register("hero", c, sim.t, heroKey, heroVersion)}
          />
          <Keys label="Mention stream key" className="mt-2">
            {PLATFORMS.map((p, i) => (
              <Key key={p} color={platformColors[i]} label={p} />
            ))}
            <Key color={mode === "dark" ? "#9098aa" : "#5a6175"} label="Expected range" line={range !== "live"} dashed square={range === "live"} />
          </Keys>
          {filter && range === "24h" && <p className="mt-2 text-[13px] text-muted">The 24 h view shows all mentions. The filter applies to the last two hours</p>}
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" bodyClassName="min-h-0">
          <div className="max-h-[420px] overflow-y-auto pr-1 xl:max-h-[470px]" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={openPosts} empty="No alerts in the last two hours" />
          </div>
        </Panel>

        <Panel className="xl:col-span-4" title="Crisis response">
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

        <Panel className="xl:col-span-4" title="Sentiment pulse" subtitle="Last 30 min">
          <Keys label="Sentiment key" className="mb-2">
            {[2, 1, 0].map((k) => (
              <Key key={k} color={sent[k]} label={SENTIMENTS[k]} />
            ))}
          </Keys>
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedcolumn"
            label="Live stacked columns of positive, neutral and negative mentions per minute"
            className="h-[280px] w-full"
            version={pulseVersion}
            build={() => pulseSource(pulse, mode, narrow)}
            onChart={(c) => register("pulse", c, sim.t, "", pulseVersion)}
          />
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Care response SLA" subtitle="First response against target" aside={filter ? <Unfiltered /> : undefined}>
          <ul className="flex flex-col gap-3" aria-label="First response per channel">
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

        <Panel className="md:col-span-2 xl:col-span-7" title="Trending topics" subtitle="Last 15 min" aside={<span className="text-[13px] text-muted">Click a tile to filter</span>}>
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

        <Panel className="md:col-span-2 xl:col-span-5" title="Share of voice" subtitle="Last hour" aside={filter ? <Unfiltered /> : undefined}>
          <Keys label="Brand key" className="mb-2">
            {BRANDS.map((b, i) => (
              <Key key={b.name} color={brandColors[i]} label={`${b.name} ${sov[i].toFixed(0)}%`} />
            ))}
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="marimekko"
            label="Marimekko chart: column width is each platform's volume, segment height is each brand's share"
            className="h-[300px] w-full"
            version={base}
            build={() => marimekkoSource(voice, mode)}
            onChart={(c) => register("voice", c, sim.t, voiceKey, base)}
          />
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-12" title="Conversation flow" subtitle="Last 15 min" aside={<span className="text-[13px] text-muted">Click a band to filter</span>}>
          <LiveChart
            packs={POWER}
            type="sankey"
            label="Sankey diagram of mentions flowing from platform to topic to sentiment over the last 15 minutes. Click a node or band to filter the board"
            className="h-[340px] w-full sm:h-[380px]"
            version={base}
            interactive
            events={chartEvents.flow}
            build={() => sankeySource(flow, mode, narrow)}
            onChart={(c) => register("flow", c, sim.t, flowKey, base)}
          />
        </Panel>
      </div>

      <p className="text-[13px] text-muted">
        Simulated: {BRAND} and its rivals are fictional brands, at {clockLabel(replay ? cur.t : sim.t)}
        {replay ? " in replay" : ", where 1 s is 1 min"}.
      </p>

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
  if (range === "24h") return historySource(points, mode, narrow, narrow ? 360 : 180);
  if (range === "1h") return historySource(points, mode, narrow, narrow ? 15 : 10);
  return historySource(points, mode, narrow, narrow ? 10 : 5);
}

