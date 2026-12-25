import type { KeyboardEvent } from "react";

/**
 * The arrow keys of a set in which one item is chosen at a time, as the ARIA patterns for tabs and for radio groups set
 * them out. Put the handler on the element that holds the items, the tab list or the radio group, and make the chosen
 * item the set's only Tab stop (`tabIndex` 0 on it, -1 on the rest).
 *
 * - Tabs: Left and Right move to the tab beside, Home and End to the first and the last.
 * - Radios: Left and Up move to the one before, Right and Down to the one after.
 *
 * Both wrap round at the ends. The item moved to is chosen and takes the focus. `ids` are the items in the order they
 * are drawn, and `item` is the selector that finds them inside the element.
 */
export function arrowKeys<T>({ kind, ids, chosen, choose }: { kind: "tabs" | "radios"; ids: readonly T[]; chosen: T; choose: (id: T) => void }) {
  const item = kind === "tabs" ? '[role="tab"]' : '[role="radio"]';
  return (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const at = ids.indexOf(chosen);
    const last = ids.length - 1;
    const next = at >= last ? 0 : at + 1;
    const before = at <= 0 ? last : at - 1;
    const moves: Record<string, number | undefined> =
      kind === "tabs" ? { ArrowRight: next, ArrowLeft: before, Home: 0, End: last } : { ArrowRight: next, ArrowDown: next, ArrowLeft: before, ArrowUp: before };
    const to = moves[e.key];
    if (to === undefined || ids.length === 0) return;
    e.preventDefault();
    if (to !== at) choose(ids[to]);
    e.currentTarget.querySelectorAll<HTMLElement>(item)[to]?.focus();
  };
}
