"use client";

import { useLive } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { buildFrame, clampSpec, emptyFrame, paletteOf, PALETTES, PATTERNS, poseAt, surprise, title, withLayers, type ArtSpec, type Pattern, type Pose } from "@/components/dashboards/ChartArt.art";

const PACKS: Pack[] = ["charts"];
const BUFFERS = 3;
const DRAG_POINTS = 720;
const SETTLE_MS = 260;
const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const START: ArtSpec = { pattern: "spiro", a: 9, b: 4, layers: 6, density: 1800, palette: "neon" };

type Kind = "figure" | "drag" | "edit";

const FADE: Record<Kind, number> = { figure: 650, drag: 110, edit: 420 };
const BLOOM_MS = 2000;

interface Stats {
  points: number;
  redraw: number;
}

type ArtChart = FusionChartInstance & { resizeTo?: (width: number, height: number) => void };

interface Engine {
  charts: (ArtChart | null)[];
  ready: boolean[];
  frames: (HTMLDivElement | null)[];
  plots: (SVGGElement | null)[];
  layers: SVGGElement[][];
  glows: (SVGGElement | null)[];
  centers: ({ x: number; y: number } | null)[];
  baked: { pose: Pose; points: number; layers: number }[];
  bloomFrom: number[];
  size: number;
  spec: ArtSpec;
  version: number;
  drawnVersion: number;
  needsFull: boolean;
  figurePending: boolean;
  editAt: number;
  playing: boolean;
  t: number;
  last: number;
  front: number;
  incoming: number;
  fadeEnd: number;
  pending: number;
  pendingKind: Kind;
  drawing: number;
  drawingKind: Kind;
  drawStart: number;
  redraws: number[];
  reportAt: number;
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function menuOpen(frame: HTMLDivElement | null): boolean {
  if (!frame) return false;
  for (const el of frame.querySelectorAll("div")) {
    if (el.style.zIndex === "50" && el.style.display !== "none" && el.offsetParent !== null) return true;
  }
  return false;
}

const unfurl = (x: number) => {
  const v = Math.min(1, Math.max(0, x));
  return v * v * (3 - 2 * v);
};

const Buffer = memo(
  function Buffer({ index, size, initial, onChart, onDrawn }: { index: number; size: number; initial: Record<string, unknown>; onChart: (index: number, chart: FusionChartInstance) => void; onDrawn: (index: number) => void }) {
    return (
      <FusionRender
        packs={PACKS}
        type="scatter"
        width={size}
        height={size}
        dataFormat="json"
        dataSource={initial}
        onRender={(chart) => onChart(index, chart)}
        events={{ drawComplete: () => onDrawn(index) }}
        fallback={null}
      />
    );
  },
  () => true,
);

function Slider({ id, label, value, min, max, step = 1, format, onChange }: { id: string; label: string; value: number; min: number; max: number; step?: number; format?: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-muted">
          {label}
        </label>
        <span className="text-sm font-medium tabular-nums text-ink">{format ? format(value) : value}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#6d4bff]" />
    </div>
  );
}

export default function ChartArt() {
  const live = useLive();
  const liveRef = useRef(live);
  /** Restarts the frame loop when the dashboard scrolls back on screen; the loop stops itself while off screen. */
  const resume = useRef<() => void>(() => {});
  useEffect(() => {
    liveRef.current = live;
    if (live) resume.current();
  }, [live]);
  const [spec, setSpec] = useState<ArtSpec>(START);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [stats, setStats] = useState<Stats>({ points: 0, redraw: 0 });
  const [size, setSize] = useState(0);
  const engineRef = useRef<Engine | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const surprised = useRef(false);

  const engine = useCallback((): Engine => {
    if (!engineRef.current) {
      engineRef.current = {
        charts: Array(BUFFERS).fill(null),
        ready: Array(BUFFERS).fill(false),
        frames: Array(BUFFERS).fill(null),
        plots: Array(BUFFERS).fill(null),
        layers: Array.from({ length: BUFFERS }, () => []),
        glows: Array(BUFFERS).fill(null),
        centers: Array(BUFFERS).fill(null),
        baked: Array.from({ length: BUFFERS }, () => ({ pose: poseAt(0), points: 0, layers: 0 })),
        bloomFrom: Array(BUFFERS).fill(-1),
        size: 0,
        spec: START,
        version: 0,
        drawnVersion: 0,
        needsFull: false,
        figurePending: true,
        editAt: 0,
        playing: !reducedMotion(),
        t: 0,
        last: performance.now(),
        front: 0,
        incoming: -1,
        fadeEnd: 0,
        pending: -1,
        pendingKind: "figure",
        drawing: -1,
        drawingKind: "figure",
        drawStart: 0,
        redraws: [],
        reportAt: 0,
      };
    }
    return engineRef.current;
  }, []);

  const initial = useMemo(() => (size ? emptyFrame(START, size) : null), [size]);

  const onChart = useCallback(
    (index: number, chart: FusionChartInstance) => {
      const e = engine();
      const requeue = (kind: Kind) => {
        if (kind === "figure") e.figurePending = true;
        else {
          e.needsFull = true;
          e.editAt = performance.now() - SETTLE_MS;
        }
      };
      e.charts[index] = chart;
      e.ready[index] = false;
      e.layers[index] = [];
      if (e.drawing === index) {
        e.drawing = -1;
        requeue(e.drawingKind);
      }
      if (e.pending === index) {
        e.pending = -1;
        requeue(e.pendingKind);
      }
      if (e.front === index || e.incoming === index) e.figurePending = true;
    },
    [engine],
  );

  const onDrawn = useCallback(
    (index: number) => {
      const e = engine();
      if (!e.ready[index]) {
        e.ready[index] = true;
        return;
      }
      if (e.drawing !== index) return;
      e.redraws.push(performance.now() - e.drawStart);
      if (e.redraws.length > 12) e.redraws.shift();
      e.drawing = -1;
      e.pending = index;
      e.pendingKind = e.drawingKind;
    },
    [engine],
  );

  const frameRefs = useMemo(
    () =>
      Array.from({ length: BUFFERS }, (_, index) => (el: HTMLDivElement | null) => {
        engine().frames[index] = el;
      }),
    [engine],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const e = engine();
    const observer = new ResizeObserver(() => {
      const next = Math.round(stage.clientWidth);
      if (!next || next === e.size) return;
      const first = e.size === 0;
      e.size = next;
      if (first) {
        setSize(next);
        return;
      }
      e.charts.forEach((chart) => chart?.resizeTo?.(next, next));
      e.needsFull = true;
      e.editAt = performance.now() - SETTLE_MS;
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [engine]);

  useEffect(() => {
    const e = engine();
    const prev = e.spec;
    if (prev === spec) return;
    const now = performance.now();
    e.spec = spec;
    e.version += 1;
    if (surprised.current || prev.pattern !== spec.pattern) {
      surprised.current = false;
      e.figurePending = true;
      return;
    }
    const shapeChanged = prev.a !== spec.a || prev.b !== spec.b || prev.layers !== spec.layers || prev.density !== spec.density;
    e.needsFull = true;
    e.editAt = shapeChanged ? now : now - SETTLE_MS;
  }, [spec, engine]);

  useEffect(() => {
    engine().playing = playing;
  }, [playing, engine]);

  useEffect(() => {
    const e = engine();
    let raf = 0;

    const fadeTo = (index: number, opacity: number, z: number, ms: number) => {
      const el = e.frames[index];
      if (!el) return;
      el.style.transition = ms ? `opacity ${ms}ms cubic-bezier(0.33, 0, 0.2, 1)` : "none";
      el.style.opacity = String(opacity);
      el.style.zIndex = String(z);
      el.style.pointerEvents = opacity === 1 ? "auto" : "none";
    };

    const grab = (index: number) => {
      const frame = e.frames[index];
      const expected = e.baked[index].layers + 1;
      if (!frame || (e.layers[index].length === expected && e.layers[index][0].isConnected && e.plots[index]?.isConnected)) return;
      e.plots[index] = frame.querySelector<SVGGElement>('g[class$="-plots"]');
      e.glows[index] = frame.querySelector<SVGGElement>('g[class$="-lowerannotations"]');
      e.layers[index] = [...frame.querySelectorAll<SVGGElement>('g[class$="-plot-group"]:not([class$="error-plot-group"])')];
      const anchor = e.layers[index][0]?.querySelector("path");
      if (anchor) {
        const box = anchor.getBBox();
        e.centers[index] = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      } else {
        e.centers[index] = { x: e.size / 2, y: e.size / 2 };
      }
    };

    const follow = (index: number, now: number, pose: Pose) => {
      grab(index);
      const center = e.centers[index];
      if (!center) return;
      const baked = e.baked[index].pose;
      const groups = e.layers[index];
      const { x, y } = center;
      for (let l = 1; l < groups.length; l += 1) {
        const turn = ((baked.turns[l - 1] - pose.turns[l - 1]) * 180) / Math.PI;
        const grow = pose.scales[l - 1] / baked.scales[l - 1];
        groups[l].setAttribute("transform", `translate(${x} ${y}) rotate(${turn.toFixed(4)}) scale(${grow.toFixed(5)}) translate(${-x} ${-y})`);
      }
      e.glows[index]?.setAttribute("opacity", (0.86 + 0.14 * Math.sin(0.7 * e.t)).toFixed(3));
      const plots = e.plots[index];
      const bloom = e.bloomFrom[index];
      if (plots && bloom >= 0) {
        const raw = (now - bloom) / BLOOM_MS;
        plots.style.clipPath = raw >= 1 ? "" : `circle(${(4 + unfurl(raw) * 74).toFixed(2)}% at 50% 50%)`;
        if (raw >= 1) e.bloomFrom[index] = -1;
      }
    };

    const draw = (kind: Kind) => {
      const target = [0, 1, 2].find((i) => i !== e.front && i !== e.incoming && e.charts[i] && e.ready[i]);
      if (target === undefined) return false;
      const budget = kind === "drag" ? Math.min(DRAG_POINTS, e.spec.density) : e.spec.density;
      const pose = poseAt(e.t);
      const frame = buildFrame(e.spec, { pose, budget, size: e.size });
      e.baked[target] = { pose, points: frame.points, layers: e.spec.layers };
      e.layers[target] = [];
      e.drawing = target;
      e.drawingKind = kind;
      e.drawStart = performance.now();
      e.drawnVersion = e.version;
      (e.charts[target] as ArtChart).setJSONData(frame.source);
      return true;
    };

    const pickKind = (now: number): Kind | null => {
      if (e.figurePending) return "figure";
      const settled = now - e.editAt >= SETTLE_MS;
      if (e.version > e.drawnVersion && !settled) return "drag";
      if (e.needsFull && settled) return "edit";
      return null;
    };

    const tick = (now: number) => {
      if (!liveRef.current) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
      const dt = Math.min(50, now - e.last);
      e.last = now;
      const held = menuOpen(e.frames[e.front]);

      if (e.playing && !held) e.t += dt / 1000;
      const pose = poseAt(e.t);

      if (e.incoming >= 0 && now >= e.fadeEnd) {
        fadeTo(e.front, 0, 0, 0);
        e.front = e.incoming;
        e.incoming = -1;
        fadeTo(e.front, 1, 1, 0);
      }

      if (e.pending >= 0 && e.incoming < 0 && !held) {
        const kind = e.pendingKind;
        const ms = reducedMotion() ? Math.min(FADE[kind], 200) : FADE[kind];
        e.incoming = e.pending;
        e.pending = -1;
        e.fadeEnd = now + ms;
        e.bloomFrom[e.incoming] = kind === "figure" && !reducedMotion() ? now : -1;
        follow(e.incoming, now, pose);
        fadeTo(e.incoming, 1, 2, ms);
      }

      follow(e.front, now, pose);
      if (e.incoming >= 0) follow(e.incoming, now, pose);

      if (e.drawing < 0 && e.pending < 0 && e.size) {
        const kind = pickKind(now);
        if (kind && draw(kind)) {
          if (kind === "figure") e.figurePending = false;
          if (kind !== "drag") e.needsFull = false;
        }
      }

      if (now - e.reportAt > 600) {
        e.reportAt = now;
        const redraw = Math.round(e.redraws.length ? e.redraws[e.redraws.length - 1] : 0);
        const points = e.baked[e.incoming >= 0 ? e.incoming : e.front].points;
        setStats((prev) => (prev.points === points && prev.redraw === redraw ? prev : { points, redraw }));
      }
    };

    const start = () => {
      cancelAnimationFrame(raf);
      e.last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (document.visibilityState === "visible" && liveRef.current) start();
    };
    resume.current = () => {
      if (!raf && document.visibilityState === "visible") start();
    };
    if (liveRef.current) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      resume.current = () => {};
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [engine]);

  const meta = PATTERNS.find((p) => p.id === spec.pattern) ?? PATTERNS[0];
  const palette = paletteOf(spec.palette);
  const update = (patch: Partial<ArtSpec>) => setSpec((prev) => clampSpec({ ...prev, ...patch }));
  const choosePattern = (pattern: Pattern) => {
    const defaults: Record<Pattern, [number, number]> = { rose: [7, 3], spiro: [9, 4], lissajous: [3, 4] };
    if (pattern !== spec.pattern) setSpec((prev) => withLayers(clampSpec({ ...prev, pattern, a: defaults[pattern][0], b: defaults[pattern][1] })));
  };
  const surpriseMe = () => {
    surprised.current = true;
    setSpec((prev) => surprise(prev, Math.random));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <figure className="min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div
          ref={stageRef}
          role="img"
          aria-label={`${title(spec)} in the ${palette.name} palette, drawn as ${spec.layers} layers of scatter points`}
          className="relative mx-auto aspect-square w-full max-w-[720px] overflow-hidden rounded-xl"
          style={{ backgroundColor: palette.bg }}
        >
          {Array.from({ length: BUFFERS }, (_, i) => (
            <div key={i} ref={frameRefs[i]} className={`absolute inset-0 ${i === 0 ? "z-[1] opacity-100" : "pointer-events-none z-0 opacity-0"}`}>
              {initial ? <Buffer index={i} size={size} initial={initial} onChart={onChart} onDrawn={onDrawn} /> : null}
            </div>
          ))}
        </div>
        <figcaption className="mx-auto mt-3 flex max-w-[720px] flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
          <span className="text-base font-medium text-ink">
            {title(spec)} <span className="font-normal text-muted">in {palette.name}</span>
          </span>
          <span className="font-mono text-[11px] tabular-nums text-dim">
            {stats.points.toLocaleString("en-US")} points, {spec.layers} layers, redraw {stats.redraw} ms
          </span>
        </figcaption>
      </figure>

      <aside className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5" aria-label="Artwork controls">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="flex-1 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={surpriseMe} className="flex-1 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand2">
            Surprise me
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <span className={LABEL} id="art-pattern">
            Pattern
          </span>
          <div role="radiogroup" aria-labelledby="art-pattern" className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface2 p-1">
            {PATTERNS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={spec.pattern === p.id}
                onClick={() => choosePattern(p.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${spec.pattern === p.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <Slider id="art-a" label={meta.a[0]} value={spec.a} min={meta.a[1]} max={meta.a[2]} onChange={(a) => update({ a })} />
        <Slider id="art-b" label={meta.b[0]} value={spec.b} min={meta.b[1]} max={spec.pattern === "spiro" ? spec.a - 1 : meta.b[2]} onChange={(b) => update({ b })} />
        <Slider id="art-layers" label="Layers" value={spec.layers} min={1} max={8} onChange={(layers) => update({ layers })} />
        <Slider id="art-density" label="Points" value={spec.density} min={600} max={3000} step={200} format={(v) => v.toLocaleString("en-US")} onChange={(density) => update({ density })} />

        <div className="flex flex-col gap-2">
          <span className={LABEL} id="art-palette">
            Palette
          </span>
          <div role="radiogroup" aria-labelledby="art-palette" className="grid grid-cols-5 gap-2">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={spec.palette === p.id}
                aria-label={p.name}
                title={p.name}
                onClick={() => update({ palette: p.id })}
                className={`h-9 rounded-lg border transition ${spec.palette === p.id ? "border-brand ring-1 ring-brand" : "border-line hover:border-line-strong"}`}
                style={{ background: `linear-gradient(135deg, ${p.ramp[1]} 0%, ${p.ramp[3]} 50%, ${p.ramp[5]} 100%)` }}
              />
            ))}
          </div>
        </div>

        <p className="mt-auto border-t border-line pt-4 text-xs leading-5 text-muted">Save the piece from the menu in its corner.</p>
      </aside>
    </div>
  );
}
