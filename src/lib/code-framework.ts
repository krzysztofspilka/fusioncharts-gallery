import { useSyncExternalStore } from "react";
import type { Framework } from "@/lib/chart-export";
import { openedView } from "@/lib/frame-address";
import { FRAMEWORKS } from "@/lib/frameworks";

/**
 * The framework picked on a Code tab, shared by every chart card on the page: the choice stays when the Code tab
 * closes, and the card's footer follows it, opening StackBlitz in that framework. A shared link may name it.
 */
let current: Framework = FRAMEWORKS.find(({ id }) => id !== "prompt" && id === inLink())?.id ?? "react";
const listeners = new Set<() => void>();

/** The tab a link to a Code tab names, whichever card it is for. */
function inLink(): string | null {
  const view = openedView();
  return view?.tab === "code" ? view.sub : null;
}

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
