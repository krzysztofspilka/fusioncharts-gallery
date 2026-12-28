import { useEffect, useState, type RefObject } from "react";
import "./notes.css";

/** Where one note stands: the top of its point, in pixels of the stage. */
interface Place {
  letter: string;
  x: number;
  y: number;
  /** The words reach away from the stage's edge, or from the note beside this one. */
  side?: "left" | "right";
}

/** A stage narrower than this keeps the chart's own flags, as the words would cover each other. */
const LEAST = 480;

/**
 * Words over a chart, one for each of its flags. The chart places its flags by date and value, and this reads where they
 * are and writes the words there, so the notes follow the chart through its opening animation and every new size.
 */
export function Notes({ stage, notes }: { stage: RefObject<HTMLDivElement | null>; notes: Readonly<Record<string, string>> }) {
  const [places, setPlaces] = useState<Place[]>([]);

  useEffect(() => {
    const box = stage.current!;
    let frame = 0;
    const read = () => {
      frame = 0;
      const own = box.getBoundingClientRect();
      const flags = own.width < LEAST ? [] : [...box.querySelectorAll<SVGTextElement>('g[class*="markerGroup"] text')];
      const found = flags.flatMap((flag) => {
        const letter = flag.textContent?.trim() ?? "";
        const at = flag.getBoundingClientRect();
        return letter in notes && at.width ? [{ letter, x: Math.round(at.left + at.width / 2 - own.left), y: Math.round(at.bottom + 12 - own.top) }] : [];
      });
      found.sort((a, b) => a.x - b.x);
      const near = (from: number, to: number) => to - from < 80;
      const next = found.map((place, i) => ({ ...place, side: near(place.x, found[i + 1]?.x ?? own.width) ? ("left" as const) : near(found[i - 1]?.x ?? 0, place.x) ? ("right" as const) : undefined }));
      setPlaces((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    const drawn = new MutationObserver(ask);
    drawn.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["d", "transform", "x", "y"] });
    const size = new ResizeObserver(ask);
    size.observe(box);
    ask();
    return () => {
      drawn.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [stage, notes]);

  return (
    <div className="chart-notes" aria-hidden="true" data-on={places.length ? "" : undefined}>
      {places.map(({ letter, x, y, side }, i) => (
        <span key={letter} data-left={side === "left" ? "" : undefined} data-right={side === "right" ? "" : undefined} style={{ left: x, top: y, animationDelay: `${i * 0.12}s` }}>
          <b>{notes[letter]}</b>
        </span>
      ))}
    </div>
  );
}
