import { useSyncExternalStore } from "react";
import type { CsvOptions } from "@/lib/data-sources/csv";

/** What the reader has set on the CSV page. The demo writes it, and the card's Code and Install tabs follow it. */
export interface CsvSetup {
  /** The file's address in the code. `text` is a sample's content, and null for a file the reader opened. */
  file: { path: string; text: string | null };
  caption: string;
  options: CsvOptions;
  /** The columns the chart draws. */
  label: { name: string; index: number };
  value: { name: string; index: number };
}

let current: CsvSetup | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setCsvSetup(setup: CsvSetup) {
  current = setup;
  for (const listener of listeners) listener();
}

/** Undefined until the CSV demo runs, and on every other page. */
export function useCsvSetup(): CsvSetup | undefined {
  return useSyncExternalStore(subscribe, () => current, () => undefined);
}
