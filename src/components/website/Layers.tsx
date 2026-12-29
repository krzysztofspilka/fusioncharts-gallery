import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FusionChart } from "@/components/charts/FusionChart";
import { Notes } from "@/components/charts/Notes";
import { ensureBuilders } from "@/lib/builders";
import { MATERIAL } from "@/lib/builders/recolor";
import { getChart } from "@/lib/catalog";
import { warm, type FusionChartInstance } from "@/lib/fusion";
import type { LiveDemo } from "@/lib/website/types";

/**
 * Live demos that lie over each other, for the website. One is on. The others wait behind it, drawn and out of sight, so
 * a change is only a fade from one finished chart to another.
 */

const loadMap = () => import("@/components/map-demos/SpaceStation.small");
const SpaceStationMap = lazy(loadMap);

const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Weeks the end of a replay stays on the screen before it starts again. */
const REST = 3;
const DATE = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** A chart narrower than this, in pixels, is drawn at this width and scaled down to fit. */
const LEAST = 660;

/** The pause between one demo's drawing and the start of the next one's, in milliseconds. */
const AHEAD = 900;

/** Loads the code of a demo, so that it opens at once. */
export function prepare({ slug, orbit }: LiveDemo) {
  const meta = orbit ? undefined : getChart(slug);
  if (orbit) loadMap().catch(() => undefined);
  else ensureBuilders(meta).catch(() => undefined);
  warm(meta?.packs ?? ["maps"]);
}

/**
 * Which of the demos is chosen, which is on the screen, and which have begun to draw. `next` are the ones to draw ahead,
 * one after another, while the stage is `seen`.
 */
export function useLayers(first: number, next: readonly number[], seen: boolean) {
  const [at, setAt] = useState(first);
  /** Follows the chosen one once that has drawn, so the screen is never empty. */
  const [shown, setShown] = useState(first);
  const [drawn, setDrawn] = useState<readonly number[]>([]);
  const [begun, setBegun] = useState<readonly number[]>([first]);
  if (shown !== at && drawn.includes(at)) setShown(at);

  const begin = useCallback((i: number) => setBegun((now) => (now.includes(i) ? now : [...now, i])), []);
  const finish = useCallback((i: number) => setDrawn((now) => (now.includes(i) ? now : [...now, i])), []);
  const ahead = next.find((i) => !begun.includes(i));
  const calm = seen && begun.every((i) => drawn.includes(i));
  useEffect(() => {
    if (!calm || ahead === undefined) return;
    const wait = setTimeout(() => begin(ahead), AHEAD);
    return () => clearTimeout(wait);
  }, [calm, ahead, begin]);

  const show = (i: number) => {
    begin(i);
    setAt(i);
  };
  return { at, shown, begun, begin, finish, show };
}

/** Calls `onDrawn` once the charts inside have drawn: a moment after their shapes are in the page, when an opening animation has ended. */
export function useDrawn(box: RefObject<HTMLElement | null>, onDrawn: () => void) {
  const done = useRef(onDrawn);
  useEffect(() => {
    done.current = onDrawn;
  });
  useEffect(() => {
    let calm = 0;
    const look = setInterval(() => {
      calm = box.current!.querySelectorAll("svg :is(path, rect, circle)").length > 8 ? calm + 1 : 0;
      if (calm < 4) return;
      clearInterval(look);
      done.current();
    }, 150);
    return () => clearInterval(look);
  }, [box]);
}

/** One demo and its line of words. It lies over the others, and is clear until its turn. */
export function Layer({ demo, on, moves, onDrawn }: { demo: LiveDemo; on: boolean; moves: boolean; onDrawn: () => void }) {
  const { slug, title, changes, notes, orbit, replay } = demo;
  const layer = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // Not known until the stage has been measured. A chart that starts at another size keeps parts of its drawing cut to it.
  const [zoom, setZoom] = useState<number | null>(null);
  useEffect(() => {
    const size = new ResizeObserver(([{ contentRect }]) => setZoom(Math.min(1, contentRect.width / LEAST)));
    size.observe(stage.current!);
    return () => size.disconnect();
  }, []);

  useDrawn(layer, onDrawn);
  const chart = useRef<FusionChartInstance | null>(null);
  // Weeks played so far. A replay waits while another demo is on the screen, and goes on from the week it stopped at.
  const [played, setPlayed] = useState(0);
  const span = replay ? (Date.parse(replay.to) - Date.parse(replay.from)) / WEEK : 0;
  const end = replay ? Date.parse(replay.from) + Math.min(played, span) * WEEK : 0;
  /** Puts the chart on the week being played, once it has drawn and after every week. */
  const turnTo = useRef<() => void>(() => undefined);
  const keep = useCallback((made: FusionChartInstance) => {
    chart.current = made;
    turnTo.current();
  }, []);
  useEffect(() => {
    turnTo.current = () => {
      if (replay && !chart.current?.disposed) chart.current?.setTimeSelection?.({ start: end - replay.weeks * WEEK, end });
    };
    turnTo.current();
  }, [replay, end]);

  return (
    <div className="web-live-layer" ref={layer} data-on={on ? "" : undefined} inert={!on} aria-hidden={on ? undefined : true}>
      <div className="web-live-stage" data-orbit={orbit} data-theme="light" ref={stage}>
        {orbit ? (
          <Suspense fallback={null}>
            <SpaceStationMap mode="light" title={title} moves={moves} />
          </Suspense>
        ) : zoom === null ? null : (
          <div role="img" aria-label={notes ? `${title}: ${Object.values(notes).join(", ")}` : title} className="web-live-drawing" style={zoom < 1 ? { width: LEAST, height: `${100 / zoom}%`, transform: `scale(${zoom})` } : undefined}>
            <FusionChart slug={slug} mode="light" colors={MATERIAL} changes={changes} onChart={keep} bare phone={zoom < 1} zoomed={zoom < 1} />
          </div>
        )}
        {notes && <Notes stage={stage} notes={notes} />}
      </div>
      {!orbit && (
        <p className="web-live-foot">
          {title}
          {replay && <span data-replay-end="">{DATE.format(end)}</span>}
        </p>
      )}
      {/* The clock of a replay, which the same things stop as the turns. */}
      {replay && <i className="web-live-tick" data-seen={moves ? "" : undefined} aria-hidden="true" onAnimationIteration={() => setPlayed((now) => (now >= span + REST ? 0 : now + 1))} />}
    </div>
  );
}
