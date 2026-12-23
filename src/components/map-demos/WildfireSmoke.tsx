import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  AlertRail,
  KpiGrid,
  KpiTile,
  LiveChart,
  MAP_REDRAW_GAP,
  Panel,
  scaleKey,
  scaleOf,
  Segmented,
  StatusBadge,
  TransportBar,
  useNarrow,
  usePusher,
  useScenario,
  useTick,
  useWidth,
  type Alert,
  type MapInstance,
  type MapScale,
  type Pusher,
  type Speed,
  type Status,
} from "@/components/dashboards/kit";
import { COUNTIES_BY_STATE, COUNTY_BY_KEY, compass, countyName, distKm, isDetail, stateProj, STATE_LIST, STATES, toMap, US_ALIAS, type LatLon } from "./WildfireSmoke.geo";
import { acresAt, airAt, aqiOf, AQI_CATS, catOf, FIRES, fmtAcres, fmtPeople, getModel, HERO, hourly, hourOf, PASSES, PER_HOUR, stamp, statesAt, type Model } from "./WildfireSmoke.sim";
import { aircraftAt, containmentAt, divisionsAt, evacAt, evacTotals, incidentLog, KINDS, perimeterAt, personnelAt, resourcesAt, ZONES } from "./WildfireSmoke.incident";
import {
  blankStateSource,
  containmentSource,
  growthSource,
  INCIDENT_CENTER,
  INCIDENT_KM,
  incidentSource,
  pmSource,
  populationSource,
  quietPm,
  resourcesSource,
  stateSource,
  usSource,
  type AgeFilter,
  type MapFrame,
} from "./WildfireSmoke.charts";
import {
  AircraftLayer,
  AqiKey,
  BaseMap,
  Fact,
  IncidentLegend,
  MapChart,
  MapLegend,
  Pill,
  ScaleBar,
  SELECT,
  useImageMarkerFix,
  type Plane,
} from "./WildfireSmoke.parts";

const CHART_PACKS: Pack[] = ["charts"];
const GAUGE_PACKS: Pack[] = ["widgets"];
const BAR_PACKS: Pack[] = ["overlappedbar2d"];
const TICK_MS = 250;
const SCENARIO_SECONDS = 60;
/** The scenario plays Thursday 18:00 to Friday 10:00: the overnight run, then the morning air attack. */
const SCEN_FROM = 12 * PER_HOUR;
const SCEN_TO = 28 * PER_HOUR;
/** The page opens on Thursday afternoon. */
const OPENING = 10 * PER_HOUR;
const SACRAMENTO = "CA067";
const ALL_AGES: AgeFilter = { h1: true, h6: true, h24: true };
const CA_PROJ = stateProj("CA")!;

type View = "incident" | "US" | string;

function scenarioPass(progress: number): number {
  return Math.round(SCEN_FROM + Math.min(1, Math.max(0, progress)) * (SCEN_TO - SCEN_FROM));
}

/** Where the scenario's camera is: on the incident, out on California while the smoke reaches the valley, then back for the air attack. */
const scenarioView = (progress: number): View => (progress < 0.55 ? "incident" : progress < 0.8 ? "CA" : "incident");

