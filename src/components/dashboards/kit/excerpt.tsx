import { createContext, useContext, useMemo, type ReactNode } from "react";

const Chosen = createContext<{ panel: string; title?: string } | null>(null);

/**
 * Shows one panel of the dashboard inside, as Home does: the one whose title starts with `panel`. The rest, with the
 * status bar and the numbers above it, is never drawn. `title` gives the panel a name for people outside the trade.
 */
export function Excerpt({ panel, title, children }: { panel: string; title?: string; children: ReactNode }) {
  const chosen = useMemo(() => ({ panel, title }), [panel, title]);
  return <Chosen.Provider value={chosen}>{children}</Chosen.Provider>;
}

/** The title a panel shows: its own, or the one an `Excerpt` around it gives. */
export const useTitle = (own: string): string => useContext(Chosen)?.title ?? own;

/** True for a part of a dashboard that an `Excerpt` around it leaves out. */
export function useLeftOut(title?: string): boolean {
  const chosen = useContext(Chosen);
  return chosen !== null && !title?.startsWith(chosen.panel);
}

/** True inside an `Excerpt`, where a panel shows its chart alone, without the controls and cards that belong to the whole dashboard. */
export const useAlone = (): boolean => useContext(Chosen) !== null;
