import { runPipeline, type Reply, type Request } from "./RetirementOdds.sim";

/**
 * Runs the planner off the main thread. Requests arrive on every slider move; only the newest one is
 * worked on, and a newer request interrupts an older one between stages.
 */

interface WorkerScope {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (reply: Reply) => void;
}

const scope = self as unknown as WorkerScope;
let pending: Request | null = null;
let busy = false;

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function drain() {
  busy = true;
  while (pending) {
    const request = pending;
    pending = null;
    await runPipeline(request, (reply) => scope.postMessage(reply), () => pending !== null, pause);
  }
  busy = false;
}

scope.onmessage = (event) => {
  pending = event.data;
  if (!busy) void drain();
};