const signed = (n: number, f: (x: number) => string) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${f(Math.abs(n))}`;

/** A map's feed: frames pushed one at a time, and the map's scale once it is drawn. */
function useFeed() {
  const pusher = usePusher({ minGap: MAP_REDRAW_GAP });
  const scale = useRef<MapScale | null>(null);
  const chart = useRef<MapInstance | null>(null);
  const [sk, setSk] = useState("none");
  const read = useCallback(() => {
    const c = chart.current;
    if (!c || c.disposed) return;
    const next = scaleOf(c);
    if (scaleKey(next) !== scaleKey(scale.current)) {
      scale.current = next;
      setSk(scaleKey(next));
    }
  }, []);
  const attach = useCallback(
    (c: MapInstance) => {
      if (chart.current !== c) {
        chart.current = c;
        c.addEventListener?.("renderComplete", () => setTimeout(() => chart.current === c && read(), 0));
        c.addEventListener?.("resized", () => setTimeout(() => chart.current === c && read(), 0));
      }
      pusher.attach(c);
      scale.current = null;
      read();
    },
    [pusher, read],
  );
  return { pusher, scale, chart, sk, attach };
}

function holdEvents(pusher: Pusher) {
  const on = () => pusher.hold(true);
  const off = () => pusher.hold(false);
  return { entityRollOver: on, entityRollOut: off, markerRollOver: on, markerRollOut: off };
}

function firstArg(args: unknown): string {
  const a = args as { id?: string; originalId?: string } | undefined;
  return String(a?.originalId ?? a?.id ?? "");
}

export default function WildfireSmoke() {
  const [model, setModel] = useState<Model | null>(null);
  useEffect(() => {
    // A fifth of a second of work: let the page paint first.
    const id = setTimeout(() => setModel(getModel()), 30);
    return () => clearTimeout(id);
  }, []);
  if (!model) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="h-[560px] animate-pulse rounded-2xl bg-surface2" />
        <div className="h-14 animate-pulse rounded-2xl bg-surface2" />
      </div>
    );
  }
  return <Dashboard m={model} />;
}

function Dashboard({ m }: { m: Model }) {
  const { mode } = useTheme();
  const narrow = useNarrow();

  /* Time: the transport's own position, or the scenario's while it runs. */
  const [pos, setPos] = useState(OPENING);
  const exact = useRef(OPENING);
  // Plays on arrival unless the reader prefers reduced motion. The dashboard only renders in the browser.
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [speed, setSpeed] = useState<Speed>(10);
  const scenario = useScenario(SCENARIO_SECONDS, TICK_MS);
  const pass = scenario.playing ? scenarioPass(scenario.progress) : pos;
  const h = hourOf(pass);

  const jump = useCallback((p: number) => {
    const v = Math.max(0, Math.min(PASSES, Math.round(p)));
    exact.current = v;
    setPos(v);
  }, []);

  useTick(
    () => {
      // 1× is one simulated minute a second: a satellite pass every ten seconds.
      const next = Math.min(PASSES, exact.current + (speed * (TICK_MS / 1000)) / 10);
      exact.current = next;
      const p = Math.floor(next);
      setPos((x) => (x === p ? x : p));
      if (next >= PASSES) setPlaying(false);
    },
    TICK_MS,
    playing && !scenario.playing,
  );

  /* Views: the incident, California, the US or any other state. */
  const [view, setView] = useState<View>("incident");
  const [fire, setFire] = useState(HERO);
  const [county, setCounty] = useState<string | null>(SACRAMENTO);
  const [quiet, setQuiet] = useState<Record<string, { id: string; label: string }[]>>({});
  const [visited, setVisited] = useState<string[]>([]);
  const [ages, setAges] = useState<AgeFilter>(ALL_AGES);

  const open = useCallback(
    (next: View) => {
      if (next !== "incident" && next !== "US" && !STATES[next]) return;
      setView(next);
      if (next !== "incident" && next !== "US") {
        // Visited state maps stay mounted and hidden: disposing a map just after a pointer leaves it throws.
        setVisited((v) => (v.includes(next) ? v : [...v.slice(-3), next]));
        if (!county || !county.startsWith(next)) {
          const w = isDetail(next) ? statesAt(m, hourOf(pass))[next].worst : null;
          setCounty(w ? `${next}${w.county.id}` : null);
        }
      }
    },
    [county, m, pass],
  );

  /* Scenario: on the incident overnight, out to California as smoke reaches the valley, back for the morning air attack. */
  const lastScenView = useRef<View | null>(null);
  const runScenario = () => {
    setPlaying(false);
    setView("incident");
    setFire(HERO);
    setCounty(SACRAMENTO);
    lastScenView.current = "incident";
    scenario.play();
  };
  useTick(
    () => {
      if (scenario.done) {
        // Finished: hand back to normal running from Friday morning.
        scenario.stop();
        jump(SCEN_TO);
        setPlaying(true);
        return;
      }
      const want = scenarioView(scenario.progress);
      if (want !== lastScenView.current) {
        lastScenView.current = want;
        if (want === "CA") {
          setVisited((v) => (v.includes("CA") ? v : [...v.slice(-3), "CA"]));
          setCounty(SACRAMENTO);
        }
        setView(want);
      }
    },
    TICK_MS,
    scenario.playing || scenario.done,
  );

  const stopScenario = () => {
    scenario.stop();
    jump(pass);
  };
  const onPlayPause = () => {
    if (scenario.playing) {
      stopScenario();
      setPlaying(false);
      return;
    }
    if (!playing && pos >= PASSES) jump(0);
    setPlaying((p) => !p);
  };
  const onScrub = (v: number) => {
    if (scenario.playing) scenario.stop();
    jump(v);
  };
  const onSpeed = (s: Speed) => {
    setSpeed(s);
    if (scenario.playing) {
      stopScenario();
      setPlaying(true);
    }
  };

  /* Map box. */
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const mapH = width ? (narrow ? Math.max(260, Math.round(width * 0.78)) : Math.max(320, Math.min(660, Math.round(width * 0.56)))) : 0;
  const stateCode = view !== "incident" && view !== "US" ? view : null;
  const state = stateCode ? STATES[stateCode] : null;

  const us = useFeed();
  const st = useFeed();
  // One California map serves both the incident view and California's county view: a second instance of
  // the same map definition draws its county labels at NaN on its first render.
  const inc = useFeed();
  const caView = view === "CA" ? "CA" : "incident";
  const placeImages = useImageMarkerFix(boxRef);
  const stateCharts = useRef<Record<string, MapInstance>>({});

  // The incident map: California drawn large enough for the fire to fill the box, then cropped to it.
  const winUnits = (INCIDENT_KM / (111.2 * Math.cos(INCIDENT_CENTER[0] * (Math.PI / 180)))) * CA_PROJ.kx;
  const S = width ? Math.max(2, Math.round((width / winUnits) * 4) / 4) : 0;
  const incW = Math.round(CA_PROJ.w * S);
  const incH = Math.round(CA_PROJ.h * S);
  const seen = inc.scale.current;
  const incScale: MapScale = seen && Math.abs(seen.s - S) / S < 0.2 ? seen : { s: S, tx: 0, ty: 0 };
  const centerUnits = toMap(CA_PROJ, INCIDENT_CENTER[0], INCIDENT_CENTER[1]);
  const incLeft = Math.round(width / 2 - (incScale.tx + incScale.s * centerUnits.x));
  const incTop = Math.round(mapH / 2 - (incScale.ty + incScale.s * centerUnits.y));

  const frame = (scale: MapScale | null, v: View = view): MapFrame => ({ m, view: v, pass, mode, narrow, ages, scale, fire, county, quiet: stateCode ? (quiet[stateCode] ?? null) : null });
  const latestFrame = useRef(frame);
  useEffect(() => {
    latestFrame.current = frame;
  });
  const agesKey = `${+ages.h1}${+ages.h6}${+ages.h24}`;
  const usKey = `US|${pass}|${mode}|${narrow}|${agesKey}|${fire}|${us.sk}`;
  const stKey = `${view}|${pass}|${mode}|${narrow}|${agesKey}|${fire}|${county}|${st.sk}|${stateCode ? (quiet[stateCode]?.length ?? -1) : -1}`;
  const incKey = `${caView}|${pass}|${mode}|${narrow}|${agesKey}|${inc.sk}|${S}|${caView === "CA" ? county : ""}|${fire}`;
  /** The California map's frame for the view it is showing. Read through a ref, so callbacks always build from the latest state. */
  const caSourceRef = useRef((v: "CA" | "incident") => {
    const sc = inc.scale.current;
    return v === "CA" ? stateSource({ ...latestFrame.current(sc, "CA"), quiet: null }) : incidentSource({ ...latestFrame.current(sc), view: "incident" }, S);
  });
  useEffect(() => {
    caSourceRef.current = (v) => {
      const sc = inc.scale.current;
      return v === "CA" ? stateSource({ ...latestFrame.current(sc, "CA"), quiet: null }) : incidentSource({ ...latestFrame.current(sc), view: "incident" }, S);
    };
  });

  useEffect(() => {
    if (view !== "US") return;
    us.pusher.push(usKey, () => placeImages("us", usSource({ ...latestFrame.current(us.scale.current), view: "US" }), us.scale.current?.s));
  }, [usKey, view, us.pusher, us.scale, placeImages]);

  useEffect(() => {
    if (!stateCode || stateCode === "CA") return;
    if (!isDetail(stateCode) && !quiet[stateCode]) return;
    // Point the feed at this state's map, which may have been drawn on an earlier visit.
    const c = stateCharts.current[stateCode];
    if (c && st.chart.current !== c) st.attach(c);
    st.pusher.push(stKey, () => placeImages(`state-${stateCode}`, stateSource(latestFrame.current(st.scale.current)), st.scale.current?.s));
  }, [stKey, stateCode, quiet, st, placeImages]);

  useEffect(() => {
    if (view !== "incident" && view !== "CA") return;
    inc.pusher.push(incKey, () => placeImages("incident", caSourceRef.current(caView), inc.scale.current?.s));
  }, [incKey, view, caView, inc.pusher, inc.scale, placeImages]);

  const onUsReady = useCallback(
    (chart: MapInstance) => {
      us.attach(chart);
      us.pusher.push(`first|${Math.random()}`, () => placeImages("us", usSource({ ...latestFrame.current(us.scale.current), view: "US" }), us.scale.current?.s));
    },
    [us, placeImages],
  );
  const onIncReady = useCallback(
    (chart: MapInstance) => {
      inc.attach(chart);
      const v = latestFrame.current(null).view === "CA" ? "CA" : "incident";
      inc.pusher.push(`first|${Math.random()}`, () => placeImages("incident", caSourceRef.current(v), inc.scale.current?.s));
    },
    [inc, placeImages],
  );
  const onStateReady = useCallback(
    (code: string, chart: MapInstance) => {
      stateCharts.current[code] = chart;
      if (latestFrame.current(null).view !== code) return;
      st.attach(chart);
      if (isDetail(code)) {
        st.pusher.push(`first|${Math.random()}`, () => placeImages(`state-${code}`, stateSource(latestFrame.current(st.scale.current)), st.scale.current?.s));
        return;
      }
      const seen = new Set<string>();
      const list = (chart.getEntityList?.() ?? [])
        .map((e) => ({ id: String(e.originalId ?? e.id), label: String(e.label ?? e.id) }))
        .filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)))
        .sort((a, b) => a.label.localeCompare(b.label));
      setQuiet((q) => ({ ...q, [code]: list }));
    },
    [st, placeImages],
  );

  const handlers = useRef({ open, view });
  useEffect(() => {
    handlers.current = { open, view };
  });
  const usEvents = useMemo(
    () => ({
      ...holdEvents(us.pusher),
      entityClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args).toUpperCase();
        if (STATES[id]) handlers.current.open(id);
      },
      markerClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args).toLowerCase();
        if (!id.startsWith("d")) return;
        const f = Number(id.slice(1, id.indexOf("x")));
        setFire(f);
        handlers.current.open(f === HERO ? "incident" : FIRES[f].state);
      },
    }),
    [us.pusher],
  );
  const stEvents = useMemo(
    () => ({
      ...holdEvents(st.pusher),
      entityClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args);
        if (id) setCounty(`${handlers.current.view}${id}`);
      },
      markerClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args).toLowerCase();
        if (id.startsWith("d") && Number(id.slice(1, id.indexOf("x"))) === HERO) handlers.current.open("incident");
      },
    }),
    [st.pusher],
  );
  const incEvents = useMemo(
    () => ({
      ...holdEvents(inc.pusher),
      entityClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args);
        if (id) setCounty(`CA${id}`);
      },
      markerClick: (_e: unknown, args?: unknown) => {
        const id = firstArg(args).toLowerCase();
        if (handlers.current.view === "CA" && id.startsWith("d") && Number(id.slice(1, id.indexOf("x"))) === HERO) handlers.current.open("incident");
      },
    }),
    [inc.pusher],
  );

  /* Aircraft over the incident, eased between ticks on their own clock subscription. */
  const progressRef = useRef<number | null>(null);
  useEffect(() => {
    progressRef.current = scenario.playing ? scenario.progress : null;
  });
  const hoursNow = useCallback(() => {
    const p = progressRef.current;
    return p === null ? exact.current / PER_HOUR : (SCEN_FROM + p * (SCEN_TO - SCEN_FROM)) / PER_HOUR;
  }, []);
  const toBox = useCallback(
    (at: LatLon) => {
      const u = toMap(CA_PROJ, at[0], at[1]);
      return { x: incLeft + incScale.tx + incScale.s * u.x, y: incTop + incScale.ty + incScale.s * u.y };
    },
    [incLeft, incTop, incScale.tx, incScale.ty, incScale.s],
  );

  /* Numbers for the incident. */
  const acres = acresAt(m, HERO, pass);
  const acres6 = acresAt(m, HERO, pass - 6 * PER_HOUR);
  const contain = containmentAt(m, pass);
  const contain6 = containmentAt(m, pass - 6 * PER_HOUR);
  const evac = evacTotals(m, pass);
  const evacNow = evacAt(m, pass);
  const personnel = personnelAt(pass);
  const personnel6 = personnelAt(pass - 6 * PER_HOUR);
  const resources = useMemo(() => resourcesAt(pass), [pass]);
  const units = resources.reduce((s, r) => s + r.assigned, 0);
  const unitsReq = resources.reduce((s, r) => s + r.requested, 0);
  const acreSpark = useMemo(() => Array.from({ length: 13 }, (_, i) => acresAt(m, HERO, pass - (12 - i) * 2 * PER_HOUR)), [m, pass]);
  const containSpark = useMemo(() => Array.from({ length: 13 }, (_, i) => containmentAt(m, pass - (12 - i) * 2 * PER_HOUR).pct), [m, pass]);
  const divisions = useMemo(() => divisionsAt(m, pass), [m, pass]);
  const per = perimeterAt(m, pass);
  const ahead = ZONES.map((z, i) => ({ z, i, d: distKm(per.head, z.at) }))
    .filter(({ z, i }) => {
      if (evacNow[i] === 0 && distKm(per.head, z.at) > 30) return false;
      const dy = z.at[0] - per.head[0];
      const dx = (z.at[1] - per.head[1]) * Math.cos(per.head[0] * (Math.PI / 180));
      const b = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
      return Math.abs(((b - per.heading + 540) % 360) - 180) < 45;
    })
    .sort((a, b) => a.d - b.d)[0];
  const growth = acres - acres6;
  const containStatus: Status = contain.pct < 25 ? "critical" : contain.pct < 60 ? "watch" : "normal";

  const title = `${FIRES[HERO].name}: ${fmtAcres(acres)} acres, ${contain.pct}% contained`;
  const detail = `The head is running ${compass(per.heading)}${ahead ? ` toward ${ahead.z.name}, ${Math.round(ahead.d)} km away` : ""}. ${evac.order ? `${evac.order.toLocaleString("en-US")} residents are under evacuation orders.` : "No evacuation orders yet."}`;

  /* Linked charts. */
  const chartVersion = `${mode}-${narrow}`;
  const growthRows = useMemo(() => hourly(m, HERO, pass).map((r) => ({ h: r.h, count: r.count, acres: acresAt(m, HERO, Math.min(pass, (r.h + 1) * PER_HOUR)) })), [m, pass]);
  const resRows = useMemo(() => resources.map((r) => ({ name: KINDS.find((k) => k.key === r.kind)!.name, requested: r.requested, assigned: r.assigned })), [resources]);
  const place = stateCode ?? "CA";
  const popRows = useMemo(() => [h, h - 6, h - 12, h - 24].map((hour) => statesAt(m, hour)[place].people), [m, place, h]);
  const countyRec = county ? COUNTY_BY_KEY[county] : undefined;
  const quietList = stateCode ? quiet[stateCode] : undefined;
  const quietCounty = county && !countyRec && quietList && stateCode ? quietList.find((q) => `${stateCode}${q.id}` === county) : undefined;
  const pmRows = useMemo(() => {
    const out: { h: number; pm: number }[] = [];
    for (let k = h - 23; k <= h; k++) {
      if (countyRec) out.push({ h: k, pm: airAt(m, k).pm[countyRec.i] });
      else if (quietCounty && stateCode) out.push({ h: k, pm: quietPm(stateCode, quietCounty.id, k) });
    }
    return out;
  }, [m, h, countyRec, quietCounty, stateCode]);

  const rows = useRef({ growthRows, resRows, popRows, pmRows, pct: contain.pct });
  useEffect(() => {
    rows.current = { growthRows, resRows, popRows, pmRows, pct: contain.pct };
  });
  const growthPusher = usePusher();
  const resPusher = usePusher();
  const gaugePusher = usePusher();
  const popPusher = usePusher();
  const pmPusher = usePusher();
  const growthKey = `${chartVersion}|${pass}`;
  const resKey = `${chartVersion}|${resRows.map((r) => `${r.requested}:${r.assigned}`).join(",")}`;
  const gaugeKey = `${mode}|${contain.pct}`;
  const popKey = `${chartVersion}|${place}|${h}`;
  const pmKey = `${chartVersion}|${county}|${h}|${pmRows.length}`;
  useEffect(() => growthPusher.push(growthKey, () => growthSource(rows.current.growthRows, mode, narrow)), [growthKey, growthPusher, mode, narrow]);
  useEffect(() => resPusher.push(resKey, () => resourcesSource(rows.current.resRows, mode, narrow)), [resKey, resPusher, mode, narrow]);
  useEffect(() => gaugePusher.push(gaugeKey, () => containmentSource(rows.current.pct, mode)), [gaugeKey, gaugePusher, mode]);
  useEffect(() => popPusher.push(popKey, () => populationSource(rows.current.popRows, mode)), [popKey, popPusher, mode]);
  useEffect(() => {
    if (rows.current.pmRows.length) pmPusher.push(pmKey, () => pmSource(rows.current.pmRows, mode, narrow));
  }, [pmKey, pmPusher, mode, narrow]);

  const curPm = pmRows.length ? pmRows[pmRows.length - 1].pm : 0;
  const curAqi = aqiOf(curPm);
  const curCat = catOf(curAqi);
  const curStatus: Status = curCat >= 3 ? "critical" : curCat === 2 ? "watch" : "normal";
  const countyLabel = countyRec ? countyName(countyRec.name, countyRec.state) : quietCounty && stateCode ? countyName(quietCounty.label, stateCode) : "No county selected";
  const countyOptions = useMemo(() => {
    const code = stateCode ?? (county ? county.slice(0, 2) : "CA");
    if (isDetail(code)) return COUNTIES_BY_STATE[code].map((c) => ({ key: c.key, label: countyName(c.name) })).sort((a, b) => a.label.localeCompare(b.label));
    return (quiet[code] ?? []).map((q) => ({ key: `${code}${q.id}`, label: countyName(q.label) }));
  }, [stateCode, county, quiet]);
  const placeName = STATES[place].name;
  const placeBad = popRows[0][3] + popRows[0][4] + popRows[0][5];

  /* The incident log: evacuations, orders, air operations and containment, with counties whose air turns Unhealthy. */
  const log = useMemo(() => {
    const fireLog = incidentLog(m)
      .filter((e) => e.pass <= pass && e.pass > pass - 24 * PER_HOUR)
      .map((e) => ({ pass: e.pass, level: e.level, title: e.title, detail: e.detail, county: undefined as string | undefined }));
    const air = m.events
      .filter((e) => e.kind === "worse" && e.level === 2 && e.h * PER_HOUR <= pass && e.h * PER_HOUR > pass - 24 * PER_HOUR)
      .map((e) => ({ pass: e.h * PER_HOUR, level: e.level, title: e.title, detail: e.detail, county: e.county }));
    return [...fireLog, ...air].sort((a, b) => a.pass - b.pass).slice(-5).reverse();
  }, [m, pass]);
  const alerts: Alert[] = log.map((e, i) => ({
    id: `${e.pass}-${i}`,
    status: (e.level === 2 ? "critical" : e.level === 1 ? "watch" : "normal") as Status,
    time: stamp(e.pass).replace(/^\w+ \d+ Aug, /, "").replace(" PDT", ""),
    title: e.title,
    detail: e.detail,
  }));
  const onAlert = (id: string) => {
    const e = log[alerts.findIndex((a) => a.id === id)];
    if (!e) return;
    if (e.county) {
      const c = COUNTY_BY_KEY[e.county];
      if (c) {
        open(c.state);
        setCounty(c.key);
      }
    } else {
      open("incident");
    }
  };

  const isPlaying = scenario.playing || playing;
  const segValue = view === "incident" ? "incident" : view === "CA" ? "CA" : view === "US" ? "US" : "other";

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={view === "incident" ? `${FIRES[HERO].name}, incident map` : state ? `${state.name}, county by county` : "United States"}
        subtitle={
          view === "incident"
            ? "Lake and Colusa counties, California"
            : state
              ? state.code === "CA"
                ? "Air quality by county, with the fire and its evacuation zones"
                : isDetail(state.code)
                  ? "Air quality by county. Click a county for its hourly PM2.5"
                  : "No fires or smoke in this state right now"
              : "Active fires, and people in Unhealthy air or worse by state"
        }
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<string>
              label="Map view"
              value={segValue}
              onChange={(v) => v !== "other" && open(v)}
              options={[
                { value: "incident", label: "Incident" },
                { value: "CA", label: "California" },
                { value: "US", label: "United States" },
              ]}
            />
            <label className="inline-flex items-center gap-2">
              <span className="sr-only">Open a state</span>
              <select className={SELECT} value={stateCode ?? ""} onChange={(e) => e.target.value && open(e.target.value)}>
                <option value="">Any state</option>
                {STATE_LIST.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        }
      >
        <div ref={boxRef} className="wildfire-map relative w-full overflow-hidden rounded-xl" style={{ height: mapH || 320 }}>
          {/* Smoke, fire layers, labels and wind arrows sit above the map: let the pointer through to counties, flames and units. The California map's canvas is clear, so the base map shows through it. */}
          <style>{`.wildfire-map g[class$="-wfsmoke"],.wildfire-map image[*|href*="rotate("]{pointer-events:none}.wildfire-map [data-map=incident] .fc-canvas{background-color:transparent}`}</style>
          {/* Real geography under the incident map, drawn once per size and theme: the map above it is clear. */}
          {mapH > 0 && S > 0 && <BaseMap mode={mode} narrow={narrow} width={width} height={mapH} ox={incLeft + incScale.tx} oy={incTop + incScale.ty} s={incScale.s} hidden={view !== "incident"} />}
          {mapH > 0 && (
            <div data-map="us" className={cn("absolute inset-0", view !== "US" && "invisible")} aria-hidden={view !== "US" ? true : undefined}>
              <MapChart
                alias={US_ALIAS}
                label="Map of the United States. States are shaded by people breathing Unhealthy air or worse. Flames mark active fires."
                height={mapH}
                build={() => usSource({ ...latestFrame.current(null), view: "US" })}
                onReady={onUsReady}
                events={usEvents}
              />
            </div>
          )}
          {mapH > 0 && S > 0 && (
            <div
              data-map="incident"
              className={cn("absolute", view !== "incident" && view !== "CA" && "invisible", view === "CA" && "bg-surface")}
              style={view === "CA" ? { left: 0, top: 0, width, height: mapH } : { left: incLeft, top: incTop, width: incW, height: incH }}
              aria-hidden={view !== "incident" && view !== "CA" ? true : undefined}
            >
              <MapChart
                alias="california"
                label={
                  view === "CA"
                    ? "Map of California by county, coloured by air quality index category, with the fire and its evacuation zones"
                    : `Incident map of the ${FIRES[HERO].name}. The perimeter shows completed line and uncontrolled edge, with divisions, evacuation zones and units on the fire.`
                }
                height={view === "CA" ? mapH : incH}
                width={view === "CA" ? width : incW}
                build={() => caSourceRef.current(latestFrame.current(null).view === "CA" ? "CA" : "incident")}
                onReady={onIncReady}
                events={incEvents}
              />
            </div>
          )}
          {mapH > 0 &&
            visited
              .filter((code) => code !== "CA")
              .map((code) => (
              <div key={code} data-map={`state-${code}`} className={cn("absolute inset-0 bg-surface", view !== code && "invisible")} aria-hidden={view !== code ? true : undefined}>
                <MapChart
                  alias={STATES[code].alias}
                  label={`Map of ${STATES[code].name} by county, coloured by air quality index category`}
                  height={mapH}
                  // Modelled states draw their full frame first: a blank first draw puts the county labels at NaN.
                  build={() => (isDetail(code) ? stateSource({ ...latestFrame.current(null), view: code }) : blankStateSource(mode, narrow))}
                  onReady={(c) => onStateReady(code, c)}
                  events={stEvents}
                />
              </div>
            ))}
          {view === "incident" && S > 0 && <ScaleBar mode={mode} narrow={narrow} pxPerKm={(incScale.s * CA_PROJ.kx) / (111.32 * Math.cos(INCIDENT_CENTER[0] * (Math.PI / 180)))} />}
          {view === "incident" && <Aircraft m={m} hoursNow={hoursNow} toBox={toBox} mode={mode} narrow={narrow} playing={isPlaying} />}
        </div>
        {view === "incident" ? (
          <IncidentLegend mode={mode} narrow={narrow} />
        ) : (
          <MapLegend mode={mode} state={!!state} modelled={view === "US" || (!!state && isDetail(state.code))} ages={ages} onAges={setAges} />
        )}
      </Panel>

      <section aria-label="Situation" className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
            {title}
          </p>
          <p className="text-sm text-muted">{detail}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Pill>Simulated</Pill>
          <Pill>Fictional fire</Pill>
        </div>
      </section>

      <TransportBar
        playing={isPlaying}
        onPlayPause={onPlayPause}
        speed={speed}
        onSpeed={onSpeed}
        position={pass}
        max={PASSES}
        onScrub={onScrub}
        stamp={stamp(pass)}
        scenario={{ playing: scenario.playing, progress: scenario.progress, duration: SCENARIO_SECONDS, onPlay: runScenario, onStop: stopScenario, label: "Run overnight scenario" }}
      />

      <KpiGrid count={6} className="xl:grid-cols-3">
        <KpiTile
          label="Fire size"
          value={fmtAcres(acres)}
          unit="acres"
          delta={{ text: `${signed(growth, fmtAcres)} in 6 h`, direction: growth > 50 ? "up" : "flat", good: false }}
          spark={acreSpark}
          status={growth > 8000 ? "critical" : growth > 2500 ? "watch" : undefined}
        />
        <KpiTile
          label="Containment"
          value={`${contain.pct}%`}
          delta={{ text: `${signed(contain.pct - contain6.pct, (x) => `${x} pts`)} in 6 h`, direction: contain.pct > contain6.pct ? "up" : contain.pct < contain6.pct ? "down" : "flat", good: contain.pct > contain6.pct }}
          spark={containSpark}
          status={containStatus === "normal" ? undefined : containStatus}
          note={`${Math.round(contain.line)} of ${Math.round(contain.perimeter)} km lined`}
        />
        <KpiTile
          label="Evacuation orders"
          value={evac.order.toLocaleString("en-US")}
          unit="residents"
          status={evac.order > 0 ? "critical" : evac.warning > 0 ? "watch" : undefined}
          note={`${evac.warning.toLocaleString("en-US")} more under warnings`}
        />
        <KpiTile label="Structures threatened" value={evac.structures.toLocaleString("en-US")} note="In zones under orders or warnings" />
        <KpiTile
          label="Personnel assigned"
          value={personnel.toLocaleString("en-US")}
          delta={{ text: `${signed(personnel - personnel6, (x) => x.toLocaleString("en-US"))} in 6 h`, direction: personnel > personnel6 ? "up" : "flat", good: true }}
        />
        <KpiTile label="Resources filled" value={`${Math.round((units / Math.max(1, unitsReq)) * 100)}%`} note={`${units} of ${unitsReq} units on scene`} status={units < unitsReq * 0.75 ? "watch" : undefined} />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title="Containment" subtitle="Completed line, by division" value={`${contain.pct}%`} tone={contain.pct < 25 ? "bad" : contain.pct < 60 ? "warn" : "ok"}>
          <LiveChart
            packs={GAUGE_PACKS}
            type="angulargauge"
            label={`Angular gauge of containment, ${contain.pct}%`}
            className="mx-auto h-[210px] w-full max-w-[300px]"
            version={mode}
            build={() => containmentSource(rows.current.pct, mode)}
            onReady={(c: FusionChartInstance) => gaugePusher.attach(c as MapInstance)}
          />
          <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label="Divisions">
            {divisions.map((d) => {
              const status: Status = d.done >= 0.95 ? "normal" : d.done > 0.05 ? "watch" : "critical";
              return (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg bg-surface2/60 px-2.5 py-1.5 text-xs">
                  <span className="font-semibold text-ink">Div {d.id}</span>
                  <span className="truncate text-muted">{d.crews + d.engines + d.dozers} units</span>
                  <StatusBadge status={status} label={d.done >= 0.95 ? "Lined" : d.done > 0.05 ? `${Math.round(d.done * 100)}% lined` : d.head ? "Head, open" : "Open"} />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="lg:col-span-7" title="Resources, requested and assigned" subtitle="Units on scene against the incident commander's orders" value={`${units}`} unit={`of ${unitsReq}`}>
          <LiveChart
            packs={BAR_PACKS}
            type="overlappedbar2d"
            label="Overlapped bar chart of resources requested and assigned, by kind"
            className="h-[300px] w-full"
            version={chartVersion}
            build={() => resourcesSource(rows.current.resRows, mode, narrow)}
            onReady={(c: FusionChartInstance) => resPusher.attach(c as MapInstance)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <li className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: mode === "dark" ? "#4a4f60" : "#cfd4de" }} aria-hidden="true" />
              Requested
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: mode === "dark" ? "#5b8def" : "#3b63c9" }} aria-hidden="true" />
              Assigned
            </li>
          </ul>
        </Panel>

        <Panel className="lg:col-span-7" title="Fire growth" subtitle="Acres burned and satellite detections per hour, last 24 h">
          <dl className="mb-2 grid grid-cols-3 gap-3">
            <Fact label="Perimeter" value={`${Math.round(per.km)} km`} />
            <Fact label="Head spread" value={compass(per.heading)} />
            <Fact label="Zones under order" value={String(evacNow.filter((s) => s === 2).length)} note={`of ${ZONES.length}`} />
          </dl>
          <LiveChart
            packs={CHART_PACKS}
            type="mscombidy2d"
            label="Column chart of fire detections per hour over the last 24 hours, with a line for fire size in acres"
            className="h-[240px] w-full"
            version={chartVersion}
            build={() => growthSource(rows.current.growthRows, mode, narrow)}
            onReady={(c: FusionChartInstance) => growthPusher.attach(c as MapInstance)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <li className="inline-flex items-center gap-1.5">
              <span className="h-3 w-2 rounded-sm" style={{ backgroundColor: mode === "dark" ? "#ff8a3d" : "#e8590c" }} aria-hidden="true" />
              Detections per hour
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: mode === "dark" ? "#e8ebf2" : "#14161d" }} aria-hidden="true" />
              Fire size, acres
            </li>
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Incident log" subtitle="Last 24 h, newest first">
          <AlertRail alerts={alerts} empty="Nothing logged in the last 24 hours" onSelect={onAlert} />
        </Panel>

        <Panel
          className="lg:col-span-7"
          title={`Smoke downwind: PM2.5, ${countyLabel}`}
          subtitle="Hourly fine particles, µg/m³, over the AQI bands"
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {pmRows.length > 0 && <StatusBadge status={curStatus} label={`AQI ${curAqi}, ${AQI_CATS[curCat].name}`} />}
              {countyOptions.length > 0 && (
                <label className="inline-flex items-center gap-2">
                  <span className="sr-only">Choose a county</span>
                  <select className={SELECT} value={county ?? ""} onChange={(e) => setCounty(e.target.value)}>
                    {!countyOptions.some((o) => o.key === county) && <option value={county ?? ""}>Choose a county</option>}
                    {countyOptions.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          }
        >
          {pmRows.length > 0 ? (
            <LiveChart
              packs={CHART_PACKS}
              type="msline"
              label={`Line chart of hourly PM2.5 in ${countyLabel} over the last 24 hours, drawn over the air quality index bands`}
              className="h-[240px] w-full sm:h-[280px]"
              version={chartVersion}
              build={() => pmSource(rows.current.pmRows, mode, narrow)}
              onReady={(c: FusionChartInstance) => pmPusher.attach(c as MapInstance)}
            />
          ) : (
            <p className="grid h-[240px] place-items-center text-sm text-muted sm:h-[280px]">Click a county on the map to see its hourly PM2.5</p>
          )}
        </Panel>

        <Panel className="lg:col-span-5" title={`Air quality by population, ${placeName}`} subtitle="Share of people in each AQI category" value={fmtPeople(placeBad)} unit="unhealthy">
          <LiveChart
            packs={CHART_PACKS}
            type="stackedbar2d"
            label={`Stacked bar chart of the share of people in ${placeName} in each air quality category, now and at three earlier times`}
            className="h-[230px] w-full"
            version={chartVersion}
            build={() => populationSource(rows.current.popRows, mode)}
            onReady={(c: FusionChartInstance) => popPusher.attach(c as MapInstance)}
          />
          <AqiKey mode={mode} />
        </Panel>
      </div>
    </div>
  );
}

/** Helicopters and air tankers on the incident, moved on the shared clock and eased with a CSS transition. */
function Aircraft({ m, hoursNow, toBox, mode, narrow, playing }: { m: Model; hoursNow: () => number; toBox: (at: LatLon) => { x: number; y: number }; mode: "dark" | "light"; narrow: boolean; playing: boolean }) {
  const [t, setT] = useState(hoursNow);
  useTick(() => setT(hoursNow()), TICK_MS, playing);
  // Paused, the aircraft sit at the scrubbed moment.
  const now = playing ? t : hoursNow();
  const planes: Plane[] = aircraftAt(m, now).map((a) => {
    const q = toBox(a.at);
    return { id: a.id, kind: a.kind, x: q.x, y: q.y, heading: a.heading, doing: a.doing };
  });
  return <AircraftLayer planes={planes} mode={mode} eased={playing} size={narrow ? 12 : 16} />;
}
