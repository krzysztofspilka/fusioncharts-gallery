import { useEffect, useRef, useState, type AnimationEvent } from "react";
import { Layer, prepare, useLayers } from "@/components/website/Layers";
import type { LiveDemo } from "@/lib/website/types";

/**
 * The live demos in Home's opening. They take turns until the visitor picks one, and wait while the pointer is on them.
 * The line that fills under a chart's name is the clock: a CSS animation whose end brings the next chart, so whatever
 * stops the page's motion stops the turns as well.
 */
export function LiveCharts({ demos }: { demos: readonly LiveDemo[] }) {
  const [turns, setTurns] = useState(true);
  const [seen, setSeen] = useState(false);
  const { at, shown, begun, begin, finish, show } = useLayers(0, demos.map((_, i) => i), seen);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sight = new IntersectionObserver(([{ isIntersecting }]) => setSeen(isIntersecting), { threshold: 0.4 });
    sight.observe(stage.current!);
    // The other charts' code comes once the first one has had its time.
    const later = setTimeout(() => demos.slice(1).forEach(prepare), 1500);
    return () => {
      sight.disconnect();
      clearTimeout(later);
    };
  }, [demos]);

  const pick = (next: number) => {
    setTurns(false);
    show(next);
  };
  const next = (event: AnimationEvent) => {
    if (event.animationName === "web-turn") show((at + 1) % demos.length);
  };

  return (
    <section className="web-bench web-live" aria-label="Live charts" data-turns={turns ? (seen ? "on" : "waiting") : undefined}>
      <div className="web-bench-kinds" role="group" aria-label="Chart to show">
        {demos.map(({ slug: name, label, tone }, i) => (
          <button key={name} type="button" data-tone={tone} aria-pressed={i === at} onClick={() => pick(i)} onPointerEnter={() => begin(i)} onAnimationEnd={next}>
            {label}
          </button>
        ))}
      </div>
      <div className="web-live-layers" ref={stage} onPointerDown={() => setTurns(false)}>
        {demos.map((demo, i) => begun.includes(i) && <Layer key={demo.slug} demo={demo} on={i === shown} moves={seen && i === shown} onDrawn={() => finish(i)} />)}
      </div>
    </section>
  );
}
