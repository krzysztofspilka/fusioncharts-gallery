"use client";

import { useEffect, useRef, useState } from "react";
import { mainReply, runPipeline, type Outcome, type Reply, type Request, type Summary, type TornadoRow } from "@/components/dashboards/RetirementOdds.sim";

/** Each part carries the request key it was computed for, so the screen can tell which parts are catching up. */
export interface Results {
  main: { key: string; base: Outcome; active: Outcome | null };
  stress: { key: string; rows: Summary[] } | null;
  compare: { key: string; outcome: Outcome } | null;
  safe: { key: string; spending: number } | null;
  tornado: { key: string; base: number; rows: TornadoRow[] } | null;
}

function merge(results: Results, reply: Reply): Results {
  switch (reply.kind) {
    case "main":
      if (results.main.key === reply.key) return results;
      return { ...results, main: { key: reply.key, base: reply.base, active: reply.active } };
    case "stress":
      return { ...results, stress: { key: reply.key, rows: reply.rows } };
    case "compare":
      return { ...results, compare: { key: reply.key, outcome: reply.outcome } };
    case "safe":
      return { ...results, safe: { key: reply.key, spending: reply.spending } };
    case "tornado":
      return { ...results, tornado: { key: reply.key, base: reply.base, rows: reply.rows } };
  }
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Runs the planner in a Web Worker so dragging a slider never waits for the extra runs.
 * The headline run comes back first; stress tests, the second plan, the spending search and the
 * sensitivity runs follow. Falls back to the main thread if a worker cannot start.
 */
export function usePlanner(input: Omit<Request, "key">): { results: Results; key: string } {
  const key = JSON.stringify(input);
  const [results, setResults] = useState<Results>(() => {
    const main = mainReply({ ...input, key });
    return { main: { key, base: main.base, active: main.active }, stress: null, compare: null, safe: null, tornado: null };
  });
  const worker = useRef<Worker | null>(null);
  const poster = useRef<((request: Request) => void) | null>(null);
  const local = useRef<{ pending: Request | null; busy: boolean; last: Request | null }>({ pending: null, busy: false, last: null });

  useEffect(() => {
    const state = local.current;
    let alive = true;
    const receive = (reply: Reply) => {
      if (alive) setResults((r) => merge(r, reply));
    };
    const runLocally = async () => {
      if (state.busy) return;
      state.busy = true;
      while (state.pending && alive) {
        const request = state.pending;
        state.pending = null;
        await runPipeline(request, receive, () => state.pending !== null || !alive, pause);
      }
      state.busy = false;
    };

    let instance: Worker | null = null;
    try {
      instance = new Worker(new URL("./RetirementOdds.worker.ts", import.meta.url));
    } catch {
      instance = null;
    }
    if (instance) {
      instance.onmessage = (event: MessageEvent<Reply>) => receive(event.data);
      instance.onerror = () => {
        instance?.terminate();
        worker.current = null;
        state.pending = state.last;
        void runLocally();
      };
    }
    worker.current = instance;
    const post = (request: Request) => {
      state.last = request;
      if (worker.current) {
        worker.current.postMessage(request);
        return;
      }
      state.pending = request;
      void runLocally();
    };
    poster.current = post;
    if (state.last) post(state.last);

    return () => {
      alive = false;
      instance?.terminate();
      worker.current = null;
      poster.current = null;
    };
  }, []);

  useEffect(() => {
    const request: Request = { ...(JSON.parse(key) as Omit<Request, "key">), key };
    local.current.last = request;
    poster.current?.(request);
  }, [key]);

  return { results, key };
}
