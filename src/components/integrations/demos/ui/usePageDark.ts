import { useCallback, useSyncExternalStore } from "react";
import { watchTheme } from "../chart/chart-theme";

/** Whether the page is dark around an element, read from the `color-scheme` in force there. */
export function usePageDark(element: Element | null): boolean {
  const listen = useCallback((changed: () => void) => (element ? watchTheme(element, changed) : () => {}), [element]);
  const isDark = () => element !== null && getComputedStyle(element).colorScheme === "dark";
  return useSyncExternalStore(listen, isDark, () => false);
}
