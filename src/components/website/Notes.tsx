import { useEffect, useState, type RefObject } from "react";

/** Where one note stands: the top of its candle, in pixels of the stage. */
interface Place {
  letter: string;
  x: number;
  y: number;
  /** Near the stage's edge or the next note, so the words reach to the left. */
  left: boolean;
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
      const next = found.map((place, i) => ({ ...place, left: (found[i + 1]?.x ?? own.width) - place.x < 80 }));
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
    <div className="web-notes" aria-hidden="true" data-on={places.length ? "" : undefined}>
      {places.map(({ letter, x, y, left }, i) => (
        <span key={letter} data-left={left ? "" : undefined} style={{ left: x, top: y, animationDelay: `${i * 0.12}s` }}>
          <b>{notes[letter]}</b>
        </span>
      ))}
    </div>
  );
}
