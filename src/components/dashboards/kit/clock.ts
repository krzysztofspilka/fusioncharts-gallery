/**
 * One clock for every dashboard simulation on the page.
 *
 * Each subscriber asks for a period. A single timer wakes up only when the next
 * subscriber is due, so ten panels ticking at 250 ms cost one wake-up, not ten,
 * and React batches every state update made in the same wake-up into one render.
 *
 * The clock stops while the tab is hidden. When the tab comes back, subscribers
 * resume one period later instead of replaying the ticks they missed.
 */

interface Subscriber {
  period: number;
  due: number;
  run: () => void;
}

const subscribers = new Set<Subscriber>();
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

const now = () => performance.now();
const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

function schedule(): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  if (subscribers.size === 0 || hidden()) return;
  let next = Infinity;
  for (const s of subscribers) next = Math.min(next, s.due);
  timer = setTimeout(fire, Math.max(0, next - now()));
}

function fire(): void {
  timer = null;
  const t = now();
  try {
    for (const s of [...subscribers]) {
      if (!subscribers.has(s) || t + 1 < s.due) continue;
      // Never run a subscriber twice in one wake-up: skip ticks that a slow frame missed.
      s.due = t - s.due > s.period ? t + s.period : s.due + s.period;
      s.run();
    }
  } finally {
    // A subscriber that throws must not stop the clock for the others: those it cut off are still due, and run next.
    schedule();
  }
}

function onVisibility(): void {
  if (!hidden()) {
    const t = now();
    for (const s of subscribers) s.due = t + s.period;
  }
  schedule();
}

/** Calls `run` every `period` ms until the returned function is called. */
export function subscribeTick(period: number, run: () => void): () => void {
  if (!listening && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
    listening = true;
  }
  const sub: Subscriber = { period: Math.max(16, period), due: now() + period, run };
  subscribers.add(sub);
  schedule();
  return () => {
    subscribers.delete(sub);
    schedule();
  };
}

/** Number of active subscribers. Used by tests and the dev overlay. */
export function tickSubscribers(): number {
  return subscribers.size;
}
