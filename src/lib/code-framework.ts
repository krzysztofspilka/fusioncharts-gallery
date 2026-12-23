import { useSyncExternalStore } from "react";
import type { Framework } from "@/lib/chart-export";

/**
 * The framework picked on a Code tab, shared by every chart card on the page: the choice stays when the Code tab
 * closes, and the card's footer follows it, opening StackBlitz in that framework and hiding the playground links for
 * the AI prompt.
 */
let current: Framework = "react";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setCodeFramework(framework: Framework) {
  if (framework === current) return;
  current = framework;
  for (const listener of listeners) listener();
}

export function useCodeFramework(): [Framework, (framework: Framework) => void] {
  const framework = useSyncExternalStore(subscribe, () => current, () => "react" as const);
  return [framework, setCodeFramework];
}
