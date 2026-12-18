/**
 * One view's loads: the first, every reload, and refreshes on a timer.
 *
 * Only the latest load counts: starting another aborts the one in flight and its result
 * is dropped. A load that takes longer than LOAD_TIMEOUT_MS is abandoned. A refresh due
 * while the page is hidden waits until it is visible again, so a background tab does not
 * poll the host's endpoint.
 */
import { LOAD_TIMEOUT_MS } from './limits';
import { errorOutcome } from './outcome';
import type { Outcome } from './outcome';
import type { LoadFn } from './source';

export interface FeedListener {
  /** A load began. `first` is true while no load has produced data yet. */
  started(first: boolean): void;
  /** The latest load finished. */
  settled(outcome: Outcome, first: boolean): void;
}

const SUPERSEDED = 'superseded';
const TIMED_OUT = 'timed-out';

export class DataFeed {
  private generation = 0;
  private controller: AbortController | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopVisibility: (() => void) | null = null;
  private delivered = false;
  private destroyed = false;
  private current: Promise<void> | null = null;

  constructor(
    private readonly loader: { load: LoadFn; reloadable: boolean; refresh: number | null },
    private readonly listener: FeedListener,
    private readonly doc: Document | null,
  ) {}

  get reloadable(): boolean {
    return this.loader.reloadable;
  }

  /** True while a load is in flight. */
  get loading(): boolean {
    return this.controller !== null;
  }

  /** The first load. */
  start(): Promise<void> {
    return this.run();
  }

  /** Load again now, if the source can be read again; otherwise wait for the load in flight. */
  reload(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    if (!this.loader.reloadable) return this.current ?? Promise.resolve();
    return this.run();
  }

  /** Resolves when the load in flight (if any) has settled. */
  settledPromise(): Promise<void> {
    return this.current ?? Promise.resolve();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.generation += 1;
    this.controller?.abort(SUPERSEDED);
    this.controller = null;
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.stopVisibility?.();
    this.stopVisibility = null;
  }

  private run(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    this.clearTimer();
    this.controller?.abort(SUPERSEDED);
    const generation = ++this.generation;
    const controller = new AbortController();
    this.controller = controller;
    const first = !this.delivered;
    const promise = this.load(generation, controller, first);
    this.current = promise;
    return promise;
  }

  private async load(generation: number, controller: AbortController, first: boolean): Promise<void> {
    try {
      this.listener.started(first);
    } catch {
      /* the view decides what a start means; it must not stop the load */
    }
    let timeout: ReturnType<typeof setTimeout> | null = null;
    // A loader that ignores its signal cannot keep the view loading for ever.
    const late = new Promise<Outcome>((resolve) => {
      timeout = setTimeout(() => {
        controller.abort(TIMED_OUT);
        resolve({
          kind: 'error',
          error: {
            reason: 'timeout',
            message: `The data did not arrive within ${LOAD_TIMEOUT_MS / 1000} seconds.`,
            hint: 'Check that the source responds, or pass a smaller slice.',
          },
        });
      }, LOAD_TIMEOUT_MS);
    });
    let outcome: Outcome;
    try {
      const loading = this.loader.load(controller.signal);
      // The loser of the race may still fail later; that must not surface as unhandled.
      loading.catch(() => undefined);
      outcome = await Promise.race([loading, late]);
    } catch (error) {
      outcome = errorOutcome(error);
    } finally {
      if (timeout !== null) clearTimeout(timeout);
    }
    if (this.destroyed || generation !== this.generation) return;
    this.controller = null;
    if (outcome.kind !== 'error') this.delivered = true;
    try {
      this.listener.settled(outcome, first);
    } catch {
      /* a listener failure must not stop the refreshes, nor reject the host's reload() */
    }
    this.schedule();
  }

  private schedule(): void {
    const seconds = this.loader.refresh;
    if (this.destroyed || seconds === null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.destroyed) return;
      const doc = this.doc;
      if (doc && doc.visibilityState === 'hidden') {
        const onVisible = (): void => {
          if (doc.visibilityState === 'hidden') return;
          this.stopVisibility?.();
          this.stopVisibility = null;
          void this.run();
        };
        doc.addEventListener('visibilitychange', onVisible);
        this.stopVisibility = () => doc.removeEventListener('visibilitychange', onVisible);
        return;
      }
      void this.run();
    }, seconds * 1000);
  }
}
