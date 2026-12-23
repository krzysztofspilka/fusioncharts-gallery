import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * False on the server and while an island hydrates, true from then on. State that the build can know but the page
 * can't yet, such as chart code the build has loaded, waits for it, so the first render in the browser matches the
 * static HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}
