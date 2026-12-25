import { useCallback, useRef, useState } from "react";

/**
 * A ref for a box that may scroll sideways, and whether its content is wider than it is right now. A box that scrolls
 * has to be reachable from the keyboard, with a name; one that fits must stay out of the tab order. So the answer is
 * measured, and kept current as the box or what it holds changes size.
 */
export function useScrollsSideways<T extends HTMLElement>(): [(el: T | null) => void, boolean] {
  const [scrolls, setScrolls] = useState(false);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver(() => setScrolls(el.scrollWidth > el.clientWidth + 1));
    observer.current.observe(el);
    for (const child of el.children) observer.current.observe(child);
  }, []);
  return [ref, scrolls];
}
