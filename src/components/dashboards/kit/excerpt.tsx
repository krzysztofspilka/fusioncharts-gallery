import { createContext, useContext, type ReactNode } from "react";

const Chosen = createContext<string | null>(null);

/**
 * Shows one panel of the dashboard inside, as Home does: the one whose title starts with `panel`. The rest, with the
 * status bar and the numbers above it, is never drawn.
 */
export function Excerpt({ panel, children }: { panel: string; children: ReactNode }) {
  return <Chosen.Provider value={panel}>{children}</Chosen.Provider>;
}

/** True for a part of a dashboard that an `Excerpt` around it leaves out. */
export function useLeftOut(title?: string): boolean {
  const chosen = useContext(Chosen);
  return chosen !== null && !title?.startsWith(chosen);
}

/** True inside an `Excerpt`, where a panel shows its chart alone, without the controls and cards that belong to the whole dashboard. */
export const useAlone = (): boolean => useContext(Chosen) !== null;
