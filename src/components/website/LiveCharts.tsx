import { lazy, Suspense, useEffect, useRef, useState, type AnimationEvent } from "react";
import { FusionChart } from "@/components/charts/FusionChart";
import { Notes } from "@/components/website/Notes";
import { ensureBuilders } from "@/lib/builders";
import { MATERIAL } from "@/lib/builders/recolor";
import { getChart } from "@/lib/catalog";
import { warm } from "@/lib/fusion";
import type { LiveDemo } from "@/lib/website/types";

/**
 * The live demos in Home's opening. They take turns until the visitor picks one, and wait while the
 * pointer is on them. The line that fills under a chart's name is the clock: a CSS animation whose end brings the next
 * chart, so whatever stops the page's motion stops the turns as well.
 */

const loadMap = () => import("@/components/map-demos/SpaceStation.small");
const SpaceStationMap = lazy(loadMap);

/** A chart narrower than this, in pixels, is drawn at this width and scaled down to fit. */
const LEAST = 660;

export function LiveCharts({ demos }: { demos: readonly LiveDemo[] }) {
  const [at, setAt] = useState(0);
  const [turns, setTurns] = useState(true);
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const { slug, title, changes, notes, orbit } = demos[at];

  useEffect(() => {
    const box = stage.current!;
    const size = new ResizeObserver(([{ contentRect }]) => setZoom(Math.min(1, contentRect.width / LEAST)));
    const sight = new IntersectionObserver(([{ isIntersecting }]) => setSeen(isIntersecting), { threshold: 0.4 });
    size.observe(box);
    sight.observe(box);
    // The other charts' code comes once the first one has had its time, so each of them opens at once.
    const later = setTimeout(() => {
      for (const demo of demos.slice(1)) {
        if (demo.orbit) {
          loadMap().catch(() => undefined);
          warm(["maps"]);
          continue;
        }
        const meta = getChart(demo.slug);
        ensureBuilders(meta).catch(() => undefined);
        if (meta) warm(meta.packs);
      }
    }, 3000);
    return () => {
      size.disconnect();
      sight.disconnect();
      clearTimeout(later);
    };
  }, [demos]);

  const pick = (next: number) => {
    setTurns(false);
    setAt(next);
  };
  const next = (event: AnimationEvent) => {
    if (event.animationName !== "web-turn") return;
    setAt((now) => (now + 1) % demos.length);
  };

  return (
    <section className="web-bench web-live" aria-label="Live charts" data-turns={turns ? (seen ? "on" : "waiting") : undefined}>
      <div className="web-bench-kinds" role="group" aria-label="Chart to show">
        {demos.map(({ slug: name, label }, i) => (
          <button key={name} type="button" aria-pressed={i === at} onClick={() => pick(i)} onAnimationEnd={next}>
            {label}
          </button>
        ))}
      </div>
      <div className="web-live-stage" data-orbit={orbit} data-theme="light" ref={stage} onPointerDown={() => setTurns(false)}>
        {orbit ? (
          <Suspense fallback={null}>
            <SpaceStationMap mode="light" title={title} />
          </Suspense>
        ) : (
          <div role="img" aria-label={notes ? `${title}: ${Object.values(notes).join(", ")}` : title} className="web-live-drawing" style={zoom < 1 ? { width: LEAST, height: `${100 / zoom}%`, transform: `scale(${zoom})` } : undefined}>
            <FusionChart key={slug} slug={slug} mode="light" colors={MATERIAL} changes={changes} bare phone={zoom < 1} zoomed={zoom < 1} />
          </div>
        )}
        {notes && <Notes key={slug} stage={stage} notes={notes} />}
      </div>
      {!orbit && <p className="web-live-foot">{title}</p>}
    </section>
  );
}
